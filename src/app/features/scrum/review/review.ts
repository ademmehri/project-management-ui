import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { Observable } from 'rxjs';

import { AuthService } from '../../../core/auth/auth.service';
import { apiErrorMessage } from '../../../core/http/api-error';
import { BoardCard, Sprint } from '../../../core/models/scrum.model';
import { storySentence } from '../../../core/models/subtask.model';
import { ScrumService } from '../../../core/services/scrum.service';
import { CommentDialogComponent } from '../comment-dialog/comment-dialog';
import { ProjectPickerComponent } from '../project-picker/project-picker';
import { acceptanceCriteriaLines } from '../scrum-labels';
import { SprintPickerComponent } from '../sprint-picker/sprint-picker';
import { ToastService } from '../../../shared/ui/toast/toast';
import { STAGE_BADGES } from '../../../shared/ui/badge/badge-tones';
import { UiButton } from '../../../shared/ui/button/button';
import { UiEmptyState } from '../../../shared/ui/empty-state/empty-state';
import { UiIcon } from '../../../shared/ui/icon/icon';
import { UiTooltip } from '../../../shared/ui/tooltip/tooltip';

/** État d'une story à la revue. */
export type ReviewState = 'ACCEPTED' | 'READY' | 'NOT_DONE';

export function reviewState(card: BoardCard): ReviewState {
  if (card.story.acceptedAt) return 'ACCEPTED';
  return card.column === 'DONE' ? 'READY' : 'NOT_DONE';
}

/**
 * Sprint Review : le Product Owner accepte chaque story intégrée (Definition of Done) ou la rejette ;
 * une story rejetée retourne dans le Product Backlog.
 */
@Component({
  selector: 'app-review',
  standalone: true,
  imports: [ProjectPickerComponent, SprintPickerComponent, CommentDialogComponent, UiButton, UiEmptyState, UiIcon, UiTooltip],
  templateUrl: './review.html',
  styleUrls: ['../scrum-shared.css', './review.css']
})
export class ReviewComponent {
  private readonly scrumService = inject(ScrumService);
  private readonly toast = inject(ToastService);
  private readonly auth = inject(AuthService);

  readonly sprint = signal<Sprint | null>(null);
  readonly cards = signal<BoardCard[]>([]);
  readonly busy = signal(false);
  readonly errorMessage = signal('');
  readonly rejecting = signal<BoardCard | null>(null);

  readonly storySentence = storySentence;
  readonly criteria = acceptanceCriteriaLines;
  readonly reviewState = reviewState;
  readonly stageLabels = STAGE_BADGES;

  /** Part de chaque état dans le total des points (barre empilée). */
  readonly shares = computed(() => {
    const { accepted, ready, notDone } = this.summary();
    const total = accepted + ready + notDone || 1;
    return { accepted: (accepted / total) * 100, ready: (ready / total) * 100, notDone: (notDone / total) * 100 };
  });

  readonly isProductOwner = computed(() => this.auth.hasAnyRole(['PRODUCT_OWNER']));
  readonly editable = computed(() => this.isProductOwner() && this.sprint()?.status === 'ACTIVE');
  readonly summary = computed(() => {
    const cards = this.cards();
    const points = (state: ReviewState) => cards
      .filter(card => reviewState(card) === state)
      .reduce((sum, card) => sum + (card.story.storyPoints ?? 0), 0);
    return { accepted: points('ACCEPTED'), ready: points('READY'), notDone: points('NOT_DONE') };
  });

  constructor() {
    effect(() => {
      const sprint = this.sprint();
      untracked(() => this.load(sprint));
    });
  }

  load(sprint = this.sprint()): void {
    this.cards.set([]);
    if (!sprint) return;
    this.scrumService.getBoard(sprint.id).subscribe({
      next: board => this.cards.set(board.cards),
      error: error => this.errorMessage.set(apiErrorMessage(error, 'Impossible de charger la revue.'))
    });
  }

  accept(card: BoardCard): void {
    this.run(this.scrumService.decideAcceptance(card.story.id, true), `« ${card.story.title} » acceptée.`);
  }

  reject(comment: string): void {
    const card = this.rejecting();
    this.rejecting.set(null);
    if (card) {
      this.run(this.scrumService.decideAcceptance(card.story.id, false, comment),
        `« ${card.story.title} » rejetée : elle retourne dans le Product Backlog.`);
    }
  }

  private run(request$: Observable<unknown>, success: string): void {
    this.busy.set(true);
    this.errorMessage.set('');
    request$.subscribe({
      next: () => {
        this.busy.set(false);
        this.toast.success(success);
        this.load();
      },
      error: error => {
        this.busy.set(false);
        this.toast.error(apiErrorMessage(error, 'Décision refusée.'));
      }
    });
  }
}

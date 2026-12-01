import { CdkDrag, CdkDragDrop, CdkDropList, CdkDropListGroup } from '@angular/cdk/drag-drop';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { Observable } from 'rxjs';

import { AuthService } from '../../../core/auth/auth.service';
import { apiErrorMessage } from '../../../core/http/api-error';
import { BoardCard, SPRINT_STATUS_LABELS, Sprint } from '../../../core/models/scrum.model';
import { ScrumService } from '../../../core/services/scrum.service';
import { SubtaskService } from '../../../core/services/subtask.service';
import { CommentDialogComponent } from '../comment-dialog/comment-dialog';
import { ProjectPickerComponent } from '../project-picker/project-picker';
import { ScrumContextService } from '../scrum-context.service';
import { defaultSprint } from '../scrum-labels';
import { BOARD_COLUMNS, BoardColumn, BoardMove, boardMove, canMove } from './board-transitions';
import { ToastService } from '../../../shared/ui/toast/toast';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { UiAvatar } from '../../../shared/ui/avatar/avatar';
import { UiPriorityBadge, UiStatusBadge } from '../../../shared/ui/badge/badge';
import { STAGE_COLORS, SPRINT_STATUS_BADGES } from '../../../shared/ui/badge/badge-tones';
import { UiButton } from '../../../shared/ui/button/button';
import { UiEmptyState } from '../../../shared/ui/empty-state/empty-state';
import { UiIcon, icon } from '../../../shared/ui/icon/icon';
import { UiProgressBar } from '../../../shared/ui/progress-bar/progress-bar';
import { SelectOption, UiSelect } from '../../../shared/ui/select/select';
import { UiSkeleton } from '../../../shared/ui/skeleton/skeleton';
import { UiTooltip } from '../../../shared/ui/tooltip/tooltip';

/** Action en attente d'un commentaire obligatoire (retour arrière ou rejet par le PO). */
type PendingComment =
  | { kind: 'move'; card: BoardCard; move: BoardMove; title: string }
  | { kind: 'reject'; card: BoardCard; title: string };

/**
 * Scrum board du sprint : « À faire » puis les étapes du workflow. Les déplacements interdits
 * (transition hors workflow, rôle ou affectation manquants) sont refusés pendant le glisser.
 * En « Terminé », le Product Owner accepte ou rejette la story (Definition of Done).
 */
@Component({
  selector: 'app-board',
  standalone: true,
  imports: [
    CdkDropListGroup, CdkDropList, CdkDrag, FormsModule, RouterLink, ProjectPickerComponent, CommentDialogComponent,
    UiAvatar, UiButton, UiEmptyState, UiIcon, UiPriorityBadge, UiProgressBar, UiSelect, UiSkeleton, UiStatusBadge, UiTooltip
  ],
  templateUrl: './board.html',
  styleUrls: ['../scrum-shared.css', './board.css']
})
export class BoardComponent {
  private readonly scrumService = inject(ScrumService);
  private readonly toast = inject(ToastService);
  private readonly subtaskService = inject(SubtaskService);
  private readonly auth = inject(AuthService);
  readonly context = inject(ScrumContextService);

  readonly columns = BOARD_COLUMNS;
  readonly statusLabels = SPRINT_STATUS_LABELS;
  readonly stageColors = STAGE_COLORS;

  readonly roleLabels: Record<string, string> = {
    DEVELOPER: 'Développeur', TESTER: 'Testeur', PROJECT_MANAGER: 'Chef de projet', INTEGRATOR: 'Intégrateur'
  };

  readonly sprints = signal<Sprint[]>([]);
  readonly sprintId = signal<number | null>(null);
  readonly sprint = signal<Sprint | null>(null);
  readonly cards = signal<BoardCard[]>([]);
  readonly loading = signal(false);
  readonly busy = signal(false);
  readonly errorMessage = signal('');
  readonly pending = signal<PendingComment | null>(null);
  /** Carte en cours de glisser : les colonnes qui l'acceptent sont mises en évidence. */
  readonly dragging = signal<BoardCard | null>(null);

  readonly isProductOwner = computed(() => this.auth.hasAnyRole(['PRODUCT_OWNER']));
  readonly locked = computed(() => this.sprint()?.status !== 'ACTIVE');
  readonly cardsByColumn = computed(() => {
    const grouped = Object.fromEntries(BOARD_COLUMNS.map(column => [column.id, [] as BoardCard[]])) as Record<BoardColumn, BoardCard[]>;
    for (const card of this.cards()) {
      grouped[card.column]?.push(card);
    }
    return grouped;
  });
  readonly donePoints = computed(() =>
    this.cards().filter(card => card.story.acceptedAt).reduce((sum, card) => sum + (card.story.storyPoints ?? 0), 0));
  readonly totalPoints = computed(() => this.cards().reduce((sum, card) => sum + (card.story.storyPoints ?? 0), 0));

  readonly sprintOptions = computed<SelectOption<number>[]>(() => this.sprints().map(sprint => ({
    value: sprint.id,
    label: sprint.name,
    description: SPRINT_STATUS_BADGES[sprint.status]?.label,
    icon: icon('calendar-range')
  })));

  /** Total des points d'une colonne. */
  columnPoints(column: BoardColumn): number {
    return (this.cardsByColumn()[column] ?? []).reduce((sum, card) => sum + (card.story.storyPoints ?? 0), 0);
  }

  constructor() {
    effect(() => {
      const projectId = this.context.projectId();
      this.sprintId.set(null);
      this.cards.set([]);
      this.sprint.set(null);
      if (projectId) {
        this.scrumService.getSprints(projectId).subscribe({
          next: sprints => {
            this.sprints.set(sprints);
            this.selectSprint(defaultSprint(sprints)?.id ?? null);
          },
          error: error => this.errorMessage.set(apiErrorMessage(error, 'Impossible de charger les sprints.'))
        });
      }
    });
  }

  selectSprint(sprintId: number | null): void {
    this.sprintId.set(sprintId);
    if (sprintId) {
      this.load();
    }
  }

  onSprintChange(event: Event): void {
    this.selectSprint(Number((event.target as HTMLSelectElement).value) || null);
  }

  load(): void {
    const sprintId = this.sprintId();
    if (!sprintId) return;
    this.loading.set(true);
    this.scrumService.getBoard(sprintId).subscribe({
      next: board => {
        this.sprint.set(board.sprint);
        this.cards.set(board.cards);
        this.loading.set(false);
      },
      error: error => {
        this.loading.set(false);
        this.errorMessage.set(apiErrorMessage(error, 'Impossible de charger le board.'));
      }
    });
  }

  /** Déplacement autorisé de la carte vers la colonne (transition du workflow + droits). */
  allowed(card: BoardCard, target: BoardColumn): boolean {
    if (this.locked() || card.column === target) {
      return card.column === target;
    }
    const move = boardMove(card.column, target);
    return !!move && canMove(this.auth.user(), card.assignments, move);
  }

  /** Prédicat CDK : la colonne n'accepte la carte que si le déplacement est autorisé. */
  readonly enterPredicate = (drag: CdkDrag<BoardCard>, drop: CdkDropList<BoardColumn>): boolean =>
    this.allowed(drag.data, drop.data);

  canDrag(card: BoardCard): boolean {
    return !this.locked() && !this.busy()
      && BOARD_COLUMNS.some(column => column.id !== card.column && this.allowed(card, column.id));
  }

  drop(event: CdkDragDrop<BoardColumn, BoardColumn, BoardCard>): void {
    this.dragging.set(null);
    const card = event.item.data;
    const target = event.container.data;
    const move = boardMove(card.column, target);
    if (event.previousContainer === event.container || !move) {
      return;
    }
    if (move.kind === 'decision' && move.requiresComment) {
      this.pending.set({ kind: 'move', card, move, title: `Renvoyer « ${card.story.title} » en développement` });
      return;
    }
    this.execute(card, move, target);
  }

  accept(card: BoardCard): void {
    this.run(this.scrumService.decideAcceptance(card.story.id, true), 'Story acceptée : Definition of Done atteinte.');
  }

  askReject(card: BoardCard): void {
    this.pending.set({ kind: 'reject', card, title: `Rejeter « ${card.story.title} » (retour au Product Backlog)` });
  }

  confirmComment(comment: string): void {
    const pending = this.pending();
    this.pending.set(null);
    if (!pending) return;
    if (pending.kind === 'reject') {
      this.run(this.scrumService.decideAcceptance(pending.card.story.id, false, comment), 'Story rejetée : renvoyée dans le Product Backlog.');
    } else {
      this.execute(pending.card, pending.move, 'DEVELOPMENT', comment);
    }
  }

  canAccept(card: BoardCard): boolean {
    return this.isProductOwner() && card.column === 'DONE' && !card.story.acceptedAt && !this.locked();
  }

  initials(name: string): string {
    return name.split(/\s+/).map(part => part[0] ?? '').join('').slice(0, 2).toUpperCase();
  }

  private execute(card: BoardCard, move: BoardMove, target: BoardColumn, comment?: string): void {
    // Affichage immédiat, corrigé par le rechargement (ou annulé en cas d'erreur)
    this.cards.update(cards => cards.map(item => item.story.id === card.story.id ? { ...item, column: target } : item));
    const request$ = move.kind === 'start'
      ? this.subtaskService.startSubtask(card.story.id)
      : this.subtaskService.decideWorkflow(card.story.id, { decision: move.decision, comment });
    this.run(request$, 'Story déplacée.');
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
        this.toast.error(apiErrorMessage(error, 'Déplacement refusé.'));
        this.load();
      }
    });
  }
}

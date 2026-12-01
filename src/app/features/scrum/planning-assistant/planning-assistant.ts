import { Component, computed, inject, input, output, signal } from '@angular/core';

import { AuthService } from '../../../core/auth/auth.service';
import { apiErrorMessage } from '../../../core/http/api-error';
import { PlanningSuggestion } from '../../../core/models/scrum.model';
import { ScrumService } from '../../../core/services/scrum.service';
import { ToastService } from '../../../shared/ui/toast/toast';
import { UiAiBadge, UiPriorityBadge } from '../../../shared/ui/badge/badge';
import { UiButton } from '../../../shared/ui/button/button';
import { UiIcon } from '../../../shared/ui/icon/icon';
import { UiSkeleton } from '../../../shared/ui/skeleton/skeleton';

/**
 * Planification assistée : propose des stories du backlog (priorité, dépendances, vélocité des
 * 3 derniers sprints, capacité réelle). Le Product Owner coche les stories retenues et valide.
 */
@Component({
  selector: 'app-planning-assistant',
  standalone: true,
  imports: [UiAiBadge, UiButton, UiIcon, UiPriorityBadge, UiSkeleton],
  templateUrl: './planning-assistant.html',
  styleUrls: ['../scrum-shared.css', './planning-assistant.css']
})
export class PlanningAssistantComponent {
  private readonly scrumService = inject(ScrumService);
  private readonly toast = inject(ToastService);
  private readonly auth = inject(AuthService);

  readonly sprintId = input.required<number>();
  /** Stories ajoutées au sprint après validation. */
  readonly applied = output<number>();

  readonly suggestion = signal<PlanningSuggestion | null>(null);
  readonly selected = signal<Set<number>>(new Set());
  readonly loading = signal(false);
  readonly applying = signal(false);
  readonly errorMessage = signal('');

  readonly canApply = computed(() => this.auth.hasAnyRole(['PRODUCT_OWNER']));
  readonly selectedPoints = computed(() => (this.suggestion()?.suggested ?? [])
    .filter(item => this.selected().has(item.story.id))
    .reduce((sum, item) => sum + (item.story.storyPoints ?? 0), 0));

  propose(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.scrumService.getPlanningSuggestion(this.sprintId()).subscribe({
      next: suggestion => {
        this.loading.set(false);
        this.suggestion.set(suggestion);
        this.selected.set(new Set(suggestion.suggested.map(item => item.story.id)));
      },
      error: error => {
        this.loading.set(false);
        this.errorMessage.set(apiErrorMessage(error, 'Impossible de calculer une proposition.'));
      }
    });
  }

  toggle(storyId: number): void {
    this.selected.update(current => {
      const next = new Set(current);
      if (next.has(storyId)) next.delete(storyId); else next.add(storyId);
      return next;
    });
  }

  apply(): void {
    const storyIds = (this.suggestion()?.suggested ?? []).map(item => item.story.id).filter(id => this.selected().has(id));
    if (!storyIds.length) return;
    this.applying.set(true);
    this.errorMessage.set('');
    this.scrumService.applyPlanningSuggestion(this.sprintId(), storyIds).subscribe({
      next: added => {
        this.applying.set(false);
        this.suggestion.set(null);
        this.applied.emit(added.length);
      },
      error: error => {
        this.applying.set(false);
        this.toast.error(apiErrorMessage(error, 'La proposition n’a pas pu être appliquée.'));
      }
    });
  }
}

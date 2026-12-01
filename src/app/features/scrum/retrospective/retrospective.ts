import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { Subscription } from 'rxjs';

import { AuthService } from '../../../core/auth/auth.service';
import { apiErrorMessage } from '../../../core/http/api-error';
import { RetroCategory, RetroItem, RetroSuggestions, Sprint } from '../../../core/models/scrum.model';
import { ScrumService } from '../../../core/services/scrum.service';
import { ProjectPickerComponent } from '../project-picker/project-picker';
import { SprintPickerComponent } from '../sprint-picker/sprint-picker';
import { ConfirmDialogService } from '../../../shared/ui/confirm-dialog/confirm-dialog';
import { ToastService } from '../../../shared/ui/toast/toast';
import { UiAiLoader } from '../../../shared/ui/ai-loader/ai-loader';
import { UiAvatar } from '../../../shared/ui/avatar/avatar';
import { UiAiBadge } from '../../../shared/ui/badge/badge';
import { UiButton } from '../../../shared/ui/button/button';
import { UiEmptyState } from '../../../shared/ui/empty-state/empty-state';
import { IconName, UiIcon, icon } from '../../../shared/ui/icon/icon';
import { UiProgressBar } from '../../../shared/ui/progress-bar/progress-bar';
import { UiTooltip } from '../../../shared/ui/tooltip/tooltip';

export const RETRO_COLUMNS: { id: RetroCategory; label: string; hint: string; icon: IconName }[] = [
  { id: 'WENT_WELL', label: 'Ce qui a bien marché', hint: 'À conserver', icon: icon('thumbs-up') },
  { id: 'TO_IMPROVE', label: 'À améliorer', hint: 'Ce qui nous a ralentis', icon: icon('trending-down') },
  { id: 'ACTION', label: 'Actions', hint: 'Engagements pour le prochain sprint', icon: icon('rocket') }
];

/** Rétrospective d'un sprint démarré ou clôturé : tableau à trois rubriques et suivi des actions. */
@Component({
  selector: 'app-retrospective',
  standalone: true,
  imports: [ProjectPickerComponent, SprintPickerComponent, UiAiBadge, UiAiLoader, UiAvatar, UiButton, UiEmptyState, UiIcon, UiProgressBar, UiTooltip],
  templateUrl: './retrospective.html',
  styleUrls: ['../scrum-shared.css', './retrospective.css']
})
export class RetrospectiveComponent {
  private readonly scrumService = inject(ScrumService);
  private readonly toast = inject(ToastService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly auth = inject(AuthService);

  readonly columns = RETRO_COLUMNS;
  readonly sprint = signal<Sprint | null>(null);
  readonly items = signal<RetroItem[]>([]);
  readonly drafts = signal<Record<RetroCategory, string>>({ WENT_WELL: '', TO_IMPROVE: '', ACTION: '' });
  readonly busy = signal(false);
  readonly errorMessage = signal('');
  readonly suggestions = signal<RetroSuggestions | null>(null);
  readonly suggesting = signal(false);
  /** Requête Ollama en cours (annulable). */
  private suggestion?: Subscription;
  readonly canSuggest = computed(() => this.auth.hasAnyRole(['SCRUM_MASTER', 'PRODUCT_OWNER']));

  readonly byCategory = computed(() => {
    const grouped: Record<RetroCategory, RetroItem[]> = { WENT_WELL: [], TO_IMPROVE: [], ACTION: [] };
    for (const item of this.items()) grouped[item.category].push(item);
    return grouped;
  });
  /** Étapes affichées pendant l'analyse Ollama. */
  readonly retroSteps = [
    'Lecture des contributions de l’équipe',
    'Analyse des retours en test et des obstacles du daily',
    'Rédaction des actions d’amélioration'
  ];
  readonly actionsDone = computed(() => this.byCategory().ACTION.filter(item => item.done).length);

  constructor() {
    effect(() => {
      const sprint = this.sprint();
      untracked(() => this.load(sprint));
    });
  }

  load(sprint = this.sprint()): void {
    this.items.set([]);
    this.suggestions.set(null);
    if (!sprint) return;
    this.scrumService.getRetrospective(sprint.id).subscribe({
      next: items => this.items.set(items),
      error: error => this.errorMessage.set(apiErrorMessage(error, 'Impossible de charger la rétrospective.'))
    });
  }

  /** Demande 3 à 5 actions à l'IA à partir des données du sprint. */
  suggest(): void {
    const sprint = this.sprint();
    if (!sprint) return;
    this.suggesting.set(true);
    this.errorMessage.set('');
    this.suggestion = this.scrumService.suggestRetroActions(sprint.id).subscribe({
      next: suggestions => {
        this.suggesting.set(false);
        this.suggestions.set(suggestions);
      },
      error: error => {
        this.suggesting.set(false);
        this.toast.error(apiErrorMessage(error, 'L’IA n’a pas pu proposer d’actions.'));
      }
    });
  }

  /** Abandonne l'attente de la réponse d'Ollama. */
  cancelSuggest(): void {
    this.suggestion?.unsubscribe();
    this.suggesting.set(false);
    this.toast.info('Analyse annulée.');
  }

  /** Ajoute une action proposée à la rubrique « Actions ». */
  adopt(text: string): void {
    const sprint = this.sprint();
    if (!sprint) return;
    this.scrumService.addRetroItem(sprint.id, 'ACTION', text).subscribe({
      next: item => {
        this.items.update(items => [...items, item]);
        this.suggestions.update(current => current && {
          ...current, actions: current.actions.filter(action => action.text !== text)
        });
      },
      error: error => this.toast.error(apiErrorMessage(error, 'Impossible d’ajouter cette action.'))
    });
  }

  setDraft(category: RetroCategory, value: string): void {
    this.drafts.update(drafts => ({ ...drafts, [category]: value }));
  }

  add(category: RetroCategory): void {
    const sprint = this.sprint();
    const text = this.drafts()[category].trim();
    if (!sprint || !text) return;
    this.busy.set(true);
    this.errorMessage.set('');
    this.scrumService.addRetroItem(sprint.id, category, text).subscribe({
      next: item => {
        this.busy.set(false);
        this.items.update(items => [...items, item]);
        this.setDraft(category, '');
      },
      error: error => {
        this.busy.set(false);
        this.toast.error(apiErrorMessage(error, 'Impossible d’ajouter cet élément.'));
      }
    });
  }

  toggle(item: RetroItem): void {
    this.scrumService.setRetroActionDone(item.id, !item.done).subscribe({
      next: saved => this.items.update(items => items.map(current => current.id === saved.id ? saved : current)),
      error: error => this.toast.error(apiErrorMessage(error, 'Modification refusée.'))
    });
  }

  async remove(item: RetroItem): Promise<void> {
    if (!(await this.confirmDialog.confirmDelete('cet élément', `« ${item.text} » sera retiré de la rétrospective.`))) return;
    this.scrumService.deleteRetroItem(item.id).subscribe({
      next: () => {
        this.items.update(items => items.filter(current => current.id !== item.id));
        this.toast.success('Élément supprimé.');
      },
      error: error => this.toast.error(apiErrorMessage(error, 'Suppression refusée.'))
    });
  }

  canManage(item: RetroItem): boolean {
    const user = this.auth.user();
    return !!user && (this.auth.hasAnyRole(['SCRUM_MASTER']) || user.username.toLowerCase() === item.author.toLowerCase());
  }
}

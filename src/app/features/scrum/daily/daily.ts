import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { AuthService } from '../../../core/auth/auth.service';
import { apiErrorMessage } from '../../../core/http/api-error';
import { DailyUpdateRequest, DailyView, Sprint } from '../../../core/models/scrum.model';
import { Subtask } from '../../../core/models/subtask.model';
import { ScrumService } from '../../../core/services/scrum.service';
import { ProjectPickerComponent } from '../project-picker/project-picker';
import { SprintPickerComponent } from '../sprint-picker/sprint-picker';
import { ToastService } from '../../../shared/ui/toast/toast';
import { UiAvatar } from '../../../shared/ui/avatar/avatar';
import { UiButton } from '../../../shared/ui/button/button';
import { UiDateField } from '../../../shared/ui/date-field/date-field';
import { UiEmptyState } from '../../../shared/ui/empty-state/empty-state';
import { UiField } from '../../../shared/ui/field/field';
import { UiIcon } from '../../../shared/ui/icon/icon';
import { SelectOption, UiSelect } from '../../../shared/ui/select/select';
import { UiSkeleton } from '../../../shared/ui/skeleton/skeleton';

/**
 * Daily Scrum : chaque membre saisit son point (hier, aujourd'hui, obstacles) ; le Scrum Master
 * voit les points du jour, les obstacles et les membres qui n'ont pas encore fait le leur.
 */
@Component({
  selector: 'app-daily',
  standalone: true,
  imports: [FormsModule, DatePipe, ProjectPickerComponent, SprintPickerComponent, UiAvatar, UiButton, UiDateField, UiEmptyState, UiField, UiIcon, UiSelect, UiSkeleton],
  templateUrl: './daily.html',
  styleUrls: ['../scrum-shared.css', './daily.css']
})
export class DailyComponent {
  private readonly scrumService = inject(ScrumService);
  private readonly toast = inject(ToastService);
  private readonly auth = inject(AuthService);

  readonly sprint = signal<Sprint | null>(null);
  readonly date = signal(today());
  readonly daily = signal<DailyView | null>(null);
  readonly stories = signal<Subtask[]>([]);
  readonly saving = signal(false);
  readonly errorMessage = signal('');

  form: DailyUpdateRequest = emptyForm();

  readonly isToday = computed(() => this.date() === today());
  readonly storyOptions = computed<SelectOption<number>[]>(() =>
    this.stories().map(story => ({ value: story.id, label: story.title, description: story.storyPoints ? story.storyPoints + ' pts' : undefined })));
  /** Taux de participation du jour (points saisis / membres attendus). */
  readonly participation = computed(() => {
    const view = this.daily();
    if (!view) return 0;
    const total = view.updates.length + view.missingMembers.length;
    return total ? Math.round((view.updates.length / total) * 100) : 0;
  });

  /** Change de jour (sélecteur de date ; '' = aujourd'hui). */
  setDate(value: string): void {
    this.date.set(value || today());
  }

  readonly canReport = computed(() =>
    !!this.auth.user()?.employeeId && this.sprint()?.status === 'ACTIVE' && this.date() === today());

  constructor() {
    effect(() => {
      const sprint = this.sprint();
      const date = this.date();
      untracked(() => this.load(sprint, date));
    });
  }

  load(sprint: Sprint | null, date: string): void {
    this.daily.set(null);
    this.errorMessage.set('');
    if (!sprint) return;

    this.scrumService.getSprintStories(sprint.id).subscribe({
      next: stories => this.stories.set(stories),
      error: () => this.stories.set([])
    });
    this.scrumService.getDaily(sprint.id, date).subscribe({
      next: daily => {
        this.daily.set(daily);
        const mine = daily.updates.find(entry => entry.employeeId === this.auth.user()?.employeeId);
        this.form = mine
          ? { yesterday: mine.yesterday ?? '', today: mine.today ?? '', blockers: mine.blockers ?? '', blockerStoryId: mine.blockerStoryId }
          : emptyForm();
      },
      error: error => this.errorMessage.set(apiErrorMessage(error, 'Impossible de charger le Daily Scrum.'))
    });
  }

  submit(): void {
    const sprint = this.sprint();
    if (!sprint) return;
    this.saving.set(true);
    this.errorMessage.set('');
    this.scrumService.submitDaily(sprint.id, {
      ...this.form,
      blockerStoryId: this.form.blockers.trim() && this.form.blockerStoryId ? Number(this.form.blockerStoryId) : null
    }).subscribe({
      next: entry => {
        this.saving.set(false);
        if (entry.problemId) {
          this.toast.warning('L’obstacle a été signalé comme problème sur la story.', 'Point enregistré');
        } else {
          this.toast.success('Point enregistré.');
        }
        this.load(sprint, this.date());
      },
      error: error => {
        this.saving.set(false);
        this.toast.error(apiErrorMessage(error, 'Impossible d’enregistrer votre point.'));
      }
    });
  }
}

function today(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function emptyForm(): DailyUpdateRequest {
  return { yesterday: '', today: '', blockers: '', blockerStoryId: null };
}

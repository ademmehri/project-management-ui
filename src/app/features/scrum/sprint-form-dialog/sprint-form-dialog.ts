import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { apiErrorMessage } from '../../../core/http/api-error';
import { Sprint, SprintRequest } from '../../../core/models/scrum.model';
import { ScrumService } from '../../../core/services/scrum.service';
import { UiButton } from '../../../shared/ui/button/button';
import { UiDateField } from '../../../shared/ui/date-field/date-field';
import { UiField } from '../../../shared/ui/field/field';
import { UiIcon } from '../../../shared/ui/icon/icon';
import { UiModal } from '../../../shared/ui/modal/modal';

/** Fenêtre de création (`sprint` nul) ou de modification d'un sprint. */
@Component({
  selector: 'app-sprint-form-dialog',
  standalone: true,
  imports: [FormsModule, UiButton, UiDateField, UiField, UiIcon, UiModal],
  templateUrl: './sprint-form-dialog.html'
})
export class SprintFormDialogComponent implements OnInit {
  private readonly scrumService = inject(ScrumService);

  readonly projectId = input.required<number>();
  readonly sprint = input<Sprint | null>(null);
  /** Nombre de sprints existants, pour proposer un nom par défaut. */
  readonly sprintCount = input(0);

  readonly saved = output<Sprint>();
  readonly closed = output<void>();

  readonly saving = signal(false);
  readonly errorMessage = signal('');

  form: SprintRequest = { name: '', goal: '', startDate: '', endDate: '' };

  ngOnInit(): void {
    const sprint = this.sprint();
    if (sprint) {
      this.form = { name: sprint.name, goal: sprint.goal ?? '', startDate: sprint.startDate, endDate: sprint.endDate };
      return;
    }
    const start = new Date();
    const end = new Date(start);
    end.setDate(start.getDate() + 13);
    this.form = {
      name: `Sprint ${this.sprintCount() + 1}`,
      goal: '',
      startDate: toIsoDate(start),
      endDate: toIsoDate(end)
    };
  }

  save(): void {
    if (!this.form.name.trim() || !this.form.startDate || !this.form.endDate) {
      this.errorMessage.set('Le nom et les dates du sprint sont obligatoires.');
      return;
    }
    if (this.form.endDate < this.form.startDate) {
      this.errorMessage.set('La date de fin doit suivre la date de début.');
      return;
    }

    this.saving.set(true);
    this.errorMessage.set('');
    const sprint = this.sprint();
    const request$ = sprint
      ? this.scrumService.updateSprint(sprint.id, this.form)
      : this.scrumService.createSprint(this.projectId(), this.form);

    request$.subscribe({
      next: saved => {
        this.saving.set(false);
        this.saved.emit(saved);
      },
      error: error => {
        this.saving.set(false);
        this.errorMessage.set(apiErrorMessage(error, 'Impossible d’enregistrer le sprint.'));
      }
    });
  }
}

function toIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

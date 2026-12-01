import { Component, computed, effect, inject, input, model, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { SPRINT_STATUS_LABELS, Sprint, SprintStatus } from '../../../core/models/scrum.model';
import { ScrumService } from '../../../core/services/scrum.service';
import { ScrumContextService } from '../scrum-context.service';
import { defaultSprint } from '../scrum-labels';
import { icon } from '../../../shared/ui/icon/icon';
import { SelectOption, UiSelect } from '../../../shared/ui/select/select';

/**
 * Sélecteur de sprint du projet courant. Choisit par défaut le sprint en cours (sinon le prochain
 * planifié, sinon le dernier) parmi les statuts acceptés.
 */
@Component({
  selector: 'app-sprint-picker',
  standalone: true,
  imports: [FormsModule, UiSelect],
  template: `
    @if (sprints().length) {
      <div class="sprint-picker">
        <span class="label">Sprint</span>
        <ui-select [options]="options()" [ngModel]="sprint()?.id ?? null" (ngModelChange)="select($event)" ariaLabel="Sprint" />
      </div>
    }
  `,
  styles: [`
    .sprint-picker { display: flex; align-items: center; gap: var(--sp-2); }
    .label { font-size: var(--fs-xs); font-weight: 600; color: var(--text-3); text-transform: uppercase; letter-spacing: .05em; }
    ui-select { width: 210px; }
    @media (max-width: 640px) { .sprint-picker, ui-select { width: 100%; } }
  `]
})
export class SprintPickerComponent {
  private readonly scrumService = inject(ScrumService);
  private readonly context = inject(ScrumContextService);

  /** Statuts proposés (tous par défaut). */
  readonly statuses = input<SprintStatus[]>(['PLANNED', 'ACTIVE', 'CLOSED']);
  /** Sprint sélectionné (`null` si le projet n'a aucun sprint correspondant). */
  readonly sprint = model<Sprint | null>(null);

  readonly sprints = signal<Sprint[]>([]);
  readonly labels = SPRINT_STATUS_LABELS;

  readonly options = computed<SelectOption<number>[]>(() => this.sprints().map(item => ({
    value: item.id, label: item.name, description: this.labels[item.status], icon: icon('calendar-range')
  })));

  constructor() {
    effect(() => {
      const projectId = this.context.projectId();
      const statuses = this.statuses();
      this.sprints.set([]);
      this.sprint.set(null);
      if (!projectId) return;
      this.scrumService.getSprints(projectId).subscribe({
        next: sprints => {
          const visible = sprints.filter(item => statuses.includes(item.status));
          this.sprints.set(visible);
          this.sprint.set(defaultSprint(visible) ?? null);
        },
        error: () => { /* déjà journalisée par errorInterceptor */ }
      });
    });
  }

  select(id: number | null): void {
    this.sprint.set(this.sprints().find(item => item.id === id) ?? null);
  }
}

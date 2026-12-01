import { LowerCasePipe } from '@angular/common';
import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';

import { apiErrorMessage } from '../../../../core/http/api-error';
import { Employee } from '../../../../core/models/employee.model';
import { Subtask } from '../../../../core/models/subtask.model';
import { AssignmentSuggestion } from '../../../../core/models/workflow.model';
import { EmployeeService } from '../../../../core/services/employee.service';
import { SubtaskService } from '../../../../core/services/subtask.service';
import { AssignableRole, qualifiedEmployees } from '../employee-qualification';
import { roleLabel } from '../my-tasks-labels';
import { MyTasksStore } from '../my-tasks.store';
import { UiAvatar } from '../../../../shared/ui/avatar/avatar';
import { UiAiBadge } from '../../../../shared/ui/badge/badge';
import { UiButton } from '../../../../shared/ui/button/button';
import { UiIcon } from '../../../../shared/ui/icon/icon';
import { UiModal } from '../../../../shared/ui/modal/modal';
import { UiProgressBar } from '../../../../shared/ui/progress-bar/progress-bar';
import { UiSkeleton } from '../../../../shared/ui/skeleton/skeleton';
import { UiTooltip } from '../../../../shared/ui/tooltip/tooltip';

/**
 * Fenêtre d'affectation d'un seul employé qualifié à un rôle d'une sous-tâche (SOAP).
 * Les candidats sont classés par le score de l'affectation intelligente, avec son explication ;
 * un employé en congé approuvé sur la période n'a pas de score (indisponible).
 */
@Component({
  selector: 'app-assignment-dialog',
  standalone: true,
  imports: [LowerCasePipe, UiAiBadge, UiAvatar, UiButton, UiIcon, UiModal, UiProgressBar, UiSkeleton, UiTooltip],
  templateUrl: './assignment-dialog.html',
  styleUrl: './assignment-dialog.css'
})
export class AssignmentDialogComponent implements OnInit {
  private readonly employeeService = inject(EmployeeService);
  private readonly subtaskService = inject(SubtaskService);
  readonly store = inject(MyTasksStore);

  readonly subtask = input.required<Subtask>();
  readonly role = input.required<AssignableRole>();

  readonly closed = output<void>();

  readonly employees = signal<Employee[]>([]);
  readonly loadingEmployees = signal(true);
  readonly search = signal('');
  readonly selectedEmployeeId = signal<number | null>(null);
  readonly errorMessage = signal('');
  readonly suggestions = signal<Record<number, AssignmentSuggestion>>({});
  readonly expandedId = signal<number | null>(null);

  /** Candidats qualifiés, du meilleur score au moins bon (indisponibles à la fin). */
  readonly candidates = computed(() => {
    const suggestions = this.suggestions();
    return [...qualifiedEmployees(
      this.employees(),
      this.role(),
      this.store.context(this.subtask()).assignments,
      this.search()
    )].sort((a, b) => (suggestions[b.id]?.score ?? -Infinity) - (suggestions[a.id]?.score ?? -Infinity));
  });

  /** Meilleur score parmi les candidats affichés (badge « Recommandé »). */
  readonly bestEmployeeId = computed(() => {
    const first = this.candidates()[0];
    return first && this.suggestions()[first.id] ? first.id : null;
  });

  readonly roleLabel = roleLabel;

  /** Score affiché sur une barre 0–100 (le score brut peut dépasser ces bornes). */
  scorePercent(score: number): number {
    return Math.max(0, Math.min(100, score));
  }

  ngOnInit(): void {
    this.subtaskService.getAssignmentSuggestions(this.subtask().id, this.role()).subscribe({
      next: suggestions => this.suggestions.set(
        Object.fromEntries(suggestions.map(suggestion => [suggestion.employeeId, suggestion]))),
      error: () => { /* le classement est facultatif : la liste reste utilisable */ }
    });

    this.employeeService.getAllEmployees().subscribe({
      next: employees => {
        this.employees.set(employees ?? []);
        this.loadingEmployees.set(false);
      },
      error: error => {
        this.errorMessage.set(apiErrorMessage(error, 'Impossible de récupérer les employés.'));
        this.loadingEmployees.set(false);
      }
    });
  }

  toggleDetails(employeeId: number, event: Event): void {
    event.stopPropagation();
    this.expandedId.update(current => (current === employeeId ? null : employeeId));
  }

  confirm(): void {
    const employeeId = this.selectedEmployeeId();

    if (employeeId === null) {
      this.errorMessage.set('Veuillez sélectionner un employé.');
      return;
    }

    this.errorMessage.set('');

    this.store.assign(this.subtask().id, employeeId, this.role()).subscribe({
      next: () => this.closed.emit(),
      error: error =>
        this.errorMessage.set(apiErrorMessage(error, 'Échec de l’affectation de l’employé.'))
    });
  }
}

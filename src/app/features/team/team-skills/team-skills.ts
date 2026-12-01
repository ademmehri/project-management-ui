import { Component, computed, inject, input, output, signal } from '@angular/core';

import { AuthService } from '../../../core/auth/auth.service';
import { apiErrorMessage } from '../../../core/http/api-error';
import { Employee, SENIORITY_LABELS, Seniority } from '../../../core/models/employee.model';
import { EmployeeService } from '../../../core/services/employee.service';
import { ToastService } from '../../../shared/ui/toast/toast';
import { UiAvatar } from '../../../shared/ui/avatar/avatar';
import { UiBadge } from '../../../shared/ui/badge/badge';
import { UiButton } from '../../../shared/ui/button/button';
import { UiIcon } from '../../../shared/ui/icon/icon';

/**
 * Compétences et séniorité des employés actifs (utilisées par l'affectation intelligente) ;
 * modifiables via SOAP par le Product Owner, le Scrum Master ou l'administrateur.
 */
@Component({
  selector: 'app-team-skills',
  standalone: true,
  imports: [UiAvatar, UiBadge, UiButton, UiIcon],
  templateUrl: './team-skills.html',
  styleUrl: './team-skills.css'
})
export class TeamSkillsComponent {
  private readonly employeeService = inject(EmployeeService);
  private readonly toast = inject(ToastService);
  private readonly auth = inject(AuthService);

  readonly employees = input.required<Employee[]>();
  /** Employé mis à jour (pour rafraîchir la liste du parent). */
  readonly updated = output<Employee>();

  readonly editingId = signal<number | null>(null);
  readonly draftSkills = signal('');
  readonly draftSeniority = signal<Seniority | null>(null);
  readonly saving = signal(false);
  readonly errorMessage = signal('');

  readonly seniorities = Object.entries(SENIORITY_LABELS) as [Seniority, string][];
  readonly seniorityLabels = SENIORITY_LABELS;
  readonly canEdit = computed(() => this.auth.hasAnyRole(['PRODUCT_OWNER', 'SCRUM_MASTER']));
  readonly activeEmployees = computed(() => this.employees().filter(employee => employee.active));

  skillsOf(employee: Employee): string[] {
    return (employee.skills ?? '').split(',').map(skill => skill.trim()).filter(skill => skill.length > 0);
  }

  edit(employee: Employee): void {
    this.editingId.set(employee.id);
    this.draftSkills.set(employee.skills ?? '');
    this.draftSeniority.set(employee.seniority ?? null);
    this.errorMessage.set('');
  }

  onSeniorityChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.draftSeniority.set(value ? value as Seniority : null);
  }

  save(employee: Employee): void {
    this.saving.set(true);
    this.errorMessage.set('');
    this.employeeService.updateEmployeeProfile(employee.id, this.draftSkills(), this.draftSeniority()).subscribe({
      next: saved => {
        this.saving.set(false);
        this.editingId.set(null);
        this.toast.success(`Compétences de ${employee.firstName} ${employee.lastName} enregistrées.`);
        this.updated.emit(saved ?? { ...employee, skills: this.draftSkills(), seniority: this.draftSeniority() });
      },
      error: error => {
        this.saving.set(false);
        this.toast.error(apiErrorMessage(error, 'Impossible d’enregistrer les compétences.'));
      }
    });
  }
}


import { apiErrorMessage } from '../../core/http/api-error';
import { HasRoleDirective } from '../../shared/directives/has-role.directive';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';

import { STORY_POINTS, Subtask, SubtaskRequest } from '../../core/models/subtask.model';
import { Task } from '../../core/models/task.model';
import { Project } from '../../core/models/project.model';

import { SubtaskService } from '../../core/services/subtask.service';

import { TaskService } from '../../core/services/task.service';
import { ProjectService } from '../../core/services/project.service';
import { EmployeeService } from '../../core/services/employee.service';
import { Employee } from '../../core/models/employee.model';
import { forkJoin, of } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { WorkflowData, WorkflowDecision } from '../../core/models/workflow.model';
import { ConfirmDialogService } from '../../shared/ui/confirm-dialog/confirm-dialog';
import { ToastService } from '../../shared/ui/toast/toast';
import { UiAvatar } from '../../shared/ui/avatar/avatar';
import { ROLE_BADGES } from '../../shared/ui/badge/badge-tones';
import { UiAiBadge, UiPriorityBadge, UiStatusBadge } from '../../shared/ui/badge/badge';
import { UiButton } from '../../shared/ui/button/button';
import { UiDateField } from '../../shared/ui/date-field/date-field';
import { UiEmptyState } from '../../shared/ui/empty-state/empty-state';
import { UiField } from '../../shared/ui/field/field';
import { UiIcon } from '../../shared/ui/icon/icon';
import { UiModal } from '../../shared/ui/modal/modal';
import { SelectOption, UiSelect } from '../../shared/ui/select/select';
import { UiSkeleton } from '../../shared/ui/skeleton/skeleton';
import { UiTooltip } from '../../shared/ui/tooltip/tooltip';

@Component({
  selector: 'app-subtasks',
  standalone: true,
  imports: [
    HasRoleDirective, CommonModule, FormsModule, UiAiBadge, UiAvatar, UiButton, UiDateField, UiEmptyState, UiField, UiIcon,
    UiModal, UiPriorityBadge, UiSelect, UiSkeleton, UiStatusBadge, UiTooltip
  ],
  templateUrl: './subtasks.html',
  styleUrl: './subtasks.css'
})
export class SubtasksComponent implements OnInit {

  private readonly subtaskService = inject(SubtaskService);

  private readonly toast = inject(ToastService);

  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly taskService = inject(TaskService);
  private readonly projectService = inject(ProjectService);
  private readonly employeeService = inject(EmployeeService);

  readonly subtasks = signal<Subtask[]>([]);
  readonly tasks = signal<Task[]>([]);
  readonly projects = signal<Project[]>([]);
  readonly employees = signal<Employee[]>([]);
  readonly roleLabels = ROLE_BADGES;

  /** Employés proposés pour les rôles (identifiant en chaîne, comme le <select> natif d'origine). */
  readonly employeeOptions = computed<SelectOption<string>[]>(() => this.employees().map(employee => ({
    value: String(employee.id),
    label: `${employee.firstName} ${employee.lastName}`,
    description: employee.position || undefined,
    avatar: `${employee.firstName} ${employee.lastName}`
  })));
  readonly workflowInfo = signal<WorkflowData | null>(null);
  readonly workflowSubtask = signal<Subtask | null>(null);
  readonly workflowComment = signal('');
  readonly workflowSaving = signal(false);

  readonly loading = signal(false);
  readonly isSaving = signal(false);
  readonly showModal = signal(false);
  readonly errorMessage = signal('');

  readonly searchTerm = signal('');
  readonly selectedProject = signal('');
  readonly selectedTask = signal('');
  readonly selectedStatus = signal('');

  editingSubtaskId: number | null = null;
  selectedTaskForForm = '';
  selectedDeveloper = '';
  selectedTester = '';
  selectedManager = '';
  selectedIntegrator = '';
  useSmartAssignment = true;

  newSubtask: SubtaskRequest = this.emptyForm();

  readonly statuses = [
    { value: 'TODO', label: 'À faire' },
    { value: 'IN_PROGRESS', label: 'En cours' },
    { value: 'COMPLETED', label: 'Terminée' },
    { value: 'CANCELLED', label: 'Annulée' }
  ];

  readonly storyPoints = STORY_POINTS;

  readonly priorities = [
    { value: 'LOW', label: 'Basse' },
    { value: 'NORMAL', label: 'Normale' },
    { value: 'HIGH', label: 'Haute' },
    { value: 'URGENT', label: 'Urgente' }
  ];

  readonly filteredTasks = computed(() => {
    const projectId = this.selectedProject();

    if (!projectId) {
      return this.tasks();
    }

    return this.tasks().filter(
      task => String(task.projectId) === projectId
    );
  });

  readonly filteredSubtasks = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    const projectId = this.selectedProject();
    const taskId = this.selectedTask();
    const status = this.selectedStatus();

    return this.subtasks().filter(subtask => {
      const parentTask = this.tasks().find(
        task => task.id === subtask.taskId
      );

      const matchesTitle = subtask.title.toLowerCase().includes(term);

      const matchesProject =
        !projectId ||
        String(parentTask?.projectId) === projectId;

      const matchesTask =
        !taskId ||
        String(subtask.taskId) === taskId;

      const matchesStatus =
        !status || subtask.status === status;

      return matchesTitle &&
        matchesProject &&
        matchesTask &&
        matchesStatus;
    });
  });

  ngOnInit(): void {
    this.loadSubtasks();
    this.loadTasks();
    this.loadProjects();
    this.loadEmployees();
  }

  loadEmployees(): void {
    this.employeeService.getAllEmployees().subscribe({
      next: data => this.employees.set(data.filter(employee => employee.active)),
      error: () => { /* déjà journalisée par errorInterceptor */ }
    });
  }

  private emptyForm(): SubtaskRequest {
    return {
      title: '',
      description: '',
      estimatedDuration: 1,
      startDate: '',
      endDate: '',
      status: 'TODO',
      priority: 'NORMAL',
      asA: '',
      iWant: '',
      soThat: '',
      acceptanceCriteria: '',
      storyPoints: null,
      requiredSkills: ''
    };
  }

  loadSubtasks(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.subtaskService.getAllSubtasks().subscribe({
      next: data => {
        this.subtasks.set(data);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(apiErrorMessage(error, 'Impossible de récupérer les sous-tâches.'));
        this.loading.set(false);
      }
    });
  }

  loadTasks(): void {
    this.taskService.getAllTasks().subscribe({
      next: data => this.tasks.set(data),
      error: () => { /* déjà journalisée par errorInterceptor */ }
    });
  }

  loadProjects(): void {
    this.projectService.getProjects().subscribe({
      next: data => this.projects.set(data),
      error: () => { /* déjà journalisée par errorInterceptor */ }
    });
  }

  openCreateModal(): void {
    this.editingSubtaskId = null;
    this.newSubtask = this.emptyForm();
    this.selectedTaskForForm = '';
    this.selectedDeveloper = ''; this.selectedTester = ''; this.selectedManager = ''; this.selectedIntegrator = '';
    this.errorMessage.set('');
    this.showModal.set(true);
  }

  editSubtask(subtask: Subtask): void {
    this.editingSubtaskId = subtask.id;

    this.newSubtask = {
      title: subtask.title,
      description: subtask.description ?? '',
      estimatedDuration: subtask.estimatedDuration,
      startDate: subtask.startDate ?? '',
      endDate: subtask.endDate ?? '',
      status: subtask.status,
      priority: subtask.priority,
      asA: subtask.asA ?? '',
      iWant: subtask.iWant ?? '',
      soThat: subtask.soThat ?? '',
      acceptanceCriteria: subtask.acceptanceCriteria ?? '',
      storyPoints: subtask.storyPoints ?? null,
      requiredSkills: subtask.requiredSkills ?? ''
    };

    this.selectedTaskForForm = String(subtask.taskId);
    this.errorMessage.set('');
    this.showModal.set(true);
  }

  /** Product Owner du projet de la tâche sélectionnée (affecté automatiquement par le backend). */
  formProductOwner(): Project | undefined {
    const task = this.tasks().find(item => item.id === Number(this.selectedTaskForForm));
    return this.projects().find(project => project.id === task?.projectId && !!project.productOwnerId);
  }

  closeModal(): void {
    if (this.isSaving()) return;

    this.showModal.set(false);
    this.errorMessage.set('');
  }

  saveSubtask(): void {
    if (!this.newSubtask.title.trim()) {
      this.errorMessage.set('Le titre de la sous-tâche est obligatoire.');
      return;
    }

    if (this.editingSubtaskId === null && !this.selectedTaskForForm) {
      this.errorMessage.set('Veuillez sélectionner une tâche.');
      return;
    }

    this.isSaving.set(true);
    this.errorMessage.set('');

    const request: SubtaskRequest = {
      ...this.newSubtask,
      title: this.newSubtask.title.trim(),
      description: this.newSubtask.description.trim(),
      asA: this.newSubtask.asA?.trim() || null,
      iWant: this.newSubtask.iWant?.trim() || null,
      soThat: this.newSubtask.soThat?.trim() || null,
      acceptanceCriteria: this.newSubtask.acceptanceCriteria?.trim() || null,
      storyPoints: this.newSubtask.storyPoints ? Number(this.newSubtask.storyPoints) : null,
      requiredSkills: this.newSubtask.requiredSkills?.trim() || null
    };

    const operation = this.editingSubtaskId === null
      ? this.subtaskService.createSubtask(
          Number(this.selectedTaskForForm),
          request
        )
      : this.subtaskService.updateSubtask(
          this.editingSubtaskId,
          request
        );

    const isCreation = this.editingSubtaskId === null;
    operation.pipe(switchMap(saved => {
      if (this.editingSubtaskId !== null) return of(saved);
      const productOwnerProject = this.formProductOwner();
      const manual: Record<string, string> = {
        DEVELOPER: this.selectedDeveloper, TESTER: this.selectedTester,
        PROJECT_MANAGER: this.selectedManager, INTEGRATOR: this.selectedIntegrator
      };
      const assign = (suggestions: { role: string; employeeId: number }[]) => {
        const calls = (['DEVELOPER','TESTER','PROJECT_MANAGER','INTEGRATOR'] as const).map(role => {
          // Le chef de projet est déjà affecté par le backend si le projet a un Product Owner.
          if (role === 'PROJECT_MANAGER' && productOwnerProject) return null;
          const employeeId = manual[role] ? Number(manual[role]) : (this.useSmartAssignment ? suggestions.find(s => s.role === role)?.employeeId : undefined);
          return employeeId ? this.employeeService.assignSubtask(saved.id, employeeId, role) : null;
        }).filter((call): call is ReturnType<EmployeeService['assignSubtask']> => call !== null);
        return calls.length ? forkJoin(calls).pipe(switchMap(() => of(saved))) : of(saved);
      };
      return this.useSmartAssignment
        ? this.subtaskService.getAssignmentSuggestions(saved.id).pipe(switchMap(assign))
        : of(assign([])).pipe(switchMap(x => x));
    })).subscribe({
      next: () => {
        this.isSaving.set(false); this.showModal.set(false);
        this.toast.success(isCreation ? 'Sous-tâche créée.' : 'Sous-tâche mise à jour.');
        this.loadSubtasks();
      },
      error: (error: HttpErrorResponse) => {
        this.isSaving.set(false);
        this.errorMessage.set(apiErrorMessage(error, `Échec de l'enregistrement / affectation (${error.status}).`));
      }
    });
  }


  openWorkflow(subtask: Subtask): void {
    this.workflowSubtask.set(subtask); this.workflowInfo.set(null); this.workflowComment.set('');
    this.subtaskService.getWorkflow(subtask.id).subscribe({
      next: info => this.workflowInfo.set(info),
      error: error => this.toast.error(apiErrorMessage(error, `Impossible de charger le circuit (${error.status}).`))
    });
  }

  closeWorkflow(): void { this.workflowSubtask.set(null); this.workflowInfo.set(null); }

  applyWorkflowDecision(decision: WorkflowDecision): void {
    const subtask = this.workflowSubtask(); if (!subtask) return;
    if ((decision === 'TEST_FAILED' || decision === 'REQUEST_CHANGES') && !this.workflowComment().trim()) {
      this.errorMessage.set('Un commentaire est obligatoire pour demander une correction.'); return;
    }
    this.workflowSaving.set(true);
    this.subtaskService.decideWorkflow(subtask.id, { decision, comment: this.workflowComment() }).subscribe({
      next: () => {
        this.workflowSaving.set(false); this.workflowComment.set(''); this.errorMessage.set('');
        this.toast.success('Décision enregistrée.');
        this.subtaskService.getWorkflow(subtask.id).subscribe(info => this.workflowInfo.set(info));
      },
      error: error => { this.workflowSaving.set(false); this.toast.error(apiErrorMessage(error, `Transition refusée (${error.status}).`)); }
    });
  }

  workflowStageLabel(stage: string): string {
    const labels: Record<string,string> = { DEVELOPMENT: 'Développement', TESTING: 'Tests', PROJECT_REVIEW: 'Validation chef de projet', INTEGRATION: 'Intégration', DONE: 'Terminé' };
    return labels[stage] ?? stage;
  }

  async deleteSubtask(id: number): Promise<void> {
    if (!(await this.confirmDialog.confirmDelete('cette sous-tâche', 'Ses affectations et son historique seront supprimés définitivement.'))) {
      return;
    }

    this.subtaskService.deleteSubtask(id).subscribe({
      next: () => {
        this.toast.success('Sous-tâche supprimée.');
        this.loadSubtasks();
      },
      error: (error: HttpErrorResponse) => {
        this.toast.error(apiErrorMessage(error, `Échec de la suppression (${error.status}).`));
      }
    });
  }

  taskName(taskId: number): string {
    return this.tasks().find(task => task.id === taskId)?.title
      ?? `Tâche ${taskId}`;
  }

  projectNameForSubtask(taskId: number): string {
    const task = this.tasks().find(item => item.id === taskId);

    if (!task) return '-';

    return this.projects().find(project => project.id === task.projectId)?.name
      ?? `Projet ${task.projectId}`;
  }

  statusLabel(status: string): string {
    const labels: Record<string, string> = {
      TODO: 'À faire',
      IN_PROGRESS: 'En cours',
      COMPLETED: 'Terminée',
      CANCELLED: 'Annulée'
    };

    return labels[status] ?? status;
  }

  priorityLabel(priority: string): string {
    const labels: Record<string, string> = {
      LOW: 'Basse',
      NORMAL: 'Normale',
      HIGH: 'Haute',
      URGENT: 'Urgente'
    };

    return labels[priority] ?? priority;
  }
}

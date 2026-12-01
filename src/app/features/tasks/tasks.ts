
import { apiErrorMessage } from '../../core/http/api-error';
import { HasRoleDirective } from '../../shared/directives/has-role.directive';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';

import { Task, TaskRequest } from '../../core/models/task.model';
import { Project } from '../../core/models/project.model';
import { TaskService } from '../../core/services/task.service';
import { ProjectService } from '../../core/services/project.service';
import { ConfirmDialogService } from '../../shared/ui/confirm-dialog/confirm-dialog';
import { ToastService } from '../../shared/ui/toast/toast';
import { UiPriorityBadge, UiStatusBadge } from '../../shared/ui/badge/badge';
import { UiButton } from '../../shared/ui/button/button';
import { UiDateField } from '../../shared/ui/date-field/date-field';
import { UiEmptyState } from '../../shared/ui/empty-state/empty-state';
import { UiField } from '../../shared/ui/field/field';
import { UiIcon } from '../../shared/ui/icon/icon';
import { UiModal } from '../../shared/ui/modal/modal';
import { UiProgressBar } from '../../shared/ui/progress-bar/progress-bar';
import { UiSkeleton } from '../../shared/ui/skeleton/skeleton';
import { UiTooltip } from '../../shared/ui/tooltip/tooltip';

@Component({
  selector: 'app-tasks',
  standalone: true,
  imports: [
    HasRoleDirective, CommonModule, FormsModule, UiButton, UiDateField, UiEmptyState, UiField, UiIcon, UiModal,
    UiPriorityBadge, UiProgressBar, UiSkeleton, UiStatusBadge, UiTooltip
  ],
  templateUrl: './tasks.html',
  styleUrl: './tasks.css'
})
export class TasksComponent implements OnInit {

  private readonly taskService = inject(TaskService);

  private readonly toast = inject(ToastService);

  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly projectService = inject(ProjectService);

  readonly tasks = signal<Task[]>([]);
  readonly projects = signal<Project[]>([]);

  readonly loading = signal(false);
  readonly isSaving = signal(false);
  readonly showModal = signal(false);
  readonly errorMessage = signal('');

  readonly searchTerm = signal('');
  readonly selectedProject = signal('');
  readonly selectedStatus = signal('');

  editingTaskId: number | null = null;

  newTask: TaskRequest = this.emptyForm();

  readonly statuses = [
    { value: 'TODO', label: 'À faire' },
    { value: 'IN_PROGRESS', label: 'En cours' },
    { value: 'COMPLETED', label: 'Terminée' },
    { value: 'CANCELLED', label: 'Annulée' }
  ];

  readonly priorities = [
    { value: 'LOW', label: 'Basse' },
    { value: 'NORMAL', label: 'Normale' },
    { value: 'HIGH', label: 'Haute' },
    { value: 'URGENT', label: 'Urgente' }
  ];

  selectedProjectForForm = '';

  readonly filteredTasks = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    const projectId = this.selectedProject();
    const status = this.selectedStatus();

    return this.tasks().filter(task => {
      const matchesTitle = task.title.toLowerCase().includes(term);
      const matchesProject =
        !projectId || String(task.projectId) === projectId;
      const matchesStatus = !status || task.status === status;

      return matchesTitle && matchesProject && matchesStatus;
    });
  });

  ngOnInit(): void {
    this.loadTasks();
    this.loadProjects();
  }

  private emptyForm(): TaskRequest {
    return {
      title: '',
      description: '',
      estimatedDuration: 1,
      startDate: '',
      endDate: '',
      status: 'TODO',
      priority: 'NORMAL'
    };
  }

  loadTasks(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.taskService.getAllTasks().subscribe({
      next: data => {
        this.tasks.set(data);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(apiErrorMessage(error, 'Impossible de récupérer les tâches.'));
        this.loading.set(false);
      }
    });
  }

  loadProjects(): void {
    this.projectService.getProjects().subscribe({
      next: data => this.projects.set(data),
      error: () => { /* déjà journalisée par errorInterceptor */ }
    });
  }

  openCreateModal(): void {
    this.editingTaskId = null;
    this.newTask = this.emptyForm();
    this.selectedProjectForForm = '';
    this.errorMessage.set('');
    this.showModal.set(true);
  }

  editTask(task: Task): void {
    this.editingTaskId = task.id;

    this.newTask = {
      title: task.title,
      description: task.description ?? '',
      estimatedDuration: task.estimatedDuration,
      startDate: task.startDate ?? '',
      endDate: task.endDate ?? '',
      status: task.status,
      priority: task.priority
    };

    this.selectedProjectForForm = String(task.projectId);
    this.errorMessage.set('');
    this.showModal.set(true);
  }

  closeModal(): void {
    if (this.isSaving()) return;

    this.showModal.set(false);
    this.errorMessage.set('');
  }

  saveTask(): void {
    if (!this.newTask.title.trim()) {
      this.errorMessage.set('Le titre de la tâche est obligatoire.');
      return;
    }

    if (this.editingTaskId === null && !this.selectedProjectForForm) {
      this.errorMessage.set('Veuillez sélectionner un projet.');
      return;
    }

    this.isSaving.set(true);
    this.errorMessage.set('');

    const request: TaskRequest = {
      ...this.newTask,
      title: this.newTask.title.trim(),
      description: this.newTask.description.trim()
    };

    const operation = this.editingTaskId === null
      ? this.taskService.createTask(
          Number(this.selectedProjectForForm),
          request
        )
      : this.taskService.updateTask(this.editingTaskId, request);

    const isCreation = this.editingTaskId === null;
    operation.subscribe({
      next: () => {
        this.isSaving.set(false);
        this.showModal.set(false);
        this.toast.success(isCreation ? 'Tâche créée.' : 'Tâche mise à jour.');
        this.loadTasks();
      },
      error: (error: HttpErrorResponse) => {
        this.isSaving.set(false);
        this.errorMessage.set(
          apiErrorMessage(error, `Échec de l'enregistrement (${error.status}).`)
        );
      }
    });
  }

  async deleteTask(id: number): Promise<void> {
    if (!(await this.confirmDialog.confirmDelete('cette tâche', 'La tâche et ses sous-tâches seront supprimées définitivement.'))) {
      return;
    }

    this.taskService.deleteTask(id).subscribe({
      next: () => {
        this.toast.success('Tâche supprimée.');
        this.loadTasks();
      },
      error: (error: HttpErrorResponse) => {
        this.toast.error(apiErrorMessage(error, `Échec de la suppression (${error.status}).`));
      }
    });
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

  projectName(projectId: number): string {
    return this.projects().find(p => p.id === projectId)?.name
      ?? `Projet ${projectId}`;
  }
}

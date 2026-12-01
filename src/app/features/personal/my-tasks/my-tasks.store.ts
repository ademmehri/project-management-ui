import { Injectable, inject, signal } from '@angular/core';
import { Observable, forkJoin, of, tap } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

import { apiErrorMessage } from '../../../core/http/api-error';
import { ProblemResponse } from '../../../core/models/problem.model';
import { Subtask } from '../../../core/models/subtask.model';
import { Task } from '../../../core/models/task.model';
import { AssignmentRole, SubtaskAssignment, WorkflowDecision, WorkflowStage } from '../../../core/models/workflow.model';
import { EmployeeService } from '../../../core/services/employee.service';
import { SubtaskService } from '../../../core/services/subtask.service';
import { TaskService } from '../../../core/services/task.service';
import { SubtaskContext } from './workflow-permissions';
import { ToastService } from '../../../shared/ui/toast/toast';

/**
 * État de la page « Mes sous-tâches » : sous-tâches, tâches, affectations, étapes et problèmes,
 * ainsi que les actions (workflow, démarrage, affectation, signalement de problème).
 */
@Injectable()
export class MyTasksStore {
  private readonly subtaskService = inject(SubtaskService);
  private readonly toast = inject(ToastService);
  private readonly taskService = inject(TaskService);
  private readonly employeeService = inject(EmployeeService);

  readonly subtasks = signal<Subtask[]>([]);
  readonly tasks = signal<Task[]>([]);
  readonly assignments = signal<Record<number, SubtaskAssignment[]>>({});
  readonly stages = signal<Record<number, WorkflowStage>>({});
  readonly problems = signal<Record<number, ProblemResponse[]>>({});

  readonly loading = signal(true);
  /** Sous-tâche dont une action est en cours. */
  readonly actionLoading = signal<number | null>(null);
  readonly errorMessage = signal('');

  context(subtask: Subtask): SubtaskContext {
    return {
      subtask,
      stage: this.stages()[subtask.id] ?? 'DEVELOPMENT',
      assignments: this.assignments()[subtask.id] ?? []
    };
  }

  taskTitle(subtask: Subtask): string {
    return this.tasks().find(task => task.id === subtask.taskId)?.title ?? 'Tâche inconnue';
  }

  // ------------------------------------------------------------------
  // Chargement
  // ------------------------------------------------------------------

  load(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.taskService.getAllTasks().subscribe({
      next: tasks => this.tasks.set(tasks ?? []),
      error: () => { /* déjà journalisée par errorInterceptor */ }
    });

    this.subtaskService.getAllSubtasks().subscribe({
      next: subtasks => {
        this.subtasks.set(subtasks ?? []);
        this.loadWorkflowData(subtasks ?? []);
      },
      error: error => {
        this.errorMessage.set(apiErrorMessage(error, 'Impossible de charger les sous-tâches.'));
        this.loading.set(false);
      }
    });
  }

  /** Affectations, étape et problèmes de chaque sous-tâche (une erreur n'empêche pas l'affichage). */
  private loadWorkflowData(subtasks: Subtask[]): void {
    if (subtasks.length === 0) {
      this.assignments.set({});
      this.stages.set({});
      this.problems.set({});
      this.loading.set(false);
      return;
    }

    forkJoin(subtasks.map(subtask => forkJoin({
      id: of(subtask.id),
      assignments: this.subtaskService.getAssignments(subtask.id).pipe(catchError(() => of([]))),
      stage: this.subtaskService.getWorkflow(subtask.id).pipe(
        map(workflow => workflow.stage),
        catchError(() => of<WorkflowStage>('DEVELOPMENT'))
      ),
      problems: this.subtaskService.getProblemsBySubtask(subtask.id).pipe(catchError(() => of([])))
    }))).subscribe(results => {
      this.assignments.set(Object.fromEntries(results.map(result => [result.id, result.assignments ?? []])));
      this.stages.set(Object.fromEntries(results.map(result => [result.id, result.stage])));
      this.problems.set(Object.fromEntries(results.map(result => [result.id, result.problems ?? []])));
      this.loading.set(false);
    });
  }

  /** Rafraîchit une sous-tâche après une action (affectations, étape et statuts). */
  private refresh(subtaskId: number): void {
    forkJoin({
      assignments: this.subtaskService.getAssignments(subtaskId).pipe(catchError(() => of(null))),
      workflow: this.subtaskService.getWorkflow(subtaskId).pipe(catchError(() => of(null)))
    }).subscribe(({ assignments, workflow }) => {
      if (assignments) {
        this.assignments.update(current => ({ ...current, [subtaskId]: assignments }));
      }
      if (workflow) {
        this.stages.update(current => ({ ...current, [subtaskId]: workflow.stage }));
      }
      this.actionLoading.set(null);
    });

    this.subtaskService.getAllSubtasks().subscribe({
      next: subtasks => this.subtasks.set(subtasks ?? []),
      error: () => { /* déjà journalisée par errorInterceptor */ }
    });
  }

  // ------------------------------------------------------------------
  // Actions
  // ------------------------------------------------------------------

  /** Le développeur affecté démarre la sous-tâche (TODO → IN_PROGRESS). */
  startDevelopment(subtask: Subtask): void {
    this.beginAction(subtask.id);

    this.subtaskService.startSubtask(subtask.id).subscribe({
      next: updated => {
        this.subtasks.update(items => items.map(item =>
          item.id === subtask.id ? { ...item, ...updated, status: 'IN_PROGRESS' } : item
        ));
        this.toast.success('Développement commencé.');
        this.actionLoading.set(null);
      },
      error: error => {
        this.toast.error(apiErrorMessage(error, 'Impossible de démarrer cette sous-tâche.'));
        this.actionLoading.set(null);
      }
    });
  }

  decide(subtask: Subtask, decision: WorkflowDecision, comment?: string): void {
    this.beginAction(subtask.id);

    this.subtaskService.decideWorkflow(subtask.id, { decision, comment }).subscribe({
      next: () => {
        this.toast.success('Action effectuée avec succès.');
        this.refresh(subtask.id);
      },
      error: error => {
        this.toast.error(apiErrorMessage(error, 'Impossible d’effectuer cette action.'));
        this.actionLoading.set(null);
      }
    });
  }

  /** Le testeur enregistre d'abord le problème, puis renvoie la sous-tâche en développement. */
  reportProblemAndFail(subtask: Subtask, comment: string): void {
    this.subtaskService.createProblem(subtask.id, { description: comment }).subscribe({
      next: problem => {
        this.problems.update(current => ({
          ...current,
          [subtask.id]: [...(current[subtask.id] ?? []), problem]
        }));
        this.decide(subtask, 'TEST_FAILED', comment);
      },
      error: error =>
        this.toast.error(apiErrorMessage(error, 'Impossible d’enregistrer le problème signalé.'))
    });
  }

  /** Affecte un employé via SOAP ; l'erreur éventuelle est gérée par la fenêtre appelante. */
  assign(subtaskId: number, employeeId: number, role: AssignmentRole): Observable<unknown> {
    this.actionLoading.set(subtaskId);

    return this.employeeService.assignSubtask(subtaskId, employeeId, role).pipe(
      tap({
        next: () => {
          this.toast.success('Employé affecté avec succès.');
          this.refresh(subtaskId);
        },
        error: () => this.actionLoading.set(null)
      })
    );
  }

  private beginAction(subtaskId: number): void {
    this.actionLoading.set(subtaskId);
    this.errorMessage.set('');
  }
}

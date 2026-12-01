import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';

import { apiErrorMessage } from '../../../core/http/api-error';
import { Employee } from '../../../core/models/employee.model';
import { ProjectPlanResponse } from '../../../core/models/project-plan.model';
import { ProjectDocumentService } from '../../../core/services/project-document.service';
import { PlanEditorComponent } from '../plan-editor/plan-editor';
import { validateGeneratedPlan } from '../plan-validation';
import { ProjectDocumentsStore } from '../project-documents.store';
import { PLAN_GENERATION_STEPS, UiAiLoader } from '../../../shared/ui/ai-loader/ai-loader';
import { UiAiBadge } from '../../../shared/ui/badge/badge';
import { UiButton } from '../../../shared/ui/button/button';
import { UiIcon } from '../../../shared/ui/icon/icon';
import { UiModal } from '../../../shared/ui/modal/modal';
import { UiSkeleton } from '../../../shared/ui/skeleton/skeleton';
import { ToastService } from '../../../shared/ui/toast/toast';

/**
 * Génération automatique d'un projet à partir de son cahier des charges :
 * 1. configuration (remplacement des tâches, affectation automatique) ;
 * 2. génération du plan par Ollama (GraphQL) puis édition ;
 * 3. confirmation et création des tâches, sous-tâches et affectations.
 */
@Component({
  selector: 'app-plan-generation-dialog',
  standalone: true,
  imports: [FormsModule, PlanEditorComponent, UiAiBadge, UiAiLoader, UiButton, UiIcon, UiModal, UiSkeleton],
  templateUrl: './plan-generation-dialog.html',
  styleUrl: './plan-generation-dialog.css'
})
export class PlanGenerationDialogComponent {
  private readonly documentService = inject(ProjectDocumentService);
  private readonly store = inject(ProjectDocumentsStore);
  private readonly toast = inject(ToastService);
  /** Requête de génération en cours (annulable). */
  private generation?: Subscription;

  readonly generationSteps = PLAN_GENERATION_STEPS;
  readonly showAllRequirements = signal(false);

  readonly projectId = input.required<number>();
  readonly employees = input<Employee[]>([]);
  readonly loadingEmployees = input(false);
  readonly employeeError = input('');

  /** Plan enregistré : la liste des projets doit être actualisée. */
  readonly saved = output<void>();
  readonly closed = output<void>();

  readonly overwriteExistingTasks = signal(false);
  readonly autoAssign = signal(true);
  readonly isGenerating = signal(false);
  readonly isSavingPlan = signal(false);
  readonly generationError = signal('');
  readonly generatedPlan = signal<ProjectPlanResponse | null>(null);

  readonly analysis = computed(() => this.store.analyses()[this.projectId()]);
  readonly busy = computed(() => this.isGenerating() || this.isSavingPlan());

  /** Étape affichée : 1 paramètres, 2 génération, 3 revue du plan. */
  readonly step = computed(() => (this.generatedPlan() ? 3 : this.isGenerating() ? 2 : 1));

  readonly totalPoints = computed(() => (this.generatedPlan()?.tasks ?? [])
    .flatMap(task => task.subtasks)
    .reduce((sum, story) => sum + (story.storyPoints ?? 0), 0));

  /** Abandonne l'attente de la réponse d'Ollama et revient aux paramètres. */
  cancelGeneration(): void {
    this.generation?.unsubscribe();
    this.generation = undefined;
    this.isGenerating.set(false);
    this.store.setMessage(this.projectId(), 'Génération annulée. Vous pouvez la relancer à tout moment.');
    this.toast.info('La génération du plan a été annulée.');
  }

  close(): void {
    if (!this.busy()) {
      this.closed.emit();
    }
  }

  generate(): void {
    const projectId = this.projectId();
    const documentId = this.store.documentIds()[projectId];

    if (this.busy()) {
      return;
    }

    if (!documentId) {
      this.generationError.set('Aucun cahier des charges PDF associé à ce projet.');
      return;
    }

    this.isGenerating.set(true);
    this.generationError.set('');
    this.generatedPlan.set(null);
    this.store.setMessage(projectId, 'Ollama analyse les exigences et prépare le plan du projet...');

    this.generation = this.documentService.generatePlan(documentId).subscribe({
      next: response => {
        this.isGenerating.set(false);

        if (response.errors?.length) {
          this.generationError.set(response.errors[0].message);
          return;
        }

        const plan = response.data?.generateProjectPlan;

        if (!plan || !plan.tasks?.length) {
          this.generationError.set('Aucun plan exploitable n’a été retourné par Ollama.');
          return;
        }

        // Les quatre affectations de chaque sous-tâche sont choisies dans l'éditeur.
        this.generatedPlan.set({
          ...plan,
          tasks: plan.tasks.map(task => ({
            ...task,
            subtasks: task.subtasks.map(subtask => ({
              ...subtask,
              developerId: null,
              testerId: null,
              projectManagerId: null,
              integratorId: null
            }))
          }))
        });

        this.store.setMessage(
          projectId,
          `Plan IA généré : ${plan.totalTasks} tâche(s) et ${plan.totalSubtasks} sous-tâche(s). ` +
            'Vérifiez-le avant confirmation.'
        );
      },
      error: (error: HttpErrorResponse) => {
        this.isGenerating.set(false);
        this.generationError.set(apiErrorMessage(error, `Échec de la génération IA (${error.status}).`));
      }
    });
  }

  save(): void {
    const plan = this.generatedPlan();
    const projectId = this.projectId();

    if (!plan || this.busy()) {
      return;
    }

    const validationError = validateGeneratedPlan(plan, this.autoAssign());

    if (validationError) {
      this.generationError.set(validationError);
      return;
    }

    this.isSavingPlan.set(true);
    this.generationError.set('');

    this.documentService
      .savePlan(projectId, plan.tasks, this.overwriteExistingTasks(), this.autoAssign())
      .subscribe({
        next: response => {
          this.isSavingPlan.set(false);

          if (response.errors?.length) {
            this.generationError.set(response.errors[0].message);
            return;
          }

          const result = response.data?.createTasksFromPlan;

          if (!result) {
            this.generationError.set('Le backend n’a retourné aucun résultat de sauvegarde.');
            return;
          }

          this.store.setMessage(
            projectId,
            `${result.tasksCreated} tâche(s), ${result.subtasksCreated} sous-tâche(s) créées. ` +
              `${result.assignmentsCreated} affectation(s) réalisées. ` +
              `${result.unassignedSubtasks} sous-tâche(s) avec des rôles non affectés.`
          );
          this.saved.emit();
        },
        error: (error: HttpErrorResponse) => {
          this.isSavingPlan.set(false);
          this.generationError.set(apiErrorMessage(error, `Échec de la sauvegarde (${error.status}).`));
        }
      });
  }
}

import { Component, computed, inject, input, output } from '@angular/core';

import { Subtask } from '../../../../core/models/subtask.model';
import { WorkflowDecision, WorkflowStage } from '../../../../core/models/workflow.model';
import { AssignableRole } from '../employee-qualification';
import { formatDate, priorityLabel, roleLabel, stageLabel, statusLabel } from '../my-tasks-labels';
import { MyTasksStore } from '../my-tasks.store';
import {
  PersonalActor,
  canApprove,
  canAssign,
  canIntegrate,
  canStartDevelopment,
  canSubmitForTest,
  canTest
} from '../workflow-permissions';
import { UiAvatar } from '../../../../shared/ui/avatar/avatar';
import { UiPriorityBadge, UiStatusBadge } from '../../../../shared/ui/badge/badge';
import { UiButton } from '../../../../shared/ui/button/button';
import { UiIcon } from '../../../../shared/ui/icon/icon';
import { UiTooltip } from '../../../../shared/ui/tooltip/tooltip';

/** Décision du workflow nécessitant un commentaire (retour en développement). */
export type RejectionDecision = Extract<WorkflowDecision, 'TEST_FAILED' | 'REQUEST_CHANGES'>;

const STAGE_ORDER: WorkflowStage[] = ['DEVELOPMENT', 'TESTING', 'PROJECT_REVIEW', 'INTEGRATION', 'DONE'];

/** Étapes affichées dans la frise du workflow. */
const STEPS: { stage: WorkflowStage; label: string }[] = [
  { stage: 'DEVELOPMENT', label: 'Développement' },
  { stage: 'TESTING', label: 'Test' },
  { stage: 'PROJECT_REVIEW', label: 'Validation' },
  { stage: 'INTEGRATION', label: 'Intégration' }
];

/** Carte d'une sous-tâche : informations, progression du workflow, affectations et actions. */
@Component({
  selector: 'app-task-card',
  standalone: true,
  imports: [UiAvatar, UiButton, UiIcon, UiPriorityBadge, UiStatusBadge, UiTooltip],
  templateUrl: './task-card.html',
  styleUrl: './task-card.css'
})
export class TaskCardComponent {
  readonly store = inject(MyTasksStore);

  readonly subtask = input.required<Subtask>();
  readonly actor = input<PersonalActor | null>(null);

  /** Ouverture de la fenêtre de commentaire (retour en développement). */
  readonly rejectionRequested = output<RejectionDecision>();
  /** Ouverture de la fenêtre d'affectation pour un rôle. */
  readonly assignmentRequested = output<AssignableRole>();

  readonly context = computed(() => this.store.context(this.subtask()));
  readonly stage = computed(() => this.context().stage);
  readonly busy = computed(() => this.store.actionLoading() === this.subtask().id);
  readonly problems = computed(() => this.store.problems()[this.subtask().id] ?? []);
  readonly taskTitle = computed(() => this.store.taskTitle(this.subtask()));

  readonly canStart = computed(() => canStartDevelopment(this.actor(), this.context()));
  readonly canSubmit = computed(() => canSubmitForTest(this.actor(), this.context()));
  readonly canTest = computed(() => canTest(this.actor(), this.context()));
  readonly canApprove = computed(() => canApprove(this.actor(), this.context()));
  readonly canIntegrate = computed(() => canIntegrate(this.actor(), this.context()));
  readonly canAssign = computed(() => canAssign(this.actor(), this.context()));

  readonly steps = STEPS;
  readonly stageLabel = stageLabel;
  readonly statusLabel = statusLabel;
  readonly priorityLabel = priorityLabel;
  readonly roleLabel = roleLabel;
  readonly formatDate = formatDate;

  /** L'étape a déjà été franchie. */
  isDone(stage: WorkflowStage): boolean {
    return STAGE_ORDER.indexOf(this.stage()) > STAGE_ORDER.indexOf(stage);
  }

  start(): void {
    if (this.canStart()) {
      this.store.startDevelopment(this.subtask());
    }
  }

  decide(decision: WorkflowDecision): void {
    this.store.decide(this.subtask(), decision);
  }
}

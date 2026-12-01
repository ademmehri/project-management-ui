import { Subtask } from '../../../core/models/subtask.model';
import { AssignmentRole, SubtaskAssignment, WorkflowStage } from '../../../core/models/workflow.model';

/** Utilisateur de l'espace personnel : un employé agissant avec un rôle. */
export interface PersonalActor {
  employeeId: number;
  role: AssignmentRole;
  employeeName?: string;
}

/** Contexte d'une sous-tâche pour le calcul des droits. */
export interface SubtaskContext {
  subtask: Subtask;
  stage: WorkflowStage;
  assignments: SubtaskAssignment[];
}

function status(context: SubtaskContext): string {
  return String(context.subtask.status ?? '').toUpperCase();
}

export function findMyAssignment(actor: PersonalActor | null, context: SubtaskContext): SubtaskAssignment | undefined {
  if (!actor) {
    return undefined;
  }

  return context.assignments.find(assignment =>
    Number(assignment.employeeId) === Number(actor.employeeId) && assignment.role === actor.role
  );
}

export function hasRoleAssignment(context: SubtaskContext, role: AssignmentRole): boolean {
  return context.assignments.some(assignment => assignment.role === role);
}

function isAssigned(actor: PersonalActor | null, context: SubtaskContext, role: AssignmentRole): boolean {
  return actor?.role === role && !!findMyAssignment(actor, context);
}

export function canStartDevelopment(actor: PersonalActor | null, context: SubtaskContext): boolean {
  return isAssigned(actor, context, 'DEVELOPER') && status(context) === 'TODO' && context.stage === 'DEVELOPMENT';
}

export function canSubmitForTest(actor: PersonalActor | null, context: SubtaskContext): boolean {
  return isAssigned(actor, context, 'DEVELOPER')
    && status(context) === 'IN_PROGRESS'
    && context.stage === 'DEVELOPMENT'
    && hasRoleAssignment(context, 'TESTER');
}

export function canTest(actor: PersonalActor | null, context: SubtaskContext): boolean {
  return isAssigned(actor, context, 'TESTER') && status(context) === 'IN_PROGRESS' && context.stage === 'TESTING';
}

/** Le Product Owner (rôle d'affectation PROJECT_MANAGER) affecté valide en PROJECT_REVIEW. */
export function canApprove(actor: PersonalActor | null, context: SubtaskContext): boolean {
  return isAssigned(actor, context, 'PROJECT_MANAGER') && context.stage === 'PROJECT_REVIEW';
}

export function canIntegrate(actor: PersonalActor | null, context: SubtaskContext): boolean {
  return isAssigned(actor, context, 'INTEGRATOR') && context.stage === 'INTEGRATION';
}

export function canAssign(actor: PersonalActor | null, context: SubtaskContext): boolean {
  return actor?.role === 'PROJECT_MANAGER'
    && context.stage !== 'DONE'
    && status(context) !== 'COMPLETED'
    && status(context) !== 'CANCELLED';
}

/**
 * Sous-tâches visibles dans l'espace personnel :
 * - chef de projet : les sous-tâches actives (toutes si les archives sont affichées) ;
 * - autres rôles : les sous-tâches qui leur sont affectées, à l'étape qui les concerne
 *   (le testeur en TESTING, l'intégrateur en INTEGRATION).
 */
export function isVisible(actor: PersonalActor | null, context: SubtaskContext, showArchived: boolean): boolean {
  if (!actor) {
    return false;
  }

  if (actor.role === 'PROJECT_MANAGER') {
    return showArchived || status(context) === 'TODO' || status(context) === 'IN_PROGRESS';
  }

  if (!findMyAssignment(actor, context)) {
    return false;
  }

  if (actor.role === 'TESTER') {
    return context.stage === 'TESTING';
  }

  if (actor.role === 'INTEGRATOR') {
    return context.stage === 'INTEGRATION';
  }

  return true;
}

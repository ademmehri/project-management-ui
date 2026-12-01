import { CurrentUser } from '../../../core/models/auth.model';
import { AssignmentRole, SubtaskAssignment, WorkflowDecision } from '../../../core/models/workflow.model';

/** Colonnes du Scrum board : « À faire » puis les étapes du workflow. */
export type BoardColumn = 'TODO' | 'DEVELOPMENT' | 'TESTING' | 'PROJECT_REVIEW' | 'INTEGRATION' | 'DONE';

export const BOARD_COLUMNS: { id: BoardColumn; label: string }[] = [
  { id: 'TODO', label: 'À faire' },
  { id: 'DEVELOPMENT', label: 'Développement' },
  { id: 'TESTING', label: 'Tests' },
  { id: 'PROJECT_REVIEW', label: 'Validation PO' },
  { id: 'INTEGRATION', label: 'Intégration' },
  { id: 'DONE', label: 'Terminé' }
];

/** Déplacement autorisé : démarrage, ou décision du workflow (avec commentaire pour un retour arrière). */
export type BoardMove =
  | { kind: 'start'; role: AssignmentRole }
  | { kind: 'decision'; decision: WorkflowDecision; role: AssignmentRole; requiresComment: boolean };

const MOVES: Partial<Record<BoardColumn, Partial<Record<BoardColumn, BoardMove>>>> = {
  TODO: { DEVELOPMENT: { kind: 'start', role: 'DEVELOPER' } },
  DEVELOPMENT: {
    TESTING: { kind: 'decision', decision: 'SUBMIT_FOR_TEST', role: 'DEVELOPER', requiresComment: false }
  },
  TESTING: {
    PROJECT_REVIEW: { kind: 'decision', decision: 'TEST_PASSED', role: 'TESTER', requiresComment: false },
    DEVELOPMENT: { kind: 'decision', decision: 'TEST_FAILED', role: 'TESTER', requiresComment: true }
  },
  PROJECT_REVIEW: {
    INTEGRATION: { kind: 'decision', decision: 'APPROVE', role: 'PROJECT_MANAGER', requiresComment: false },
    DEVELOPMENT: { kind: 'decision', decision: 'REQUEST_CHANGES', role: 'PROJECT_MANAGER', requiresComment: true }
  },
  INTEGRATION: {
    DONE: { kind: 'decision', decision: 'INTEGRATE', role: 'INTEGRATOR', requiresComment: false }
  }
};

/** Déplacement correspondant à un changement de colonne, ou `null` s'il est interdit. */
export function boardMove(from: BoardColumn, to: BoardColumn): BoardMove | null {
  return MOVES[from]?.[to] ?? null;
}

/**
 * L'utilisateur peut-il faire ce déplacement ? Il faut le rôle d'affectation de la transition
 * et être affecté à la story avec ce rôle (ADMIN : toujours). Le backend fait foi.
 */
export function canMove(user: CurrentUser | null, assignments: SubtaskAssignment[], move: BoardMove): boolean {
  if (!user) {
    return false;
  }
  if (user.role === 'ADMIN') {
    return true;
  }
  return user.assignmentRole === move.role
    && assignments.some(assignment => assignment.role === move.role && assignment.employeeId === user.employeeId);
}

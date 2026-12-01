/** Rôles d'affectation d'une sous-tâche (enum AssignmentRole du backend). */
export type AssignmentRole =
  | 'DEVELOPER'
  | 'TESTER'
  | 'PROJECT_MANAGER'
  | 'INTEGRATOR';

/** Étapes du circuit de validation (enum WorkflowStage du backend). */
export type WorkflowStage =
  | 'DEVELOPMENT'
  | 'TESTING'
  | 'PROJECT_REVIEW'
  | 'INTEGRATION'
  | 'DONE';

/** Décisions possibles (enum WorkflowDecision du backend). */
export type WorkflowDecision =
  | 'SUBMIT_FOR_TEST'
  | 'TEST_PASSED'
  | 'TEST_FAILED'
  | 'APPROVE'
  | 'REQUEST_CHANGES'
  | 'INTEGRATE';

export interface SubtaskAssignment {
  id: number;
  employeeId: number;
  employeeName: string;
  role: AssignmentRole;
  assignedAt: string;
}

export interface WorkflowHistory {
  id: number;
  fromStage: WorkflowStage;
  toStage: WorkflowStage;
  decision: string;
  comment?: string;
  createdAt: string;
}

/** Réponse de GET /api/subtasks/{id}/workflow. */
export interface WorkflowData {
  stage: WorkflowStage;
  history: WorkflowHistory[];
  assignments: SubtaskAssignment[];
}

export interface WorkflowRequest {
  decision: WorkflowDecision;
  comment?: string;
}

export interface AssignmentSuggestion {
  role: AssignmentRole;
  employeeId: number;
  employeeName: string;
  position?: string;
  score: number;
  onLeave: boolean;
  currentAssignments: number;
  /** Points de stories non acceptées du sprint actif déjà affectées. */
  activeSprintPoints: number;
  /** Détail du score : compétences, séniorité, historique, charge. */
  factors: { label: string; points: number }[];
}

/** Document (cahier des charges PDF) importé pour un projet. */
export interface UploadedProjectDocument {
  id: number;
  filename: string;
  contentType: string;
  uploadedAt: string;
  extractedCharacters: number;
}

export interface RequirementAnalysis {
  documentId: number;
  filename: string;
  extractedCharacters: number;
  requirements: {
    reference: string;
    description: string;
  }[];
  notice: string;
}

/** Story générée au format Scrum (les champs Scrum peuvent manquer dans un ancien plan). */
export interface GeneratedSubtask {
  title: string;
  description: string;
  estimatedDuration: number;
  priority: string;
  role: string;
  asA?: string | null;
  iWant?: string | null;
  soThat?: string | null;
  acceptanceCriteria?: string[] | null;
  /** Fibonacci : 1, 2, 3, 5, 8, 13. */
  storyPoints?: number | null;
  /** Titres des stories du plan dont celle-ci dépend. */
  dependencies?: string[] | null;
  requiredSkills?: string[] | null;

  // Employés sélectionnés pour les quatre étapes du workflow
  developerId?: number | null;
  testerId?: number | null;
  projectManagerId?: number | null;
  integratorId?: number | null;
}

export interface GeneratedTask {
  title: string;
  description: string;
  estimatedDuration: number;
  priority: string;
  subtasks: GeneratedSubtask[];
}

export interface ProjectPlanResponse {
  projectId: number;
  documentName: string;
  summary: string;
  tasks: GeneratedTask[];
  totalTasks: number;
  totalSubtasks: number;
  notice: string;
}

export interface GenerationResult {
  projectId: number;
  tasksCreated: number;
  subtasksCreated: number;
  assignmentsCreated: number;
  unassignedSubtasks: number;
  notice: string;
}

/** Enveloppe standard d'une réponse GraphQL. */
export interface GraphqlResponse<T> {
  data?: T;
  errors?: {
    message: string;
  }[];
}

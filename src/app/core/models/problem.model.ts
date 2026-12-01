export interface ProblemRequest {
  description: string;
}

export interface ProblemResponse {
  id: number;
  taskId: number;
  subtaskId: number;
  projectId: number;
  description: string;
}


export interface Task {
  id: number;
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  estimatedDuration: number;
  progress: number;
  priority: string;
  status: string;
  projectId: number;
}

export interface TaskRequest {
  title: string;
  description: string;
  estimatedDuration: number;
  startDate: string;
  endDate: string;
  status: string;
  priority: string;
}

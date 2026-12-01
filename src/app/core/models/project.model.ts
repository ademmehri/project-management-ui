export type ProjectStatus =
  | 'PREPARATION'
  | 'IN_PROGRESS'
  | 'SUSPENDED'
  | 'COMPLETED'
  | 'CANCELLED';

export interface Project {
  id: number;
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  status: ProjectStatus;
  progress: number;
  productOwnerId?: number | null;
  productOwnerName?: string | null;
  scrumMasterId?: number | null;
  scrumMasterName?: string | null;
  memberIds?: number[];
  tasks?: number;
  subtasks?: number;
}

export interface ProjectRequest {
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  status: ProjectStatus;
  productOwnerId: number | null;
  scrumMasterId: number | null;
  memberIds: number[];
}

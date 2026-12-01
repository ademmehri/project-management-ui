import { WorkflowStage } from './workflow.model';

/** Échelle de Fibonacci autorisée pour les points d'une story. */
export const STORY_POINTS = [1, 2, 3, 5, 8, 13] as const;

/** Story (sous-tâche). `sprintId` nul = story dans le Product Backlog. */
export interface Subtask {
  id: number;
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  estimatedDuration: number;
  priority: string;
  status: string;
  taskId: number;
  asA?: string | null;
  iWant?: string | null;
  soThat?: string | null;
  acceptanceCriteria?: string | null;
  storyPoints?: number | null;
  backlogOrder?: number | null;
  sprintId?: number | null;
  workflowStage?: WorkflowStage;
  acceptedAt?: string | null;
  /** Compétences séparées par des virgules. */
  requiredSkills?: string | null;
  dependencyIds?: number[];
}

export interface SubtaskRequest {
  title: string;
  description: string;
  estimatedDuration: number;
  startDate: string;
  endDate: string;
  status: string;
  priority: string;
  asA?: string | null;
  iWant?: string | null;
  soThat?: string | null;
  acceptanceCriteria?: string | null;
  storyPoints?: number | null;
  requiredSkills?: string | null;
}

/** « En tant que …, je veux … afin de … » (vide si la story n'utilise pas ce format). */
export function storySentence(story: Pick<Subtask, 'asA' | 'iWant' | 'soThat'>): string {
  if (!story.asA && !story.iWant) {
    return '';
  }
  const parts = [`En tant que ${story.asA ?? '…'}, je veux ${story.iWant ?? '…'}`];
  if (story.soThat) {
    parts.push(`afin de ${story.soThat}`);
  }
  return parts.join(' ');
}

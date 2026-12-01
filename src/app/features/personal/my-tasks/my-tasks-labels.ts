import { WorkflowStage } from '../../../core/models/workflow.model';

const STAGE_LABELS: Record<WorkflowStage, string> = {
  DEVELOPMENT: 'Développement',
  TESTING: 'En test',
  PROJECT_REVIEW: 'En attente de validation',
  INTEGRATION: 'En intégration',
  DONE: 'Terminée'
};

const STATUS_LABELS: Record<string, string> = {
  TODO: 'À faire',
  IN_PROGRESS: 'En cours',
  COMPLETED: 'Terminée',
  CANCELLED: 'Annulée'
};

const PRIORITY_LABELS: Record<string, string> = {
  LOW: 'Faible',
  NORMAL: 'Normale',
  HIGH: 'Élevée',
  URGENT: 'Urgente'
};

const ROLE_LABELS: Record<string, string> = {
  DEVELOPER: 'Développeur',
  TESTER: 'Testeur',
  PROJECT_MANAGER: 'Chef de projet',
  INTEGRATOR: 'Intégrateur'
};

export const stageLabel = (stage: WorkflowStage): string => STAGE_LABELS[stage] ?? stage;
export const statusLabel = (status: string): string => STATUS_LABELS[status] ?? status;
export const priorityLabel = (priority: string): string => PRIORITY_LABELS[priority] ?? priority;
export const roleLabel = (role: string): string => ROLE_LABELS[role] ?? role;

export function formatDate(date: string | Date | undefined): string {
  if (!date) {
    return 'Non définie';
  }

  const parsed = new Date(date);
  return isNaN(parsed.getTime()) ? 'Non définie' : parsed.toLocaleDateString('fr-FR');
}

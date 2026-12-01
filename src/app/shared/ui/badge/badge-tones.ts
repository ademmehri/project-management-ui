/**
 * Correspondances valeur métier → couleur (tone) + libellé, utilisées par les badges.
 * Une seule source de vérité pour que priorités, statuts et étapes aient la même
 * couleur sur toutes les pages.
 */
export type BadgeTone =
  | 'neutral' | 'primary' | 'info' | 'success' | 'warning' | 'orange' | 'danger' | 'violet' | 'cyan' | 'ai' | 'outline' | 'solid';

export interface ToneLabel { tone: BadgeTone; label: string; }

export const PRIORITY_BADGES: Record<string, ToneLabel> = {
  LOW: { tone: 'neutral', label: 'Basse' },
  NORMAL: { tone: 'info', label: 'Normale' },
  MEDIUM: { tone: 'info', label: 'Moyenne' },
  HIGH: { tone: 'orange', label: 'Haute' },
  URGENT: { tone: 'danger', label: 'Urgente' },
  CRITICAL: { tone: 'danger', label: 'Critique' }
};

export const PROJECT_STATUS_BADGES: Record<string, ToneLabel> = {
  PREPARATION: { tone: 'neutral', label: 'En préparation' },
  IN_PROGRESS: { tone: 'primary', label: 'En cours' },
  SUSPENDED: { tone: 'warning', label: 'Suspendu' },
  COMPLETED: { tone: 'success', label: 'Terminé' },
  CANCELLED: { tone: 'danger', label: 'Annulé' }
};

export const TASK_STATUS_BADGES: Record<string, ToneLabel> = {
  TODO: { tone: 'neutral', label: 'À faire' },
  IN_PROGRESS: { tone: 'primary', label: 'En cours' },
  COMPLETED: { tone: 'success', label: 'Terminée' },
  CANCELLED: { tone: 'danger', label: 'Annulée' }
};

export const SPRINT_STATUS_BADGES: Record<string, ToneLabel> = {
  PLANNED: { tone: 'info', label: 'Planifié' },
  ACTIVE: { tone: 'success', label: 'En cours' },
  CLOSED: { tone: 'neutral', label: 'Clôturé' }
};

/** Étapes du workflow : même couleur que l'accent de la colonne du Scrum board. */
export const STAGE_BADGES: Record<string, ToneLabel> = {
  TODO: { tone: 'neutral', label: 'À faire' },
  DEVELOPMENT: { tone: 'primary', label: 'Développement' },
  TESTING: { tone: 'violet', label: 'Test' },
  PROJECT_REVIEW: { tone: 'warning', label: 'Revue projet' },
  INTEGRATION: { tone: 'cyan', label: 'Intégration' },
  DONE: { tone: 'success', label: 'Terminé' }
};

/** Couleur CSS d'accent d'une étape (liseré de colonne, pastille). */
export const STAGE_COLORS: Record<string, string> = {
  TODO: 'var(--stage-todo)',
  DEVELOPMENT: 'var(--stage-development)',
  TESTING: 'var(--stage-testing)',
  PROJECT_REVIEW: 'var(--stage-review)',
  INTEGRATION: 'var(--stage-integration)',
  DONE: 'var(--stage-done)'
};

export const ROLE_BADGES: Record<string, ToneLabel> = {
  ADMIN: { tone: 'solid', label: 'Administrateur' },
  PRODUCT_OWNER: { tone: 'violet', label: 'Product Owner' },
  SCRUM_MASTER: { tone: 'cyan', label: 'Scrum Master' },
  PROJECT_MANAGER: { tone: 'warning', label: 'Chef de projet' },
  DEVELOPER: { tone: 'primary', label: 'Développeur' },
  TESTER: { tone: 'orange', label: 'Testeur' },
  INTEGRATOR: { tone: 'success', label: 'Intégrateur' }
};

export const LEAVE_STATUS_BADGES: Record<string, ToneLabel> = {
  PENDING: { tone: 'warning', label: 'En attente' },
  APPROVED: { tone: 'success', label: 'Approuvé' },
  REJECTED: { tone: 'danger', label: 'Refusé' },
  CANCELLED: { tone: 'neutral', label: 'Annulé' }
};

export type BadgeKind = 'priority' | 'project' | 'task' | 'sprint' | 'stage' | 'role' | 'leave';

export const BADGE_MAPS: Record<BadgeKind, Record<string, ToneLabel>> = {
  priority: PRIORITY_BADGES,
  project: PROJECT_STATUS_BADGES,
  task: TASK_STATUS_BADGES,
  sprint: SPRINT_STATUS_BADGES,
  stage: STAGE_BADGES,
  role: ROLE_BADGES,
  leave: LEAVE_STATUS_BADGES
};

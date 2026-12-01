/** Modèles Scrum : backlog, sprints, board, cérémonies et indicateurs. */
import { Subtask } from './subtask.model';
import { SubtaskAssignment } from './workflow.model';

export type SprintStatus = 'PLANNED' | 'ACTIVE' | 'CLOSED';

export const SPRINT_STATUS_LABELS: Record<SprintStatus, string> = {
  PLANNED: 'Planifié',
  ACTIVE: 'En cours',
  CLOSED: 'Clôturé'
};

export interface Sprint {
  id: number;
  name: string;
  goal: string | null;
  startDate: string;
  endDate: string;
  status: SprintStatus;
  projectId: number;
  storyCount: number;
  /** Points des stories actuellement dans le sprint. */
  plannedPoints: number;
  /** Points des stories acceptées par le Product Owner. */
  acceptedPoints: number;
  /** Points engagés au démarrage. */
  committedPoints: number | null;
  /** Points acceptés à la clôture. */
  completedPoints: number | null;
  startedAt: string | null;
  closedAt: string | null;
}

export interface SprintRequest {
  name: string;
  goal: string;
  startDate: string;
  endDate: string;
}

export interface MemberCapacity {
  employeeId: number;
  name: string;
  workingDays: number;
  leaveDays: number;
  availableDays: number;
}

export interface Capacity {
  sprintId: number;
  workingDays: number;
  members: MemberCapacity[];
  availableManDays: number;
  pointsPerDay: number;
  /** HISTORY : moyenne des sprints clôturés ; DEFAULT : app.scrum.points-per-day. */
  velocitySource: 'HISTORY' | 'DEFAULT';
  closedSprintsUsed: number;
  capacityPoints: number;
  plannedPoints: number;
  unestimatedStories: number;
  overCommitted: boolean;
}

/** Carte du Scrum board : story, colonne (« TODO » = À faire, sinon l'étape) et affectations. */
export interface BoardCard {
  story: Subtask;
  column: 'TODO' | 'DEVELOPMENT' | 'TESTING' | 'PROJECT_REVIEW' | 'INTEGRATION' | 'DONE';
  assignments: SubtaskAssignment[];
}

export interface BoardView {
  sprint: Sprint;
  cards: BoardCard[];
}

/** Point d'un membre au Daily Scrum. */
export interface DailyEntry {
  id: number;
  employeeId: number;
  employeeName: string;
  yesterday: string | null;
  today: string | null;
  blockers: string | null;
  blockerStoryId: number | null;
  blockerStoryTitle: string | null;
  /** Problème créé pour l'obstacle (story concernée). */
  problemId: number | null;
  updatedAt: string;
}

export interface DailyView {
  sprintId: number;
  date: string;
  updates: DailyEntry[];
  missingMembers: string[];
  blockerCount: number;
}

export interface DailyUpdateRequest {
  date?: string;
  yesterday: string;
  today: string;
  blockers: string;
  blockerStoryId: number | null;
}

export type RetroCategory = 'WENT_WELL' | 'TO_IMPROVE' | 'ACTION';

export interface RetroItem {
  id: number;
  sprintId: number;
  category: RetroCategory;
  text: string;
  /** Identifiant de connexion de l'auteur. */
  author: string;
  done: boolean;
  createdAt: string;
}

export interface BurndownPoint {
  date: string;
  /** Reste idéal (décroissance linéaire). */
  ideal: number;
  /** Reste réel ; `null` pour les jours à venir. */
  remaining: number | null;
}

export interface Burndown {
  sprintId: number;
  sprintName: string;
  totalPoints: number;
  points: BurndownPoint[];
}

export interface SprintMetric {
  sprintId: number;
  name: string;
  status: SprintStatus;
  committedPoints: number;
  completedPoints: number;
  completionRate: number | null;
}

export interface ProjectMetrics {
  projectId: number;
  sprints: SprintMetric[];
  /** Moyenne des points acceptés sur les 3 derniers sprints clôturés. */
  averageVelocity: number | null;
  /** Points acceptés / engagés sur les sprints clôturés (0 à 1). */
  completionRate: number | null;
  backlogStories: number;
  backlogPoints: number;
}

/** Proposition de contenu de sprint (à valider par le Product Owner). */
export interface PlanningSuggestion {
  sprintId: number;
  /** Capacité réelle (jours disponibles × vélocité par jour-personne). */
  capacityPoints: number;
  /** Vélocité moyenne des 3 derniers sprints clôturés, ramenée aux jours disponibles. */
  velocityPoints: number | null;
  velocitySprints: number;
  /** Objectif retenu : le plus petit des deux. */
  targetPoints: number;
  plannedPoints: number;
  suggestedPoints: number;
  suggested: { story: Subtask; reason: string }[];
  skipped: { story: Subtask; reason: string }[];
}

/** Alerte du tableau de bord (sprint en retard, employé surchargé). */
export interface Alert {
  type: 'LATE_SPRINT' | 'OVERLOADED_EMPLOYEE';
  severity: 'WARNING' | 'CRITICAL';
  title: string;
  message: string;
  projectId: number;
  projectName: string;
  sprintId: number;
  employeeId: number | null;
}

/** Actions d'amélioration proposées par l'IA (3 à 5). */
export interface RetroSuggestions {
  sprintId: number;
  actions: { text: string; reason: string | null }[];
  notice: string;
}

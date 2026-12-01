import { AssignmentRole } from './workflow.model';

/** Rôles applicatifs (enum UserRole du backend). */
export type UserRole =
  | 'ADMIN'
  | 'PRODUCT_OWNER'
  | 'SCRUM_MASTER'
  | 'DEVELOPER'
  | 'TESTER'
  | 'INTEGRATOR';

/** Utilisateur connecté (GET /api/auth/me). */
export interface CurrentUser {
  id: number;
  username: string;
  role: UserRole;
  employeeId: number | null;
  displayName: string;
  /** Rôle d'affectation correspondant (espace personnel), `null` pour ADMIN et SCRUM_MASTER. */
  assignmentRole: AssignmentRole | null;
}

/** Réponse de POST /api/auth/login. */
export interface AuthResponse {
  token: string;
  expiresAt: string;
  user: CurrentUser;
}

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: 'Administrateur',
  PRODUCT_OWNER: 'Product Owner',
  SCRUM_MASTER: 'Scrum Master',
  DEVELOPER: 'Développeur',
  TESTER: 'Testeur',
  INTEGRATOR: 'Intégrateur'
};

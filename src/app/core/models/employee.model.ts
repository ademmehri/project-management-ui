
export type Seniority = 'JUNIOR' | 'CONFIRMED' | 'SENIOR';

export const SENIORITY_LABELS: Record<Seniority, string> = {
  JUNIOR: 'Junior',
  CONFIRMED: 'Confirmé',
  SENIOR: 'Senior'
};

export interface Employee {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  position?: string;
  department?: string;
  phone?: string;
  hireDate?: string;
  active: boolean;
  /** Compétences séparées par des virgules. */
  skills?: string;
  seniority?: Seniority | null;
}

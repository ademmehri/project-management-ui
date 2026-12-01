import { Employee } from '../../../core/models/employee.model';
import { SubtaskAssignment } from '../../../core/models/workflow.model';

/** Rôles affectables depuis l'espace personnel du chef de projet. */
export type AssignableRole = 'DEVELOPER' | 'TESTER' | 'INTEGRATOR';

const QUALIFICATION_KEYWORDS: Record<AssignableRole, string[]> = {
  DEVELOPER: ['developer', 'developpeur', 'developpeuse', 'developpeurlogiciel', 'softwaredeveloper'],
  TESTER: ['tester', 'testeur', 'testeuse', 'qa', 'qualityassurance', 'qualityanalyst', 'testlogiciel'],
  INTEGRATOR: ['integrator', 'integrateur', 'integratrice', 'integration']
};

/** Minuscules, sans accents ni séparateurs : « Développeur Senior » → « developpeursenior ». */
export function normalizeQualification(value: string): string {
  return String(value)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

/**
 * Employés pouvant être affectés au rôle : poste correspondant au rôle, actifs,
 * pas déjà affectés à ce rôle sur la sous-tâche, et correspondant à la recherche (nom ou id).
 */
export function qualifiedEmployees(
  employees: Employee[],
  role: AssignableRole,
  currentAssignments: SubtaskAssignment[],
  search: string
): Employee[] {
  const term = search.trim().toLowerCase();
  const alreadyAssignedIds = currentAssignments
    .filter(assignment => assignment.role === role)
    .map(assignment => Number(assignment.employeeId));

  return employees.filter(employee => {
    const qualification = normalizeQualification(employee.position ?? '');
    const fullName = `${employee.firstName ?? ''} ${employee.lastName ?? ''}`.toLowerCase();

    return QUALIFICATION_KEYWORDS[role].some(keyword => qualification.includes(keyword))
      && employee.active !== false
      && !alreadyAssignedIds.includes(Number(employee.id))
      && (!term || fullName.includes(term) || String(employee.id).includes(term));
  });
}

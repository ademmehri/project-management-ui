import { describe, expect, it } from 'vitest';

import { Employee } from '../../../core/models/employee.model';
import { normalizeQualification, qualifiedEmployees } from './employee-qualification';

function employee(id: number, position: string, active = true): Employee {
  return { id, firstName: `Prénom${id}`, lastName: 'Nom', email: '', position, active };
}

const employees = [
  employee(1, 'Développeur Full-Stack'),
  employee(2, 'Testeur QA'),
  employee(3, 'Développeur', false),
  employee(4, 'Intégrateur DevOps')
];

describe('employee-qualification', () => {
  it('normalise accents et séparateurs', () => {
    expect(normalizeQualification('Développeur Full-Stack')).toBe('developpeurfullstack');
  });

  it('ne garde que les employés actifs qualifiés pour le rôle', () => {
    expect(qualifiedEmployees(employees, 'DEVELOPER', [], '').map(e => e.id)).toEqual([1]);
    expect(qualifiedEmployees(employees, 'TESTER', [], '').map(e => e.id)).toEqual([2]);
    expect(qualifiedEmployees(employees, 'INTEGRATOR', [], '').map(e => e.id)).toEqual([4]);
  });

  it('exclut les employés déjà affectés à ce rôle', () => {
    const assigned = [{ id: 1, employeeId: 1, employeeName: '', role: 'DEVELOPER' as const, assignedAt: '' }];
    expect(qualifiedEmployees(employees, 'DEVELOPER', assigned, '')).toEqual([]);
  });

  it('filtre par nom ou identifiant', () => {
    expect(qualifiedEmployees(employees, 'DEVELOPER', [], 'prénom1')).toHaveLength(1);
    expect(qualifiedEmployees(employees, 'DEVELOPER', [], 'inconnu')).toHaveLength(0);
  });
});

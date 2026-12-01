import { describe, expect, it } from 'vitest';

import { Subtask } from '../../../core/models/subtask.model';
import { AssignmentRole, SubtaskAssignment, WorkflowStage } from '../../../core/models/workflow.model';
import {
  PersonalActor,
  SubtaskContext,
  canApprove,
  canAssign,
  canIntegrate,
  canStartDevelopment,
  canSubmitForTest,
  canTest,
  isVisible
} from './workflow-permissions';

const developer: PersonalActor = { employeeId: 1, role: 'DEVELOPER' };
const tester: PersonalActor = { employeeId: 2, role: 'TESTER' };
const manager: PersonalActor = { employeeId: 3, role: 'PROJECT_MANAGER' };
const integrator: PersonalActor = { employeeId: 4, role: 'INTEGRATOR' };

function assignment(employeeId: number, role: AssignmentRole): SubtaskAssignment {
  return { id: employeeId, employeeId, employeeName: '', role, assignedAt: '' };
}

const allAssigned = [
  assignment(1, 'DEVELOPER'), assignment(2, 'TESTER'), assignment(3, 'PROJECT_MANAGER'), assignment(4, 'INTEGRATOR')
];

function context(status: string, stage: WorkflowStage, assignments = allAssigned): SubtaskContext {
  const subtask = { id: 10, status } as Subtask;
  return { subtask, stage, assignments };
}

describe('workflow-permissions', () => {
  it('le développeur affecté démarre une sous-tâche à faire', () => {
    expect(canStartDevelopment(developer, context('TODO', 'DEVELOPMENT'))).toBe(true);
    expect(canStartDevelopment(developer, context('IN_PROGRESS', 'DEVELOPMENT'))).toBe(false);
    expect(canStartDevelopment({ employeeId: 9, role: 'DEVELOPER' }, context('TODO', 'DEVELOPMENT'))).toBe(false);
  });

  it('la soumission au test exige un testeur affecté', () => {
    expect(canSubmitForTest(developer, context('IN_PROGRESS', 'DEVELOPMENT'))).toBe(true);
    expect(canSubmitForTest(developer, context('IN_PROGRESS', 'DEVELOPMENT', [assignment(1, 'DEVELOPER')]))).toBe(false);
  });

  it('chaque rôle n’agit qu’à son étape', () => {
    expect(canTest(tester, context('IN_PROGRESS', 'TESTING'))).toBe(true);
    expect(canTest(tester, context('IN_PROGRESS', 'DEVELOPMENT'))).toBe(false);
    expect(canApprove(manager, context('IN_PROGRESS', 'PROJECT_REVIEW'))).toBe(true);
    expect(canApprove(developer, context('IN_PROGRESS', 'PROJECT_REVIEW'))).toBe(false);
    expect(canApprove({ employeeId: 99, role: 'PROJECT_MANAGER' }, context('IN_PROGRESS', 'PROJECT_REVIEW'))).toBe(false);
    expect(canIntegrate(integrator, context('IN_PROGRESS', 'INTEGRATION'))).toBe(true);
    expect(canIntegrate(integrator, context('IN_PROGRESS', 'TESTING'))).toBe(false);
  });

  it('le chef de projet affecte tant que la sous-tâche n’est pas terminée', () => {
    expect(canAssign(manager, context('TODO', 'DEVELOPMENT'))).toBe(true);
    expect(canAssign(manager, context('COMPLETED', 'DONE'))).toBe(false);
    expect(canAssign(developer, context('TODO', 'DEVELOPMENT'))).toBe(false);
  });

  it('visibilité selon le rôle et l’étape', () => {
    expect(isVisible(tester, context('IN_PROGRESS', 'TESTING'), false)).toBe(true);
    expect(isVisible(tester, context('IN_PROGRESS', 'DEVELOPMENT'), false)).toBe(false);
    expect(isVisible(manager, context('COMPLETED', 'DONE'), false)).toBe(false);
    expect(isVisible(manager, context('COMPLETED', 'DONE'), true)).toBe(true);
    expect(isVisible(null, context('TODO', 'DEVELOPMENT'), true)).toBe(false);
  });
});

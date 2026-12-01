import { describe, expect, it } from 'vitest';

import { CurrentUser } from '../../../core/models/auth.model';
import { SubtaskAssignment } from '../../../core/models/workflow.model';
import { boardMove, canMove } from './board-transitions';

function user(role: CurrentUser['role'], assignmentRole: CurrentUser['assignmentRole'], employeeId = 1): CurrentUser {
  return { id: employeeId, username: role, role, employeeId, displayName: role, assignmentRole };
}

const assignments: SubtaskAssignment[] = [
  { id: 1, employeeId: 1, employeeName: 'Dina', role: 'DEVELOPER', assignedAt: '' },
  { id: 2, employeeId: 2, employeeName: 'Théo', role: 'TESTER', assignedAt: '' }
];

describe('board-transitions', () => {
  it('autorise uniquement les transitions du workflow', () => {
    expect(boardMove('TODO', 'DEVELOPMENT')).toEqual({ kind: 'start', role: 'DEVELOPER' });
    expect(boardMove('DEVELOPMENT', 'TESTING')).toMatchObject({ decision: 'SUBMIT_FOR_TEST' });
    expect(boardMove('INTEGRATION', 'DONE')).toMatchObject({ decision: 'INTEGRATE' });
    expect(boardMove('TODO', 'TESTING')).toBeNull();
    expect(boardMove('DEVELOPMENT', 'DONE')).toBeNull();
    expect(boardMove('DONE', 'INTEGRATION')).toBeNull();
    expect(boardMove('DEVELOPMENT', 'TODO')).toBeNull();
  });

  it('exige un commentaire pour les retours en arrière', () => {
    expect(boardMove('TESTING', 'DEVELOPMENT')).toMatchObject({ decision: 'TEST_FAILED', requiresComment: true });
    expect(boardMove('PROJECT_REVIEW', 'DEVELOPMENT')).toMatchObject({ decision: 'REQUEST_CHANGES', requiresComment: true });
    expect(boardMove('TESTING', 'PROJECT_REVIEW')).toMatchObject({ requiresComment: false });
  });

  it('exige le rôle et l’affectation, sauf pour l’administrateur', () => {
    const start = boardMove('TODO', 'DEVELOPMENT')!;
    const test = boardMove('TESTING', 'PROJECT_REVIEW')!;

    expect(canMove(user('DEVELOPER', 'DEVELOPER', 1), assignments, start)).toBe(true);
    expect(canMove(user('DEVELOPER', 'DEVELOPER', 5), assignments, start)).toBe(false);
    expect(canMove(user('DEVELOPER', 'DEVELOPER', 1), assignments, test)).toBe(false);
    expect(canMove(user('TESTER', 'TESTER', 2), assignments, test)).toBe(true);
    expect(canMove(user('ADMIN', null, 99), [], test)).toBe(true);
    expect(canMove(null, assignments, start)).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';

import { ProjectPlanResponse } from '../../core/models/project-plan.model';
import { validateGeneratedPlan, withRecomputedTotals } from './plan-validation';

function plan(overrides: Partial<ProjectPlanResponse['tasks'][number]['subtasks'][number]> = {}): ProjectPlanResponse {
  return {
    projectId: 1,
    documentName: 'cahier.pdf',
    summary: '',
    totalTasks: 1,
    totalSubtasks: 1,
    notice: '',
    tasks: [{
      title: 'Gestion des salles',
      description: '',
      estimatedDuration: 5,
      priority: 'HIGH',
      subtasks: [{
        title: 'Formulaire',
        description: '',
        estimatedDuration: 2,
        priority: 'HIGH',
        role: 'DEVELOPER',
        developerId: 1,
        testerId: 2,
        projectManagerId: 3,
        integratorId: 4,
        ...overrides
      }]
    }]
  };
}

describe('validateGeneratedPlan', () => {
  it('accepte un plan complet', () => {
    expect(validateGeneratedPlan(plan(), false)).toBeNull();
  });

  it('refuse une sous-tâche sans titre', () => {
    expect(validateGeneratedPlan(plan({ title: '  ' }), true)).toBe('Chaque sous-tâche doit avoir un titre.');
  });

  it('refuse une durée nulle', () => {
    expect(validateGeneratedPlan(plan({ estimatedDuration: 0 }), true)).toContain('supérieure à zéro');
  });

  it('exige les quatre employés sans affectation automatique', () => {
    expect(validateGeneratedPlan(plan({ testerId: null }), false)).toContain('quatre employés');
    expect(validateGeneratedPlan(plan({ testerId: null }), true)).toBeNull();
  });

  it('refuse un plan vide', () => {
    expect(validateGeneratedPlan({ ...plan(), tasks: [] }, true)).toBe('Le plan doit contenir au moins une tâche.');
  });
});

describe('withRecomputedTotals', () => {
  it('recalcule les compteurs', () => {
    const current = plan();
    const updated = withRecomputedTotals({ ...current, tasks: [...current.tasks, ...current.tasks] });

    expect(updated.totalTasks).toBe(2);
    expect(updated.totalSubtasks).toBe(2);
  });
});

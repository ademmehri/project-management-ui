import { describe, expect, it } from 'vitest';

import { GeneratedSubtask, ProjectPlanResponse } from '../../core/models/project-plan.model';
import { renameStory, validateGeneratedPlan, withRecomputedTotals } from './plan-validation';

function story(title: string, overrides: Partial<GeneratedSubtask> = {}): GeneratedSubtask {
  return {
    title, description: '', estimatedDuration: 2, priority: 'NORMAL', role: 'DEVELOPER',
    asA: 'client', iWant: 'réserver', soThat: 'gagner du temps', acceptanceCriteria: ['Critère'],
    storyPoints: 3, dependencies: [], requiredSkills: ['Angular'], ...overrides
  };
}

function plan(...stories: GeneratedSubtask[]): ProjectPlanResponse {
  return {
    projectId: 1, documentName: 'cahier.pdf', summary: '', totalTasks: 1, totalSubtasks: stories.length, notice: '',
    tasks: [{ title: 'Réservations', description: '', estimatedDuration: 5, priority: 'HIGH', subtasks: stories }]
  };
}

describe('plan Scrum', () => {
  it('refuse des points hors Fibonacci et des titres de stories en double', () => {
    expect(validateGeneratedPlan(plan(story('A', { storyPoints: 4 })), true)).toContain('1, 2, 3, 5, 8 ou 13');
    expect(validateGeneratedPlan(plan(story('A'), story(' a ')), true)).toContain('même titre');
    expect(validateGeneratedPlan(plan(story('A'), story('B', { dependencies: ['A'] })), true)).toBeNull();
  });

  it('retire les dépendances vers une story supprimée', () => {
    const edited = plan(story('B', { dependencies: ['A', 'C'] }), story('C'));

    expect(withRecomputedTotals(edited).tasks[0].subtasks[0].dependencies).toEqual(['C']);
  });

  it('met à jour les dépendances quand une story est renommée', () => {
    const edited = plan(story('A'), story('B', { dependencies: ['A'] }));

    renameStory(edited, 'A', 'Liste');

    expect(edited.tasks[0].subtasks[1].dependencies).toEqual(['Liste']);
  });
});

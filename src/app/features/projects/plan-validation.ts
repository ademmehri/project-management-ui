import { ProjectPlanResponse } from '../../core/models/project-plan.model';
import { STORY_POINTS } from '../../core/models/subtask.model';

/** Clé de comparaison d'un titre de story (sans casse ni espaces superflus). */
export function storyKey(title: string | null | undefined): string {
  return (title ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
}

/**
 * Vérifie le plan édité avant sa sauvegarde.
 * @returns le message d'erreur à afficher, ou `null` si le plan est valide.
 */
export function validateGeneratedPlan(plan: ProjectPlanResponse, autoAssign: boolean): string | null {
  if (!plan.tasks.length) {
    return 'Le plan doit contenir au moins une tâche.';
  }

  const titles = new Set<string>();

  for (const task of plan.tasks) {
    if (!task.title?.trim()) {
      return 'Chaque tâche doit avoir un titre.';
    }

    if (!task.estimatedDuration || task.estimatedDuration < 1) {
      return `La durée de la tâche "${task.title}" doit être supérieure à zéro.`;
    }

    if (!task.subtasks?.length) {
      return `La tâche "${task.title}" doit contenir au moins une sous-tâche.`;
    }

    for (const subtask of task.subtasks) {
      if (!subtask.title?.trim()) {
        return 'Chaque sous-tâche doit avoir un titre.';
      }

      if (titles.has(storyKey(subtask.title))) {
        return `Deux stories portent le même titre : "${subtask.title}".`;
      }
      titles.add(storyKey(subtask.title));

      if (!subtask.estimatedDuration || subtask.estimatedDuration < 1) {
        return `La durée de la sous-tâche "${subtask.title}" doit être supérieure à zéro.`;
      }

      if (subtask.storyPoints != null && !(STORY_POINTS as readonly number[]).includes(Number(subtask.storyPoints))) {
        return `Les points de la story "${subtask.title}" doivent valoir 1, 2, 3, 5, 8 ou 13.`;
      }

      // Sans affectation automatique, les quatre employés doivent être sélectionnés.
      if (
        !autoAssign &&
        (!subtask.developerId || !subtask.testerId || !subtask.projectManagerId || !subtask.integratorId)
      ) {
        return `Veuillez sélectionner les quatre employés pour la sous-tâche "${subtask.title}".`;
      }
    }
  }

  return null;
}

/**
 * Recalcule les compteurs du plan après suppression d'éléments et retire les dépendances
 * vers des stories qui n'existent plus.
 */
export function withRecomputedTotals(plan: ProjectPlanResponse): ProjectPlanResponse {
  const titles = new Set(plan.tasks.flatMap(task => task.subtasks.map(subtask => storyKey(subtask.title))));
  return {
    ...plan,
    tasks: plan.tasks.map(task => ({
      ...task,
      subtasks: task.subtasks.map(subtask => ({
        ...subtask,
        dependencies: (subtask.dependencies ?? []).filter(title => titles.has(storyKey(title)))
      }))
    })),
    totalTasks: plan.tasks.length,
    totalSubtasks: plan.tasks.reduce((total, task) => total + task.subtasks.length, 0)
  };
}

/** Renomme une story et met à jour les dépendances qui la citent. */
export function renameStory(plan: ProjectPlanResponse, oldTitle: string, newTitle: string): void {
  for (const task of plan.tasks) {
    for (const subtask of task.subtasks) {
      if (subtask.dependencies?.length) {
        subtask.dependencies = subtask.dependencies.map(title =>
          storyKey(title) === storyKey(oldTitle) ? newTitle : title);
      }
    }
  }
}

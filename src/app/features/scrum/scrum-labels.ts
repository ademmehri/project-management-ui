/** Libellés et petites fonctions partagés par les pages Scrum. */

import { Sprint } from '../../core/models/scrum.model';

/** Critères d'acceptation saisis un par ligne (puces « - », « * » ou « • » retirées). */
export function acceptanceCriteriaLines(story: { acceptanceCriteria?: string | null }): string[] {
  return (story.acceptanceCriteria ?? '')
    .split('\n')
    .map(line => line.replace(/^\s*[-*•]\s*/, '').trim())
    .filter(line => line.length > 0);
}

/** Sprint affiché par défaut : le sprint en cours, sinon le prochain planifié, sinon le dernier. */
export function defaultSprint(sprints: Sprint[]): Sprint | undefined {
  return sprints.find(sprint => sprint.status === 'ACTIVE')
    ?? sprints.find(sprint => sprint.status === 'PLANNED')
    ?? sprints[sprints.length - 1];
}

/** Total des points d'une liste de stories (non estimées = 0). */
export function totalPoints(stories: { storyPoints?: number | null }[]): number {
  return stories.reduce((sum, story) => sum + (story.storyPoints ?? 0), 0);
}

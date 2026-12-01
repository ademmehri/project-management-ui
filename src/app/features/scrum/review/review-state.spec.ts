import { describe, expect, it } from 'vitest';

import { BoardCard } from '../../../core/models/scrum.model';
import { Subtask } from '../../../core/models/subtask.model';
import { reviewState } from './review';

function card(column: BoardCard['column'], acceptedAt: string | null = null): BoardCard {
  return { story: { id: 1, acceptedAt } as Subtask, column, assignments: [] };
}

describe('reviewState', () => {
  it('distingue les stories acceptées, à valider et non terminées', () => {
    expect(reviewState(card('DONE', '2026-11-10T09:00:00'))).toBe('ACCEPTED');
    expect(reviewState(card('DONE'))).toBe('READY');
    expect(reviewState(card('INTEGRATION'))).toBe('NOT_DONE');
    expect(reviewState(card('TODO'))).toBe('NOT_DONE');
  });
});

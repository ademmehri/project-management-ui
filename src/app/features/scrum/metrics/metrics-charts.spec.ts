import { describe, expect, it } from 'vitest';

import { burndownChart, percent, velocityChart } from './metrics-charts';

describe('metrics-charts', () => {
  it('trace le reste réel (trous pour les jours à venir) et la ligne idéale en pointillés', () => {
    const config = burndownChart({
      sprintId: 1, sprintName: 'Sprint 1', totalPoints: 10,
      points: [
        { date: '2026-11-02', ideal: 10, remaining: 10 },
        { date: '2026-11-03', ideal: 5, remaining: 7 },
        { date: '2026-11-04', ideal: 0, remaining: null }
      ]
    });

    expect(config.data.labels).toEqual(['02/11', '03/11', '04/11']);
    expect(config.data.datasets[0].data).toEqual([10, 7, null]);
    expect(config.data.datasets[1].borderDash).toEqual([6, 4]);
  });

  it('compare points engagés et acceptés par sprint', () => {
    const config = velocityChart([
      { sprintId: 1, name: 'Sprint 1', status: 'CLOSED', committedPoints: 10, completedPoints: 8, completionRate: 0.8 }
    ]);

    expect(config.data.datasets.map(dataset => dataset.data)).toEqual([[10], [8]]);
  });

  it('formate les taux', () => {
    expect(percent(0.756)).toBe('76 %');
    expect(percent(null)).toBe('—');
  });
});

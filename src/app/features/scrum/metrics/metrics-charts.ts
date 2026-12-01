import { ChartConfiguration } from 'chart.js';

import { Burndown, SprintMetric } from '../../../core/models/scrum.model';

/**
 * Configuration des graphiques Scrum (Chart.js), aux couleurs du design system.
 * Deux teintes éloignées en luminosité et en teinte (lisibles par les daltoniens) :
 * indigo = réel / accepté, ambre = idéal / engagé. La ligne idéale est en pointillés et une vue
 * tableau accompagne chaque graphique.
 */
export const CHART_COLORS = {
  actual: '#5B5BD6',
  actualFill: 'rgba(91, 91, 214, 0.12)',
  reference: '#D97706',
  referenceSoft: '#F5C27A',
  text: '#64748B',
  grid: '#EEF1F6'
} as const;

/** Police du design system (Chart.js dessine sur un canvas et n'hérite pas du CSS). */
export const CHART_FONT = { family: "'Poppins', system-ui, sans-serif", size: 12 } as const;

/** Couleurs du texte et de la grille selon le thème (le canvas n'hérite pas des variables CSS). */
function ink(dark: boolean) {
  return dark ? { text: '#A3B0C2', grid: 'rgba(148, 163, 184, 0.16)' } : { text: CHART_COLORS.text, grid: CHART_COLORS.grid };
}

function axis(dark: boolean) {
  const { text, grid } = ink(dark);
  return { grid: { color: grid }, border: { display: false }, ticks: { color: text, font: CHART_FONT, padding: 8 } };
}

function legend(dark: boolean) {
  return {
    position: 'top' as const,
    align: 'end' as const,
    labels: { color: ink(dark).text, usePointStyle: true, boxWidth: 8, boxHeight: 8, padding: 16, font: CHART_FONT }
  };
}

const TOOLTIP = {
  backgroundColor: '#0F172A',
  titleFont: { ...CHART_FONT, weight: 600 as const },
  bodyFont: CHART_FONT,
  padding: 10,
  cornerRadius: 8,
  boxPadding: 4,
  usePointStyle: true
};

function shortDate(iso: string): string {
  const [, month, day] = iso.split('-');
  return `${day}/${month}`;
}

export function burndownChart(burndown: Burndown, dark = false): ChartConfiguration<'line'> {
  const AXIS = axis(dark);
  return {
    type: 'line',
    data: {
      labels: burndown.points.map(point => shortDate(point.date)),
      datasets: [
        {
          label: 'Reste réel',
          data: burndown.points.map(point => point.remaining),
          borderColor: CHART_COLORS.actual,
          backgroundColor: CHART_COLORS.actualFill,
          fill: 'origin',
          borderWidth: 2.5,
          pointBackgroundColor: CHART_COLORS.actual,
          pointRadius: 4,
          pointHoverRadius: 6,
          pointBorderColor: '#ffffff',
          pointBorderWidth: 2,
          spanGaps: false,
          tension: 0.25
        },
        {
          label: 'Reste idéal',
          data: burndown.points.map(point => point.ideal),
          borderColor: CHART_COLORS.reference,
          backgroundColor: CHART_COLORS.reference,
          borderWidth: 2,
          borderDash: [6, 4],
          pointRadius: 0,
          pointHoverRadius: 5,
          tension: 0
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: legend(dark),
        tooltip: { ...TOOLTIP, callbacks: { label: item => `${item.dataset.label} : ${item.formattedValue} pts` } }
      },
      scales: {
        x: { ...AXIS, grid: { display: false } },
        y: { ...AXIS, beginAtZero: true, title: { display: true, text: 'Points restants', color: ink(dark).text, font: CHART_FONT } }
      }
    }
  };
}

export function velocityChart(sprints: SprintMetric[], dark = false): ChartConfiguration<'bar'> {
  const AXIS = axis(dark);
  const bar = { borderRadius: { topLeft: 6, topRight: 6 }, borderSkipped: 'bottom' as const, maxBarThickness: 32 };
  return {
    type: 'bar',
    data: {
      labels: sprints.map(sprint => sprint.name),
      datasets: [
        { label: 'Engagés', data: sprints.map(sprint => sprint.committedPoints), backgroundColor: CHART_COLORS.referenceSoft, ...bar },
        { label: 'Acceptés', data: sprints.map(sprint => sprint.completedPoints), backgroundColor: CHART_COLORS.actual, ...bar }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      datasets: { bar: { categoryPercentage: 0.6, barPercentage: 0.9 } },
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: legend(dark),
        tooltip: { ...TOOLTIP, callbacks: { label: item => `${item.dataset.label} : ${item.formattedValue} pts` } }
      },
      scales: {
        x: { ...AXIS, grid: { display: false } },
        y: { ...AXIS, beginAtZero: true, title: { display: true, text: 'Points', color: ink(dark).text, font: CHART_FONT } }
      }
    }
  };
}

/** Taux exprimé en pourcentage arrondi, ou « — ». */
export function percent(rate: number | null | undefined): string {
  return rate === null || rate === undefined ? '—' : `${Math.round(rate * 100)} %`;
}

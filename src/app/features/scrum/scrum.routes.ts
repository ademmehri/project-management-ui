import { Routes } from '@angular/router';

/** Pages Scrum (chargées à la demande). */
export const SCRUM_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'backlog' },
  {
    path: 'backlog',
    title: 'Product Backlog',
    loadComponent: () => import('./backlog/backlog').then(m => m.BacklogComponent)
  },
  {
    path: 'planning',
    title: 'Sprint Planning',
    loadComponent: () => import('./sprint-planning/sprint-planning').then(m => m.SprintPlanningComponent)
  },
  {
    path: 'board',
    title: 'Scrum board',
    loadComponent: () => import('./board/board').then(m => m.BoardComponent)
  },
  {
    path: 'daily',
    title: 'Daily Scrum',
    loadComponent: () => import('./daily/daily').then(m => m.DailyComponent)
  },
  {
    path: 'review',
    title: 'Sprint Review',
    loadComponent: () => import('./review/review').then(m => m.ReviewComponent)
  },
  {
    path: 'retrospective',
    title: 'Rétrospective',
    loadComponent: () => import('./retrospective/retrospective').then(m => m.RetrospectiveComponent)
  },
  {
    path: 'metrics',
    title: 'Indicateurs Scrum',
    loadComponent: () => import('./metrics/metrics').then(m => m.MetricsComponent)
  }
];

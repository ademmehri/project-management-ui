import { Routes } from '@angular/router';

/** Espace personnel : /personal, /personal/tasks, /personal/planning. */
export const PERSONAL_ROUTES: Routes = [
  {
    path: '',
    title: 'Espace personnel',
    loadComponent: () =>
      import('./personal-area/personal-area').then(m => m.PersonalAreaComponent)
  },
  {
    path: 'tasks',
    title: 'Mes tâches',
    loadComponent: () => import('./my-tasks/my-tasks').then(m => m.MyTasksComponent)
  },
  {
    path: 'planning',
    title: 'Mon planning',
    loadComponent: () => import('./my-planning/my-planning').then(m => m.MyPlanningComponent)
  }
];

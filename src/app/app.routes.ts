import { Routes } from '@angular/router';

import { environment } from '../environments/environment';
import { authGuard, guestGuard } from './core/auth/auth.guards';

/**
 * Toutes les fonctionnalités sont chargées à la demande (lazy loading) et réservées
 * aux utilisateurs connectés ; seule la page de connexion est publique.
 */
export const routes: Routes = [
  {
    path: 'login',
    title: 'Connexion',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/login/login').then(m => m.LoginComponent)
  },
  {
    path: '',
    canActivateChild: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },

      {
        path: 'dashboard',
        title: 'Tableau de bord',
        loadComponent: () => import('./features/dashboard/dashboard').then(m => m.DashboardComponent)
      },

      // Espace personnel
      {
        path: 'personal',
        loadChildren: () => import('./features/personal/personal.routes').then(m => m.PERSONAL_ROUTES)
      },

      // Scrum : backlog, sprints, board, cérémonies, indicateurs
      {
        path: 'scrum',
        loadChildren: () => import('./features/scrum/scrum.routes').then(m => m.SCRUM_ROUTES)
      },

      // Gestion générale
      {
        path: 'projects',
        title: 'Projets',
        loadComponent: () => import('./features/projects/projects').then(m => m.ProjectsComponent)
      },
      {
        path: 'tasks',
        title: 'Tâches',
        loadComponent: () => import('./features/tasks/tasks').then(m => m.TasksComponent)
      },
      {
        path: 'subtasks',
        title: 'Sous-tâches',
        loadComponent: () => import('./features/subtasks/subtasks').then(m => m.SubtasksComponent)
      },
      {
        path: 'planning',
        title: 'Planning',
        loadComponent: () => import('./features/planning/planning').then(m => m.PlanningComponent)
      },
      {
        path: 'team',
        title: 'Équipe',
        loadComponent: () => import('./features/team/team').then(m => m.TeamComponent)
      },
      {
        path: 'leaves',
        title: 'Congés',
        loadComponent: () => import('./features/leaves/leaves').then(m => m.LeavesComponent)
      },
      {
        path: 'reports',
        title: 'Rapports',
        loadComponent: () => import('./features/reports/reports').then(m => m.ReportsComponent)
      }
    ]
  },

  // Catalogue du design system : uniquement en développement (absent du build de production).
  ...(environment.production ? [] : [{
    path: 'design-system',
    title: 'Design system',
    loadComponent: () => import('./features/design-system/design-system').then(m => m.DesignSystemComponent)
  }]),

  { path: '**', redirectTo: 'dashboard' }
];

import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { AuthService } from '../../core/auth/auth.service';
import { USER_ROLE_LABELS } from '../../core/models/auth.model';
import { UiAvatar } from '../../shared/ui/avatar/avatar';
import { UiTooltip } from '../../shared/ui/tooltip/tooltip';
import { LayoutService } from '../layout.service';
import { UiIcon, IconName, icon } from '../../shared/ui/icon/icon';

interface NavItem {
  label: string;
  route: string;
  icon: IconName;
  exact?: boolean;
}

interface NavSection {
  label: string;
  items: NavItem[];
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [UiIcon, RouterLink, RouterLinkActive, UiAvatar, UiTooltip],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css',
  host: {
    '[class.is-collapsed]': 'layout.collapsed()',
    '[class.is-overlay]': 'layout.compact() && layout.overlayOpen()',
    '[class.is-compact]': 'layout.compact()'
  }
})
export class SidebarComponent {
  private readonly auth = inject(AuthService);
  protected readonly layout = inject(LayoutService);

  readonly user = this.auth.user;
  readonly roleLabel = computed(() => {
    const role = this.user()?.role;
    return role ? USER_ROLE_LABELS[role] : '';
  });

  /** Mes tâches / Mon planning : uniquement pour les rôles disposant d'un espace de travail. */
  readonly hasPersonalSpace = computed(() => this.auth.personalProfile() !== null);

  readonly sections = computed<NavSection[]>(() => [
    {
      label: 'Pilotage',
      items: [
        { label: 'Tableau de bord', route: '/dashboard', icon: icon('layout-dashboard') },
        { label: 'Projets', route: '/projects', icon: icon('folder-kanban') },
        { label: 'Tâches', route: '/tasks', icon: icon('list-todo') },
        { label: 'Sous-tâches', route: '/subtasks', icon: icon('list-checks') }
      ]
    },
    {
      label: 'Scrum',
      items: [
        { label: 'Product Backlog', route: '/scrum/backlog', icon: icon('list-ordered') },
        { label: 'Sprint Planning', route: '/scrum/planning', icon: icon('calendar-range') },
        { label: 'Scrum board', route: '/scrum/board', icon: icon('kanban') },
        { label: 'Daily Scrum', route: '/scrum/daily', icon: icon('messages-square') },
        { label: 'Sprint Review', route: '/scrum/review', icon: icon('presentation') },
        { label: 'Rétrospective', route: '/scrum/retrospective', icon: icon('rotate-ccw') }
      ]
    },
    {
      label: 'Organisation',
      items: [
        { label: 'Planning', route: '/planning', icon: icon('calendar-days') },
        { label: 'Équipe & affectations', route: '/team', icon: icon('users') },
        { label: 'Congés', route: '/leaves', icon: icon('tree-palm') }
      ]
    },
    {
      label: 'Espace personnel',
      items: [
        { label: 'Mon profil', route: '/personal', icon: icon('user-round'), exact: true },
        ...(this.hasPersonalSpace() ? [
          { label: 'Mes tâches', route: '/personal/tasks', icon: icon('square-check-big') },
          { label: 'Mon planning', route: '/personal/planning', icon: icon('calendar-clock') }
        ] : [])
      ]
    },
    {
      label: 'Analyse',
      items: [
        { label: 'Indicateurs', route: '/scrum/metrics', icon: icon('chart-line') },
        { label: 'Rapports', route: '/reports', icon: icon('chart-pie') }
      ]
    }
  ]);

  logout(): void {
    this.auth.logout();
  }
}

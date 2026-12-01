import { CdkConnectedOverlay, CdkOverlayOrigin, ConnectedPosition } from '@angular/cdk/overlay';
import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import { Component, Input, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { toSignal } from '@angular/core/rxjs-interop';

import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/auth/auth.service';
import { ThemeService } from '../../core/theme/theme.service';
import { USER_ROLE_LABELS } from '../../core/models/auth.model';
import { Alert } from '../../core/models/scrum.model';
import { ScrumService } from '../../core/services/scrum.service';
import { UiAvatar } from '../../shared/ui/avatar/avatar';
import { UiSkeleton } from '../../shared/ui/skeleton/skeleton';
import { UiTooltip } from '../../shared/ui/tooltip/tooltip';
import { GlobalSearchComponent } from '../global-search/global-search';
import { UiIcon } from '../../shared/ui/icon/icon';

/** Section du fil d'Ariane, déduite du début de l'URL. */
const SECTIONS: { prefix: string; label: string }[] = [
  { prefix: '/scrum/metrics', label: 'Analyse' },
  { prefix: '/reports', label: 'Analyse' },
  { prefix: '/scrum', label: 'Scrum' },
  { prefix: '/personal', label: 'Espace personnel' },
  { prefix: '/planning', label: 'Organisation' },
  { prefix: '/team', label: 'Organisation' },
  { prefix: '/leaves', label: 'Organisation' },
  { prefix: '/', label: 'Pilotage' }
];

const PANEL_POSITIONS: ConnectedPosition[] = [
  { originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top', offsetY: 8 }
];

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [UiIcon, RouterLink, CdkMenu, CdkMenuItem, CdkMenuTrigger, CdkConnectedOverlay, CdkOverlayOrigin, GlobalSearchComponent, UiAvatar, UiSkeleton, UiTooltip],
  templateUrl: './topbar.html',
  styleUrl: './topbar.css'
})
export class TopbarComponent {
  private readonly auth = inject(AuthService);
  private readonly scrumService = inject(ScrumService);
  protected readonly themeService = inject(ThemeService);

  @Input() pageTitle = 'Tableau de bord';

  protected readonly isDev = !environment.production;
  protected readonly panelPositions = PANEL_POSITIONS;

  readonly user = this.auth.user;
  readonly roleLabel = computed(() => {
    const role = this.user()?.role;
    return role ? USER_ROLE_LABELS[role] : '';
  });

  private readonly url = toSignal(inject(Router).events.pipe(
    filter(event => event instanceof NavigationEnd),
    map(event => (event as NavigationEnd).urlAfterRedirects),
    startWith(inject(Router).url)
  ), { initialValue: '/' });

  readonly section = computed(() => SECTIONS.find(section => this.url().startsWith(section.prefix))?.label ?? '');

  // ---------- Notifications : alertes des sprints en cours ----------
  readonly notificationsOpen = signal(false);
  readonly alerts = signal<Alert[]>([]);
  readonly alertsLoading = signal(false);
  readonly alertsUnavailable = signal(false);
  readonly criticalCount = computed(() => this.alerts().filter(alert => alert.severity === 'CRITICAL').length);

  constructor() {
    this.loadAlerts();
  }

  toggleNotifications(): void {
    const open = !this.notificationsOpen();
    this.notificationsOpen.set(open);
    if (open) this.loadAlerts();
  }

  alertLink(alert: Alert): string {
    return alert.type === 'LATE_SPRINT' ? '/scrum/board' : '/scrum/planning';
  }

  logout(): void {
    this.auth.logout();
  }

  private loadAlerts(): void {
    this.alertsLoading.set(true);
    this.scrumService.getAlerts().subscribe({
      next: alerts => {
        this.alerts.set(alerts);
        this.alertsUnavailable.set(false);
        this.alertsLoading.set(false);
      },
      error: () => {
        // Rôle sans accès aux alertes ou serveur indisponible : la cloche reste neutre.
        this.alertsUnavailable.set(true);
        this.alertsLoading.set(false);
      }
    });
  }
}

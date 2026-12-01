import { apiErrorMessage } from '../../core/http/api-error';
import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';

import { AuthService } from '../../core/auth/auth.service';
import { ProjectService } from '../../core/services/project.service';
import { Project } from '../../core/models/project.model';
import { Alert, Burndown, Sprint } from '../../core/models/scrum.model';
import { ScrumService } from '../../core/services/scrum.service';
import { ScrumContextService } from '../scrum/scrum-context.service';
import { defaultSprint } from '../scrum/scrum-labels';
import { UiAiBadge, UiStatusBadge } from '../../shared/ui/badge/badge';
import { UiEmptyState } from '../../shared/ui/empty-state/empty-state';
import { UiProgressBar } from '../../shared/ui/progress-bar/progress-bar';
import { UiSkeleton } from '../../shared/ui/skeleton/skeleton';
import { UiTooltip } from '../../shared/ui/tooltip/tooltip';
import { UiIcon, icon } from '../../shared/ui/icon/icon';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [UiIcon, RouterLink, UiAiBadge, UiEmptyState, UiProgressBar, UiSkeleton, UiStatusBadge, UiTooltip],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class DashboardComponent implements OnInit {
  private readonly projectService = inject(ProjectService);
  private readonly scrumService = inject(ScrumService);
  private readonly scrumContext = inject(ScrumContextService);
  private readonly auth = inject(AuthService);

  /** Alertes des sprints en cours (retard, surcharge). */
  readonly alerts = signal<Alert[]>([]);
  readonly alertsError = signal('');
  readonly alertsLoading = signal(true);
  readonly projects = signal<Project[]>([]);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');

  /** Sprint mis en avant (en cours, sinon le prochain planifié) et son burndown. */
  readonly sprint = signal<Sprint | null>(null);
  readonly sprintProject = signal<Project | null>(null);
  readonly burndown = signal<Burndown | null>(null);
  readonly sprintLoading = signal(true);

  readonly totalProjects = computed(() => this.projects().length);
  readonly activeProjects = computed(() => this.projects().filter(p => p.status === 'IN_PROGRESS').length);
  readonly completedProjects = computed(() => this.projects().filter(p => p.status === 'COMPLETED').length);
  readonly totalTasks = computed(() => this.projects().reduce((sum, p) => sum + (p.tasks ?? 0), 0));
  readonly totalSubtasks = computed(() => this.projects().reduce((sum, p) => sum + (p.subtasks ?? 0), 0));

  readonly firstName = computed(() => (this.auth.user()?.displayName ?? '').split(/\s+/)[0]);
  readonly today = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

  readonly kpis = computed(() => [
    { label: 'Projets', value: this.totalProjects(), caption: 'enregistrés', icon: icon('folder-kanban'), tone: 'primary', link: '/projects' },
    { label: 'Projets actifs', value: this.activeProjects(), caption: 'en cours de réalisation', icon: icon('rocket'), tone: 'violet', link: '/projects' },
    { label: 'Tâches', value: this.totalTasks(), caption: `${this.totalSubtasks()} sous-tâches`, icon: icon('list-todo'), tone: 'orange', link: '/tasks' },
    { label: 'Projets terminés', value: this.completedProjects(), caption: 'livrés', icon: icon('circle-check-big'), tone: 'success', link: '/projects' }
  ]);

  readonly quickLinks = [
    { label: 'Product Backlog', route: '/scrum/backlog', icon: icon('list-ordered') },
    { label: 'Scrum board', route: '/scrum/board', icon: icon('kanban') },
    { label: 'Daily Scrum', route: '/scrum/daily', icon: icon('messages-square') },
    { label: 'Indicateurs', route: '/scrum/metrics', icon: icon('chart-line') }
  ];

  /** Avancement en points (acceptés / prévus). */
  readonly pointsProgress = computed(() => {
    const sprint = this.sprint();
    return sprint && sprint.plannedPoints ? Math.round((sprint.acceptedPoints / sprint.plannedPoints) * 100) : 0;
  });

  /** Temps écoulé du sprint (jours). */
  readonly timeline = computed(() => {
    const sprint = this.sprint();
    if (!sprint) return null;
    const start = Date.parse(sprint.startDate);
    const end = Date.parse(sprint.endDate);
    const day = 86_400_000;
    const total = Math.max(1, Math.round((end - start) / day) + 1);
    const elapsed = Math.min(total, Math.max(0, Math.floor((Date.now() - start) / day) + 1));
    return { total, elapsed, remaining: Math.max(0, total - elapsed), percent: Math.round((elapsed / total) * 100) };
  });

  /** Le sprint en cours avance moins vite que le temps : signal d'attention. */
  readonly behindSchedule = computed(() => {
    const timeline = this.timeline();
    return this.sprint()?.status === 'ACTIVE' && !!timeline && timeline.percent - this.pointsProgress() >= 25;
  });

  /** Tracés SVG du burndown (idéal et réel) dans une zone 300 × 90. */
  readonly burndownPaths = computed(() => {
    const data = this.burndown();
    if (!data || data.points.length < 2) return null;
    const max = Math.max(1, data.totalPoints, ...data.points.map(p => Math.max(p.ideal, p.remaining ?? 0)));
    const x = (i: number) => (i / (data.points.length - 1)) * 300;
    const y = (v: number) => 6 + (1 - v / max) * 80;
    const ideal = data.points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.ideal).toFixed(1)}`).join(' ');
    const real = data.points.filter(p => p.remaining !== null);
    const actual = real.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.remaining!).toFixed(1)}`).join(' ');
    const last = real.length ? { x: x(real.length - 1), y: y(real[real.length - 1].remaining!) } : null;
    const area = real.length > 1 ? `${actual} L${x(real.length - 1).toFixed(1)},86 L0,86 Z` : '';
    return { ideal, actual, area, last };
  });

  ngOnInit(): void {
    this.loadProjects();
    this.scrumService.getAlerts().subscribe({
      next: alerts => { this.alerts.set(alerts); this.alertsLoading.set(false); },
      error: (error: HttpErrorResponse) => {
        this.alertsError.set(apiErrorMessage(error, 'Impossible de charger les alertes.'));
        this.alertsLoading.set(false);
      }
    });
  }

  loadProjects(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.projectService.getProjects().subscribe({
      next: data => {
        this.projects.set(data);
        this.isLoading.set(false);
        this.loadFeaturedSprint(data);
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(apiErrorMessage(error, `Erreur lors du chargement des projets (${error.status}).`));
        this.isLoading.set(false);
        this.sprintLoading.set(false);
      }
    });
  }

  alertLink(alert: Alert): string {
    return alert.type === 'LATE_SPRINT' ? '/scrum/board' : '/scrum/planning';
  }

  statusLabel(status: string): string {
    const labels: Record<string, string> = {
      PREPARATION: 'En préparation', IN_PROGRESS: 'En cours',
      SUSPENDED: 'Suspendu', COMPLETED: 'Terminé', CANCELLED: 'Annulé'
    };
    return labels[status] ?? status;
  }

  /** Projet courant des pages Scrum, sinon le premier projet en cours, sinon le premier projet. */
  private loadFeaturedSprint(projects: Project[]): void {
    const project = projects.find(p => p.id === this.scrumContext.projectId())
      ?? projects.find(p => p.status === 'IN_PROGRESS')
      ?? projects[0];
    if (!project) {
      this.sprintLoading.set(false);
      return;
    }
    this.sprintProject.set(project);
    this.scrumService.getSprints(project.id).pipe(catchError(() => of([] as Sprint[]))).subscribe(sprints => {
      const sprint = defaultSprint(sprints.filter(s => s.status !== 'CLOSED')) ?? null;
      this.sprint.set(sprint);
      this.sprintLoading.set(false);
      if (sprint?.status === 'ACTIVE') {
        this.scrumService.getBurndown(sprint.id).pipe(catchError(() => of(null))).subscribe(data => this.burndown.set(data));
      }
    });
  }
}

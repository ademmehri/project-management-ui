import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { BaseChartDirective, provideCharts, withDefaultRegisterables } from 'ng2-charts';

import { apiErrorMessage } from '../../../core/http/api-error';
import { Burndown, ProjectMetrics, SPRINT_STATUS_LABELS, Sprint } from '../../../core/models/scrum.model';
import { ScrumService } from '../../../core/services/scrum.service';
import { ProjectPickerComponent } from '../project-picker/project-picker';
import { ScrumContextService } from '../scrum-context.service';
import { SprintPickerComponent } from '../sprint-picker/sprint-picker';
import { burndownChart, percent, velocityChart } from './metrics-charts';
import { ThemeService } from '../../../core/theme/theme.service';
import { UiEmptyState } from '../../../shared/ui/empty-state/empty-state';
import { UiIcon, icon } from '../../../shared/ui/icon/icon';
import { UiProgressBar } from '../../../shared/ui/progress-bar/progress-bar';
import { UiTabs, UiTab } from '../../../shared/ui/tabs/tabs';

/** Indicateurs Scrum : burndown du sprint, vélocité et taux de complétion du projet. */
@Component({
  selector: 'app-metrics',
  standalone: true,
  imports: [BaseChartDirective, ProjectPickerComponent, SprintPickerComponent, UiEmptyState, UiIcon, UiProgressBar, UiTabs],
  providers: [provideCharts(withDefaultRegisterables())],
  templateUrl: './metrics.html',
  styleUrls: ['../scrum-shared.css', './metrics.css']
})
export class MetricsComponent {
  private readonly scrumService = inject(ScrumService);
  private readonly context = inject(ScrumContextService);
  private readonly themeService = inject(ThemeService);

  readonly sprint = signal<Sprint | null>(null);
  readonly burndown = signal<Burndown | null>(null);
  readonly metrics = signal<ProjectMetrics | null>(null);
  readonly errorMessage = signal('');
  readonly showBurndownTable = signal(false);
  readonly showVelocityTable = signal(false);

  readonly statusLabels = SPRINT_STATUS_LABELS;
  /** Vue graphique ou tableau (accessibilité) pour chaque graphique. */
  readonly burndownView = signal('chart');
  readonly velocityView = signal('chart');
  readonly viewTabs: UiTab[] = [
    { id: 'chart', label: 'Graphique', icon: icon('chart-line') },
    { id: 'table', label: 'Tableau', icon: icon('table') }
  ];
  readonly percent = percent;
  readonly burndownConfig = computed(() => {
    const burndown = this.burndown();
    return burndown ? burndownChart(burndown, this.themeService.theme() === 'dark') : null;
  });
  readonly velocityConfig = computed(() => {
    const metrics = this.metrics();
    return metrics && metrics.sprints.length ? velocityChart(metrics.sprints, this.themeService.theme() === 'dark') : null;
  });

  constructor() {
    effect(() => {
      const projectId = this.context.projectId();
      untracked(() => {
        this.metrics.set(null);
        if (!projectId) return;
        this.scrumService.getProjectMetrics(projectId).subscribe({
          next: metrics => this.metrics.set(metrics),
          error: error => this.errorMessage.set(apiErrorMessage(error, 'Impossible de charger les indicateurs.'))
        });
      });
    });

    effect(() => {
      const sprint = this.sprint();
      untracked(() => {
        this.burndown.set(null);
        if (!sprint) return;
        this.scrumService.getBurndown(sprint.id).subscribe({
          next: burndown => this.burndown.set(burndown),
          error: error => this.errorMessage.set(apiErrorMessage(error, 'Impossible de charger le burndown.'))
        });
      });
    });
  }
}

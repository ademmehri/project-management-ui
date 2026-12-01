import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { Project } from '../../../core/models/project.model';
import { ProjectService } from '../../../core/services/project.service';
import { PROJECT_STATUS_BADGES } from '../../../shared/ui/badge/badge-tones';
import { icon } from '../../../shared/ui/icon/icon';
import { SelectOption, UiSelect } from '../../../shared/ui/select/select';
import { ScrumContextService } from '../scrum-context.service';

/** Sélecteur du projet courant des pages Scrum ; choisit le premier projet par défaut. */
@Component({
  selector: 'app-project-picker',
  standalone: true,
  imports: [FormsModule, UiSelect],
  template: `
    <div class="project-picker">
      <span class="label" id="project-picker-label">Projet</span>
      <ui-select [options]="options()" [ngModel]="context.projectId()" (ngModelChange)="select($event)"
                 [disabled]="projects().length === 0" [searchable]="projects().length > 6"
                 [placeholder]="loading() ? 'Chargement…' : 'Aucun projet'" ariaLabel="Projet courant"
                 emptyLabel="Aucun projet" />
    </div>
  `,
  styles: [`
    .project-picker { display: flex; align-items: center; gap: var(--sp-2); }
    .label { font-size: var(--fs-xs); font-weight: 600; color: var(--text-3); text-transform: uppercase; letter-spacing: .05em; }
    ui-select { width: 260px; }
    @media (max-width: 640px) { ui-select { width: 100%; } .project-picker { width: 100%; } }
  `]
})
export class ProjectPickerComponent implements OnInit {
  private readonly projectService = inject(ProjectService);
  readonly context = inject(ScrumContextService);

  readonly projects = signal<Project[]>([]);
  readonly loading = signal(true);
  readonly selected = computed(() => this.projects().find(project => project.id === this.context.projectId()));

  readonly options = computed<SelectOption<number>[]>(() => this.projects().map(project => ({
    value: project.id,
    label: project.name,
    description: PROJECT_STATUS_BADGES[project.status]?.label ?? project.status,
    icon: icon('folder-kanban')
  })));

  ngOnInit(): void {
    this.projectService.getProjects().subscribe({
      next: projects => {
        this.projects.set(projects ?? []);
        this.loading.set(false);
        const current = this.context.projectId();
        if (!projects.some(project => project.id === current)) {
          this.context.select(projects[0]?.id ?? null);
        }
      },
      error: () => { this.loading.set(false); /* déjà journalisée par errorInterceptor */ }
    });
  }

  select(projectId: number | null): void {
    this.context.select(projectId || null);
  }
}

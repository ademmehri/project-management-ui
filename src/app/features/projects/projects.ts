import { HttpErrorResponse } from '@angular/common/http';
import { HasRoleDirective } from '../../shared/directives/has-role.directive';
import { Component, OnInit, computed, inject, signal } from '@angular/core';

import { apiErrorMessage } from '../../core/http/api-error';
import { Employee } from '../../core/models/employee.model';
import { Project, ProjectStatus } from '../../core/models/project.model';
import { EmployeeService } from '../../core/services/employee.service';
import { ProjectService } from '../../core/services/project.service';
import { PlanGenerationDialogComponent } from './plan-generation-dialog/plan-generation-dialog';
import { ProjectDocumentsComponent } from './project-documents/project-documents';
import { ProjectDocumentsStore } from './project-documents.store';
import { ProjectFormDialogComponent } from './project-form-dialog/project-form-dialog';
import { ConfirmDialogService } from '../../shared/ui/confirm-dialog/confirm-dialog';
import { ToastService } from '../../shared/ui/toast/toast';
import { AuthService } from '../../core/auth/auth.service';
import { UiAvatar } from '../../shared/ui/avatar/avatar';
import { UiStatusBadge } from '../../shared/ui/badge/badge';
import { UiButton } from '../../shared/ui/button/button';
import { UiEmptyState } from '../../shared/ui/empty-state/empty-state';
import { UiIcon } from '../../shared/ui/icon/icon';
import { UiProgressBar } from '../../shared/ui/progress-bar/progress-bar';
import { UiSkeleton } from '../../shared/ui/skeleton/skeleton';
import { UiTooltip } from '../../shared/ui/tooltip/tooltip';

const STATUS_LABELS: Record<ProjectStatus, string> = {
  PREPARATION: 'En préparation',
  IN_PROGRESS: 'En cours',
  SUSPENDED: 'Suspendu',
  COMPLETED: 'Terminé',
  CANCELLED: 'Annulé'
};

/** Page Projets : liste, recherche, création / modification, cahier des charges et génération IA. */
@Component({
  selector: 'app-projects',
  standalone: true,
  imports: [
    HasRoleDirective, ProjectFormDialogComponent, ProjectDocumentsComponent, PlanGenerationDialogComponent,
    UiAvatar, UiButton, UiEmptyState, UiIcon, UiProgressBar, UiSkeleton, UiStatusBadge, UiTooltip
  ],
  providers: [ProjectDocumentsStore],
  templateUrl: './projects.html',
  styleUrl: './projects.css'
})
export class ProjectsComponent implements OnInit {
  private readonly projectService = inject(ProjectService);
  private readonly toast = inject(ToastService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly employeeService = inject(EmployeeService);
  private readonly auth = inject(AuthService);

  /** Création / modification / suppression réservées au Product Owner (vérifié aussi par le backend). */
  readonly canManage = computed(() => this.auth.hasAnyRole(['PRODUCT_OWNER']));

  readonly projects = signal<Project[]>([]);
  readonly searchTerm = signal('');
  /** Filtre de statut ('' = tous). */
  readonly statusFilter = signal<ProjectStatus | ''>('');
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');

  readonly employees = signal<Employee[]>([]);
  readonly isLoadingEmployees = signal(false);
  readonly employeeError = signal('');
  readonly activeEmployees = computed(() => this.employees().filter(employee => employee.active));

  /** Fenêtre de formulaire : `undefined` = fermée, `null` = création, projet = modification. */
  readonly formProject = signal<Project | null | undefined>(undefined);

  /** Projet dont la fenêtre de génération IA est ouverte. */
  readonly generationProjectId = signal<number | null>(null);

  readonly filteredProjects = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    const status = this.statusFilter();

    return this.projects().filter(project =>
      (!status || project.status === status) &&
      (!term ||
        project.name.toLowerCase().includes(term) ||
        (project.description ?? '').toLowerCase().includes(term))
    );
  });

  /** Filtres de statut avec leur nombre de projets (les statuts vides sont masqués). */
  readonly statusFilters = computed(() => {
    const counts = new Map<ProjectStatus, number>();
    for (const project of this.projects()) counts.set(project.status, (counts.get(project.status) ?? 0) + 1);
    return [
      { value: '' as const, label: 'Tous', count: this.projects().length },
      ...(Object.keys(STATUS_LABELS) as ProjectStatus[])
        .filter(status => counts.has(status))
        .map(status => ({ value: status, label: STATUS_LABELS[status], count: counts.get(status) ?? 0 }))
    ];
  });

  /** Nom complet par identifiant d'employé (équipe affichée sur les cartes). */
  private readonly employeeNames = computed(() =>
    new Map(this.employees().map(employee => [employee.id, `${employee.firstName} ${employee.lastName}`])));

  memberNames(project: Project): string[] {
    const names = this.employeeNames();
    return (project.memberIds ?? []).map(id => names.get(id)).filter((name): name is string => !!name);
  }

  clearFilters(): void {
    this.searchTerm.set('');
    this.statusFilter.set('');
  }

  ngOnInit(): void {
    this.loadProjects();
    this.loadEmployees();
  }

  loadProjects(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.projectService.getProjects().subscribe({
      next: projects => {
        this.projects.set(projects);
        this.isLoading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(apiErrorMessage(error, `Erreur de chargement (${error.status}).`));
        this.isLoading.set(false);
      }
    });
  }

  private loadEmployees(): void {
    this.isLoadingEmployees.set(true);
    this.employeeError.set('');

    this.employeeService.getAllEmployees().subscribe({
      next: employees => {
        this.employees.set(employees ?? []);
        this.isLoadingEmployees.set(false);

        if (this.activeEmployees().length === 0) {
          this.employeeError.set('Aucun employé actif disponible pour les affectations.');
        }
      },
      error: (error: HttpErrorResponse) => {
        this.isLoadingEmployees.set(false);
        this.employeeError.set(
          apiErrorMessage(error, `Impossible de charger les employés via SOAP (${error.status}).`)
        );
      }
    });
  }

  openCreateForm(): void {
    this.formProject.set(null);
  }

  openEditForm(project: Project): void {
    this.formProject.set(project);
  }

  onProjectSaved(): void {
    this.toast.success(this.formProject() ? 'Projet mis à jour.' : 'Projet créé.');
    this.formProject.set(undefined);
    this.loadProjects();
  }

  onPlanSaved(): void {
    this.toast.ai('Les tâches et stories du plan ont été enregistrées dans le projet.', 'Plan enregistré');
    this.generationProjectId.set(null);
    this.loadProjects();
  }

  async deleteProject(id: number): Promise<void> {
    const name = this.projects().find(project => project.id === id)?.name;
    const confirmed = await this.confirmDialog.confirmDelete(
      name ? `le projet « ${name} »` : 'ce projet',
      'Le projet, ses tâches et ses sous-tâches seront supprimés définitivement.'
    );
    if (!confirmed) {
      return;
    }

    this.projectService.deleteProject(id).subscribe({
      next: () => {
        this.toast.success(name ? `Le projet « ${name} » a été supprimé.` : 'Projet supprimé.');
        this.loadProjects();
      },
      error: (error: HttpErrorResponse) =>
        this.toast.error(apiErrorMessage(error, `Échec de la suppression (${error.status}).`))
    });
  }

  statusLabel(status: ProjectStatus): string {
    return STATUS_LABELS[status] ?? status;
  }
}

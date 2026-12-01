
import { apiErrorMessage } from '../../core/http/api-error';
import { Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { forkJoin, of } from 'rxjs';
import { map, switchMap, catchError } from 'rxjs/operators';

import { Employee } from '../../core/models/employee.model';
import { TeamSkillsComponent } from './team-skills/team-skills';
import { UiAvatar } from '../../shared/ui/avatar/avatar';
import { UiButton } from '../../shared/ui/button/button';
import { UiEmptyState } from '../../shared/ui/empty-state/empty-state';
import { UiIcon } from '../../shared/ui/icon/icon';
import { UiSkeleton } from '../../shared/ui/skeleton/skeleton';
import { UiTooltip } from '../../shared/ui/tooltip/tooltip';

import { EmployeeService } from '../../core/services/employee.service';
import { TaskService } from '../../core/services/task.service';
import { SubtaskService } from '../../core/services/subtask.service';
import { SubtaskAssignment } from '../../core/models/workflow.model';

interface TeamTaskRow {
  id: number;
  title: string;
  projectManager: string[];
  developers: string[];
  testers: string[];
  integrators: string[];
}

@Component({
  selector: 'app-team',
  standalone: true,
  imports: [CommonModule, TeamSkillsComponent, UiAvatar, UiButton, UiEmptyState, UiIcon, UiSkeleton, UiTooltip],
  templateUrl: './team.html',
  styleUrl: './team.css'
})
export class TeamComponent implements OnInit {

  // ==============================
  // SIGNALS
  // ==============================

  readonly employees = signal<Employee[]>([]);
  readonly teamTasks = signal<TeamTaskRow[]>([]);

  readonly loading = signal(false);
  /** Recherche dans le tableau des affectations (tâche ou membre). */
  readonly search = signal('');

  readonly roleColumns = [
    { key: 'projectManager', label: 'Chef de projet' },
    { key: 'developers', label: 'Développeurs' },
    { key: 'testers', label: 'Testeurs' },
    { key: 'integrators', label: 'Intégrateurs' }
  ] as const;

  readonly filteredTasks = computed(() => {
    const query = this.search().trim().toLowerCase();
    if (!query) return this.teamTasks();
    return this.teamTasks().filter(task =>
      [task.title, ...task.projectManager, ...task.developers, ...task.testers, ...task.integrators]
        .some(value => value.toLowerCase().includes(query)));
  });

  readonly activeCount = computed(() => this.employees().filter(employee => employee.active).length);
  /** Tâches dont au moins un rôle n'est pas pourvu. */
  readonly incompleteTasks = computed(() => this.teamTasks().filter(task =>
    !task.projectManager.length || !task.developers.length || !task.testers.length || !task.integrators.length).length);
  readonly errorMessage = signal('');

  constructor(
    private employeeService: EmployeeService,
    private taskService: TaskService,
    private subtaskService: SubtaskService
  ) {}

  ngOnInit(): void {
    this.loadEmployees();
  }

  // ==============================
  // CHARGEMENT DES ÉQUIPES
  // ==============================

  loadEmployees(): void {

    this.loading.set(true);
    this.errorMessage.set('');

    forkJoin({
      employees: this.employeeService.getAllEmployees(),
      tasks: this.taskService.getAllTasks(),
      subtasks: this.subtaskService.getAllSubtasks()
    }).pipe(

      switchMap(data => {

        const assignmentRequests = data.subtasks.map(subtask =>
          this.subtaskService.getAssignments(subtask.id).pipe(
            catchError(() => {

              return of([] as SubtaskAssignment[]);
            })
          )
        );

        return forkJoin(assignmentRequests).pipe(
          map(assignments => ({
            ...data,
            assignments
          }))
        );
      })

    ).subscribe({

      next: data => {

        // Enregistrer les employés
        this.employees.set(data.employees);

        const employeeNames = new Map<number, string>();

        data.employees.forEach(employee => {
          employeeNames.set(
            employee.id,
            `${employee.firstName} ${employee.lastName}`.trim()
          );
        });

        // Construire les équipes par tâche
        const rows: TeamTaskRow[] = data.tasks.map(task => {

          const projectManager = new Set<string>();
          const developers = new Set<string>();
          const testers = new Set<string>();
          const integrators = new Set<string>();

          data.subtasks.forEach((subtask, index) => {

            // Vérifier que la sous-tâche appartient à cette tâche
            if (subtask.taskId !== task.id) {
              return;
            }

            const assignments = data.assignments[index] ?? [];

            assignments.forEach(assignment => {

              const employeeName =
                employeeNames.get(assignment.employeeId) ||
                assignment.employeeName ||
                `Employé #${assignment.employeeId}`;

              switch (assignment.role) {

                case 'PROJECT_MANAGER':
                  projectManager.add(employeeName);
                  break;

                case 'DEVELOPER':
                  developers.add(employeeName);
                  break;

                case 'TESTER':
                  testers.add(employeeName);
                  break;

                case 'INTEGRATOR':
                  integrators.add(employeeName);
                  break;
              }

            });

          });

          return {
            id: task.id,
            title: task.title,
            projectManager: Array.from(projectManager),
            developers: Array.from(developers),
            testers: Array.from(testers),
            integrators: Array.from(integrators)
          };
        });

        // Mettre à jour le signal
        this.teamTasks.set(rows);

        this.loading.set(false);
      },

      error: error => {


        this.errorMessage.set(
          apiErrorMessage(error, 'Impossible de récupérer les informations des équipes.')
        );

        this.loading.set(false);
      }

    });
  }

  // ==============================
  // AFFICHAGE DES NOMS
  // ==============================

  getNames(names: string[]): string {
    return names.length > 0 ? names.join(', ') : '—';
  }

  /** Met à jour un employé après modification de ses compétences. */
  onEmployeeUpdated(updated: Employee): void {
    this.employees.update(employees => employees.map(employee => employee.id === updated.id ? updated : employee));
  }
}


import { apiErrorMessage } from '../../core/http/api-error';
import {
  Component,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { TaskService } from '../../core/services/task.service';
import { SubtaskService } from '../../core/services/subtask.service';
import { SubtaskAssignment } from '../../core/models/workflow.model';
import { ProjectService } from '../../core/services/project.service';

import { Task } from '../../core/models/task.model';
import { Subtask } from '../../core/models/subtask.model';
import { Project } from '../../core/models/project.model';
import { TASK_STATUS_BADGES } from '../../shared/ui/badge/badge-tones';
import { UiButton } from '../../shared/ui/button/button';
import { UiIcon } from '../../shared/ui/icon/icon';
import { UiSkeleton } from '../../shared/ui/skeleton/skeleton';
import { UiTooltip } from '../../shared/ui/tooltip/tooltip';

interface CalendarDay {
  date: Date;
  dateKey: string;
  dayNumber: number;
  currentMonth: boolean;
  isToday: boolean;
}

interface CalendarEvent {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  status: string;
  type: 'TASK' | 'SUBTASK';
  projectId: number;
  employeeIds: string[];
}

interface EmployeeOption {
  id: string;
  name: string;
}

@Component({
  selector: 'app-planning',
  standalone: true,
  imports: [CommonModule, UiButton, UiIcon, UiSkeleton, UiTooltip],
  templateUrl: './planning.html',
  styleUrl: './planning.css'
})
export class PlanningComponent implements OnInit {

  private readonly tasksApi = inject(TaskService);
  private readonly subtasksApi = inject(SubtaskService);
  private readonly projectsApi = inject(ProjectService);

  readonly tasks = signal<Task[]>([]);
  readonly subtasks = signal<Subtask[]>([]);
  readonly projects = signal<Project[]>([]);

  readonly assignments = signal<Record<number, SubtaskAssignment[]>>({});

  readonly loading = signal(true);
  readonly error = signal('');

  // Filtres
  readonly selectedEmployee = signal('');
  readonly selectedProject = signal('');
  readonly selectedStatus = signal('');
  readonly selectedType = signal('ALL');

  // Mois affiché
  readonly currentDate = signal(new Date());

  readonly statusLabels = TASK_STATUS_BADGES;

  readonly weekDays = [
    'Lundi',
    'Mardi',
    'Mercredi',
    'Jeudi',
    'Vendredi',
    'Samedi',
    'Dimanche'
  ];

  // Employés réellement présents dans les affectations.
  readonly employees = computed<EmployeeOption[]>(() => {

    const employeeMap = new Map<string, string>();

    Object.values(this.assignments()).forEach(list => {
      list.forEach(assignment => {
        employeeMap.set(
          String(assignment.employeeId),
          assignment.employeeName
        );
      });
    });

    return Array.from(employeeMap.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  });

  // Conversion des tâches et sous-tâches en événements.
  readonly allEvents = computed<CalendarEvent[]>(() => {

    const taskEvents: CalendarEvent[] = this.tasks().map(task => {

      const taskId = Number(task.id);

      // Les employés affectés aux sous-tâches de cette tâche.
      const taskEmployeeIds = this.subtasks()
        .filter(subtask => Number(subtask.taskId) === taskId)
        .flatMap(subtask =>
          (this.assignments()[subtask.id] ?? [])
            .map(assignment => String(assignment.employeeId))
        );

      return {
        id: `T-${task.id}`,
        title: task.title,
        startDate: this.normalizeDate(task.startDate),
        endDate: this.normalizeDate(task.endDate),
        status: String(task.status ?? 'TODO'),
        type: 'TASK',
        projectId: Number((task as any).projectId ?? 0),
        employeeIds: [...new Set(taskEmployeeIds)]
      };
    });

    const subtaskEvents: CalendarEvent[] = this.subtasks().map(subtask => {

      const parentTask = this.tasks().find(
        task => Number(task.id) === Number(subtask.taskId)
      );

      const assignedEmployees = (
        this.assignments()[subtask.id] ?? []
      ).map(assignment => String(assignment.employeeId));

      return {
        id: `S-${subtask.id}`,
        title: subtask.title,
        startDate: this.normalizeDate(subtask.startDate),
        endDate: this.normalizeDate(subtask.endDate),
        status: String(subtask.status ?? 'TODO'),
        type: 'SUBTASK',
        projectId: Number((parentTask as any)?.projectId ?? 0),
        employeeIds: [...new Set(assignedEmployees)]
      };
    });

    return [...taskEvents, ...subtaskEvents];
  });

  // Application des filtres.
  readonly visibleEvents = computed(() => {

    const employeeFilter = this.selectedEmployee();
    const projectFilter = this.selectedProject();
    const statusFilter = this.selectedStatus();
    const typeFilter = this.selectedType();

    return this.allEvents().filter(event => {

      if (
        employeeFilter &&
        !event.employeeIds.includes(employeeFilter)
      ) {
        return false;
      }

      if (
        projectFilter &&
        event.projectId !== Number(projectFilter)
      ) {
        return false;
      }

      if (statusFilter && event.status !== statusFilter) {
        return false;
      }

      if (typeFilter !== 'ALL' && event.type !== typeFilter) {
        return false;
      }

      return true;
    });
  });

  // Titre du mois.
  readonly monthTitle = computed(() => {

    return this.currentDate().toLocaleDateString('fr-FR', {
      month: 'long',
      year: 'numeric'
    });
  });

  // Génération des 42 cases du calendrier.
  readonly calendarDays = computed<CalendarDay[]>(() => {

    const current = this.currentDate();

    const year = current.getFullYear();
    const month = current.getMonth();

    const firstDay = new Date(year, month, 1);
    const mondayOffset = (firstDay.getDay() + 6) % 7;

    const startDate = new Date(year, month, 1 - mondayOffset);
    const today = this.dateKey(new Date());

    return Array.from({ length: 42 }, (_, index) => {

      const date = new Date(startDate);
      date.setDate(startDate.getDate() + index);

      return {
        date,
        dateKey: this.dateKey(date),
        dayNumber: date.getDate(),
        currentMonth: date.getMonth() === month,
        isToday: this.dateKey(date) === today
      };
    });
  });

  ngOnInit(): void {
    this.loadPlanning();
  }

  // Chargement général.
  loadPlanning(): void {

    this.loading.set(true);
    this.error.set('');

    this.projectsApi.getProjects().subscribe({
      next: projects => this.projects.set(projects ?? []),
      error: () => { /* déjà journalisée par errorInterceptor */ }
    });

    this.tasksApi.getAllTasks().subscribe({

      next: tasks => {

        this.tasks.set(tasks ?? []);

        this.subtasksApi.getAllSubtasks().subscribe({

          next: subtasks => {

            this.subtasks.set(subtasks ?? []);
            this.loadAssignments(subtasks ?? []);

          },

          error: error => {
            this.error.set(apiErrorMessage(error, 'Impossible de charger les sous-tâches.'));
            this.loading.set(false);
          }
        });
      },

      error: error => {
        this.error.set(apiErrorMessage(error, 'Impossible de charger les tâches.'));
        this.loading.set(false);
      }
    });
  }

  // Récupération des affectations REST de chaque sous-tâche.
  private loadAssignments(subtasks: Subtask[]): void {

    if (subtasks.length === 0) {
      this.assignments.set({});
      this.loading.set(false);
      return;
    }

    const requests = subtasks.map(subtask =>
      this.subtasksApi.getAssignments(subtask.id).pipe(
        catchError(() => {
          return of([]);
        })
      )
    );

    forkJoin(requests).subscribe({
      next: results => {

        const assignmentMap: Record<number, SubtaskAssignment[]> = {};

        subtasks.forEach((subtask, index) => {
          assignmentMap[subtask.id] = results[index] ?? [];
        });

        this.assignments.set(assignmentMap);
        this.loading.set(false);
      },

      error: error => {
        this.error.set(apiErrorMessage(error, 'Impossible de charger les affectations.'));
        this.loading.set(false);
      }
    });
  }

  // Événements présents dans une journée.
  /** Titres des éléments au-delà des 3 affichés dans une journée (infobulle « +N »). */
  moreTitles(dateKey: string): string {
    return this.eventsForDate(dateKey).slice(3).map(event => event.title).join(', ');
  }

  eventsForDate(dateKey: string): CalendarEvent[] {

    return this.visibleEvents().filter(event => {

      if (!event.startDate || !event.endDate) {
        return false;
      }

      return event.startDate <= dateKey &&
        event.endDate >= dateKey;
    });
  }

  // Navigation.
  previousMonth(): void {

    const date = this.currentDate();

    this.currentDate.set(
      new Date(date.getFullYear(), date.getMonth() - 1, 1)
    );
  }

  nextMonth(): void {

    const date = this.currentDate();

    this.currentDate.set(
      new Date(date.getFullYear(), date.getMonth() + 1, 1)
    );
  }

  goToToday(): void {
    this.currentDate.set(new Date());
  }

  // Normalisation des dates en YYYY-MM-DD.
  private normalizeDate(value: string | Date | null | undefined): string {

    if (!value) return '';

    if (value instanceof Date) {
      return this.dateKey(value);
    }

    return String(value).substring(0, 10);
  }

  private dateKey(date: Date): string {

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }
}

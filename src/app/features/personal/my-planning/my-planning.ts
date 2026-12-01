
import { apiErrorMessage } from '../../../core/http/api-error';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

import { AuthService } from '../../../core/auth/auth.service';
import { TaskService } from '../../../core/services/task.service';

import { Subtask } from '../../../core/models/subtask.model';
import { Task } from '../../../core/models/task.model';
import { SubtaskService } from '../../../core/services/subtask.service';
import { AssignmentRole } from '../../../core/models/workflow.model';
import { UiAvatar } from '../../../shared/ui/avatar/avatar';
import { UiButton } from '../../../shared/ui/button/button';
import { UiIcon } from '../../../shared/ui/icon/icon';
import { UiSkeleton } from '../../../shared/ui/skeleton/skeleton';
import { UiTooltip } from '../../../shared/ui/tooltip/tooltip';

interface CalendarDay {
  date: Date;
  dayNumber: number;
  currentMonth: boolean;
  today: boolean;
  subtasks: Subtask[];
}

@Component({
  selector: 'app-my-planning',
  standalone: true,
  imports: [CommonModule, UiAvatar, UiButton, UiIcon, UiSkeleton, UiTooltip],
  templateUrl: './my-planning.html',
  styleUrl: './my-planning.css'
})
export class MyPlanningComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly subtaskService = inject(SubtaskService);
  private readonly taskService = inject(TaskService);
  private readonly router = inject(Router);

  readonly profile = this.auth.personalProfile;

  readonly subtasks = signal<Subtask[]>([]);
  readonly tasks = signal<Task[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal('');

  readonly currentDate = signal(new Date());

  readonly monthLabel = computed(() =>
    this.currentDate().toLocaleDateString('fr-FR', {
      month: 'long',
      year: 'numeric'
    })
  );

  readonly calendarDays = computed(() => {
    const current = this.currentDate();
    const year = current.getFullYear();
    const month = current.getMonth();

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    // Le calendrier commence le lundi.
    const offset = (firstDay.getDay() + 6) % 7;

    const start = new Date(year, month, 1 - offset);
    const totalCells = Math.ceil((offset + lastDay.getDate()) / 7) * 7;

    const today = new Date();

    const days: CalendarDay[] = [];

    for (let i = 0; i < totalCells; i++) {
      const date = new Date(start);
      date.setDate(start.getDate() + i);

      days.push({
        date,
        dayNumber: date.getDate(),
        currentMonth: date.getMonth() === month,
        today: this.isSameDay(date, today),
        subtasks: this.getSubtasksForDate(date)
      });
    }

    return days;
  });

  readonly totalSubtasks = computed(() => this.subtasks().length);

  ngOnInit(): void {
    if (!this.profile()) {
      this.router.navigate(['/personal']);
      return;
    }

    this.loadData();
  }

loadData(): void {
  this.loading.set(true);
  this.errorMessage.set('');

  const user = this.profile();

  if (!user || !user.employeeId || !user.role) {
    this.subtasks.set([]);
    this.loading.set(false);
    return;
  }

  this.taskService.getAllTasks().subscribe({
    next: tasks => this.tasks.set(tasks ?? []),
    error: () => { /* déjà journalisée par errorInterceptor */ }
  });

  this.subtaskService.getMyTasks(
    Number(user.employeeId),
    user.role as AssignmentRole
  ).subscribe({
    next: subtasks => {
      this.subtasks.set(subtasks ?? []);
      this.loading.set(false);
    },
    error: error => {
      this.subtasks.set([]);
      this.errorMessage.set(
        apiErrorMessage(error, 'Impossible de charger vos sous-tâches personnelles.')
      );
      this.loading.set(false);
    }
  });
}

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

  getSubtasksForDate(date: Date): Subtask[] {
    return this.subtasks().filter(subtask => {
      if (!subtask.startDate && !subtask.endDate) {
        return false;
      }

      const start = subtask.startDate
        ? this.startOfDay(new Date(subtask.startDate))
        : this.startOfDay(new Date(subtask.endDate!));

      const end = subtask.endDate
        ? this.startOfDay(new Date(subtask.endDate))
        : start;

      const current = this.startOfDay(date);

      return current >= start && current <= end;
    });
  }

  getTaskTitle(subtask: Subtask): string {
    const taskId = (subtask as any).taskId ?? (subtask as any).task?.id;
    const task = this.tasks().find(item => item.id === taskId);

    return task?.title ?? 'Tâche inconnue';
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      TODO: 'À faire',
      IN_PROGRESS: 'En cours',
      COMPLETED: 'Terminée',
      CANCELLED: 'Annulée'
    };

    return labels[status] ?? status;
  }

  getStatusClass(status: string): string {
    return (status ?? '').toLowerCase();
  }

  isSameDay(first: Date, second: Date): boolean {
    return first.getFullYear() === second.getFullYear()
      && first.getMonth() === second.getMonth()
      && first.getDate() === second.getDate();
  }

  private startOfDay(date: Date): Date {
    return new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate()
    );
  }

  goToTasks(): void {
    this.router.navigate(['/personal/tasks']);
  }
}

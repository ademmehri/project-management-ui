import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';

import { apiErrorMessage } from '../../core/http/api-error';
import { Leave } from '../../core/models/leave.model';
import { EmployeeService } from '../../core/services/employee.service';
import { UiAvatar } from '../../shared/ui/avatar/avatar';
import { UiStatusBadge } from '../../shared/ui/badge/badge';
import { LEAVE_STATUS_BADGES } from '../../shared/ui/badge/badge-tones';
import { UiButton } from '../../shared/ui/button/button';
import { UiEmptyState } from '../../shared/ui/empty-state/empty-state';
import { UiIcon } from '../../shared/ui/icon/icon';
import { UiSkeleton } from '../../shared/ui/skeleton/skeleton';

const DAY = 86_400_000;

/** Congés et disponibilités (lecture seule) : absences de l'équipe qui influencent la capacité des sprints. */
@Component({
  selector: 'app-leaves',
  standalone: true,
  imports: [DatePipe, UiAvatar, UiButton, UiEmptyState, UiIcon, UiSkeleton, UiStatusBadge],
  templateUrl: './leaves.html',
  styleUrl: './leaves.css'
})
export class LeavesComponent implements OnInit {
  private readonly employeeService = inject(EmployeeService);

  readonly leaves = signal<Leave[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal('');
  readonly statusFilter = signal('');

  private readonly today = new Date(new Date().toDateString()).getTime();

  readonly statusFilters = computed(() => {
    const counts = new Map<string, number>();
    for (const leave of this.leaves()) counts.set(leave.status, (counts.get(leave.status) ?? 0) + 1);
    return [
      { value: '', label: 'Tous', count: this.leaves().length },
      ...[...counts.entries()].map(([value, count]) => ({ value, label: LEAVE_STATUS_BADGES[value]?.label ?? value, count }))
    ];
  });

  /** Congés filtrés : en cours et à venir d'abord, puis passés (du plus récent au plus ancien). */
  readonly visible = computed(() => {
    const status = this.statusFilter();
    return this.leaves()
      .filter(leave => !status || leave.status === status)
      .sort((a, b) => {
        const pastA = this.isPast(a), pastB = this.isPast(b);
        if (pastA !== pastB) return pastA ? 1 : -1;
        return pastA ? b.startDate.localeCompare(a.startDate) : a.startDate.localeCompare(b.startDate);
      });
  });

  readonly pendingCount = computed(() => this.leaves().filter(leave => leave.status === 'PENDING').length);
  readonly ongoing = computed(() => this.leaves().filter(leave => leave.status === 'APPROVED' && this.isOngoing(leave)));
  readonly upcomingCount = computed(() =>
    this.leaves().filter(leave => leave.status === 'APPROVED' && Date.parse(leave.startDate) > this.today).length);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.employeeService.getAllLeaves().subscribe({
      next: leaves => {
        this.leaves.set(leaves ?? []);
        this.loading.set(false);
      },
      error: error => {
        this.errorMessage.set(apiErrorMessage(error, 'Impossible de récupérer les congés.'));
        this.loading.set(false);
      }
    });
  }

  fullName(leave: Leave): string {
    return `${leave.employeeFirstName} ${leave.employeeLastName}`;
  }

  /** Durée en jours calendaires (bornes incluses). */
  days(leave: Leave): number {
    return Math.max(1, Math.round((Date.parse(leave.endDate) - Date.parse(leave.startDate)) / DAY) + 1);
  }

  isOngoing(leave: Leave): boolean {
    return Date.parse(leave.startDate) <= this.today && Date.parse(leave.endDate) >= this.today;
  }

  isPast(leave: Leave): boolean {
    return Date.parse(leave.endDate) < this.today;
  }
}

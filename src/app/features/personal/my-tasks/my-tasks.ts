import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { Subtask } from '../../../core/models/subtask.model';
import { AuthService } from '../../../core/auth/auth.service';
import { AssignmentDialogComponent } from './assignment-dialog/assignment-dialog';
import { AssignableRole } from './employee-qualification';
import { roleLabel } from './my-tasks-labels';
import { MyTasksStore } from './my-tasks.store';
import { RejectionDecision, TaskCardComponent } from './task-card/task-card';
import { WorkflowCommentDialogComponent } from './workflow-comment-dialog/workflow-comment-dialog';
import { PersonalActor, isVisible } from './workflow-permissions';
import { UiAvatar } from '../../../shared/ui/avatar/avatar';
import { UiButton } from '../../../shared/ui/button/button';
import { UiEmptyState } from '../../../shared/ui/empty-state/empty-state';
import { UiIcon } from '../../../shared/ui/icon/icon';
import { UiSkeleton } from '../../../shared/ui/skeleton/skeleton';

const REJECTION_DIALOGS: Record<RejectionDecision, { title: string; placeholder: string }> = {
  TEST_FAILED: { title: 'Signaler un problème', placeholder: 'Décrivez le problème détecté...' },
  REQUEST_CHANGES: { title: 'Demander des corrections', placeholder: 'Expliquez les corrections demandées...' }
};

/** Espace personnel : sous-tâches de l'utilisateur, filtres et actions du workflow. */
@Component({
  selector: 'app-my-tasks',
  standalone: true,
  imports: [TaskCardComponent, AssignmentDialogComponent, WorkflowCommentDialogComponent, UiAvatar, UiButton, UiEmptyState, UiIcon, UiSkeleton],
  providers: [MyTasksStore],
  templateUrl: './my-tasks.html',
  styleUrl: './my-tasks.css'
})
export class MyTasksComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly store = inject(MyTasksStore);

  readonly actor = computed<PersonalActor | null>(() => this.auth.personalProfile());
  readonly roleLabel = computed(() => roleLabel(this.actor()?.role ?? ''));

  readonly searchTerm = signal('');
  readonly selectedStatus = signal('ALL');
  readonly showArchived = signal(false);

  readonly assignment = signal<{ subtask: Subtask; role: AssignableRole } | null>(null);
  readonly rejection = signal<{ subtask: Subtask; decision: RejectionDecision } | null>(null);

  readonly filteredSubtasks = computed(() => {
    const search = this.searchTerm().trim().toLowerCase();
    const status = this.selectedStatus();

    return this.store.subtasks()
      .filter(subtask => isVisible(this.actor(), this.store.context(subtask), this.showArchived()))
      .filter(subtask =>
        (!search
          || (subtask.title ?? '').toLowerCase().includes(search)
          || (subtask.description ?? '').toLowerCase().includes(search))
        && (status === 'ALL' || String(subtask.status ?? '').toUpperCase() === status));
  });

  readonly totalSubtasks = computed(() => this.filteredSubtasks().length);
  readonly todoSubtasks = computed(() => this.countByStatus('TODO'));
  readonly inProgressSubtasks = computed(() => this.countByStatus('IN_PROGRESS'));
  readonly completedSubtasks = computed(() => this.countByStatus('COMPLETED'));

  ngOnInit(): void {
    if (!this.actor()) {
      this.router.navigate(['/personal']);
      return;
    }

    this.store.load();
  }

  rejectionDialog(decision: RejectionDecision): { title: string; placeholder: string } {
    return REJECTION_DIALOGS[decision];
  }

  confirmRejection(comment: string): void {
    const rejection = this.rejection();

    if (!rejection || !comment) {
      return;
    }

    this.rejection.set(null);

    if (rejection.decision === 'TEST_FAILED') {
      this.store.reportProblemAndFail(rejection.subtask, comment);
    } else {
      this.store.decide(rejection.subtask, rejection.decision, comment);
    }
  }

  toggleArchived(): void {
    this.showArchived.update(value => !value);
    this.selectedStatus.set('ALL');
  }

  goToPlanning(): void {
    this.router.navigate(['/personal/planning']);
  }

  private countByStatus(status: string): number {
    return this.filteredSubtasks().filter(subtask => subtask.status === status).length;
  }
}

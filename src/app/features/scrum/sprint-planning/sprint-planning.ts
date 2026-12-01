import { CdkDrag, CdkDragDrop, CdkDropList, CdkDropListGroup } from '@angular/cdk/drag-drop';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Observable, forkJoin } from 'rxjs';

import { AuthService } from '../../../core/auth/auth.service';
import { apiErrorMessage } from '../../../core/http/api-error';
import { Capacity, SPRINT_STATUS_LABELS, Sprint } from '../../../core/models/scrum.model';
import { Subtask } from '../../../core/models/subtask.model';
import { ScrumService } from '../../../core/services/scrum.service';
import { ProjectPickerComponent } from '../project-picker/project-picker';
import { ScrumContextService } from '../scrum-context.service';
import { PlanningAssistantComponent } from '../planning-assistant/planning-assistant';
import { SprintFormDialogComponent } from '../sprint-form-dialog/sprint-form-dialog';
import { defaultSprint, totalPoints } from '../scrum-labels';
import { ConfirmDialogService } from '../../../shared/ui/confirm-dialog/confirm-dialog';
import { ToastService } from '../../../shared/ui/toast/toast';
import { UiIcon, icon } from '../../../shared/ui/icon/icon';
import { UiAvatar } from '../../../shared/ui/avatar/avatar';
import { UiPriorityBadge, UiStatusBadge } from '../../../shared/ui/badge/badge';
import { UiButton } from '../../../shared/ui/button/button';
import { UiEmptyState } from '../../../shared/ui/empty-state/empty-state';
import { UiProgressBar } from '../../../shared/ui/progress-bar/progress-bar';
import { UiSkeleton } from '../../../shared/ui/skeleton/skeleton';
import { UiTooltip } from '../../../shared/ui/tooltip/tooltip';

/**
 * Sprint Planning : sprints du projet, capacité de l'équipe (congés approuvés déduits)
 * comparée aux points engagés, et glisser-déposer des stories entre backlog et sprint.
 */
@Component({
  selector: 'app-sprint-planning',
  standalone: true,
  imports: [
    CdkDropListGroup, CdkDropList, CdkDrag, DatePipe, ProjectPickerComponent, SprintFormDialogComponent, PlanningAssistantComponent,
    UiAvatar, UiButton, UiEmptyState, UiIcon, UiPriorityBadge, UiProgressBar, UiSkeleton, UiStatusBadge, UiTooltip
  ],
  templateUrl: './sprint-planning.html',
  styleUrls: ['../scrum-shared.css', './sprint-planning.css']
})
export class SprintPlanningComponent {
  private readonly scrumService = inject(ScrumService);
  private readonly toast = inject(ToastService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly auth = inject(AuthService);
  readonly context = inject(ScrumContextService);

  readonly sprints = signal<Sprint[]>([]);
  readonly selectedSprintId = signal<number | null>(null);
  readonly backlog = signal<Subtask[]>([]);
  readonly sprintStories = signal<Subtask[]>([]);
  readonly capacity = signal<Capacity | null>(null);

  readonly loading = signal(false);
  readonly busy = signal(false);
  readonly errorMessage = signal('');
  /** Fenêtre de formulaire : `undefined` = fermée, `null` = création, sprint = modification. */
  readonly formSprint = signal<Sprint | null | undefined>(undefined);

  readonly statusLabels = SPRINT_STATUS_LABELS;
  readonly canManage = computed(() => this.auth.hasAnyRole(['PRODUCT_OWNER', 'SCRUM_MASTER']));
  readonly selectedSprint = computed(() => this.sprints().find(sprint => sprint.id === this.selectedSprintId()) ?? null);
  readonly hasActiveSprint = computed(() => this.sprints().some(sprint => sprint.status === 'ACTIVE'));
  readonly backlogPoints = computed(() => totalPoints(this.backlog()));
  readonly sprintPoints = computed(() => totalPoints(this.sprintStories()));
  /** Taux d'engagement : points engagés / capacité (en %). */
  readonly commitment = computed(() => {
    const cap = this.capacity();
    return cap && cap.capacityPoints ? Math.round((cap.plannedPoints / cap.capacityPoints) * 100) : 0;
  });
  readonly editable = computed(() => this.canManage() && !!this.selectedSprint() && this.selectedSprint()!.status !== 'CLOSED');

  constructor() {
    effect(() => {
      const projectId = this.context.projectId();
      this.selectedSprintId.set(null);
      if (projectId) {
        this.loadSprints(projectId);
      } else {
        this.sprints.set([]);
      }
    });
  }

  loadSprints(projectId: number, selectId?: number): void {
    this.loading.set(true);
    this.scrumService.getSprints(projectId).subscribe({
      next: sprints => {
        this.sprints.set(sprints ?? []);
        this.loading.set(false);
        const target = selectId ?? this.selectedSprintId() ?? defaultSprint(sprints ?? [])?.id ?? null;
        this.select(target);
      },
      error: error => {
        this.loading.set(false);
        this.errorMessage.set(apiErrorMessage(error, 'Impossible de charger les sprints.'));
      }
    });
  }

  select(sprintId: number | null): void {
    this.selectedSprintId.set(sprintId);
    this.capacity.set(null);
    const projectId = this.context.projectId();
    if (!sprintId || !projectId) {
      this.sprintStories.set([]);
      return;
    }

    forkJoin({
      backlog: this.scrumService.getBacklog(projectId),
      stories: this.scrumService.getSprintStories(sprintId),
      capacity: this.scrumService.getCapacity(sprintId)
    }).subscribe({
      next: ({ backlog, stories, capacity }) => {
        this.backlog.set(backlog);
        this.sprintStories.set(stories);
        this.capacity.set(capacity);
      },
      error: error => this.errorMessage.set(apiErrorMessage(error, 'Impossible de charger le sprint.'))
    });
  }

  /** Glisser-déposer entre le backlog (`backlog`) et le sprint (`sprint`). */
  drop(event: CdkDragDrop<Subtask[]>, target: 'backlog' | 'sprint'): void {
    const sprint = this.selectedSprint();
    if (!sprint || event.previousContainer === event.container) {
      return;
    }
    const story: Subtask = event.item.data;
    const request$ = target === 'sprint'
      ? this.scrumService.addStoryToSprint(sprint.id, story.id)
      : this.scrumService.removeStoryFromSprint(sprint.id, story.id);

    this.run(request$, target === 'sprint' ? 'Story ajoutée au sprint.' : 'Story renvoyée dans le backlog.');
  }

  async start(): Promise<void> {
    const sprint = this.selectedSprint();
    const capacity = this.capacity();
    if (!sprint) return;
    const overCommitted = !!capacity?.overCommitted;
    const confirmed = await this.confirmDialog.ask({
      title: `Démarrer « ${sprint.name} » ?`,
      message: 'Le sprint passera « En cours » et le Scrum board deviendra modifiable.',
      details: overCommitted && capacity
        ? [`Attention : ${capacity.plannedPoints} points engagés pour une capacité estimée de ${capacity.capacityPoints}.`]
        : undefined,
      confirmLabel: 'Démarrer le sprint',
      tone: overCommitted ? 'warning' : 'primary',
      icon: icon('play')
    });
    if (confirmed) {
      this.run(this.scrumService.startSprint(sprint.id), `« ${sprint.name} » a démarré.`);
    }
  }

  async close(): Promise<void> {
    const sprint = this.selectedSprint();
    if (!sprint) return;
    const confirmed = await this.confirmDialog.ask({
      title: `Clôturer « ${sprint.name} » ?`,
      message: 'Les stories non acceptées retourneront dans le Product Backlog.',
      confirmLabel: 'Clôturer le sprint',
      tone: 'warning',
      icon: icon('flag-triangle-right')
    });
    if (confirmed) {
      this.run(this.scrumService.closeSprint(sprint.id), `« ${sprint.name} » est clôturé.`);
    }
  }

  async remove(): Promise<void> {
    const sprint = this.selectedSprint();
    const projectId = this.context.projectId();
    if (!sprint || !projectId) return;
    const confirmed = await this.confirmDialog.confirmDelete(`« ${sprint.name} »`, 'Ses stories retourneront dans le Product Backlog.');
    if (!confirmed) return;
    this.busy.set(true);
    this.scrumService.deleteSprint(sprint.id).subscribe({
      next: () => {
        this.busy.set(false);
        this.selectedSprintId.set(null);
        this.toast.success(`« ${sprint.name} » a été supprimé.`);
        this.loadSprints(projectId);
      },
      error: error => {
        this.busy.set(false);
        this.toast.error(apiErrorMessage(error, 'Impossible de supprimer le sprint.'));
      }
    });
  }

  /** Stories ajoutées par la planification assistée. */
  onPlanningApplied(count: number): void {
    this.toast.ai(`${count} story(s) ajoutée(s) au sprint.`, 'Planification assistée appliquée');
    const projectId = this.context.projectId();
    if (projectId) this.loadSprints(projectId);
  }

  onSaved(sprint: Sprint): void {
    this.formSprint.set(undefined);
    this.loadSprints(sprint.projectId, sprint.id);
  }

  /** Exécute une action puis recharge les sprints (totaux) et le sprint sélectionné. */
  private run(request$: Observable<unknown>, success: string): void {
    const projectId = this.context.projectId();
    this.busy.set(true);
    this.errorMessage.set('');
    request$.subscribe({
      next: () => {
        this.busy.set(false);
        this.toast.success(success);
        if (projectId) this.loadSprints(projectId);
      },
      error: error => {
        this.busy.set(false);
        this.toast.error(apiErrorMessage(error, 'Action refusée.'));
        this.select(this.selectedSprintId());
      }
    });
  }
}

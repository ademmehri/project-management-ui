import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';
import { Component, computed, effect, inject, signal } from '@angular/core';

import { AuthService } from '../../../core/auth/auth.service';
import { apiErrorMessage } from '../../../core/http/api-error';
import { Subtask, storySentence } from '../../../core/models/subtask.model';
import { Task } from '../../../core/models/task.model';
import { ScrumService } from '../../../core/services/scrum.service';
import { TaskService } from '../../../core/services/task.service';
import { ProjectPickerComponent } from '../project-picker/project-picker';
import { ScrumContextService } from '../scrum-context.service';
import { acceptanceCriteriaLines } from '../scrum-labels';
import { ToastService } from '../../../shared/ui/toast/toast';
import { RouterLink } from '@angular/router';
import { avatarColors } from '../../../shared/ui/avatar/avatar';
import { UiPriorityBadge } from '../../../shared/ui/badge/badge';
import { UiEmptyState } from '../../../shared/ui/empty-state/empty-state';
import { UiIcon } from '../../../shared/ui/icon/icon';
import { UiSkeleton } from '../../../shared/ui/skeleton/skeleton';
import { UiTooltip } from '../../../shared/ui/tooltip/tooltip';

/** Product Backlog : stories hors sprint, classées par le Product Owner par glisser-déposer. */
@Component({
  selector: 'app-backlog',
  standalone: true,
  imports: [CdkDropList, CdkDrag, CdkDragHandle, ProjectPickerComponent, RouterLink, UiEmptyState, UiIcon, UiPriorityBadge, UiSkeleton, UiTooltip],
  templateUrl: './backlog.html',
  styleUrls: ['../scrum-shared.css', './backlog.css']
})
export class BacklogComponent {
  private readonly scrumService = inject(ScrumService);
  private readonly toast = inject(ToastService);
  private readonly taskService = inject(TaskService);
  private readonly context = inject(ScrumContextService);
  private readonly auth = inject(AuthService);

  readonly stories = signal<Subtask[]>([]);
  readonly epics = signal<Task[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal('');
  readonly expanded = signal<number | null>(null);

  readonly canReorder = computed(() => this.auth.hasAnyRole(['PRODUCT_OWNER']));
  readonly totalPoints = computed(() => this.stories().reduce((sum, story) => sum + (story.storyPoints ?? 0), 0));
  readonly unestimated = computed(() => this.stories().filter(story => !story.storyPoints).length);

  /** Filtres d'affichage (le classement par glisser-déposer est désactivé pendant un filtrage). */
  readonly search = signal('');
  readonly epicFilter = signal<number | null>(null);
  readonly filtering = computed(() => !!this.search().trim() || this.epicFilter() !== null);
  readonly hasProject = computed(() => this.context.projectId() !== null);

  readonly visibleStories = computed(() => {
    const query = normalize(this.search());
    const epic = this.epicFilter();
    return this.stories().filter(story =>
      (epic === null || story.taskId === epic) &&
      (!query || normalize(`${story.title} ${storySentence(story) ?? ''}`).includes(query)));
  });

  /** Epics présents dans le backlog, avec leur nombre de stories. */
  readonly epicOptions = computed(() => {
    const counts = new Map<number, number>();
    for (const story of this.stories()) counts.set(story.taskId, (counts.get(story.taskId) ?? 0) + 1);
    return [...counts.entries()].map(([id, count]) => ({ id, count, title: this.epicTitleById(id) }));
  });

  readonly storySentence = storySentence;
  readonly criteria = acceptanceCriteriaLines;

  constructor() {
    effect(() => {
      const projectId = this.context.projectId();
      if (projectId) {
        this.load(projectId);
      } else {
        this.stories.set([]);
      }
    });
  }

  load(projectId: number): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.taskService.getTasksByProjectId(projectId).subscribe({
      next: epics => this.epics.set(epics ?? []),
      error: () => this.epics.set([])
    });

    this.scrumService.getBacklog(projectId).subscribe({
      next: stories => {
        this.stories.set(stories ?? []);
        this.loading.set(false);
      },
      error: error => {
        this.errorMessage.set(apiErrorMessage(error, 'Impossible de charger le Product Backlog.'));
        this.loading.set(false);
      }
    });
  }

  epicTitle(story: Subtask): string {
    return this.epicTitleById(story.taskId);
  }

  private epicTitleById(id: number): string {
    return this.epics().find(epic => epic.id === id)?.title ?? `Epic ${id}`;
  }

  /** Couleur stable par epic (fond, texte). */
  epicColors(story: Subtask): readonly [string, string] {
    return avatarColors(this.epicTitle(story));
  }

  /** Rang dans le backlog complet (même quand la liste est filtrée). */
  rank(story: Subtask): number {
    return this.stories().indexOf(story) + 1;
  }

  clearFilters(): void {
    this.search.set('');
    this.epicFilter.set(null);
  }

  toggle(storyId: number): void {
    this.expanded.update(current => (current === storyId ? null : storyId));
  }

  drop(event: CdkDragDrop<Subtask[]>): void {
    const projectId = this.context.projectId();
    if (!projectId || event.previousIndex === event.currentIndex) {
      return;
    }

    const previous = this.stories();
    const reordered = [...previous];
    moveItemInArray(reordered, event.previousIndex, event.currentIndex);
    this.stories.set(reordered);
    this.saving.set(true);
    this.errorMessage.set('');

    this.scrumService.reorderBacklog(projectId, reordered.map(story => story.id)).subscribe({
      next: saved => {
        this.stories.set(saved);
        this.saving.set(false);
      },
      error: error => {
        this.stories.set(previous);
        this.saving.set(false);
        this.toast.error(apiErrorMessage(error, 'Le nouvel ordre n’a pas pu être enregistré.'));
      }
    });
  }
}

function normalize(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

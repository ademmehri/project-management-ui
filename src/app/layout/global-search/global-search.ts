import { CdkConnectedOverlay, CdkOverlayOrigin, ConnectedPosition } from '@angular/cdk/overlay';
import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';

import { EmployeeService } from '../../core/services/employee.service';
import { ProjectService } from '../../core/services/project.service';
import { SubtaskService } from '../../core/services/subtask.service';
import { ScrumContextService } from '../../features/scrum/scrum-context.service';
import { PROJECT_STATUS_BADGES } from '../../shared/ui/badge/badge-tones';
import { UiSkeleton } from '../../shared/ui/skeleton/skeleton';
import { UiIcon, IconName, icon } from '../../shared/ui/icon/icon';

type ResultKind = 'project' | 'story' | 'employee';

interface SearchResult {
  kind: ResultKind;
  id: number;
  title: string;
  subtitle: string;
  icon: IconName;
}

interface SearchGroup { label: string; results: SearchResult[]; }

const MAX_PER_GROUP = 5;

const POSITIONS: ConnectedPosition[] = [
  { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 6 },
  { originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top', offsetY: 6 }
];

/**
 * Recherche globale de la barre supérieure : projets, stories et employés.
 * Données chargées au premier usage (chaque source est facultative selon les droits du rôle),
 * navigation clavier ↑ ↓ Entrée Échap, raccourci Ctrl/⌘ + K.
 */
@Component({
  selector: 'app-global-search',
  standalone: true,
  imports: [UiIcon, CdkConnectedOverlay, CdkOverlayOrigin, UiSkeleton],
  templateUrl: './global-search.html',
  styleUrl: './global-search.css',
  host: { '(document:keydown)': 'onGlobalKeydown($event)' }
})
export class GlobalSearchComponent {
  private readonly router = inject(Router);
  private readonly projectService = inject(ProjectService);
  private readonly subtaskService = inject(SubtaskService);
  private readonly employeeService = inject(EmployeeService);
  private readonly scrumContext = inject(ScrumContextService);

  protected readonly positions = POSITIONS;
  protected readonly isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

  readonly query = signal('');
  readonly open = signal(false);
  readonly loading = signal(false);
  readonly activeIndex = signal(0);
  private readonly index = signal<SearchResult[] | null>(null);

  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('input');

  readonly groups = computed<SearchGroup[]>(() => {
    const query = normalize(this.query());
    const all = this.index();
    if (!query || !all) return [];
    const matches = all.filter(result => normalize(`${result.title} ${result.subtitle}`).includes(query));
    const pick = (kind: ResultKind) => matches.filter(result => result.kind === kind).slice(0, MAX_PER_GROUP);
    return [
      { label: 'Projets', results: pick('project') },
      { label: 'Stories', results: pick('story') },
      { label: 'Employés', results: pick('employee') }
    ].filter(group => group.results.length);
  });

  readonly flat = computed(() => this.groups().flatMap(group => group.results));

  onFocus(): void {
    this.open.set(true);
    this.ensureIndex();
  }

  onInput(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
    this.activeIndex.set(0);
    this.open.set(true);
  }

  clear(): void {
    this.query.set('');
    this.input().nativeElement.focus();
  }

  close(): void {
    this.open.set(false);
  }

  onOutsideClick(event: MouseEvent): void {
    if (!this.input().nativeElement.closest('.search')?.contains(event.target as Node)) this.close();
  }

  onKeydown(event: KeyboardEvent): void {
    const count = this.flat().length;
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.open.set(true);
        if (count) this.activeIndex.set((this.activeIndex() + 1) % count);
        break;
      case 'ArrowUp':
        event.preventDefault();
        if (count) this.activeIndex.set((this.activeIndex() - 1 + count) % count);
        break;
      case 'Enter': {
        const result = this.flat()[this.activeIndex()];
        if (result) { event.preventDefault(); this.go(result); }
        break;
      }
      case 'Escape':
        event.preventDefault();
        if (this.query()) this.query.set('');
        else { this.close(); this.input().nativeElement.blur(); }
        break;
      default:
        return;
    }
    document.getElementById(`pf-search-${this.activeIndex()}`)?.scrollIntoView({ block: 'nearest' });
  }

  onGlobalKeydown(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      this.input().nativeElement.focus();
      this.input().nativeElement.select();
    }
  }

  indexOf(result: SearchResult): number {
    return this.flat().indexOf(result);
  }

  go(result: SearchResult): void {
    this.close();
    this.query.set('');
    this.input().nativeElement.blur();
    switch (result.kind) {
      case 'project':
        // Le projet devient aussi le projet courant des pages Scrum.
        this.scrumContext.select(result.id);
        this.router.navigate(['/projects']);
        break;
      case 'story':
        this.router.navigate(['/subtasks']);
        break;
      case 'employee':
        this.router.navigate(['/team']);
        break;
    }
  }

  /** Charge une seule fois les trois sources ; une source refusée (droits) est simplement ignorée. */
  private ensureIndex(): void {
    if (this.index() || this.loading()) return;
    this.loading.set(true);
    forkJoin({
      projects: this.projectService.getProjects().pipe(catchError(() => of([]))),
      stories: this.subtaskService.getAllSubtasks().pipe(catchError(() => of([]))),
      employees: this.employeeService.getAllEmployees().pipe(catchError(() => of([])))
    }).subscribe(({ projects, stories, employees }) => {
      this.index.set([
        ...projects.map(project => ({
          kind: 'project' as const, id: project.id, title: project.name, icon: icon('folder-kanban'),
          subtitle: PROJECT_STATUS_BADGES[project.status]?.label ?? project.status
        })),
        ...stories.map(story => ({
          kind: 'story' as const, id: story.id, title: story.title, icon: icon('list-checks'),
          subtitle: story.storyPoints != null ? `${story.storyPoints} pts` : 'Non estimée'
        })),
        ...employees.map(employee => ({
          kind: 'employee' as const, id: employee.id, title: `${employee.firstName} ${employee.lastName}`, icon: icon('user-round'),
          subtitle: employee.position || employee.email
        }))
      ]);
      this.loading.set(false);
    });
  }
}

function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

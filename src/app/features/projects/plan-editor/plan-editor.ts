import { Component, computed, input, model, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { Employee } from '../../../core/models/employee.model';
import { GeneratedSubtask, ProjectPlanResponse } from '../../../core/models/project-plan.model';
import { STORY_POINTS } from '../../../core/models/subtask.model';
import { renameStory, storyKey, withRecomputedTotals } from '../plan-validation';
import { UiAvatar } from '../../../shared/ui/avatar/avatar';
import { UiPriorityBadge } from '../../../shared/ui/badge/badge';
import { UiButton } from '../../../shared/ui/button/button';
import { UiIcon } from '../../../shared/ui/icon/icon';
import { SelectOption, UiSelect } from '../../../shared/ui/select/select';
import { UiTooltip } from '../../../shared/ui/tooltip/tooltip';

/**
 * Édition du plan Scrum proposé par l'IA avant confirmation : epics et user stories
 * (« en tant que / je veux / afin de », critères, points, priorité, dépendances, compétences),
 * affectation des quatre rôles et suppression d'epics / de stories.
 */
@Component({
  selector: 'app-plan-editor',
  standalone: true,
  imports: [FormsModule, UiAvatar, UiButton, UiIcon, UiPriorityBadge, UiSelect, UiTooltip],
  templateUrl: './plan-editor.html',
  styleUrl: './plan-editor.css'
})
export class PlanEditorComponent {
  /** Plan édité (liaison bidirectionnelle : les suppressions remplacent le plan). */
  readonly plan = model.required<ProjectPlanResponse>();

  readonly employees = input<Employee[]>([]);
  readonly disabled = input(false);
  readonly loadingEmployees = input(false);
  readonly employeeError = input('');

  readonly storyPoints = STORY_POINTS;

  readonly priorities = [
    { value: 'LOW', label: 'Basse' },
    { value: 'NORMAL', label: 'Normale' },
    { value: 'HIGH', label: 'Haute' },
    { value: 'URGENT', label: 'Urgente' }
  ];

  /** Les quatre rôles d'affectation d'une story (propriété du plan correspondante). */
  readonly roles = [
    { key: 'developerId', label: 'Développeur' },
    { key: 'testerId', label: 'Testeur' },
    { key: 'projectManagerId', label: 'Chef de projet' },
    { key: 'integratorId', label: 'Intégrateur' }
  ] as const;

  /** Employés proposés dans les listes d'affectation (avatar + nom + poste). */
  readonly employeeOptions = computed<SelectOption<number>[]>(() => this.employees().map(employee => ({
    value: employee.id,
    label: `${employee.firstName} ${employee.lastName}`,
    description: employee.position || employee.department || employee.email,
    avatar: `${employee.firstName} ${employee.lastName}`
  })));

  private readonly employeeNames = computed(() =>
    new Map(this.employees().map(employee => [employee.id, `${employee.firstName} ${employee.lastName}`])));

  /** Stories dépliées (clé « epic.story »). */
  readonly expanded = signal<ReadonlySet<string>>(new Set());

  isExpanded(taskIndex: number, subtaskIndex: number): boolean {
    return this.expanded().has(`${taskIndex}.${subtaskIndex}`);
  }

  toggleStory(taskIndex: number, subtaskIndex: number): void {
    const key = `${taskIndex}.${subtaskIndex}`;
    this.expanded.update(current => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key); else next.add(key);
      return next;
    });
  }

  expandAll(open: boolean): void {
    this.expanded.set(open
      ? new Set(this.plan().tasks.flatMap((task, i) => task.subtasks.map((_, j) => `${i}.${j}`)))
      : new Set());
  }

  /** Noms des personnes déjà affectées à une story (aperçu replié). */
  assignedNames(subtask: GeneratedSubtask): string[] {
    const names = this.employeeNames();
    return this.roles
      .map(role => subtask[role.key])
      .filter((id): id is number => id != null)
      .map(id => names.get(id) ?? '?');
  }

  epicPoints(subtasks: GeneratedSubtask[]): number {
    return subtasks.reduce((sum, story) => sum + (story.storyPoints ?? 0), 0);
  }

  /** Renomme une story en conservant les dépendances qui la citent. */
  renameSubtask(subtask: GeneratedSubtask, title: string): void {
    renameStory(this.plan(), subtask.title, title);
    subtask.title = title;
  }

  /** Stories du plan qui peuvent devenir une dépendance (ni elle-même, ni déjà choisies). */
  dependencyCandidates(subtask: GeneratedSubtask): string[] {
    const chosen = new Set((subtask.dependencies ?? []).map(storyKey));
    return this.plan().tasks
      .flatMap(task => task.subtasks.map(story => story.title))
      .filter(title => title?.trim() && storyKey(title) !== storyKey(subtask.title) && !chosen.has(storyKey(title)));
  }

  addDependency(subtask: GeneratedSubtask, title: string): void {
    if (title) {
      subtask.dependencies = [...(subtask.dependencies ?? []), title];
    }
  }

  removeDependency(subtask: GeneratedSubtask, title: string): void {
    subtask.dependencies = (subtask.dependencies ?? []).filter(current => current !== title);
  }

  linesOf(values: string[] | null | undefined): string {
    return (values ?? []).join('\n');
  }

  splitLines(text: string): string[] {
    return text.split('\n').map(line => line.trim()).filter(line => line.length > 0);
  }

  splitSkills(text: string): string[] {
    return text.split(/[,;]/).map(skill => skill.trim()).filter(skill => skill.length > 0);
  }

  removeTask(taskIndex: number): void {
    const plan = this.plan();

    if (this.disabled() || taskIndex < 0 || taskIndex >= plan.tasks.length) {
      return;
    }

    this.plan.set(withRecomputedTotals({
      ...plan,
      tasks: plan.tasks.filter((_, index) => index !== taskIndex)
    }));
  }

  removeSubtask(taskIndex: number, subtaskIndex: number): void {
    const plan = this.plan();
    const task = plan.tasks[taskIndex];

    if (this.disabled() || !task || subtaskIndex < 0 || subtaskIndex >= task.subtasks.length) {
      return;
    }

    this.plan.set(withRecomputedTotals({
      ...plan,
      tasks: plan.tasks.map((current, index) => index !== taskIndex
        ? current
        : { ...current, subtasks: current.subtasks.filter((_, subIndex) => subIndex !== subtaskIndex) })
    }));
  }

  employeeLabel(employee: Employee): string {
    return `${employee.firstName} ${employee.lastName} — ${employee.position || employee.department || employee.email}`;
  }
}

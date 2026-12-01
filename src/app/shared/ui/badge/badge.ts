import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input } from '@angular/core';

import { BADGE_MAPS, BadgeKind, BadgeTone, PRIORITY_BADGES } from './badge-tones';
import { UiIcon, icon } from '../icon/icon';

/** Pastille générique : `<ui-badge tone="success" dot>Actif</ui-badge>`. */
@Component({
  selector: 'ui-badge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ng-content />`,
  host: { '[class]': 'classes()' }
})
export class UiBadge {
  readonly tone = input<BadgeTone>('neutral');
  readonly dot = input(false, { transform: booleanAttribute });
  readonly count = input(false, { transform: booleanAttribute });

  protected readonly classes = computed(() =>
    ['badge', `badge-${this.tone()}`, this.dot() ? 'badge-dot' : '', this.count() ? 'badge-count' : ''].filter(Boolean).join(' '));
}

/**
 * Badge d'une valeur métier (statut, étape, rôle…) avec couleur et libellé centralisés :
 * `<ui-status-badge kind="sprint" [value]="sprint.status" />`.
 */
@Component({
  selector: 'ui-status-badge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiBadge],
  template: `<ui-badge [tone]="entry().tone" [dot]="dot()">{{ label() ?? entry().label }}</ui-badge>`,
  host: { style: 'display: contents' }
})
export class UiStatusBadge {
  readonly kind = input.required<BadgeKind>();
  readonly value = input<string | null | undefined>();
  /** Libellé personnalisé (sinon celui de la table de correspondance). */
  readonly label = input<string | undefined>();
  readonly dot = input(true, { transform: booleanAttribute });

  protected readonly entry = computed(() => {
    const value = this.value() ?? '';
    return BADGE_MAPS[this.kind()][value] ?? { tone: 'neutral' as BadgeTone, label: value || '—' };
  });
}

/** Priorité : LOW gris · NORMAL bleu · HIGH orange · URGENT rouge, avec icône (jamais la couleur seule). */
@Component({
  selector: 'ui-priority-badge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiBadge, UiIcon],
  template: `
    <ui-badge [tone]="entry().tone" [attr.title]="'Priorité ' + entry().label.toLowerCase()">
      <svg [uiIcon]="icon()" aria-hidden="true"></svg>
      @if (!compact()) { {{ entry().label }} } @else { <span class="sr-only">{{ entry().label }}</span> }
    </ui-badge>
  `,
  host: { style: 'display: contents' }
})
export class UiPriorityBadge {
  readonly priority = input<string | null | undefined>();
  readonly compact = input(false, { transform: booleanAttribute });

  protected readonly entry = computed(() =>
    PRIORITY_BADGES[this.priority() ?? ''] ?? { tone: 'neutral' as BadgeTone, label: this.priority() || 'Aucune' });

  protected readonly icon = computed(() => {
    switch (this.priority()) {
      case 'LOW': return icon('arrow-down');
      case 'HIGH': return icon('arrow-up');
      case 'URGENT':
      case 'CRITICAL': return icon('chevrons-up');
      default: return icon('equal');
    }
  });
}

/** Signature des fonctionnalités IA : `<ui-ai-badge />` → « ✦ IA ». */
@Component({
  selector: 'ui-ai-badge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiIcon],
  template: `<span class="badge badge-ai"><svg uiIcon="sparkles" aria-hidden="true"></svg>{{ label() }}</span>`,
  host: { style: 'display: inline-flex' }
})
export class UiAiBadge {
  readonly label = input('IA');
}

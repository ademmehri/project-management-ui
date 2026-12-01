import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input } from '@angular/core';

/** Paires fond / texte (contraste ≥ 4.5:1) ; la couleur est dérivée du nom, donc stable. */
const AVATAR_PALETTE: ReadonlyArray<readonly [string, string]> = [
  ['#E0E0FA', '#3B3BA8'],
  ['#EDE4FE', '#5B2FC0'],
  ['#DDF3E6', '#166534'],
  ['#FDEBD3', '#9A3412'],
  ['#DBEEFE', '#1E40AF'],
  ['#FCE1E8', '#9F1239'],
  ['#D9F3F6', '#155E75'],
  ['#F3E8D6', '#78450F']
];

/** Initiales d'un nom complet : « Ada Lovelace » → « AL », « admin » → « AD ». */
export function initialsOf(name: string | null | undefined): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function avatarColors(name: string | null | undefined): readonly [string, string] {
  // FNV-1a : répartition homogène même modulo une petite palette.
  let hash = 2166136261;
  for (const char of name ?? '') hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return AVATAR_PALETTE[(hash >>> 0) % AVATAR_PALETTE.length];
}

const SIZES = { xs: 20, sm: 24, md: 32, lg: 40, xl: 56 } as const;

/** Avatar à initiales colorées : `<ui-avatar name="Ada Lovelace" size="sm" />`. */
@Component({
  selector: 'ui-avatar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `{{ initials() }}`,
  host: {
    role: 'img',
    '[attr.aria-label]': 'name()',
    '[attr.title]': 'showTitle() ? name() : null',
    '[style.width.px]': 'px()',
    '[style.height.px]': 'px()',
    '[style.font-size.px]': 'fontSize()',
    '[style.background]': 'colors()[0]',
    '[style.color]': 'colors()[1]'
  },
  styles: [`
    :host {
      display: inline-grid; place-items: center; flex-shrink: 0;
      border-radius: 50%; font-weight: 600; line-height: 1; letter-spacing: 0.02em;
      user-select: none; box-shadow: 0 0 0 2px var(--avatar-ring, transparent);
    }
  `]
})
export class UiAvatar {
  readonly name = input<string | null | undefined>('');
  readonly size = input<keyof typeof SIZES>('md');
  readonly showTitle = input(false, { transform: booleanAttribute });

  protected readonly initials = computed(() => initialsOf(this.name()));
  protected readonly colors = computed(() => avatarColors(this.name()));
  protected readonly px = computed(() => SIZES[this.size()]);
  protected readonly fontSize = computed(() => Math.max(9, Math.round(this.px() * 0.38)));
}

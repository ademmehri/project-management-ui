import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input, numberAttribute } from '@angular/core';

export type ProgressTone = 'primary' | 'success' | 'warning' | 'danger' | 'ai' | 'auto';

/**
 * Barre de progression accessible.
 * `tone="auto"` : rouge < 40 %, ambre < 70 %, vert au-delà (utile pour les scores).
 */
@Component({
  selector: 'ui-progress-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (label() || showValue()) {
      <div class="meta">
        <span class="label">{{ label() }}</span>
        @if (showValue()) { <span class="value">{{ valueText() ?? (percent() + ' %') }}</span> }
      </div>
    }
    <div class="track" [style.height.px]="height()" role="progressbar"
         [attr.aria-valuenow]="value()" aria-valuemin="0" [attr.aria-valuemax]="max()"
         [attr.aria-label]="label() || 'Progression'">
      <div class="fill" [attr.data-tone]="resolvedTone()" [style.width.%]="percent()"></div>
    </div>
  `,
  styles: [`
    :host { display: block; min-width: 0; }
    .meta { display: flex; justify-content: space-between; gap: 8px; margin-bottom: 6px; font-size: var(--fs-xs); }
    .label { color: var(--text-3); }
    .value { color: var(--text); font-weight: 600; font-variant-numeric: tabular-nums; }
    .track { width: 100%; background: var(--surface-3); border-radius: var(--radius-full); overflow: hidden; }
    .fill { height: 100%; border-radius: inherit; transition: width var(--dur-slow) var(--ease); background: var(--primary); }
    .fill[data-tone='success'] { background: var(--success); }
    .fill[data-tone='warning'] { background: var(--warning); }
    .fill[data-tone='danger'] { background: var(--danger); }
    .fill[data-tone='ai'] { background: var(--ai-gradient); }
  `]
})
export class UiProgressBar {
  readonly value = input(0, { transform: numberAttribute });
  readonly max = input(100, { transform: numberAttribute });
  readonly tone = input<ProgressTone>('primary');
  readonly label = input<string>();
  readonly valueText = input<string>();
  readonly showValue = input(false, { transform: booleanAttribute });
  readonly height = input(6, { transform: numberAttribute });

  protected readonly percent = computed(() => {
    const max = this.max() || 1;
    return Math.round(Math.min(100, Math.max(0, (this.value() / max) * 100)));
  });

  protected readonly resolvedTone = computed(() => {
    if (this.tone() !== 'auto') return this.tone();
    const p = this.percent();
    return p < 40 ? 'danger' : p < 70 ? 'warning' : 'success';
  });
}

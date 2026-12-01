import { ChangeDetectionStrategy, Component, computed, input, numberAttribute } from '@angular/core';

/**
 * Squelette de chargement.
 *  - `<ui-skeleton width="60%" height="14px" />` : une barre
 *  - `<ui-skeleton variant="circle" width="32px" />`
 *  - `<ui-skeleton variant="text" [lines]="3" />` : paragraphe (dernière ligne plus courte)
 */
@Component({
  selector: 'ui-skeleton',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (variant() === 'text') {
      @for (line of lineList(); track $index) {
        <span class="skeleton" [style.width]="$last && lines() > 1 ? '60%' : '100%'" [style.height]="height() ?? '12px'"></span>
      }
    } @else {
      <span class="skeleton" [style.width]="width()" [style.height]="variant() === 'circle' ? width() : (height() ?? '16px')"
            [style.border-radius]="variant() === 'circle' ? '50%' : radius()"></span>
    }
  `,
  host: { 'aria-hidden': 'true' },
  styles: [`
    :host { display: flex; flex-direction: column; gap: 8px; }
    :host([variant='circle']), :host([inline]) { display: inline-flex; }
  `]
})
export class UiSkeleton {
  readonly variant = input<'rect' | 'circle' | 'text'>('rect');
  readonly width = input('100%');
  readonly height = input<string>();
  readonly radius = input('var(--radius-sm)');
  readonly lines = input(3, { transform: numberAttribute });

  protected readonly lineList = computed(() => Array.from({ length: this.lines() }));
}

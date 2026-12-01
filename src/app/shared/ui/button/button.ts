import { ChangeDetectionStrategy, Component, ElementRef, booleanAttribute, computed, inject, input } from '@angular/core';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'danger-soft' | 'success-soft' | 'ai';
export type ButtonSize = 'sm' | 'md';

/**
 * Bouton du design system : `<button uiButton variant="primary">` ou `<a uiButton>`.
 * `loading` affiche un indicateur et bloque le clic sans changer la largeur du bouton.
 */
@Component({
  selector: 'button[uiButton], a[uiButton]',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (loading()) { <span class="btn-spinner" aria-hidden="true"></span> }
    <span class="btn-content"><ng-content /></span>
  `,
  host: {
    '[class]': 'classes()',
    '[attr.disabled]': 'isNativeButton && (disabled() || loading()) ? "" : null',
    '[attr.aria-disabled]': '!isNativeButton && (disabled() || loading()) ? "true" : null',
    '[attr.aria-busy]': 'loading() ? "true" : null',
    '[attr.type]': 'isNativeButton ? (type() ?? "button") : null'
  },
  styles: [`.btn-content { display: inline-flex; align-items: center; justify-content: center; gap: inherit; min-width: 0; }`]
})
export class UiButton {
  readonly variant = input<ButtonVariant>('secondary');
  readonly size = input<ButtonSize>('md');
  readonly loading = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Bouton carré contenant seulement une icône (penser à `aria-label`). */
  readonly iconOnly = input(false, { transform: booleanAttribute });
  readonly block = input(false, { transform: booleanAttribute });
  readonly type = input<'button' | 'submit' | 'reset' | undefined>(undefined);

  protected readonly isNativeButton = inject(ElementRef<HTMLElement>).nativeElement.tagName === 'BUTTON';

  protected readonly classes = computed(() => [
    'btn',
    `btn-${this.variant()}`,
    this.size() === 'sm' ? 'btn-sm' : '',
    this.iconOnly() ? 'btn-icon' : '',
    this.block() ? 'btn-block' : '',
    this.loading() ? 'is-loading' : ''
  ].filter(Boolean).join(' '));
}

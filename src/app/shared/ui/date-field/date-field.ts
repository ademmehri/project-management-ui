import {
  ChangeDetectionStrategy, Component, ElementRef, booleanAttribute, forwardRef, input, signal, viewChild
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { UiIcon } from '../icon/icon';

/**
 * Sélecteur de date (valeur « AAAA-MM-JJ », chaîne vide si aucune date — comme un input natif).
 * Champ natif (saisie clavier + calendrier du navigateur) avec le style des inputs,
 * bouton calendrier et bouton d'effacement.
 */
@Component({
  selector: 'ui-date-field',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiIcon],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => UiDateField), multi: true }],
  template: `
    <div class="date-control control" [class.is-disabled]="isDisabled()" [class.is-empty]="!value()">
      <input #input type="date" [id]="inputId() || null" [value]="value()" [min]="min() ?? ''" [max]="max() ?? ''"
             [disabled]="isDisabled()" [attr.aria-label]="ariaLabel() || null"
             (input)="onInput($event)" (blur)="onTouched()" />
      @if (value() && clearable() && !isDisabled()) {
        <button type="button" class="icon-btn" aria-label="Effacer la date" (click)="clear()">
          <svg uiIcon="x" [size]="14"></svg>
        </button>
      }
      <button type="button" class="icon-btn" aria-label="Ouvrir le calendrier" [disabled]="isDisabled()" (click)="openPicker()">
        <svg uiIcon="calendar" [size]="16"></svg>
      </button>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .date-control { display: flex; align-items: center; gap: 2px; padding: 0 4px 0 var(--sp-3); }
    input {
      flex: 1; min-width: 0; height: calc(var(--control-h) - 2px); min-height: 0;
      padding: 0; border: 0; background: none; box-shadow: none !important; outline: none;
      background-image: none !important;
    }
    input::-webkit-calendar-picker-indicator { display: none; }
    .is-empty input::-webkit-datetime-edit { color: var(--text-3); }
    .icon-btn {
      display: grid; place-items: center; width: 32px; height: 32px; border: 0; border-radius: 6px;
      background: none; color: var(--text-3); cursor: pointer; transition: background-color var(--dur-fast), color var(--dur-fast);
    }
    .icon-btn:hover:not(:disabled) { background: var(--surface-2); color: var(--text); }
    .icon-btn:focus-visible { outline: none; box-shadow: var(--focus-ring); }
  `]
})
export class UiDateField implements ControlValueAccessor {
  readonly min = input<string | null>();
  readonly max = input<string | null>();
  readonly inputId = input<string>();
  readonly ariaLabel = input<string>();
  readonly clearable = input(true, { transform: booleanAttribute });

  protected readonly value = signal('');
  protected readonly isDisabled = signal(false);
  private readonly inputRef = viewChild.required<ElementRef<HTMLInputElement>>('input');

  private onChange: (value: string) => void = () => {};
  protected onTouched: () => void = () => {};

  writeValue(value: string | null): void {
    this.value.set(value ? String(value).slice(0, 10) : '');
  }
  registerOnChange(fn: (value: string) => void): void { this.onChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }
  setDisabledState(disabled: boolean): void { this.isDisabled.set(disabled); }

  onInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.value.set(value);
    this.onChange(value);
  }

  clear(): void {
    this.value.set('');
    this.onChange('');
    this.inputRef().nativeElement.focus();
  }

  openPicker(): void {
    const element = this.inputRef().nativeElement;
    element.focus();
    try {
      element.showPicker?.();
    } catch {
      /* showPicker indisponible (navigateur ancien) : le focus suffit */
    }
  }
}

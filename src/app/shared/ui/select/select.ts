import { CdkConnectedOverlay, CdkOverlayOrigin, ConnectedPosition } from '@angular/cdk/overlay';
import {
  ChangeDetectionStrategy, Component, ElementRef, booleanAttribute, computed, forwardRef, input, signal, viewChild
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { UiAvatar } from '../avatar/avatar';
import { UiIcon, IconName } from '../icon/icon';

export interface SelectOption<T = unknown> {
  value: T;
  label: string;
  /** Ligne secondaire (rôle, description…). */
  description?: string;
  /** Affiche un avatar à initiales calculé à partir de ce nom. */
  avatar?: string;
  icon?: IconName;
  disabled?: boolean;
}

let nextSelectId = 0;

const POSITIONS: ConnectedPosition[] = [
  { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 4 },
  { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -4 }
];

/**
 * Liste déroulante riche (avatar / icône + libellé + description), CDK Overlay.
 * Clavier : ↓ ↑ Entrée Échap Début Fin, recherche si `searchable`.
 * <ui-select [options]="people" [(ngModel)]="form.productOwnerId" placeholder="Choisir…" searchable nullLabel="Aucun" />
 */
@Component({
  selector: 'ui-select',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiIcon, CdkConnectedOverlay, CdkOverlayOrigin, UiAvatar],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => UiSelect), multi: true }],
  template: `
    <button #trigger type="button" class="trigger control" cdkOverlayOrigin #origin="cdkOverlayOrigin"
            [id]="inputId() || null"
            [class.is-open]="open()" [class.is-disabled]="isDisabled()" [disabled]="isDisabled()"
            role="combobox" aria-haspopup="listbox" [attr.aria-expanded]="open()" [attr.aria-controls]="listId"
            [attr.aria-label]="ariaLabel() || null"
            (click)="toggle()" (keydown)="onTriggerKeydown($event)" (blur)="onTouched()">
      @if (selected(); as option) {
        <span class="value">
          @if (option.avatar) { <ui-avatar [name]="option.avatar" size="sm" /> }
          @else if (option.icon) { <svg [uiIcon]="option.icon" class="opt-icon"></svg> }
          <span class="value-text">
            <span class="value-label">{{ option.label }}</span>
            @if (option.description && showDescriptionInTrigger()) { <span class="value-desc">{{ option.description }}</span> }
          </span>
        </span>
      } @else {
        <span class="placeholder">{{ placeholder() }}</span>
      }
      <svg uiIcon="chevron-down" class="chevron" aria-hidden="true"></svg>
    </button>

    <ng-template cdkConnectedOverlay
                 [cdkConnectedOverlayOrigin]="origin"
                 [cdkConnectedOverlayOpen]="open()"
                 [cdkConnectedOverlayPositions]="positions"
                 [cdkConnectedOverlayWidth]="overlayWidth()"
                 (overlayOutsideClick)="onOutsideClick($event)"
                 (detach)="close(false)"
                 (overlayKeydown)="onOverlayKeydown($event)">
      <div class="pf-dropdown">
        @if (searchable()) {
          <div class="pf-dropdown-search">
            <label class="input-icon">
              <svg uiIcon="search" aria-hidden="true"></svg>
              <input #search type="text" [value]="query()" placeholder="Rechercher…" aria-label="Rechercher"
                     (input)="onSearch($event)" (keydown)="onListKeydown($event)" autocomplete="off" />
            </label>
          </div>
        }
        <ul class="pf-dropdown-list" role="listbox" [id]="listId" tabindex="-1" #list (keydown)="onListKeydown($event)">
          @if (nullLabel() && !query()) {
            <li role="option" class="pf-option" [class.is-active]="activeIndex() === -1" [class.is-selected]="value() == null"
                [attr.aria-selected]="value() == null" (mouseenter)="activeIndex.set(-1)" (click)="choose(null)">
              <span class="null-icon"><svg uiIcon="x" [size]="14"></svg></span>
              <span class="pf-option-text"><span class="pf-option-label muted">{{ nullLabel() }}</span></span>
              @if (value() == null) { <svg uiIcon="check" class="pf-option-check"></svg> }
            </li>
          }
          @for (option of filtered(); track $index; let i = $index) {
            <li role="option" class="pf-option" [id]="listId + '-' + i"
                [class.is-active]="activeIndex() === i" [class.is-selected]="isSelected(option)"
                [class.is-disabled]="option.disabled"
                [attr.aria-selected]="isSelected(option)" [attr.aria-disabled]="option.disabled || null"
                (mouseenter)="activeIndex.set(i)" (click)="choose(option)">
              @if (option.avatar) { <ui-avatar [name]="option.avatar" size="md" /> }
              @else if (option.icon) { <svg [uiIcon]="option.icon" class="opt-icon"></svg> }
              <span class="pf-option-text">
                <span class="pf-option-label">{{ option.label }}</span>
                @if (option.description) { <span class="pf-option-desc">{{ option.description }}</span> }
              </span>
              @if (isSelected(option)) { <svg uiIcon="check" class="pf-option-check"></svg> }
            </li>
          } @empty {
            <li class="pf-dropdown-empty">{{ query() ? 'Aucun résultat pour « ' + query() + ' »' : emptyLabel() }}</li>
          }
        </ul>
      </div>
    </ng-template>
  `,
  styles: [`
    :host { display: block; min-width: 0; }
    .trigger {
      display: flex; align-items: center; gap: var(--sp-2); text-align: left; cursor: pointer;
      padding: 0 var(--sp-3) 0 var(--sp-3);
    }
    .trigger:disabled { cursor: not-allowed; }
    .trigger.is-open { border-color: var(--primary); box-shadow: var(--focus-ring); }
    .value { flex: 1; min-width: 0; display: flex; align-items: center; gap: var(--sp-2); }
    .value-text { min-width: 0; display: flex; align-items: baseline; gap: var(--sp-2); }
    .value-label { font-weight: 500; color: var(--text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .value-desc { color: var(--text-3); font-size: var(--fs-xs); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .placeholder { flex: 1; color: var(--text-3); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .chevron { width: 16px; height: 16px; color: var(--text-3); transition: transform var(--dur) var(--ease); }
    .is-open .chevron { transform: rotate(180deg); }
    .opt-icon { width: 16px; height: 16px; color: var(--text-2); }
    .null-icon { width: 32px; height: 32px; display: grid; place-items: center; border-radius: 50%; background: var(--surface-2); color: var(--text-3); }
    .muted { color: var(--text-3); }
    .pf-option.is-disabled { opacity: .5; cursor: not-allowed; }
  `]
})
export class UiSelect<T = unknown> implements ControlValueAccessor {
  readonly options = input<SelectOption<T>[]>([]);
  readonly placeholder = input('Sélectionner…');
  /** Libellé de l'option « vide » (valeur null) ; masquée si non renseigné. */
  readonly nullLabel = input<string>();
  readonly emptyLabel = input('Aucune option');
  readonly searchable = input(false, { transform: booleanAttribute });
  readonly showDescriptionInTrigger = input(false, { transform: booleanAttribute });
  readonly inputId = input<string>();
  readonly ariaLabel = input<string>();
  /** Comparateur de valeurs (par défaut ===). */
  readonly compareWith = input<(a: T | null, b: T | null) => boolean>((a, b) => a === b);

  protected readonly listId = `pf-select-${nextSelectId++}`;
  protected readonly positions = POSITIONS;
  protected readonly open = signal(false);
  protected readonly value = signal<T | null>(null);
  protected readonly query = signal('');
  protected readonly activeIndex = signal(0);
  protected readonly isDisabled = signal(false);
  protected readonly overlayWidth = signal<number | string>('');

  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('search');
  private readonly list = viewChild<ElementRef<HTMLElement>>('list');

  protected readonly selected = computed(() => {
    const value = this.value();
    return value == null ? null : this.options().find(option => this.compareWith()(option.value, value)) ?? null;
  });

  protected readonly filtered = computed(() => {
    const query = normalize(this.query());
    if (!query) return this.options();
    return this.options().filter(option =>
      normalize(option.label).includes(query) || normalize(option.description ?? '').includes(query));
  });

  private onChange: (value: T | null) => void = () => {};
  protected onTouched: () => void = () => {};

  writeValue(value: T | null): void { this.value.set(value ?? null); }
  registerOnChange(fn: (value: T | null) => void): void { this.onChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }
  setDisabledState(disabled: boolean): void { this.isDisabled.set(disabled); }

  protected isSelected(option: SelectOption<T>): boolean {
    const value = this.value();
    return value != null && this.compareWith()(option.value, value);
  }

  toggle(): void {
    this.open() ? this.close() : this.openPanel();
  }

  openPanel(): void {
    if (this.isDisabled()) return;
    this.overlayWidth.set(Math.max(this.trigger().nativeElement.offsetWidth, 240));
    this.query.set('');
    const index = this.options().findIndex(option => this.isSelected(option));
    this.activeIndex.set(index >= 0 ? index : (this.nullLabel() && this.value() == null ? -1 : 0));
    this.open.set(true);
    setTimeout(() => {
      (this.searchInput()?.nativeElement ?? this.list()?.nativeElement)?.focus();
      this.scrollActiveIntoView();
    });
  }

  close(restoreFocus = true): void {
    if (!this.open()) return;
    this.open.set(false);
    if (restoreFocus) this.trigger().nativeElement.focus();
  }

  choose(option: SelectOption<T> | null): void {
    if (option?.disabled) return;
    const value = option ? option.value : null;
    this.value.set(value);
    this.onChange(value);
    this.close();
  }

  onSearch(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
    this.activeIndex.set(0);
  }

  onOutsideClick(event: MouseEvent): void {
    if (!this.trigger().nativeElement.contains(event.target as Node)) this.close(false);
  }

  onTriggerKeydown(event: KeyboardEvent): void {
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
      event.preventDefault();
      this.openPanel();
    }
  }

  onOverlayKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.close();
    } else if (event.key === 'Tab') {
      this.close();
    }
  }

  onListKeydown(event: KeyboardEvent): void {
    const options = this.filtered();
    const min = this.nullLabel() && !this.query() ? -1 : 0;
    const max = options.length - 1;
    const current = this.activeIndex();
    switch (event.key) {
      case 'ArrowDown': event.preventDefault(); this.activeIndex.set(Math.min(max, current + 1)); break;
      case 'ArrowUp': event.preventDefault(); this.activeIndex.set(Math.max(min, current - 1)); break;
      case 'Home': event.preventDefault(); this.activeIndex.set(min); break;
      case 'End': event.preventDefault(); this.activeIndex.set(max); break;
      case 'Enter':
        event.preventDefault();
        if (current === -1) this.choose(null);
        else if (options[current]) this.choose(options[current]);
        return;
      default: return;
    }
    this.scrollActiveIntoView();
  }

  private scrollActiveIntoView(): void {
    const element = document.getElementById(`${this.listId}-${this.activeIndex()}`);
    element?.scrollIntoView({ block: 'nearest' });
  }
}

function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

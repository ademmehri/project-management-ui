import { ChangeDetectionStrategy, Component, computed, forwardRef, input, numberAttribute, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { UiAvatar } from '../avatar/avatar';
import { UiIcon } from '../icon/icon';

export interface PickerMember {
  id: number;
  name: string;
  /** Rôle / poste affiché sous le nom (12px, gris). */
  role?: string | null;
}

/**
 * Sélection multiple de membres (valeur : tableau d'identifiants).
 * Puces retirables des membres choisis, recherche, puis lignes compactes
 * [avatar | nom 14px semi-bold + rôle 12px | case à cocher à droite].
 *
 * <ui-member-picker [members]="people" [(ngModel)]="form.memberIds" />
 */
@Component({
  selector: 'ui-member-picker',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiIcon, UiAvatar],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => UiMemberPicker), multi: true }],
  template: `
    <div class="picker" [class.is-disabled]="isDisabled()">
      @if (selectedMembers().length) {
        <div class="chips" aria-label="Membres sélectionnés">
          @for (member of selectedMembers(); track member.id) {
            <span class="chip">
              <ui-avatar [name]="member.name" size="xs" />
              <span class="chip-name">{{ member.name }}</span>
              <button type="button" class="chip-remove" [disabled]="isDisabled()"
                      [attr.aria-label]="'Retirer ' + member.name" (click)="toggle(member.id)">
                <svg uiIcon="x" [size]="12"></svg>
              </button>
            </span>
          }
        </div>
      }

      <div class="search">
        <svg uiIcon="search" [size]="16" aria-hidden="true"></svg>
        <input type="text" [value]="query()" (input)="query.set($any($event.target).value)"
               [placeholder]="searchPlaceholder()" aria-label="Rechercher un membre" [disabled]="isDisabled()" autocomplete="off" />
        @if (query()) {
          <button type="button" class="clear" aria-label="Effacer la recherche" (click)="query.set('')"><svg uiIcon="x" [size]="14"></svg></button>
        }
      </div>

      <div class="list" role="group" [attr.aria-label]="ariaLabel()" [style.max-height.px]="maxHeight()">
        @for (member of filtered(); track member.id) {
          <label class="row" [class.is-checked]="isSelected(member.id)">
            <ui-avatar [name]="member.name" size="md" />
            <span class="text">
              <span class="name">{{ member.name }}</span>
              <span class="role">{{ member.role || 'Rôle non renseigné' }}</span>
            </span>
            <input type="checkbox" [checked]="isSelected(member.id)" [disabled]="isDisabled()"
                   (change)="toggle(member.id)" (blur)="onTouched()" />
          </label>
        } @empty {
          <div class="empty">
            <svg uiIcon="users" [size]="20" aria-hidden="true"></svg>
            {{ query() ? 'Aucun membre ne correspond à « ' + query() + ' »' : emptyLabel() }}
          </div>
        }
      </div>

      <div class="footer">
        <span>{{ value().length }} sélectionné{{ value().length > 1 ? 's' : '' }} sur {{ members().length }}</span>
        @if (value().length && !isDisabled()) {
          <button type="button" class="link-btn" (click)="clearAll()">Tout désélectionner</button>
        }
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .picker { border: 1px solid var(--border-strong); border-radius: var(--radius-md); background: var(--surface); overflow: hidden;
              transition: border-color var(--dur-fast), box-shadow var(--dur-fast); }
    .picker:focus-within { border-color: var(--primary); box-shadow: var(--focus-ring); }
    .picker.is-disabled { background: var(--surface-2); }

    .chips { display: flex; flex-wrap: wrap; gap: 6px; padding: var(--sp-3) var(--sp-3) 0; }
    .chip { display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 4px 0 4px; border-radius: var(--radius-full);
            background: var(--primary-soft); color: var(--primary-text); font-size: var(--fs-xs); font-weight: 500;
            animation: pf-pop-in var(--dur) var(--ease); }
    .chip-name { max-width: 160px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .chip-remove { display: grid; place-items: center; width: 20px; height: 20px; border: 0; border-radius: 50%; background: none;
                   color: var(--primary-text); cursor: pointer; transition: background-color var(--dur-fast); }
    .chip-remove:hover { background: var(--primary-soft-2); }
    .chip-remove:focus-visible { outline: none; box-shadow: var(--focus-ring); }

    .search { display: flex; align-items: center; gap: var(--sp-2); margin: var(--sp-3) var(--sp-3) var(--sp-2); padding: 0 var(--sp-3);
              height: 36px; border-radius: var(--radius-sm); background: var(--surface-2); color: var(--text-3); }
    .search input { flex: 1; min-width: 0; min-height: 0; height: 100%; padding: 0; border: 0; background: none; box-shadow: none !important; }
    .clear { display: grid; place-items: center; width: 24px; height: 24px; border: 0; border-radius: 6px; background: none; color: var(--text-3); cursor: pointer; }
    .clear:hover { background: var(--surface-3); color: var(--text); }

    .list { overflow-y: auto; padding: 0 var(--sp-2) var(--sp-2); }
    .row { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: var(--sp-3);
           min-height: 48px; padding: 6px var(--sp-2); border-radius: var(--radius-sm); cursor: pointer;
           transition: background-color var(--dur-fast) var(--ease); }
    .row:hover { background: var(--surface-2); }
    .row.is-checked { background: var(--primary-soft); }
    .row:has(input:focus-visible) { box-shadow: inset 0 0 0 2px var(--primary); }
    .text { display: flex; flex-direction: column; min-width: 0; line-height: 1.3; }
    .name { font-size: var(--fs-sm); font-weight: 600; color: var(--text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .role { font-size: var(--fs-xs); color: var(--text-3); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .row input { width: 18px; height: 18px; }
    .row input:focus-visible { outline: none; }

    .empty { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: var(--sp-5); color: var(--text-3); font-size: var(--fs-sm); text-align: center; }
    .footer { display: flex; justify-content: space-between; align-items: center; gap: var(--sp-2); padding: var(--sp-2) var(--sp-3);
              border-top: 1px solid var(--border); background: var(--surface-2); color: var(--text-3); font-size: var(--fs-xs); }
    .link-btn { border: 0; background: none; padding: 0; color: var(--primary-text); font-size: var(--fs-xs); font-weight: 500; cursor: pointer; }
    .link-btn:hover { text-decoration: underline; }
  `]
})
export class UiMemberPicker implements ControlValueAccessor {
  readonly members = input<PickerMember[]>([]);
  readonly searchPlaceholder = input('Rechercher par nom ou rôle…');
  readonly emptyLabel = input('Aucun membre disponible.');
  readonly ariaLabel = input('Membres');
  readonly maxHeight = input(264, { transform: numberAttribute });

  protected readonly value = signal<number[]>([]);
  protected readonly query = signal('');
  protected readonly isDisabled = signal(false);

  protected readonly selectedMembers = computed(() => {
    const byId = new Map(this.members().map(member => [member.id, member]));
    return this.value().map(id => byId.get(id)).filter((member): member is PickerMember => !!member);
  });

  protected readonly filtered = computed(() => {
    const query = normalize(this.query());
    if (!query) return this.members();
    return this.members().filter(member => normalize(`${member.name} ${member.role ?? ''}`).includes(query));
  });

  private onChange: (value: number[]) => void = () => {};
  protected onTouched: () => void = () => {};

  writeValue(value: number[] | null): void { this.value.set(Array.isArray(value) ? [...value] : []); }
  registerOnChange(fn: (value: number[]) => void): void { this.onChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }
  setDisabledState(disabled: boolean): void { this.isDisabled.set(disabled); }

  protected isSelected(id: number): boolean {
    return this.value().includes(id);
  }

  toggle(id: number): void {
    const next = this.isSelected(id) ? this.value().filter(current => current !== id) : [...this.value(), id];
    this.value.set(next);
    this.onChange(next);
  }

  clearAll(): void {
    this.value.set([]);
    this.onChange([]);
  }
}

function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

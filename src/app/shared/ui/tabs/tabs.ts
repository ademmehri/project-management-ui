import { ChangeDetectionStrategy, Component, ElementRef, input, model, viewChildren } from '@angular/core';
import { UiIcon, IconName } from '../icon/icon';

export interface UiTab {
  id: string;
  label: string;
  icon?: IconName;
  count?: number | null;
  disabled?: boolean;
}

/**
 * Onglets (rôle ARIA tablist, navigation au clavier ← → Début Fin).
 * <ui-tabs [tabs]="tabs" [(active)]="activeTab" />
 * Le contenu est affiché par la page selon `activeTab()`.
 */
@Component({
  selector: 'ui-tabs',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiIcon],
  template: `
    <div class="tablist" role="tablist" [attr.aria-label]="ariaLabel()" (keydown)="onKeydown($event)">
      @for (tab of tabs(); track tab.id) {
        <button #tabButton type="button" role="tab" class="tab"
                [class.is-active]="tab.id === active()"
                [attr.aria-selected]="tab.id === active()"
                [attr.tabindex]="tab.id === active() ? 0 : -1"
                [disabled]="tab.disabled"
                (click)="select(tab)">
          @if (tab.icon) { <svg [uiIcon]="tab.icon" aria-hidden="true"></svg> }
          <span>{{ tab.label }}</span>
          @if (tab.count != null) { <span class="count">{{ tab.count }}</span> }
        </button>
      }
    </div>
  `,
  styles: [`
    :host { display: block; }
    .tablist { display: flex; gap: var(--sp-1); border-bottom: 1px solid var(--border); overflow-x: auto; scrollbar-width: none; }
    .tab {
      position: relative; display: inline-flex; align-items: center; gap: var(--sp-2);
      height: 40px; padding: 0 var(--sp-3); border: 0; background: none; cursor: pointer;
      color: var(--text-3); font-size: var(--fs-sm); font-weight: 500; white-space: nowrap;
      border-radius: var(--radius-sm) var(--radius-sm) 0 0;
      transition: color var(--dur-fast) var(--ease), background-color var(--dur-fast) var(--ease);
    }
    .tab:hover:not(:disabled) { color: var(--text); background: var(--surface-2); }
    .tab::after {
      content: ''; position: absolute; left: var(--sp-2); right: var(--sp-2); bottom: -1px; height: 2px;
      border-radius: 2px; background: var(--primary); transform: scaleX(0); transition: transform var(--dur) var(--ease);
    }
    .tab.is-active { color: var(--primary-text); }
    .tab.is-active::after { transform: scaleX(1); }
    .tab:focus-visible { outline: none; box-shadow: inset var(--focus-ring); }
    .tab:disabled { opacity: .5; cursor: not-allowed; }
    .tab svg { width: 16px; height: 16px; }
    .count { min-width: 20px; height: 20px; padding: 0 6px; display: inline-grid; place-items: center; border-radius: var(--radius-full); background: var(--surface-2); color: var(--text-2); font-size: var(--fs-xs); font-weight: 600; }
    .tab.is-active .count { background: var(--primary-soft); color: var(--primary-text); }
  `]
})
export class UiTabs {
  readonly tabs = input.required<UiTab[]>();
  readonly active = model<string>('');
  readonly ariaLabel = input<string>('Onglets');

  private readonly buttons = viewChildren<ElementRef<HTMLButtonElement>>('tabButton');

  select(tab: UiTab): void {
    if (!tab.disabled) this.active.set(tab.id);
  }

  onKeydown(event: KeyboardEvent): void {
    const enabled = this.tabs().map((tab, index) => ({ tab, index })).filter(entry => !entry.tab.disabled);
    const current = enabled.findIndex(entry => entry.tab.id === this.active());
    let next = -1;
    if (event.key === 'ArrowRight') next = (current + 1) % enabled.length;
    else if (event.key === 'ArrowLeft') next = (current - 1 + enabled.length) % enabled.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = enabled.length - 1;
    if (next < 0) return;
    event.preventDefault();
    const target = enabled[next];
    this.select(target.tab);
    this.buttons()[target.index]?.nativeElement.focus();
  }
}

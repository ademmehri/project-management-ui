import { ChangeDetectionStrategy, Component, booleanAttribute, input } from '@angular/core';
import { UiIcon, IconName, icon } from '../icon/icon';

/**
 * État vide illustré : icône dans un halo, titre, message et action projetée.
 * <ui-empty-state [icon]="'folder-kanban'" heading="Aucun projet" message="…">
 *   <button uiButton variant="primary">Créer un projet</button>
 * </ui-empty-state>
 */
@Component({
  selector: 'ui-empty-state',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiIcon],
  template: `
    <div class="illu" [class.ai]="ai()" aria-hidden="true">
      <span class="ring r1"></span><span class="ring r2"></span>
      <span class="icon"><svg [uiIcon]="icon()"></svg></span>
    </div>
    <h3>{{ heading() }}</h3>
    @if (message()) { <p>{{ message() }}</p> }
    <div class="actions"><ng-content /></div>
  `,
  host: { '[class.compact]': 'compact()' },
  styles: [`
    :host { display: flex; flex-direction: column; align-items: center; text-align: center; padding: var(--sp-10) var(--sp-6); gap: var(--sp-2); }
    :host(.compact) { padding: var(--sp-6) var(--sp-4); }
    .illu { position: relative; width: 88px; height: 88px; display: grid; place-items: center; margin-bottom: var(--sp-3); }
    :host(.compact) .illu { width: 64px; height: 64px; margin-bottom: var(--sp-1); }
    .ring { position: absolute; inset: 0; border-radius: 50%; background: var(--primary-soft); opacity: .5; }
    .ring.r2 { inset: 12px; opacity: .9; }
    :host(.compact) .ring.r2 { inset: 8px; }
    .icon { position: relative; width: 44px; height: 44px; display: grid; place-items: center; border-radius: var(--radius-md); background: var(--surface); color: var(--primary); box-shadow: var(--shadow-md); }
    :host(.compact) .icon { width: 36px; height: 36px; }
    .icon svg { width: 22px; height: 22px; }
    .illu.ai .ring { background: #EDE7FE; }
    .illu.ai .icon { background: var(--ai-gradient); color: #fff; }
    h3 { font-size: var(--fs-md); font-weight: 600; color: var(--text); }
    p { max-width: 420px; color: var(--text-3); font-size: var(--fs-sm); }
    .actions { display: flex; gap: var(--sp-2); flex-wrap: wrap; justify-content: center; margin-top: var(--sp-3); }
    .actions:empty { display: none; }
  `]
})
export class UiEmptyState {
  readonly icon = input<IconName>(icon('inbox'));
  readonly heading = input.required<string>();
  readonly message = input<string>();
  readonly compact = input(false, { transform: booleanAttribute });
  readonly ai = input(false, { transform: booleanAttribute });
}

import { ChangeDetectionStrategy, Component, booleanAttribute, input } from '@angular/core';
import { UiIcon } from '../icon/icon';

/**
 * Carte de contenu. En-tête optionnel (titre, sous-titre, actions via `[card-actions]`).
 * `ai` applique la signature visuelle IA (bordure dégradée + badge).
 *
 * <ui-card heading="Sprint actif" subtitle="Sprint 4">
 *   <button card-actions uiButton size="sm">Voir</button>
 *   …contenu…
 * </ui-card>
 */
@Component({
  selector: 'ui-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiIcon],
  template: `
    @if (heading() || subtitle()) {
      <header class="ui-card-header">
        <div class="ui-card-heading">
          <h2 class="section-title">
            @if (ai()) { <span class="ui-card-ai" aria-hidden="true"><svg uiIcon="sparkles"></svg></span> }
            {{ heading() }}
            @if (ai()) { <span class="badge badge-ai">IA</span> }
          </h2>
          @if (subtitle()) { <p class="section-subtitle">{{ subtitle() }}</p> }
        </div>
        <div class="ui-card-actions"><ng-content select="[card-actions]" /></div>
      </header>
    }
    <ng-content />
  `,
  host: {
    '[class.card]': '!ai()',
    '[class.ai-surface]': 'ai()',
    '[class.card-hover]': 'hover()',
    '[style.padding]': 'padded() ? "var(--sp-5)" : "0"'
  },
  styles: [`
    :host { display: block; min-width: 0; }
    :host(.ai-surface) { box-shadow: var(--shadow-sm); }
    .ui-card-header { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--sp-3); margin-bottom: var(--sp-4); }
    .ui-card-heading { min-width: 0; }
    .ui-card-heading h2 { display: flex; align-items: center; gap: var(--sp-2); }
    .ui-card-actions { display: flex; align-items: center; gap: var(--sp-2); flex-shrink: 0; }
    .ui-card-actions:empty { display: none; }
    .ui-card-ai { display: inline-grid; place-items: center; width: 26px; height: 26px; border-radius: var(--radius-sm); background: var(--ai-gradient); color: #fff; }
    .ui-card-ai svg { width: 14px; height: 14px; }
  `]
})
export class UiCard {
  readonly heading = input<string>();
  readonly subtitle = input<string>();
  readonly ai = input(false, { transform: booleanAttribute });
  readonly hover = input(false, { transform: booleanAttribute });
  readonly padded = input(true, { transform: booleanAttribute });
}

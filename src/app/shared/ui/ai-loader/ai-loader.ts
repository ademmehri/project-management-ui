import {
  ChangeDetectionStrategy, Component, DestroyRef, booleanAttribute, computed, inject, input, numberAttribute, output, signal
} from '@angular/core';

import { UiButton } from '../button/button';
import { UiIcon } from '../icon/icon';

export const PLAN_GENERATION_STEPS = [
  'Lecture du cahier des charges',
  'Extraction des exigences',
  'Génération des epics et user stories',
  'Estimation des story points'
];

/**
 * Écran d'attente des générations IA (Ollama : 30 s à 2 min).
 * Les étapes avancent au rythme estimé `stepSeconds` ; la dernière reste « en cours »
 * jusqu'à la réponse, donc l'écran n'est jamais figé ni mensonger. Chronomètre et bouton Annuler.
 * Le contenu projeté (ex. squelettes du plan à venir) s'affiche sous les étapes.
 *
 * <ui-ai-loader heading="Génération du plan" [steps]="steps" (cancel)="abort()">
 *   …squelettes…
 * </ui-ai-loader>
 */
@Component({
  selector: 'ui-ai-loader',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiIcon, UiButton],
  template: `
    <div class="head">
      <div class="orb" aria-hidden="true">
        <span class="halo"></span><span class="halo h2"></span>
        <span class="core"><svg uiIcon="sparkles"></svg></span>
      </div>
      <div class="head-text">
        <h3>{{ heading() }}</h3>
        <p>{{ hint() }}</p>
      </div>
      <span class="elapsed" aria-label="Temps écoulé">{{ elapsedLabel() }}</span>
    </div>

    <ol class="steps" aria-live="polite">
      @for (step of steps(); track $index; let i = $index) {
        <li [class.done]="i < current()" [class.active]="i === current()" [attr.aria-current]="i === current() ? 'step' : null">
          <span class="dot">
            @if (i < current()) { <svg uiIcon="check" [size]="12" [strokeWidth]="3"></svg> }
            @else if (i === current()) { <span class="spinner"></span> }
          </span>
          <span class="label">{{ step }}@if (i === current()) {<span class="ellipsis" aria-hidden="true"></span>}</span>
        </li>
      }
    </ol>

    <div class="progress" aria-hidden="true"><span [style.width.%]="progress()"></span></div>

    <div class="preview"><ng-content /></div>

    @if (cancellable()) {
      <div class="actions">
        <button uiButton variant="ghost" size="sm" (click)="cancel.emit()">
          <svg uiIcon="x"></svg> Annuler la génération
        </button>
      </div>
    }
  `,
  host: { role: 'status', '[attr.aria-busy]': '!done()' },
  styles: [`
    :host { display: block; padding: var(--sp-6); border-radius: var(--radius-lg); border: 1px solid transparent;
            background: var(--ai-soft) padding-box, var(--ai-gradient) border-box; }
    .head { display: flex; align-items: center; gap: var(--sp-4); }
    .head-text { flex: 1; min-width: 0; }
    h3 { font-size: var(--fs-md); font-weight: 600; }
    .head-text p { color: var(--text-2); font-size: var(--fs-xs); margin-top: 2px; }
    .elapsed { font-variant-numeric: tabular-nums; font-size: var(--fs-xs); font-weight: 600; color: var(--ai-text);
               background: var(--surface); border-radius: var(--radius-full); padding: 4px 10px; box-shadow: var(--shadow-xs); }

    .orb { position: relative; width: 52px; height: 52px; flex-shrink: 0; display: grid; place-items: center; }
    .halo { position: absolute; inset: 0; border-radius: 50%; background: var(--ai-gradient); opacity: .25; animation: pf-pulse 2s ease-in-out infinite; }
    .halo.h2 { animation-delay: 1s; }
    .core { position: relative; width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center;
            background: var(--ai-gradient); color: #fff; box-shadow: var(--shadow-ai); }
    .core svg { width: 20px; height: 20px; animation: pf-twinkle 2.4s ease-in-out infinite; }
    @keyframes pf-pulse { 0%, 100% { transform: scale(.85); opacity: .35; } 50% { transform: scale(1.25); opacity: 0; } }
    @keyframes pf-twinkle { 0%, 100% { transform: rotate(0) scale(1); } 50% { transform: rotate(12deg) scale(1.1); } }

    .steps { list-style: none; margin: var(--sp-5) 0 var(--sp-4); padding: 0; display: grid; gap: var(--sp-3); }
    .steps li { display: flex; align-items: center; gap: var(--sp-3); color: var(--text-3); font-size: var(--fs-sm);
                transition: color var(--dur) var(--ease); }
    .dot { width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; flex-shrink: 0;
           border: 2px solid var(--border-strong); background: var(--surface); transition: all var(--dur) var(--ease); }
    li.done { color: var(--text-2); }
    li.done .dot { border-color: transparent; background: var(--success); color: #fff; animation: pf-pop-in var(--dur) var(--ease); }
    li.active { color: var(--text); font-weight: 500; }
    li.active .dot { border-color: var(--ai-from); }
    .spinner { width: 10px; height: 10px; border-radius: 50%; background: var(--ai-gradient); animation: pf-pulse-dot 1s ease-in-out infinite; }
    @keyframes pf-pulse-dot { 0%, 100% { transform: scale(.7); } 50% { transform: scale(1.1); } }
    .ellipsis::after { content: '…'; display: inline-block; animation: pf-ellipsis 1.4s steps(4, end) infinite; overflow: hidden; vertical-align: bottom; width: 0; }
    @keyframes pf-ellipsis { to { width: 1.1em; } }

    .progress { height: 4px; border-radius: var(--radius-full); background: rgba(91, 91, 214, .15); overflow: hidden; }
    .progress span { display: block; height: 100%; border-radius: inherit; background: var(--ai-gradient);
                     transition: width 900ms var(--ease); position: relative; }
    .progress span::after { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, transparent, rgba(255,255,255,.6), transparent);
                            animation: pf-shimmer 1.6s linear infinite; background-size: 200% 100%; }

    .preview:not(:empty) { margin-top: var(--sp-5); }
    .actions { display: flex; justify-content: center; margin-top: var(--sp-4); }
  `]
})
export class UiAiLoader {
  readonly heading = input('Génération en cours');
  readonly hint = input('Le modèle local peut prendre de 30 secondes à 2 minutes. Vous pouvez annuler à tout moment.');
  readonly steps = input<string[]>(PLAN_GENERATION_STEPS);
  /** Durée estimée de chaque étape (secondes). */
  readonly stepSeconds = input(15, { transform: numberAttribute });
  readonly done = input(false, { transform: booleanAttribute });
  readonly cancellable = input(true, { transform: booleanAttribute });

  readonly cancel = output<void>();

  protected readonly elapsed = signal(0);

  protected readonly current = computed(() => {
    if (this.done()) return this.steps().length;
    return Math.min(this.steps().length - 1, Math.floor(this.elapsed() / Math.max(1, this.stepSeconds())));
  });

  /** Progression estimée : linéaire par étape, puis approche asymptotique de 95 % sur la dernière. */
  protected readonly progress = computed(() => {
    const total = this.steps().length;
    if (this.done()) return 100;
    const step = this.stepSeconds();
    const elapsed = this.elapsed();
    const linearEnd = (total - 1) * step;
    if (elapsed < linearEnd) return Math.round((elapsed / (total * step)) * 100);
    const base = ((total - 1) / total) * 100;
    const extra = (95 - base) * (1 - Math.exp(-(elapsed - linearEnd) / (step * 2)));
    return Math.round(base + extra);
  });

  protected readonly elapsedLabel = computed(() => {
    const seconds = this.elapsed();
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  });

  constructor() {
    const handle = setInterval(() => this.elapsed.update(value => value + 1), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(handle));
  }
}

import { A11yModule } from '@angular/cdk/a11y';
import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, booleanAttribute, inject, input, numberAttribute, output
} from '@angular/core';
import { UiIcon, IconName } from '../icon/icon';

let nextModalId = 0;

/**
 * Fenêtre modale déclarative, à afficher avec un simple `@if` :
 *
 * @if (showForm()) {
 *   <ui-modal heading="Nouveau projet" subtitle="…" (closed)="showForm.set(false)">
 *     …contenu…
 *     <ng-container modal-footer>
 *       <button uiButton (click)="…">Annuler</button>
 *     </ng-container>
 *   </ui-modal>
 * }
 *
 * Focus piégé dans la fenêtre puis restauré à la fermeture, Échap et clic sur le fond ferment
 * (sauf `disableClose`), défilement de la page bloqué, animation d'ouverture.
 *
 * L'élément est déplacé sous <body> : aucun ancêtre (contexte d'empilement créé par
 * view-transition-name, transform…) ne peut le placer sous la barre supérieure ou la sidebar.
 */
@Component({
  selector: 'ui-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiIcon, A11yModule],
  template: `
    <div class="pf-backdrop backdrop" (click)="onBackdrop()"></div>
    <section class="modal-panel" role="dialog" aria-modal="true" tabindex="-1" [attr.aria-labelledby]="titleId"
             [style.--modal-w]="width() + 'px'" cdkTrapFocus
             (keydown.escape)="onEscape($event)">
      <header class="modal-header">
        @if (icon()) {
          <span class="modal-icon" [class]="'tone-' + tone()"><svg [uiIcon]="icon()!"></svg></span>
        }
        <div class="modal-header-text">
          <h2 class="modal-title" [id]="titleId">{{ heading() }}</h2>
          @if (subtitle()) { <p class="modal-subtitle">{{ subtitle() }}</p> }
        </div>
        <ng-content select="[modal-header-extra]" />
        @if (!hideClose()) {
          <button type="button" class="btn btn-ghost btn-icon btn-sm close" aria-label="Fermer"
                  [disabled]="disableClose()" (click)="closed.emit()">
            <svg uiIcon="x"></svg>
          </button>
        }
      </header>
      <div class="modal-body"><ng-content /></div>
      <footer class="modal-footer"><ng-content select="[modal-footer]" /></footer>
    </section>
  `,
  host: { '[attr.data-modal-id]': 'titleId' },
  styles: [`
    :host { position: fixed; inset: 0; z-index: var(--z-overlay); display: grid; place-items: center; padding: var(--sp-4); }
    .backdrop { position: absolute; inset: 0; }
    .modal-panel { position: relative; }
    .modal-footer:not(:has(> *)) { display: none; }
    .close { margin: -4px -8px 0 0; }
  `]
})
export class UiModal {
  readonly heading = input.required<string>();
  readonly subtitle = input<string>();
  readonly icon = input<IconName | null>(null);
  readonly tone = input<'primary' | 'danger' | 'warning' | 'ai'>('primary');
  readonly width = input(560, { transform: numberAttribute });
  /** Empêche la fermeture (opération en cours). */
  readonly disableClose = input(false, { transform: booleanAttribute });
  readonly closeOnBackdrop = input(true, { transform: booleanAttribute });
  readonly hideClose = input(false, { transform: booleanAttribute });

  readonly closed = output<void>();

  protected readonly titleId = `pf-modal-title-${nextModalId++}`;

  constructor() {
    const body = inject(DOCUMENT).body;
    const host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    // Élément à refocaliser à la fermeture (en général le bouton qui a ouvert la fenêtre).
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    // Après l'insertion par Angular (un bloc @if insère ses nœuds après la construction).
    afterNextRender(() => {
      body.appendChild(host);
      // Focus initial (après le déplacement, qui ferait perdre le focus) : élément marqué autofocus /
      // cdkFocusInitial, sinon premier champ du contenu, sinon la fenêtre elle-même.
      const target = host.querySelector<HTMLElement>('[autofocus], [cdkFocusInitial]')
        ?? host.querySelector<HTMLElement>('.modal-body :is(input, select, textarea, button, [tabindex]):not([disabled]):not([tabindex="-1"])')
        ?? host.querySelector<HTMLElement>('.modal-panel');
      target?.focus();
    });
    const previousOverflow = body.style.overflow;
    body.style.overflow = 'hidden';
    inject(DestroyRef).onDestroy(() => {
      body.style.overflow = previousOverflow;
      host.remove();
      if (opener?.isConnected) opener.focus();
    });
  }

  protected onBackdrop(): void {
    if (this.closeOnBackdrop() && !this.disableClose()) this.closed.emit();
  }

  protected onEscape(event: Event): void {
    // Une liste déroulante ouverte (overlay CDK) gère elle-même Échap.
    if (event.defaultPrevented) return;
    event.stopPropagation();
    if (!this.disableClose()) this.closed.emit();
  }
}

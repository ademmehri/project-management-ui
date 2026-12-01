import { DIALOG_DATA, Dialog, DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { UiButton } from '../button/button';
import { UiIcon, IconName, icon } from '../icon/icon';

export type ConfirmTone = 'danger' | 'primary' | 'warning';

export interface ConfirmOptions {
  title: string;
  message?: string;
  /** Détails secondaires (liste à puces sous le message). */
  details?: string[];
  confirmLabel?: string;
  cancelLabel?: string;
  /** danger = rouge (suppression), primary = couleur de marque (démarrer…), warning = ambre. */
  tone?: ConfirmTone;
  icon?: IconName;
}

let nextConfirmId = 0;

@Component({
  selector: 'ui-confirm-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiIcon, UiButton],
  template: `
    <section class="modal-panel confirm" style="--modal-w: 440px">
      <div class="confirm-body">
        <span class="modal-icon" [class]="'tone-' + tone"><svg [uiIcon]="icon"></svg></span>
        <div class="confirm-text">
          <h2 class="modal-title" [id]="titleId">{{ data.title }}</h2>
          @if (data.message) { <p class="message" [id]="messageId">{{ data.message }}</p> }
          @if (data.details?.length) {
            <ul class="details">@for (line of data.details; track $index) { <li>{{ line }}</li> }</ul>
          }
        </div>
      </div>
      <footer class="modal-footer">
        <button uiButton variant="secondary" [attr.cdkFocusInitial]="tone === 'danger' ? '' : null" (click)="ref.close(false)">
          {{ data.cancelLabel ?? 'Annuler' }}
        </button>
        <button uiButton [variant]="tone === 'danger' ? 'danger' : 'primary'"
                [class.warning]="tone === 'warning'"
                [attr.cdkFocusInitial]="tone === 'danger' ? null : ''" (click)="ref.close(true)">
          {{ data.confirmLabel ?? 'Confirmer' }}
        </button>
      </footer>
    </section>
  `,
  styles: [`
    .confirm-body { display: flex; gap: var(--sp-4); padding: var(--sp-6) var(--sp-6) var(--sp-5); }
    .confirm-text { min-width: 0; padding-top: 2px; }
    .modal-title { font-size: var(--fs-md); }
    .message { margin-top: 6px; color: var(--text-2); font-size: var(--fs-sm); }
    .details { margin: var(--sp-2) 0 0; padding-left: 18px; color: var(--text-2); font-size: var(--fs-sm); }
    .warning { background: var(--warning-text); }
    .warning:hover:not(:disabled) { background: #92400E; }
  `]
})
export class UiConfirmDialog {
  protected readonly data = inject<ConfirmOptions & { dialogId: number }>(DIALOG_DATA);
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);
  protected readonly tone: ConfirmTone = this.data.tone ?? 'primary';
  protected readonly titleId = `pf-confirm-title-${this.data.dialogId}`;
  protected readonly messageId = `pf-confirm-msg-${this.data.dialogId}`;
  protected readonly icon: IconName = this.data.icon
    ?? (this.tone === 'danger' ? icon('trash') : this.tone === 'warning' ? icon('triangle-exclamation-point') : icon('circle-question-mark'));
}

/**
 * Remplace window.confirm : fenêtre accessible (CDK Dialog), Échap = Annuler,
 * focus initial sur « Annuler » pour les actions destructives, sur l'action sinon,
 * focus restauré à la fermeture.
 *
 *   if (await this.confirm.ask({ title: 'Supprimer ce projet ?', tone: 'danger', confirmLabel: 'Supprimer' })) { … }
 */
@Injectable({ providedIn: 'root' })
export class ConfirmDialogService {
  private readonly dialog = inject(Dialog);

  async ask(options: ConfirmOptions): Promise<boolean> {
    const dialogId = nextConfirmId++;
    const ref = this.dialog.open<boolean, ConfirmOptions & { dialogId: number }, UiConfirmDialog>(UiConfirmDialog, {
      data: { ...options, dialogId },
      role: 'alertdialog',
      ariaModal: true,
      ariaLabelledBy: `pf-confirm-title-${dialogId}`,
      ariaDescribedBy: options.message ? `pf-confirm-msg-${dialogId}` : null,
      autoFocus: 'first-tabbable',
      restoreFocus: true,
      hasBackdrop: true,
      backdropClass: 'pf-backdrop',
      panelClass: 'pf-dialog-pane',
      closeOnNavigation: true
    });
    const result = await firstValueFrom(ref.closed);
    return result === true;
  }

  /** Raccourci pour une suppression. */
  confirmDelete(subject: string, message?: string): Promise<boolean> {
    return this.ask({
      title: `Supprimer ${subject} ?`,
      message: message ?? 'Cette action est définitive et ne peut pas être annulée.',
      confirmLabel: 'Supprimer',
      tone: 'danger',
      icon: icon('trash')
    });
  }

  /** Raccourci pour démarrer une action importante (ex. démarrer un sprint). */
  confirmStart(title: string, message?: string, confirmLabel = 'Démarrer'): Promise<boolean> {
    return this.ask({ title, message, confirmLabel, tone: 'primary', icon: icon('play') });
  }
}

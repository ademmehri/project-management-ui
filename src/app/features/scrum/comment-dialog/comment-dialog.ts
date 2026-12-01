import { Component, input, output, signal } from '@angular/core';

import { UiButton } from '../../../shared/ui/button/button';
import { UiField } from '../../../shared/ui/field/field';
import { UiModal } from '../../../shared/ui/modal/modal';

/** Fenêtre de saisie d'un commentaire obligatoire (retour arrière, rejet d'une story). */
@Component({
  selector: 'app-comment-dialog',
  standalone: true,
  imports: [UiButton, UiField, UiModal],
  template: `
    <ui-modal [heading]="title()" subtitle="Ce commentaire sera visible dans l’historique de la story."
              icon="message-square-exclamation-point" tone="warning" [width]="520" (closed)="closed.emit()">
      <ui-field label="Commentaire" for="comment-text" required>
        <textarea id="comment-text" rows="4" autofocus [placeholder]="placeholder()"
                  [value]="comment()" (input)="comment.set($any($event.target).value)"></textarea>
      </ui-field>
      <ng-container modal-footer>
        <button uiButton variant="secondary" (click)="closed.emit()">Annuler</button>
        <button uiButton variant="danger" [disabled]="!comment().trim()" (click)="confirmed.emit(comment().trim())">{{ confirmLabel() }}</button>
      </ng-container>
    </ui-modal>
  `
})
export class CommentDialogComponent {
  readonly title = input.required<string>();
  readonly placeholder = input('');
  readonly confirmLabel = input('Confirmer');

  readonly confirmed = output<string>();
  readonly closed = output<void>();

  readonly comment = signal('');
}

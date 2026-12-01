import { Component, input, output, signal } from '@angular/core';

import { UiButton } from '../../../../shared/ui/button/button';
import { UiField } from '../../../../shared/ui/field/field';
import { UiModal } from '../../../../shared/ui/modal/modal';

/** Fenêtre de saisie du commentaire obligatoire d'un retour en développement. */
@Component({
  selector: 'app-workflow-comment-dialog',
  standalone: true,
  imports: [UiButton, UiField, UiModal],
  templateUrl: './workflow-comment-dialog.html'
})
export class WorkflowCommentDialogComponent {
  readonly title = input.required<string>();
  readonly placeholder = input('');

  /** Commentaire saisi (non vide, sans espaces superflus). */
  readonly confirmed = output<string>();
  readonly closed = output<void>();

  readonly comment = signal('');
}

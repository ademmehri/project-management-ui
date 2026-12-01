import { ChangeDetectionStrategy, Component, booleanAttribute, input } from '@angular/core';
import { UiIcon } from '../icon/icon';

/**
 * Champ de formulaire : libellé, contrôle projeté, aide et erreur.
 * <ui-field label="Nom du projet" for="name" required [error]="nameError">
 *   <input id="name" … />
 * </ui-field>
 */
@Component({
  selector: 'ui-field',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiIcon],
  template: `
    @if (label()) {
      <label class="field-label" [attr.for]="for() || null">
        {{ label() }} @if (required()) { <span class="req" aria-hidden="true">*</span> }
        <ng-content select="[field-label-extra]" />
      </label>
    }
    <ng-content />
    @if (error()) {
      <p class="field-error" role="alert"><svg uiIcon="circle-exclamation-point" [size]="14" aria-hidden="true"></svg>{{ error() }}</p>
    } @else if (hint()) {
      <p class="field-hint">{{ hint() }}</p>
    }
  `,
  host: { class: 'field' }
})
export class UiField {
  readonly label = input<string>();
  readonly for = input<string>();
  readonly hint = input<string>();
  readonly error = input<string | null | undefined>();
  readonly required = input(false, { transform: booleanAttribute });
}

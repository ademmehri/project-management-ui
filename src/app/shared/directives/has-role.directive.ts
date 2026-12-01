import { Directive, TemplateRef, ViewContainerRef, effect, inject, input } from '@angular/core';

import { AuthService } from '../../core/auth/auth.service';
import { UserRole } from '../../core/models/auth.model';

/**
 * Affiche l'élément seulement si l'utilisateur connecté a l'un des rôles (ADMIN toujours inclus).
 * Masquage d'ergonomie : les droits réels sont vérifiés par le backend.
 *
 * Exemple : `<button *appHasRole="['PRODUCT_OWNER']">Nouveau projet</button>`
 */
@Directive({
  selector: '[appHasRole]',
  standalone: true
})
export class HasRoleDirective {
  private readonly auth = inject(AuthService);
  private readonly template = inject(TemplateRef<unknown>);
  private readonly container = inject(ViewContainerRef);

  readonly appHasRole = input.required<readonly UserRole[]>();

  private rendered = false;

  constructor() {
    effect(() => {
      const allowed = this.auth.hasAnyRole(this.appHasRole());

      if (allowed && !this.rendered) {
        this.container.createEmbeddedView(this.template);
        this.rendered = true;
      } else if (!allowed && this.rendered) {
        this.container.clear();
        this.rendered = false;
      }
    });
  }
}

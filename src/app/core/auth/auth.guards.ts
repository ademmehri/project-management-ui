import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { UserRole } from '../models/auth.model';
import { AuthService } from './auth.service';

/** Page réservée aux utilisateurs connectés ; sinon redirection vers /login?returnUrl=... */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);

  return auth.isAuthenticated()
    ? true
    : inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

/** Page de connexion : un utilisateur déjà connecté est envoyé vers le tableau de bord. */
export const guestGuard: CanActivateFn = () =>
  inject(AuthService).isAuthenticated() ? inject(Router).createUrlTree(['/dashboard']) : true;

/**
 * Page réservée à certains rôles (ADMIN a toujours accès), déclarés dans `data.roles` de la route.
 * Un rôle non autorisé est renvoyé vers le tableau de bord.
 */
export const roleGuard: CanActivateFn = route => {
  const roles = (route.data['roles'] ?? []) as UserRole[];
  const auth = inject(AuthService);

  return roles.length === 0 || auth.hasAnyRole(roles)
    ? true
    : inject(Router).createUrlTree(['/dashboard']);
};

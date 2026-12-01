import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/auth.service';

const BACKEND_URLS = [environment.apiUrl, environment.graphqlUrl, environment.soapHrUrl, environment.soapDeliveryUrl];
const LOGIN_URL = `${environment.apiUrl}/auth/login`;

export function isBackendUrl(url: string): boolean {
  return BACKEND_URLS.some(base => url.startsWith(base));
}

/**
 * Ajoute « Authorization: Bearer <jeton> » aux appels REST, GraphQL et SOAP du backend.
 * Une réponse 401 (jeton expiré ou invalide) ferme la session et renvoie vers la connexion.
 */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!isBackendUrl(request.url) || request.url === LOGIN_URL) {
    return next(request);
  }

  const token = auth.token();
  const authorizedRequest = token
    ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : request;

  return next(authorizedRequest).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        auth.logout(router.url);
      }
      return throwError(() => error);
    })
  );
};

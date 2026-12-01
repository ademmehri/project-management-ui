import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';

/**
 * Journalise de manière centralisée toutes les erreurs HTTP (REST, SOAP, GraphQL),
 * puis les propage telles quelles : chaque composant décide du message à afficher,
 * en s'appuyant sur {@link apiErrorMessage}.
 */
export const errorInterceptor: HttpInterceptorFn = (request, next) =>
  next(request).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse) {
        console.error(`[HTTP ${error.status}] ${request.method} ${request.urlWithParams}`, error.error ?? error.message);
      }
      return throwError(() => error);
    })
  );

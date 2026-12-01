import { HttpErrorResponse } from '@angular/common/http';

export const BACKEND_UNREACHABLE_MESSAGE =
  'Backend inaccessible. Vérifiez que le serveur est démarré et son adresse.';

/**
 * Message à afficher pour une erreur d'appel API :
 * - backend injoignable (statut 0) : message dédié ;
 * - erreur GraphQL : premier message d'erreur renvoyé ;
 * - erreur client (4xx) : message métier renvoyé par le backend ;
 * - sinon (5xx, réponse inattendue) : message de repli fourni par l'appelant,
 *   afin de ne pas exposer de détail technique à l'utilisateur.
 */
export function apiErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof HttpErrorResponse)) {
    return fallback;
  }

  if (error.status === 0) {
    return BACKEND_UNREACHABLE_MESSAGE;
  }

  const body = error.error;
  const graphqlMessage: unknown = body?.errors?.[0]?.message;

  if (typeof graphqlMessage === 'string' && graphqlMessage) {
    return graphqlMessage;
  }

  const backendMessage: unknown = body?.message ?? body?.detail;

  if (error.status >= 400 && error.status < 500 && typeof backendMessage === 'string' && backendMessage) {
    return backendMessage;
  }

  return fallback;
}

/**
 * Configuration de production (utilisée par `ng build`).
 * Adapter les URLs au serveur de déploiement du backend.
 */
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8080/api',
  graphqlUrl: 'http://localhost:8080/graphql',
  soapHrUrl: 'http://localhost:8080/ws/hr',             // employés, congés
  soapDeliveryUrl: 'http://localhost:8080/ws/delivery', // affectation des sous-tâches
};

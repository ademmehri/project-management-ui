/** Configuration de développement (utilisée par `ng serve`). */
/** Configuration de développement (utilisée par `ng serve`). */
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8080/api',
  graphqlUrl: 'http://localhost:8080/graphql',
  soapHrUrl: 'http://localhost:8080/ws/hr/',             // employés, congés
  soapDeliveryUrl: 'http://localhost:8080/ws/delivery/', // affectation des sous-tâches
};

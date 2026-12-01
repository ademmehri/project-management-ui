import { ApplicationConfig } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { TitleStrategy, provideRouter, withViewTransitions } from '@angular/router';

import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { errorInterceptor } from './core/interceptors/error.interceptor';
import { PageTitleStrategy } from './core/routing/page-title.strategy';

export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
    // Fondu léger entre les pages (View Transitions API, ignorée par les navigateurs qui ne la gèrent pas).
    // La zone de contenu ne reçoit son nom de transition QUE pendant l'animation : un
    // view-transition-name permanent crée un contexte d'empilement qui enfermerait les
    // fenêtres en position fixe sous la barre supérieure et la sidebar.
    provideRouter(routes, withViewTransitions({
      skipInitialTransition: true,
      onViewTransitionCreated: ({ transition }) => {
        const root = document.documentElement;
        root.classList.add('pf-view-transition');
        transition.finished.finally(() => root.classList.remove('pf-view-transition'));
      }
    })),
    { provide: TitleStrategy, useExisting: PageTitleStrategy }
  ]
};

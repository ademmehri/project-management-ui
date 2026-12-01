import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { AuthService } from './core/auth/auth.service';
import { PageTitleStrategy } from './core/routing/page-title.strategy';
import { SidebarComponent } from './layout/sidebar/sidebar';
import { LayoutService } from './layout/layout.service';
import { TopbarComponent } from './layout/topbar/topbar';
import { UiToastHost } from './shared/ui/toast/toast';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, TopbarComponent, UiToastHost],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  /** Titre de la route active (défini par la propriété « title » de chaque route). */
  readonly pageTitle = inject(PageTitleStrategy).pageTitle;

  /** L'enveloppe (menu, barre supérieure) n'est affichée qu'une fois connecté. */
  readonly auth = inject(AuthService);

  readonly layout = inject(LayoutService);

  /** Lien d'évitement : place le focus clavier sur le contenu principal. */
  focusMain(event: Event): void {
    event.preventDefault();
    document.getElementById('contenu')?.focus();
  }
}

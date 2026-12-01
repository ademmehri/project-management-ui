import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { AuthService } from '../../core/auth/auth.service';
import { apiErrorMessage } from '../../core/http/api-error';
import { UiAvatar } from '../../shared/ui/avatar/avatar';
import { UiAiBadge } from '../../shared/ui/badge/badge';
import { UiButton } from '../../shared/ui/button/button';
import { UiField } from '../../shared/ui/field/field';
import { UiProgressBar } from '../../shared/ui/progress-bar/progress-bar';
import { UiIcon, icon } from '../../shared/ui/icon/icon';

/** Page de connexion (identifiant + mot de passe). */
@Component({
  selector: 'app-login',
  standalone: true,
  imports: [UiIcon, FormsModule, UiAiBadge, UiAvatar, UiButton, UiField, UiProgressBar],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  username = '';
  password = '';

  readonly submitting = signal(false);
  readonly errorMessage = signal('');
  /** Affichage du mot de passe en clair (état d'interface uniquement). */
  readonly showPassword = signal(false);

  /** Fonctionnalités IA mises en avant sur le panneau de marque. */
  protected readonly features = [
    { icon: icon('file-text'), title: 'Du cahier des charges au backlog', text: 'Epics, user stories et story points générés par l’IA à partir de votre PDF.' },
    { icon: icon('wand-sparkles'), title: 'Sprint planning assisté', text: 'Un contenu de sprint proposé selon la capacité réelle et la vélocité de l’équipe.' },
    { icon: icon('users'), title: 'Affectation intelligente', text: 'Le bon membre pour chaque story : compétences, historique et charge expliqués.' }
  ];

  submit(): void {
    if (!this.username.trim() || !this.password) {
      this.errorMessage.set('Veuillez saisir votre identifiant et votre mot de passe.');
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set('');

    this.auth.login(this.username.trim(), this.password).subscribe({
      next: () => {
        this.submitting.set(false);
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        this.router.navigateByUrl(returnUrl?.startsWith('/') && !returnUrl.startsWith('/login') ? returnUrl : '/dashboard');
      },
      error: (error: HttpErrorResponse) => {
        this.submitting.set(false);
        this.errorMessage.set(apiErrorMessage(error, 'Connexion impossible pour le moment.'));
      }
    });
  }
}

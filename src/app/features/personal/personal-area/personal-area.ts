import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AuthService } from '../../../core/auth/auth.service';
import { USER_ROLE_LABELS } from '../../../core/models/auth.model';
import { UiAvatar } from '../../../shared/ui/avatar/avatar';
import { UiStatusBadge } from '../../../shared/ui/badge/badge';
import { UiIcon } from '../../../shared/ui/icon/icon';

/** Accueil de l'espace personnel : profil de l'utilisateur connecté et accès à ses tâches. */
@Component({
  selector: 'app-personal-area',
  standalone: true,
  imports: [RouterLink, UiAvatar, UiIcon, UiStatusBadge],
  templateUrl: './personal-area.html',
  styleUrl: './personal-area.css'
})
export class PersonalAreaComponent {
  private readonly auth = inject(AuthService);

  readonly user = this.auth.user;
  readonly profile = this.auth.personalProfile;
  readonly roleLabel = computed(() => {
    const role = this.user()?.role;
    return role ? USER_ROLE_LABELS[role] : '';
  });
}

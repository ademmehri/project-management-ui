import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';

import { environment } from '../../../environments/environment';
import { AuthResponse, CurrentUser, UserRole } from '../models/auth.model';
import { AssignmentRole } from '../models/workflow.model';

/** Session persistée dans le navigateur : jeton, expiration et utilisateur. */
export interface StoredSession {
  token: string;
  expiresAt: string;
  user: CurrentUser;
}

/** Profil de l'espace personnel : employé de l'utilisateur et rôle d'affectation correspondant. */
export interface PersonalProfile {
  employeeId: number;
  employeeName: string;
  role: AssignmentRole;
}

export const SESSION_STORAGE_KEY = 'projectflow.session';

/** Session valide (jeton présent et non expiré) ou `null`. */
export function readValidSession(raw: string | null, now: number = Date.now()): StoredSession | null {
  if (!raw) {
    return null;
  }

  try {
    const session = JSON.parse(raw) as StoredSession;
    const expiresAt = Date.parse(session.expiresAt);
    return session.token && session.user && expiresAt > now ? session : null;
  } catch {
    return null;
  }
}

/** Connexion, déconnexion et utilisateur courant (JWT conservé dans le localStorage). */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly session = signal<StoredSession | null>(this.restore());

  readonly user = computed(() => this.session()?.user ?? null);
  readonly isAuthenticated = computed(() => this.session() !== null);

  /** Profil de l'espace personnel, ou `null` si le rôle n'en a pas (ADMIN, SCRUM_MASTER). */
  readonly personalProfile = computed<PersonalProfile | null>(() => {
    const user = this.user();

    return user?.employeeId && user.assignmentRole
      ? { employeeId: user.employeeId, employeeName: user.displayName, role: user.assignmentRole }
      : null;
  });

  login(username: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${environment.apiUrl}/auth/login`, { username, password }).pipe(
      tap(response => this.store({ token: response.token, expiresAt: response.expiresAt, user: response.user }))
    );
  }

  /** Supprime la session ; redirige vers la connexion (en conservant la page demandée). */
  logout(returnUrl?: string): void {
    this.clear();
    this.router.navigate(['/login'], returnUrl ? { queryParams: { returnUrl } } : undefined);
  }

  token(): string | null {
    const session = this.session();

    if (session && Date.parse(session.expiresAt) <= Date.now()) {
      this.clear();
      return null;
    }

    return session?.token ?? null;
  }

  hasAnyRole(roles: readonly UserRole[]): boolean {
    const role = this.user()?.role;
    return !!role && (role === 'ADMIN' || roles.includes(role));
  }

  private store(session: StoredSession): void {
    try {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    } catch {
      // Stockage indisponible (navigation privée) : la session reste en mémoire.
    }
    this.session.set(session);
  }

  private clear(): void {
    try {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // Stockage indisponible : rien à supprimer.
    }
    this.session.set(null);
  }

  private restore(): StoredSession | null {
    try {
      return readValidSession(localStorage.getItem(SESSION_STORAGE_KEY));
    } catch {
      return null;
    }
  }
}

import { Injectable, signal } from '@angular/core';

const STORAGE_KEY = 'projectflow.scrum.projectId';

function readStoredProjectId(): number | null {
  try {
    const value = Number(localStorage.getItem(STORAGE_KEY));
    return Number.isInteger(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

/** Projet sélectionné dans les pages Scrum (mémorisé dans le navigateur). */
@Injectable({ providedIn: 'root' })
export class ScrumContextService {
  readonly projectId = signal<number | null>(readStoredProjectId());

  select(projectId: number | null): void {
    this.projectId.set(projectId);
    try {
      if (projectId) {
        localStorage.setItem(STORAGE_KEY, String(projectId));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      /* stockage indisponible : la sélection reste en mémoire */
    }
  }
}

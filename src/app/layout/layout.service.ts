import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

const COLLAPSED_KEY = 'projectflow.sidebar.collapsed';
/** En dessous de cette largeur, la sidebar est repliée (icônes) et s'ouvre en surimpression. */
const COMPACT_QUERY = '(max-width: 1023.98px)';

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(COLLAPSED_KEY) === 'true';
  } catch {
    return false;
  }
}

/**
 * État de la mise en page : sidebar repliée (mémorisée) sur grand écran,
 * repliée automatiquement sur petit écran avec ouverture en surimpression.
 */
@Injectable({ providedIn: 'root' })
export class LayoutService {
  private readonly userCollapsed = signal(readCollapsed());
  private readonly media = typeof matchMedia === 'function' ? matchMedia(COMPACT_QUERY) : null;

  /** Écran étroit (< 1024 px). */
  readonly compact = signal(this.media?.matches ?? false);
  /** Sidebar dépliée par-dessus le contenu (écran étroit uniquement). */
  readonly overlayOpen = signal(false);

  /** La sidebar n'affiche que les icônes. */
  readonly collapsed = computed(() => (this.compact() ? !this.overlayOpen() : this.userCollapsed()));

  constructor() {
    const onChange = (event: MediaQueryListEvent) => {
      this.compact.set(event.matches);
      this.overlayOpen.set(false);
    };
    this.media?.addEventListener('change', onChange);
    inject(DestroyRef).onDestroy(() => this.media?.removeEventListener('change', onChange));

    // Sur petit écran, la surimpression se referme après chaque navigation.
    inject(Router).events.pipe(filter(event => event instanceof NavigationEnd))
      .subscribe(() => this.overlayOpen.set(false));
  }

  toggle(): void {
    if (this.compact()) {
      this.overlayOpen.update(open => !open);
      return;
    }
    const next = !this.userCollapsed();
    this.userCollapsed.set(next);
    try {
      localStorage.setItem(COLLAPSED_KEY, String(next));
    } catch {
      /* stockage indisponible : l'état reste en mémoire */
    }
  }

  closeOverlay(): void {
    this.overlayOpen.set(false);
  }
}

import { Injectable, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

const APPLICATION_NAME = 'ProjectFlow';

/**
 * Titre de page défini dans chaque route ({@code title: '...'}) :
 * met à jour l'onglet du navigateur et expose le titre courant pour la barre supérieure.
 */
@Injectable({ providedIn: 'root' })
export class PageTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);

  /** Titre de la page affichée (sans le nom de l'application). */
  readonly pageTitle = signal('');

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const pageTitle = this.buildTitle(snapshot) ?? '';
    this.pageTitle.set(pageTitle);
    this.title.setTitle(pageTitle ? `${pageTitle} · ${APPLICATION_NAME}` : APPLICATION_NAME);
  }
}

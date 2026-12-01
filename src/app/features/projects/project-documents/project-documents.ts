import { Component, computed, inject, input, output } from '@angular/core';

import { HasRoleDirective } from '../../../shared/directives/has-role.directive';
import { UiButton } from '../../../shared/ui/button/button';
import { UiIcon } from '../../../shared/ui/icon/icon';
import { UiTooltip } from '../../../shared/ui/tooltip/tooltip';
import { ProjectDocumentsStore } from '../project-documents.store';

type DocumentState = 'empty' | 'busy' | 'ready' | 'error' | 'info';

/** Cellule « Cahier des charges » d'un projet : import du PDF, aperçu des exigences, génération. */
@Component({
  selector: 'app-project-documents',
  standalone: true,
  imports: [HasRoleDirective, UiButton, UiIcon, UiTooltip],
  templateUrl: './project-documents.html',
  styleUrl: './project-documents.css'
})
export class ProjectDocumentsComponent {
  private readonly store = inject(ProjectDocumentsStore);

  readonly projectId = input.required<number>();

  /** Demande d'ouverture de la fenêtre de génération IA pour ce projet. */
  readonly generate = output<number>();

  readonly hasDocument = computed(() => !!this.store.documentIds()[this.projectId()]);
  readonly message = computed(() => this.store.messages()[this.projectId()]);
  readonly analysis = computed(() => this.store.analyses()[this.projectId()]);

  /** État d'affichage déduit du document, de l'analyse et du dernier message. */
  readonly state = computed<DocumentState>(() => {
    const message = this.message() ?? '';
    if (this.analysis()) return 'ready';
    if (/en cours|prépare/i.test(message)) return 'busy';
    if (/invalide|échec|impossible|erreur|aucun|ne semble/i.test(message)) return 'error';
    if (message) return 'info';
    return 'empty';
  });

  upload(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (file) {
      this.store.upload(this.projectId(), file);
    }

    input.value = '';
  }

  viewPdf(): void {
    const url = this.store.pdfUrl(this.projectId());

    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  }

  requestGeneration(): void {
    if (!this.analysis()) {
      this.store.setMessage(this.projectId(), 'Veuillez d’abord charger et analyser un PDF.');
      return;
    }

    this.generate.emit(this.projectId());
  }
}

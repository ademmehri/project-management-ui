import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';

import { apiErrorMessage } from '../../core/http/api-error';
import { RequirementAnalysis } from '../../core/models/project-plan.model';
import { ProjectDocumentService } from '../../core/services/project-document.service';

/**
 * État partagé des cahiers des charges de la page Projets (document importé, analyse et
 * message affiché, par projet). Fourni au niveau de ProjectsComponent.
 */
@Injectable()
export class ProjectDocumentsStore {
  private readonly documentService = inject(ProjectDocumentService);

  readonly documentIds = signal<Record<number, number>>({});
  readonly messages = signal<Record<number, string>>({});
  readonly analyses = signal<Record<number, RequirementAnalysis>>({});

  setMessage(projectId: number, message: string): void {
    this.messages.update(messages => ({ ...messages, [projectId]: message }));
  }

  /** Importe le PDF puis lance l'analyse des exigences (GraphQL). */
  upload(projectId: number, file: File): void {
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      this.setMessage(projectId, 'Format invalide. Veuillez sélectionner un fichier PDF.');
      return;
    }

    if (file.type && file.type !== 'application/pdf') {
      this.setMessage(projectId, 'Le fichier sélectionné ne semble pas être un PDF valide.');
      return;
    }

    // Suppression de l'ancien document et de son analyse
    this.documentIds.update(ids => withoutKey(ids, projectId));
    this.analyses.update(analyses => withoutKey(analyses, projectId));
    this.setMessage(projectId, 'Chargement et extraction du PDF en cours...');

    this.documentService.upload(projectId, file).subscribe({
      next: document => {
        this.documentIds.update(ids => ({ ...ids, [projectId]: document.id }));
        this.setMessage(projectId, 'PDF chargé. Analyse des exigences en cours...');
        this.analyse(projectId, document.id);
      },
      error: (error: HttpErrorResponse) =>
        this.setMessage(projectId, apiErrorMessage(error, `Échec du chargement (${error.status}).`))
    });
  }

  pdfUrl(projectId: number): string | null {
    const documentId = this.documentIds()[projectId];
    return documentId ? this.documentService.getPdfUrl(projectId, documentId) : null;
  }

  private analyse(projectId: number, documentId: number): void {
    this.documentService.analyse(documentId).subscribe({
      next: response => {
        if (response.errors?.length) {
          this.setMessage(
            projectId,
            response.errors[0]?.message ?? 'Erreur lors de l’analyse du cahier des charges.'
          );
          return;
        }

        const analysis = response.data?.analyseRequirements;

        if (!analysis) {
          this.setMessage(projectId, 'Le backend n’a retourné aucune analyse.');
          return;
        }

        this.analyses.update(analyses => ({ ...analyses, [projectId]: analysis }));
        this.setMessage(
          projectId,
          `${analysis.requirements.length} exigence(s) détectée(s). ` +
            'Vous pouvez consulter le PDF et générer le projet.'
        );
      },
      error: (error: HttpErrorResponse) =>
        this.setMessage(
          projectId,
          apiErrorMessage(error, `PDF chargé, mais analyse impossible (${error.status}).`)
        )
    });
  }
}

function withoutKey<T>(record: Record<number, T>, key: number): Record<number, T> {
  const updated = { ...record };
  delete updated[key];
  return updated;
}

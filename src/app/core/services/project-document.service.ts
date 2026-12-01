
import { environment } from '../../../environments/environment';
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import {
  GeneratedTask,
  GenerationResult,
  GraphqlResponse,
  ProjectPlanResponse,
  RequirementAnalysis,
  UploadedProjectDocument
} from '../models/project-plan.model';

@Injectable({
  providedIn: 'root'
})
export class ProjectDocumentService {

  private readonly http = inject(HttpClient);

  private readonly api = environment.apiUrl;
  private readonly graphqlUrl = environment.graphqlUrl;

  // ==========================================
  // 1. IMPORTATION DU DOCUMENT
  // ==========================================

  upload(
    projectId: number,
    file: File
  ): Observable<UploadedProjectDocument> {

    const data = new FormData();
    data.append('file', file);

    return this.http.post<UploadedProjectDocument>(
      `${this.api}/projects/${projectId}/documents`,
      data
    );
  }

  // ==========================================
  // 2. ANALYSE DES EXIGENCES
  // ==========================================

  analyse(
    documentId: number
  ): Observable<GraphqlResponse<{
    analyseRequirements: RequirementAnalysis;
  }>> {

    return this.http.post<GraphqlResponse<{
      analyseRequirements: RequirementAnalysis;
    }>>(this.graphqlUrl, {

      query: `
        mutation Analyse($documentId: ID!) {
          analyseRequirements(documentId: $documentId) {
            documentId
            filename
            extractedCharacters
            notice
            requirements {
              reference
              description
            }
          }
        }
      `,

      variables: { documentId }
    });
  }

  // ==========================================
  // 3. PREVISUALISATION DU PLAN IA
  // ==========================================

  generatePlan(
    documentId: number
  ): Observable<GraphqlResponse<{
    generateProjectPlan: ProjectPlanResponse;
  }>> {

    return this.http.post<GraphqlResponse<{
      generateProjectPlan: ProjectPlanResponse;
    }>>(this.graphqlUrl, {

      query: `
        mutation GenerateProjectPlan($documentId: ID!) {
          generateProjectPlan(documentId: $documentId) {
            projectId
            documentName
            summary
            totalTasks
            totalSubtasks
            notice

            tasks {
              title
              description
              estimatedDuration
              priority

              subtasks {
                title
                description
                estimatedDuration
                priority
                role
                asA
                iWant
                soThat
                acceptanceCriteria
                storyPoints
                dependencies
                requiredSkills
              }
            }
          }
        }
      `,

      variables: { documentId }
    });
  }

  // ==========================================
  // 4. SAUVEGARDE DU PLAN CONFIRME
  // ==========================================

  savePlan(
    projectId: number,
    tasks: GeneratedTask[],
    overwriteExistingTasks: boolean,
    autoAssign: boolean
  ): Observable<GraphqlResponse<{
    createTasksFromPlan: GenerationResult;
  }>> {

    // On transmet les quatre identifiants sélectionnés
    // pour chaque sous-tâche.
    const tasksInput = tasks.map(task => ({
      ...task,
      subtasks: task.subtasks.map(subtask => ({
        title: subtask.title,
        description: subtask.description,
        estimatedDuration: subtask.estimatedDuration,
        priority: subtask.priority,
        role: subtask.role,
        developerId: subtask.developerId ?? null,
        testerId: subtask.testerId ?? null,
        projectManagerId: subtask.projectManagerId ?? null,
        integratorId: subtask.integratorId ?? null,
        asA: subtask.asA ?? null,
        iWant: subtask.iWant ?? null,
        soThat: subtask.soThat ?? null,
        acceptanceCriteria: subtask.acceptanceCriteria ?? [],
        storyPoints: subtask.storyPoints ?? null,
        dependencies: subtask.dependencies ?? [],
        requiredSkills: subtask.requiredSkills ?? []
      }))
    }));

    return this.http.post<GraphqlResponse<{
      createTasksFromPlan: GenerationResult;
    }>>(this.graphqlUrl, {

      query: `
        mutation CreateTasksFromPlan(
          $projectId: ID!,
          $tasks: [GeneratedTaskInput!]!,
          $overwriteExistingTasks: Boolean!,
          $autoAssign: Boolean!
        ) {
          createTasksFromPlan(
            projectId: $projectId,
            tasks: $tasks,
            overwriteExistingTasks: $overwriteExistingTasks,
            autoAssign: $autoAssign
          ) {
            projectId
            tasksCreated
            subtasksCreated
            assignmentsCreated
            unassignedSubtasks
            notice
          }
        }
      `,

      variables: {
        projectId,
        tasks: tasksInput,
        overwriteExistingTasks,
        autoAssign
      }
    });
  }

  // ==========================================
  // 5. AFFICHAGE DU DOCUMENT
  // ==========================================

  getPdfUrl(projectId: number, documentId: number): string {
    return `${this.api}/projects/${projectId}/documents/${documentId}/download`;
  }

  // ==========================================
  // 6. ANCIENNE GENERATION
  // Conservée temporairement pour compatibilité
  // ==========================================

  generate(
    documentId: number,
    overwriteExistingTasks: boolean,
    autoAssign: boolean
  ): Observable<GraphqlResponse<{
    createTasksFromDocument: GenerationResult;
  }>> {

    return this.http.post<GraphqlResponse<{
      createTasksFromDocument: GenerationResult;
    }>>(this.graphqlUrl, {

      query: `
        mutation Generate(
          $documentId: ID!,
          $overwriteExistingTasks: Boolean!,
          $autoAssign: Boolean!
        ) {
          createTasksFromDocument(
            documentId: $documentId,
            overwriteExistingTasks: $overwriteExistingTasks,
            autoAssign: $autoAssign
          ) {
            projectId
            tasksCreated
            subtasksCreated
            assignmentsCreated
            unassignedSubtasks
            notice
          }
        }
      `,

      variables: {
        documentId,
        overwriteExistingTasks,
        autoAssign
      }
    });
  }
}

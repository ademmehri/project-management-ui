import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { Alert, BoardView, Burndown, Capacity, DailyEntry, DailyUpdateRequest, DailyView, PlanningSuggestion, ProjectMetrics, RetroCategory, RetroItem, RetroSuggestions, Sprint, SprintRequest } from '../models/scrum.model';
import { Subtask } from '../models/subtask.model';

/** API Scrum : Product Backlog, sprints, board, cérémonies et indicateurs (REST /api). */
@Injectable({ providedIn: 'root' })
export class ScrumService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  // Product Backlog
  getBacklog(projectId: number): Observable<Subtask[]> {
    return this.http.get<Subtask[]>(`${this.apiUrl}/projects/${projectId}/backlog`);
  }

  reorderBacklog(projectId: number, storyIds: number[]): Observable<Subtask[]> {
    return this.http.put<Subtask[]>(`${this.apiUrl}/projects/${projectId}/backlog/order`, { storyIds });
  }

  // Sprints
  getSprints(projectId: number): Observable<Sprint[]> {
    return this.http.get<Sprint[]>(`${this.apiUrl}/projects/${projectId}/sprints`);
  }

  createSprint(projectId: number, request: SprintRequest): Observable<Sprint> {
    return this.http.post<Sprint>(`${this.apiUrl}/projects/${projectId}/sprints`, request);
  }

  updateSprint(sprintId: number, request: SprintRequest): Observable<Sprint> {
    return this.http.put<Sprint>(`${this.apiUrl}/sprints/${sprintId}`, request);
  }

  deleteSprint(sprintId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/sprints/${sprintId}`);
  }

  getSprintStories(sprintId: number): Observable<Subtask[]> {
    return this.http.get<Subtask[]>(`${this.apiUrl}/sprints/${sprintId}/stories`);
  }

  addStoryToSprint(sprintId: number, storyId: number): Observable<Subtask> {
    return this.http.post<Subtask>(`${this.apiUrl}/sprints/${sprintId}/stories/${storyId}`, {});
  }

  removeStoryFromSprint(sprintId: number, storyId: number): Observable<Subtask> {
    return this.http.delete<Subtask>(`${this.apiUrl}/sprints/${sprintId}/stories/${storyId}`);
  }

  getCapacity(sprintId: number): Observable<Capacity> {
    return this.http.get<Capacity>(`${this.apiUrl}/sprints/${sprintId}/capacity`);
  }

  /** Proposition de contenu : priorité, dépendances, vélocité des 3 derniers sprints, capacité. */
  getPlanningSuggestion(sprintId: number): Observable<PlanningSuggestion> {
    return this.http.get<PlanningSuggestion>(`${this.apiUrl}/sprints/${sprintId}/planning-suggestion`);
  }

  applyPlanningSuggestion(sprintId: number, storyIds: number[]): Observable<Subtask[]> {
    return this.http.post<Subtask[]>(`${this.apiUrl}/sprints/${sprintId}/planning-suggestion/apply`, { storyIds });
  }

  startSprint(sprintId: number): Observable<Sprint> {
    return this.http.post<Sprint>(`${this.apiUrl}/sprints/${sprintId}/start`, {});
  }

  closeSprint(sprintId: number): Observable<Sprint> {
    return this.http.post<Sprint>(`${this.apiUrl}/sprints/${sprintId}/close`, {});
  }

  // Scrum board et Definition of Done
  getBoard(sprintId: number): Observable<BoardView> {
    return this.http.get<BoardView>(`${this.apiUrl}/sprints/${sprintId}/board`);
  }

  /** Acceptation (story intégrée) ou rejet (retour au backlog, commentaire obligatoire) par le PO. */
  decideAcceptance(storyId: number, accepted: boolean, comment?: string): Observable<Subtask> {
    return this.http.post<Subtask>(`${this.apiUrl}/subtasks/${storyId}/acceptance`, { accepted, comment });
  }

  // Daily Scrum
  getDaily(sprintId: number, date?: string): Observable<DailyView> {
    const options = date ? { params: { date } } : {};
    return this.http.get<DailyView>(`${this.apiUrl}/sprints/${sprintId}/daily`, options);
  }

  submitDaily(sprintId: number, request: DailyUpdateRequest): Observable<DailyEntry> {
    return this.http.post<DailyEntry>(`${this.apiUrl}/sprints/${sprintId}/daily`, request);
  }

  // Rétrospective
  getRetrospective(sprintId: number): Observable<RetroItem[]> {
    return this.http.get<RetroItem[]>(`${this.apiUrl}/sprints/${sprintId}/retrospective`);
  }

  addRetroItem(sprintId: number, category: RetroCategory, text: string): Observable<RetroItem> {
    return this.http.post<RetroItem>(`${this.apiUrl}/sprints/${sprintId}/retrospective`, { category, text });
  }

  /** Actions proposées par Ollama à partir des données du sprint (rien n'est enregistré). */
  suggestRetroActions(sprintId: number): Observable<RetroSuggestions> {
    return this.http.post<RetroSuggestions>(`${this.apiUrl}/sprints/${sprintId}/retrospective/suggestions`, {});
  }

  setRetroActionDone(itemId: number, done: boolean): Observable<RetroItem> {
    return this.http.put<RetroItem>(`${this.apiUrl}/retrospective-items/${itemId}/done`, {}, { params: { done } });
  }

  deleteRetroItem(itemId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/retrospective-items/${itemId}`);
  }

  // Alertes des sprints en cours
  getAlerts(projectId?: number): Observable<Alert[]> {
    const options = projectId ? { params: { projectId } } : {};
    return this.http.get<Alert[]>(`${this.apiUrl}/alerts`, options);
  }

  // Indicateurs
  getBurndown(sprintId: number): Observable<Burndown> {
    return this.http.get<Burndown>(`${this.apiUrl}/sprints/${sprintId}/burndown`);
  }

  getProjectMetrics(projectId: number): Observable<ProjectMetrics> {
    return this.http.get<ProjectMetrics>(`${this.apiUrl}/projects/${projectId}/metrics`);
  }
}

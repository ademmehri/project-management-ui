import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { Subtask, SubtaskRequest } from '../models/subtask.model';
import { ProblemRequest, ProblemResponse } from '../models/problem.model';
import {
  AssignmentRole,
  AssignmentSuggestion,
  SubtaskAssignment,
  WorkflowData,
  WorkflowHistory,
  WorkflowRequest
} from '../models/workflow.model';

/** Sous-tâches, affectations, workflow et problèmes (REST /api). */
@Injectable({ providedIn: 'root' })
export class SubtaskService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = environment.apiUrl;

  // ==============================
  // SOUS-TÂCHES
  // ==============================

  getAllSubtasks(): Observable<Subtask[]> {
    return this.http.get<Subtask[]>(`${this.apiUrl}/subtasks`);
  }

  getSubtaskById(id: number): Observable<Subtask> {
    return this.http.get<Subtask>(`${this.apiUrl}/subtasks/${id}`);
  }

  getSubtasksByTaskId(taskId: number): Observable<Subtask[]> {
    return this.http.get<Subtask[]>(`${this.apiUrl}/tasks/${taskId}/subtasks`);
  }

  /** Crée la sous-tâche ; le backend affecte le Product Owner du projet comme chef de projet. */
  createSubtask(taskId: number, subtask: SubtaskRequest): Observable<Subtask> {
    return this.http.post<Subtask>(`${this.apiUrl}/tasks/${taskId}/subtasks`, subtask);
  }

  /** Le développeur affecté démarre la sous-tâche (TODO → IN_PROGRESS). */
  startSubtask(id: number): Observable<Subtask> {
    return this.http.post<Subtask>(`${this.apiUrl}/subtasks/${id}/start`, {});
  }

  updateSubtask(id: number, subtask: SubtaskRequest): Observable<Subtask> {
    return this.http.put<Subtask>(`${this.apiUrl}/subtasks/${id}`, subtask);
  }

  deleteSubtask(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/subtasks/${id}`);
  }

  // ==============================
  // AFFECTATIONS
  // ==============================

  getAssignments(id: number): Observable<SubtaskAssignment[]> {
    return this.http.get<SubtaskAssignment[]>(`${this.apiUrl}/subtasks/${id}/assignments`);
  }

  /** Sans rôle : les trois meilleurs candidats par rôle ; avec rôle : tous les candidats de ce rôle. */
  getAssignmentSuggestions(id: number, role?: AssignmentRole): Observable<AssignmentSuggestion[]> {
    return this.http.get<AssignmentSuggestion[]>(
      `${this.apiUrl}/subtasks/${id}/assignment-suggestions`,
      role ? { params: { role } } : {}
    );
  }

  // ==============================
  // WORKFLOW
  // ==============================

  getWorkflow(id: number): Observable<WorkflowData> {
    return this.http.get<WorkflowData>(`${this.apiUrl}/subtasks/${id}/workflow`);
  }

  decideWorkflow(id: number, request: WorkflowRequest): Observable<WorkflowHistory> {
    return this.http.post<WorkflowHistory>(`${this.apiUrl}/subtasks/${id}/workflow`, request);
  }

  // ==============================
  // PROBLÈMES
  // ==============================

  createProblem(subtaskId: number, request: ProblemRequest): Observable<ProblemResponse> {
    return this.http.post<ProblemResponse>(
      `${this.apiUrl}/subtasks/${subtaskId}/problems`,
      request
    );
  }

  getProblemsBySubtask(subtaskId: number): Observable<ProblemResponse[]> {
    return this.http.get<ProblemResponse[]>(`${this.apiUrl}/subtasks/${subtaskId}/problems`);
  }

  // ==============================
  // MES SOUS-TÂCHES
  // ==============================

  getMyTasks(employeeId: number, role: AssignmentRole): Observable<Subtask[]> {
    return this.http.get<Subtask[]>(`${this.apiUrl}/subtasks/my-tasks`, {
      params: { employeeId: employeeId.toString(), role }
    });
  }
}


import { environment } from '../../../environments/environment';
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { Employee, Seniority } from '../models/employee.model';
import { Leave } from '../models/leave.model';

import { AssignmentRole } from '../models/workflow.model';

@Injectable({
  providedIn: 'root'
})
export class EmployeeService {

  private readonly soapUrl = environment.soapHrUrl;

  private readonly headers = new HttpHeaders({
    'Content-Type': 'text/xml; charset=UTF-8',
    'SOAPAction': ''
  });

  constructor(private http: HttpClient) {}

  // ==============================
  // EMPLOYÉS
  // ==============================

  getAllEmployees(): Observable<Employee[]> {

    const body = this.createEnvelope(
      '<emp:getAllEmployeesRequest/>'
    );

    return this.sendSoapRequest(body).pipe(
      map(response => this.parseEmployees(response))
    );
  }

  getEmployeeById(id: number): Observable<Employee | null> {

    const body = this.createEnvelope(
      `<emp:getEmployeeByIdRequest>
        <emp:id>${id}</emp:id>
      </emp:getEmployeeByIdRequest>`
    );

    return this.sendSoapRequest(body).pipe(
      map(response => this.parseEmployees(response)[0] ?? null)
    );
  }

  // ==============================
  // CONGÉS
  // ==============================

  getAllLeaves(): Observable<Leave[]> {

    const body = this.createEnvelope(
      '<emp:getAllLeavesRequest/>'
    );

    return this.sendSoapRequest(body).pipe(
      map(response => this.parseLeaves(response))
    );
  }

  getLeavesByEmployeeId(employeeId: number): Observable<Leave[]> {

    const body = this.createEnvelope(
      `<emp:getLeavesByEmployeeIdRequest>
        <emp:employeeId>${employeeId}</emp:employeeId>
      </emp:getLeavesByEmployeeIdRequest>`
    );

    return this.sendSoapRequest(body).pipe(
      map(response => this.parseLeaves(response))
    );
  }

  // ==============================
  // AFFECTATION SOAP
  // ==============================

  /** Compétences (séparées par des virgules) et séniorité d'un employé (PO, Scrum Master, ADMIN). */
  updateEmployeeProfile(id: number, skills: string, seniority: Seniority | null): Observable<Employee | null> {
    const body = this.createEnvelope(`
    <emp:updateEmployeeProfileRequest>
      <emp:id>${id}</emp:id>
      <emp:skills>${escapeXml(skills)}</emp:skills>
      ${seniority ? `<emp:seniority>${seniority}</emp:seniority>` : ''}
    </emp:updateEmployeeProfileRequest>`);

    return this.sendSoapRequest(body).pipe(
      map(response => this.parseEmployees(response)[0] ?? null)
    );
  }

  assignSubtask(
    subtaskId: number,
    employeeId: number,
    role: AssignmentRole
  ): Observable<string> {

    const body = `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope
  xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"
  xmlns:ass="http://projectmanagement.com/soap/assignments">

  <soapenv:Header/>

  <soapenv:Body>
    <ass:assignSubtaskRequest>
      <ass:subtaskId>${subtaskId}</ass:subtaskId>
      <ass:employeeId>${employeeId}</ass:employeeId>
      <ass:role>${role}</ass:role>
    </ass:assignSubtaskRequest>
  </soapenv:Body>

</soapenv:Envelope>`;

    return this.http.post(this.soapUrl, body, {
      headers: this.headers,
      responseType: 'text'
    });
  }

  // ==============================
  // CONSTRUCTION SOAP
  // ==============================

  private createEnvelope(body: string): string {

    return `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope
  xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"
  xmlns:emp="http://projectmanagement.com/soap/employees">

  <soapenv:Header/>

  <soapenv:Body>
    ${body}
  </soapenv:Body>

</soapenv:Envelope>`;
  }

  private sendSoapRequest(body: string): Observable<string> {

    return this.http.post(this.soapUrl, body, {
      headers: this.headers,
      responseType: 'text'
    });
  }

  // ==============================
  // LECTURE DES EMPLOYÉS
  // ==============================

  private parseEmployees(xml: string): Employee[] {

    const document = this.parseXml(xml);

    const elements = Array.from(
      document.getElementsByTagNameNS('*', 'employee')
    );

    return elements.map(element => ({
      id: Number(this.getValue(element, 'id')),
      firstName: this.getValue(element, 'firstName'),
      lastName: this.getValue(element, 'lastName'),
      email: this.getValue(element, 'email'),
      position: this.getValue(element, 'position'),
      department: this.getValue(element, 'department'),
      phone: this.getValue(element, 'phone'),
      hireDate: this.getValue(element, 'hireDate'),
      active: this.getValue(element, 'active') === 'true',
      skills: this.getValue(element, 'skills'),
      seniority: (this.getValue(element, 'seniority') || null) as Seniority | null
    }));
  }

  // ==============================
  // LECTURE DES CONGÉS
  // ==============================

  private parseLeaves(xml: string): Leave[] {

    const document = this.parseXml(xml);

    const elements = Array.from(
      document.getElementsByTagNameNS('*', 'leave')
    );

    return elements.map(element => ({
      id: Number(this.getValue(element, 'id')),
      employeeId: Number(this.getValue(element, 'employeeId')),
      employeeFirstName: this.getValue(element, 'employeeFirstName'),
      employeeLastName: this.getValue(element, 'employeeLastName'),
      leaveType: this.getValue(element, 'leaveType'),
      startDate: this.getValue(element, 'startDate'),
      endDate: this.getValue(element, 'endDate'),
      status: this.getValue(element, 'status'),
      reason: this.getValue(element, 'reason')
    }));
  }

  // ==============================
  // UTILITAIRES XML
  // ==============================

  private parseXml(xml: string): Document {

    const parser = new DOMParser();
    const document = parser.parseFromString(xml, 'text/xml');

    if (document.getElementsByTagName('parsererror').length > 0) {
      throw new Error('Impossible de lire la réponse SOAP.');
    }

    return document;
  }

  private getValue(parent: Element, tagName: string): string {

    const element = Array.from(parent.children).find(
      child => child.localName === tagName
    );

    return element?.textContent?.trim() ?? '';
  }
}

/** Échappe le texte saisi avant de l'insérer dans une enveloppe SOAP. */
export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

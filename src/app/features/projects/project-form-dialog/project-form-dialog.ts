import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { apiErrorMessage } from '../../../core/http/api-error';
import { Employee } from '../../../core/models/employee.model';
import { Project, ProjectRequest } from '../../../core/models/project.model';
import { ProjectService } from '../../../core/services/project.service';
import { UiButton } from '../../../shared/ui/button/button';
import { UiDateField } from '../../../shared/ui/date-field/date-field';
import { UiField } from '../../../shared/ui/field/field';
import { UiIcon, icon } from '../../../shared/ui/icon/icon';
import { PickerMember, UiMemberPicker } from '../../../shared/ui/member-picker/member-picker';
import { UiModal } from '../../../shared/ui/modal/modal';
import { SelectOption, UiSelect } from '../../../shared/ui/select/select';

/** Fenêtre de création / modification d'un projet (informations et équipe Scrum). */
@Component({
  selector: 'app-project-form-dialog',
  standalone: true,
  imports: [FormsModule, UiButton, UiDateField, UiField, UiIcon, UiMemberPicker, UiModal, UiSelect],
  templateUrl: './project-form-dialog.html',
  styleUrl: './project-form-dialog.css'
})
export class ProjectFormDialogComponent implements OnInit {
  private readonly projectService = inject(ProjectService);

  /** Projet à modifier, ou `null` pour une création. */
  readonly project = input<Project | null>(null);
  readonly employees = input<Employee[]>([]);

  readonly saved = output<void>();
  readonly closed = output<void>();

  readonly isSaving = signal(false);
  readonly errorMessage = signal('');

  form: ProjectRequest = emptyForm();

  /** Personnes proposées pour le PO et le Scrum Master (avatar + nom + poste). */
  readonly personOptions = computed<SelectOption<number>[]>(() => this.employees().map(employee => ({
    value: employee.id,
    label: `${employee.firstName} ${employee.lastName}`,
    description: employee.position || employee.department || employee.email,
    avatar: `${employee.firstName} ${employee.lastName}`
  })));

  /** Membres proposés pour l'équipe de développement. */
  readonly members = computed<PickerMember[]>(() => this.employees().map(employee => ({
    id: employee.id,
    name: `${employee.firstName} ${employee.lastName}`,
    role: employee.position || employee.department || null
  })));

  readonly statusOptions: SelectOption<string>[] = [
    { value: 'PREPARATION', label: 'En préparation', icon: icon('pencil-ruler') },
    { value: 'IN_PROGRESS', label: 'En cours', icon: icon('rocket') },
    { value: 'SUSPENDED', label: 'Suspendu', icon: icon('pause') },
    { value: 'COMPLETED', label: 'Terminé', icon: icon('circle-check') },
    { value: 'CANCELLED', label: 'Annulé', icon: icon('ban') }
  ];

  /** Erreur affichée sous le champ « Nom » (validation locale). */
  readonly nameError = computed(() => this.errorMessage() === NAME_REQUIRED ? NAME_REQUIRED : null);

  ngOnInit(): void {
    const project = this.project();

    if (project) {
      this.form = {
        name: project.name,
        description: project.description ?? '',
        startDate: project.startDate ?? '',
        endDate: project.endDate ?? '',
        status: project.status,
        productOwnerId: project.productOwnerId ?? null,
        scrumMasterId: project.scrumMasterId ?? null,
        memberIds: [...(project.memberIds ?? [])]
      };
    }
  }

  close(): void {
    if (!this.isSaving()) {
      this.closed.emit();
    }
  }

  save(): void {
    if (!this.form.name.trim()) {
      this.errorMessage.set(NAME_REQUIRED);
      return;
    }

    if (this.isSaving()) {
      return;
    }

    this.isSaving.set(true);
    this.errorMessage.set('');

    const request: ProjectRequest = {
      ...this.form,
      name: this.form.name.trim(),
      description: this.form.description.trim()
    };

    const project = this.project();
    const operation = project
      ? this.projectService.updateProject(project.id, request)
      : this.projectService.createProject(request);

    operation.subscribe({
      next: () => {
        this.isSaving.set(false);
        this.saved.emit();
      },
      error: (error: HttpErrorResponse) => {
        this.isSaving.set(false);
        this.errorMessage.set(apiErrorMessage(error, `Échec de l'enregistrement (${error.status}).`));
      }
    });
  }
}

const NAME_REQUIRED = 'Le nom du projet est obligatoire.';

function emptyForm(): ProjectRequest {
  return {
    name: '',
    description: '',
    startDate: '',
    endDate: '',
    status: 'PREPARATION',
    productOwnerId: null,
    scrumMasterId: null,
    memberIds: []
  };
}

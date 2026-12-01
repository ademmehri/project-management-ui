import { Component, inject, signal } from '@angular/core';
import { JsonPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { UiAiLoader } from '../../shared/ui/ai-loader/ai-loader';
import { UiAvatar } from '../../shared/ui/avatar/avatar';
import { UiAiBadge, UiBadge, UiPriorityBadge, UiStatusBadge } from '../../shared/ui/badge/badge';
import { UiButton } from '../../shared/ui/button/button';
import { UiCard } from '../../shared/ui/card/card';
import { ConfirmDialogService } from '../../shared/ui/confirm-dialog/confirm-dialog';
import { UiDateField } from '../../shared/ui/date-field/date-field';
import { UiEmptyState } from '../../shared/ui/empty-state/empty-state';
import { UiField } from '../../shared/ui/field/field';
import { PickerMember, UiMemberPicker } from '../../shared/ui/member-picker/member-picker';
import { UiModal } from '../../shared/ui/modal/modal';
import { UiProgressBar } from '../../shared/ui/progress-bar/progress-bar';
import { SelectOption, UiSelect } from '../../shared/ui/select/select';
import { UiSkeleton } from '../../shared/ui/skeleton/skeleton';
import { UiTab, UiTabs } from '../../shared/ui/tabs/tabs';
import { ToastService } from '../../shared/ui/toast/toast';
import { UiTooltip } from '../../shared/ui/tooltip/tooltip';
import { UiIcon, icon } from '../../shared/ui/icon/icon';

interface Swatch { name: string; token: string; hex: string; text?: string; }

/**
 * Catalogue du design system (route /design-system, uniquement hors production).
 * Montre les tokens et chaque composant partagé dans ses différents états.
 */
@Component({
  selector: 'app-design-system',
  standalone: true,
  imports: [UiIcon, FormsModule, JsonPipe, UiAiBadge, UiAiLoader, UiAvatar, UiBadge, UiButton, UiCard, UiDateField, UiEmptyState, UiField, UiMemberPicker, UiModal, UiPriorityBadge, UiProgressBar, UiSelect, UiSkeleton, UiStatusBadge, UiTabs, UiTooltip],
  templateUrl: './design-system.html',
  styleUrl: './design-system.css'
})
export class DesignSystemComponent {
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly toast = inject(ToastService);


  readonly palette: { group: string; swatches: Swatch[] }[] = [
    {
      group: 'Surfaces & texte',
      swatches: [
        { name: 'Fond', token: '--bg', hex: '#F7F8FC' },
        { name: 'Surface', token: '--surface', hex: '#FFFFFF' },
        { name: 'Surface 2', token: '--surface-2', hex: '#F1F3F9' },
        { name: 'Bordure', token: '--border', hex: '#E4E7EF' },
        { name: 'Texte', token: '--text', hex: '#0F172A', text: '#fff' },
        { name: 'Texte secondaire', token: '--text-2', hex: '#475569', text: '#fff' },
        { name: 'Texte tertiaire', token: '--text-3', hex: '#64748B', text: '#fff' }
      ]
    },
    {
      group: 'Marque & IA',
      swatches: [
        { name: 'Primaire', token: '--primary', hex: '#5B5BD6', text: '#fff' },
        { name: 'Primaire survol', token: '--primary-hover', hex: '#4B4BC4', text: '#fff' },
        { name: 'Primaire doux', token: '--primary-soft', hex: '#EEEEFC' },
        { name: 'IA (début)', token: '--ai-from', hex: '#5B5BD6', text: '#fff' },
        { name: 'IA (fin)', token: '--ai-to', hex: '#8B5CF6', text: '#fff' }
      ]
    },
    {
      group: 'États',
      swatches: [
        { name: 'Succès', token: '--success', hex: '#16A34A', text: '#fff' },
        { name: 'Alerte', token: '--warning', hex: '#D97706', text: '#fff' },
        { name: 'Danger', token: '--danger', hex: '#DC2626', text: '#fff' },
        { name: 'Info', token: '--info', hex: '#2563EB', text: '#fff' }
      ]
    },
    {
      group: 'Étapes du workflow',
      swatches: [
        { name: 'À faire', token: '--stage-todo', hex: '#64748B', text: '#fff' },
        { name: 'Développement', token: '--stage-development', hex: '#5B5BD6', text: '#fff' },
        { name: 'Test', token: '--stage-testing', hex: '#8B5CF6', text: '#fff' },
        { name: 'Revue projet', token: '--stage-review', hex: '#D97706', text: '#fff' },
        { name: 'Intégration', token: '--stage-integration', hex: '#0891B2', text: '#fff' },
        { name: 'Terminé', token: '--stage-done', hex: '#16A34A', text: '#fff' }
      ]
    },
    {
      group: 'Sidebar',
      swatches: [
        { name: 'Fond', token: '--sidebar-bg', hex: '#0F172A', text: '#fff' },
        { name: 'Survol', token: '--sidebar-hover', hex: '#1E293B', text: '#fff' },
        { name: 'Actif', token: '--sidebar-active', hex: '#252F4A', text: '#fff' },
        { name: 'Texte', token: '--sidebar-text', hex: '#E2E8F0' },
        { name: 'Texte atténué', token: '--sidebar-muted', hex: '#94A3B8' }
      ]
    }
  ];

  readonly typeScale = [
    { token: '--fs-2xl', size: 32, weight: 700, sample: 'Vélocité 42 pts', usage: 'Chiffres clés (KPI)' },
    { token: '--fs-xl', size: 24, weight: 600, sample: 'Sprint planning', usage: 'Titre de page' },
    { token: '--fs-lg', size: 20, weight: 600, sample: 'Nouveau projet', usage: 'Titre de modale' },
    { token: '--fs-md', size: 16, weight: 600, sample: 'Stories du sprint', usage: 'Titre de section / carte' },
    { token: '--fs-sm', size: 14, weight: 400, sample: 'En tant que PO, je veux prioriser le backlog.', usage: 'Texte courant, contrôles' },
    { token: '--fs-xs', size: 12, weight: 500, sample: 'Libellé · méta · badge', usage: 'Libellés, métadonnées (minimum)' }
  ];

  readonly radii = [8, 12, 16];
  readonly shadows = ['--shadow-xs', '--shadow-sm', '--shadow-md', '--shadow-lg', '--shadow-ai'];
  readonly spacing = [4, 8, 12, 16, 20, 24, 32, 40, 48];

  readonly priorities = ['LOW', 'NORMAL', 'HIGH', 'URGENT'];
  readonly projectStatuses = ['PREPARATION', 'IN_PROGRESS', 'SUSPENDED', 'COMPLETED', 'CANCELLED'];
  readonly sprintStatuses = ['PLANNED', 'ACTIVE', 'CLOSED'];
  readonly stages = ['TODO', 'DEVELOPMENT', 'TESTING', 'PROJECT_REVIEW', 'INTEGRATION', 'DONE'];
  readonly roles = ['ADMIN', 'PRODUCT_OWNER', 'SCRUM_MASTER', 'DEVELOPER', 'TESTER', 'INTEGRATOR'];

  readonly members: PickerMember[] = [
    { id: 1, name: 'Amira Ben Salah', role: 'Développeuse full-stack' },
    { id: 2, name: 'Youssef Trabelsi', role: 'Développeur back-end' },
    { id: 3, name: 'Sarra Mejri', role: 'Testeuse QA' },
    { id: 4, name: 'Karim Haddad', role: 'Intégrateur DevOps' },
    { id: 5, name: 'Lina Gharbi', role: 'Développeuse front-end' },
    { id: 6, name: 'Mehdi Jlassi', role: 'Chef de projet' },
    { id: 7, name: 'Nour Ayari', role: null }
  ];

  readonly personOptions: SelectOption<number>[] = this.members.map(member => ({
    value: member.id, label: member.name, description: member.role ?? undefined, avatar: member.name
  }));

  readonly statusOptions: SelectOption<string>[] = [
    { value: 'PREPARATION', label: 'En préparation', icon: icon('pencil') },
    { value: 'IN_PROGRESS', label: 'En cours', icon: icon('play') },
    { value: 'COMPLETED', label: 'Terminé', icon: icon('list-checks') }
  ];

  readonly tabs: UiTab[] = [
    { id: 'board', label: 'Board', icon: icon('layout-grid'), count: 12 },
    { id: 'backlog', label: 'Backlog', icon: icon('list-checks'), count: 34 },
    { id: 'metrics', label: 'Indicateurs', icon: icon('chart-column') },
    { id: 'archive', label: 'Archives', disabled: true }
  ];

  readonly scoreSuggestion = {
    name: 'Amira Ben Salah', score: 82,
    factors: [
      { label: 'Compétences', value: 92, detail: 'Angular, TypeScript (niveau 4/5)' },
      { label: 'Historique', value: 75, detail: '6 stories similaires livrées' },
      { label: 'Charge', value: 70, detail: '18 h engagées sur 40 h' }
    ]
  };

  // État des démos
  readonly activeTab = signal('board');
  readonly loadingDemo = signal(false);
  readonly modalOpen = signal(false);
  readonly aiRunning = signal(true);
  readonly aiRun = signal(0);

  textValue = 'Application de gestion';
  emailInvalid = 'pas-un-email';
  nativeSelect = 'NORMAL';
  dateValue: string | null = '2026-12-01';
  emptyDate: string | null = null;
  productOwnerId: number | null = 1;
  scrumMasterId: number | null = null;
  statusValue = 'IN_PROGRESS';
  memberIds: number[] = [2, 3];

  /** Ratio de contraste WCAG entre deux couleurs hexadécimales. */
  contrast(a: string, b: string): number {
    const lum = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
    return Math.round(((l1 + 0.05) / (l2 + 0.05)) * 10) / 10;
  }

  /** Couleur de texte la plus lisible sur un échantillon. */
  labelColor(hex: string): string {
    return this.contrast(hex, '#FFFFFF') >= this.contrast(hex, '#0F172A') ? '#FFFFFF' : '#0F172A';
  }

  scrollTo(event: Event, id: string): void {
    event.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  simulateLoading(): void {
    this.loadingDemo.set(true);
    setTimeout(() => this.loadingDemo.set(false), 1800);
  }

  async confirmDanger(): Promise<void> {
    const ok = await this.confirmDialog.confirmDelete('le projet « Application de gestion »',
      'Le projet, ses tâches et ses sprints seront supprimés définitivement.');
    ok ? this.toast.success('Le projet a été supprimé.', 'Suppression effectuée') : this.toast.info('Suppression annulée.');
  }

  async confirmPrimary(): Promise<void> {
    const ok = await this.confirmDialog.ask({
      title: 'Démarrer « Sprint 4 » ?',
      message: 'Le sprint passera « En cours » et le board deviendra modifiable.',
      details: ['Capacité : 38 points engagés sur 40', '2 stories non estimées'],
      confirmLabel: 'Démarrer le sprint',
      tone: 'primary',
      icon: icon('play')
    });
    if (ok) this.toast.success('Le sprint « Sprint 4 » a démarré.');
  }

  async confirmWarning(): Promise<void> {
    await this.confirmDialog.ask({
      title: 'Clôturer « Sprint 3 » ?',
      message: 'Les stories non acceptées retourneront dans le Product Backlog.',
      confirmLabel: 'Clôturer',
      tone: 'warning'
    });
  }

  toastDemo(kind: 'success' | 'error' | 'info' | 'warning' | 'ai'): void {
    const messages = {
      success: ['Projet créé avec succès.', 'Enregistré'],
      error: ['Le serveur est injoignable. Réessayez dans un instant.', 'Erreur réseau'],
      info: ['3 stories ont été ajoutées au sprint.', undefined],
      warning: ['La capacité de l’équipe est dépassée de 6 points.', 'Attention'],
      ai: ['Plan généré : 5 epics, 23 stories, 96 points.', 'Génération terminée']
    } as const;
    const [message, title] = messages[kind];
    this.toast.show(kind, message, { title });
  }

  restartAi(): void {
    this.aiRunning.set(false);
    setTimeout(() => { this.aiRun.update(v => v + 1); this.aiRunning.set(true); });
  }

  cancelAi(): void {
    this.aiRunning.set(false);
    this.toast.info('Génération annulée.');
  }
}

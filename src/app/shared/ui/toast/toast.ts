import { ChangeDetectionStrategy, Component, Injectable, inject, signal } from '@angular/core';
import { UiIcon, icon } from '../icon/icon';

export type ToastKind = 'success' | 'error' | 'info' | 'warning' | 'ai';

export interface Toast {
  id: number;
  kind: ToastKind;
  title?: string;
  message: string;
  duration: number;
  /** Action facultative (ex. « Annuler », « Voir »). */
  action?: { label: string; run: () => void };
}

interface ToastTimer { handle: ReturnType<typeof setTimeout> | null; startedAt: number; remaining: number; }

const DEFAULT_DURATION: Record<ToastKind, number> = { success: 4000, info: 5000, ai: 5000, warning: 6000, error: 7000 };

/**
 * Notifications éphémères (coin bas-droit), remplace alert() et les bandeaux de succès/erreur.
 *   toast.success('Projet créé');  toast.error('Échec de l'enregistrement', 'Erreur');
 * Disparition automatique (mise en pause au survol), fermeture manuelle, annonce aux lecteurs d'écran.
 */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 1;
  private readonly timers = new Map<number, ToastTimer>();
  readonly toasts = signal<Toast[]>([]);

  show(kind: ToastKind, message: string, options: Partial<Omit<Toast, 'id' | 'kind' | 'message'>> = {}): number {
    const toast: Toast = { id: this.nextId++, kind, message, duration: options.duration ?? DEFAULT_DURATION[kind], ...options };
    // 4 notifications maximum à l'écran : la plus ancienne laisse sa place.
    const current = this.toasts();
    if (current.length >= 4) this.dismiss(current[0].id);
    this.toasts.update(list => [...list, toast]);
    if (toast.duration > 0) this.start(toast.id, toast.duration);
    return toast.id;
  }

  success(message: string, title?: string): number { return this.show('success', message, { title }); }
  error(message: string, title?: string): number { return this.show('error', message, { title }); }
  info(message: string, title?: string): number { return this.show('info', message, { title }); }
  warning(message: string, title?: string): number { return this.show('warning', message, { title }); }
  ai(message: string, title?: string): number { return this.show('ai', message, { title }); }

  dismiss(id: number): void {
    const timer = this.timers.get(id);
    if (timer?.handle) clearTimeout(timer.handle);
    this.timers.delete(id);
    this.toasts.update(list => list.filter(toast => toast.id !== id));
  }

  pause(id: number): void {
    const timer = this.timers.get(id);
    if (!timer?.handle) return;
    clearTimeout(timer.handle);
    timer.handle = null;
    timer.remaining -= Date.now() - timer.startedAt;
  }

  resume(id: number): void {
    const timer = this.timers.get(id);
    if (timer && !timer.handle) this.start(id, Math.max(1200, timer.remaining));
  }

  private start(id: number, duration: number): void {
    this.timers.set(id, { handle: setTimeout(() => this.dismiss(id), duration), startedAt: Date.now(), remaining: duration });
  }
}

const ICONS = {
  success: icon('circle-check'),
  error: icon('circle-x'),
  info: icon('info'),
  warning: icon('triangle-exclamation-point'),
  ai: icon('sparkles')
};

/** Conteneur des notifications, à placer une fois dans le composant racine. */
@Component({
  selector: 'ui-toast-host',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiIcon],
  template: `
    <div class="stack" aria-live="polite" aria-relevant="additions">
      @for (toast of service.toasts(); track toast.id) {
        <div class="toast" [attr.data-kind]="toast.kind" [attr.role]="toast.kind === 'error' ? 'alert' : 'status'"
             animate.enter="toast-enter" animate.leave="toast-leave"
             (mouseenter)="service.pause(toast.id)" (mouseleave)="service.resume(toast.id)"
             (focusin)="service.pause(toast.id)" (focusout)="service.resume(toast.id)">
          <span class="icon"><svg [uiIcon]="icons[toast.kind]" aria-hidden="true"></svg></span>
          <div class="text">
            @if (toast.title) { <strong>{{ toast.title }}</strong> }
            <p>{{ toast.message }}</p>
            @if (toast.action; as action) {
              <button type="button" class="action" (click)="action.run(); service.dismiss(toast.id)">{{ action.label }}</button>
            }
          </div>
          <button type="button" class="close" aria-label="Fermer la notification" (click)="service.dismiss(toast.id)">
            <svg uiIcon="x" [size]="16"></svg>
          </button>
          @if (toast.duration > 0) {
            <span class="timer" [style.animation-duration.ms]="toast.duration"></span>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .stack {
      position: fixed; right: var(--sp-6); bottom: var(--sp-6); z-index: var(--z-toast);
      display: flex; flex-direction: column; gap: var(--sp-3); width: min(380px, calc(100vw - 32px)); pointer-events: none;
    }
    .toast {
      --accent: var(--info);
      position: relative; overflow: hidden; pointer-events: auto;
      display: grid; grid-template-columns: auto 1fr auto; gap: var(--sp-3); align-items: start;
      padding: var(--sp-3) var(--sp-3) var(--sp-3) var(--sp-4);
      background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-md);
      box-shadow: var(--shadow-lg);
    }
    .toast::before { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 3px; background: var(--accent); }
    .toast[data-kind='success'] { --accent: var(--success); }
    .toast[data-kind='error'] { --accent: var(--danger); }
    .toast[data-kind='warning'] { --accent: var(--warning); }
    .toast[data-kind='ai'] { --accent: var(--ai-to); }
    .toast[data-kind='ai']::before { background: var(--ai-gradient); }
    .icon { display: grid; place-items: center; width: 28px; height: 28px; border-radius: 50%; color: var(--accent);
            background: color-mix(in srgb, var(--accent) 12%, transparent); }
    .toast[data-kind='ai'] .icon { background: var(--ai-gradient); color: #fff; }
    .icon svg { width: 16px; height: 16px; }
    .text { min-width: 0; padding-top: 3px; }
    strong { display: block; font-size: var(--fs-sm); font-weight: 600; color: var(--text); }
    p { margin: 0; font-size: var(--fs-sm); color: var(--text-2); overflow-wrap: anywhere; }
    .action { margin-top: 6px; padding: 0; border: 0; background: none; color: var(--primary-text); font-size: var(--fs-xs); font-weight: 600; cursor: pointer; }
    .close { display: grid; place-items: center; width: 28px; height: 28px; border: 0; border-radius: 6px; background: none; color: var(--text-3); cursor: pointer; }
    .close:hover { background: var(--surface-2); color: var(--text); }
    .timer { position: absolute; left: 0; bottom: 0; height: 2px; width: 100%; background: var(--accent); opacity: .35;
             transform-origin: left; animation: pf-toast-timer linear forwards; }
    .toast:hover .timer, .toast:focus-within .timer { animation-play-state: paused; }

    .toast-enter { animation: pf-toast-in var(--dur-slow) var(--ease); }
    .toast-leave { animation: pf-toast-out var(--dur) var(--ease) forwards; }
    @keyframes pf-toast-in { from { opacity: 0; transform: translateY(12px) scale(.97); } to { opacity: 1; transform: none; } }
    @keyframes pf-toast-out { to { opacity: 0; transform: translateX(24px); } }
    @keyframes pf-toast-timer { from { transform: scaleX(1); } to { transform: scaleX(0); } }

    @media (max-width: 640px) { .stack { right: var(--sp-4); bottom: var(--sp-4); } }
  `]
})
export class UiToastHost {
  protected readonly service = inject(ToastService);
  protected readonly icons = ICONS;
}

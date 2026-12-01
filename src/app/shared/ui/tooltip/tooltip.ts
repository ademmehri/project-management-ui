import { Overlay, OverlayRef, ConnectedPosition } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy, Component, DestroyRef, Directive, ElementRef, TemplateRef, inject, input, numberAttribute
} from '@angular/core';

let nextTooltipId = 0;

/** Panneau affiché par la directive (texte ou template riche). */
@Component({
  selector: 'ui-tooltip-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  template: `
    <div class="pf-tooltip" [class.is-rich]="isTemplate()" role="tooltip" [id]="id()">
      @if (isTemplate()) {
        <ng-container [ngTemplateOutlet]="$any(content())" [ngTemplateOutletContext]="context()" />
      } @else {
        {{ content() }}
      }
    </div>
  `
})
export class UiTooltipPanel {
  readonly content = input<string | TemplateRef<unknown> | null>(null);
  readonly context = input<unknown>(null);
  readonly id = input('');

  isTemplate(): boolean {
    return this.content() instanceof TemplateRef;
  }
}

const POSITIONS: Record<string, ConnectedPosition[]> = {
  top: [
    { originX: 'center', originY: 'top', overlayX: 'center', overlayY: 'bottom', offsetY: -8 },
    { originX: 'center', originY: 'bottom', overlayX: 'center', overlayY: 'top', offsetY: 8 }
  ],
  bottom: [
    { originX: 'center', originY: 'bottom', overlayX: 'center', overlayY: 'top', offsetY: 8 },
    { originX: 'center', originY: 'top', overlayX: 'center', overlayY: 'bottom', offsetY: -8 }
  ],
  right: [
    { originX: 'end', originY: 'center', overlayX: 'start', overlayY: 'center', offsetX: 8 },
    { originX: 'start', originY: 'center', overlayX: 'end', overlayY: 'center', offsetX: -8 }
  ],
  left: [
    { originX: 'start', originY: 'center', overlayX: 'end', overlayY: 'center', offsetX: -8 },
    { originX: 'end', originY: 'center', overlayX: 'start', overlayY: 'center', offsetX: 8 }
  ]
};

/**
 * Infobulle (CDK Overlay), au survol et au focus clavier ; Échap la ferme.
 *   <button [uiTooltip]="'Supprimer'">…</button>
 *   <div [uiTooltip]="scoreDetail" [uiTooltipContext]="{ $implicit: suggestion }">…</div>
 */
@Directive({
  selector: '[uiTooltip]',
  standalone: true,
  host: {
    '(mouseenter)': 'scheduleShow()',
    '(mouseleave)': 'hide()',
    '(focusin)': 'scheduleShow(0)',
    '(focusout)': 'hide()',
    '(keydown.escape)': 'hide()',
    '(click)': 'hideOnClick() && hide()'
  }
})
export class UiTooltip {
  readonly uiTooltip = input<string | TemplateRef<unknown> | null | undefined>();
  readonly uiTooltipContext = input<unknown>(null);
  readonly uiTooltipPosition = input<'top' | 'bottom' | 'left' | 'right'>('top');
  readonly uiTooltipDelay = input(250, { transform: numberAttribute });
  readonly hideOnClick = input(true);

  private readonly overlay = inject(Overlay);
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly id = `pf-tooltip-${nextTooltipId++}`;
  private overlayRef: OverlayRef | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.hide();
      this.overlayRef?.dispose();
    });
  }

  scheduleShow(delay = this.uiTooltipDelay()): void {
    if (!this.uiTooltip()) return;
    this.clearTimer();
    this.timer = setTimeout(() => this.show(), delay);
  }

  show(): void {
    const content = this.uiTooltip();
    if (!content) return;

    if (!this.overlayRef) {
      this.overlayRef = this.overlay.create({
        positionStrategy: this.overlay.position()
          .flexibleConnectedTo(this.host)
          .withPositions(POSITIONS[this.uiTooltipPosition()])
          .withPush(true)
          .withViewportMargin(8),
        scrollStrategy: this.overlay.scrollStrategies.close()
      });
    }
    if (this.overlayRef.hasAttached()) return;

    const ref = this.overlayRef.attach(new ComponentPortal(UiTooltipPanel));
    ref.setInput('content', content);
    ref.setInput('context', this.uiTooltipContext());
    ref.setInput('id', this.id);
    this.host.nativeElement.setAttribute('aria-describedby', this.id);
  }

  hide(): void {
    this.clearTimer();
    if (this.overlayRef?.hasAttached()) this.overlayRef.detach();
    this.host.nativeElement.removeAttribute('aria-describedby');
  }

  private clearTimer(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }
}

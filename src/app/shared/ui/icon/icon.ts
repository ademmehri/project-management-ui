import { Directive, ElementRef, Renderer2, booleanAttribute, effect, inject, input, numberAttribute } from '@angular/core';

import { ICONS, IconName } from './icons.generated';

export type { IconName } from './icons.generated';

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Nom d'icône typé, pour les références en TypeScript (switch, ternaires, tableaux) :
 * `return icon('arrow-down')`. Repéré par scripts/generate-icons.mjs.
 */
export function icon<T extends IconName>(name: T): T {
  return name;
}

/**
 * Icône Lucide : `<svg uiIcon="sparkles"></svg>` ou `<svg [uiIcon]="item.icon" [size]="14"></svg>`.
 * Rend les tracés de @lucide/angular dans un <svg class="lucide"> (24×24, trait currentColor),
 * sans créer un composant par icône. Décorative par défaut (aria-hidden) sauf si `label` est fourni.
 *
 * Après avoir utilisé une nouvelle icône : `npm run icons` (régénère icons.generated.ts).
 */
@Directive({
  selector: 'svg[uiIcon]',
  standalone: true,
  host: {
    xmlns: SVG_NS,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    '[class.lucide]': 'true',
    '[attr.width]': 'size()',
    '[attr.height]': 'size()',
    '[attr.stroke-width]': 'strokeWidth()',
    '[attr.aria-hidden]': 'label() ? null : "true"',
    '[attr.role]': 'label() ? "img" : null',
    '[attr.aria-label]': 'label() || null',
    '[attr.focusable]': '"false"'
  }
})
export class UiIcon {
  readonly uiIcon = input.required<IconName>();
  readonly size = input(24, { transform: numberAttribute });
  readonly strokeWidth = input(2, { transform: numberAttribute });
  /** Texte alternatif : l'icône devient alors porteuse de sens (role="img"). */
  readonly label = input<string>();
  /** Conservé pour compatibilité ; sans effet. */
  readonly absoluteStrokeWidth = input(false, { transform: booleanAttribute });

  private readonly element = inject(ElementRef<SVGSVGElement>).nativeElement;
  private readonly renderer = inject(Renderer2);

  constructor() {
    effect(() => {
      const nodes = ICONS[this.uiIcon()] ?? [];
      for (const child of Array.from(this.element.childNodes) as Node[]) {
        if ((child as Element).hasAttribute?.('data-ui-icon')) this.renderer.removeChild(this.element, child);
      }
      for (const [tag, attrs] of nodes) {
        const node = this.renderer.createElement(tag, 'svg');
        this.renderer.setAttribute(node, 'data-ui-icon', '');
        for (const [name, value] of Object.entries(attrs)) this.renderer.setAttribute(node, name, String(value));
        this.renderer.appendChild(this.element, node);
      }
    });
  }
}

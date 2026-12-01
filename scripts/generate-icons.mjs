// Génère src/app/shared/ui/icon/icons.generated.ts : uniquement les icônes Lucide utilisées par l'application.
//
// Pourquoi : chaque icône de @lucide/angular est un composant Angular (~3 kB) et toutes celles utilisées
// finissaient dans le bundle initial. Ici on n'extrait que les tracés SVG (~0,4 kB), rendus par la
// directive svg[uiIcon].
//
// Usages détectés dans src/app (.ts et .html) :
//   uiIcon="sparkles"            [uiIcon]="cond ? 'check' : 'x'"     <ui-empty-state icon="inbox">
//   icon: 'users'   / icon = 'users' (propriétés dont le nom finit par « icon »)
//   icon('arrow-down')           (fonction utilitaire typée, pour les switch / ternaires en TypeScript)
//
// Lancement : npm run icons   (exécuté automatiquement avant npm start / npm run build)
import '@angular/compiler';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const SRC = join(ROOT, 'src', 'app');
const OUT = join(SRC, 'shared', 'ui', 'icon', 'icons.generated.ts');

const lucide = await import('@lucide/angular');
const catalog = new Map();
for (const value of Object.values(lucide)) {
  if (typeof value === 'function' && value.icon?.name && Array.isArray(value.icon.node)) {
    catalog.set(value.icon.name, value.icon.node);
  }
}

const files = [];
(function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) walk(path);
    else if (/\.(ts|html)$/.test(entry) && !entry.endsWith('.spec.ts') && path !== OUT) files.push(path);
  }
})(SRC);

const patterns = [
  /\buiIcon="([a-z0-9-]+)"/g,
  /\bicon="([a-z0-9-]+)"/g,
  /\bicon\w*\s*[:=]\s*'([a-z0-9-]+)'/gi,
  /\bicon\(\s*'([a-z0-9-]+)'\s*\)/g
];
const used = new Map();
for (const file of files) {
  const text = readFileSync(file, 'utf8');
  const add = name => used.set(name, [...(used.get(name) ?? []), relative(ROOT, file)]);
  for (const pattern of patterns) for (const match of text.matchAll(pattern)) add(match[1]);
  // [uiIcon]="expression" : chaînes littérales de l'expression
  for (const match of text.matchAll(/\[uiIcon\]="([^"]*)"/g)) {
    for (const literal of match[1].matchAll(/'([a-z0-9-]+)'/g)) add(literal[1]);
  }
}

const unknown = [...used.keys()].filter(name => !catalog.has(name));
// Les propriétés « …icon: '…' » peuvent contenir autre chose qu'une icône : seules les références
// explicites (uiIcon / icon()) sont des erreurs.
const strictUnknown = unknown.filter(name =>
  used.get(name).some(file => new RegExp(`uiIcon="${name}"|\\bicon="${name}"|icon\\('${name}'\\)`).test(readFileSync(join(ROOT, file), 'utf8'))));
if (strictUnknown.length) {
  console.error('Icônes inconnues de Lucide :');
  for (const name of strictUnknown) console.error(`  - ${name} (${used.get(name).join(', ')})`);
  process.exit(1);
}

const names = [...used.keys()].filter(name => catalog.has(name)).sort();
const strip = node => node.map(([tag, attrs]) => {
  const { key, ...rest } = attrs;
  return [tag, rest];
});
const body = names.map(name => `  '${name}': ${JSON.stringify(strip(catalog.get(name)))}`).join(',\n');

writeFileSync(OUT, `// Fichier généré par scripts/generate-icons.mjs (npm run icons) — ne pas modifier à la main.
// Tracés des icônes Lucide (@lucide/angular) utilisées par l'application.
/* eslint-disable */

export type IconNode = ReadonlyArray<readonly [string, Readonly<Record<string, string | number>>]>;

export const ICONS = {
${body}
} as const satisfies Record<string, IconNode>;

export type IconName = keyof typeof ICONS;
`);
console.log(`${names.length} icône(s) écrite(s) dans ${relative(ROOT, OUT)}`);

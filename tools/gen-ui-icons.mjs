// Baut public/ui-icons.js aus docs/packages/ui-symbole/icons-src.mjs (die Quelle der Symbolfamilie).
// node tools/gen-ui-icons.mjs
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { ICONS, GROUPS } from '../docs/packages/ui-symbole/icons-src.mjs';
const names = GROUPS.flatMap((g) => g[1]);
const out = `// ui-icons.js - die neu gezeichneten HUD-Symbole (Paket docs/packages/ui-symbole.md, von Ben freigegeben 21.12.2026).
// GENERIERT mit \`node tools/gen-ui-icons.mjs\` aus docs/packages/ui-symbole/icons-src.mjs: dort aendern, nicht hier.
// viewBox 0 0 24 24, Strich 1,6 rund, currentColor plus EINE Toenung (28 % Deckkraft). Keine Textzeichen.
export const UI_ICON_PATHS = ${JSON.stringify(Object.fromEntries(names.map((n) => [n, ICONS[n]])), null, 1)};
export const UI_ICON_NAMES = ${JSON.stringify(names)};

/** Inline SVG of one symbol; '' for an unknown name. */
export function uiIcon(name, size = 20, cls = '') {
  const p = UI_ICON_PATHS[name];
  return p ? \`<svg class="ui-i\${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" width="\${size}" height="\${size}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-i="\${name}">\${p}</svg>\` : '';
}

// ---- for canvas faces (console.js): the symbol as an image in one colour, cached; \`done\` runs once it has loaded ----
const IMGS = new Map();
/** Image of a symbol in a colour, or null while it loads (then \`done\` is called once). Needs a browser (Image). */
export function uiIconImage(name, color, px, done) {
  const p = UI_ICON_PATHS[name];
  if (!p || typeof Image === 'undefined') return null;
  const key = name + '|' + color + '|' + px;
  let e = IMGS.get(key);
  if (!e) {
    const svg = \`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="\${px}" height="\${px}" fill="none" stroke="\${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">\${p.replace(/currentColor/g, color)}</svg>\`;
    e = { img: new Image(), ok: false, cbs: [] };
    e.img.onload = () => { e.ok = true; const c = e.cbs; e.cbs = []; c.forEach((f) => f()); };
    e.img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    IMGS.set(key, e);
  }
  if (e.ok) return e.img;
  if (done && !e.cbs.includes(done)) e.cbs.push(done);
  return null;
}

/** The strategy symbol of a mode (0 neutral, 1 defence, 2 attack). */
export const STANCE_NAMES = ['stance_neutral', 'stance_defence', 'stance_attack'];
export function uiStance(mode, size = 16, cls = 'si') { return uiIcon(STANCE_NAMES[mode], size, cls); }
/** The camera view symbol (1 normal, 2 analysis, 3 action, 4 cinema). */
export const VIEW_NAMES = { 1: 'view_normal', 2: 'view_analysis', 3: 'view_action', 4: 'view_cinema' };
`;
writeFileSync(path.resolve(import.meta.dirname, '../public/ui-icons.js'), out);
console.log('ok', names.length);

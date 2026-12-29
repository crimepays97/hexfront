// cursor.js - the mouse pointer of the game (Bene 29.12.2026: "Stahlpfeil"): a dark steel arrow with a gold rim. Pointer = the same in gold, crosshair = gold target cross, not-allowed = grey with a red sign.
// The style sheets go on saying cursor:pointer and so on: dress() puts the drawing in front of the word, the word stays as the fallback. Text fields keep the bar of the system. Code that sets a cursor itself uses cur().
const GOLD = '#d9ae55', STEEL = '#1b1d1f', RED = '#d8463a';
const arrow = (f, s) => `<path d="M3 3l19 8.5-8 2.8L10.5 22z" fill="${f}" stroke="${s}" stroke-width="1.8"/><path d="M3 3l11 11.3" stroke="${s}" stroke-width="1.2"/>`;
const CROSS = 'M16 2v8M16 22v8M2 16h8M22 16h8', cross = `<g fill="none"><path d="${CROSS}" stroke="${STEEL}" stroke-width="4"/><path d="${CROSS}" stroke="${GOLD}" stroke-width="2"/></g><path d="M14.5 14.5h3v3h-3z" fill="${GOLD}"/>`;
const TWO = 'M16 3l6 8h-4v10h4l-6 8-6-8h4V11h-4z', two = (deg) => `<path transform="rotate(${deg} 16 16)" d="${TWO}" fill="${STEEL}" stroke="${GOLD}" stroke-width="1.6"/>`;
const four = (f, s) => `<path d="M16 2l5 6h-3v6h6v-3l6 5-6 5v-3h-6v6h3l-5 6-5-6h3v-6H8v3l-6-5 6-5v3h6V8h-3z" fill="${f}" stroke="${s}" stroke-width="1.6"/>`;
const no = `<circle cx="23" cy="23" r="6" fill="${STEEL}" stroke="${RED}" stroke-width="2"/><path d="M19 27l8-8" stroke="${RED}" stroke-width="2"/>`;
/** The word of the style sheets -> [drawing on 32 x 32, x and y of the point that clicks]. */
export const CURSORS = {
  default: [arrow(STEEL, GOLD), 3, 3], pointer: [arrow(GOLD, STEEL), 3, 3], crosshair: [cross, 16, 16], 'not-allowed': [arrow('#5b5d5e', STEEL) + no, 3, 3],
  help: [arrow(STEEL, GOLD) + `<path d="M18.500 21.500a4 4 0 1 1 5.500 3.200v1.800M24 29v1.500" fill="none" stroke="${STEEL}" stroke-width="4.500"/><path d="M18.500 21.500a4 4 0 1 1 5.500 3.200v1.800M24 29v1.500" fill="none" stroke="${GOLD}" stroke-width="2.200"/>`, 3, 3],
  'ns-resize': [two(0), 16, 16], 'ew-resize': [two(90), 16, 16], 'nesw-resize': [two(45), 16, 16], 'nwse-resize': [two(-45), 16, 16], move: [four(STEEL, GOLD), 16, 16], grab: [four(STEEL, GOLD), 16, 16], grabbing: [four(GOLD, STEEL), 16, 16],
};
/** The value for style.cursor; '' gives the cursor back to the page. */
export const cur = (name) => (CURSORS[name] ? `var(--cur-${name},${name})` : name || '');
export const cursorUrl = (name) => { const [d, x, y] = CURSORS[name]; return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">${d}</svg>`)}") ${x} ${y},${name}`; };

function rules(list) { for (const r of list) { const n = r.style?.getPropertyValue('cursor'); if (n && CURSORS[n]) r.style.setProperty('cursor', cur(n), r.style.getPropertyPriority('cursor')); if (r.cssRules?.length) rules(r.cssRules); } }
const done = new WeakSet();
/** Gives every style sheet of the page the drawn cursors, each once. */
export function dress() { for (const s of document.styleSheets) { if (done.has(s)) continue; try { rules(s.cssRules); done.add(s); } catch { /* a sheet of another address or still loading */ } } }
export function startCursors() {
  if (document.getElementById('curCss')) return;
  const st = document.createElement('style'); st.id = 'curCss';
  st.textContent = `:root{${Object.keys(CURSORS).map((n) => `--cur-${n}:${cursorUrl(n)}`).join(';')}}:where(html){cursor:default}:where(button,select,summary,label,option,input[type=range],input[type=checkbox],input[type=radio],input[type=color]){cursor:inherit}:where(a[href]){cursor:pointer}`;
  document.head.prepend(st); dress();
  new MutationObserver((l) => { for (const m of l) for (const n of m.addedNodes) if (n.nodeName === 'LINK') n.addEventListener('load', dress, { once: true }); dress(); }).observe(document.head, { childList: true });
  addEventListener('load', dress, { once: true });
}

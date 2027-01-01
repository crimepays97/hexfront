// map-editor-look.js - the map editor in the look of the new Classic (map-editor.css, .cu; colours from classic-tokens.css), on a PC only.
// Arrangement and icons only: the same elements are moved to other places, with their listeners, and no handler or key changes.
// The tool rows (.me-o) stay one element; options() rewrites them, their headings come from the stylesheet.

const ICONS = {
  undo: 'M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',
  redo: 'm15 14 5-5-5-5M20 9H10a6 6 0 0 0 0 12h3',
  grid: 'M4 4h16v16H4zM4 9.3h16M4 14.7h16M9.3 4v16M14.7 4v16',
  ruler: 'm3 16 13-13 5 5L8 21zM7 12l2 2M10 9l3 3M13 6l2 2',
  area: 'M4 8V4h4M11 4h2M16 4h4v4M20 11v2M20 16v4h-4M13 20h-2M8 20H4v-4M4 13v-2',
};
const icon = (d) => `<svg class="me-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;

/** The same test as classicLayout: a mouse and room enough. A phone or a tablet keeps the page as it is. */
export const isPc = () => typeof matchMedia === 'function' && matchMedia('(hover:hover) and (pointer:fine) and (min-height:521px)').matches;

/** el: the #mapedit element with its markup, t: its texts. Returns false where the page stays as it is. */
export function dressEditor(el, t, pc = isPc()) {
  if (!pc) return false;
  const $ = (s) => el.querySelector(s), make = (tag, cls, text) => { const n = el.ownerDocument.createElement(tag); n.className = cls; if (text) n.textContent = text; return n; };
  el.classList.add('cu');
  const h2 = $('.me-top h2'), cut = /^(.*[- ])(.+)$/.exec(t.title);
  if (cut) h2.innerHTML = `${cut[1]}<b>${cut[2]}</b>`;
  for (const [act, d] of Object.entries(ICONS)) { const b = $(`[data-act=${act}]`); b.innerHTML = `${icon(d)}<span>${t[act].replace(/ \(.*\)$/, '')}</span>`; if (!b.title) b.title = b.textContent; }
  // the map: name, size and files in a box of their own on the right, the tools below it
  const side = make('aside', 'me-side'), card = make('div', 'me-card'), files = $('[data-act=fresh]').parentElement;
  card.append(make('span', 'me-cap', t.map), $('.me-name'), $('.me-w').parentElement, $('.me-h').parentElement, files);
  side.append(card, $('.me-o'));
  // the test fight: a small bar of its own over the hint line
  const test = make('div', 'me-tl'), speed = $('[data-speed]').parentElement;
  test.append($('[data-act=run]'), $('[data-act=back]'), make('span', 'me-cap', t.speed), speed);
  el.insertBefore(side, $('.me-res'));
  el.insertBefore(test, $('.me-res'));
  return true;
}

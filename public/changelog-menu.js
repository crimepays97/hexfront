// changelog-menu.js - "Patchnotes" in the main menu: what each version added, very short, with the date. The data is public/changelog.json (kept by hand, rules in CLAUDE.md).
// The live system lists only the big pushes (entries with live:true, everything since the last one bundled); the test system lists every small version too.
const TEXT = {
  de: { title: 'Patchnotes', close: 'Schließen', empty: 'Noch keine Einträge.', test: 'Testsystem: alle kleinen Versionen', live: 'Live', neu: 'NEU', k: { new: 'Neu', chg: 'Geändert', fix: 'Behoben' }, cat: { gfx: 'Grafik', sound: 'Ton', units: 'Einheiten', fac: 'Fraktionen', fight: 'Gefecht & Regeln', ui: 'Oberfläche', tech: 'Technik', misc: 'Weiteres' }, draft: 'Vorschau', next: 'Nächstes Update', prev: 'Vorschau: der Entwurf wird als Live-Eintrag gezeigt', n: (c) => `${c} Punkte`, btn: 'Patchnotes', btnD: (v) => (v ? `Was in Version ${v} dazugekommen ist` : 'Was zuletzt dazugekommen ist') },
  en: { title: 'Patch notes', close: 'Close', empty: 'No entries yet.', test: 'Test system: every small version', live: 'Live', neu: 'NEW', k: { new: 'New', chg: 'Changed', fix: 'Fixed' }, cat: { gfx: 'Graphics', sound: 'Sound', units: 'Units', fac: 'Factions', fight: 'Combat & rules', ui: 'Interface', tech: 'Technical', misc: 'Other' }, draft: 'Preview', next: 'Next update', prev: 'Preview: the draft is shown as a live entry', n: (c) => `${c} changes`, btn: 'Patch notes', btnD: (v) => (v ? `What came with version ${v}` : 'What came with the latest version') },
};
const SEEN = 'wf_changelog_seen';
const KINDS = ['new', 'chg', 'fix'];

/** Local/test preview (?clpreview=1): shows the live view with the draft entry counted as live. Only on the test system or a local server. */
export function previewOn(test) {
  try { return new URLSearchParams(location.search).get('clpreview') === '1' && (!!test || ['localhost', '127.0.0.1'].includes(location.hostname)); } catch { return false; }
}
/** The entries this system shows, newest first: live shows the big pushes only, the test system everything. A draft (the next big entry, not yet live) shows on the test system and in preview only. */
export function visibleReleases(data, test, preview = false) {
  const list = Array.isArray(data?.releases) ? data.releases : [];
  return list.filter((r) => (preview ? r.live || r.draft : test || r.live) && (!r.draft || test || preview)).sort((a, b) => b.v - a.v);
}
/** Entries a player can have seen: drafts are placeholders (v 999) and never count for the button or the NEW marker. */
export const realReleases = (rel) => rel.filter((r) => !r.draft);
let cache = null;
export async function loadChangelog() {
  if (cache) return cache;
  try { const r = await fetch('/changelog.json', { cache: 'no-cache' }); cache = r.ok ? await r.json() : { releases: [] }; } catch { cache = { releases: [] }; }
  return cache;
}
export const changelogText = (lang) => TEXT[lang === 'de' ? 'de' : 'en'];
/** Is the newest visible entry one the player has not opened yet? */
export function hasNew(rel) { const r = realReleases(rel)[0]; try { return !!r && Number(localStorage.getItem(SEEN) || 0) < r.v; } catch { return false; } }
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const dateOf = (iso, l) => { const d = new Date(iso + 'T12:00:00'); return Number.isNaN(+d) ? iso : d.toLocaleDateString(l === 'de' ? 'de-DE' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); };

// Counter symbols in the style of stat-icons.js (16 x 16, square joins, stroke in currentColor).
const SYM_PATH = { new: 'M8 3v10 M3 8h10', chg: 'M13 8a5 5 0 1 1-1.5-3.55 M13 2.5v3h-3', fix: 'M3 8.5l3.5 3.5L13 4.5' };
const sym = (k) => `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="miter" stroke-linecap="square" aria-hidden="true"><path d="${SYM_PATH[k]}"/></svg>`;
/** Short view of one entry: its own sum, else the first one or two points. */
export const summaryOf = (r, l) => (r.sum && (r.sum[l] || r.sum.de || r.sum.en)) || (r.items || []).slice(0, 2).map((it) => it[l] || it.de || it.en || '').join(' · ');
const countsOf = (r) => KINDS.map((k) => [k, (r.items || []).filter((it) => it.k === k).length]).filter((c) => c[1] > 0);
function detailsOf(r, l, t) {
  const li = (it) => `<li><em class="cl-${KINDS.includes(it.k) ? it.k : 'chg'}">${t.k[it.k] || t.k.chg}</em>${esc(it[l] || it.de || it.en || '')}</li>`;
  const items = r.items || [];
  if (!items.some((it) => it.cat)) return `<ul>${items.map(li).join('')}</ul>`;
  const order = Object.keys(t.cat), groups = {};
  for (const it of items) (groups[order.includes(it.cat) ? it.cat : 'misc'] ||= []).push(it);
  return order.filter((c) => groups[c]).map((c) => `<h4>${t.cat[c]}<span>${groups[c].length}</span></h4><ul>${groups[c].map(li).join('')}</ul>`).join('');
}
function card(r, i, l, t, test, open) {
  const counts = countsOf(r).map(([k, n]) => `<span class="cl-c cl-${k}" title="${t.k[k]}">${sym(k)}<b>${n}</b></span>`).join('');
  const tag = r.draft ? `<i class="cl-draft">${t.draft}</i>` : test ? `<i>${r.live ? t.live : 'test'}</i>` : '';
  const many = (r.items || []).length;
  return `<section class="cl-r${r.live ? ' cl-live' : ''}${r.draft ? ' cl-dr' : ''}${i === 0 ? ' cl-top' : ''}${open ? ' cl-open' : ''}"><button type="button" class="cl-h" aria-expanded="${open}" aria-controls="cl-d${i}"><span class="cl-v"><b>${r.draft ? t.next : 'v' + r.v}</b><span>${esc(dateOf(r.date, l))}</span>${tag}<span class="cl-cs">${counts}</span><span class="cl-ch" aria-hidden="true">▾</span></span><span class="cl-s">${esc(summaryOf(r, l))}</span>${many > 2 ? `<small>${t.n(many)}</small>` : ''}</button><div class="cl-d" id="cl-d${i}"${open ? '' : ' hidden'}>${detailsOf(r, l, t)}</div></section>`;
}
export async function openChangelog(lang, test, wanted = () => true) {
  const l = lang === 'de' ? 'de' : 'en', t = TEXT[l];
  const prev = previewOn(test), rel = visibleReleases(await loadChangelog(), test && !prev, prev);
  if (!wanted()) return;
  const el = document.createElement('div');
  el.id = 'changes'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', t.title);
  const body = rel.length ? rel.map((r, i) => card(r, i, l, t, test && !prev, false)).join('') : `<p class="cl-e">${t.empty}</p>`;
  el.innerHTML = `<header><button type="button" class="cl-x" aria-label="${t.close}" title="${t.close}">✕</button><h2>${t.title}</h2>${prev ? `<small>${t.prev}</small>` : test ? `<small>${t.test}</small>` : ''}</header><div class="cl-body">${body}</div>`;
  // it hangs below the bar of the main menu, which stays usable: a click there closes it
  const onBar = (e) => { if (e.target.closest?.('.mb button') && el.isConnected) close(); };
  const close = () => { document.removeEventListener('keydown', onKey, true); document.removeEventListener('click', onBar, true); el.remove(); };
  document.addEventListener('click', onBar, true);
  el.addEventListener('hf-close', close);
  const heads = () => [...el.querySelectorAll('.cl-h')];
  const onKey = (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); close(); return; }
    const h = heads(), at = h.indexOf(document.activeElement);
    if (at < 0 || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault(); e.stopPropagation();
    h[e.key === 'Home' ? 0 : e.key === 'End' ? h.length - 1 : Math.max(0, Math.min(h.length - 1, at + (e.key === 'ArrowDown' ? 1 : -1)))].focus();
  };
  el.addEventListener('click', (e) => {
    const b = e.target.closest?.('.cl-h'); if (!b) return;
    const sec = b.parentElement, open = !sec.classList.contains('cl-open');
    sec.classList.toggle('cl-open', open); b.setAttribute('aria-expanded', String(open)); sec.querySelector('.cl-d').hidden = !open;
  });
  el.querySelector('.cl-x').addEventListener('click', close);
  document.addEventListener('keydown', onKey, true);
  document.body.appendChild(el);
  el.querySelector('.cl-x').focus();
  try { const last = realReleases(rel)[0]; if (last) localStorage.setItem(SEEN, String(last.v)); } catch { /* private mode */ }
  document.querySelector('#start [data-changes] .cl-new')?.remove();
}

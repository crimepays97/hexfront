// changelog-menu.js - "Neuigkeiten" in the main menu: what each version added, very short, with the date. The data is public/changelog.json (kept by hand, rules in CLAUDE.md).
// The live system lists only the big pushes (entries with live:true, everything since the last one bundled); the test system lists every small version too.
const TEXT = {
  de: { title: 'Neuigkeiten', close: 'Schließen', empty: 'Noch keine Einträge.', test: 'Testsystem: alle kleinen Versionen', live: 'Live', neu: 'NEU', k: { new: 'Neu', chg: 'Geändert', fix: 'Behoben' }, btn: 'Neuigkeiten', btnD: (v) => (v ? `Was in Version ${v} dazugekommen ist` : 'Was zuletzt dazugekommen ist') },
  en: { title: 'What\'s new', close: 'Close', empty: 'No entries yet.', test: 'Test system: every small version', live: 'Live', neu: 'NEW', k: { new: 'New', chg: 'Changed', fix: 'Fixed' }, btn: 'What\'s new', btnD: (v) => (v ? `What came with version ${v}` : 'What came with the latest version') },
};
const SEEN = 'wf_changelog_seen';
const KINDS = ['new', 'chg', 'fix'];

/** The entries this system shows, newest first: live shows the big pushes only, the test system everything. */
export function visibleReleases(data, test) {
  const list = Array.isArray(data?.releases) ? data.releases : [];
  return list.filter((r) => test || r.live).sort((a, b) => b.v - a.v);
}
let cache = null;
export async function loadChangelog() {
  if (cache) return cache;
  try { const r = await fetch('/changelog.json', { cache: 'no-cache' }); cache = r.ok ? await r.json() : { releases: [] }; } catch { cache = { releases: [] }; }
  return cache;
}
export const changelogText = (lang) => TEXT[lang === 'de' ? 'de' : 'en'];
/** Is the newest visible entry one the player has not opened yet? */
export function hasNew(rel) { try { return !!rel[0] && Number(localStorage.getItem(SEEN) || 0) < rel[0].v; } catch { return false; } }
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const dateOf = (iso, l) => { const d = new Date(iso + 'T12:00:00'); return Number.isNaN(+d) ? iso : d.toLocaleDateString(l === 'de' ? 'de-DE' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); };

export async function openChangelog(lang, test) {
  const l = lang === 'de' ? 'de' : 'en', t = TEXT[l];
  const rel = visibleReleases(await loadChangelog(), test);
  const el = document.createElement('div');
  el.id = 'changes'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', t.title);
  const body = rel.length ? rel.map((r) => `<section class="cl-r${r.live ? ' cl-live' : ''}"><h3><b>v${r.v}</b><span>${esc(dateOf(r.date, l))}</span>${test ? `<i>${r.live ? t.live : 'test'}</i>` : ''}</h3><ul>${(r.items || []).map((it) => `<li><em class="cl-${KINDS.includes(it.k) ? it.k : 'chg'}">${t.k[it.k] || t.k.chg}</em>${esc(it[l] || it.de || it.en || '')}</li>`).join('')}</ul></section>`).join('') : `<p class="cl-e">${t.empty}</p>`;
  el.innerHTML = `<header><h2>${t.title}</h2>${test ? `<small>${t.test}</small>` : ''}<button type="button" class="cl-x">${t.close} ✕</button></header><div class="cl-body">${body}</div>`;
  const close = () => { document.removeEventListener('keydown', onKey, true); el.remove(); };
  const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  el.querySelector('.cl-x').addEventListener('click', close);
  document.addEventListener('keydown', onKey, true);
  document.body.appendChild(el);
  el.querySelector('.cl-x').focus();
  try { if (rel[0]) localStorage.setItem(SEEN, String(rel[0].v)); } catch { /* private mode */ }
  document.querySelector('#start [data-changes] .cl-new')?.remove();
}

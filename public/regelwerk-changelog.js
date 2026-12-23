// Seite /regelwerk, Abteil "Was hat sich geändert?". Rechnet NICHT selbst, alles kommt aus regelwerk-vergleich.js.
import { TABS, INTERN_TABS, createArchive, label, fmt, isIntern, patchText, listDiff, codeName } from './regelwerk-vergleich.js';
import { readState, READER } from './regelwerk-werte.js';

const CL_KEY = 'regelwerk_changelog_tabellen';
const CL_SHOW = 12;
const KINDS = { up: 'höher', down: 'niedriger', new: 'neu', gone: 'entfernt', text: 'Text und Sonstiges' };
export const escHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const whenOf = (iso, time) => new Date(iso).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', ...(time ? { hour: '2-digit', minute: '2-digit' } : {}), timeZone: 'Europe/Berlin' });

/** Auswahlnamen; dieselbe Nummer mehrfach (Änderung ohne neue Version) wird durchgezählt. */
export function versionNames(A) {
  const seen = {};
  return A.stands.map((s, i) => {
    if (s.extra) return `V${s.v} · Live (${whenOf(s.d)})`;
    if (i === A.freshIndex) return `V${s.v} · gerade ausgelesen (Staging)`;
    const n = (seen[s.v] = (seen[s.v] ?? 0) + 1);
    const back = i > 0 && A.stands[i - 1].v > s.v ? ' · zurückgenommen' : '';
    return `V${s.v}${n > 1 ? ` · ${n}. Stand` : ''}${back} · ${whenOf(s.d, n > 1)}${i === A.liveIndex ? ' · Live' : ''}${i === A.latest && A.freshIndex < 0 ? ' · Staging' : ''}`;
  });
}
async function copyText(text, fallback) {
  try { await navigator.clipboard.writeText(text); fallback.hidden = true; return true; } catch { fallback.hidden = false; fallback.value = text; fallback.focus(); fallback.select(); return false; }
}
const short = (v, f) => escHtml(fmt(v, f));
/** "Schaden 40 → 60 ▲ höher": Richtung immer als Zeichen UND Wort, nie nur Farbe. */
function partHtml(c) {
  if (c.kind === 'new') {
    const extra = ['price', 'hp', 'dmg', 'range'].filter((f) => c.values?.[f] != null).map((f) => `${label(f)} ${short(c.values[f], f)}`).join(', ');
    return `<span class="part"><b class="cl-tag">neu</b>${extra ? ` ${extra}` : ''}</span>`;
  }
  if (c.kind === 'gone') return '<span class="part"><b class="cl-tag">entfernt</b></span>';
  if (listDiff(c)) return `<span class="part">${escHtml(label(c.f))}: <strong>${escHtml(listDiff(c))}</strong></span>`;
  if (c.f === 'desc') return `<details class="part"><summary>Beschreibung geändert</summary><del>${short(c.old, c.f)}</del><ins>${short(c.neu, c.f)}</ins></details>`;
  const dir = c.kind === 'up' ? ' <small>▲ höher</small>' : c.kind === 'down' ? ' <small>▼ niedriger</small>' : '';
  const pct = (c.kind === 'up' || c.kind === 'down') && c.old ? ` title="${c.neu > c.old ? '+' : '−'}${Math.abs(((c.neu - c.old) / c.old) * 100).toLocaleString('de-DE', { maximumFractionDigits: 1 })} %"` : '';
  return `<span class="part"${pct}>${escHtml(label(c.f))} ${short(c.old, c.f)} → <strong>${short(c.neu, c.f)}</strong>${dir}</span>`;
}

/** Eine Zeile aus "Weitere Regelwerte": ein Wert, mit Namen oder (technisch) mit Codename. */
function ruleHtml(c) {
  const name = c.rn ? c.rn[0] : codeName(c);
  const dir = c.kind === 'up' ? ' <small>▲ höher</small>' : c.kind === 'down' ? ' <small>▼ niedriger</small>' : c.kind === 'new' ? ' <b class="cl-tag">neu</b>' : c.kind === 'gone' ? ' <b class="cl-tag">entfernt</b>' : '';
  return `<li><b>${escHtml(name)}</b>: ${short(c.old, c.f)} → <strong>${short(c.neu, c.f)}</strong>${dir}</li>`;
}
/** Benannte Regeln offen, Technikwerte eingeklappt darunter: nichts fällt still weg. */
function rulesSection(title, list, open, searching) {
  const named = list.filter((c) => c.rn), tech = list.filter((c) => !c.rn);
  const more = named.length > CL_SHOW && !open.has('regeln') && !searching;
  return `<section class="cl-t"><h3>${title} <small>${list.length} ${list.length === 1 ? 'Wert' : 'Werte'}</small></h3>
    <ul>${(more ? named.slice(0, CL_SHOW) : named).map(ruleHtml).join('')}</ul>
    ${named.length > CL_SHOW && !searching ? `<button class="btn" data-more="regeln" aria-expanded="${!more}">${more ? `Alle zeigen (${named.length - CL_SHOW} weitere Zeilen)` : 'Einklappen'}</button>` : ''}
    ${tech.length ? `<details data-tech${searching || open.has('tech') ? ' open' : ''}><summary>Technische Werte (${tech.length})</summary><p class="small">Maße und Rechenwerte ohne eigene Spielbedeutung oder ohne sicheren Namen. Sie stehen nicht in den Patch Notes.</p><ul>${tech.map(ruleHtml).join('')}</ul></details>` : ''}</section>`;
}

export function mountChangelog(el, A, notes = []) {
  let a = A.liveIndex, b = A.latest, hidden = new Set(INTERN_TABS);
  const F = { q: '', fac: '', kind: '' };
  try { const s = JSON.parse(localStorage.getItem(CL_KEY)); if (Array.isArray(s)) hidden = new Set(s); } catch { /* gemerkte Auswahl unlesbar: Voreinstellung */ }
  const open = new Set();
  const names = versionNames(A);
  el.innerHTML = `<div class="body">
    <p class="small" data-cl="hint"></p>
    <ul class="cl-gaps" data-cl="notes"></ul>
    <div class="cl-bar"><label>Von <select data-cl="a"></select></label><label>Bis <select data-cl="b"></select></label>
      <button class="btn" data-cl="reset">Zurück zu Live → Staging</button></div>
    <p data-cl="sum" aria-live="polite"></p>
    <fieldset class="toggles"><legend>Tabellen ein- und ausblenden</legend><span data-cl="tabs"></span></fieldset>
    <div class="cl-bar"><label>Suche <input type="search" data-cl="q"></label><label>Fraktion <select data-cl="fac"></select></label><label>Art <select data-cl="kind"><option value="">Jede Art</option>${Object.entries(KINDS).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></label><button class="btn" data-cl="clear">Filter zurücksetzen</button></div>
    <ul class="cl-gaps" data-cl="gaps"></ul>
    <div data-cl="list"></div>
    <div class="cl-bar"><button class="btn main" data-cl="copy">Für Patch Notes kopieren</button>
      <label>Sprache <select data-cl="lang"><option value="de">Deutsch</option><option value="en">English</option></select></label><span data-cl="said" role="status"></span></div>
    <textarea data-cl="fallback" rows="8" hidden aria-label="Text zum Kopieren"></textarea>
  </div>`;
  const q = (n) => el.querySelector(`[data-cl="${n}"]`);
  const first = A.stands[0].v;
  q('hint').textContent = `Einzelne Versionen werden ab V${first} festgehalten. Festgehalten bis V${A.D.staging.v} (Stand ${whenOf(A.D.built, true)} Uhr).`;
  q('notes').innerHTML = notes.map((n) => `<li>${escHtml(n)}</li>`).join('');
  let all = [], shown = [];
  const pass = (c) => (!F.kind || c.kind === F.kind) && (!F.fac || c.g === F.fac)
    && (!F.q || `${c.t === 'regeln' ? (c.rn?.join(' ') ?? codeName(c)) : `${c.n} ${c.en} ${c.g} ${label(c.f)}`} ${fmt(c.old, c.f)} ${fmt(c.neu, c.f)}`.toLowerCase().includes(F.q.toLowerCase()));
  function draw() {
    const opts = (sel) => names.map((n, i) => `<option value="${i}"${i === sel ? ' selected' : ''}>${escHtml(n)}</option>`).reverse().join('');
    q('a').innerHTML = opts(a); q('b').innerHTML = opts(b);
    all = A.net(a, b);
    const gaps = A.gaps(a, b);
    const facs = [...new Set(all.filter((c) => ['einheiten', 'forschung', 'fraktionen'].includes(c.t)).map((c) => c.g))].sort();
    if (F.fac && !facs.includes(F.fac)) facs.push(F.fac);
    q('fac').innerHTML = '<option value="">Alle Fraktionen</option>' + facs.map((f) => `<option${f === F.fac ? ' selected' : ''}>${escHtml(f)}</option>`).join('');
    shown = all.filter((c) => !hidden.has(c.t) && pass(c));
    const off = all.filter((c) => hidden.has(c.t)).length;
    const filtered = all.length - off - shown.length;
    q('sum').innerHTML = `<b>${all.length}</b> ${all.length === 1 ? 'Änderung' : 'Änderungen'} von V${A.stands[a].v} nach V${A.stands[b].v}, <b>${shown.length}</b> angezeigt${off ? `, ${off} in ausgeblendeten Tabellen` : ''}${filtered ? `, ${filtered} durch Filter verdeckt` : ''}.`;
    q('tabs').innerHTML = Object.entries(TABS).map(([t, n]) => `<label><input type="checkbox" data-tab="${t}"${hidden.has(t) ? '' : ' checked'}> ${n} <b>${gaps.some((g) => g.t === t && g.all) ? 'Lücke' : all.filter((c) => c.t === t).length}</b></label>`).join('');
    q('gaps').innerHTML = gaps.map((g) => `<li><b>Lücke ${TABS[g.t]}:</b> ${g.all ? 'nicht vergleichbar, ' : ''}${escHtml(g.why)}</li>`).join('');
    q('list').innerHTML = Object.entries(TABS).map(([t, title]) => {
      const rows = new Map();
      for (const c of shown.filter((c) => c.t === t)) { if (!rows.has(c.row)) rows.set(c.row, []); rows.get(c.row).push(c); }
      if (!rows.size) return '';
      if (t === 'regeln') return rulesSection(title, shown.filter((c) => c.t === t), open, Boolean(F.q));
      // Nur durch eine Fraktions-Umbenennung betroffene Einheiten: eine Zeile je Umbenennung, alle Namen genannt.
      const renamed = new Map();
      for (const [row, cs] of rows) if (cs.length === 1 && cs[0].f === 'fac') { const k = `${cs[0].old} → ${cs[0].neu}`; (renamed.get(k) ?? renamed.set(k, []).get(k)).push(row); }
      const folded = new Set([...renamed.values()].flat());
      const extra = [...renamed].map(([k, ids]) => `<li><b>Fraktion umbenannt ${escHtml(k)}</b>, sonst unverändert (${ids.length}): ${ids.map((id) => escHtml(rows.get(id)[0].n)).join(', ')}</li>`);
      const li = [...extra, ...[...rows].filter(([row]) => !folded.has(row)).map(([, cs]) => cs).map((cs) => `<li><b>${escHtml(cs[0].n)}</b>${cs[0].g && cs[0].g !== title && cs[0].g !== cs[0].n ? ` <small>${escHtml(cs[0].g)}</small>` : ''}: ${cs.map(partHtml).join('<span class="sep">, </span>')}</li>`)];
      const more = li.length > CL_SHOW && !open.has(t) && !F.q;
      const n = [...rows.values()].reduce((s, r) => s + r.length, 0);
      return `<section class="cl-t"><h3>${title} <small>${rows.size} ${rows.size === 1 ? 'Eintrag' : 'Einträge'}, ${n} ${n === 1 ? 'Änderung' : 'Änderungen'}</small></h3><ul>${(more ? li.slice(0, CL_SHOW) : li).join('')}</ul>${li.length > CL_SHOW && !F.q ? `<button class="btn" data-more="${t}" aria-expanded="${!more}">${more ? `Alle zeigen (${li.length - CL_SHOW} weitere Zeilen)` : 'Einklappen'}</button>` : ''}</section>`;
    }).join('') || `<p class="cl-t">${all.length ? 'Nichts anzuzeigen: Tabellen ausgeblendet oder Filter ohne Treffer.' : notes.some((n) => n.startsWith('Unvollständig')) ? 'In den festgehaltenen Ständen keine Änderung. Der laufende Stand fehlt im Vergleich, siehe Hinweis oben.' : 'Keine Änderungen in den auslesbaren Werten.'}</p>`;
    q('said').textContent = '';
  }
  el.addEventListener('change', (e) => {
    const n = e.target.dataset;
    if (n.cl === 'a') a = Number(e.target.value); else if (n.cl === 'b') b = Number(e.target.value);
    else if (n.cl === 'fac' || n.cl === 'kind') F[n.cl] = e.target.value;
    else if (n.tab) { hidden[e.target.checked ? 'delete' : 'add'](n.tab); try { localStorage.setItem(CL_KEY, JSON.stringify([...hidden])); } catch { /* ohne Speicher gilt die Auswahl nur jetzt */ } }
    else return;
    draw(); el.querySelector(n.tab ? `[data-tab="${n.tab}"]` : `[data-cl="${n.cl}"]`)?.focus();
  });
  el.addEventListener('toggle', (e) => { if (e.target.matches?.('[data-tech]')) open[e.target.open ? 'add' : 'delete']('tech'); }, true);
  el.addEventListener('input', (e) => { if (e.target.dataset.cl === 'q') { F.q = e.target.value; draw(); } });
  el.addEventListener('click', async (e) => {
    const btn = e.target.closest('button'); if (!btn) return;
    if (btn.dataset.more) { const t = btn.dataset.more; open.has(t) ? open.delete(t) : open.add(t); draw(); el.querySelector(`[data-more="${t}"]`)?.focus(); return; }
    if (btn.dataset.cl === 'reset') { a = A.liveIndex; b = A.latest; draw(); }
    if (btn.dataset.cl === 'clear') { F.q = F.fac = F.kind = ''; q('q').value = q('kind').value = ''; draw(); }
    if (btn.dataset.cl === 'copy') {
      const text = patchText(shown, { lang: q('lang').value, from: A.stands[a].v, to: A.stands[b].v });
      const skipped = shown.filter(isIntern).length;
      q('said').textContent = (await copyText(text, q('fallback'))) ? `Kopiert (angezeigte Auswahl).${skipped ? ` ${skipped} interne Werte weggelassen.` : ''}` : 'Zwischenablage gesperrt: Text steht unten zum Kopieren.';
    }
  });
  draw();
}

/* ---------- Start: festgehaltener Verlauf, frisch ausgelesener Stand, Live-Version ---------- */
const getJson = async (url) => { const r = await fetch(url, { cache: 'no-store' }); if (!r.ok || !/json/.test(r.headers.get('Content-Type') ?? '')) throw new Error(`${url}: ${r.status}`); return r.json(); };
const fileText = async (f) => { const r = await fetch(`/${f}`, { cache: 'no-cache' }); if (!r.ok || new URL(r.url).pathname.startsWith('/api/')) return null; return r.text(); };

/** Hängt den Stand, den der Browser gerade ausliest, an den Verlauf, wenn er sich vom letzten festgehaltenen unterscheidet. */
export function withFresh(data, state, version, now) {
  const before = createArchive(data);
  const at = data.stands.length - 1;
  const set = {}, del = [];
  const last = {}; let lastStatus = {};
  for (const s of data.stands) { for (const k of s.del) delete last[k]; Object.assign(last, s.set); lastStatus = { ...lastStatus, ...s.st }; }
  for (const [k, v] of Object.entries(state.flat)) if (last[k] !== v) set[k] = v;
  for (const k of Object.keys(last)) if (!(k in state.flat) && !k.startsWith('fenster|')) del.push(k);
  // Die Fensterliste prüft nur der Bau: im Browser bleibt sie auf dem festgehaltenen Stand.
  const st = { ...state.status, fenster: lastStatus.fenster };
  const same = !del.length && !Object.keys(set).length && Object.keys(st).every((t) => st[t] === lastStatus[t]) && version === before.stands[at].v;
  if (same) return { data, freshIndex: -1 };
  return { data: { ...data, names: { ...data.names, ...state.names }, stands: [...data.stands, { v: version, c: 'Browser', d: now, set, del, st }] }, freshIndex: data.stands.length };
}

/** Läuft auf Live inzwischen eine andere, hier festgehaltene Version, gilt deren Stand als Live-Stand (sonst bleibt der alte). */
export function withLive(data, version) {
  if (version === data.live.v) return data;
  const at = data.stands.findLastIndex((s) => s.v === version && s.c !== 'Browser');
  if (at < 0) return data;
  const full = {}; let st = {};
  for (const s of data.stands.slice(0, at + 1)) { for (const k of s.del) delete full[k]; Object.assign(full, s.set); st = { ...st, ...s.st }; }
  const { v, c, d } = data.stands[at];
  return { ...data, live: { v, c, d, equal: false, full, st } };
}

export async function start(el) {
  const notes = [];
  let data = await getJson('/regelwerk-verlauf.json');
  if (!data.fromBuild) notes.push('Der Bau hat keinen eigenen Verlauf geschrieben: gezeigt wird der feste Startstand.');
  for (const n of data.notes ?? []) notes.push(n);
  let version = null;
  try { version = (await getJson('/api/me')).version ?? null; } catch (e) { console.warn(e); }
  const recorded = data.staging.v;
  let freshIndex = -1;
  if (version && data.reader === READER) {
    try {
      const state = await readState({ text: fileText, load: (f) => import(`/${f}`), views: false });
      ({ data, freshIndex } = withFresh(data, state, version, new Date().toISOString()));
      if (freshIndex >= 0 && version !== recorded) notes.push(`Festgehalten bis V${recorded}, die Staging-Seite läuft auf V${version}. Verglichen wird mit dem gerade ausgelesenen Stand.`);
    } catch (e) { console.warn(e); if (version !== recorded) notes.push(`Unvollständig: Festgehalten bis V${recorded}, die Staging-Seite läuft auf V${version}. Was danach geändert wurde, fehlt hier.`); }
  } else if (!version) notes.push(`Unvollständig: Die laufende Version ließ sich nicht abfragen. Festgehalten bis V${recorded}.`);
  else if (version !== recorded) notes.push(`Unvollständig: Festgehalten bis V${recorded}, die Staging-Seite läuft auf V${version}. Was danach geändert wurde, fehlt hier.`);
  try {
    const live = await getJson('/regelwerk-live');
    if (!live.ok) throw new Error('Live nicht erreichbar');
    data = withLive(data, live.version);
    if (live.version !== data.live.v) notes.push(`Live läuft inzwischen V${live.version}. Verglichen wird mit dem festgehaltenen Live-Stand V${data.live.v} vom ${whenOf(data.live.d)}.`);
  } catch { notes.push(`Live nicht erreichbar: letzter bekannter Live-Stand V${data.live.v} vom ${whenOf(data.live.d)}.`); }
  const A = createArchive(data);
  A.freshIndex = freshIndex;
  mountChangelog(el, A, notes);
}

if (typeof document !== 'undefined') {
  const el = document.getElementById('cl');
  if (el) start(el).catch((e) => { console.error(e); el.innerHTML = '<div class="body"><p>Der Changelog konnte nicht geladen werden.</p></div>'; });
}

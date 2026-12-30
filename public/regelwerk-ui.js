// Oberfläche der Seite: Tabellen zeigen, ändern (nur im Browser des Betrachters), Auffälligkeiten abarbeiten.
export function start(D) {
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nf = (n) => n.toLocaleString('de-DE', { maximumFractionDigits: 3 });
const narrow = matchMedia('(max-width:800px)');

/* ---------- Symbole (eigene Pixelbilder) ---------- */
const icon = (k) => {
  const r = (x, y, w, h, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`;
  const p = (d, f, s = '') => `<path d="${d}" fill="${f}" ${s ? `stroke="${s}" stroke-width="1.5"` : ''}/>`;
  const I = {
    hex: p('M16 2l12 7v14l-12 7-12-7V9z', '#c9a95c', '#111') + p('M16 8l7 4v8l-7 4-7-4v-8z', '#5d6b2f'),
    einheiten: p('M6 17h20v-3l-3-6-4-3h-6l-4 3-3 6z', '#6b6a34') + r(4, 17, 24, 3, '#3f3d1c') + r(10, 20, 12, 7, '#d8a875') + r(12, 22, 2, 2, '#111') + r(18, 22, 2, 2, '#111'),
    forschung: r(12, 3, 8, 3, '#111') + p('M13 6h6v8l8 15H5l8-15z', '#fff', '#111') + p('M10 21h12l4 7H6z', '#1f66b0') + r(14, 23, 3, 3, '#fff'),
    explosionen: p('M16 1l4 8 9-4-4 9 7 4-8 3 4 9-9-4-3 6-3-7-9 4 4-9-7-3 8-4-5-9 9 5z', '#b02a12') + p('M16 9l3 5 5 2-5 3-3 6-3-6-5-2 5-3z', '#ffd23f'),
    react: p('M5 5h10v10H5zM17 17h10v10H17z', '#1f66b0') + p('M17 8h7v5h3l-5 6-5-6h3v-2h-3z', '#111'),
    sound: p('M4 12h6l8-7v22l-8-7H4z', '#ffd23f', '#111') + r(21, 11, 2, 10, '#111') + r(25, 7, 2, 18, '#111'),
    strike: p('M14 2h4v10l12 8v3l-12-4v6l4 3v2l-6-2-6 2v-2l4-3v-6L2 23v-3l12-8z', '#4a5a6a'),
    flag: r(6, 3, 3, 27, '#111') + p('M9 5h18l-4 6 4 6H9z', '#b02a12'),
    windows: r(3, 6, 22, 17, '#fff') + r(3, 6, 22, 4, '#1f66b0') + r(9, 13, 20, 15, '#c6c5c1') + r(9, 13, 20, 4, '#0b3a86'),
    info: p('M16 2a13 12 0 1 1-2 24l-7 5 2-8A12 12 0 0 1 16 2z', '#fff', '#111') + r(14, 7, 4, 4, '#1f66b0') + r(14, 13, 4, 9, '#1f66b0'),
    Fehler: p('M11 2h10l9 9v10l-9 9H11l-9-9V11z', '#b02a12', '#111') + p('M9 12l3-3 4 4 4-4 3 3-4 4 4 4-3 3-4-4-4 4-3-3 4-4z', '#fff'),
    Widerspruch: p('M16 2l15 27H1z', '#ffd23f', '#111') + r(14, 11, 4, 10, '#111') + r(14, 23, 4, 4, '#111'),
    Prüfen: p('M16 2a14 14 0 1 1-.1 0z', '#1f66b0', '#111') + p('M10 12c0-8 13-8 13-1 0 5-5 5-5 9h-4c0-6 5-5 5-9 0-3-5-3-5 1z', '#fff') + r(14, 23, 4, 4, '#fff'),
  };
  return `<svg viewBox="0 0 32 32" aria-hidden="true">${I[k] ?? I.windows}</svg>`;
};

/* ---------- Tabellen ---------- */
// Jede Tabelle: Spalten aus columns, Gruppen aus row.group, Name aus c.name (sonst erste Spalte).
const T = Object.fromEntries(D.tables.map((t) => {
  const nameKey = !t.rows.length || t.rows.some((r) => r.c.name != null) ? 'name' : t.columns[0].k;
  return [t.id, { ...t, nameKey, icon: t.icon ?? t.id, cols: t.columns.filter((c) => c.k !== nameKey), noun: t.noun ?? 'Zeilen', nameLabel: t.nameLabel ?? t.columns.find((c) => c.k === nameKey)?.label ?? 'Name' }];
}));
const full = (c) => c.full ?? (c.unit && !c.label.includes(c.unit) ? `${c.label} (${c.unit})` : c.label);
const head = (c) => (c.unit && !c.label.includes(c.unit) ? `${c.label} ${c.unit}` : c.label) + (c.hand ? ' *' : '');
const inGrid = (c) => !c.paneOnly && (c.type !== 'long' || c.show);

/* ---------- Gruppenfarben ---------- */
const lum = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
const inkOn = (hex) => (1.05 / (lum(hex) + 0.05) >= (lum(hex) + 0.05) / 0.05 ? '#ffffff' : '#000000');
const hex6 = (c) => (/^#[0-9a-f]{6}$/i.test(c ?? '') ? c : null);
const sw = (color) => hex6(color) ? `<span class="sw" style="background:${color}" aria-hidden="true"></span>` : '';

/* ---------- Stand im Browser ---------- */
const KEY = 'nmt-regelwerk-v1';
let S = { pending: {}, saved: {}, marks: {} };
try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* ohne Speicher läuft die Seite auch */ }
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* dito */ } };
const ck = (t, r, c) => `${t}|${r}|${c}`;
const norm = (v) => v === true ? 'ja' : v === false ? 'nein' : v ?? null;
const orig = (t, row, c) => norm(row.c[c]);
const base = (t, row, c) => { const k = ck(t, row.id, c); return k in S.saved ? S.saved[k] : orig(t, row, c); };
const eff = (t, row, c) => { const k = ck(t, row.id, c); return k in S.pending ? S.pending[k] : base(t, row, c); };
const isChanged = (t, id, c) => ck(t, id, c) in S.pending || ck(t, id, c) in S.saved;
const nChanges = () => Object.keys(S.pending).length;
let message = '';

/* ---------- Schreibtisch ---------- */
const FIRST = 4;
let findTab = 'Alle', reasonFor = null, allFinds = false;
function findRow(f) {
  const m = S.marks[f.id];
  const jump = f.go && T[f.go.table] ? `<button class="btn" data-act="jump" data-t="${esc(f.go.table)}" data-r="${esc(f.go.row)}" data-c="${esc(f.go.col)}">Zur Zelle</button>` : '';
  const code = [].concat(f.code ?? []);
  return `<li class="find">${icon(['Fehler', 'Widerspruch'].includes(f.cls) ? f.cls : 'Prüfen')}
    <div><span class="cls ${esc(f.cls)}">${esc(f.cls)}${f.go && T[f.go.table] ? ` · ${esc(T[f.go.table].title)}` : ''}</span><p>${esc(f.text)}</p>${m ? `<p class="note">${m.kind === 'build' ? 'Vorgemerkt zum Nachbauen' : 'Absicht: ' + esc(m.reason)}</p>` : ''}
      ${f.checked || code.length ? `<details><summary>Woher weiß man das?</summary><p>${esc(f.checked ?? '')}</p>${code.map((c) => `<code>${esc(c)}</code>`).join('<br>')}</details>` : ''}</div>
    <div class="acts">${jump}${m ? `<button class="btn" data-act="unmark" data-id="${esc(f.id)}">Rückgängig</button>` : `<button class="btn" data-act="build" data-id="${esc(f.id)}">Nachbauen</button><button class="btn" data-act="intent" data-id="${esc(f.id)}">Absicht</button>`}</div>
    ${reasonFor === f.id ? `<form class="reason" data-id="${esc(f.id)}"><input name="why" required aria-label="Grund, warum das Absicht ist" placeholder="Warum ist das so gewollt?"><button class="btn main">Grund speichern</button><button class="btn" type="button" data-act="intent-cancel">Abbrechen</button></form>` : ''}</li>`;
}
function home() {
  const open = D.findings.filter((f) => !S.marks[f.id]), marked = D.findings.filter((f) => S.marks[f.id]);
  const kinds = ['Alle', ...new Set(['Fehler', 'Widerspruch', 'Prüfen', ...D.findings.map((f) => f.cls)])];
  $('#tabs').innerHTML = kinds.map((c) => `<button class="tab" role="tab" aria-selected="${findTab === c}" data-act="tab" data-c="${esc(c)}">${esc(c)} ${c === 'Alle' ? open.length : open.filter((f) => f.cls === c).length}</button>`).join('');
  const list = open.filter((f) => findTab === 'Alle' || f.cls === findTab);
  const shown = allFinds ? list : list.slice(0, FIRST);
  $('#finds').innerHTML = (shown.map(findRow).join('') || '<li class="empty">Hier ist nichts mehr offen.</li>')
    + (list.length > FIRST ? `<li class="more"><button class="btn" data-act="more">${allFinds ? 'Weniger anzeigen' : `Weitere anzeigen (${list.length - FIRST})`}</button></li>` : '');
  $('#done').innerHTML = marked.length ? `<div class="body"><details open><summary>Entschieden (${marked.length}), nur in deinem Browser gemerkt</summary><ul class="finds">${marked.map(findRow).join('')}</ul></details></div>` : '';
  $('#tiles').innerHTML = Object.values(T).map((t) => `<button class="tile" data-act="open" data-t="${t.id}">${icon(t.icon)}<b>${esc(t.title)}</b><span>${t.broken ? 'gerade nicht lesbar' : `${t.rows.length} ${esc(t.id === 'fraktionen' ? 'Fraktionen' : t.noun)}`}</span></button>`).join('')
    + D.later.map((l) => `<div class="tile later">${icon(l.icon)}<b>${esc(l.title)}</b><span>kommt später</span></div>`).join('');
}

/* ---------- Leisten ---------- */
function bars() {
  const n = nChanges(), ns = Object.keys(S.saved).length;
  const undo = message && S.undo;
  const html = `<span class="cell-s count">${n} ${n === 1 ? 'Änderung' : 'Änderungen'}</span>
    ${n ? '<button class="btn" data-act="discard">Verwerfen</button><button class="btn main" data-act="apply">Übernehmen</button>' : ''}
    <span class="cell-s grow" role="status">${esc(message || (n ? 'Übernehmen merkt sich die Werte nur in deinem Browser, gemeinsames Speichern kommt als Nächstes.' : ns ? `${ns} Werte nur in deinem Browser gemerkt. Spiel und Code unverändert.` : 'Nichts hier ändert das Spiel.'))}</span>
    ${undo ? '<button class="btn" data-act="undo">Rückgängig</button>' : ns && !n ? '<button class="btn" data-act="reset">Gemerkte Werte löschen</button>' : ''}`;
  for (const el of [$('#home-status'), $('#win-status')]) { el.innerHTML = html; el.classList.toggle('dirty', n > 0); }
  $('#home-status').hidden = !(n || ns || undo) || !$('#tw').hidden;
}

/* ---------- Tabellenfenster ---------- */
let cur = null, minimized = false, editing = null;
let ui = {};
const fresh = () => ({ q: '', tab: '', only: false, gaps: false, sort: null, dir: 1, closed: new Set(), sel: null });
function openTable(t) {
  if (cur !== t) ui = fresh();
  cur = t; minimized = false; editing = null; message = '';
  $('#tw').hidden = false; $('#desk').inert = true; document.body.style.overflow = 'hidden';
  $('#tw-title').textContent = `${T[t].title} – No Man's Table`;
  $('#tw-icon').innerHTML = icon(T[t].icon);
  menubar(); gtabs(); toolbar(); grid(); pane(); bars(); task();
  $('#grid').scrollTo(0, 0);
  $('#grid').focus({ preventScroll: true });
}
function hideTable(close) {
  if (editing) editing(true, false);
  $('#tw').hidden = true; $('#desk').inert = false; document.body.style.overflow = '';
  minimized = !close;
  if (close) cur = null;
  home(); bars(); task();
}
function task() {
  const b = $('#task');
  b.hidden = !cur;
  if (cur) { b.innerHTML = `${icon(T[cur].icon)}<span class="cut">${esc(T[cur].title)}</span>`; b.setAttribute('aria-pressed', String(!minimized)); }
}
const groupsIn = (t) => T[t].transpose ? [] : [...new Set(T[t].rows.filter((r) => !r.always).map((r) => r.group).filter(Boolean))];
const allKeys = () => T[cur].transpose ? Object.keys(T[cur].sections) : [...new Set(T[cur].rows.flatMap((r) => r.group ? [r.group, ...(r.sub ? [`${r.group}/${r.sub}`] : [])] : []))];
const MENUS = [
  ['Datei', () => [['apply', 'Änderungen übernehmen', !nChanges()], ['discard', 'Änderungen verwerfen', !nChanges()], ['undo', 'Rückgängig', !(message && S.undo)], null, ['close-table', 'Fenster schließen']]],
  ['Ansicht', () => [['open-all', 'Alle Gruppen aufklappen', !allKeys().length], ['close-all', 'Alle Gruppen zuklappen', !allKeys().length], ['unsort', 'Ursprüngliche Reihenfolge', !ui.sort], ['pane-close', 'Eigenschaften ausblenden', !ui.sel]]],
  ['Hilfe', () => [['how', 'So geht’s']]],
];
let openMenu = null;
function menubar() {
  if (!cur) return;
  $('#menubar').innerHTML = MENUS.map(([name, items]) => `<div><button class="mbtn" data-act="menu" data-m="${name}" aria-expanded="${openMenu === name}">${name}</button>${openMenu === name ? `<div class="menu">${items().map((i) => i ? `<button data-act="${i[0]}" ${i[2] ? 'disabled' : ''}>${i[1]}</button>` : '<hr>').join('')}</div>` : ''}</div>`).join('');
}
function startMenu(show) {
  const m = $('#startmenu');
  m.hidden = !show;
  $('#start').setAttribute('aria-expanded', String(show)); $('#start').setAttribute('aria-pressed', String(show));
  if (!show) return;
  m.innerHTML = `<span class="side">Tabellen</span><div class="menu"><button data-act="desktop">${icon('hex')}Übersicht und Auffälligkeiten</button><hr>
    ${Object.values(T).map((t) => `<button data-act="open" data-t="${t.id}">${icon(t.icon)}${esc(t.title)}</button>`).join('')}
    ${D.later.map((l) => `<button disabled>${icon(l.icon)}${esc(l.title)} (später)</button>`).join('')}<hr><button data-act="how">${icon('info')}So geht’s</button></div>`;
  m.querySelector('button').focus();
}
const colorOfGroup = (g) => hex6(T[cur].rows.find((r) => r.group === g)?.color);
function gtabs() {
  const groups = groupsIn(cur), el = $('#gtabs');
  el.hidden = groups.length < 2 || groups.length > 7;
  el.innerHTML = el.hidden ? '' : ['', ...groups].map((g) => `<button class="tab" role="tab" aria-selected="${ui.tab === g}" data-act="gtab" data-g="${esc(g)}">${g ? sw(colorOfGroup(g)) + esc(g) : 'Alle'}</button>`).join('');
}
const box = (kind) => `<span class="box ${kind}" role="img" aria-label="${kind === 'ja' ? 'ja' : kind === 'nein' ? 'nein' : 'ungeprüft'}">${kind === 'ja' ? '✓' : kind === 'nein' ? '✕' : '?'}</span>`;
const hasGaps = () => T[cur].rows.some((r) => Object.values(r.c).includes('ungeprüft'));
function toolbar() {
  $('#handline').textContent = T[cur].stand ?? '';
  $('#toolbar').innerHTML = `<input type="search" id="q" placeholder="Suchen …" aria-label="In ${esc(T[cur].title)} suchen" value="${esc(ui.q)}">
    <label class="check"><input type="checkbox" id="only" ${ui.only ? 'checked' : ''}>Nur Geändertes</label>
    ${T[cur].transpose ? `<label class="check"><input type="checkbox" id="diff" ${ui.diff ? 'checked' : ''}>Nur Unterschiede</label><span class="small legend"><span><span class="oddkey"></span>weicht von den anderen ab</span></span>` : ''}
    ${hasGaps() ? `<label class="check"><input type="checkbox" id="gaps" ${ui.gaps ? 'checked' : ''}>Nur mit Lücken</label>` : ''}
    <span class="small" id="hits"></span>
    ${T[cur].cols.some((c) => c.type === 'yn') ? `<span class="legend small"><span>${box('ja')}ja</span><span>${box('nein')}nein</span><span>${box('unk')}ungeprüft</span></span>` : ''}
    <span class="small hide-s" title="${esc(T[cur].note ?? '')}">Name anklicken: alles dazu.${T[cur].cols.some((c) => c.edit) ? ' Wert anklicken: ändern.' : ''}</span>`;
}
const plain = (v) => Array.isArray(v) ? v.map((s) => typeof s === 'string' ? s : s.t).join('') : v ?? '';
const badRow = (r) => Object.values(r.c).some((v) => Array.isArray(v) && v.some((s) => s.bad));
function visibleRows() {
  const t = T[cur], q = ui.q.trim().toLowerCase(), keys = [t.nameKey, ...t.cols.map((c) => c.k)];
  let rows = t.rows.filter((r) => (!ui.tab || r.group === ui.tab || r.always)
    && (!q || [...keys.map((k) => plain(eff(cur, r, k))), r.group ?? ''].some((v) => String(v).toLowerCase().includes(q)))
    && (!ui.only || keys.some((k) => isChanged(cur, r.id, k)))
    && (!ui.gaps || Object.values(r.c).includes('ungeprüft')));
  if (ui.sort) rows = [...rows].sort((a, b) => {
    const x = eff(cur, a, ui.sort), y = eff(cur, b, ui.sort);
    if (x == null || y == null) return (x == null) - (y == null);
    return ui.dir * (typeof x === 'number' && typeof y === 'number' ? x - y : String(plain(x)).localeCompare(String(plain(y)), 'de', { numeric: true }));
  });
  return rows;
}
const columns = (rows) => T[cur].cols.filter((c) => inGrid(c) && (!c.sparse || rows.some((r) => eff(cur, r, c.k) != null || isChanged(cur, r.id, c.k))));
const fmt = (c, v) => v == null || v === '' ? '–' : typeof v === 'number' ? nf(v) : String(plain(v));
const ynKind = (v) => v === 'nein' ? 'nein' : v === 'ungeprüft' || v == null || v === '' ? 'unk' : 'ja';
const ynExtra = (v) => ynKind(v) !== 'ja' || v === 'ja' ? '' : String(v).replace(/^ja[,:]? */, '').split(',')[0];
const roman = { I: 1, II: 2, III: 3 };
function show(c, v) {
  if (c.type === 'yn' && v == null) return '–'; // trifft hier nicht zu
  if (c.type === 'yn') return `${box(ynKind(v))}${ynExtra(v) ? `<span class="extra">${esc(ynExtra(v))}</span>` : ''}`;
  if (c.type === 'tier') return `<span class="pips">${[1, 2, 3].map((i) => `<i class="${i <= roman[v] ? 'on' : ''}"></i>`).join('')}<b>${esc(v)}</b></span>`;
  if (c.type === 'num') return esc(fmt(c, v));
  return `<span class="cut">${esc(fmt(c, v).replace(/\n/g, ' · '))}</span>`;
}
function cell(c, row, max, odd) {
  const v = eff(cur, row, c.k), changed = isChanged(cur, row.id, c.k), old = orig(cur, row, c.k);
  let inner = show(c, v);
  if (changed) inner = c.type === 'yn' ? `<span class="was"><span class="old">${esc(ynKind(old) === 'unk' ? '?' : ynKind(old))}</span>${box(ynKind(v))}</span>` : `<span class="was"><span class="old">${esc(fmt(c, old))} →</span><span class="new cut">${esc(fmt(c, v))}</span></span>`;
  const bar = c.bar && !changed && typeof v === 'number' && max ? `<span class="bar" aria-hidden="true" style="--p:${Math.round(Math.max(5, Math.min(100, v / max * 100)))}%"></span>` : '';
  const type = c.type === 'desc' || c.type === 'long' ? 'text' : c.type;
  const turned = T[cur].transpose;
  const cls = `${type}${changed ? ' changed' : ''}${odd ? ' odd' : ''}${turned && ui.sel === row.id ? ' sel' : ''}`;
  const where = `data-col="${esc(c.k)}"${turned ? ` data-row="${esc(row.id)}"` : ''}`;
  if (turned && !changed && c.type !== 'yn' && c.type !== 'num') inner = `<span class="wrap">${esc(fmt(c, v))}</span>`;
  const tip = type !== 'num' ? ` title="${esc(plain(v))}"` : '';
  if (!c.edit) return `<td class="${cls}" ${where}><div class="cbtn"${tip}>${inner}</div></td>`;
  return `<td class="${cls}" ${where}><button class="cbtn" data-act="cell"${tip} aria-label="${esc(plain(row.c[T[cur].nameKey]))}, ${esc(full(c))}: ${esc(fmt(c, v))}${changed ? `, vorher ${esc(fmt(c, old))}` : ''}">${inner}${bar}</button></td>`;
}
function groupsOf(rows) {
  const keys = [...new Set(T[cur].rows.map((r) => r.group ?? ''))];
  return keys.map((key) => {
    const mine = rows.filter((r) => (r.group ?? '') === key);
    const g = { key, name: key, color: hex6(mine[0]?.color), rows: mine };
    const subs = [...new Set(T[cur].rows.filter((r) => (r.group ?? '') === key).map((r) => r.sub).filter(Boolean))];
    if (subs.length) g.subs = subs.map((s) => ({ key: `${key}/${s}`, name: s, rows: mine.filter((r) => r.sub === s) })).filter((s) => s.rows.length);
    return g;
  }).filter((g) => g.rows.length);
}
function width(c, small) {
  const word = Math.max(...head(c).split(/[\s\u00ad]+/).map((w) => w.length)) * 9 + 34; // das längste Wort passt in den Kopf
  if (c.type === 'num') return Math.max(word, c.label.length > 12 ? 112 : 100);
  if (c.type === 'yn') return Math.max(word, 88);
  if (c.type === 'tier') return 98;
  if (c.type === 'desc' || c.type === 'long') return small ? 240 : 320;
  const len = Math.max(c.label.length, ...T[cur].rows.map((r) => String(plain(r.c[c.k])).length));
  return Math.min(small ? 220 : 280, Math.max(130, len * 8 + 24));
}
/* ---------- Gedrehte Tabelle: Zeilen der Daten stehen als Spalten nebeneinander ---------- */
const same = (a, b) => String(plain(a) ?? '') === String(plain(b) ?? '');
function differs(t, c) {
  // Markiert wird, was vom häufigsten Wert abweicht; gibt es keinen häufigsten, sind alle verschieden.
  const vals = t.rows.map((r) => String(plain(eff(cur, r, c.k)) ?? ''));
  const count = vals.reduce((m, v) => m.set(v, (m.get(v) ?? 0) + 1), new Map());
  const top = Math.max(...count.values()), modes = [...count].filter(([, n]) => n === top);
  const prose = c.type === 'long' || c.type === 'text'; // Fließtexte sind ohnehin je Fraktion anders: nicht einfärben
  return { all: count.size === 1, odd: vals.map((v) => count.size > 1 && !(modes.length === 1 && v === modes[0][0]) && !(prose && modes.length !== 1)) };
}
function transposed() {
  const t = T[cur], small = narrow.matches, q = ui.q.trim().toLowerCase();
  const labelW = small ? 132 : innerWidth < 1300 ? 176 : 232, colW = small ? 168 : innerWidth < 1300 ? 152 : 190;
  const props = t.cols.filter((c) => (!q || [full(c), ...t.rows.map((r) => plain(eff(cur, r, c.k)))].some((v) => String(v ?? '').toLowerCase().includes(q)))
    && (!ui.only || t.rows.some((r) => isChanged(cur, r.id, c.k))) && (!ui.diff || !differs(t, c).all));
  const head = `<th scope="col"><div class="corner">Eigenschaft</div></th>` + t.rows.map((r) => {
    const color = hex6(r.color) ?? '#c6c5c1';
    return `<th scope="col" data-row="${esc(r.id)}" class="${ui.sel === r.id ? 'sel' : ''}" style="--gc:${color};--gt:${inkOn(color)}"><button class="fbtn" data-act="row">${esc(plain(r.c[t.nameKey]))}</button></th>`;
  }).join('') + '<th aria-hidden="true"></th>';
  const line = (c) => {
    const d = differs(t, c);
    return `<tr data-prop="${esc(c.k)}" class="${d.all ? 'alike' : ''}"><th scope="row" title="${esc(c.help ?? '')}"><div class="plabel">${esc(full(c))}</div></th>${t.rows.map((r, i) => cell(c, r, 0, d.odd[i])).join('')}<td></td></tr>`;
  };
  const span = t.rows.length + 2;
  const body = Object.entries(t.sections).map(([name, keys]) => {
    const mine = keys.map((k) => props.find((c) => c.k === k)).filter(Boolean);
    if (!mine.length) return '';
    const shut = ui.closed.has(name) && !q;
    return `<tr class="grp"><th colspan="${span}" scope="colgroup"><button data-act="group" data-g="${esc(name)}" aria-expanded="${!shut}"><span class="pm" aria-hidden="true">${shut ? '+' : '−'}</span>${esc(name)}<small>${mine.length}</small></button></th></tr>${shut ? '' : mine.map(line).join('')}`;
  }).join('');
  $('#grid').innerHTML = `<table class="turned" style="min-width:${labelW + colW * t.rows.length}px"><colgroup><col style="width:${labelW}px">${t.rows.map(() => `<col style="width:${colW}px">`).join('')}<col></colgroup>
    <thead><tr>${head}</tr></thead><tbody>${body || `<tr><td colspan="${span}"><div class="cbtn">Nichts gefunden. Suche oder Filter ändern.</div></td></tr>`}</tbody></table>`;
  $('#hits').textContent = `${props.length} von ${t.cols.length} Eigenschaften`;
}
const tdOf = (r, k) => T[cur].transpose
  ? $(`#grid tr[data-prop="${CSS.escape(k)}"] td[data-row="${CSS.escape(String(r))}"]`)
  : trOf(r)?.querySelector(`[data-col="${CSS.escape(k)}"]`);
const rowIdOf = (el) => el.closest('[data-row]')?.dataset.row;
function grid() {
  if (T[cur].broken) { $('#grid').innerHTML = `<p class="empty" style="padding:16px">${esc(T[cur].broken)}</p>`; return; }
  if (T[cur].transpose) return transposed();
  const t = T[cur], rows = visibleRows(), cols = columns(rows), small = narrow.matches;
  const longest = Math.max(...t.rows.map((r) => String(plain(r.c[t.nameKey])).length));
  const nameW = small ? 138 : Math.min(264, Math.max(200, longest * 9 + 60));
  const max = Object.fromEntries(cols.filter((c) => c.bar).map((c) => [c.k, Math.max(...t.rows.map((r) => Number(eff(cur, r, c.k)) || 0))]));
  const th = (k, text, cls, help) => `<th scope="col" ${ui.sort === k ? `aria-sort="${ui.dir > 0 ? 'ascending' : 'descending'}"` : ''}><button class="hbtn ${cls}" data-act="sort" data-col="${esc(k)}" ${help ? `title="${esc(help)}" aria-description="${esc(help)}"` : ''}><span>${esc(text)}</span><i aria-hidden="true">${ui.sort === k ? (ui.dir > 0 ? '▲' : '▼') : '↕'}</i></button></th>`;
  const headHtml = th(t.nameKey, t.nameLabel, '', '') + cols.map((c) => th(c.k, head(c), c.type === 'num' ? 'num' : c.type === 'yn' ? 'mid' : '', c.help)).join('') + '<th aria-hidden="true"></th>';
  let n = 0;
  const line = (r) => {
    const name = String(plain(r.c[t.nameKey]));
    return `<tr data-row="${esc(r.id)}" class="${n++ % 2 ? 'alt' : ''}${ui.sel === r.id ? ' sel' : ''}">
    <th scope="row" data-col="${esc(t.nameKey)}" style="--fc:${hex6(r.color) ?? '#c6c5c1'}"><button class="rowbtn" data-act="row" title="${esc(r.group ? `${name} · ${r.group}` : name)}"><span class="nm" lang="de">${esc(name)}</span>${badRow(r) ? '<span class="tag" title="Text und Spiel stimmen nicht überein">≠</span>' : r.draft ? '<span class="tag wiki" title="nur in der Kommandozentrale, nicht kaufbar">Wiki</span>' : ''}</button></th>
    ${cols.map((c) => cell(c, r, max[c.k])).join('')}<td></td></tr>`;
  };
  const span = cols.length + 2;
  const headRow = (g, sub) => {
    const shut = ui.closed.has(g.key) && !ui.q;
    const color = !sub && g.color;
    return `<tr class="grp${sub ? ' sub' : ''}"><th colspan="${span}" scope="colgroup" ${color ? `style="--gc:${color};--gt:${inkOn(color)}"` : ''}><button data-act="group" data-g="${esc(g.key)}" aria-expanded="${!shut}"><span class="pm" aria-hidden="true">${shut ? '+' : '−'}</span>${esc(g.name)}<small>${g.rows.length}</small></button></th></tr>`;
  };
  const body = groupsOf(rows).map((g) => {
    if (!g.name) return g.rows.map(line).join('');
    if (ui.closed.has(g.key) && !ui.q) return headRow(g);
    if (!g.subs) return headRow(g) + g.rows.map(line).join('');
    return headRow(g) + g.rows.filter((r) => !r.sub).map(line).join('') + g.subs.map((s) => headRow(s, true) + (ui.closed.has(s.key) && !ui.q ? '' : s.rows.map(line).join(''))).join('');
  }).join('');
  const total = nameW + cols.reduce((s, c) => s + width(c, small), 0);
  $('#grid').innerHTML = `<table style="min-width:${total}px"><colgroup><col style="width:${nameW}px">${cols.map((c) => `<col style="width:${width(c, small)}px">`).join('')}<col></colgroup>
    <thead><tr>${headHtml}</tr></thead><tbody>${body || `<tr><td colspan="${span}"><div class="cbtn">Nichts gefunden. Suche oder Filter ändern.</div></td></tr>`}</tbody></table>`;
  $('#hits').textContent = `${rows.length} von ${t.rows.length} ${t.noun}`;
}
function regrid() {
  const g = $('#grid'), top = g.scrollTop, left = g.scrollLeft;
  grid();
  g.scrollTo(left, top);
}

/* ---------- Eigenschaften ---------- */
const rowOf = (id) => T[cur].rows.find((r) => String(r.id) === String(id));
const colOf = (k) => T[cur].cols.find((c) => c.k === k);
const trOf = (id) => $(`#grid tr[data-row="${CSS.escape(String(id))}"]`);
function select(id, reveal = true) {
  ui.sel = id;
  for (const el of document.querySelectorAll('#grid tbody [data-row], #grid thead th[data-row]')) el.classList.toggle('sel', el.dataset.row === String(id));
  pane(); menubar();
  if (!reveal || id == null) return;
  if (T[cur].transpose) return $(`#grid thead th[data-row="${CSS.escape(String(id))}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  const tr = trOf(id);
  if (!tr) return;
  const g = $('#grid'), a = tr.getBoundingClientRect(), b = g.getBoundingClientRect();
  const low = narrow.matches ? $('#pane').getBoundingClientRect().top : b.bottom - 18;
  if (a.bottom > low) g.scrollTop += a.bottom - low;
  else if (a.top < b.top + 52) g.scrollTop -= b.top + 52 - a.top;
}
const rich = (d) => Array.isArray(d) ? d.map((s) => typeof s === 'string' ? esc(s) : `<button class="var ${s.bad ? 'bad' : ''}" data-act="var" data-v="${esc(s.v)}" data-said="${esc(s.t)}" aria-label="${esc(s.t)}: ${s.bad ? 'weicht vom Spiel ab, ' : ''}erklären">${esc(s.t)}</button>`).join('') : esc(d);
function peers(row) { return row.similar ? T[cur].rows.filter((r) => r.similar?.key === row.similar.key && !r.similar.skip) : []; }
function average(row, c) {
  if (c.type !== 'num' || eff(cur, row, c.k) == null) return '';
  const set = peers(row).filter((u) => typeof eff(cur, u, c.k) === 'number');
  if (set.length < 3) return '';
  const a = set.reduce((s, u) => s + eff(cur, u, c.k), 0) / set.length;
  return `Ø ${nf(a >= 100 ? Math.round(a) : Math.round(a * 10) / 10)}`;
}
function field(row, c) {
  const v = eff(cur, row, c.k), changed = isChanged(cur, row.id, c.k), id = `f-${c.k}`;
  const attrs = `id="${esc(id)}" data-field="${esc(c.k)}"`;
  const input = c.type === 'yn' && typeof v === 'string' && ['ja', 'nein', 'ungeprüft'].includes(v)
    ? `<select ${attrs}>${['ja', 'nein', 'ungeprüft'].map((o) => `<option ${o === v ? 'selected' : ''}>${o}</option>`).join('')}</select>`
    : `<input ${attrs} value="${esc(v == null ? '' : typeof v === 'number' ? String(v).replace('.', ',') : plain(v))}" ${c.type === 'num' ? 'inputmode="decimal"' : ''}>`;
  const avg = average(row, c);
  const hint = changed ? `<span class="hint chg">${esc(fmt(c, orig(cur, row, c.k)))} → ${esc(fmt(c, v))}</span>` : avg ? `<span class="hint">Vergleich: ${avg}</span>` : '';
  return `<div data-prop="${esc(c.k)}" class="field${changed ? ' changed' : ''}${c.type === 'text' || String(v ?? '').length > 11 ? ' wide' : ''}"><label for="${esc(id)}" ${c.help ? `title="${esc(c.help)}"` : ''}>${esc(full(c))}</label>${input}${hint}</div>`;
}
function pane() {
  const p = $('#pane'), row = cur && ui.sel != null && rowOf(ui.sel);
  p.hidden = !row;
  if (!row) return;
  const t = T[cur], scroll = p.querySelector('.props')?.scrollTop ?? 0, same = p.dataset.row === `${cur}|${row.id}`;
  p.dataset.row = `${cur}|${row.id}`;
  const skip = (c) => (eff(cur, row, c.k) == null || eff(cur, row, c.k) === '') && !isChanged(cur, row.id, c.k);
  const long = t.cols.filter((c) => (c.type === 'long' || c.type === 'desc') && plain(eff(cur, row, c.k)) !== '');
  const fields = t.cols.filter((c) => c.edit && c.type !== 'long' && !skip(c));
  const facts = t.cols.filter((c) => !c.edit && !['long', 'desc', 'tier'].includes(c.type) && !skip(c) && eff(cur, row, c.k) !== row.group);
  const code = [].concat(row.code ?? []);
  const anyAvg = fields.some((c) => average(row, c));
  p.innerHTML = `<div class="titlebar"><h2 id="pane-title">Eigenschaften</h2><button class="wb" data-act="pane-close" aria-label="Eigenschaften schließen">✕</button></div>
    <div class="props">
      <div class="who">${sw(row.color)}<div><h3 lang="de">${esc(plain(row.c[t.nameKey]))}</h3><p class="small">${esc(row.meta ?? row.group ?? t.title)}${row.draft ? ' · nur in der Kommandozentrale, nicht kaufbar' : ''}</p></div></div>
      ${long.map((c) => `<div data-prop="${esc(c.k)}">${long.length > 1 ? `<h4>${esc(full(c))}</h4>` : ''}<div class="ptext">${rich(eff(cur, row, c.k))}</div></div>`).join('')}
      ${facts.length ? `<dl class="kv">${facts.map((c) => `<dt data-prop="${esc(c.k)}" title="${esc(c.help ?? '')}">${esc(full(c))}</dt><dd>${c.type === 'yn' ? `${box(ynKind(eff(cur, row, c.k)))} ${esc(plain(eff(cur, row, c.k)))}` : esc(fmt(c, eff(cur, row, c.k)))}</dd>`).join('')}</dl>` : ''}
      ${fields.length ? `<fieldset><legend>Werte ändern</legend>${fields.map((c) => field(row, c)).join('')}</fieldset>` : ''}
      ${anyAvg ? `<p class="small">Ø = Durchschnitt aller ${peers(row).length} ${esc(row.similar.label)}.</p>` : ''}
      ${t.note ? `<p class="small">${esc(t.note)}</p>` : ''}
      ${code.length ? `<details><summary>Woher kommt das? (Code)</summary>${code.map((x) => `<code>${esc(x)}</code>`).join('<br>')}</details>` : ''}
    </div>`;
  if (same) p.querySelector('.props').scrollTop = scroll;
}

const focusRow = (id) => $(`#grid [data-row="${CSS.escape(String(id))}"] [data-act="row"]`)?.focus({ preventScroll: true });

/* ---------- Ändern ---------- */
function setValue(row, c, raw) {
  const v = eff(cur, row, c.k);
  let nv = String(raw).trim(), bad = false;
  if (c.type === 'num') {
    const t = nv.replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.');
    nv = t === '' ? null : Number(t);
    if (nv !== null && (!Number.isFinite(nv) || nv < 0)) { bad = true; nv = v; }
  } else if (nv === '' || nv === String(plain(v))) nv = v;
  if (bad) message = `„${raw}“ ist keine Zahl. Der alte Wert bleibt.`;
  if (nv === v) return;
  message = ''; delete S.undo;
  const k = ck(cur, row.id, c.k);
  if (nv === base(cur, row, c.k)) delete S.pending[k]; else S.pending[k] = nv;
  persist();
}
function startEdit(td) {
  const id = rowIdOf(td), key = td.dataset.col;
  if (editing) editing(true, false);
  const row = rowOf(id), c = colOf(key);
  if (!row || !c?.edit) return;
  td = tdOf(id, key); // nach einem Neuaufbau ist die Zelle eine neue
  const v = eff(cur, row, c.k);
  let el;
  if (c.type === 'yn' && ['ja', 'nein', 'ungeprüft'].includes(v)) {
    el = document.createElement('select');
    for (const o of ['ja', 'nein', 'ungeprüft']) el.add(new Option(o, o, false, o === v));
  } else {
    el = document.createElement('input');
    el.value = v == null ? '' : typeof v === 'number' ? String(v).replace('.', ',') : plain(v);
    if (c.type === 'num') el.inputMode = 'decimal';
  }
  el.setAttribute('aria-label', `${plain(row.c[T[cur].nameKey])}, ${full(c)}, neuer Wert`);
  let finished = false;
  const done = (save, focus) => {
    if (finished) return;
    finished = true; editing = null;
    if (save) setValue(row, c, el.value);
    regrid(); pane(); bars(); menubar();
    if (focus) tdOf(id, key)?.querySelector('button')?.focus({ preventScroll: true });
  };
  editing = done;
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); done(true, true); }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(false, true); }
  });
  el.addEventListener('blur', () => { if (el.isConnected) done(true, false); });
  if (el.tagName === 'SELECT') el.addEventListener('change', () => done(true, true));
  td.replaceChildren(el);
  el.focus({ preventScroll: true });
  el.select?.();
}

/* ---------- Variablen und Hinweisfenster ---------- */
function dialog(title, html) {
  $('#vw-title').textContent = title;
  $('#vw-body').innerHTML = html;
  if (!$('#vw').open) $('#vw').showModal();
}
function openVar(id, said) {
  const v = D.vars[id], val = `${nf(v.game)}${v.unit}`;
  const textNum = said ? Number(said.replace(/[^\d,.]/g, '').replace(/\./g, '').replace(',', '.')) : v.game;
  const bad = textNum !== v.game;
  dialog(v.title, `<p>${esc(v.meaning)}</p>
    <div><p>Im Spiel gilt</p><p class="big">${val}</p><p class="small">Erklärtext: Stand vom 22.12.2026. Die Zahlen sind aktuell.</p>${bad ? `<p class="warn">Im Text steht „${esc(said)}“. Das stimmt nicht überein.</p>` : said ? '<p class="note">Text und Spiel stimmen überein.</p>' : ''}</div>
    <div><h3>So entsteht der Wert</h3><ul class="steps">${v.steps.map(([a, b]) => `<li><span>${esc(a)}</span><span>${esc(b)}</span></li>`).join('')}</ul></div>
    <div class="uses"><h3>Kommt auch hier vor</h3>${v.uses.map((u) => `<button class="btn" data-act="jump" data-t="${u.table}" data-r="${u.row}" data-c="${u.col}">${esc(u.label)}</button>`).join('') || '<p>Sonst nirgends.</p>'}</div>
    <details><summary>Stelle im Code</summary>${v.code.map((c) => `<code>${esc(c)}</code>`).join('<br>')}</details>`);
}
const how = () => dialog('So geht’s', `<div class="how">${icon('info')}<ul>
  <li><b>Name anklicken</b> zeigt alles dazu: Beschreibung und Werte.</li>
  <li><b>Wert anklicken</b> ändert ihn. Enter bestätigt, Esc bricht ab. Am Handy: Zeile antippen und unten ändern.</li>
  <li><b>Spaltenkopf anklicken</b> sortiert. Maus darauf halten erklärt die Spalte.</li>
  <li><b>Unterstrichene Zahlen</b> im Text erklären, woher der Wert kommt. Rot mit ≠ heißt: Text und Spiel widersprechen sich.</li>
  <li><b>Übernehmen</b> merkt die Werte nur in diesem Browser. Das Spiel bleibt, wie es ist.</li></ul></div>
  <button class="btn main" data-act="close-var" style="justify-self:center;min-width:110px">OK</button>`);
function jump(t, r, c) {
  if ($('#vw').open) $('#vw').close();
  if (cur === t) Object.assign(ui, { q: '', tab: '', only: false, gaps: false });
  openTable(t);
  const row = rowOf(r);
  if (!row) return;
  ui.closed.delete(row.group); ui.closed.delete(`${row.group}/${row.sub}`);
  if (T[t].transpose) ui.closed.clear();
  grid(); select(row.id, false);
  const turned = T[t].transpose;
  // Spalten, die nur in den Eigenschaften stehen: Zeile markieren und das Feld dort hervorheben
  const td = (c && tdOf(row.id, c)) || (turned ? $(`#grid thead th[data-row="${CSS.escape(String(row.id))}"]`) : trOf(row.id).firstElementChild);
  td.closest('tr').classList.add('flash');
  td.classList.add('target');
  select(row.id);
  td.scrollIntoView({ block: 'center', inline: 'center' });
  const inPane = c && !tdOf(row.id, c) && $(`#pane [data-prop="${CSS.escape(c)}"]`);
  if (inPane) { inPane.classList.add('target'); inPane.scrollIntoView({ block: 'center' }); }
}

/* ---------- Ereignisse ---------- */
document.addEventListener('click', (e) => {
  if (!e.target.closest('#startmenu,#start')) startMenu(false);
  if (openMenu && !e.target.closest('#menubar')) { openMenu = null; menubar(); }
  const b = e.target.closest('[data-act]');
  if (!b) { const el = e.target.closest('#grid [data-row]'); if (el && !e.target.closest('input,select')) select(rowOf(el.dataset.row).id); return; }
  const a = b.dataset.act, d = b.dataset;
  if (editing && a !== 'cell' && b.closest('.status,.menubar,#taskbar')) editing(true, false);
  if (b.closest('.menu') && a !== 'menu') { openMenu = null; menubar(); startMenu(false); }
  if (a === 'tab') { findTab = d.c; allFinds = false; home(); }
  else if (a === 'more') { allFinds = !allFinds; home(); }
  else if (a === 'build') { S.marks[d.id] = { kind: 'build' }; persist(); home(); }
  else if (a === 'intent') { reasonFor = d.id; home(); $('.reason input').focus(); }
  else if (a === 'intent-cancel') { reasonFor = null; home(); }
  else if (a === 'unmark') { delete S.marks[d.id]; persist(); home(); }
  else if (a === 'start') startMenu($('#startmenu').hidden);
  else if (a === 'menu') { openMenu = openMenu === d.m ? null : d.m; menubar(); }
  else if (a === 'open') openTable(d.t);
  else if (a === 'desktop') { if (cur && !minimized) hideTable(false); scrollTo(0, 0); }
  else if (a === 'task') { if (minimized) openTable(cur); else hideTable(false); }
  else if (a === 'minimize') hideTable(false);
  else if (a === 'close-table') hideTable(true);
  else if (a === 'close-var') $('#vw').close();
  else if (a === 'how') how();
  else if (a === 'jump') jump(d.t, d.r, d.c);
  else if (a === 'var') openVar(d.v, d.said);
  else if (a === 'gtab') { ui.tab = d.g; gtabs(); grid(); $('#grid').scrollTop = 0; }
  else if (a === 'group') { if (!ui.closed.delete(d.g)) ui.closed.add(d.g); regrid(); $(`#grid [data-g="${CSS.escape(d.g)}"]`)?.focus({ preventScroll: true }); }
  else if (a === 'open-all') { ui.closed.clear(); regrid(); }
  else if (a === 'close-all') { for (const k of allKeys()) ui.closed.add(k); regrid(); $('#grid').scrollTop = 0; }
  else if (a === 'unsort') { ui.sort = null; regrid(); menubar(); }
  else if (a === 'pane-close') { const id = ui.sel; select(null); focusRow(id); }
  else if (a === 'sort') { ui.dir = ui.sort === d.col ? -ui.dir : 1; ui.sort = d.col; regrid(); menubar(); $(`#grid thead [data-col="${CSS.escape(d.col)}"]`).focus({ preventScroll: true }); }
  else if (a === 'row') select(rowOf(rowIdOf(b)).id);
  else if (a === 'cell') {
    // Am Rechner: Klick auf einen Wert ändert ihn sofort; die Eigenschaften öffnet der Name (nichts verschiebt sich unter dem Zeiger).
    // Am Handy öffnet der Klick die Eigenschaften, geändert wird unten.
    const td = b.parentElement, row = rowOf(rowIdOf(td));
    if (narrow.matches && e.detail !== 0) select(row.id);
    else { if (ui.sel != null) select(row.id, false); startEdit(td); }
  } else if (a === 'apply' || a === 'discard') {
    const n = nChanges();
    if (!n) return;
    S.undo = { pending: { ...S.pending }, saved: { ...S.saved } };
    if (a === 'apply') Object.assign(S.saved, S.pending);
    S.pending = {};
    message = a === 'apply' ? `${n} gemerkt, nur in diesem Browser. Das Spiel ist unverändert.` : `${n} verworfen.`;
    persist(); refresh();
  } else if (a === 'undo' || a === 'reset') {
    if (a === 'undo') { if (!S.undo) return; Object.assign(S, S.undo); delete S.undo; message = ''; } else { S.undo = { pending: {}, saved: { ...S.saved } }; S.saved = {}; message = 'Gemerkte Werte gelöscht.'; }
    persist(); refresh();
  }
});
function refresh() { bars(); if (cur && !minimized) { regrid(); pane(); menubar(); } }
// Die Leiste nimmt dem offenen Feld nicht den Fokus, sonst würde sie unter dem Mauszeiger neu gebaut.
document.addEventListener('mousedown', (e) => { if (editing && e.target.closest('.status [data-act]')) e.preventDefault(); });
document.addEventListener('submit', (e) => {
  e.preventDefault();
  const why = e.target.elements.why.value.trim();
  if (!why) return;
  S.marks[e.target.dataset.id] = { kind: 'intent', reason: why };
  reasonFor = null; persist(); home();
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'q') { ui.q = e.target.value; grid(); }
  if (e.target.id === 'only') { ui.only = e.target.checked; grid(); }
  if (e.target.id === 'gaps') { ui.gaps = e.target.checked; grid(); }
  if (e.target.id === 'diff') { ui.diff = e.target.checked; grid(); }
});
document.addEventListener('change', (e) => {
  const k = e.target.dataset?.field;
  if (!k || !e.target.isConnected) return;
  setValue(rowOf(ui.sel), colOf(k), e.target.value);
  // erst nach dem Fokuswechsel neu bauen, damit Tab zum nächsten Feld führt
  setTimeout(() => {
    const next = document.activeElement?.id;
    regrid(); pane(); bars(); menubar();
    if (next) document.getElementById(next)?.focus({ preventScroll: true });
  });
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.dataset?.field && e.target.tagName === 'INPUT') { e.preventDefault(); e.target.dispatchEvent(new Event('change', { bubbles: true })); return; }
  if (e.key === 'F2' && e.target.closest('td[data-col]')) { startEdit(e.target.closest('td')); return; }
  if (e.key !== 'Escape' || e.defaultPrevented || $('#vw').open) return;
  e.preventDefault();
  if (!$('#startmenu').hidden) { startMenu(false); $('#start').focus(); }
  else if (openMenu) { openMenu = null; menubar(); }
  else if ($('#tw').hidden) return;
  else if (ui.sel != null) { const id = ui.sel; select(null); focusRow(id); }
  else hideTable(true);
});
narrow.addEventListener('change', () => { if (cur && !minimized) regrid(); });

for (const el of document.querySelectorAll('[data-icon]')) el.outerHTML = icon(el.dataset.icon);
const tick = () => { $('#clock').textContent = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }); };
setInterval(tick, 10000); tick();
home(); bars();
}

import { build } from './regelwerk-data.js';

const el = (id) => document.getElementById(id);
const time = (d) => d.toLocaleTimeString('de-DE');
/** Laufende VERSION, dieselbe Quelle wie die Anzeige im Spielmenü (/api/me). */
const serverVersion = async () => {
  const r = await fetch('/api/me', { cache: 'no-store' });
  if (!r.ok) throw new Error(`/api/me: ${r.status}`);
  const v = (await r.json()).version;
  if (!v) throw new Error('/api/me ohne version');
  return v;
};
// Die Spieldateien liefert der Server mit "max-age=0, must-revalidate": der Browser fragt jedes Mal nach, auch bei import().
const fileText = async (url) => {
  const r = await fetch(url, { cache: 'no-cache' });
  // .html-Adressen leitet der Server auf die Adresse ohne Endung um; eine Umleitung zur Anmeldung zählt nicht als gelesen.
  if (!r.ok || new URL(r.url).pathname.startsWith('/api/')) throw new Error(`${url}: ${r.status}`);
  return r.text();
};
let loaded = null, mixed = false, snapshot = null, checking = false;
function fresh(state, text) {
  const reload = state === 'old';
  el('fresh').dataset.state = state;
  el('fresh-text').textContent = text;
  el('reload').hidden = !reload;
  el('alarm').hidden = !reload;
  el('alarm-text').textContent = reload ? text : '';
}
async function check() {
  if (checking || !snapshot) return;
  checking = true;
  fresh('wait', 'Wird geprüft …');
  try {
    const now = await serverVersion();
    if (loaded == null) throw new Error('Version beim Laden unbekannt');
    if (now > loaded) fresh('old', `Es gibt eine neuere Version (${now}).`);
    else if (now !== loaded) fresh('old', `Auf der Staging-Seite läuft jetzt Version ${now}.`);
    else if (mixed) fresh('old', 'Während des Lesens wurde neu veröffentlicht.');
    else {
      const same = await Promise.all([...snapshot].map(async ([url, was]) => (await fileText(url)) === was));
      if (same.every(Boolean)) fresh('ok', `Aktuell: gleicher Stand wie die Staging-Seite (geprüft um ${time(new Date())} Uhr).`);
      else fresh('old', 'Seit dem Lesen wurden Spieldateien geändert (gleiche Versionsnummer).');
    }
  } catch (e) {
    console.warn(e);
    fresh('unknown', 'Konnte nicht prüfen, ob der Stand aktuell ist.');
  }
  checking = false;
}
el('title').textContent = document.title;
el('reload').onclick = el('alarm-reload').onclick = () => location.reload();
(async () => {
  const before = await serverVersion().catch(() => null);
  const data = await build({ text: (f) => fileText(`/${f}`), load: (f) => import(`/${f}`) });
  const at = new Date();
  const after = await serverVersion().catch(() => null);
  loaded = before ?? after;
  mixed = before != null && after != null && before !== after;
  el('ver').textContent = loaded ? `v${loaded}` : '?';
  el('stand').textContent = `Ausgelesen am ${at.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })} um ${time(at)} Uhr. Übernehmen merkt sich die Werte nur in deinem Browser, gemeinsames Speichern kommt als Nächstes.`;
  start(data);
  // Merken, was gelesen wurde (auch die importierten Module samt deren Importen), um später vergleichen zu können.
  const urls = [...new Set(performance.getEntriesByType('resource').map((e) => e.name))].filter((n) => { const x = new URL(n); return x.origin === location.origin && !x.pathname.startsWith('/api/') && /\.(js|json)$/.test(x.pathname); });
  try { snapshot = new Map(await Promise.all(urls.map(async (n) => [n, await fileText(n)]))); } catch (e) { console.warn(e); fresh('unknown', 'Konnte nicht prüfen, ob der Stand aktuell ist.'); return; }
  await check();
})().catch((e) => { console.error(e); el('stand').textContent = 'Die Werte konnten nicht gelesen werden. Bitte neu laden; bleibt es dabei, sag Ben Bescheid.'; fresh('unknown', 'Konnte nicht prüfen.'); });
addEventListener('focus', check);
addEventListener('pageshow', (e) => { if (e.persisted) check(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });

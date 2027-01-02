// The "Auswertung" tab of the admin page: draws the answer of GET /api/admin/balance (docs/packages/auswertung-seite.md).
// Everything that builds HTML is a pure function (test/admin-balance.test.ts); init() is the only part that touches the page.
import { nodesOf, researchOpen } from './research-tree.js';
import { fortCards } from './rt-cards.js';
import { STAR } from './research-star.js';

const RESEARCH = Object.fromEntries(nodesOf(null).map((n) => [n.k, n.nm[0]]));
const STRANDS = Object.fromEntries(STAR.list.map((s) => [s.key, s.de]));
export const BUILD = { oil: 'Ölbohrturm', chip: 'Chipfabrik', lab: 'Forschungszentrum', sat: 'Satellitenstation', meth: 'Drogenlabor', fact: 'Waffenfabrik', air: 'Flugplatz', worker: 'Arbeiter', workerup: 'Arbeiter verbessert', tier2: 'Stufe 2', tier3: 'Stufe 3', tier4: 'Stufe 4', lvl2: 'Karte auf Stufe 2', lvl3: 'Karte auf Stufe 3' };
export const POWER = { strike: 'Luftschlag', nuke: 'Atombombe', gunship: 'Gunship', emp: 'EMP', para: 'Fallschirmabwurf', recon: 'Radaraufklärung', drive: 'Drive-by-Überfall', mines: 'Minenfeld', trench: 'Brandgraben' };
/** The game modes of the filter (`mode` of the request); a new one the server knows is one more line here. */
export const MODES = [['alt', 'Classic'], ['classic', 'Endless Spawn'], ['duo', '2 gegen 2'], ['tug', 'Tauziehen']];
export const TYPE = { faction: 'Fraktion', unit: 'Einheit', research: 'Forschung', star: 'Forschungsstern', building: 'Gebäude', power: 'Sonderschlag', loadout: 'Loadout' };
export const TABS = [['faction', 'Fraktionen', 'factions'], ['unit', 'Einheiten', 'units'], ['research', 'Forschung', 'research'], ['star', 'Forschungsstern', 'star'], ['building', 'Gebäude', 'buildings'], ['power', 'Sonderschläge', 'powers'], ['loadout', 'Loadout', 'loadouts']];
const VERDICT = { strong: '▲ zu stark', weak: '▼ zu schwach', even: '● im Rahmen', unused: '○ spielt keiner', unclear: 'noch nicht aussagekräftig' };
const FORTS = new Set(fortCards(true));
const RANK = { strong: 0, weak: 0, unused: 1, even: 2, unclear: 3 };

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const num = (n) => Math.round(Number(n) || 0).toLocaleString('de');
const pc = (v) => (v === null || v === undefined ? '–' : Math.round(v * 100) + ' %');
const pc1 = (v) => (v === null || v === undefined ? '–' : (v * 100).toFixed(1).replace('.', ',') + ' %');
const mmss = (s) => (s === null || s === undefined ? '–' : Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0'));

/** German name of a key; an unknown key stays itself. `names` = { card, fac }, the tables of the admin page. */
export function nameOf(type, key, names) {
  if (type === 'faction') return names.fac[key] ?? key;
  if (type === 'unit') return names.card[key] ?? key;
  if (type === 'research') return RESEARCH[key] ?? key;
  if (type === 'star') return STRANDS[key] ?? key;
  if (type === 'building') return BUILD[key] ?? key;
  if (type === 'power') return POWER[key] ?? key;
  const [unit, choice] = String(key).split(':');
  return (names.card[unit] ?? unit) + (choice ? ' · ' + choice : '');
}

/** The query string of a request from the filter state. */
export function queryOf(s, now = Date.now()) {
  const q = new URLSearchParams({ mode: s.mode, skill: s.skill, minN: String(s.minN), kind: s.kind.join(',') });
  if (s.verFrom) q.set('verFrom', String(s.verFrom));
  if (s.days) q.set('days', String(s.days));
  if (s.all) q.set('all', '1');
  if (s.demo) q.set('demo', '1');
  return q.toString();
}

const isTug = (d) => d.filters?.mode === 'tug';
const baseOf = (d) => d.baseline ?? 0.5;
/** The tabs a mode has: Tauziehen knows no factions and no research, and its one special strike is the fire trench.
 *  The research star has a tab only where matches with it are counted (the new Classic). */
export const tabsOf = (d) => (isTug(d) ? TABS.filter(([t]) => t !== 'faction' && t !== 'research' && t !== 'star').map(([t, l, f]) => [t, t === 'power' ? 'Brandgraben' : l, f]) : TABS.filter(([t]) => t !== 'star' || d.star?.length));

/* scale 20 % to 80 %, the line at --mid is what a rate is compared with; values outside sit at the edge (the number beside it is exact).
   A comparison line near or beyond those ends (players winning most matches against the computer) gets the whole 0 % to 100 %. */
let scale = [0.2, 0.8];
const useScale = (d) => { const b = baseOf(d); scale = b < 0.3 || b > 0.7 ? [0, 1] : [0.2, 0.8]; };
const pos = (v) => Math.max(0, Math.min(100, ((v - scale[0]) / (scale[1] - scale[0])) * 100));
export function interval(x) {
  if (x.rate === null || x.rate === undefined) return '<div class="bl-iv bl-empty"></div>';
  const cls = x.verdict === 'strong' ? ' s' : x.verdict === 'weak' ? ' w' : '';
  const title = `${pc(x.rate)}, Spanne ${pc(x.lo)} bis ${pc(x.hi)}, ${num(x.n)} Partien`;
  return `<div class="bl-iv${x.enough ? cls : ' un'}" title="${title}"><i style="left:${pos(x.lo)}%;width:${pos(x.hi) - pos(x.lo)}%"></i><u style="left:${pos(x.rate)}%"></u></div>`;
}

const subOf = (x, names) => (x.type === 'unit' && FORTS.has(x.key) ? 'Befestigung' : TYPE[x.type]) + (x.type !== 'faction' && x.faction ? ' · ' + (names.fac[x.faction] ?? x.faction) : '');

function sumRow(x, names, enough, base = 0.5) {
  return `<div class="bl-row"><div class="bl-nm"><b>${esc(nameOf(x.type, x.key, names))}</b><span>${esc(subOf(x, names))}</span></div>${interval({ ...x, enough, verdict: x.lo > base ? 'strong' : 'weak' })}<div class="bl-v"><b>${pc(x.rate)}</b><span>${num(x.n)} Partien</span></div></div>`;
}
function unusedRow(x, names) {
  return `<div class="bl-row"><div class="bl-nm"><b>${esc(nameOf(x.type, x.key, names))}</b><span>${esc(subOf(x, names))}</span></div><div class="bl-use"><i style="width:${Math.min(100, (x.useRate / 0.05) * 100)}%"></i></div><div class="bl-v"><b>${pc1(x.useRate)}</b><span>in ${num(x.used ?? Math.round(x.useRate * x.eligible))} von ${num(x.eligible)}</span></div></div>`;
}

const allItems = (d) => tabsOf(d).flatMap(([type, , field]) => (d[field] ?? []).map((x) => ({ ...x, type })));

/** The three answers of the first view. `open` = the lists that show everything. */
export function trio(d, names, open = {}) {
  const ref = pc(baseOf(d)), items = allItems(d), unclear = items.filter((x) => !x.enough && x.verdict !== 'unused').length, judged = items.some((x) => x.enough);
  const box = (id, cls, sign, title, hint, list, row) => {
    const shown = open[id] ? list : list.slice(0, 5);
    const none = id === 'unused' ? `Nichts: alles, was mindestens ${num(d.minN)} Gelegenheiten hatte, wird benutzt.`
      : judged ? 'Nichts: keine Spanne liegt ganz ' + (id === 'strong' ? 'über' : 'unter') + ` ${ref}.` : `Noch kein Urteil möglich: keine Quote hat ${num(d.minN)} Partien.`;
    return `<div class="bl-box ${cls}" id="bl-${id}"><h2><span class="bl-big">${sign} ${list.length}</span> ${title} <small>${hint}</small></h2>${shown.length ? shown.map(row).join('') : `<p class="bl-none">${none}</p>`}` +
      (list.length > 5 ? `<button type="button" class="bl-more" data-open="${id}">${open[id] ? 'weniger anzeigen' : 'alle ' + list.length + ' anzeigen ›'}</button>` : '') +
      (id === 'unused' && unclear ? `<p class="bl-none">${num(unclear)} Einträge sind noch nicht aussagekräftig (unter ${num(d.minN)} Partien).</p>` : '') + '</div>';
  };
  const S = d.summary ?? { tooStrong: [], tooWeak: [], unused: [] };
  return `<div class="bl-jump"><button type="button" class="s" data-jump="bl-strong">▲ ${S.tooStrong.length} zu stark</button><button type="button" class="w" data-jump="bl-weak">▼ ${S.tooWeak.length} zu schwach</button><button type="button" class="n" data-jump="bl-unused">○ ${S.unused.length} spielt keiner</button></div><div class="bl-trio">` +
    box('strong', 's', '▲', 'Zu stark', `ganze Spanne über ${ref}`, S.tooStrong, (x) => sumRow(x, names, true, baseOf(d))) +
    box('weak', 'w', '▼', 'Zu schwach', `ganze Spanne unter ${ref}`, S.tooWeak, (x) => sumRow(x, names, true, baseOf(d))) +
    box('unused', 'n', '○', 'Spielt keiner', 'unter 5 % genutzt · voller Balken = 5 %', S.unused, (x) => unusedRow(x, names)) + '</div>';
}

export function sortItems(list, how, names, base = 0.5) {
  const off = (x) => (x.verdict === 'strong' ? x.lo - base : x.verdict === 'weak' ? base - x.hi : 0);
  const use = (x) => x.useRate ?? x.pickRate ?? 0;
  const by = how === 'use' ? (a, b) => use(b) - use(a) : how === 'n' ? (a, b) => b.n - a.n : (a, b) => RANK[a.verdict] - RANK[b.verdict] || off(b) - off(a) || b.n - a.n;
  return [...list].sort((a, b) => by(a, b) || nameOf(a.type, a.key, names).localeCompare(nameOf(b.type, b.key, names), 'de'));
}

function tableRow(x, names, facRate) {
  const fac = x.stages ? x.stages.map(num).join(' · ') : x.type !== 'faction' && x.faction ? (names.fac[x.faction] ?? x.faction) + (facRate[x.faction] === undefined ? '' : ` (${facRate[x.faction]})`) : '–';
  const use = x.useRate ?? x.pickRate;
  const last = x.type === 'faction' ? num(x.mirrors) : x.avgCount === null || x.avgCount === undefined ? '–' : String(x.avgCount).replace('.', ',');
  const when = x.medianSec === null || x.medianSec === undefined ? '' : `Erstmals im Mittel bei Spielminute ${mmss(x.medianSec)}`;
  const usedOf = x.eligible === undefined ? `${num(x.games)} Partien gespielt` : `in ${num(x.used)} von ${num(x.eligible)} Gelegenheiten`;
  const v = x.verdict;
  return `<div class="bl-tr ${v === 'unclear' ? 'un' : ''}" title="${when}"><span class="bl-name"><b>${esc(nameOf(x.type, x.key, names))}</b><span class="bl-phone">${num(x.n)} Partien · ${pc(use)} genutzt${x.stages ? ` · bis Stufe 1/2/3: ${x.stages.map(num).join(' / ')}` : ''}</span></span><span class="bl-x bl-dim">${esc(fac)}</span>${interval(x)}<span class="bl-r">${pc(x.rate)}</span><span class="bl-r bl-x">${num(x.n)}</span>` +
    `<span class="bl-u bl-x" title="${usedOf}"><span class="bl-use grey"><i style="width:${(use ?? 0) * 100}%"></i></span><span class="bl-pc">${pc(use)}<small>${x.eligible === undefined ? `${num(x.games)} Partien` : `${num(x.used)} von ${num(x.eligible)}`}</small></span></span><span class="bl-r bl-x">${last}</span><span><span class="bl-tag ${v === 'strong' ? 's' : v === 'weak' ? 'w' : v === 'unused' ? 'n' : ''}">${VERDICT[v] ?? ''}</span></span></div>`;
}

const HEAD = (first, facCol, last, mid) => `<div class="bl-tr bl-th"><span>${first}</span><span class="bl-x">${facCol}</span><span class="bl-axis"><span>${pos(mid) < 18 ? '' : pc(scale[0])}</span><b>${pc(mid)}</b><span>${pos(mid) > 82 ? '' : pc(scale[1])}</span></span><span class="bl-r">Siege</span><span class="bl-r bl-x">Partien</span><span class="bl-x">Genutzt</span><span class="bl-r bl-x">${last}</span><span>Urteil</span></div>`;

/** The detail tabs below the three answers. `ui` = { tab, fac, sort }. */
export function details(d, names, ui) {
  useScale(d);
  const tug = isTug(d), own = tabsOf(d), [type, label, field] = own.find((t) => t[0] === ui.tab) ?? own.find((t) => t[0] === 'unit');
  const facRate = Object.fromEntries((d.factions ?? []).filter((f) => f.rate !== null && f.enough).map((f) => [f.key, `${pc(f.rate)}, ${num(f.n)} Partien`]));
  let list = (d[field] ?? []).map((x) => ({ ...x, type }));
  if (ui.fac && type !== 'faction') list = list.filter((x) => (x.faction ? x.faction === ui.fac : type !== 'research' || researchOpen(x.key, ui.fac)));
  if (type === 'faction') list = list.map((x) => ({ ...x, faction: x.key }));
  const tabs = own.map(([t, l, f]) => `<button type="button" data-tab="${t}" class="${t === type ? 'on' : ''}" aria-pressed="${t === type}">${l} <em>${(d[f] ?? []).length || 'noch leer'}</em></button>`).join('');
  const facSel = type === 'faction' || type === 'star' ? '' : `<select id="blFac" aria-label="Fraktion"><option value="">alle Fraktionen</option>${(d.factions ?? []).map((f) => `<option value="${esc(f.key)}"${ui.fac === f.key ? ' selected' : ''}>${esc(names.fac[f.key] ?? f.key)}</option>`).join('')}</select>`;
  const sort = `<select id="blSort" aria-label="Sortierung">${[['auto', 'Auffälligstes zuerst'], ['use', 'Nutzung'], ['n', 'Partien']].map(([v, l]) => `<option value="${v}"${ui.sort === v ? ' selected' : ''}>Sortierung: ${l}</option>`).join('')}</select>`;
  const empty = type === 'loadout' && !tug ? 'Noch leer: Loadouts werden gezählt, sobald man sie in der Lobby wählen kann.' : 'Nichts in dieser Auswahl.';
  let html = `<div class="bl-tabs">${tabs}</div>`;
  if (!list.length) return html + `<p class="bl-none">${empty}</p>`;
  html += `<div class="bl-tools">${facSel}${sort}<span class="bl-dim">Punkt = Siegquote, Strich = 95-%-Spanne, Mittellinie = ${tug ? `${pc(baseOf(d))} (so oft gewinnen Spieler insgesamt)` : '50 %'}</span></div>` +
    HEAD(label, type === 'faction' ? '' : type === 'star' ? 'Bis Stufe 1 · 2 · 3' : tug ? 'Fraktion' : 'Fraktion (deren Quote)', type === 'faction' ? 'Spiegel' : type === 'star' ? 'Ø Stufe' : 'Ø Anzahl', baseOf(d)) + sortItems(list, ui.sort, names, baseOf(d)).map((x) => tableRow(x, names, type === 'faction' ? {} : facRate)).join('');
  if (type === 'faction' && d.matchups?.length) {
    html += '<h3>Fraktion gegen Fraktion <small>Siegquote der erstgenannten</small></h3>' + d.matchups.map((m) =>
      `<div class="bl-row"><div class="bl-nm"><b>${esc(names.fac[m.a] ?? m.a)}</b><span>gegen ${esc(names.fac[m.b] ?? m.b)}</span></div>${interval({ ...m, verdict: !m.enough ? 'unclear' : m.lo > 0.5 ? 'strong' : m.hi < 0.5 ? 'weak' : 'even' })}<div class="bl-v"><b>${pc(m.rate)}</b><span>${num(m.n)} Partien${m.enough ? '' : ' · noch nicht aussagekräftig'}</span></div></div>`).join('');
  }
  return html + `<p class="bl-note">${type === 'faction' ? 'Siegquote nur aus Partien zweier verschiedener Fraktionen; Nutzung zählt alle.' : tug ? `Siegquote der Spieler, die den Eintrag genutzt haben, gegen den Computer. „Zu stark“ und „zu schwach“ messen sich an ${pc(baseOf(d))}, so oft gewinnen Spieler insgesamt. Sie zeigt einen Zusammenhang, keine Ursache.` : 'Siegquote zählt nur Partien, in denen genau eine Seite den Eintrag genutzt hat. Sie zeigt einen Zusammenhang, keine Ursache.'} Bei rund 100 Einträgen liegen auch ohne echte Schieflage einige zufällig daneben: nach der nächsten Version nachprüfen.</p>`;
}

/** The line about what the numbers rest on. */
export function dataLine(d) {
  const c = d.checked ?? {}, e = d.excluded ?? {};
  const left = d.filters?.all ? 'zu kurze und unbestätigte mitgezählt' : `${num(e.short)} zu kurz (unter 2 min), ${num(e.unconfirmed)} unbestätigt`;
  if (isTug(d)) return [`${num(d.matches)} gewertet`, 'jede Partie meldet der Browser des Spielers', `${num(d.endings?.forfeit)} aufgegeben (zählt als Niederlage)`, `nicht gewertet: ${num(e.aborted)} verlassen, ${num(e.unrated)} unentschieden, ${num(e.short)} zu kurz`, `${num(d.overtime)} in der Verlängerung (ab 12 min)`, `mittlere Dauer ${mmss(d.duration?.medianSec)}`].join(' · ');
  return [`${num(d.matches)} gewertet`, `${num(c.both)} von beiden Browsern bestätigt`, `${num(c.single)} nur ein Bericht`, `${num(c.mismatch)} Berichte abweichend`,
    `${num(d.endings?.forfeit)} durch Weggehen entschieden`, `nicht gewertet: ${num(e.aborted)} abgebrochen, ${num(e.unrated)} ohne Ergebnis, ${num(e.disputed)} widersprüchlich, ${left}`, `${num(d.unfinished)} ohne Ende`, `mittlere Dauer ${mmss(d.duration?.medianSec)}`].join(' · ');
}

/** Versions of this mode that the version filter lets through. */
export const mixedVersions = (d, verFrom) => (d.versions ?? []).filter((v) => !verFrom || v.ver >= verFrom).map((v) => v.ver).sort((a, b) => a - b);

/** The whole answer: banner, hints, three answers, tabs, data line. */
export function viewHtml(d, names, ui) {
  useScale(d);
  let h = '';
  if (d.demo) h += '<div class="bl-banner">BEISPIELDATEN: Urteile und Tabellen der Auswertung sind erfunden. „Bisherige Zahlen“ ganz unten sind echt. Zurück über „Daten: Echte Partien“.</div>';
  const vers = mixedVersions(d, ui.verFrom);
  if (vers.length > 1 && d.matches) h += `<div class="bl-hint">Versionen gemischt (V${Number(vers[0])} bis V${Number(vers[vers.length - 1])}): Regeländerungen dazwischen verwischen die Quoten. Bei genug Partien „ab Version“ eingrenzen.</div>`;
  if (d.truncated) h += `<div class="bl-hint">Gelesen werden nur die neuesten ${num(d.window)} Partien je Modus: Ältere fehlen, auch wenn Version oder Zeitraum nach ihnen fragt.</div>`;
  if (!d.matches) {
    const nothing = !(d.versions ?? []).length;
    return h + `<section class="bl-zero"><h2>${nothing ? 'Noch keine Partie gezählt' : 'Keine Partie passt zu diesen Filtern'}</h2><p>${nothing
      ? 'Die Auswertung zählt neu: Jede Partie, die ab jetzt endet, erscheint hier. Ältere Spiele werden nicht nachgetragen; die bisherigen Zahlen stehen unten.'
      : (isTug(d) ? 'Zeitraum oder Version weiter fassen.' : 'Zeitraum, Spielstärke, Spielart oder Version weiter fassen.') + ((d.excluded?.short ?? 0) + (d.excluded?.unconfirmed ?? 0) ? ' Es gibt zu kurze oder unbestätigte Partien: „auch ausgeschlossene mitzählen“ zeigt sie.' : '')}</p><p class="bl-dim">Ein Urteil gibt es je Quote ab ${num(d.minN)} Partien. Zum Ansehen des Aufbaus: oben „Daten: Beispieldaten“.</p></section>` + `<section><h2>Datenlage <small>${dataLine(d)}</small></h2></section>`;
  }
  return h + trio(d, names, ui.open) + `<section id="blDetails">${details(d, names, ui)}</section><section><h2>Datenlage <small>${dataLine(d)}</small></h2></section>`;
}

/* ---------- the page ---------- */

const KIND_LABEL = { ranked: 'Rangliste', normal: 'Gegnersuche', link: 'Einladung', bot: 'Bot' };

export function summaryOf(s) {
  return [s.demo ? 'BEISPIELDATEN' : null, MODES.find((m) => m[0] === s.mode)?.[1] ?? s.mode, s.verFrom ? 'ab V' + s.verFrom : 'alle Versionen', s.days ? s.days + ' Tage' : 'gesamter Zeitraum',
    ...(s.mode === 'tug' ? ['gegen den Computer'] : [{ all: 'alle Stärken', low: 'niedrig', mid: 'mittel', high: 'hoch' }[s.skill], s.kind.includes('bot') ? 'mit Bot' : 'ohne Bot']), s.all ? 'mit ausgeschlossenen' : null].filter(Boolean).join(' · ');
}

function init() {
  const $ = (id) => document.getElementById(id);
  // CARD and FAC are the name tables of admin-page.html (globals of its classic script)
  const names = { card: typeof CARD === 'object' ? CARD : {}, fac: typeof FAC === 'object' ? FAC : {} }; // eslint-disable-line no-undef
  const state = { mode: 'alt', verFrom: 0, days: 30, skill: 'all', kind: ['ranked', 'normal', 'link'], minN: 50, all: false, demo: false };
  const ui = { tab: 'unit', fac: '', sort: 'auto', open: {}, get verFrom() { return state.verFrom; } };
  let data = null, seq = 0, asked = '';
  const shown = () => location.hash === '#balance';

  document.querySelector('#blFilters [data-f="mode"]').innerHTML = MODES.map(([v, l]) => `<button type="button" data-v="${v}">${l}</button>`).join('');

  function paintFilters() {
    for (const seg of document.querySelectorAll('#blFilters [data-f]')) {
      const key = seg.dataset.f;
      for (const b of seg.querySelectorAll('button')) { const on = key === 'kind' ? (state.mode === 'tug' ? b.dataset.v === 'bot' : state.kind.includes(b.dataset.v)) : String(state[key]) === b.dataset.v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
    }
    // two against two and Tauziehen have no ranking points (a skill band would leave the page empty); Tauziehen is always against the computer
    for (const b of document.querySelectorAll('#blFilters [data-f="skill"] button')) { b.disabled = state.mode === 'duo' || state.mode === 'tug'; b.title = b.disabled ? 'In diesem Modus gibt es keine Ranglisten-Punkte' : ''; }
    for (const b of document.querySelectorAll('#blFilters [data-f="kind"] button')) { b.disabled = state.mode === 'tug'; b.title = b.disabled ? 'Tauziehen wird immer gegen den Computer gespielt' : ''; }
    const vers = (data?.versions ?? []).map((v) => v.ver);
    if (state.verFrom && !vers.includes(state.verFrom)) vers.push(state.verFrom);
    $('blVer').innerHTML = '<option value="0">alle Versionen</option>' + vers.sort((a, b) => b - a).map((v) => `<option value="${Number(v)}">ab V${Number(v)}</option>`).join('');
    $('blVer').value = String(state.verFrom);
    $('blSum').textContent = 'Filter ▾ ' + summaryOf(state);
  }
  function paint() {
    paintFilters();
    if (!data) return;
    $('blCount').textContent = num(data.matches);
    const had = document.activeElement, mark = $('blBody').contains(had) ? ['data-tab', 'data-open', 'data-jump'].map((a) => had.hasAttribute(a) && `[${a}="${CSS.escape(had.getAttribute(a))}"]`).find(Boolean) || (had.id && '#' + had.id) : null;
    $('blBody').innerHTML = viewHtml(data, names, ui);
    $('blBody').style.setProperty('--mid', pos(baseOf(data)) + '%');
    if (mark) $('blBody').querySelector(mark)?.focus({ preventScroll: true });
  }
  async function load() {
    const q = queryOf(state), n = ++seq;
    asked = q;
    paintFilters();
    try {
      const r = await fetch('/api/admin/balance?' + q, { cache: 'no-store' });
      if (!r.ok) throw new Error(r.status === 404 ? 'Die Auswertung ist auf diesem System noch nicht eingebaut (404).' : r.status === 401 || r.status === 403 ? 'Nicht angemeldet oder nicht freigegeben: Seite neu laden.' : 'Fehler ' + r.status);
      const j = await r.json();
      if (n !== seq) return;
      data = j;
      paint();
    } catch (e) {
      if (n !== seq) return;
      data = null; asked = '';
      $('blCount').textContent = '–';
      $('blBody').innerHTML = `<section class="bl-zero"><h2>Auswertung nicht geladen</h2><p>${esc(e.message)}</p><button type="button" data-retry>Erneut versuchen</button></section>`;
    }
  }

  $('blFilters').addEventListener('click', (e) => {
    if (e.target.closest('#blSum')) { $('blFilters').classList.toggle('open'); return; }
    const b = e.target.closest('[data-f] button'); if (!b) return;
    const key = b.closest('[data-f]').dataset.f, v = b.dataset.v;
    if (key === 'kind') {
      const next = state.kind.includes(v) ? state.kind.filter((k) => k !== v) : Object.keys(KIND_LABEL).filter((k) => k === v || state.kind.includes(k));
      if (!next.length) return; // no kind at all would fall back to the default on the server
      state.kind = next;
    } else state[key] = key === 'days' ? Number(v) : v;
    if (key === 'mode') { state.verFrom = 0; if (v === 'duo' || v === 'tug') state.skill = 'all'; }
    load();
  });
  $('blFilters').addEventListener('change', (e) => {
    if (e.target.id === 'blVer') state.verFrom = Number(e.target.value);
    else if (e.target.id === 'blAll') state.all = e.target.checked;
    else if (e.target.id === 'blMin') state.minN = Number(e.target.value);
    else if (e.target.id === 'blDemo') { state.demo = e.target.value === '1'; state.verFrom = 0; data = null; $('blBody').innerHTML = '<p class="bl-none">lädt …</p>'; }
    load();
  });
  $('blBody').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.retry !== undefined) load();
    else if (b.dataset.jump) $(b.dataset.jump).scrollIntoView({ behavior: 'smooth' });
    else if (b.dataset.open) { ui.open[b.dataset.open] = !ui.open[b.dataset.open]; paint(); }
    else if (b.dataset.tab) { ui.tab = b.dataset.tab; paint(); }
  });
  $('blBody').addEventListener('change', (e) => {
    if (e.target.id === 'blFac') ui.fac = e.target.value;
    else if (e.target.id === 'blSort') ui.sort = e.target.value;
    else return;
    paint();
  });

  function tab() {
    const bal = shown();
    $('ovw').hidden = bal; $('bal').hidden = !bal;
    for (const [id, on] of [['nU', !bal], ['nB', bal]]) { $(id).classList.toggle('on', on); if (on) $(id).setAttribute('aria-current', 'page'); else $(id).removeAttribute('aria-current'); }
    if (bal && asked !== queryOf(state)) load();
  }
  addEventListener('hashchange', tab);
  setInterval(() => { if (shown() && !document.hidden && !state.demo) load(); }, 300_000);
  tab();
}

if (typeof document !== 'undefined' && document.getElementById('blBody')) init();

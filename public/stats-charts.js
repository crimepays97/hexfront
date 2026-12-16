// stats-charts.js - Verlaufs-Graphen der Endseite: Linien je Seite ueber die Zeit, mit Filtern (Seite, Zeitraum, Tier, Bereich),
// Ereignis-Marken, Stadt-Streifen, Einheiten-Mix, Wendepunkten und gemeinsamem Fadenkreuz. Die Daten sind b.series und b.events aus rt.js
// (sample(), rtApply()). Reine Darstellung, kein Einfluss auf die Simulation.
// Farben: die gewaehlten Teamfarben (colors.js), gesetzt als --sc-me / --sc-foe auf der Wurzel; Klassen .sc-me / .sc-foe in stats-view.css.
import { current } from './colors.js';

const TX = {
  de: {
    history: 'Verlauf', numbers: 'Zahlen', who: 'Seite', both: 'Beide', me: 'Ich', foe: 'Gegner', range: 'Zeitraum', from: 'von', to: 'bis', tier: 'Stufe', reset: 'Zurücksetzen',
    groups: 'Bereich', army: 'Armee', econ: 'Wirtschaft', res: 'Ressourcen', events: 'Ereignisse',
    field: 'Einheiten auf dem Feld', town: 'Einheiten in der Stadt', townShare: 'Anteil der Armee in der Stadt (%)', power: 'Kampfkraft', townPts: 'Stadtpunkte',
    kills: 'Abschüsse (gesamt)', lost: 'Verluste (gesamt)', dmgMin: 'Schaden pro Minute', money: 'Geld', inc: 'Einnahmen pro Sekunde', spentMin: 'Geld ausgegeben pro Minute',
    workers: 'Arbeiter', queue: 'Bestellung gefüllt (%)', eff: 'Abschüsse je 100.000 $ ausgegeben', oil: 'Öl im Lager', chips: 'Mikrochips im Lager',
    mix: 'Einheiten-Mix', timeline: 'Stadt gehalten und Ereignisse', holder: 'Stadt', none: 'Keine Daten für diesen Zeitraum.', swing: 'Wende',
    hint: 'Mit der Maus über ein Diagramm fahren: Werte aller Diagramme zur gleichen Zeit. Senkrechte Striche sind Ereignisse, Punkte auf der Kampfkraft sind Wendepunkte.',
    level: 'gleichauf', ev: { strike: 'Luftschlag', nuke: 'Atombombe', gunship: 'Gunship', emp: 'EMP', research: 'Forschung', build: 'Gebäude', upgrade: 'Ausbau Chipfabrik', oil: 'Ausbau Ölturm', gnss: 'GNSS-Lizenz' },
  },
  en: {
    history: 'Timeline', numbers: 'Numbers', who: 'Side', both: 'Both', me: 'Me', foe: 'Opponent', range: 'Range', from: 'from', to: 'to', tier: 'Tier', reset: 'Reset',
    groups: 'Section', army: 'Army', econ: 'Economy', res: 'Resources', events: 'Events',
    field: 'Units on the field', town: 'Units in town', townShare: 'Share of the army in town (%)', power: 'Combat strength', townPts: 'Town points',
    kills: 'Kills (total)', lost: 'Losses (total)', dmgMin: 'Damage per minute', money: 'Money', inc: 'Income per second', spentMin: 'Money spent per minute',
    workers: 'Workers', queue: 'Order filled (%)', eff: 'Kills per $100,000 spent', oil: 'Oil in storage', chips: 'Microchips in storage',
    mix: 'Unit mix', timeline: 'Town held and events', holder: 'Town', none: 'No data for this range.', swing: 'Swing',
    hint: 'Hover a chart: the values of all charts at the same time. Vertical lines are events, dots on combat strength are turning points.',
    level: 'level', ev: { strike: 'Air strike', nuke: 'Nuke', gunship: 'Gunship', emp: 'EMP', research: 'Research', build: 'Building', upgrade: 'Chip factory upgrade', oil: 'Oil tower upgrade', gnss: 'GNSS licence' },
  },
};
const L = (lang) => TX[lang === 'de' ? 'de' : 'en'];
const nf = (lang) => (lang === 'de' ? 'de' : 'en');
/** One letter per kind of event on the axis. */
const EV_LETTER = { strike: 'L', nuke: 'N', gunship: 'G', emp: 'E', research: 'F', build: 'B', upgrade: 'C', oil: 'Ö', gnss: 'S' };

const ROMAN = ['I', 'II', 'III', 'IV'];
const per = (key, k) => (s, tiers, p, dt) => (p && dt > 0 ? Math.max(0, (s[key] - p[key]) * (k / dt)) : 0);
/** The charts: key, group, kind (steps for counts, line otherwise), the value of one sample of one team (s), given the tier filter, the sample before it (p) and the seconds between. */
export const CHARTS = [
  { key: 'field', group: 'army', steps: true, tiers: true, val: (s, tiers) => s.field.reduce((a, n, i) => a + (tiers[i] ? n : 0), 0) },
  { key: 'town', group: 'army', steps: true, tiers: true, val: (s, tiers) => s.town.reduce((a, n, i) => a + (tiers[i] ? n : 0), 0) },
  { key: 'townShare', group: 'army', tiers: true, val: (s, tiers) => { const w = (a) => a.reduce((x, n, i) => x + (tiers[i] ? n * (i + 1) : 0), 0), f = w(s.field); return f ? (100 * w(s.town)) / f : 0; } },
  { key: 'power', group: 'army', val: (s) => s.power },
  { key: 'townPts', group: 'army', val: (s) => s.townPts },
  { key: 'kills', group: 'army', steps: true, val: (s) => s.kills },
  { key: 'lost', group: 'army', steps: true, val: (s) => s.lost },
  { key: 'dmgMin', group: 'army', val: per('dmg', 60) },
  { key: 'money', group: 'econ', val: (s) => s.money },
  { key: 'inc', group: 'econ', val: (s) => s.inc },
  { key: 'spentMin', group: 'econ', val: per('spent', 60) },
  { key: 'workers', group: 'econ', steps: true, val: (s) => s.workers },
  { key: 'queue', group: 'econ', val: (s) => Math.min(100, (100 * s.queue) / 30) },
  { key: 'eff', group: 'econ', val: (s) => (s.spent > 0 ? (s.kills * 1e5) / s.spent : 0) },
  { key: 'oil', group: 'res', val: (s) => s.oil },
  { key: 'chips', group: 'res', val: (s) => s.chips },
];

export function short(n, lang) {
  const f = (v) => v.toLocaleString(nf(lang), { maximumFractionDigits: 1 });
  if (Math.abs(n) < 100 && n % 1) return f(Math.round(n * 10) / 10);
  n = Math.round(n || 0);
  if (n >= 1e9) return `${f(n / 1e9)} ${lang === 'de' ? 'Mrd' : 'B'}`;
  if (n >= 1e6) return `${f(n / 1e6)} ${lang === 'de' ? 'Mio' : 'M'}`;
  if (n >= 1e4) return `${f(n / 1e3)} K`;
  return n.toLocaleString(nf(lang));
}
const clock = (sec) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, '0')}`;
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** A round upper bound for the axis: four equal steps of a round size (whole numbers once the steps are 1 or more). */
export function niceMax(v) {
  if (!(v > 0)) return 4;
  const q = v / 4, p = 10 ** Math.floor(Math.log10(q));
  const cands = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((m) => m * p).filter((c) => p < 1 || Number.isInteger(c));
  return 4 * (cands.find((c) => c >= q - 1e-9) ?? 10 * p);
}

/** The points of one team for one chart inside the range: [[seconds, value], ...]. */
export function points(series, team, chart, tiers, from, to) {
  const out = [];
  series.forEach((s, i) => {
    const sec = s.t / 60;
    if (sec < from - 1e-9 || sec > to + 1e-9) return;
    const p = series[i - 1];
    out.push([sec, chart.val(s.teams[team], tiers, p?.teams[team], p ? (s.t - p.t) / 60 : 0)]);
  });
  return out;
}

/** Turning points of the lead in combat strength: [{ sec, lead }] where `lead` is the seat that is ahead from there on. */
export function swings(series, seat) {
  const out = [];
  let last = null;
  for (const s of series) {
    const d = s.teams[seat].power - s.teams[1 - seat].power;
    const now = d > 0 ? seat : d < 0 ? 1 - seat : null;
    if (now !== null && last !== null && now !== last) out.push({ sec: s.t / 60, lead: now });
    if (now !== null) last = now;
  }
  return out;
}

const W = 560, H = 190, PL = 46, PR = 18, PT = 8, PB = 22;
const seatsOf = (st, o) => (st.who === 'me' ? [o.seat] : st.who === 'foe' ? [1 - o.seat] : [o.seat, 1 - o.seat]);
const clsOf = (o, seat) => (seat === o.seat ? 'sc-me' : 'sc-foe');

function xScale(x0, x1) { return (s) => PL + ((s - x0) / (x1 - x0 || 1)) * (W - PL - PR); }

function frame(chartKey, t, body, x0, x1) {
  return `<svg viewBox="0 0 ${W} ${H}" class="sc-svg" data-x0="${x0}" data-x1="${x1}" data-l="${PL}" data-r="${W - PR}" role="img" aria-label="${esc(t[chartKey])}">${body}<line class="sc-cross" x1="0" x2="0" y1="${PT}" y2="${H - PB}"/></svg>`;
}
const xAxis = (X, x0, x1, yEnd = H - PB) => {
  let g = '';
  const span = x1 - x0, stepT = [30, 60, 120, 180, 300, 600].find((s) => span / s <= 8) || 600;
  for (let s = Math.ceil(x0 / stepT) * stepT; s <= x1; s += stepT) g += `<line x1="${X(s)}" x2="${X(s)}" y1="${PT}" y2="${yEnd}" class="sc-grid v"/><text x="${X(s)}" y="${yEnd + 16}" text-anchor="middle" class="sc-ax">${clock(s)}</text>`;
  return g;
};
const noData = (key, t) => `<svg viewBox="0 0 ${W} ${H}" class="sc-svg" role="img" aria-label="${esc(t[key])}"><text x="${W / 2}" y="${H / 2}" text-anchor="middle" class="sc-ax">${esc(t.none)}</text></svg>`;
const evInRange = (o, st) => (o.events || []).filter((e) => e.t / 60 >= st.from && e.t / 60 <= st.to && seatsOf(st, o).includes(e.team));

/** One line chart as SVG text, with event ticks (all charts) and turning points (combat strength). */
export function chartSvg(series, chart, o, st) {
  const t = L(o.lang);
  const lines = seatsOf(st, o).map((seat) => ({ seat, pts: points(series, seat, chart, st.tiers, st.from, st.to) }));
  const all = lines.flatMap((l) => l.pts);
  if (all.length < 2) return noData(chart.key, t);
  const x0 = Math.min(...all.map((p) => p[0])), x1 = Math.max(...all.map((p) => p[0]));
  const ymax = niceMax(Math.max(...all.map((p) => p[1])) * 1.04);
  const X = xScale(x0, x1), Y = (v) => PT + (1 - v / ymax) * (H - PT - PB);
  let g = '';
  for (let i = 0; i <= 4; i++) {
    const v = (ymax * i) / 4, y = Y(v);
    g += `<line x1="${PL}" x2="${W - PR}" y1="${y}" y2="${y}" class="sc-grid"/><text x="${PL - 5}" y="${y + 3}" text-anchor="end" class="sc-ax">${short(v, o.lang)}</text>`;
  }
  g += xAxis(X, x0, x1);
  if (st.groups.events) for (const e of evInRange(o, st)) if (e.t / 60 >= x0 && e.t / 60 <= x1) g += `<line class="sc-ev ${clsOf(o, e.team)}" x1="${X(e.t / 60)}" x2="${X(e.t / 60)}" y1="${PT}" y2="${H - PB}"><title>${esc(clock(e.t / 60))} ${esc(t.ev[e.k] || e.k)}</title></line>`;
  for (const l of lines) {
    let d = '';
    l.pts.forEach(([s, v], i) => { d += i === 0 ? `M${X(s).toFixed(1)} ${Y(v).toFixed(1)}` : chart.steps ? `H${X(s).toFixed(1)}V${Y(v).toFixed(1)}` : `L${X(s).toFixed(1)} ${Y(v).toFixed(1)}`; });
    g += `<path d="${d}" class="sc-line ${clsOf(o, l.seat)}"/>`;
  }
  if (chart.key === 'power' && st.who === 'both') {
    for (const w of swings(series, o.seat)) {
      if (w.sec < x0 || w.sec > x1) continue;
      const row = series.find((s) => s.t / 60 >= w.sec);
      g += `<circle cx="${X(w.sec)}" cy="${Y(row ? row.teams[w.lead].power : 0)}" r="4.5" class="sc-dot ${clsOf(o, w.lead)}"><title>${esc(t.swing)} ${clock(w.sec)}</title></circle>`;
    }
  }
  return frame(chart.key, t, g, x0, x1);
}

/** The share of tiers I to IV among the living units of one seat, as stacked areas (percent). */
export function mixSvg(series, seat, o, st) {
  const t = L(o.lang);
  const rows = series.filter((s) => s.t / 60 >= st.from - 1e-9 && s.t / 60 <= st.to + 1e-9);
  if (rows.length < 2) return noData('mix', t);
  const x0 = rows[0].t / 60, x1 = rows[rows.length - 1].t / 60, X = xScale(x0, x1), Y = (v) => PT + (1 - v / 100) * (H - PT - PB);
  let g = '';
  for (let i = 0; i <= 4; i++) g += `<line x1="${PL}" x2="${W - PR}" y1="${Y(i * 25)}" y2="${Y(i * 25)}" class="sc-grid"/><text x="${PL - 5}" y="${Y(i * 25) + 3}" text-anchor="end" class="sc-ax">${i * 25} %</text>`;
  g += xAxis(X, x0, x1);
  const share = (s) => { const f = s.teams[seat].field, n = f.reduce((a, v) => a + v, 0); return n ? f.map((v) => (100 * v) / n) : [0, 0, 0, 0]; };
  const lower = rows.map(() => 0);
  [0, 1, 2, 3].forEach((ti) => {
    const top = rows.map((s, i) => lower[i] + share(s)[ti]);
    const up = rows.map((s, i) => `${X(s.t / 60).toFixed(1)} ${Y(top[i]).toFixed(1)}`).join('L');
    const dn = rows.map((s, i) => `${X(s.t / 60).toFixed(1)} ${Y(lower[i]).toFixed(1)}`).reverse().join('L');
    g += `<path d="M${up}L${dn}Z" class="sc-area ${clsOf(o, seat)} a${ti}"/>`;
    top.forEach((v, i) => { lower[i] = v; });
  });
  return frame('mix', t, g, x0, x1);
}

/** The town strip (who held it) and one row of event letters per seat. */
export function timelineSvg(series, o, st) {
  const t = L(o.lang);
  const rows = series.filter((s) => s.t / 60 >= st.from - 1e-9 && s.t / 60 <= st.to + 1e-9);
  if (rows.length < 2) return noData('timeline', t);
  const x0 = rows[0].t / 60, x1 = rows[rows.length - 1].t / 60, X = xScale(x0, x1);
  const sy = 26, ey = [sy + 72, sy + 112], yEnd = H - PB;
  let g = xAxis(X, x0, x1, yEnd);
  g += `<text x="${PL - 6}" y="${sy + 15}" text-anchor="end" class="sc-ax">${esc(t.holder)}</text>`;
  rows.forEach((s, i) => {
    const nx = rows[i + 1] ? rows[i + 1].t / 60 : x1;
    const holder = s.holder === 0 || s.holder === 1;
    g += `<rect x="${X(s.t / 60)}" y="${sy}" width="${Math.max(0, X(nx) - X(s.t / 60) + 0.5)}" height="22" class="sc-strip ${holder ? clsOf(o, s.holder) : 'sc-none'}"><title>${esc(clock(s.t / 60))} ${esc(holder ? (s.holder === o.seat ? o.meName || t.me : o.foeName || t.foe) : t.level)}</title></rect>`;
  });
  [o.seat, 1 - o.seat].forEach((seat, r) => {
    g += `<text x="${PL - 6}" y="${ey[r] + 4}" text-anchor="end" class="sc-ax">${esc(String((seat === o.seat ? o.meName : o.foeName) || (seat === o.seat ? t.me : t.foe)).slice(0, 5))}</text><line x1="${PL}" x2="${W - PR}" y1="${ey[r]}" y2="${ey[r]}" class="sc-grid"/>`;
    const seen = {};
    for (const e of (o.events || []).filter((v) => v.team === seat && v.t / 60 >= x0 && v.t / 60 <= x1)) {
      const x = X(e.t / 60), slot = Math.round(x / 9), lane = (seen[slot] = (seen[slot] ?? -1) + 1);
      g += `<g class="sc-evl ${clsOf(o, seat)}"><circle cx="${x}" cy="${ey[r] - 13 * lane}" r="6.5"/><text x="${x}" y="${ey[r] - 13 * lane + 3.5}" text-anchor="middle">${EV_LETTER[e.k] || '?'}</text><title>${esc(clock(e.t / 60))} ${esc(t.ev[e.k] || e.k)}</title></g>`;
    }
  });
  return `<svg viewBox="0 0 ${W} ${H}" class="sc-svg" data-x0="${x0}" data-x1="${x1}" data-l="${PL}" data-r="${W - PR}" role="img" aria-label="${esc(t.timeline)}">${g}<line class="sc-cross" x1="0" x2="0" y1="${PT}" y2="${yEnd}"/></svg>`;
}

export const initialState = (series) => ({ who: 'both', from: 0, to: Math.max(1, Math.ceil((series[series.length - 1]?.t ?? 0) / 60)), tiers: [true, true, true, true], groups: { army: true, econ: true, res: true, events: true } });

const seg = (name, items, cur) => `<div class="sc-seg" role="group" aria-label="${esc(name)}">${items.map(([k, label]) => `<button type="button" class="sc-bt${k === cur ? ' on' : ''}" data-who="${k}">${esc(label)}</button>`).join('')}</div>`;

/** The whole history tab: filter bar plus the charts. */
export function historyHtml(series, o, st) {
  const t = L(o.lang), max = initialState(series).to;
  const legend = `<span class="sc-key"><i class="sc-me"></i>${esc(o.meName || t.me)}</span><span class="sc-key"><i class="sc-foe"></i>${esc(o.foeName || t.foe)}</span>`;
  const bar = `<div class="sc-bar">` +
    `<div class="sc-f"><span>${esc(t.who)}</span>${seg(t.who, [['both', t.both], ['me', t.me], ['foe', t.foe]], st.who)}</div>` +
    `<div class="sc-f"><span>${esc(t.range)}</span><label>${esc(t.from)} <input type="range" min="0" max="${max}" step="1" value="${st.from}" data-from><output>${clock(st.from)}</output></label><label>${esc(t.to)} <input type="range" min="0" max="${max}" step="1" value="${st.to}" data-to><output>${clock(st.to)}</output></label></div>` +
    `<div class="sc-f"><span>${esc(t.tier)}</span>${[0, 1, 2, 3].map((i) => `<button type="button" class="sc-bt${st.tiers[i] ? ' on' : ''}" data-tier="${i}">${ROMAN[i]}</button>`).join('')}</div>` +
    `<div class="sc-f"><span>${esc(t.groups)}</span>${['army', 'econ', 'res', 'events'].map((k) => `<button type="button" class="sc-bt${st.groups[k] ? ' on' : ''}" data-group="${k}">${esc(t[k])}</button>`).join('')}</div>` +
    `<div class="sc-f"><button type="button" class="sc-bt" data-reset>${esc(t.reset)}</button>${legend}</div></div>`;
  const tierNote = (c) => (c.tiers && st.tiers.some((v) => !v) ? ` · ${st.tiers.map((v, i) => (v ? ROMAN[i] : '')).filter(Boolean).join('+')}` : '');
  const card = (key, title, svg, extra = '') => `<figure class="sc-card" data-chart="${key}"${extra}><figcaption><b>${esc(title)}</b><span class="sc-vals"></span></figcaption>${svg}</figure>`;
  let cards = '';
  if (st.groups.events) cards += card('timeline', t.timeline, timelineSvg(series, o, st));
  for (const grp of ['army', 'econ', 'res']) {
    if (!st.groups[grp]) continue;
    for (const c of CHARTS.filter((x) => x.group === grp)) cards += card(c.key, t[c.key] + tierNote(c), chartSvg(series, c, o, st));
    if (grp === 'army') for (const seat of seatsOf(st, o)) cards += card('mix', `${t.mix} · ${seat === o.seat ? o.meName || t.me : o.foeName || t.foe}`, mixSvg(series, seat, o, st), ` data-seat="${seat}"`);
  }
  return `${bar}<div class="sc-grid-cards">${cards}</div><p class="sv-sub">${esc(t.hint)}</p>`;
}

/** Wires the filters and the shared crosshair inside `root` (the history tab). Re-renders on every filter change. */
export function wireHistory(root, series, o) {
  const st = initialState(series);
  root.style.setProperty('--sc-me', current.own);
  root.style.setProperty('--sc-foe', current.enemy);
  const draw = () => { root.innerHTML = historyHtml(series, o, st); bind(); };
  const valuesAt = (sec) => {
    let idx = -1;
    series.forEach((s, i) => { if (s.t / 60 <= sec + 1e-9) idx = i; });
    const s = series[idx], p = series[idx - 1];
    for (const card of root.querySelectorAll('.sc-card')) {
      const out = card.querySelector('.sc-vals');
      if (!s || card.dataset.chart === 'timeline') { out.innerHTML = ''; continue; }
      if (card.dataset.chart === 'mix') {
        const f = s.teams[+card.dataset.seat].field;
        out.innerHTML = `<small>${clock(s.t / 60)}</small>` + f.map((n, i) => `${ROMAN[i]} ${n}`).join(' · ');
        continue;
      }
      const chart = CHARTS.find((c) => c.key === card.dataset.chart);
      out.innerHTML = `<small>${clock(s.t / 60)}</small>` + seatsOf(st, o).map((seat) => `<i class="${clsOf(o, seat)}"></i>${short(chart.val(s.teams[seat], st.tiers, p?.teams[seat], p ? (s.t - p.t) / 60 : 0), o.lang)}`).join(' ');
    }
  };
  const cross = (sec) => {
    for (const svg of root.querySelectorAll('.sc-svg[data-x0]')) {
      const x0 = +svg.dataset.x0, x1 = +svg.dataset.x1, l = +svg.dataset.l, r = +svg.dataset.r;
      const line = svg.querySelector('.sc-cross');
      const x = l + (Math.min(Math.max(sec, x0), x1) - x0) / (x1 - x0 || 1) * (r - l);
      line.setAttribute('x1', x); line.setAttribute('x2', x); line.style.opacity = 1;
    }
    valuesAt(sec);
  };
  function bind() {
    root.querySelectorAll('[data-who]').forEach((b) => { b.onclick = () => { st.who = b.dataset.who; draw(); }; });
    root.querySelectorAll('[data-tier]').forEach((b) => { b.onclick = () => { const i = +b.dataset.tier; const n = st.tiers.map((v, j) => (j === i ? !v : v)); if (n.some(Boolean)) st.tiers = n; draw(); }; });
    root.querySelectorAll('[data-group]').forEach((b) => { b.onclick = () => { const k = b.dataset.group; const n = { ...st.groups, [k]: !st.groups[k] }; if (Object.values(n).some(Boolean)) st.groups = n; draw(); }; });
    root.querySelector('[data-reset]').onclick = () => { Object.assign(st, initialState(series)); draw(); };
    const fr = root.querySelector('[data-from]'), to = root.querySelector('[data-to]');
    fr.oninput = () => { st.from = Math.min(+fr.value, st.to - 1); fr.nextElementSibling.textContent = clock(st.from); };
    to.oninput = () => { st.to = Math.max(+to.value, st.from + 1); to.nextElementSibling.textContent = clock(st.to); };
    fr.onchange = to.onchange = draw;
    root.querySelectorAll('.sc-svg[data-x0]').forEach((svg) => {
      svg.onpointermove = (e) => {
        const rc = svg.getBoundingClientRect(), vx = ((e.clientX - rc.left) / rc.width) * W;
        const x0 = +svg.dataset.x0, x1 = +svg.dataset.x1, l = +svg.dataset.l, r = +svg.dataset.r;
        cross(x0 + ((Math.min(Math.max(vx, l), r) - l) / (r - l)) * (x1 - x0));
      };
      svg.onpointerleave = () => { root.querySelectorAll('.sc-cross').forEach((c) => { c.style.opacity = 0; }); root.querySelectorAll('.sc-vals').forEach((v) => { v.innerHTML = ''; }); };
    });
  }
  draw();
}

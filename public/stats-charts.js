// stats-charts.js - Verlaufs-Graphen der Endseite: Linien je Seite ueber die Zeit, mit Filtern (Spieler, Zeitraum, Tier, Bereich)
// und gemeinsamem Fadenkreuz. Die Daten sind b.series aus rt.js (sample()). Reine Darstellung, kein Einfluss auf die Simulation.
// Farben: die gewaehlten Teamfarben (colors.js), gesetzt als --sc-me / --sc-foe auf der Wurzel; Klassen .sc-me / .sc-foe in stats-view.css.
import { current } from './colors.js';

const TX = {
  de: {
    history: 'Verlauf', numbers: 'Zahlen', who: 'Seite', both: 'Beide', me: 'Ich', foe: 'Gegner', range: 'Zeitraum', from: 'von', to: 'bis', tier: 'Stufe', reset: 'Zurücksetzen',
    groups: 'Bereich', army: 'Armee', econ: 'Wirtschaft', res: 'Ressourcen',
    field: 'Einheiten auf dem Feld', town: 'Einheiten in der Stadt', power: 'Kampfkraft', townPts: 'Stadtpunkte', money: 'Geld', inc: 'Einnahmen pro Sekunde', oil: 'Öl im Lager', chips: 'Mikrochips im Lager', workers: 'Arbeiter',
    time: 'Zeit', none: 'Keine Daten für diesen Zeitraum.', hint: 'Mit der Maus über ein Diagramm fahren: Werte aller Diagramme zur gleichen Zeit.',
  },
  en: {
    history: 'Timeline', numbers: 'Numbers', who: 'Side', both: 'Both', me: 'Me', foe: 'Opponent', range: 'Range', from: 'from', to: 'to', tier: 'Tier', reset: 'Reset',
    groups: 'Section', army: 'Army', econ: 'Economy', res: 'Resources',
    field: 'Units on the field', town: 'Units in town', power: 'Combat strength', townPts: 'Town points', money: 'Money', inc: 'Income per second', oil: 'Oil in storage', chips: 'Microchips in storage', workers: 'Workers',
    time: 'Time', none: 'No data for this range.', hint: 'Hover a chart: the values of all charts at the same time.',
  },
};
const L = (lang) => TX[lang === 'de' ? 'de' : 'en'];
const nf = (lang) => (lang === 'de' ? 'de' : 'en');

/** The charts: key, group, kind (steps for counts, line otherwise), the value of one sample for one team. */
export const CHARTS = [
  { key: 'field', group: 'army', steps: true, tiers: true, val: (s, tiers) => s.field.reduce((a, n, i) => a + (tiers[i] ? n : 0), 0) },
  { key: 'town', group: 'army', steps: true, tiers: true, val: (s, tiers) => s.town.reduce((a, n, i) => a + (tiers[i] ? n : 0), 0) },
  { key: 'power', group: 'army', val: (s) => s.power },
  { key: 'townPts', group: 'army', val: (s) => s.townPts },
  { key: 'money', group: 'econ', val: (s) => s.money },
  { key: 'inc', group: 'econ', val: (s) => s.inc },
  { key: 'workers', group: 'econ', steps: true, val: (s) => s.workers },
  { key: 'oil', group: 'res', val: (s) => s.oil },
  { key: 'chips', group: 'res', val: (s) => s.chips },
];

export function short(n, lang) {
  n = Math.round(n || 0);
  const f = (v) => v.toLocaleString(nf(lang), { maximumFractionDigits: 1 });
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
  for (const s of series) {
    const sec = s.t / 60;
    if (sec < from - 1e-9 || sec > to + 1e-9) continue;
    out.push([sec, chart.val(s.teams[team], tiers)]);
  }
  return out;
}

const W = 560, H = 190, PL = 46, PR = 18, PT = 8, PB = 22;

/** One chart as SVG text. teams: the seats to draw in the order [me, foe] classes. */
export function chartSvg(series, chart, o, st) {
  const t = L(o.lang);
  const seats = st.who === 'me' ? [o.seat] : st.who === 'foe' ? [1 - o.seat] : [o.seat, 1 - o.seat];
  const cls = (seat) => (seat === o.seat ? 'sc-me' : 'sc-foe');
  const lines = seats.map((seat) => ({ seat, pts: points(series, seat, chart, st.tiers, st.from, st.to) }));
  const all = lines.flatMap((l) => l.pts);
  if (all.length < 2) return `<svg viewBox="0 0 ${W} ${H}" class="sc-svg" role="img" aria-label="${esc(t[chart.key])}"><text x="${W / 2}" y="${H / 2}" text-anchor="middle" class="sc-ax">${esc(t.none)}</text></svg>`;
  const x0 = Math.min(...all.map((p) => p[0])), x1 = Math.max(...all.map((p) => p[0]));
  const ymax = niceMax(Math.max(...all.map((p) => p[1])) * 1.04);
  const X = (s) => PL + ((s - x0) / (x1 - x0 || 1)) * (W - PL - PR);
  const Y = (v) => PT + (1 - v / ymax) * (H - PT - PB);
  let g = '';
  for (let i = 0; i <= 4; i++) {
    const v = (ymax * i) / 4, y = Y(v);
    g += `<line x1="${PL}" x2="${W - PR}" y1="${y}" y2="${y}" class="sc-grid"/><text x="${PL - 5}" y="${y + 3}" text-anchor="end" class="sc-ax">${short(v, o.lang)}</text>`;
  }
  const span = x1 - x0, stepT = [30, 60, 120, 180, 300, 600].find((s) => span / s <= 8) || 600;
  for (let s = Math.ceil(x0 / stepT) * stepT; s <= x1; s += stepT) g += `<line x1="${X(s)}" x2="${X(s)}" y1="${PT}" y2="${H - PB}" class="sc-grid v"/><text x="${X(s)}" y="${H - 6}" text-anchor="middle" class="sc-ax">${clock(s)}</text>`;
  for (const l of lines) {
    let d = '';
    l.pts.forEach(([s, v], i) => { d += i === 0 ? `M${X(s).toFixed(1)} ${Y(v).toFixed(1)}` : chart.steps ? `H${X(s).toFixed(1)}V${Y(v).toFixed(1)}` : `L${X(s).toFixed(1)} ${Y(v).toFixed(1)}`; });
    g += `<path d="${d}" class="sc-line ${cls(l.seat)}"/>`;
  }
  return `<svg viewBox="0 0 ${W} ${H}" class="sc-svg" data-x0="${x0}" data-x1="${x1}" data-l="${PL}" data-r="${W - PR}" role="img" aria-label="${esc(t[chart.key])}">${g}<line class="sc-cross" x1="0" x2="0" y1="${PT}" y2="${H - PB}"/></svg>`;
}

export const initialState = (series) => ({ who: 'both', from: 0, to: Math.max(1, Math.ceil((series[series.length - 1]?.t ?? 0) / 60)), tiers: [true, true, true], groups: { army: true, econ: true, res: true } });

const seg = (name, items, cur) => `<div class="sc-seg" role="group" aria-label="${esc(name)}">${items.map(([k, label]) => `<button type="button" class="sc-bt${k === cur ? ' on' : ''}" data-who="${k}">${esc(label)}</button>`).join('')}</div>`;

/** The whole history tab: filter bar plus the charts. */
export function historyHtml(series, o, st) {
  const t = L(o.lang), max = initialState(series).to;
  const legend = `<span class="sc-key"><i class="sc-me"></i>${esc(o.meName || t.me)}</span><span class="sc-key"><i class="sc-foe"></i>${esc(o.foeName || t.foe)}</span>`;
  const bar = `<div class="sc-bar">` +
    `<div class="sc-f"><span>${esc(t.who)}</span>${seg(t.who, [['both', t.both], ['me', t.me], ['foe', t.foe]], st.who)}</div>` +
    `<div class="sc-f"><span>${esc(t.range)}</span><label>${esc(t.from)} <input type="range" min="0" max="${max}" step="1" value="${st.from}" data-from><output>${clock(st.from)}</output></label><label>${esc(t.to)} <input type="range" min="0" max="${max}" step="1" value="${st.to}" data-to><output>${clock(st.to)}</output></label></div>` +
    `<div class="sc-f"><span>${esc(t.tier)}</span>${[0, 1, 2].map((i) => `<button type="button" class="sc-bt${st.tiers[i] ? ' on' : ''}" data-tier="${i}">${'I'.repeat(i + 1)}</button>`).join('')}</div>` +
    `<div class="sc-f"><span>${esc(t.groups)}</span>${['army', 'econ', 'res'].map((k) => `<button type="button" class="sc-bt${st.groups[k] ? ' on' : ''}" data-group="${k}">${esc(t[k])}</button>`).join('')}</div>` +
    `<div class="sc-f"><button type="button" class="sc-bt" data-reset>${esc(t.reset)}</button>${legend}</div></div>`;
  const cards = CHARTS.filter((c) => st.groups[c.group]).map((c) =>
    `<figure class="sc-card" data-chart="${c.key}"><figcaption><b>${esc(t[c.key])}${c.tiers && st.tiers.some((v) => !v) ? ` · ${st.tiers.map((v, i) => (v ? 'I'.repeat(i + 1) : '')).filter(Boolean).join('+')}` : ''}</b><span class="sc-vals"></span></figcaption>${chartSvg(series, c, o, st)}</figure>`).join('');
  return `${bar}<div class="sc-grid-cards">${cards}</div><p class="sv-sub">${esc(t.hint)}</p>`;
}

/** Wires the filters and the shared crosshair inside `root` (the history tab). Re-renders on every filter change. */
export function wireHistory(root, series, o) {
  const st = initialState(series);
  const t = L(o.lang);
  root.style.setProperty('--sc-me', current.own);
  root.style.setProperty('--sc-foe', current.enemy);
  const draw = () => { root.innerHTML = historyHtml(series, o, st); bind(); };
  const valuesAt = (sec) => {
    for (const card of root.querySelectorAll('.sc-card')) {
      const chart = CHARTS.find((c) => c.key === card.dataset.chart);
      const idx = (() => { let best = -1; series.forEach((s, i) => { if (s.t / 60 <= sec + 1e-9) best = i; }); return best; })();
      const s = series[idx];
      const out = card.querySelector('.sc-vals');
      if (!s) { out.innerHTML = ''; continue; }
      const seats = st.who === 'me' ? [o.seat] : st.who === 'foe' ? [1 - o.seat] : [o.seat, 1 - o.seat];
      out.innerHTML = `<small>${clock(s.t / 60)}</small>` + seats.map((seat) => `<i class="${seat === o.seat ? 'sc-me' : 'sc-foe'}"></i>${short(chart.val(s.teams[seat], st.tiers), o.lang)}`).join(' ');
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
  void t;
  draw();
}

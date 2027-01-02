// research-star-view.js - the window of the research star (new "Classic"): eight strands of three points each, four slots for the chosen strands and a large info panel for the point under the mouse.
// Only a display: the rules are in research-star.js and type-levels.js (starInfo, starBuy). Coordinates are those of the design, the window is the view box 16 14 1962 947;
// the sheet metal behind it is CSS (research-star.css), the colours come from classic-tokens.css and change with light and dark.
const CX = 780, MY = 492, R = 44, SX = 1.36, RAD = [170, 290, 408];
const IX = 1424, IY = 112, IW = 516, IH = 824;
/** Delay before the mouse resting on another point changes the info panel, so that the way to its button passes over points without changing it. */
const REST = 170;

/* symbols, drawn in a 48x48 box around 0,0 */
export const SYM = {
  dmg: '<path d="M0-21 5-9 16-15 12-3 22 2 11 6 14 18 3 12-3 22-7 11-19 14-13 3-22-5-10-7-13-18-3-11Z"/>',
  pen: '<path d="M-21 0H19M8-11 20 0 8 11M-21-7l6 7-6 7"/><path d="M-4-20v12M-4 8v12M5-20v12M5 8v12"/>',
  rng: '<path d="M-18 17C-16-14 5-22 13 3"/><path d="M5-2 13 5 18-5"/><circle cx="-18" cy="18" r="3"/><path d="M4 19h18"/>',
  spd: '<path d="M-19-15-4 0-19 15M-3-15 12 0-3 15M17-15v30"/>',
  inc: '<path d="M12-11C9-16-12-18-12-7S13-2 13 8-9 17-13 11M0-22V22"/>',
  oil: '<path d="M0-21C8-10 16-2 16 7a16 15 0 0 1-32 0C-16-2-8-10 0-21Z"/><path d="M-8 8c0 5 3 8 7 9"/>',
  hp: '<path d="M0 19C-12 11-21 3-21-7c0-7 5-12 11-12 5 0 8 3 10 7 2-4 5-7 10-7 6 0 11 5 11 12C21 3 12 11 0 19Z"/><path d="M-13 0h7l4-7 5 13 3-6h7"/>',
  arm: '<path d="M0-21 18-14V0C18 11 10 18 0 22-10 18-18 11-18 0V-14Z"/><path d="M0-12 10-8V0c0 6-4 10-10 13-6-3-10-7-10-13V-8Z"/>',
};
/* clockwise from the top: key, colour by day, colour by night, angle */
export const ARMS = [['dmg', '#c22f28', '#f0564c', -90], ['pen', '#1468b3', '#3fa9f5', -45], ['rng', '#8f5630', '#cf9064', 0], ['spd', '#d4660a', '#ff9226', 45], ['inc', '#1d7c41', '#37c76a', 90], ['oil', '#7340ad', '#b27af0', 135], ['hp', '#66830f', '#a9d42f', 180], ['arm', '#a88200', '#f2cb24', 225]];
/** The colours of the window: night or day; tokens: the CSS variables of classic-tokens.css (read from the page by the window). */
export function starTheme(night = false, tokens = {}) {
  const t = (n, d, dn) => tokens[n] || (night ? dn : d);
  return {
    night, ink: t('--cu-ink', '#1d1e1f', '#f2f2f2'), edge: t('--cu-edge', '#7f8487', '#555555'), head: t('--cu-head', '#4d5c22', '#5c5c5c'), headInk: t('--cu-head-ink', '#fffdf2', '#ffffff'),
    spawn: t('--cu-spawn', '#4d5c22', '#6e6e6e'), idle: t('--cu-idle', '#7c7d57', '#3d3d3d'), sel: t('--cu-select', '#f59a12', '#f59a12'),
    p1: night ? '#3a3a3a' : '#ffffff', p2: night ? '#272727' : '#e6e9ea', well: night ? '#0e0e0e' : '#c3c6c8', wellEdge: night ? '#000' : '#8d9194', dead: night ? '#2b2b2b' : '#9a9d9f',
    deadEdge: night ? '#454545' : '#75797c', deadInk: night ? '#5c5c5c' : '#5d6164', col: (k) => { const a = ARMS.find((x) => x[0] === k); return night ? a[2] : a[1]; }, on: night ? '#141414' : '#ffffff',
  };
}
const at = (k, i) => { const a = ARMS.find((x) => x[0] === k)[3] * Math.PI / 180; return [CX + Math.cos(a) * RAD[i] * SX, MY + Math.sin(a) * RAD[i]]; };

const RAISED = 'style="filter:drop-shadow(0 2px 1px rgba(0,0,0,.45)) drop-shadow(0 6px 7px rgba(0,0,0,.3))"';
const sym = (k, x, y, size, col, w = 3.8, op = 1) => `<g transform="translate(${x} ${y}) scale(${size / 48})" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${op}">${SYM[k]}</g>`;
/* a research point of the commander: a four-point star */
const pt = (x, y, r, fill, op = 1) => `<path transform="translate(${x} ${y}) scale(${r / 22})" d="M0-22C3-7 7-3 22 0 7 3 3 7 0 22-3 7-7 3-22 0-7-3-3-7 0-22Z" fill="${fill}" stroke="rgba(0,0,0,.45)" stroke-width="1.5" stroke-linejoin="round" opacity="${op}"/>`;
/* the dark lock tile of the Classic unit cards */
const lockTile = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-12" y="-12" width="24" height="24" rx="6" fill="#3d3a31" stroke="#fff" stroke-opacity=".35"/><path d="M-4 -1V-4a4 4 0 0 1 8 0v3" fill="none" stroke="#fff" stroke-width="2.4"/><rect x="-6.5" y="-1.5" width="13" height="9" rx="2" fill="#fff"/></g>`;
const plate = (x, y, w, h, T, rx = 13) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="url(#rs-plate)" stroke="${T.edge}" ${RAISED}/>`;

/** The strands: lines, points and price tags. pick: [key, point] shown in the panel (ringed). */
function star(byKey, pick, T, points, price) {
  let lines = '', nodes = '', tags = '';
  for (const [key] of ARMS) {
    const s = byKey[key], off = !s.open, have = s.stage, col = T.col(key), r = R;
    let prev = [CX, MY];
    for (let i = 0; i < 3; i++) {
      const [x, y] = at(key, i), on = i < have, next = i === have && !off;
      const L = `x1="${prev[0]}" y1="${prev[1]}" x2="${x}" y2="${y}" stroke-linecap="round"`;
      prev = [x, y];
      // a groove in the sheet under every strand
      lines += `<line ${L} stroke="rgba(0,0,0,${T.night ? 0.75 : 0.28})" stroke-width="${r * (off ? 0.22 : 0.38)}"/><line ${L} stroke="${off ? T.dead : T.well}" stroke-width="${r * (off ? 0.13 : 0.27)}"/>`;
      if (on) lines += `<line ${L} stroke="${col}" stroke-width="${r * 0.34}"/>`;
      else if (next) lines += `<line ${L} stroke="${col}" stroke-width="${r * 0.22}" stroke-dasharray="${r * 0.22} ${r * 0.34}"/>`;
      const C = (R2, extra) => `<circle cx="${x}" cy="${y}" r="${R2}" ${extra}/>`;
      let n;
      if (off && !on) { // locked: flat dark grey, no colour at all
        n = C(r * 0.9, `fill="${T.dead}" stroke="${T.deadEdge}" stroke-width="2"`) + sym(key, x, y, r * 1.05, T.deadInk, 3.6) + (i === 2 ? lockTile(x + r * 0.62, y + r * 0.62, r / 24) : '');
      } else if (on) { // owned: filled in the strand colour
        n = `<g ${RAISED}>${C(r * 1.08, `fill="${col}" stroke="rgba(0,0,0,.45)" stroke-width="2"`)}</g>` + C(r * 0.86, `fill="none" stroke="${T.on}" stroke-width="${r * 0.07}" opacity=".75"`) + sym(key, x, y, r * 1.25, T.on, 4.8);
      } else if (next) { // buyable: raised button plate, thick ring, price tag
        n = `<g ${RAISED}>${C(r * 1.1, `fill="url(#rs-plate)" stroke="${T.edge}" stroke-width="1.5"`)}</g>` + C(r * 0.95, `fill="none" stroke="${col}" stroke-width="${r * 0.17}"`) + sym(key, x, y, r * 1.2, T.ink, 4.2);
        const bw = r * 1.12, bh = r * 0.62, bx = x + r * 0.45, by = y + r * 0.55, paid = points >= price;
        tags += `<g ${RAISED}><rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="${bh * 0.28}" fill="${paid ? T.head : T.idle}" stroke="rgba(255,255,255,.3)"/></g>` + pt(bx + bw * 0.34, by + bh / 2, bh * 0.36, T.sel, paid ? 1 : 0.4) + `<text x="${bx + bw * 0.72}" y="${by + bh * 0.79}" text-anchor="middle" font-size="${bh * 0.82}" font-weight="700" fill="${T.headInk}">${price}</text>`;
      } else { // not yet: a small recessed hole with a faint colour rim
        n = C(r * 0.8, `fill="${T.well}" stroke="${T.wellEdge}" stroke-width="3"`) + C(r * 0.68, `fill="none" stroke="${col}" stroke-width="3" opacity=".55"`) + sym(key, x, y, r * 0.92, col, 3.4, 0.55);
      }
      nodes += `<g data-n="${key}${i}" data-state="${on ? 'done' : off ? 'locked' : next ? 'next' : 'later'}">${n}</g>`;
      if (pick && pick[0] === key && pick[1] === i) nodes += C(r * 1.3, `fill="none" stroke="${T.sel}" stroke-width="7" style="filter:drop-shadow(0 0 8px ${T.sel})"`);
    }
  }
  return lines + nodes + tags;
}
/** The middle: the free points of the commander. */
function hub(points, T) {
  const Rh = 84;
  let h = `<g ${RAISED}><circle cx="${CX}" cy="${MY}" r="${Rh}" fill="url(#rs-plate)" stroke="${T.edge}" stroke-width="2"/></g><circle cx="${CX}" cy="${MY}" r="${Rh * 0.82}" fill="${T.head}"/>`;
  if (points > 2) h += pt(CX - 26, MY, Rh * 0.3, T.sel) + `<text x="${CX + 22}" y="${MY + 20}" text-anchor="middle" font-size="56" font-weight="700" fill="${T.headInk}">${points}</text>`;
  else if (points) for (let i = 0; i < points; i++) h += pt(CX + (i - (points - 1) / 2) * Rh * 0.64, MY, Rh * (points > 1 ? 0.3 : 0.42), T.sel);
  else h += pt(CX, MY, Rh * 0.42, T.headInk, 0.2);
  return `<g data-hub="${points}">${h}</g>`;
}
/** The four slots: square like the unit cards, so they never read as research points. */
function slots(taken, max, T) {
  const x = 46, y = 40, w = 80, gap = 12;
  let h = plate(34, 28, max * (w + gap) + 12 + gap, 104, T);
  for (let i = 0; i < max; i++) {
    const X = x + i * (w + gap), k = taken[i];
    if (k) h += `<g data-slot="${k}" ${RAISED}><rect x="${X}" y="${y}" width="${w}" height="${w}" rx="${w * 0.14}" fill="${T.col(k)}" stroke="rgba(0,0,0,.45)" stroke-width="2"/></g>` + sym(k, X + w / 2, y + w / 2, w * 0.68, T.on, 4.4);
    else h += `<rect data-slot="" x="${X}" y="${y}" width="${w}" height="${w}" rx="${w * 0.14}" fill="${T.well}" stroke="${T.wellEdge}" stroke-width="3"/>`;
  }
  return h;
}
/** The number of a point as [number, unit]: the unit stands small behind it. */
export function valueParts(s, i, lang) {
  const de = lang === 'de', v = s.values[i], sign = s.sign < 0 ? '−' : '+', n = (x) => x.toLocaleString(de ? 'de-DE' : 'en-US');
  if (s.unit === 'pct') return [`${sign}${n(Math.round(v * 100))}${de ? ' %' : '%'}`, ''];
  return [sign + n(v), { abs: '', m: 'm', kmh: 'km/h', money: '$/s' }[s.unit]];
}
/** The panel of one point: name, symbol, value, the three steps of the strand and the button with the price. */
function panel(s, i, price, lang, T) {
  const col = T.col(s.key), M = IX + IW / 2, [x, y] = at(s.key, i), done = i < s.stage, off = !s.open, can = i === s.stage && s.ready;
  let h = '';
  // the leader line to the point, only where no other point lies on its way
  const clear = !ARMS.some(([k]) => [0, 1, 2].some((j) => { const [px, py] = at(k, j); return !(k === s.key && j === i) && px > x && Math.abs(py - y) < R * 1.4; })) && !(Math.abs(y - MY) < 100 && x < CX);
  if (clear) h += `<path d="M${x + 64} ${y}H${IX}" stroke="${T.sel}" stroke-width="6" fill="none"/><circle cx="${IX}" cy="${y}" r="9" fill="${T.sel}"/>`;
  h += `<g data-panel="${s.key}${i}">` + plate(IX, IY, IW, IH, T);
  h += `<rect x="${IX + 10}" y="${IY + 10}" width="${IW - 20}" height="96" rx="9" fill="${T.head}"/><text x="${M}" y="${IY + 80}" text-anchor="middle" font-size="62" font-weight="700" fill="${T.headInk}">${lang === 'de' ? s.de : s.en}</text>`;
  h += `<g ${RAISED}><circle cx="${M}" cy="${IY + 226}" r="92" fill="${col}" stroke="rgba(0,0,0,.45)" stroke-width="2"/></g><circle cx="${M}" cy="${IY + 226}" r="77" fill="none" stroke="${T.on}" stroke-width="5" opacity=".75"/>` + sym(s.key, M, IY + 226, 112, T.on);
  const [num, unit] = valueParts(s, i, lang), size = Math.min(184, Math.floor(456 / (num.length * 0.55 + unit.length * 0.22)));
  h += `<text x="${M}" y="${IY + 484}" text-anchor="middle" font-size="${size}" font-weight="700" fill="${T.ink}">${num}${unit ? `<tspan font-size="${Math.round(size * 0.42)}" dx="12">${unit}</tspan>` : ''}</text>`;
  const ky = IY + 566;
  h += `<path d="M${M - 118} ${ky}H${M + 118}" stroke="${T.well}" stroke-width="12"/>`;
  for (let d = 0; d < 3; d++) {
    const dx = M + (d - 1) * 118, have = d < s.stage, sel = d === i;
    if (have) h += `<g ${RAISED}><circle cx="${dx}" cy="${ky}" r="${sel ? 31 : 27}" fill="${col}" stroke="${sel ? T.sel : 'rgba(0,0,0,.45)'}" stroke-width="${sel ? 5 : 2}"/></g>`;
    else if (sel) h += `<g ${RAISED}><circle cx="${dx}" cy="${ky}" r="31" fill="url(#rs-plate)" stroke="${T.edge}"/></g><circle cx="${dx}" cy="${ky}" r="26" fill="none" stroke="${col}" stroke-width="8"/>`;
    else h += `<circle cx="${dx}" cy="${ky}" r="26" fill="${T.well}" stroke="${T.wellEdge}" stroke-width="3"/><circle cx="${dx}" cy="${ky}" r="19" fill="none" stroke="${col}" stroke-width="3" opacity=".55"/>`;
  }
  // the buy button, like the button of the bottom band
  const mid = IY + 719;
  h += `<g data-buy="${s.key}${i}" data-can="${can ? 1 : 0}" class="rs-buy" role="button" aria-label="${lang === 'de' ? 'Kaufen' : 'Buy'}"><g ${RAISED}><rect x="${IX + 24}" y="${IY + 638}" width="${IW - 48}" height="162" rx="26" fill="${can || done ? (T.night ? T.spawn : T.head) : T.idle}" stroke="${can ? T.sel : T.edge}" stroke-width="5"/></g>`;
  if (done) h += `<path d="M${M - 44} ${mid}l30 30 58-60" fill="none" stroke="${T.headInk}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>`;
  else if (off) h += lockTile(M, mid, 3.4);
  else h += pt(M - 48, mid, 44, T.sel, can ? 1 : 0.45) + `<text x="${M + 24}" y="${IY + 752}" font-size="96" font-weight="700" fill="${T.headInk}" opacity="${can ? 1 : 0.55}">${price}</text>`;
  return h + '</g></g>';
}
/** The whole window as SVG content. info: starInfo(b, p); order: the keys of the taken strands in the order they were taken; pick: [key, point] or null; T: starTheme(). */
export function starMarkup(info, order, pick, lang, price = 1, T = starTheme()) {
  const byKey = Object.fromEntries(info.strands.map((s) => [s.key, s]));
  let out = `<defs><linearGradient id="rs-plate" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${T.p1}"/><stop offset="1" stop-color="${T.p2}"/></linearGradient></defs>`;
  out += star(byKey, pick, T, info.points, price) + hub(info.points, T) + slots(order, info.max, T);
  if (pick) out += panel(byKey[pick[0]], pick[1], price, lang, T);
  // the places the mouse finds: each point with a little room around it, and the close button
  for (const [key] of ARMS) for (let i = 0; i < 3; i++) { const [x, y] = at(key, i), s = byKey[key]; out += `<circle class="rs-hit" data-pick="${key}${i}" cx="${x}" cy="${y}" r="58" fill="transparent" role="button" aria-label="${lang === 'de' ? s.de : s.en} ${valueParts(s, i, lang).join(' ').trim()}"/>`; }
  out += `<g class="rs-x" data-close role="button" aria-label="${lang === 'de' ? 'Schließen' : 'Close'}">${plate(1884, 36, 72, 72, T, 12)}<path d="M1906 58l28 28M1934 58l-28 28" stroke="${T.ink}" stroke-width="7" stroke-linecap="round" fill="none"/></g>`;
  return out;
}

const TOKENS = ['--cu-ink', '--cu-edge', '--cu-head', '--cu-head-ink', '--cu-spawn', '--cu-idle', '--cu-select'];
/** The window itself inside `root`: redraws when something changed; buy(key) and close() come from the game. */
export function starWindow(root, { buy, close }) {
  root.innerHTML = '<div class="rs-box"><svg class="rs-win" viewBox="16 14 1962 947" preserveAspectRatio="xMidYMid meet"></svg></div>';
  const svg = root.firstChild.firstChild;
  let info = null, order = [], lang = 'de', price = 1, pick = null, drawn = '', timer = 0, waiting = '';
  const theme = () => { const cs = getComputedStyle(root); return starTheme(document.body.classList.contains('cu-night'), Object.fromEntries(TOKENS.map((n) => [n, cs.getPropertyValue(n).trim()]))); };
  const draw = () => {
    if (!info) return;
    const k = JSON.stringify([info, order, pick, lang, document.body.className]);
    if (k === drawn) return;
    drawn = k; svg.innerHTML = starMarkup(info, order, pick, lang, price, theme());
  };
  const stop = () => { clearTimeout(timer); timer = 0; waiting = ''; };
  const show = (id) => { stop(); pick = [id.slice(0, -1), +id.slice(-1)]; draw(); };
  svg.addEventListener('pointerover', (e) => {
    const id = e.target.closest('[data-pick]')?.dataset.pick;
    if (!id) { stop(); return; }
    if (e.pointerType === 'touch' || id === waiting || (pick && pick.join('') === id)) return;
    if (!pick) { show(id); return; }
    stop(); waiting = id; timer = setTimeout(() => show(id), REST);
  });
  svg.addEventListener('pointerleave', stop);
  svg.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) return close();
    const b = e.target.closest('[data-buy]');
    if (b) {
      const s = info.strands.find((x) => x.key === b.dataset.buy.slice(0, -1)), i = +b.dataset.buy.slice(-1);
      if (i >= s.stage && (i === s.stage || !s.open)) buy(s.key); // the rules say why when it is not possible
      return;
    }
    const id = e.target.closest('[data-pick]')?.dataset.pick;
    if (id) show(id);
  });
  return {
    render(next, taken, l, cost) { info = next; order = taken; lang = l; price = cost; draw(); },
    reset() { stop(); pick = null; drawn = ''; svg.innerHTML = ''; },
  };
}

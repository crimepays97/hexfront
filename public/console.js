// console.js - Geld-/Status-Konsole links unten am Bildschirm (#console, Stil: console.css), Echtzeit-Umbau.
// Zeigt: Namen beider Spieler mit Online-Punkt, lebende Einheiten, Tick-Leiste ("Tick in 14 s" / "Start in 3"), Geld und Einnahmen/s (+10 %-Zeichen).
// Keine Tasten mehr. Die Gesichter zeichnen drawMoneyFace aus instruments3d.js (2D) hochaufgeloest auf je ein Canvas; neu gezeichnet wird nur bei
// Zustands-, Sprach-, Groessen- oder Schriftaenderung. Texte und Zahlen kommen aus console-view.js (rein, ohne DOM).
// Dieses Modul setzt auch das Layout: Eck-Layout ab 780 px Fensterbreite, sonst flat (am unteren Rand, ueber dem Tablet).
import * as INS from './instruments3d.js';
import { drawLedInt } from './instruments.js';
import { uiKey, onChange, ui } from './colors.js';
import { skin } from './skin.js';
import { draggable, sizable, sizeOf } from './winmgr.js';
import { FACTIONS, logoSvg } from './factions.js';
import { ui2Sync, ui2Active } from './ui2.js';
import { uiIcon, uiIconImage } from './ui-icons.js';
import { txt, playerRows, resourceModel, scoreModel, incomeModel, moneyValue, tickModel } from './console-view.js';

export const FLAT_BELOW = 780; // window width below which tablet and console lie flat at the bottom edge (tablet never smaller than 440 px wide)
const clamp = (lo, v, hi) => Math.min(hi, Math.max(lo, v));
const RES_W = 230, RES_H = 56; // the resource faces: a third of the money face (oil and chips side by side above it, in one panel)
let lastRes = null;
const MONEY_W = 680, MONEY_H = 120; // logical drawing sizes: the faces are drawn as designed, then scaled onto the canvas
let lang = 'de', scale = 1, last = null;
let sig = new WeakMap();
// Sizes are read from the page only after something that can have changed them (V789). Every reading in between made the browser lay the whole page
// out anew, several times in one update (about 10 ms four times a second in a big battle). GEO counts up when a watched part changes its size,
// the window changes, a part was dragged, the screen changes, and once a second for everything else.
let GEO = 1, geoAt = 0, geoScreen = null;
const WID = new WeakMap(), watched = new WeakSet();
const RO = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { GEO++; }) : null;
if (typeof addEventListener === 'function') for (const ev of ['resize', 'hf-layout-change']) addEventListener(ev, () => { GEO++; });
const watch = (e) => { if (RO && e && !watched.has(e)) { watched.add(e); RO.observe(e); } };
function widthOf(cv) {
  if (!RO) return cv.offsetWidth;
  watch(cv);
  let c = WID.get(cv); if (!c || c.g !== GEO) WID.set(cv, c = { g: GEO, w: cv.offsetWidth });
  return c.w;
}
let iconRev = 0; // the new symbols load as images: when one arrives the faces are drawn again (V555)
const onIcon = () => { iconRev++; if (typeof redraw === 'function') redraw(); };
/** Draws the symbol `name` as a square of side `s` at x, y on a canvas face; false while the image still loads (the caller draws the old picture then). */
function icon(g, name, color, x, y, s) { const im = uiIconImage(name, color, 64, onIcon); if (!im) return false; g.drawImage(im, x, y, s, s); return true; }

/** The money and income figures in the monochrome table style: plain light digits on the glass, a small $ in front, a hairline below. */
function cleanFace(g, w, h, value, lang, income) {
  const hi = ui('#e8fbff'), dim = ui('#6cc8de'), base = h * 0.8, font = (px) => `${px}px ShareTechMono, 'Courier New', monospace`;
  g.textBaseline = 'alphabetic';
  const n = value === null ? '—' : Math.floor(value).toLocaleString(lang === 'en' ? 'en-US' : 'de-DE');
  g.font = font(h * 0.36); g.fillStyle = dim; g.textAlign = 'right';
  const isz = h * 0.42; let sw = isz; // the coin symbol instead of the $ character (V555)
  if (!icon(g, 'money', dim, w - 8 - isz, base - isz * 0.96, isz)) { g.fillText('$', w - 8, base); sw = g.measureText('$').width; }
  g.font = font(h * 0.86); g.fillStyle = hi; g.fillText(n, w - 8 - sw - h * 0.1, base);
  g.globalAlpha = 0.45; g.fillStyle = ui('#2cc4e6'); g.fillRect(4, h - 4, w - 8, 2); g.globalAlpha = 1;
}
export const hasFaces = () => typeof INS.drawMoneyFace === 'function';

/** Draws onto a canvas whose CSS size is its layout size: backing store = CSS size * device pixel ratio * layout scale, logical size lw x lh. */
function paint(canvas, lw, lh, fn) {
  const r = Math.min(3, (window.devicePixelRatio || 1) * scale * Math.max(1, ui2Active() ? sizeOf('console') : 1)); // sharper when the player made it bigger
  const bw = Math.max(1, Math.round(canvas.offsetWidth * r)), bh = Math.max(1, Math.round(canvas.offsetHeight * r));
  if (canvas.width !== bw || canvas.height !== bh) { canvas.width = bw; canvas.height = bh; }
  const g = canvas.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, bw, bh);
  g.setTransform(bw / lw, 0, 0, bh / lh, 0, 0);
  fn(g, lw, lh);
  return bw + 'x' + bh;
}
function drawMoney(value) {
  const cv = document.getElementById('moneyCv');
  const cw = widthOf(cv); if (!cw) return;
  const s = [value, lang, cw, scale, window.devicePixelRatio, hasFaces(), uiKey(), iconRev].join('|');
  if (sig.get(cv) === s) return; sig.set(cv, s);
  paint(cv, MONEY_W, MONEY_H, (g, w, h) => (skin() === 'desert' && hasFaces() ? INS.drawMoneyFace(g, w, h, value, lang, AMBER) : cleanFace(g, w, h, value, lang, false)));
}
/** Desert skin: the money as a seven-segment display in amber (the LED face of the old table, instruments3d.js). */
const AMBER = { on: '#ffb21a', off: 'rgba(255,178,26,0.08)' };
/** The small green face under the money: income per second (half the size of the money face). null = dark (spectator). */
function drawIncome(value) {
  const cv = document.getElementById('incCv');
  const cw = cv && widthOf(cv); if (!cw) return;
  const s = [value, lang, cw, scale, window.devicePixelRatio, hasFaces(), uiKey()].join('|');
  if (sig.get(cv) === s) return; sig.set(cv, s);
  paint(cv, MONEY_W, MONEY_H, (g, w, h) => cleanFace(g, w, h, value, lang, true));
}
/** One pixel picture: rows of '#' (light), 'o' (dim) and '.' (empty), drawn square by square so it matches the pixel face of the letters. */
const PIX = {
  oil: ['.....#.....', '....###....', '....###....', '...#####...', '...#####...', '..#######..', '..##oo###..', '.###o######', '.###o######', '.##########', '.##########', '..########.', '...#####...'].map((r) => r.padEnd(11, '.').slice(0, 11)),
  scrap: ['....#..#....', '...###.###...', '..#########..', '.###.###.###.', '#####...#####', '.###.###.###.', '..#########..', '...###.###...', '....#..#....'],
  shard: ['.....#.....', '....###....', '...##o##...', '..###o###..', '.####o####.', '..###o###..', '...##o##...', '....###....', '.....#.....'],
  chip: ['..#.#.#.#..', '.#########.', '##ooooooo##', '.#o#####o#.', '##o#...#o##', '.#o#...#o#.', '##o#...#o##', '.#o#####o#.', '##ooooooo##', '.#########.', '..#.#.#.#..'],
};
function pixels(g, rows, x, y, p, hi, dim) {
  rows.forEach((row, r) => { for (let c = 0; c < row.length; c++) { const k = row[c]; if (k === '.') continue; g.fillStyle = k === 'o' ? dim : hi; g.fillRect(x + c * p, y + r * p, p, p); } });
}
/** A resource face (oil, microchips): pixel picture in front, the number in the digits of the money face, smaller; the change per second beside the picture
 *  (a pixel arrow up in light, down in red, a dash when nothing changes). */
function resFace(g, w, h, kind, value, rate, dry, lang) {
  if (skin() === 'desert' && hasFaces()) return resLed(g, w, h, kind, value, rate, dry, lang);
  const hi = ui('#e8fbff'), dim = ui('#6cc8de'), bad = '#ff9d96', base = h * 0.8, font = (px) => `${px}px ShareTechMono, 'Courier New', monospace`, loc = lang === 'en' ? 'en-US' : 'de-DE';
  const rows = PIX[kind], p = Math.max(2, Math.floor((h * 0.74) / rows.length));
  const isz = h * 0.62; if (!icon(g, kind, dry && kind === 'oil' ? bad : hi, 8, (h - isz) / 2, isz)) pixels(g, rows, 8, (h - rows.length * p) / 2 - 1, p, dry && kind === 'oil' ? bad : hi, dry && kind === 'oil' ? '#a8564f' : dim);
  g.textBaseline = 'alphabetic';
  g.font = font(h * 0.86); g.fillStyle = dry && kind === 'oil' ? bad : hi; g.textAlign = 'right';
  g.fillText(value === null ? '—' : Math.floor(value).toLocaleString(loc), w - 8, base);
}
/** Desert skin: the same face as the money (dark glass with scanlines, amber seven-segment digits), smaller; the pixel picture stands where the $ stands. */
function resLed(g, w, h, kind, value, rate, dry, lang) {
  const on = dry && kind === 'oil' ? '#ff6a5a' : AMBER.on, off = dry && kind === 'oil' ? 'rgba(255,106,90,0.08)' : AMBER.off, loc = lang === 'en' ? 'en-US' : 'de-DE';
  INS.bevelPath(g, 2, 2, w - 4, h - 4, 8, 5); g.fillStyle = ui('#021019'); g.fill();
  g.save(); g.clip(); g.fillStyle = 'rgba(79,230,255,.06)'; for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
  const cells = 5, dh = h * 0.62, cw = 24;
  g.shadowColor = on; g.shadowBlur = 5; drawLedInt(g, value, w - 12, (h - dh) / 2, cw, dh, cells, on, off); g.shadowBlur = 0;
  g.restore();
  g.strokeStyle = ui('#2cc4e6'); g.lineWidth = 2; g.save(); g.shadowColor = ui('#2cc4e6'); g.shadowBlur = 6; INS.bevelPath(g, 2, 2, w - 4, h - 4, 8, 5); g.stroke(); g.restore();
  const rows = PIX[kind], p = Math.max(2, Math.floor((h * 0.7) / rows.length)), bad = '#ff9d96', hi = AMBER.on;
  const isz = h * 0.6; if (!icon(g, kind, dry && kind === 'oil' ? bad : hi, 10, (h - isz) / 2, isz)) pixels(g, rows, 10, (h - rows.length * p) / 2, p, dry && kind === 'oil' ? bad : hi, dry && kind === 'oil' ? '#a8564f' : '#a86f10');
}
function drawRes(id, kind, value, rate, dry) {
  const cv = document.getElementById(id);
  const cw = cv && widthOf(cv); if (!cw) return;
  const s = [value, rate, dry, lang, cw, scale, window.devicePixelRatio, uiKey(), iconRev].join('|');
  if (sig.get(cv) === s) return; sig.set(cv, s);
  paint(cv, RES_W, RES_H, (g, w, h) => resFace(g, w, h, kind, value, rate, dry, lang));
}
/** The money counts on every 0.1 s of the match (moneyBetween; looked at more often, drawn only when the figure changes), between the drawings of the whole console (every 0.25 s) and between two bookings (Bene 29.12.2026). */
let counting = 0;
function count() {
  const now = last?.rt.moneyNow?.();
  if (now === null || now === undefined || document.hidden) return;
  const v = moneyValue({ ...last.rt, money: now }); if (v !== last.money) drawMoney(last.money = v);
}
function redraw() {
  if (!last) return;
  drawMoney(last.money);
  drawIncome(last.income);
  if (lastRes) { drawRes('oilCv', 'oil', lastRes.oil, lastRes.oilRate, lastRes.dry); drawRes('chipCv', lastRes.chipKind || 'chip', lastRes.chips, lastRes.chipRate, false); if (lastRes.cartel) drawRes('shardCv', 'shard', lastRes.shards, lastRes.shardRate, false); }
}

onChange((k) => { if (k === 'ui') redraw(); });

/** Layout of both controls from the window size: corner layout >= 780 px, else flat. Sets --ts (tablet) and --cs (console) on :root. */
export function layout() {
  const vw = window.innerWidth, flat = vw < FLAT_BELOW;
  const ts = flat ? 1 : clamp(540, 0.42 * vw, 760) / 640, cs = flat ? 1 : clamp(300, 0.30 * vw, 520) / 440;
  const st = document.documentElement.style;
  st.setProperty('--ts', String(ts)); st.setProperty('--cs', String(cs));
  for (const id of ['tablet', 'console']) { const el = document.getElementById(id); if (el) el.classList.toggle('flat', flat); }
  scale = cs;
  redraw();
  return { flat, ts, cs };
}

export function mount() {
  const c = document.getElementById('console');
  if (!c.dataset.drag) { c.dataset.drag = '1'; draggable(c, 'console', '.c-head'); sizable(c, { hud: true, ox: 0, oy: 1 }); addEventListener('hf-layout-change', () => { sig = new WeakMap(); redraw(); }); } // the resources can be moved like the other panels (Ben 19.12.2026)
  c.innerHTML = '<div class="cpanel" id="cMain"><div class="hb-tick c-head"><span class="hb-tl">' + (document.documentElement.lang === 'en' ? 'Resources' : 'Ressourcen') + '</span></div><div id="cStat">' +
    '<div id="tick" data-mode="idle"><i id="wheel" aria-hidden="true"></i><div id="tickT"></div></div></div>' +
    '<div id="oilbox"><div class="rbox"><div class="cu-t" id="cuOil"><i></i><b></b></div><canvas id="oilCv" role="img"></canvas><div class="rinc" id="oilInc"></div><button type="button" class="rqs" id="oilQs" data-res="oil"></button></div><div class="rbox"><div class="cu-t" id="cuChip"><i></i><b></b></div><canvas id="chipCv" role="img"></canvas><div class="rinc" id="chipInc"></div><button type="button" class="rqs" id="chipQs" data-res="chip"></button></div><div class="rbox" id="shardBox" hidden><div class="cu-t" id="cuShard"><i></i><b></b></div><canvas id="shardCv" role="img"></canvas><div class="rinc" id="shardInc"></div></div></div>' +
    '<div id="cMoney"><div class="cu-t" id="cuMoney"><i></i><b></b></div><canvas id="moneyCv" role="img"></canvas><div id="cInc"><span id="incBonus" hidden></span><span id="incT"></span></div></div></div>';
  // time left and the balance of power sit at the top centre
  const score = document.createElement('div'); score.id = 'scorebox'; score.hidden = true;
  // Bene 23.12.2026: no captions; the points are the big numbers running towards the cup in the middle, the house bar carries no symbol (removed V643)
  const line = (d) => '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '"/></svg>';
  const CUP = line('M8 4h8v5.5a4 4 0 0 1-8 0zM8 6H4.5c0 3 1.5 4.6 3.8 4.9M16 6h3.5c0 3-1.5 4.6-3.8 4.9M12 13.500v3.500M8.500 20h7M10 20l.500-3h3l.500 3');
  const num = (w) => `<b class="sc-num ${w.toLowerCase()}" id="scT${w}"><span id="scT${w}N"></span></b>`, track = (w) => `<div class="sc-track ${w.toLowerCase()}"><i id="scT${w}Fill"></i></div>`;
  // Bene 23.12.2026: the points sit in the top row between the two names; the match clock rides on the middle of the ticker below
  score.innerHTML = '<div class="sc-top"><span class="sc-nm me" id="scNmMe"></span>' +
    '<div class="sc-town" id="scTown">' + num('Me') + track('Me') + '<span class="sc-cup">' + CUP + '<i id="scWarn" aria-hidden="true">!</i></span>' + track('Foe') + num('Foe') + '</div>' +
    '<span class="sc-nm foe" id="scNmFoe"></span></div>' +
    '<div class="sc-houses" id="scHouses" hidden><b class="me" id="scHMe"></b><div class="sc-hbar"><i class="me" id="scHBMe"></i><i class="none" id="scHBNone"></i><i class="foe" id="scHBFoe"></i></div><b class="foe" id="scHFoe"></b></div>' +
    '<div class="sc-clock"><div id="scTick" role="timer" hidden><i id="scTickFill"></i></div><span id="scTickT"></span><div id="scTime" role="timer"></div></div><div id="koT" role="timer" hidden></div>'; // the 20 s ticker: the houses are paid at every tick
  (document.getElementById('hud') || document.body).append(score);
  sizable(score, { ox: 0.5, oy: 0 }, 'u2:score'); // the player can make it bigger or smaller; it stays at the top centre, there is no move grip (Bene 23.12.2026)
  c.addEventListener('click', (e) => { const rb = ui2Active() && e.target.closest('.rbox'); if (rb && !e.target.closest('.rqs')) { const bt = rb.querySelector('.rqs'); if (bt && !bt.disabled && !bt.hidden) bt.click(); return; } const q = e.target.closest('.rqs'); if (q && !q.disabled) window.dispatchEvent(new CustomEvent('hf-quicksell', { detail: q.dataset.res })); });
  // oil and microchips sit in the same panel as the money (the row `#oilbox` above it), smaller
  window.addEventListener('resize', layout);
  window.addEventListener('orientationchange', layout);
  layout();
  if (typeof FontFace !== 'undefined' && document.fonts) { // Share Tech Mono (OFL): redraw once loaded, the canvas would use the fallback font otherwise
    const ff = new FontFace('ShareTechMono', 'url(/fonts/ShareTechMono-Regular.ttf)');
    ff.load().then(() => { document.fonts.add(ff); for (const cv of c.querySelectorAll('canvas')) sig.delete(cv); redraw(); }).catch(() => {});
  }
}

/** Money, oil and chips as plain text: the new Classic on a PC shows this instead of the seven-segment faces (classic-bar.css). */
function cuText(inc) {
  const de = lang !== 'en', loc = de ? 'de-DE' : 'en-US', n = (v) => (v === null || v === undefined ? '-' : v.toLocaleString(loc));
  const put = (id, label, value) => { const e = document.getElementById(id); if (!e) return; if (e.firstChild.textContent !== label) e.firstChild.textContent = label; if (e.lastChild.textContent !== value) e.lastChild.textContent = value; };
  const rate = (r) => (r < 0 ? '−' : '+') + Math.abs(r || 0).toLocaleString(loc) + '/s';
  put('cuMoney', (de ? 'Geld' : 'Money') + (inc.value === null ? '' : ' · ' + (inc.value < 0 ? '−' : '+') + Math.abs(inc.value).toLocaleString(loc) + ' $/s'), n(last.money) + (last.money === null ? '' : ' $'));
  put('cuOil', (de ? 'Öl ' : 'Oil ') + rate(lastRes.oilRate), n(lastRes.oil));
  put('cuChip', (lastRes.chipKind === 'scrap' ? (de ? 'Schrott ' : 'Scrap ') : 'Chips ') + rate(lastRes.chipRate), n(lastRes.chips));
  put('cuShard', (de ? 'Splitter ' : 'Shards ') + rate(lastRes.shardRate), n(lastRes.shards));
}
const setText = (id, text) => { const el = document.getElementById(id); if (el && el.textContent !== text) el.textContent = text; };
let lastFrac = 0, lastTickFrac = 0, lastTown = null;

/** The two names sit at their side of the score box (mine left, over my share of the bar): online dot, name, the enemy's +10 % sign. */
function names(rt) {
  const t = txt(rt.lang), rows = playerRows(rt);
  for (const [r, id] of [[rows[0], 'scNmMe'], [rows[1], 'scNmFoe']]) {
    const el = document.getElementById(id), key = JSON.stringify([r, rt.lang]);
    if (el.dataset.key === key) continue;
    el.dataset.key = key; el.textContent = '';
    const dot = document.createElement('i'); dot.className = 'dot ' + (r.online ? 'on' : 'off'); dot.title = r.online ? t.online : t.offline; dot.setAttribute('role', 'img'); dot.setAttribute('aria-label', dot.title);
    const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = r.name; tip(nm, r.name);
    el.append(dot);
    if (r.fac && FACTIONS[r.fac]) { const f = document.createElement('span'); f.className = 'fac'; f.style.color = r.fac === 'cartel' ? '#e4e6ea' : `color-mix(in srgb, ${FACTIONS[r.fac].color} 82%, #fff)`; /* the cartel's own colour is black: light on the dark box */ f.dataset.fac = r.fac; f.title = FACTIONS[r.fac][rt.lang === 'en' ? 'en' : 'de'].name; f.innerHTML = logoSvg(r.fac); el.append(f); }
    el.append(nm);
    if (r.bonus) { const b = document.createElement('span'); b.className = 'bonus'; b.textContent = t.bonus; b.title = t.bonusTip; el.append(b); }
  }
}

/** Sets --hb-h on :root to the height the bottom bars take from the window bottom edge (stacked bars add up) while playing, 0 otherwise; console.css lifts the console by it. */
let liftKey = '';
function liftAboveBars(play) {
  const key = play + '|' + GEO + '|' + ui2Active(); if (RO && key === liftKey) return; liftKey = key; // nothing has changed its size or place since it was measured
  let h = 0; watch(document.getElementById('console')); for (const id of ['hotbar', 'fortbar', 'tacbar', 'yardbar']) watch(document.getElementById(id));
  // the console stands lower left: it is lifted above the bars that lie under it, not above those in the right half
  const cn = document.getElementById('console'), r0 = cn && cn.getBoundingClientRect(), cr = cn ? { left: r0.left, right: r0.left + (ui2Active() ? cn.offsetWidth : r0.width) } : { left: 0, right: window.innerWidth };
  if (play) for (const id of ['hotbar', 'fortbar', 'tacbar', 'yardbar']) { const e = document.getElementById(id); if (!e || !e.offsetHeight) continue; const r = e.getBoundingClientRect(); if (r.left < cr.right && r.right > cr.left) h = Math.max(h, Math.round(window.innerHeight - r.top)); }
  const st = document.documentElement.style;
  if (st.getPropertyValue('--hb-h') !== h + 'px') st.setProperty('--hb-h', h + 'px');
}

/** A hint of the browser; in the new "Classic" the info window tells it (match-info.js), there only screen readers get it. */
const tip = (e, s) => { const alt = document.body.classList.contains('laycl'), k = alt + s; if (e._tip === k) return; e._tip = k; if (alt) { e.removeAttribute('title'); e.setAttribute('aria-label', s); } else e.title = s; };
/** rt: the state object game.js hands to tabUpdate (see console-view.js). Spectators (seat null) get dark money and income faces. */
export function update(rt) {
  lang = rt.lang === 'en' ? 'en' : 'de';
  const t = txt(lang), inc = incomeModel(rt);
  const cn = document.getElementById('console'); if (cn.dataset.screen !== rt.screen) cn.dataset.screen = rt.screen;
  ui2Sync(rt.screen);
  { const now = typeof performance === 'object' ? performance.now() : 0; if (rt.screen !== geoScreen || now - geoAt > 1000) { geoScreen = rt.screen; geoAt = now; GEO++; } }
  liftAboveBars(rt.screen === 'play'); // in play the unit bar (hotbar.js, fixed at the bottom) must not cover the console
  last = { money: rt.moneyNow ? moneyValue({ ...rt, money: rt.moneyNow() }) : moneyValue(rt), income: inc.value, rt };
  if (!counting) counting = setInterval(count, 33);
  names(rt);
  const sc = scoreModel(rt), sb = document.getElementById('scorebox');
  { const k = rt.ko, e = document.getElementById('koT'), me = rt.me === 1 ? 1 : 0; e.hidden = !k; if (k) { const tm = `${Math.floor(k.secs / 60)}:${String(k.secs % 60).padStart(2, '0')}`; e.classList.toggle('foe', k.team !== me); e.textContent = lang === 'en' ? `${k.team === me ? 'Win' : 'Defeat'} by K.O. in ${tm}` : `${k.team === me ? 'Sieg' : 'Niederlage'} durch K.O. in ${tm}`; } } // ko.js
  sb.hidden = rt.screen !== 'play' && rt.screen !== 'spect'; sb.classList.toggle('urgent', sc.urgent);
  setText('scTime', sc.time); tip(document.getElementById('scTime'), sc.timeAria);
  // the town points: the holder's number glows, and every point earned floats up as a +1 (the score box is the one place where the player sees that the town pays)
  const hs = document.getElementById('scHouses'); hs.hidden = !sc.hasHouses; tip(hs, sc.housesTip); setText('scHMe', String(sc.hMe)); setText('scHFoe', String(sc.hFoe));
  { // the two colours share the whole bar by the houses held; the border between them is where the two shares meet
    const free = sb.classList.contains('sc-alt') ? sc.hNone : 0, held = sc.hMe + sc.hFoe, sum = held + free, me = sum ? sc.hMe / sum : 0.5, none = document.getElementById('scHBNone'); // the new "Classic" (Bene 28.12.2026): the houses nobody holds as a third, grey part in the middle
    for (const [id, v] of [['scHBMe', me], ['scHBNone', sum ? free / sum : 0], ['scHBFoe', sum ? sc.hFoe / sum : 0.5]]) { const e = document.getElementById(id); e.style.flexGrow = String(v); if (id !== 'scHBMe') e.hidden = !v; }
    document.getElementById('scHBMe').hidden = !me; setText('scHBNone', free / (sum || 1) >= 0.08 ? String(free) : ''); // the number only where it has room
    document.getElementById('scHBNone').parentElement.dataset.n = String(free); // the new Classic writes it in the middle of the bar
    const hs2 = document.getElementById('scHouses'); hs2.dataset.none = sum ? '' : '1';
 }
  setText('scTMeN', String(sc.tMe)); setText('scTFoeN', String(sc.tFoe));
  const tw = document.getElementById('scTown'); tip(tw, (sc.contest ? sc.warn : sc.townTip) + ' (' + sc.target + ')'); tw.dataset.hold = sc.hold; tw.dataset.contest = sc.contest ? '1' : '';
  if (lastTown) for (const [id, v, p] of [['scTMe', sc.tMe, lastTown[0]], ['scTFoe', sc.tFoe, lastTown[1]]]) if (v > p && v - p <= 5) { const el = document.createElement('i'); el.className = 'plus'; el.textContent = '+' + (v - p); document.getElementById(id).append(el); setTimeout(() => el.remove(), 1100); }
  lastTown = [sc.tMe, sc.tFoe];
  for (const [id, v] of [['scTMeFill', sc.tMe], ['scTFoeFill', sc.tFoe]]) document.getElementById(id).style.width = Math.min(100, (100 * v) / sc.target).toFixed(1) + '%';
  const res = resourceModel(rt);
  lastRes = res ? { oil: res.oilN, oilRate: res.oilRate, chips: res.chipN, chipKind: res.chipKind, chipRate: res.chipRate, scrapMen: res.scrapMen, scrapPer: res.scrapPer, cartel: res.cartel, noChip: res.noChip, shards: res.shardN, shardRate: res.shardRate, shardLabel: res.shardLabel, dry: res.dry, oilLabel: res.label, chipLabel: res.chipsLabel } : { oil: null, oilRate: 0, chips: null, chipRate: 0, dry: false, oilLabel: t.oil, chipLabel: t.chips };
  { const sell = ui2Active() ? (lang === 'en' ? ' · click: sell' : ' · Klick: verkaufen') : ''; document.getElementById('oilCv').title = lastRes.oilLabel + sell; document.getElementById('chipCv').title = lastRes.chipLabel + (lastRes.chipKind === 'scrap' ? '' : sell); }
  const loc = lang === 'en' ? 'en-US' : 'de-DE', rate = (id, r, v) => { const e = document.getElementById(id), tx = v === null ? '' : (r < 0 ? '− ' : '+ ') + Math.abs(r).toLocaleString(loc) + '/s'; setText(id, tx); e.classList.toggle('neg', r < 0); };
  rate('oilInc', lastRes.oilRate, lastRes.oil); rate('chipInc', lastRes.chipRate, lastRes.chips);
  { const sb = document.getElementById('shardBox'), on = !!lastRes.cartel; sb.hidden = !on; document.getElementById('chipCv').parentElement.hidden = !!lastRes.noChip; /* the Cartel and Krasny Vektor have no microchips */ if (on) { document.getElementById('shardCv').title = lastRes.shardLabel; rate('shardInc', lastRes.shardRate, lastRes.shards); } } // the Cartel's third resource: diamond shards from the drug lab
  if (lastRes.chipKind === 'scrap' && lastRes.chips !== null) { // the sum of the Rebels: infantrymen on the field times their scrap per second, as it stands right now
    const ci = document.getElementById('chipInc'), per = String(lastRes.scrapPer).replace('.', lang === 'en' ? '.' : ',');
    setText('chipInc', `${lastRes.scrapMen} × ${per} = + ${lastRes.chipRate.toLocaleString(loc)}/s`);
    ci.title = lang === 'en' ? `${lastRes.scrapMen} infantrymen on the field make ${per} scrap per second each` : `${lastRes.scrapMen} Infanteristen auf dem Feld machen je ${per} Schrott pro Sekunde`;
  }
  { // quick sell: the last percent chosen in a sell window (default 50 %) of the stock; scrap (Rebels) cannot be sold
    const pct = [25, 50, 75, 100].includes(rt.sellPct) ? rt.sellPct : 50, word = 'Quicksell';
    for (const [id, have, off] of [['oilQs', lastRes.oil, false], ['chipQs', lastRes.chips, lastRes.chipKind === 'scrap']]) {
      const q = document.getElementById(id); if (!q) continue;
      const n = have === null || have === undefined ? 0 : (pct === 100 ? have : Math.floor((have * pct) / 100));
      { const lab = `${word} · ${pct} %`; if (q.dataset.lab !== lab) { q.dataset.lab = lab; q.innerHTML = uiIcon('quicksell', 13) + '<span>' + lab + '</span>'; } } q.hidden = off; q.disabled = rt.seat === null || rt.seat === undefined || rt.screen !== 'play' || n < 1;
      q.title = lang === 'en' ? `Sell ${pct} % of the stock (${n.toLocaleString('en-US')}); the percent is set in the sell window` : `${pct} % vom Lager verkaufen (${n.toLocaleString('de-DE')}); die Prozent stellst du im Verkaufsfenster ein`;
    }
  }
  const tk = tickModel(rt), el = document.getElementById('tick'), wheel = document.getElementById('wheel');
  if (el.dataset.mode !== tk.mode) el.dataset.mode = tk.mode;
  setText('tickT', tk.mode === 'tick' ? tk.secs + ' s' : tk.text);
  el.title = tk.mode === 'tick' ? tk.text : '';
  wheel.style.transition = tk.frac < lastFrac - 0.4 ? 'none' : ''; // snap back to empty after a tick instead of turning backwards
  lastFrac = tk.frac;
  wheel.style.setProperty('--p', (tk.frac * 100).toFixed(1));
  // under the score: the bar fills steadily until the next wave (ui() runs every 250 ms, a linear 250 ms transition makes it stepless)
  const st = document.getElementById('scTick'), sf = document.getElementById('scTickFill');
  st.hidden = tk.mode !== 'tick';
  if (!st.hidden) {
    sf.style.transition = tk.frac < lastTickFrac - 0.4 ? 'none' : 'transform .25s linear';
    sf.style.transform = 'scaleX(' + Math.min(1, tk.frac + 0.25 / (rt.tickSecs || 20)).toFixed(4) + ')'; // aim at where it will be when the transition ends
    setText('scTickT', tk.secs + ' s'); tip(st, tk.text);
  }
  lastTickFrac = tk.frac;
  const b = document.getElementById('incBonus'); b.hidden = !inc.bonus; setText('incBonus', inc.sign ?? t.bonus); b.title = inc.tip ?? t.bonusTip;
  const it = document.getElementById('incT'); it.hidden = inc.value === null;
  setText('incT', inc.value === null ? '' : (inc.value < 0 ? '− ' : '+ ') + Math.abs(inc.value).toLocaleString(lang === 'en' ? 'en-US' : 'de-DE') + ' $/s'); it.classList.toggle('neg', inc.value < 0); it.title = t.incomeAria;  cuText(inc);
  const sa = (id, label, v) => { const e = document.getElementById(id); const a = label + ' ' + v; if (e && e.getAttribute('aria-label') !== a) e.setAttribute('aria-label', a); };
  sa('moneyCv', t.moneyAria, last.money === null ? '-' : last.money);
  redraw();
}

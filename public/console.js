// console.js - Tasten-/Geld-Konsole links unten am Bildschirm (#console, Stil: console.css).
// Vier echte <button> (#kUndo #kNew #kSpeed #kReady) und ein Geld-<canvas> (#moneyCv). Die Gesichter zeichnen drawKeyFace und
// drawMoneyFace aus instruments3d.js (2D-Zeichenfunktionen) hochaufgeloest auf je ein Canvas; neu gezeichnet wird nur bei Zustands-,
// Sprach-, Groessen- oder Schriftaenderung. Zustaende kommen aus instruments.js (game.js rechnet sie und reicht sie in update(m) durch).
// Dieses Modul setzt auch das Layout beider Bedienelemente: Eck-Layout ab 780 px Fensterbreite, sonst flat (untereinander am unteren Rand).
import * as INS from './instruments3d.js';
import { uiKey, onChange } from './colors.js';
import { statusOf, T as HEAD_T } from './tablet-head.js';
import { STEP_TEXT } from './army-status.js';

export const FLAT_BELOW = 780; // window width below which tablet and console lie flat at the bottom edge (tablet never smaller than 440 px wide)
export const NAMES = ['undo', 'new', 'speed', 'ready'];
export const IDS = { undo: 'kUndo', new: 'kNew', speed: 'kSpeed', ready: 'kReady' };
const LABELS = {
  de: { undo: 'Rückgängig', new: 'Neues Spiel', speed: 'Tempo', ready: 'Bereit', money: 'Geld' },
  en: { undo: 'Undo', new: 'New game', speed: 'Speed', ready: 'Ready', money: 'Cash' },
};
const clamp = (lo, v, hi) => Math.min(hi, Math.max(lo, v));
const LOGICAL_H = 320, MONEY_W = 680, MONEY_H = 150; // logical drawing sizes: the faces are drawn as designed, then scaled onto the canvas
let lang = 'de', scale = 1, last = null;
const sig = new WeakMap();

// Plain stand-in while instruments3d.js has no 2D draw functions yet (keeps the page usable)
function fallbackKey(g, w, h, name, state, extra, lg) {
  g.fillStyle = state === 'locked' ? '#0a1217' : '#06141b'; g.fillRect(0, 0, w, h);
  g.strokeStyle = state === 'locked' ? '#1d3a44' : '#2cc4e6'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
  g.fillStyle = '#4fe6ff'; g.font = `${h * 0.18}px monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(((LABELS[lg] || LABELS.de)[name] || name).toUpperCase() + (extra ? ' ' + extra : ''), w / 2, h / 2);
}
function fallbackMoney(g, w, h, value) {
  g.fillStyle = '#021019'; g.fillRect(0, 0, w, h); g.fillStyle = '#3dff5e'; g.font = `${h * 0.5}px monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(value === null ? 'aus' : '$ ' + Math.floor(value), w / 2, h / 2);
}
export const hasFaces = () => typeof INS.drawKeyFace === 'function' && typeof INS.drawMoneyFace === 'function';

/** Draws onto a canvas whose CSS size is its layout size: backing store = CSS size * device pixel ratio * layout scale, logical size lw x lh. */
function paint(canvas, lw, lh, fn) {
  const r = Math.min(3, (window.devicePixelRatio || 1) * scale);
  const bw = Math.max(1, Math.round(canvas.offsetWidth * r)), bh = Math.max(1, Math.round(canvas.offsetHeight * r));
  if (canvas.width !== bw || canvas.height !== bh) { canvas.width = bw; canvas.height = bh; }
  const g = canvas.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, bw, bh);
  g.setTransform(bw / lw, 0, 0, bh / lh, 0, 0);
  fn(g, lw, lh);
  return bw + 'x' + bh;
}
function drawKey(name, state, extra) {
  const btn = document.getElementById(IDS[name]), cv = btn.firstElementChild;
  if (!btn.offsetWidth) return;
  const s = [state, extra, lang, btn.offsetWidth, btn.offsetHeight, scale, window.devicePixelRatio, hasFaces(), uiKey()].join('|');
  if (sig.get(cv) === s) return; sig.set(cv, s);
  const lw = LOGICAL_H * btn.offsetWidth / btn.offsetHeight;
  paint(cv, lw, LOGICAL_H, (g, w, h) => (hasFaces() ? INS.drawKeyFace : fallbackKey)(g, w, h, name, state, extra, lang));
}
function drawMoney(value) {
  const cv = document.getElementById('moneyCv');
  if (!cv.offsetWidth) return;
  const s = [value, lang, cv.offsetWidth, scale, window.devicePixelRatio, hasFaces(), uiKey()].join('|');
  if (sig.get(cv) === s) return; sig.set(cv, s);
  paint(cv, MONEY_W, MONEY_H, (g, w, h) => (hasFaces() ? INS.drawMoneyFace : fallbackMoney)(g, w, h, value, lang));
}
const GREEN = { on: '#3dff5e', off: 'rgba(61,255,94,0.07)' }, REDC = { on: '#ff5555', off: 'rgba(255,85,85,0.10)' };
/** The two small faces under the money: running costs (red, left half) and income (green, right half), half the size of the money face. */
function drawSub(id, value, col) {
  const cv = document.getElementById(id);
  if (!cv || !cv.offsetWidth) return;
  const s = [value, lang, cv.offsetWidth, scale, window.devicePixelRatio, hasFaces(), uiKey()].join('|');
  if (sig.get(cv) === s) return; sig.set(cv, s);
  paint(cv, MONEY_W, MONEY_H, (g, w, h) => hasFaces() && INS.drawMoneyFace(g, w, h, value, lang, col));
}
function redraw() {
  if (!last) return;
  drawMoney(last.money);
  const spect = last.money === null;
  drawSub('upCv', spect ? null : last.upkeep || 0, REDC); // no running costs: the red face shows 0 (K6), it does not stay dark like a broken display
  drawSub('incCv', spect ? null : last.income || 0, GREEN);
  for (const n of NAMES) drawKey(n, last.keys[n] || 'locked', n === 'speed' ? last.speedLabel || '' : '');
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
  c.innerHTML = '<div id="cStat"><div id="top"><span id="hRnd"></span><span id="timer"></span><span class="hp me" id="hMe"></span><span class="hp foe" id="hFoe"></span></div><div id="opp" class="wait"></div><div id="stp"></div></div><div id="cMoney"><span class="cl" id="lMoney"></span><canvas id="moneyCv" role="img"></canvas><div id="cSub"><div class="cs"><span class="cl" id="lUp"></span><canvas id="upCv" role="img"></canvas></div><div class="cs"><span class="cl" id="lInc"></span><canvas id="incCv" role="img"></canvas></div></div></div><div id="cKeys">' +
    NAMES.map((n) => `<button type="button" id="${IDS[n]}" class="ckey" data-key="${n}" data-state="locked" aria-disabled="true"><canvas></canvas></button>`).join('') + '</div>';
  // a click on the income display opens the tab that earns it (menu repair K5)
  const incBox = document.getElementById('incCv')?.parentElement;
  if (incBox) { incBox.style.cursor = 'pointer'; incBox.addEventListener('click', () => document.dispatchEvent(new CustomEvent('hf:open-tab', { detail: 'fac' }))); }
  window.addEventListener('resize', layout);
  window.addEventListener('orientationchange', layout);
  layout();
  if (typeof FontFace !== 'undefined' && document.fonts) { // Share Tech Mono (OFL): redraw once loaded, the canvas would use the fallback font otherwise
    const ff = new FontFace('ShareTechMono', 'url(/fonts/ShareTechMono-Regular.ttf)');
    ff.load().then(() => { document.fonts.add(ff); for (const cv of c.querySelectorAll('canvas')) sig.delete(cv); redraw(); }).catch(() => {});
  }
}

/** Status strip: round, base HP with names (and workers), status text with lamp. m comes from game.js ui(). */
const START_HP = 100; // base life at round start; both bars use the same scale
function status(m) {
  const ht = HEAD_T[m.lang] || HEAD_T.de;
  const set = (id, text) => { const el = document.getElementById(id); if (el.textContent !== text) el.textContent = text; };
  set('hRnd', ht.round(m.rnd));
  const side = (id, team, cls) => {
    const el = document.getElementById(id), name = m.names[team] || (team === m.me ? ht.you : ht.foe), hp = m.hp[team];
    const wk = m.workers && m.workers[team] ? ` · ${ht.workers || 'W'} ${m.workers[team]}` : '';
    const text = `${name} ${hp}${wk}`;
    if (el.textContent !== text) el.textContent = text;
    el.style.setProperty('--f', String(Math.max(0, Math.min(1, hp / START_HP))));
    el.className = 'hp ' + cls;
  };
  side('hMe', m.me, 'me'); side('hFoe', 1 - m.me, 'foe');
  const stp = document.getElementById('stp'), stx = m.step ? (STEP_TEXT[m.lang] || STEP_TEXT.de)[m.step] : '';
  if (stp.textContent !== stx) stp.textContent = stx;
  stp.dataset.step = m.step || '';
  const s = statusOf(m), o = document.getElementById('opp');
  o.className = s.cls; if (o.textContent !== s.text) o.textContent = s.text;
}

/** m: { lang, keys: {undo,new,speed,ready}, speedLabel, money (null = spectator) } */
export function update(m) {
  lang = LABELS[m.lang] ? m.lang : 'de';
  last = { keys: m.keys || {}, speedLabel: m.speedLabel || '', money: m.money === undefined ? null : m.money, income: Math.max(0, (m.nextIncome || 0) + (m.nextUpkeep || 0)), upkeep: m.nextUpkeep || 0 };
  const t = LABELS[lang];
  for (const n of NAMES) {
    const b = document.getElementById(IDS[n]), st = last.keys[n] || 'locked';
    if (b.dataset.state !== st) b.dataset.state = st;
    b.setAttribute('aria-disabled', st === 'locked' ? 'true' : 'false');
    const al = t[n] + (n === 'speed' && last.speedLabel ? ' ' + last.speedLabel : '');
    if (b.getAttribute('aria-label') !== al) b.setAttribute('aria-label', al);
  }
  status(m);
  const sl = (id, text) => { const e = document.getElementById(id); if (e && e.textContent !== text) e.textContent = text; };
  sl('lMoney', lang === 'de' ? 'GELD' : 'CASH'); sl('lUp', lang === 'de' ? 'KOSTEN/RD.' : 'COSTS/RD.'); sl('lInc', lang === 'de' ? 'EINNAHMEN/RD.' : 'INCOME/RD.');
  const rb = document.getElementById(IDS.ready); // a locked Ready key says why in its tooltip
  const why = last.keys.ready === 'locked' && m.step ? (STEP_TEXT[lang] || STEP_TEXT.de)[m.step] : '';
  if (rb.title !== why) rb.title = why;
  const sa = (id, label, v) => { const e = document.getElementById(id); const a = label + ' ' + v; if (e && e.getAttribute('aria-label') !== a) e.setAttribute('aria-label', a); };
  sa('upCv', lang === 'de' ? 'Kosten pro Runde' : 'Costs per round', last.upkeep); sa('incCv', lang === 'de' ? 'Einnahmen pro Runde' : 'Income per round', last.income);
  const mc = document.getElementById('moneyCv'), ma = t.money + ' ' + (last.money === null ? '-' : Math.floor(last.money));
  if (mc.getAttribute('aria-label') !== ma) mc.setAttribute('aria-label', ma);
  redraw();
}

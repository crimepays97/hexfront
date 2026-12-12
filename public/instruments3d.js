// Face drawing for the desk keys (undo, new game, speed, ready) and the money display. Pure 2D canvas code, no three.js:
// the DOM console draws these onto its own canvases. States come from instruments.js (locked|armed|down|waiting|both|pressed|active).
//   drawKeyFace(ctx, w, h, name, state, extra, lang, pressed)   - one key cap face on a w x h canvas (extra = speed counter text like '1/2')
//   drawMoneyFace(ctx, w, h, value, lang)                       - money display (value = null shows the off state)
//   KEY_NAMES, KEY_KEYS (recommended canvas size per key), loadInstrumentFont() (Share Tech Mono, then redraw)
import { drawSegments } from './instruments.js';

export const KEY_NAMES = ['undo', 'new', 'speed', 'ready'];
export const KEY_SIZE = { undo: [320, 280], new: [320, 280], speed: [320, 280], ready: [512, 300] }; // recommended canvas size in px
export const MONEY_SIZE = [680, 150]; // recommended canvas size of the money face

const LABELS = {
  de: { undo: ['RÜCK-', 'GÄNGIG'], new: ['NEUES', 'SPIEL'], speed: ['TEMPO'], ready: ['BEREIT'] },
  en: { undo: ['UNDO'], new: ['NEW', 'GAME'], speed: ['SPEED'], ready: ['READY'] },
  zh: { undo: ['撤销'], new: ['新游戏'], speed: ['加速'], ready: ['准备'] },
};

// One font chain for keys and money label: the same as the tablet (no font file is loaded)
const FONT = 'ShareTechMono, "Courier New", ui-monospace, "Cascadia Mono", Consolas, "Microsoft YaHei", monospace';

// state -> colours; one cyan family, the state shows in edge, ink and glow only (amber = waiting, green = both ready)
const STYLE = {
  locked: { face: '#0a1217', edge: '#1d3a44', ink: '#3d6572', glow: 0 },
  armed: { face: '#06141b', edge: '#2cc4e6', ink: '#4fe6ff', glow: 8, breathe: true },
  down: { face: '#0a2a36', edge: '#9ff6ff', ink: '#bff3ff', glow: 12, pressed: true },
  pressedS: { face: '#0a2a36', edge: '#9ff6ff', ink: '#bff3ff', glow: 12, pressed: true },
  waiting: { face: '#1c1608', edge: '#e0b04a', ink: '#ffd98a', glow: 10, pressed: true },
  both: { face: '#06201a', edge: '#3dff9a', ink: '#aaffd4', glow: 14, pressed: true, lit: true },
  active: { face: '#0a2a36', edge: '#bff3ff', ink: '#ffffff', glow: 16, lit: true },
};
function look(name, state) {
  const k = state === 'pressed' ? 'pressedS' : state;
  const s = STYLE[k] || STYLE.locked;
  return { ...s, pressed: !!s.pressed, lit: !!s.lit, breathe: !!s.breathe, locked: !STYLE[k] || k === 'locked' };
}

function bevelPath(g, x, y, w, h, ct, cb) { // rectangle with chamfered corners (top ct, bottom cb)
  g.beginPath(); g.moveTo(x + ct, y); g.lineTo(x + w - ct, y); g.lineTo(x + w, y + ct); g.lineTo(x + w, y + h - cb); g.lineTo(x + w - cb, y + h); g.lineTo(x + cb, y + h); g.lineTo(x, y + h - cb); g.lineTo(x, y + ct); g.closePath();
}
function cornerMarks(g, x, y, w, h, len) { // four short L brackets at the corners of a box
  g.beginPath();
  for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x + w, y + h, -1, -1], [x, y + h, 1, -1]]) { g.moveTo(cx + sx * len, cy); g.lineTo(cx, cy); g.lineTo(cx, cy + sy * len); }
  g.stroke();
}
// icons in a unit box 0..1, centred at (cx, cy) with side s
function drawIcon(g, name, cx, cy, s) {
  const P = (x, y) => [cx + (x - 0.5) * s, cy + (y - 0.5) * s];
  const mv = (x, y) => g.moveTo(...P(x, y)), ln = (x, y) => g.lineTo(...P(x, y));
  g.beginPath();
  if (name === 'undo') { g.arc(...P(0.5, 0.58), 0.3 * s, 0, Math.PI, true); mv(0.2, 0.58); ln(0.06, 0.4); mv(0.2, 0.58); ln(0.38, 0.42); }
  else if (name === 'new') { mv(0.5, 0.15); ln(0.5, 0.85); mv(0.15, 0.5); ln(0.85, 0.5); }
  else if (name === 'speed') { mv(0.1, 0.2); ln(0.5, 0.5); ln(0.1, 0.8); g.closePath(); mv(0.5, 0.2); ln(0.9, 0.5); ln(0.5, 0.8); g.closePath(); }
  else { mv(0.15, 0.55); ln(0.42, 0.8); ln(0.88, 0.2); }
  g.stroke();
}

export function drawKeyFace(g, w, h, name, st, extra = '', lang = 'de', press = false) {
  const lines = (LABELS[lang] || LABELS.de)[name] || [String(name)], L = look(name, st);
  g.clearRect(0, 0, w, h);
  const m = h * 0.045, bx = m, by = m, bw = w - 2 * m, bh = h - 2 * m, ct = h * 0.10, cb = h * 0.05;
  // face: flat dark, a faint lightening at the top
  bevelPath(g, bx, by, bw, bh, ct, cb);
  const grad = g.createLinearGradient(0, by, 0, by + bh); grad.addColorStop(0, L.face); grad.addColorStop(1, L.face);
  g.fillStyle = L.face; g.fill();
  g.save(); g.clip(); g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(0, 0, w, h * 0.4); g.fillStyle = 'rgba(79,230,255,.06)'; for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1); g.restore();
  const blur = L.glow ? L.glow + (press ? 4 : 0) : 0;
  g.strokeStyle = L.edge; g.lineJoin = 'miter'; g.lineCap = 'round';
  g.save(); if (blur) { g.shadowColor = L.edge; g.shadowBlur = blur; }
  g.lineWidth = h * 0.025; bevelPath(g, bx, by, bw, bh, ct, cb); g.stroke();
  g.restore();
  g.save(); g.globalAlpha = 0.35; g.lineWidth = h * 0.012; bevelPath(g, bx + h * 0.04, by + h * 0.04, bw - h * 0.08, bh - h * 0.08, ct * 0.8, cb * 0.8); g.stroke(); g.restore(); // inner frame
  g.lineWidth = h * 0.012; cornerMarks(g, h * 0.012, h * 0.012, w - h * 0.024, h - h * 0.024, h * 0.09);
  // icon above the label
  g.save(); if (blur) { g.shadowColor = L.edge; g.shadowBlur = blur * 0.6; }
  g.lineWidth = Math.max(3, h * 0.03); g.strokeStyle = L.edge; drawIcon(g, name, w / 2, h * 0.28, h * 0.26); g.restore();
  // label: capitals, one font, tracked
  g.fillStyle = L.ink; g.textAlign = 'center'; g.textBaseline = 'middle';
  const n = lines.length, dots = name === 'speed', ty = dots ? 0.6 : 0.58;
  let fs = h * (n > 1 ? 0.16 : 0.20);
  g.font = `${fs}px ${FONT}`;
  for (let it = 0; it < 12; it++) { g.font = `${fs}px ${FONT}`; g.letterSpacing = `${fs * 0.08}px`; const wd = Math.max(...lines.map((t) => g.measureText(t.toUpperCase()).width)); if (wd <= w * 0.76 || fs <= h * 0.12) break; fs *= 0.92; }
  g.save(); if (blur) { g.shadowColor = L.edge; g.shadowBlur = blur * 0.7; }
  lines.forEach((t, i) => g.fillText(t.toUpperCase(), w / 2, h * ty + (i - (n - 1) / 2) * h * 0.20));
  g.restore();
  if (dots) { // speed counter: two dots, filled = reached
    const mt = /(\d+)\D+(\d+)/.exec(extra || ''), have = mt ? +mt[1] : 0, tot = mt ? Math.max(2, +mt[2]) : 2;
    for (let i = 0; i < tot; i++) { const x = w / 2 + (i - (tot - 1) / 2) * w * 0.14, y = h * 0.86; g.beginPath(); g.arc(x, y, h * 0.032, 0, Math.PI * 2); g.lineWidth = h * 0.014; g.strokeStyle = L.edge; if (i < have) { g.fillStyle = L.edge; g.fill(); } g.stroke(); }
  }
  g.letterSpacing = '0px';
}

// money face: steel frame line in cyan, label, scanlines; the LED digits come from drawSegments (drawn offscreen, blended in)
const MW = 680, MH = 150, MSTRIP = 40;
const MLABEL = { de: 'GELD', en: 'CASH', zh: '资金' };
let moneyOff = null;
export function drawMoneyFace(ctx, cw, ch, value, lang = 'de') {
  const g = ctx, w = MW, h = MH;
  if (!moneyOff && typeof document !== 'undefined') { const c = document.createElement('canvas'); c.width = MW; c.height = MH - MSTRIP; moneyOff = { c, g: c.getContext('2d') }; }
  const off = moneyOff;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cw, ch); g.restore();
  g.save(); g.scale(cw / w, ch / h);
  bevelPath(g, 3, 3, w - 6, h - 6, 14, 8); g.fillStyle = '#021019'; g.fill();
  g.save(); g.clip(); g.fillStyle = 'rgba(79,230,255,.06)'; for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
  drawSegments(off.g, MW, MH - MSTRIP, value); g.globalCompositeOperation = 'lighten'; g.drawImage(off.c, 0, MSTRIP); g.restore();
  g.strokeStyle = '#2cc4e6'; g.lineWidth = 3; g.lineJoin = 'miter'; g.lineCap = 'round';
  g.save(); g.shadowColor = '#2cc4e6'; g.shadowBlur = 8; bevelPath(g, 3, 3, w - 6, h - 6, 14, 8); g.stroke(); g.restore();
  g.lineWidth = 2; cornerMarks(g, 0, 0, w, h, 16);
  g.strokeStyle = '#2a9fb8'; g.lineWidth = 2.5; g.beginPath(); g.arc(30, 22, 8, 0, Math.PI * 2); g.moveTo(30, 16); g.lineTo(30, 28); g.stroke(); // coin
  g.fillStyle = '#2a9fb8'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `26px ${FONT}`; g.letterSpacing = '2px'; g.fillText(MLABEL[lang] || MLABEL.de, 48, 23); g.letterSpacing = '0px';
  g.restore();
}

// Share Tech Mono (OFL) from /fonts: load once, then call the callback so the console can redraw; the canvas uses a fallback until then
export function loadInstrumentFont(done) {
  if (typeof FontFace === 'undefined' || !document.fonts) return Promise.resolve(false);
  const ff = new FontFace('ShareTechMono', 'url(/fonts/ShareTechMono-Regular.ttf)');
  return ff.load().then(() => { document.fonts.add(ff); if (done) done(); return true; }).catch(() => false);
}


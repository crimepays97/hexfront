// Rim instruments of the round table: a seven-segment money display and four physical keys (undo, new game, speed, ready).
// Pure view code: it draws what it is told (states come from instruments.js) and answers geometry questions (pick, key rectangle).
// The group lives in "panel space": x along the rim, y out of the panel, z along the slope towards the player; the top face of the panel is y = 0.
import * as THREE from 'three';
import { drawSegments } from './instruments.js';

export const PANEL_W = 11.4, PANEL_D = 1.65;
const KEY_H = 0.14; // height of a raised key cap
const HIT = 1.35; // pick area against the visible cap

// key layout: centre x, centre z, size (panel units)
const LAYOUT = {
  undo: { x: -1.0, z: 0, w: 1.4, d: 1.25 },
  new: { x: 0.6, z: 0, w: 1.4, d: 1.25 },
  speed: { x: 2.2, z: 0, w: 1.4, d: 1.25 },
  ready: { x: 4.4, z: 0, w: 2.4, d: 1.4 },
};
const MONEY = { x: -3.75, z: 0, w: 3.7, d: 3.7 * 150 / 680 }; // money face, 680 x 150 px (label strip on top, six LED digits)
export const KEY_NAMES = Object.keys(LAYOUT);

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

function canvasTex(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return { c, g: c.getContext('2d'), t };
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

function drawKey(tx, name, st, lines, extra, press) {
  const { c, g } = tx, w = c.width, h = c.height, L = look(name, st);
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
function drawMoney(tx, off, value, lang) {
  const { g } = tx, w = MW, h = MH;
  g.clearRect(0, 0, w, h);
  bevelPath(g, 3, 3, w - 6, h - 6, 14, 8); g.fillStyle = '#021019'; g.fill();
  g.save(); g.clip(); g.fillStyle = 'rgba(79,230,255,.06)'; for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
  drawSegments(off.g, MW, MH - MSTRIP, value); g.globalCompositeOperation = 'lighten'; g.drawImage(off.c, 0, MSTRIP); g.restore();
  g.strokeStyle = '#2cc4e6'; g.lineWidth = 3; g.lineJoin = 'miter'; g.lineCap = 'round';
  g.save(); g.shadowColor = '#2cc4e6'; g.shadowBlur = 8; bevelPath(g, 3, 3, w - 6, h - 6, 14, 8); g.stroke(); g.restore();
  g.lineWidth = 2; cornerMarks(g, 0, 0, w, h, 16);
  g.strokeStyle = '#2a9fb8'; g.lineWidth = 2.5; g.beginPath(); g.arc(30, 22, 8, 0, Math.PI * 2); g.moveTo(30, 16); g.lineTo(30, 28); g.stroke(); // coin
  g.fillStyle = '#2a9fb8'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `26px ${FONT}`; g.letterSpacing = '2px'; g.fillText(MLABEL[lang] || MLABEL.de, 48, 23); g.letterSpacing = '0px';
}

export function createInstruments() {
  const group = new THREE.Group();
  const baseM = new THREE.MeshStandardMaterial({ color: 0x141b21, metalness: 0.5, roughness: 0.55 });
  const trimM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.16, 0.5, 0.66) });
  // panel body
  const body = new THREE.Mesh(new THREE.BoxGeometry(PANEL_W, 0.35, PANEL_D), baseM); body.position.y = -0.175; // thin: the panel lies flush in the slope group.add(body);
  const trim = new THREE.LineSegments(new THREE.EdgesGeometry(body.geometry), new THREE.LineBasicMaterial({ color: trimM.color })); trim.position.copy(body.position); group.add(trim);

  // money display: dark glass behind, digits on top
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(MONEY.w + 0.2, 0.08, MONEY.d + 0.12), new THREE.MeshStandardMaterial({ color: 0x141b21, metalness: 0.6, roughness: 0.4 }));
  bezel.position.set(MONEY.x, 0.04, MONEY.z); group.add(bezel);
  const mt = canvasTex(MW, MH), moff = canvasTex(MW, MH - MSTRIP);
  const digits = new THREE.Mesh(new THREE.PlaneGeometry(MONEY.w, MONEY.d), new THREE.MeshBasicMaterial({ map: mt.t, transparent: true, depthWrite: false }));
  digits.rotation.x = -Math.PI / 2; digits.position.set(MONEY.x, 0.095, MONEY.z); group.add(digits);

  // keys
  const keys = {};
  for (const name of KEY_NAMES) {
    const L = LAYOUT[name], g = new THREE.Group(); g.position.set(L.x, 0, L.z); group.add(g);
    const well = new THREE.Mesh(new THREE.BoxGeometry(L.w + 0.16, 0.04, L.d + 0.16), new THREE.MeshStandardMaterial({ color: 0x080c0f, metalness: 0.4, roughness: 0.7 })); well.position.y = 0.02; g.add(well);
    const tx = canvasTex(name === 'ready' ? 512 : 320, name === 'ready' ? 300 : 280);
    const sideM = new THREE.MeshStandardMaterial({ color: 0x1d252c, metalness: 0.5, roughness: 0.5 });
    const topM = new THREE.MeshBasicMaterial({ map: tx.t, transparent: true });
    const cap = new THREE.Group(); g.add(cap);
    const block = new THREE.Mesh(new THREE.BoxGeometry(L.w, KEY_H, L.d), sideM); block.position.y = KEY_H / 2 + 0.03; cap.add(block);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(L.w * 0.98, L.d * 0.98), topM); top.rotation.x = -Math.PI / 2; top.position.y = KEY_H + 0.032; cap.add(top);
    keys[name] = { name, g, cap, tx, topM, st: 'locked', extra: '', hover: false, press: false, drawn: '' };
  }

  let lang = 'de', moneyKey = '', lastMoney = null;
  function redraw(k) {
    const e = keys[k], lab = (LABELS[lang] || LABELS.de)[k], sig = [e.st, e.extra, lang, e.press ? 1 : 0].join('|');
    if (sig === e.drawn) return; e.drawn = sig;
    drawKey(e.tx, k, e.st, lab, k === 'speed' ? e.extra : '', e.press);
    e.tx.t.needsUpdate = true;
  }
  function set(o = {}) {
    if (o.lang) lang = LABELS[o.lang] ? o.lang : 'de';
    if ('money' in o || moneyKey === '' || o.lang) {
      const m = o.money === undefined ? lastMoney : o.money, mk = lang + '|' + (m === null ? 'off' : String(Math.floor(m)));
      if (mk !== moneyKey) { moneyKey = mk; lastMoney = m; drawMoney(mt, moff, m, lang); mt.t.needsUpdate = true; }
    }
    if (o.keys) for (const k of KEY_NAMES) if (o.keys[k]) keys[k].st = o.keys[k];
    if (o.speedLabel !== undefined) keys.speed.extra = o.speedLabel || '';
    for (const k of KEY_NAMES) redraw(k);
  }
  set({ money: null, keys: {}, lang: 'de' });
  if (typeof FontFace !== 'undefined' && document.fonts) { // Share Tech Mono (OFL): redraw all faces once it is loaded, the canvas would use the fallback otherwise
    const ff = new FontFace('ShareTechMono', 'url(/fonts/ShareTechMono-Regular.ttf)');
    ff.load().then(() => { document.fonts.add(ff); moneyKey = ''; for (const k of KEY_NAMES) keys[k].drawn = ''; set({}); }).catch(() => {});
  }

  function tick(now) { // breathing of armed keys, sink of pressed ones, glare on hover
    const t = now / 1000;
    for (const k of KEY_NAMES) {
      const e = keys[k], L = look(k, e.st);
      const down = L.pressed || e.press;
      const tgt = down ? -KEY_H * 0.55 : 0;
      e.cap.position.y += (tgt - e.cap.position.y) * 0.35;
      let f = 1;
      if (L.breathe) f = 0.7 + 0.3 * (0.5 + 0.5 * Math.sin(t * 2.4));
      if (L.lit) f = 1.0 + 0.12 * (0.5 + 0.5 * Math.sin(t * 3.2));
      if (e.hover && !L.locked) f *= 1.12;
      e.topM.color.setScalar(f);
    }
  }
  const lay = (k) => LAYOUT[k];
  const _inv = new THREE.Matrix4(), _r = new THREE.Ray();
  function pick(ray) { // world ray -> key name or null; hit area is HIT times the visible cap, the nearest centre wins where areas overlap
    group.updateMatrixWorld(true);
    _inv.copy(group.matrixWorld).invert(); _r.copy(ray).applyMatrix4(_inv);
    if (Math.abs(_r.direction.y) < 1e-6) return null;
    const t = (KEY_H * 0.5 - _r.origin.y) / _r.direction.y; if (t < 0) return null;
    const px = _r.origin.x + _r.direction.x * t, pz = _r.origin.z + _r.direction.z * t;
    let best = null, bd = 1e9;
    for (const k of KEY_NAMES) {
      const L = lay(k), nx = Math.abs(px - L.x) / (L.w * HIT / 2), nz = Math.abs(pz - L.z) / (L.d * HIT / 2), d = Math.max(nx, nz);
      if (d <= 1 && d < bd) { bd = d; best = k; }
    }
    return best;
  }
  function keyCorners(k) { // four corners of the cap top in panel space
    const L = lay(k), y = KEY_H + 0.03, hx = L.w / 2, hz = L.d / 2;
    return [[L.x - hx, y, L.z - hz], [L.x + hx, y, L.z - hz], [L.x + hx, y, L.z + hz], [L.x - hx, y, L.z + hz]];
  }
  return {
    group, set, tick, pick, keyCorners,
    hover(name) { for (const k of KEY_NAMES) keys[k].hover = k === name; },
    press(name) { for (const k of KEY_NAMES) keys[k].press = k === name; },
    state(k) { return keys[k] && keys[k].st; },
    get money() { return lastMoney; },
  };
}

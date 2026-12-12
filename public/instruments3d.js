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
const MONEY = { x: -3.75, z: 0, w: 3.7, d: 3.7 * 110 / 680 }; // LED clock panel, 680 x 110 px (six digits)
export const KEY_NAMES = Object.keys(LAYOUT);

const LABELS = {
  de: { undo: ['RÜCK-', 'GÄNGIG'], new: ['NEUES', 'SPIEL'], speed: ['TEMPO'], ready: ['BEREIT'] },
  en: { undo: ['UNDO'], new: ['NEW', 'GAME'], speed: ['SPEED'], ready: ['READY'] },
  zh: { undo: ['撤销'], new: ['新游戏'], speed: ['加速'], ready: ['准备'] },
};

// state -> look of the cap top; pressed: cap sunk; lit: glows; breathe: slow pulse while it invites a click
const STYLE = {
  locked: { top: '#2a3138', edge: '#3a444c', ink: '#6c7781', pressed: false },
  armed: { breathe: true },
  down: { pressed: true },
  pressedS: { pressed: true },
  waiting: { pressed: true, top: '#a9791a', edge: '#e0b04a', ink: '#fff4d6' },
  both: { pressed: true, lit: true, top: '#2fbf63', edge: '#9bf0b8', ink: '#07210f' },
  active: { lit: true, top: '#ffc933', edge: '#fff0a8', ink: '#2a1c00' },
};
const ARMED = { ready: ['#10987a', '#6ef0cf', '#eafffa'], speed: ['#c98a12', '#ffd36b', '#fff8e4'], undo: ['#2678c8', '#8cc6ff', '#eef7ff'], new: ['#b23f8c', '#ff9ddc', '#fff0fa'] };
const DOWN = { ready: ['#1f7f46', '#68d891', '#eafff1'], speed: ['#e0a62a', '#ffe18a', '#2a1c00'] };

function look(name, state) {
  const k = state === 'pressed' ? 'pressedS' : state;
  const s = STYLE[k] || STYLE.locked;
  const base = ARMED[name];
  let top = s.top, edge = s.edge, ink = s.ink;
  if (k === 'armed') [top, edge, ink] = base;
  if ((k === 'down' || k === 'pressedS') && DOWN[name]) [top, edge, ink] = DOWN[name];
  return { top, edge, ink, pressed: !!s.pressed, lit: !!s.lit, breathe: !!s.breathe };
}

function canvasTex(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return { c, g: c.getContext('2d'), t };
}
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

function drawKey(tx, name, st, lines, extra) {
  const { c, g } = tx, w = c.width, h = c.height, L = look(name, st);
  g.clearRect(0, 0, w, h);
  roundRect(g, 3, 3, w - 6, h - 6, h * 0.12);
  const grad = g.createLinearGradient(0, 0, 0, h); grad.addColorStop(0, L.top); grad.addColorStop(1, shade(L.top, -0.28));
  g.fillStyle = grad; g.fill();
  g.lineWidth = Math.max(4, h * 0.035); g.strokeStyle = L.edge; g.stroke();
  g.fillStyle = L.ink; g.textAlign = 'center'; g.textBaseline = 'middle';
  const all = extra ? [...lines, extra] : lines, n = all.length;
  const fs = Math.min(h * (n > 2 ? 0.26 : n > 1 ? 0.32 : 0.4), (w * 0.84) / Math.max(3, ...all.map((t) => t.length * 0.62)));
  all.forEach((t, i) => {
    const small = extra && i === n - 1;
    g.font = `bold ${Math.floor(small ? fs * 0.8 : fs)}px "Segoe UI", Arial, "Microsoft YaHei", sans-serif`;
    g.fillText(t, w / 2, h * (0.5 + (i - (n - 1) / 2) * (n > 2 ? 0.27 : 0.31)));
  });
}
function shade(hex, f) { const n = parseInt(hex.slice(1), 16), k = (v) => Math.max(0, Math.min(255, Math.round(v * (1 + f)))); return `rgb(${k(n >> 16)},${k((n >> 8) & 255)},${k(n & 255)})`; }

export function createInstruments() {
  const group = new THREE.Group();
  const baseM = new THREE.MeshStandardMaterial({ color: 0x141b21, metalness: 0.5, roughness: 0.55 });
  const trimM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.16, 0.5, 0.66) });
  // panel body
  const body = new THREE.Mesh(new THREE.BoxGeometry(PANEL_W, 0.35, PANEL_D), baseM); body.position.y = -0.175; // thin: the panel lies flush in the slope group.add(body);
  const trim = new THREE.LineSegments(new THREE.EdgesGeometry(body.geometry), new THREE.LineBasicMaterial({ color: trimM.color })); trim.position.copy(body.position); group.add(trim);

  // money display: dark glass behind, digits on top
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(MONEY.w + 0.2, 0.08, MONEY.d + 0.12), new THREE.MeshStandardMaterial({ color: 0x0a0f13, metalness: 0.6, roughness: 0.4 }));
  bezel.position.set(MONEY.x, 0.04, MONEY.z); group.add(bezel);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(MONEY.w, MONEY.d), new THREE.MeshBasicMaterial({ color: 0x021019 }));
  glass.rotation.x = -Math.PI / 2; glass.position.set(MONEY.x, 0.085, MONEY.z); group.add(glass);
  const mt = canvasTex(680, 110);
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
    const e = keys[k], lab = (LABELS[lang] || LABELS.de)[k], sig = [e.st, e.extra, lang].join('|');
    if (sig === e.drawn) return; e.drawn = sig;
    drawKey(e.tx, k, e.st, lab, k === 'speed' ? e.extra : '');
    e.tx.t.needsUpdate = true;
  }
  function set(o = {}) {
    if (o.lang) lang = LABELS[o.lang] ? o.lang : 'de';
    if ('money' in o || moneyKey === '') {
      const m = o.money === undefined ? null : o.money, mk = m === null ? 'off' : String(Math.floor(m));
      if (mk !== moneyKey) { moneyKey = mk; lastMoney = m; drawSegments(mt.g, mt.c.width, mt.c.height, m); mt.t.needsUpdate = true; }
    }
    if (o.keys) for (const k of KEY_NAMES) if (o.keys[k]) keys[k].st = o.keys[k];
    if (o.speedLabel !== undefined) keys.speed.extra = o.speedLabel || '';
    for (const k of KEY_NAMES) redraw(k);
  }
  set({ money: null, keys: {}, lang: 'de' });

  function tick(now) { // breathing of armed keys, sink of pressed ones, glare on hover
    const t = now / 1000;
    for (const k of KEY_NAMES) {
      const e = keys[k], L = look(k, e.st);
      const down = L.pressed || e.press;
      const tgt = down ? -KEY_H * 0.55 : 0;
      e.cap.position.y += (tgt - e.cap.position.y) * 0.35;
      let f = 1;
      if (L.breathe) f = 0.86 + 0.16 * (0.5 + 0.5 * Math.sin(t * 2.4));
      if (L.lit) f = 1.12 + 0.1 * Math.sin(t * 3.2);
      if (e.hover && e.st !== 'locked') f *= 1.22;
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

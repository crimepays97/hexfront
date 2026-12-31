// ost/tex.js - surfaces of the style probe "Ost": the photographed ground textures (Poly Haven, CC0, docs/lizenzen-texturen.md) toned for walls, roofs and metal,
// and facades painted on a canvas over such a photo: panel seams, windows of an empty town (dark, boarded, broken), balconies, stains, drips, soot.
// PX pixels are one metre. The column list of a facade (cols) is the same one the building is built from (build.js).
import * as THREE from 'three';
import { rng, pick } from './kit.js';

export const PX = 20;
const IMG = {};
/** Loads the photos by key (public/textures/ground/<key>.webp). */
export async function loadPhotos(keys) {
  await Promise.all(keys.map((k) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { IMG[k] = i; ok(); }; i.onerror = () => no(new Error('photo ' + k)); i.src = `/textures/ground/${k}.webp`; })));
  return IMG;
}
export const photo = (k) => IMG[k];
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(4, Math.round(w)); c.height = Math.max(4, Math.round(h)); return c; };
const texOf = (c, repeat = false) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

/** Fills w x h with the photo in grey, toned to the colour `tint` (the photo keeps only its grain). tile: metres per repeat. */
function grain(ctx, w, h, key, tint, tile = 4, strength = 0.55) {
  ctx.fillStyle = tint; ctx.fillRect(0, 0, w, h);
  const img = IMG[key]; if (!img) return;
  const p = ctx.createPattern(img, 'repeat'), sc = (tile * PX) / img.width; p.setTransform(new DOMMatrix().scale(sc));
  ctx.save(); ctx.filter = 'grayscale(1) contrast(1.1) brightness(1.02)'; ctx.globalCompositeOperation = 'hard-light'; ctx.globalAlpha = strength; ctx.fillStyle = p; ctx.fillRect(0, 0, w, h); ctx.restore();
}
/** A plain repeating surface: one tile of the toned photo. */
export function plainTex(key, tint, { tile = 4, strength = 0.6, draw } = {}) {
  const n = 512, c = canvas(n, n), ctx = c.getContext('2d'), img = IMG[key];
  ctx.fillStyle = tint; ctx.fillRect(0, 0, n, n);
  if (img) { ctx.save(); ctx.filter = 'grayscale(1) contrast(1.12) brightness(1.02)'; ctx.globalCompositeOperation = 'hard-light'; ctx.globalAlpha = strength; ctx.drawImage(img, 0, 0, n, n); ctx.restore(); }
  draw?.(ctx, n);
  return texOf(c, true);
}

const streaks = (ctx, r, W, H, n, { y0 = 0, len = [20, 120], w = [2, 9], a = [0.04, 0.16], col = '20,18,15' } = {}) => {
  for (let i = 0; i < n; i++) { const x = r() * W, l = len[0] + r() * (len[1] - len[0]), ww = w[0] + r() * (w[1] - w[0]), g = ctx.createLinearGradient(0, y0, 0, y0 + l); g.addColorStop(0, `rgba(${col},${a[0] + r() * (a[1] - a[0])})`); g.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = g; ctx.fillRect(x, y0, ww, l); }
};
const blotch = (ctx, r, x, y, rad, col, a) => { const g = ctx.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = g; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2); };

/** One window pane with the state an abandoned flat leaves behind. x, y, w, h in pixels (y = top). */
function pane(ctx, r, x, y, w, h, o) {
  const t = r(), state = t < o.board ? 'board' : t < o.board + o.broken ? 'broken' : t < o.board + o.broken + o.curtain ? 'curtain' : t > 1 - o.lit ? 'lit' : 'glass';
  if (o.holes) { // cut out of the wall and built in depth (build.js): the wall keeps only the shade round the opening
    o.holes.push({ kind: o.kind ?? 'win', x: x / PX, y: (o.H - y - h) / PX, w: w / PX, h: h / PX, state, v: r() });
    ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.fillRect(x - 2, y - 2, w + 4, h + 5);
  } else { // far away: painted
    const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#59656c'); g.addColorStop(0.35, '#333d43'); g.addColorStop(1, '#1b2226'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h); ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(x, y, w, 2.5);
    if (state === 'board') { ctx.fillStyle = pick(r, ['#66594a', '#5b5247', '#6c6556', '#55524c', '#4a4640']); ctx.fillRect(x, y, w, h); }
    else if (state === 'broken') { ctx.fillStyle = '#07090a'; ctx.fillRect(x, y, w, h); }
    else if (state === 'curtain') { ctx.fillStyle = `rgba(${pick(r, ['150,146,134', '128,120,104', '112,122,126', '140,118,96'])},.55)`; const half = r() < 0.5; ctx.fillRect(x, y, half ? w * (0.3 + r() * 0.3) : w, h * (half ? 1 : 0.35 + r() * 0.6)); }
    else if (state === 'lit') { ctx.fillStyle = '#c08c3c'; ctx.fillRect(x, y, w, h); }
    if (state !== 'board') { ctx.strokeStyle = o.frame; ctx.globalAlpha = 0.8; ctx.lineWidth = 1.2; ctx.strokeRect(x + 0.8, y + 0.8, w - 1.6, h - 1.6); if (w > 18) { const mx = x + w * 0.5; ctx.beginPath(); ctx.moveTo(mx, y); ctx.lineTo(mx, y + h); ctx.stroke(); } ctx.globalAlpha = 1; }
  }
  if (r() < 0.6) { const l = 10 + r() * 34, d = ctx.createLinearGradient(0, y + h + 3, 0, y + h + 3 + l); d.addColorStop(0, `rgba(25,22,18,${0.12 + r() * 0.16})`); d.addColorStop(1, 'rgba(25,22,18,0)'); ctx.fillStyle = d; ctx.fillRect(x + r() * w * 0.5, y + h + 3, w * (0.2 + r() * 0.5), l); }
  if (state === 'broken' && r() < 0.45) blotch(ctx, r, x + w / 2, y - 4, w * 1.1, '8,7,6', 0.75); // a fire was in there
}

// Graffiti (Bene 30.12.2026). Words nobody owns: echo, winter, silence, mole, wind, sleep, homewards, empty, north, fox, we are here, east, and a few names of crews that never were.
const WORDS = ['ЭХО', 'ЗИМА', 'ТИШИНА', 'КРОТ', 'ВЕТЕР', 'СОН', 'ДОМОЙ', 'ПУСТО', 'НОРД', 'ЛИС', 'МЫ ТУТ', 'ВОСТОК', 'ZEF', 'RAKS', 'NOX', 'KIRO', 'DUST', 'ОЛЯ + ДИМА'];
const PAINT = ['#ec4a2e', '#f4ab1f', '#25b7a6', '#3d83e6', '#d9408f', '#8fd23e', '#f1eee4', '#7d52d6'];
/** One piece, w by h pixels, standing on `base` about cx: bubble letters with an outline and drips, a quick tag, or a figure; worn by the years. */
function spray(ctx, r, cx, base, w, h) {
  const c = canvas(w + 12, h + 16), x = c.getContext('2d'), kind = r(), col = pick(r, PAINT), dark = '#15151a', word = pick(r, WORDS); x.translate(6 + w / 2, 4 + h / 2); x.rotate((r() - 0.5) * 0.07); x.lineJoin = x.lineCap = 'round'; x.textAlign = 'center'; x.textBaseline = 'middle';
  if (kind < 0.62) { // a throw-up: fat letters, a dark outline, a second colour from below, light on the upper edges
    let px = h * 0.82; x.font = `900 ${px}px Impact, "Arial Black", sans-serif`; const mw = x.measureText(word).width; if (mw > w * 0.92) { px *= (w * 0.92) / mw; x.font = `900 ${px}px Impact, "Arial Black", sans-serif`; }
    const col2 = pick(r, PAINT.filter((q) => q !== col)), g = x.createLinearGradient(0, -px / 2, 0, px / 2); g.addColorStop(0.35, col); g.addColorStop(1, col2);
    x.strokeStyle = dark; x.lineWidth = Math.max(3, px * 0.2); x.strokeText(word, px * 0.05, px * 0.06); x.strokeText(word, 0, 0); x.fillStyle = g; x.fillText(word, 0, 0);
    x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = Math.max(1, px * 0.035); x.save(); x.beginPath(); x.rect(-w, -h, 2 * w, h * 0.86); x.clip(); x.strokeText(word, -px * 0.012, -px * 0.02); x.restore(); x.fillStyle = g; x.fillText(word, 0, px * 0.015);
    x.strokeStyle = col2; x.lineWidth = Math.max(1, px * 0.03); for (let i = 0, n = 2 + Math.floor(r() * 4); i < n; i++) { const dx = (r() - 0.5) * Math.min(mw, w * 0.9) * 0.9; x.beginPath(); x.moveTo(dx, px * 0.3); x.lineTo(dx, px * (0.5 + r() * 0.35)); x.stroke(); }
  } else if (kind < 0.86) { // a tag: one fast line of writing and the stroke under it
    let px = h * 0.6; x.font = `italic 700 ${px}px "Segoe Script", "Comic Sans MS", cursive`; const mw = x.measureText(word).width; if (mw > w * 0.9) { px *= (w * 0.9) / mw; x.font = `italic 700 ${px}px "Segoe Script", "Comic Sans MS", cursive`; }
    x.fillStyle = x.strokeStyle = r() < 0.4 ? dark : col; x.lineWidth = Math.max(1, px * 0.05); x.fillText(word, 0, -px * 0.1); x.strokeText(word, 0, -px * 0.1); x.lineWidth = Math.max(1.5, px * 0.09); x.beginPath(); x.moveTo(-w * 0.38, px * 0.5); x.quadraticCurveTo(0, px * (0.3 + r() * 0.3), w * 0.4, px * 0.42); x.stroke();
  } else { // a figure: a sun, a heart, an eye or a star
    const s = Math.min(w, h) * 0.42, f = Math.floor(r() * 4); x.strokeStyle = dark; x.fillStyle = col; x.lineWidth = Math.max(2, s * 0.16); x.beginPath();
    if (f === 0) { x.arc(0, 0, s * 0.55, 0, 7); for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; x.moveTo(Math.cos(a) * s * 0.72, Math.sin(a) * s * 0.72); x.lineTo(Math.cos(a) * s, Math.sin(a) * s); } }
    else if (f === 1) { x.moveTo(0, s * 0.8); x.bezierCurveTo(-s * 1.5, -s * 0.2, -s * 0.5, -s * 1.1, 0, -s * 0.35); x.bezierCurveTo(s * 0.5, -s * 1.1, s * 1.5, -s * 0.2, 0, s * 0.8); }
    else if (f === 2) { x.moveTo(-s * 1.2, 0); x.quadraticCurveTo(0, -s, s * 1.2, 0); x.quadraticCurveTo(0, s, -s * 1.2, 0); x.moveTo(s * 0.38, 0); x.arc(0, 0, s * 0.38, 0, 7); }
    else for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283 - 1.571, q = i % 2 ? s * 0.45 : s; x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); if (i === 9) x.closePath(); }
    x.stroke(); x.fill(); x.stroke();
  }
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'destination-out'; // the years: flakes gone, a damp foot, scratches along the joints
  for (let i = 0, n = (w * h) / 26; i < n; i++) { x.fillStyle = `rgba(0,0,0,${0.3 + r() * 0.7})`; x.fillRect(r() * c.width, r() * c.height, 1 + r() * 2.5, 1 + r() * 2); }
  for (let i = 0; i < 3; i++) { x.fillStyle = `rgba(0,0,0,${0.15 + r() * 0.3})`; x.fillRect(0, r() * c.height, c.width, 1 + r() * 2); }
  ctx.save(); ctx.globalAlpha = 0.78 + r() * 0.2; ctx.drawImage(c, cx - c.width / 2, base - c.height + 6); ctx.restore();
}

/**
 * A facade. spec: { cols: [[kind, width m], …], storeys, sh, plinth, top, wall: [photo, tint], seams, tile, accent, band, sign, frame, mural }
 * kinds: w window, n narrow window, b balcony door, l loggia, s stair (door below), x blank, g shop glass, e shop entrance, d service door, i industrial window, G garage door.
 */
export function facade(spec, seed) {
  const r = rng(seed), { cols, storeys, sh, plinth = 0.9, top = 0.5 } = spec, Wm = cols.reduce((a, c) => a + c[1], 0), Hm = plinth + storeys * sh + top;
  const W = Wm * PX, H = Hm * PX, c = canvas(W, H), ctx = c.getContext('2d'), o = { board: spec.board ?? 0.1, broken: spec.broken ?? 0.09, curtain: 0.28, lit: spec.lit ?? 0.004, frame: spec.frame ?? '#8f8b80', holes: spec.flat ? null : [], H };
  grain(ctx, W, H, spec.wall[0], spec.wall[1], spec.wall[2] ?? 4);
  const yOf = (st) => H - (plinth + st * sh) * PX; // bottom line of the storey st
  if (spec.tile) { ctx.strokeStyle = 'rgba(0,0,0,.07)'; ctx.lineWidth = 1; for (let x = 0; x < W; x += 6) { ctx.beginPath(); ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, H); ctx.stroke(); } for (let y = 0; y < H; y += 6) { ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); ctx.stroke(); } for (let i = 0; i < Wm * Hm * 0.05; i++) { ctx.fillStyle = `rgba(${r() < 0.5 ? '40,36,30' : '225,220,205'},${0.15 + r() * 0.2})`; ctx.fillRect(Math.floor(r() * W / 6) * 6, Math.floor(r() * H / 6) * 6, 6 * (1 + Math.floor(r() * 3)), 6 * (1 + Math.floor(r() * 2))); } }
  // big uneven patches: every panel weathered a little differently
  let x = 0;
  for (const [, cw] of cols) { for (let st = 0; st < storeys; st++) { ctx.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,250,235'},${r() * 0.07})`; ctx.fillRect(x * PX, yOf(st + 1), cw * PX, sh * PX); } x += cw; }
  if (spec.band) { ctx.fillStyle = spec.accent; ctx.globalAlpha = 0.78; for (let st = 0; st < storeys; st++) ctx.fillRect(0, yOf(st) - 0.95 * PX, W, 0.95 * PX); ctx.globalAlpha = 1; }
  // seams between the panels, some sealed with black mastic
  if (spec.seams) {
    ctx.lineCap = 'butt'; x = 0;
    for (const [, cw] of cols) { for (let st = 0; st < storeys; st++) { const tar = r() < 0.22; ctx.strokeStyle = tar ? 'rgba(18,18,18,.7)' : 'rgba(0,0,0,.26)'; ctx.lineWidth = tar ? 2.2 : 1; ctx.beginPath(); ctx.moveTo(x * PX, yOf(st)); ctx.lineTo(x * PX, yOf(st + 1)); ctx.stroke(); const t2 = r() < 0.18; ctx.strokeStyle = t2 ? 'rgba(18,18,18,.7)' : 'rgba(0,0,0,.26)'; ctx.lineWidth = t2 ? 2.2 : 1; ctx.beginPath(); ctx.moveTo(x * PX, yOf(st)); ctx.lineTo((x + cw) * PX, yOf(st)); ctx.stroke(); } x += cw; }
  }
  // the openings
  x = 0;
  for (const [k, cw] of cols) {
    const cx = (x + cw / 2) * PX;
    for (let st = 0; st < storeys; st++) {
      const yb = yOf(st), win = (wm, hm, sill = 0.95, dx = 0) => pane(ctx, r, cx + dx * PX - (wm * PX) / 2, yb - (sill + hm) * PX, wm * PX, hm * PX, o);
      if (k === 'w') win(Math.min(1.7, Math.max(cw - 1.2, cw * 0.62)), 1.5);
      else if (k === 'n') win(0.95, 1.5);
      else if (k === 'i') { const wm = cw - 0.9, hm = sh - 1.6, px0 = cx - (wm * PX) / 2, py0 = yb - (0.9 + hm) * PX; ctx.fillStyle = '#0d1012'; ctx.fillRect(px0, py0, wm * PX, hm * PX); for (let a = 0; a < Math.floor(wm / 0.6); a++) for (let b = 0; b < Math.floor(hm / 0.6); b++) { ctx.fillStyle = r() < 0.3 ? '#07090a' : pick(r, ['#2a3338', '#343d40', '#22292d', '#3d4648']); ctx.fillRect(px0 + a * 12 + 1, py0 + b * 12 + 1, 10, 10); } o.holes?.push({ kind: 'ind', x: px0 / PX, y: (H - py0) / PX - hm, w: wm, h: hm }); }
      else if (k === 'b' && st > 0) { pane(ctx, r, cx - 1.05 * PX, yb - 2.25 * PX, 0.8 * PX, 2.2 * PX, { ...o, split: 2, kind: 'door' }); pane(ctx, r, cx - 0.15 * PX, yb - 2.4 * PX, 1.25 * PX, 1.45 * PX, o); }
      else if (k === 'b') win(1.5, 1.5);
      else if (k === 'l') {
        const lw = (cw - 0.35) * PX, lx = cx - lw / 2, ly = yb - (sh - 0.25) * PX, lh = (sh - 0.25) * PX; const gl = r(); if (o.holes) o.holes.push({ kind: 'log', x: lx / PX, y: (H - ly - lh) / PX + 1.05, w: lw / PX, h: lh / PX - 1.05, glazed: gl < 0.38, line: gl >= 0.38 && gl < 0.5, v: r() });
        else if (gl < 0.38) { ctx.fillStyle = '#0e1113'; ctx.fillRect(lx, ly, lw, lh); ctx.fillStyle = 'rgba(52,62,68,.9)'; ctx.fillRect(lx, ly, lw, lh - 1.05 * PX); ctx.strokeStyle = pick(r, ['#a8a59b', '#7a6a55', '#8f9aa0', '#d0ccc0']); ctx.lineWidth = 2; for (let i = 0; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(lx + (lw * i) / 3, ly); ctx.lineTo(lx + (lw * i) / 3, ly + lh - 1.05 * PX); ctx.stroke(); } ctx.strokeRect(lx + 1, ly + 1, lw - 2, lh - 1.05 * PX - 2); }
        else { ctx.fillStyle = '#0e1113'; ctx.fillRect(lx, ly, lw, lh); } if (!o.holes && gl >= 0.38 && gl < 0.5) { ctx.fillStyle = 'rgba(160,150,130,.5)'; ctx.fillRect(lx + r() * lw * 0.5, ly + lh * 0.2, lw * 0.3, 2); } // a washing line left behind
        ctx.fillStyle = spec.accent ?? '#8a8f92'; ctx.globalAlpha = 0.9; ctx.fillRect(lx, ly + lh - 1.05 * PX, lw, 1.05 * PX); ctx.globalAlpha = 1; ctx.fillStyle = `rgba(0,0,0,${0.08 + r() * 0.2})`; ctx.fillRect(lx, ly + lh - 1.05 * PX, lw, 1.05 * PX); ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1; ctx.strokeRect(lx + 0.5, ly + lh - 1.05 * PX, lw - 1, 1.05 * PX);
      } else if (k === 's') {
        if (st === 0) { const dw = 1.3 * PX, dh = 2.15 * PX; ctx.fillStyle = '#101214'; ctx.fillRect(cx - dw / 2 - 3, H - plinth * PX * 0.3 - dh - 3, dw + 6, dh + 3); ctx.fillStyle = pick(r, ['#4a4f52', '#5a4335', '#39494f', '#3f3f3c']); ctx.fillRect(cx - dw / 2, H - plinth * PX * 0.3 - dh, dw, dh); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(cx - 1, H - plinth * PX * 0.3 - dh, 2, dh); o.holes?.push({ kind: 'panel', dep: 0.28, x: cx / PX - 0.65, y: plinth * 0.3, w: 1.3, h: 2.15 }); }
        else pane(ctx, r, cx - 0.65 * PX, yb - (sh * 0.5 + 0.55) * PX + sh * PX * 0.5, 1.3 * PX, 0.95 * PX, o);
      } else if (k === 'g' || k === 'e') { const wm = cw - 0.3, hm = sh - 1.5; pane(ctx, r, cx - (wm * PX) / 2, yb - (0.45 + hm) * PX, wm * PX, hm * PX, { ...o, board: k === 'e' ? 0.2 : 0.3, broken: 0.25, curtain: 0, split: 0.5, kind: 'shop' }); }
      else if (k === 'd' && st === 0) { ctx.fillStyle = pick(r, ['#4b4f50', '#5b4a3c', '#3c4a44']); ctx.fillRect(cx - 0.9 * PX, yb - 2.3 * PX, 1.8 * PX, 2.3 * PX); ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.strokeRect(cx - 0.9 * PX, yb - 2.3 * PX, 1.8 * PX, 2.3 * PX); ctx.beginPath(); ctx.moveTo(cx, yb - 2.3 * PX); ctx.lineTo(cx, yb); ctx.stroke(); o.holes?.push({ kind: 'panel', dep: 0.1, x: cx / PX - 0.9, y: (H - yb) / PX, w: 1.8, h: 2.3 }); }
      else if (k === 'G' && st === 0) { const dw = (cw - 0.5) * PX, dh = 2.25 * PX, col = pick(r, ['#6b3f30', '#4e5a5c', '#3f5348', '#5f5a50', '#7a4a2e', '#44505c', '#55504a']); ctx.fillStyle = col; ctx.fillRect(cx - dw / 2, yb - dh, dw, dh); ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 1.5; ctx.strokeRect(cx - dw / 2, yb - dh, dw, dh); ctx.beginPath(); ctx.moveTo(cx, yb - dh); ctx.lineTo(cx, yb); ctx.stroke(); streaks(ctx, r, 1, 1, 0); for (let i = 0; i < 5; i++) blotch(ctx, r, cx - dw / 2 + r() * dw, yb - r() * dh, 6 + r() * 14, '95,52,28', 0.35); ctx.fillStyle = 'rgba(220,215,200,.5)'; ctx.font = 'bold 11px Arial'; ctx.fillText(String(Math.floor(r() * 180) + 1), cx - dw / 2 + 5, yb - dh + 13); o.holes?.push({ kind: 'panel', dep: 0.07, x: (cx - dw / 2) / PX, y: (H - yb) / PX, w: dw / PX, h: 2.25 }); }
    }
    x += cw;
  }
  if (spec.mural) { const [mx, my, mw, mh] = spec.mural.map((v) => v * PX), cols2 = ['150,62,48', '190,150,70', '70,100,120', '205,200,185']; ctx.save(); ctx.beginPath(); ctx.rect(mx, H - my - mh, mw, mh); ctx.clip(); ctx.fillStyle = 'rgba(200,195,180,.5)'; ctx.fillRect(mx, H - my - mh, mw, mh); for (let i = 9; i > 0; i--) { ctx.fillStyle = `rgba(${cols2[i % 4]},.5)`; ctx.beginPath(); ctx.arc(mx + mw * 0.5, H - my - mh * 0.2, (mh * i) / 8, Math.PI, 2 * Math.PI); ctx.fill(); } for (let i = 0; i < 11; i++) { ctx.strokeStyle = `rgba(${cols2[(i + 1) % 4]},.55)`; ctx.lineWidth = 5; const a = Math.PI + (Math.PI * (i + 0.5)) / 11; ctx.beginPath(); ctx.moveTo(mx + mw * 0.5, H - my - mh * 0.2); ctx.lineTo(mx + mw * 0.5 + Math.cos(a) * mh * 1.5, H - my - mh * 0.2 + Math.sin(a) * mh * 1.5); ctx.stroke(); } for (let i = 0; i < 60; i++) { ctx.fillStyle = 'rgba(150,145,135,.8)'; ctx.fillRect(mx + r() * mw, H - my - r() * mh, 4 + r() * 14, 4 + r() * 10); } ctx.restore(); }
  if (spec.sign) { const [txt, sx, sw] = spec.sign, sy = 3, shh = top * PX - 6; ctx.fillStyle = 'rgba(196,190,176,.9)'; ctx.fillRect(sx * PX, sy, sw * PX, shh); ctx.font = `bold ${Math.round(shh * 0.82)}px Arial`; ctx.textBaseline = 'middle'; let tx = sx * PX + 10; for (const ch of txt) { const wch = ctx.measureText(ch).width; if (r() > 0.16) { ctx.fillStyle = `rgba(${r() < 0.8 ? '128,44,36' : '70,60,55'},${0.5 + r() * 0.4})`; ctx.fillText(ch, tx, sy + shh / 2 + 1); } tx += wch + (sw * PX - 20 - ctx.measureText(txt).width) / txt.length; } streaks(ctx, r, W, 1, 30, { y0: sy, len: [8, shh + 10], col: '70,45,30' }); }
  // the dirt of thirty years: runs from the roof edge, damp at the foot, grey veil, scribbles
  streaks(ctx, r, W, H, Math.round(Wm * 1.6), { y0: 0, len: [0.6 * PX, Math.min(Hm * 0.5, 6) * PX], a: [0.05, 0.2] });
  streaks(ctx, r, W, H, Math.round(Wm * 0.5), { y0: 0, len: [1 * PX, 3 * PX], w: [3, 16], a: [0.04, 0.12], col: '70,48,30' });
  ctx.fillStyle = 'rgba(40,38,34,.55)'; ctx.fillRect(0, H - plinth * PX, W, plinth * PX);
  const damp = ctx.createLinearGradient(0, H - (plinth + 1.6) * PX, 0, H); damp.addColorStop(0, 'rgba(30,34,26,0)'); damp.addColorStop(1, 'rgba(30,34,26,.5)'); ctx.fillStyle = damp; ctx.fillRect(0, H - (plinth + 1.6) * PX, W, (plinth + 1.6) * PX);
  for (let i = 0; i < Wm * 0.12; i++) blotch(ctx, r, r() * W, r() * H, (1 + r() * 3) * PX, r() < 0.6 ? '25,24,22' : '215,210,195', 0.1 + r() * 0.12);
  for (let i = 0; i < Wm * (spec.graffiti ?? 0.06); i++) { ctx.strokeStyle = `rgba(${pick(r, ['15,15,18', '40,60,110', '210,205,195', '120,30,30'])},.7)`; ctx.lineWidth = 1.5 + r() * 1.5; let gx = r() * W, gy = H - (plinth * 0.3 + 0.4 + r() * 1.3) * PX; ctx.beginPath(); ctx.moveTo(gx, gy); for (let j = 0; j < 7; j++) { gx += 3 + r() * 9; gy += (r() - 0.5) * 16; ctx.lineTo(gx, gy); } ctx.stroke(); }
  { // pieces on the blank walls and on garage doors (Bene 30.12.2026: colour in the grey town). Their own dice, so the rest of the wall stays as it was.
    const rg = rng(seed * 17 + 3), chance = Math.min(0.9, 0.3 + (spec.graffiti ?? 0.06) * 2.2), room = Math.min(sh * 0.86, 3.4); let gx = 0;
    for (const [kind, cw] of cols) { if (kind === 'G' ? rg() < 0.22 : kind === 'x' && cw >= 2.4) for (let x0 = gx + 0.3; x0 + 2 <= gx + cw - 0.2;) { const w = Math.min(gx + cw - 0.3 - x0, 2.2 + rg() * 5.5); if (rg() < chance) spray(ctx, rg, (x0 + w / 2) * PX, H - (plinth * (kind === 'G' ? 1 : 0.35) + 0.2 + rg() * 0.3) * PX, w * PX, Math.min(room, w * 0.6) * PX); x0 += w + 0.4 + rg() * 3; } gx += cw; }
  }
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, 0, W, 2);
  return { tex: texOf(c), w: Wm, h: Hm, holes: o.holes };
}

/** A grey sky for the reflections in puddles and glass (PMREM of a gradient). */
export function skyEnv(renderer, top = '#7e8890', horizon = '#b9bcba', ground = '#3a3835') {
  const sc = new THREE.Scene(), g = new THREE.SphereGeometry(50, 24, 12), m = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { a: { value: new THREE.Color(top) }, b: { value: new THREE.Color(horizon) }, c: { value: new THREE.Color(ground) } }, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 p; uniform vec3 a, b, c; void main(){ float h = normalize(p).y; vec3 col = h > 0. ? mix(b, a, pow(h, .5)) : mix(b, c, pow(-h, .35)); gl_FragColor = vec4(col, 1.); }' });
  sc.add(new THREE.Mesh(g, m)); const pm = new THREE.PMREMGenerator(renderer), env = pm.fromScene(sc, 0.02).texture; pm.dispose(); return env;
}

/** Window glass, four panes in one sheet: dark and half clear, dust thicker toward the bottom, the casement painted round it. orm: roughness in green, metalness in blue. */
export function paneTex() {
  const n = 512, t = n / 2, c = canvas(n, n), x = c.getContext('2d'), m = canvas(n, n), y = m.getContext('2d'), r = rng(77);
  for (let i = 0; i < 4; i++) {
    const ox = (i % 2) * t, oy = Math.floor(i / 2) * t;
    x.fillStyle = 'rgba(26,34,38,0.56)'; x.fillRect(ox, oy, t, t); y.fillStyle = 'rgb(0,18,170)'; y.fillRect(ox, oy, t, t);
    x.save(); x.beginPath(); x.rect(ox, oy, t, t); x.clip(); y.save(); y.beginPath(); y.rect(ox, oy, t, t); y.clip();
    const a = 0.2 + r() * 0.3, g = x.createLinearGradient(0, oy, 0, oy + t); g.addColorStop(0.35, 'rgba(150,146,130,0)'); g.addColorStop(1, `rgba(150,146,130,${a})`); x.fillStyle = g; x.fillRect(ox, oy, t, t);
    const g2 = y.createLinearGradient(0, oy, 0, oy + t); g2.addColorStop(0.35, 'rgba(0,160,40,0)'); g2.addColorStop(1, `rgba(0,160,40,${a * 1.8})`); y.fillStyle = g2; y.fillRect(ox, oy, t, t);
    for (let j = 0; j < 12; j++) { const bx = ox + r() * t, by = oy + r() * t, br = 18 + r() * 60, al = 0.06 + r() * 0.16; blotch(x, r, bx, by, br, '160,155,140', al); blotch(y, r, bx, by, br, '0,170,40', Math.min(1, al * 2.4)); }
    for (let j = 0; j < 9; j++) { const sx = ox + r() * t, sy = oy + r() * t * 0.6, sl = 30 + r() * 120; x.fillStyle = 'rgba(18,24,28,.22)'; x.fillRect(sx, sy, 1 + r() * 2, sl); y.fillStyle = 'rgba(0,30,170,.5)'; y.fillRect(sx, sy, 1 + r() * 2, sl); }
    x.restore(); y.restore();
    const b = 12, v = 138 + r() * 30; x.fillStyle = `rgb(${v},${v - 3},${v - 13})`; y.fillStyle = 'rgb(0,215,0)';
    for (const q of [x, y]) { q.fillRect(ox, oy, t, b); q.fillRect(ox, oy + t - b, t, b); q.fillRect(ox, oy, b, t); q.fillRect(ox + t - b, oy, b, t); }
    x.strokeStyle = 'rgba(20,18,15,.55)'; x.lineWidth = 2; x.strokeRect(ox + b + 1, oy + b + 1, t - 2 * b - 2, t - 2 * b - 2);
  }
  const orm = new THREE.CanvasTexture(m); orm.anisotropy = 4;
  return { map: texOf(c), orm };
}
/** Curtain cloth: folds from top to bottom, a hem, the grey of years. Repeats sideways. */
export function clothTex() {
  const n = 256, c = canvas(n, n), x = c.getContext('2d'), r = rng(31); x.fillStyle = '#e9e6dc'; x.fillRect(0, 0, n, n);
  for (let i = 0; i < 16; i++) { const fx = (i / 16) * n, g = x.createLinearGradient(fx, 0, fx + n / 16, 0), d = 0.18 + r() * 0.3; g.addColorStop(0, `rgba(0,0,0,${d})`); g.addColorStop(0.5, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${d * 0.8})`); x.fillStyle = g; x.fillRect(fx, 0, n / 16 + 1, n); }
  for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(120,110,90,${0.03 + r() * 0.05})`; x.fillRect(0, r() * n, n, 1 + r() * 2); }
  const g = x.createLinearGradient(0, 0, 0, n); g.addColorStop(0, 'rgba(0,0,0,.3)'); g.addColorStop(0.15, 'rgba(0,0,0,0)'); g.addColorStop(0.8, 'rgba(60,50,35,0)'); g.addColorStop(1, 'rgba(60,50,35,.3)'); x.fillStyle = g; x.fillRect(0, 0, n, n);
  return texOf(c, true);
}

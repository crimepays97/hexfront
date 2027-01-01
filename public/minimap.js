// Minimap (ui2): a small top-down 2D drawing of the field, outlines only. Own units are glowing dots in the own colour (heavier unit = bigger dot),
// revealed enemies pop up red, the fogged half is dimmed with soft holes where the own units see. Display only: it reads the state, it changes nothing.
import { cur } from './cursor.js';
import { FH, FW, halfAt } from './field-view.js';
import { RT } from './rt.js';
import { sizable } from './winmgr.js';

const W = 232, H = 103, K = 2; // CSS size of the drawing and the pixel ratio of the canvas
let el = null, cv = null, g = null, last = 0, fogCv = null, fogAt0 = 0;
let line = null, ctl = null, held = false, drawn = ''; // the spawn line of "Classic": { x, l: [y1, y2] }, and who moves it
/** down(y, part), drag(y), up(): y in field units; part 1 and 2 an end, 3 the whole line. */
export const setLineControl = (c) => { ctl = c; };
let goals = null, onGoal = null, goalOver = null;
/** The goal under the mouse on the minimap (its id), or null. */
export const minimapGoal = () => (goals ? goalOver : null); // while the player chooses a goal (goal-pick.js): the goals, and who is told
/** The goal at a point of the map (in its own units), or null: the nearest one within reach of a finger. */
export function goalOn(list, ux, uy) { let best = null, bd = 14; for (const g of list ?? []) { const dx = Math.max(0, mapX(g.x0) - ux, ux - mapX(g.x1)), dy = Math.max(0, mapY(g.y0) - uy, uy - mapY(g.y1)), d = Math.hypot(dx, dy) + Math.hypot(ux - mapX(g.x), uy - mapY(g.y)) / 100; if (d < bd) { bd = d; best = g; } } return best; }
/** Where in the map the pointer is (0..1). offsetX counts the CSS zoom of the surface around the map, clientWidth does not. */
const atX = (e) => e.offsetX / (cv.currentCSSZoom || 1) / cv.clientWidth, atY = (e) => e.offsetY / (cv.currentCSSZoom || 1) / cv.clientHeight;
const goalHere = (e) => goalOn(goals, atX(e) * W, atY(e) * H);
const fieldY = (e) => (atY(e) * H - 4) / (H - 8) * FH;
const GRIP_IN = 7; // the line stands a little further in than the field has it, so it is not stuck to the frame (Bene 26.12.2026)
const lineMapX = (x) => mapX(x) + (x < FW / 2 ? GRIP_IN : -GRIP_IN);
export const mapX = (x) => (x / FW) * (W - 8) + 4, mapY = (y) => (y / FH) * (H - 8) + 4;
/** What of the line a point of the map is: 0 nothing (only the strip along the own end counts). The ends take at most a third of the line each. */
export function linePart(ux, uy, ln) {
  if (!ln || Math.abs(ux - lineMapX(ln.x)) > 14) return 0;
  const a = mapY(ln.l[0]), b = mapY(ln.l[1]), end = Math.min(6, (b - a) / 3);
  if (uy < a + end) return uy > a - 7 ? 1 : 3;
  if (uy > b - end) return uy < b + 7 ? 2 : 3;
  return 3;
}
const partAt = (e) => linePart(atX(e) * W, atY(e) * H, line);
const cursorOf = (k) => (k === 3 ? (held ? 'grabbing' : 'grab') : k ? 'ns-resize' : '');
function grab() {
  cv.addEventListener('pointerdown', (e) => {
    if (goals) { e.preventDefault(); e.stopPropagation(); const g = e.button === 0 && goalHere(e); if (g) onGoal(g.id); return; }
    const k = e.button === 0 && ctl ? partAt(e) : 0;
    if (!k) return;
    e.preventDefault(); e.stopPropagation(); // no mouse events for the field below
    held = true; cv.setPointerCapture(e.pointerId); ctl.down(fieldY(e), k); cv.style.cursor = cur(cursorOf(k));
  });
  cv.addEventListener('pointermove', (e) => { if (held) ctl.drag(fieldY(e)); else { goalOver = goals ? goalHere(e)?.id ?? null : null; cv.style.cursor = cur(goals ? (goalHere(e) ? 'pointer' : 'crosshair') : cursorOf(partAt(e))); } });
  cv.addEventListener('pointerleave', () => { goalOver = null; });
  const drop = () => { if (held) { held = false; ctl.up(); } };
  cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop);
}

export function createMinimap() {
  if (el) return el;
  el = document.createElement('div'); el.id = 'mini'; el.hidden = true;
  const w = document.createElement('div'); w.className = 'mapw';
  cv = document.createElement('canvas'); cv.width = W * K; cv.height = H * K; g = cv.getContext('2d'); grab();
  const strip = document.createElement('div'); strip.className = 'strip'; strip.id = 'ministrip';
  const lb = document.createElement('span'); lb.className = 'lb'; strip.append(lb);
  w.append(cv); el.append(w, strip);
  (document.getElementById('hud') || document.body).append(el);
  sizable(el, { hud: true, ox: 0, oy: 1 }, 'u2:mini');
  return el;
}

const weight = (u) => 1.2 + Math.min(3.4, Math.sqrt(u.mh || u.hp || 100) / 18);

/** ctx: { b, L (visible units), me, fogAt, own, foe, lang } */
export function drawMinimap(ctx) {
  if (!el) return;
  const { b, L, me } = ctx;
  const show = !!b && !!L && document.body.classList.contains('ui2');
  el.hidden = !show;
  const lb = el.querySelector('.lb'); const t = ctx.lang === 'de' ? 'ANSICHT' : 'VIEW'; if (lb && lb.textContent !== t) lb.textContent = t;
  line = show ? ctx.line : null; goals = show ? ctx.goals ?? null : null; onGoal = ctx.onGoal; cv.style.pointerEvents = line || goals ? 'auto' : 'none';
  if (!show) return;
  const now = performance.now(), key = line ? line.l.join() : ''; if (now - last < (goals ? 60 : 180) && key === drawn) return; last = now; drawn = key; // a moved line is drawn at once, so dragging it is smooth
  const sx = (x) => (x / FW) * (W - 8) + 4, sy = (y) => (y / FH) * (H - 8) + 4;
  g.setTransform(K, 0, 0, K, 0, 0); g.clearRect(0, 0, W, H);
  // field
  const xs = Array.from({ length: 49 }, (_, i) => (FW * i) / 48), edge = [...xs.map((x) => [x, FH / 2 - halfAt(x)]), ...[...xs].reverse().map((x) => [x, FH / 2 + halfAt(x)])];
  g.beginPath(); edge.forEach(([x, y], i) => (i ? g.lineTo(sx(x), sy(y)) : g.moveTo(sx(x), sy(y)))); g.closePath();
  g.fillStyle = '#17120a'; g.fill(); g.strokeStyle = '#8a6a35'; g.lineWidth = 1; g.stroke();
  g.strokeStyle = 'rgba(138,106,53,.35)'; g.beginPath(); g.moveTo(sx(FW / 2), sy(0)); g.lineTo(sx(FW / 2), sy(FH)); g.stroke();
  // a river (maps/vostokgorod.js), its gaps are the bridges
  g.fillStyle = 'rgba(92,122,138,.5)'; for (const c of b.city ?? []) if (c.water && !c.cliff && !c.steep) g.fillRect(sx(c.x - c.hw), sy(c.y - c.hh), sx(c.x + c.hw) - sx(c.x - c.hw), sy(c.y + c.hh) - sy(c.y - c.hh) + .3);
  // houses: outlines, filled thin in the colour of the holder
  const h = b.hz;
  if (h && h.bb) for (let k = 0; k < h.bb.length; k++) {
    const bb = h.bb[k], o = h.own[k], x = sx(bb[0]), y = sy(bb[2]), w = Math.max(2, sx(bb[1]) - x), hh = Math.max(2, sy(bb[3]) - y);
    g.strokeStyle = o < 0 ? 'rgba(200,180,130,.45)' : o === me ? ctx.own : ctx.foe; g.lineWidth = o < 0 ? 1 : 1.3;
    if (o >= 0) { g.globalAlpha = .22; g.fillStyle = g.strokeStyle; g.fillRect(x, y, w, hh); g.globalAlpha = 1; }
    g.strokeRect(x + .5, y + .5, w, hh);
  }
  for (const z of b.posts ?? []) { const x = sx(z.x), y = sy(z.y); g.fillStyle = z.own < 0 ? '#d8d0bf' : z.own === me ? ctx.own : ctx.foe; g.fillRect(x - 3, y - 3, 6, 6); g.strokeStyle = z.both ? '#ffd21f' : '#17120a'; g.lineWidth = 1; g.strokeRect(x - 3.5, y - 3.5, 7, 7); } // filling stations and radio masts
  // fog: the dimmed half with soft holes, drawn on a coarse grid
  if (ctx.fogAt) {
    const cw = 28, ch = 13, cx = (FW / cw), cy = (FH / ch);
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
      const v = ctx.fogAt((i + .5) * cx, (j + .5) * cy);
      if (v > .02) { g.fillStyle = `rgba(8,6,3,${(v * .6).toFixed(2)})`; g.fillRect(sx(i * cx), sy(j * cy), sx(cx) - sx(0) + .6, sy(cy) - sy(0) + .6); }
    }
  }
  // units: enemies first so the own glow stays on top
  const dot = (u, col, glow) => { const r = weight(u); g.fillStyle = col; g.shadowColor = glow; g.shadowBlur = glow ? 4 : 0; g.beginPath(); g.arc(sx(u.x), sy(u.y), r, 0, 6.2832); g.fill(); };
  for (const u of L) if (u.team !== me && !u.dead) dot(u, '#ff4a3a', '#ff4a3a');
  for (const u of L) if (u.team === me && !u.dead) dot(u, ctx.own, ctx.own);
  g.shadowBlur = 0;
  if (line) { // the spawn line: along it, with a short stroke at both ends
    const x = lineMapX(line.x), a = sy(line.l[0]), z = sy(line.l[1]);
    g.lineCap = 'round'; g.beginPath(); g.moveTo(x, a); g.lineTo(x, z); g.moveTo(x - 4, a); g.lineTo(x + 4, a); g.moveTo(x - 4, z); g.lineTo(x + 4, z);
    g.strokeStyle = '#000'; g.lineWidth = 5; g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 2.4; g.stroke();
  }
  if (b.drop) { // the supply crate of Classic (probe.js): a white cross on its place, both sides see it
    const x = sx(b.drop.x), y = sy(b.drop.y);
    g.strokeStyle = '#000'; g.lineWidth = 4; g.beginPath(); g.moveTo(x - 5, y - 5); g.lineTo(x + 5, y + 5); g.moveTo(x + 5, y - 5); g.lineTo(x - 5, y + 5); g.stroke();
    g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
  }
  for (const q of goals ?? []) { // the goals to choose from pulse
    const r = 7.5 + 2 * Math.sin(now / 160), x = sx(q.x), y = sy(q.y); g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.strokeStyle = '#000'; g.lineWidth = 4; g.stroke(); g.strokeStyle = '#ffd21f'; g.lineWidth = 2; g.stroke();
  }
}

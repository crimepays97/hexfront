// world-outpost.js - ground, light and surroundings of the scenery style "Outpost" (map-theme.js): a far-future settlement on a dusk-rose sand desert.
// Picture only; nothing here is known to the simulation. Everything is placed by fixed seeds. The pieces of the town are in props-outpost.js.
//   mkbgOutpost / paintGroundOutpost   the sand of the field, the zones of both sides, service tracks of the yards
//   paintTownOutpost, paintMapOutpost  inlaid tech paving round the houses, conduit lanes with faint lines of light
//   buildOutpostLand(k)                { field, env, update }: kerb of light, plain and hills, rocks, masts, dishes, pylons, spires, the far structures
import * as THREE from 'three';
import { plainGeometry } from './plain-geo.js';
import { detailize, mergeStill } from './desert3d.js';
import { decoLayout } from './city3d.js';
import { buildSky } from './world-desert.js';
import { buildLife } from './world-fx.js';
import { landHeight, reliefMesh } from './land-relief.js';
import { makeWorldKit, rng, rgb, shade, mt } from './world-kit.js';
import { M } from './world-mats.js';
import { lathe, ball, tube, rbox, slab } from './smooth-kit.js';
import { DRAW_OUTPOST, DRAW_OUTPOST_BIG, outpostTree, yardLamp, shard, dish, lattice, IVORY, SAND, WARM, METAL, STEEL, PANEL, ROCK, ROCK2, CYAN, AMBER, VIOLET, MINT } from './props-outpost.js';
import { PERF } from './perf.js';
import { Q } from './sim.js';

const HAZE = '#d8c1c2';
export const LOOK_OUTPOST = { fog: 0xd8c1c2, sun: 0xffe3cf, sky: 0xe6e4ff, ground: 0x97808a, fogOfWar: 0xd2c2cc, track: 0xb49a98 };
const SAND_RGB = '190,166,160';

/** Sand of the field: pale rose-grey, soft patches, long wind ripples and dark flint. */
export function mkbgOutpost(k) {
  const B = document.createElement('canvas'); B.width = k.TW; B.height = k.TH;
  const c = B.getContext('2d'), r = rng(4117), R = (a, b) => a + r() * (b - a);
  c.scale(k.TS, k.TS);
  c.fillStyle = '#bea6a0'; c.fillRect(0, 0, k.GW, k.GH);
  for (const [n, r0, r1, a] of [[160, 700, 1800, 0.07], [420, 250, 800, 0.08], [900, 90, 320, 0.06]]) for (let i = 0; i < n; i++) {
    const x = r() * k.GW, y = r() * k.GH, s = R(r0, r1);
    c.fillStyle = r() < 0.5 ? `rgba(232,212,204,${a + r() * 0.06})` : `rgba(122,94,108,${a + r() * 0.06})`;
    c.beginPath(); c.ellipse(x, y, s, s * R(0.5, 1), R(0, 3), 0, 7); c.fill();
  }
  c.lineCap = 'round';
  for (let i = 0; i < 260; i++) { // ripples in groups
    const x = r() * k.GW, y = r() * k.GH, L = R(50, 150);
    for (let j = 0; j < 5; j++) { c.strokeStyle = j % 2 ? 'rgba(236,218,208,.2)' : 'rgba(110,84,96,.14)'; c.lineWidth = R(4, 8); const px = x + j * 19 + R(-8, 8); c.beginPath(); c.moveTo(px, y - L / 2); c.quadraticCurveTo(px + R(14, 36), y, px + R(-6, 6), y + L / 2); c.stroke(); }
  }
  for (let i = 0; i < 2400; i++) { // flint with a small shadow
    const x = r() * k.GW, y = r() * k.GH, s = R(6, 16);
    c.fillStyle = 'rgba(62,44,60,.26)'; c.beginPath(); c.ellipse(x + s * 0.5, y + s * 0.5, s, s * 0.7, 0, 0, 7); c.fill();
    c.fillStyle = r() < 0.5 ? 'rgba(122,102,116,.75)' : 'rgba(178,160,162,.75)'; c.beginPath(); c.moveTo(x - s, y); c.lineTo(x, y - s * 0.7); c.lineTo(x + s, y + s * 0.1); c.lineTo(x + s * 0.1, y + s * 0.7); c.fill();
  }
  return { canvas: B };
}

let land = null; // the bare ground of the last painting, laid again over what lies beyond a shaped field
let bigTown = false, hasRiver = false; // the large map (city.$zones): trees and gear in the size of a man of 2 m. Set when its town is painted, so the old map never changes.

/** The ground of the field. Own half and enemy half keep their team colours. */
export function paintGroundOutpost(ctx, bg, ME, k) {
  const { TS, OX, OY, W, H, RT, Q: q, HL, BACK, zoneTint, current, mkzone } = k;
  bigTown = hasRiver = false; // paintTownOutpost follows when there is a town
  land = bg;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(bg, 0, 0);
  ctx.scale(TS, TS); ctx.translate(-OX, -OY);
  const own = zoneTint(current.own), foe = zoneTint(current.enemy);
  ctx.drawImage(mkzone(ME === 0 ? own : foe, 0, W / 2 + 10), 0, 0, W, H);
  ctx.drawImage(mkzone(ME === 0 ? foe : own, W / 2 - 10, W), 0, 0, W, H);
  for (const col of [`rgba(${SAND_RGB},.8)`, 'rgba(86,62,82,.16)']) { ctx.fillStyle = col; ctx.beginPath(); ctx.rect(-1600, -1600, W + 3200, H + 3200); ctx.rect(0, 0, W, H); ctx.fill('evenodd'); }
  ctx.fillStyle = 'rgba(236,222,216,.10)'; ctx.fillRect(0, 0, W, H);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(44,32,52,.35)'; ctx.lineWidth = 18; ctx.strokeRect(-6, -6, W + 12, H + 12);
  for (const tm of [0, 1]) { // target zones
    const x0 = tm ? W - RT.zone : 0, rgbs = (tm === ME ? own : foe).replace(/,[^,]*\)$/, '');
    const g = ctx.createLinearGradient(tm ? W : 0, 0, tm ? W - RT.zone : RT.zone, 0);
    g.addColorStop(0, rgbs + ',.55)'); g.addColorStop(1, rgbs + ',.14)');
    ctx.fillStyle = g; ctx.fillRect(x0, 0, RT.zone, H);
    ctx.save(); ctx.setLineDash([46, 30]); ctx.strokeStyle = rgbs + ',.9)'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(tm ? W - RT.zone : RT.zone, 0); ctx.lineTo(tm ? W - RT.zone : RT.zone, H); ctx.stroke(); ctx.restore();
  }
  ctx.save(); ctx.setLineDash([70, 50]); ctx.strokeStyle = 'rgba(232,250,252,.75)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke(); ctx.restore();
  ctx.strokeStyle = 'rgba(232,250,252,.9)'; ctx.lineWidth = 7; ctx.strokeRect(0, 0, W, H);
  for (const tm of [0, 1]) { // the yards: dark plating under the bases, service lines, marked pads at the building sites
    const sg = tm ? -1 : 1, ox = tm ? W : 0, oy = H / 2, w = (lx, ly) => [ox + sg * lx * q, oy + sg * ly * q];
    const path = (pts) => { ctx.beginPath(); pts.forEach((p, i) => { const a = w(p[0], p[1]); i ? ctx.lineTo(a[0], a[1]) : ctx.moveTo(a[0], a[1]); }); };
    ctx.fillStyle = 'rgba(58,48,70,.30)'; path([[22, -HL], [22, HL], [-BACK, HL], [-BACK, -HL]]); ctx.fill();
    ctx.fillStyle = 'rgba(58,48,70,.2)'; path([[22, -14], [130, -14], [130, 14], [22, 14]]); ctx.fill();
    for (const lx of [-300, -690]) for (const [wd, col] of [[34, 'rgba(44,36,56,.28)'], [9, 'rgba(120,225,232,.22)'], [3, 'rgba(196,252,255,.55)']]) { ctx.strokeStyle = col; ctx.lineWidth = wd; path([[lx, -HL * 0.97], [lx, HL * 0.97]]); ctx.stroke(); }
    for (let ly = -HL + 90; ly < HL; ly += 180) { ctx.strokeStyle = 'rgba(44,36,56,.2)'; ctx.lineWidth = 4; path([[-BACK, ly], [-150, ly]]); ctx.stroke(); }
    for (const side of [-548, -261, 261, 548]) { ctx.strokeStyle = 'rgba(240,190,110,.45)'; ctx.lineWidth = 6; path([[-352, side - 92], [-352, side + 92]]); ctx.stroke(); }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

const hex = (ctx, x, y, R) => { ctx.moveTo(x + R, y); for (let i = 1; i <= 6; i++) ctx.lineTo(x + Math.cos(i * 1.0472) * R, y + Math.sin(i * 1.0472) * R); };
const glowLine = (ctx, pts, col, w) => { for (const [f, a] of [[3.6, 0.07], [1.8, 0.16], [0.7, 0.55]]) { ctx.strokeStyle = `rgba(${col},${a})`; ctx.lineWidth = w * f; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke(); } };
const LIT = '132,236,240', WARMLIT = '255,196,110';

/** The paving of the town: cut-corner slabs of dark stone-ceramic with a hexagon inlay round every house, conduit lanes along the avenues, a few feeds of light. */
function paving(ctx, city, avenues, k) {
  const { TS, OX, OY } = k, r = rng(8123), list = city.filter((c) => !c.stall && !c.water), E = 30;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.scale(TS, TS); ctx.translate(-OX, -OY); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const oct = (c, e, cut) => { const x0 = c.x - c.hw - e, x1 = c.x + c.hw + e, y0 = c.y - c.hh - e, y1 = c.y + c.hh + e; ctx.moveTo(x0 + cut, y0); ctx.lineTo(x1 - cut, y0); ctx.lineTo(x1, y0 + cut); ctx.lineTo(x1, y1 - cut); ctx.lineTo(x1 - cut, y1); ctx.lineTo(x0 + cut, y1); ctx.lineTo(x0, y1 - cut); ctx.lineTo(x0, y0 + cut); ctx.closePath(); };
  const all = (e, cut, style) => { ctx.fillStyle = style; ctx.beginPath(); for (const c of list) oct(c, e, cut); ctx.fill('nonzero'); };
  if (bigTown) { all(E + 34, 46, 'rgba(122,86,66,.2)'); all(E + 8, 34, 'rgba(120,88,70,.45)'); all(E, 30, '#b39a85'); } // sandstone slabs
  else { all(E + 34, 46, 'rgba(74,58,82,.22)'); all(E + 8, 34, 'rgba(66,56,76,.5)'); all(E, 30, '#8f8591'); }
  ctx.save(); ctx.beginPath(); for (const c of list) oct(c, E, 30); ctx.clip('nonzero'); // the hexagon inlay, one lattice over the whole town
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const c of list) { x0 = Math.min(x0, c.x - c.hw - E); x1 = Math.max(x1, c.x + c.hw + E); y0 = Math.min(y0, c.y - c.hh - E); y1 = Math.max(y1, c.y + c.hh + E); }
  const R = 30, dx = R * 1.5, dy = R * 1.732;
  ctx.strokeStyle = 'rgba(62,50,74,.32)'; ctx.lineWidth = 3; ctx.beginPath();
  for (let i = 0, x = x0; x < x1 + R; x += dx, i++) for (let y = y0 + (i % 2 ? dy / 2 : 0); y < y1 + R; y += dy) if (list.some((c) => Math.abs(x - c.x) < c.hw + E + R && Math.abs(y - c.y) < c.hh + E + R)) { hex(ctx, x, y, R - 0.5); if (r() < 0.07) { ctx.fillStyle = r() < 0.5 ? 'rgba(206,196,204,.45)' : 'rgba(70,60,86,.4)'; ctx.fill(); ctx.beginPath(); } }
  ctx.stroke(); ctx.restore();
  for (const c of list) { ctx.strokeStyle = `rgba(${LIT},.34)`; ctx.lineWidth = 3.5; ctx.beginPath(); oct(c, E - 7, 25); ctx.stroke(); }
  for (const [e, a] of [[13, 0.08], [8, 0.1], [4, 0.14]]) all(e, 12, `rgba(34,24,46,${a})`); // the shade at the foot of a house
  for (const a of avenues) { // a lane: a dark smooth band, two lines of light at its edges, amber marks in the middle
    const vert = a.hh > a.hw, L0 = (vert ? a.y - a.hh : a.x - a.hw) - 180, L1 = (vert ? a.y + a.hh : a.x + a.hw) + 180, hw = (vert ? a.hw : a.hh) + 4;
    const P = (t, o) => (vert ? [a.x + o, t] : [t, a.y + o]), rect = (p, o) => { const A = P(L0 + p, -o), B = P(L1 - p, o); ctx.fillRect(Math.min(A[0], B[0]), Math.min(A[1], B[1]), Math.abs(B[0] - A[0]), Math.abs(B[1] - A[1])); };
    ctx.fillStyle = 'rgba(62,52,76,.22)'; rect(0, hw + 16); ctx.fillStyle = 'rgba(56,48,70,.34)'; rect(60, hw);
    for (const o of [-hw + 9, hw - 9]) glowLine(ctx, [P(L0 + 90, o), P(L1 - 90, o)], LIT, 4);
    ctx.fillStyle = `rgba(${WARMLIT},.5)`; for (let t = L0 + 130; t < L1 - 130; t += 120) { const A = P(t, -3), B = P(t + 34, 3); ctx.fillRect(Math.min(A[0], B[0]), Math.min(A[1], B[1]), Math.abs(B[0] - A[0]), Math.abs(B[1] - A[1])); }
  }
  for (let i = 0; i < list.length; i += 5) { // feeds from a house into the ground, ending in a node
    const c = list[i], sx = r() < 0.5 ? -1 : 1, x = c.x + sx * (c.hw + E - 7), y = c.y + (r() - 0.5) * c.hh, ex = x + sx * (50 + r() * 80), ey = y + (r() - 0.5) * 90;
    glowLine(ctx, [[x, y], [x + sx * 26, y], [ex, ey]], i % 10 ? LIT : WARMLIT, 3.5); ctx.fillStyle = 'rgba(60,50,74,.7)'; ctx.beginPath(); hex(ctx, ex, ey, 16); ctx.fill(); ctx.fillStyle = `rgba(${LIT},.75)`; ctx.beginPath(); ctx.arc(ex, ey, 5, 0, 7); ctx.fill();
  }
  ctx.restore();
}

const trace = (ctx, pts) => pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));

/** The ground beyond the edge of a field that is not a rectangle: the same land as around the field, so that the shape of the field reads at a glance. */
function beyond(ctx, outline, k) {
  const { TS, OX, OY, W, H } = k;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.scale(TS, TS); ctx.translate(-OX, -OY);
  ctx.beginPath(); ctx.rect(-30, -30, W + 60, H + 60); trace(ctx, outline); ctx.closePath(); ctx.clip('evenodd');
  if (land) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(land, 0, 0); ctx.restore(); }
  for (const col of [`rgba(${SAND_RGB},.8)`, 'rgba(86,62,82,.16)']) { ctx.fillStyle = col; ctx.fillRect(-30, -30, W + 60, H + 60); }
  ctx.restore();
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.scale(TS, TS); ctx.translate(-OX, -OY); ctx.lineJoin = 'round';
  for (const [col, width] of [['rgba(44,32,52,.35)', 40], ['rgba(232,250,252,.9)', 9]]) { ctx.strokeStyle = col; ctx.lineWidth = width; ctx.beginPath(); trace(ctx, outline); ctx.closePath(); ctx.stroke(); }
  ctx.restore();
}

/** The curved streets of the large map: a dark smooth band, two lines of light at its edges, amber marks in the middle (the look of the lanes in paving). */
function streets(ctx, list, outline, k) {
  const r = rng(6151);
  const { TS, OX, OY } = k;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.scale(TS, TS); ctx.translate(-OX, -OY);
  if (outline) { ctx.beginPath(); trace(ctx, outline); ctx.closePath(); ctx.clip(); }
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const stroke = (style, width, dash = []) => { ctx.strokeStyle = style; ctx.setLineDash(dash); for (const s of list) { ctx.lineWidth = width(s); ctx.beginPath(); trace(ctx, s.pts); ctx.stroke(); } };
  stroke('rgba(226,196,160,.75)', (s) => 2 * s.half + 70); // trodden sand along the road
  stroke('#8d7565', (s) => 2 * s.half); // the kerb, a warm stone
  stroke('#a89180', (s) => 2 * s.half - 26);
  stroke('rgba(104,82,74,.42)', (s) => 2 * s.half - 110); // the worn middle
  stroke(`rgba(${WARMLIT},.45)`, () => 7, [34, 110]);
  ctx.setLineDash([]);
  for (const s of list) for (let i = 1; i < s.pts.length; i++) { // tongues of sand blown over the edges
    const [x0, y0] = s.pts[i - 1], [x1, y1] = s.pts[i], len = Math.hypot(x1 - x0, y1 - y0) || 1, side = r() < 0.5 ? -1 : 1;
    if (r() < 0.45) continue;
    const o = (s.half - 8 - r() * 30) * side, x = x1 - ((y1 - y0) / len) * o, y = y1 + ((x1 - x0) / len) * o, a = Math.atan2(y1 - y0, x1 - x0);
    for (const [f, col] of [[1, 'rgba(206,172,140,.55)'], [0.6, 'rgba(228,200,166,.6)']]) { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, (40 + r() * 70) * f, (14 + r() * 26) * f, a + (r() - 0.5) * 0.5, 0, 7); ctx.fill(); }
  }
  ctx.restore();
}

/** An inlaid hexagon under every mast, pylon and array of the open field: they stand on something and are easier to make out. */
function pads(ctx, city, k) {
  const { TS, OX, OY } = k, PAD = { palm: 40, datePalm: 40, yardPalm: 36, tree: 42, grove: 66, well: 34 };
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.scale(TS, TS); ctx.translate(-OX, -OY);
  for (const d of decoLayout(city)) { const R = PAD[d.kind] * (bigTown ? 1.5 : 1); if (!R) continue;
    ctx.fillStyle = 'rgba(58,46,72,.36)'; ctx.beginPath(); hex(ctx, d.x, d.y, R); ctx.fill(); ctx.fillStyle = 'rgba(150,140,158,.7)'; ctx.beginPath(); hex(ctx, d.x, d.y, R * 0.66); ctx.fill();
    ctx.strokeStyle = `rgba(${LIT},.55)`; ctx.lineWidth = 4.5; ctx.beginPath(); hex(ctx, d.x, d.y, R * 0.8); ctx.stroke();
  }
  ctx.restore();
}

/** The large map lies in a warmer, golden desert: a tint over the whole painted ground (the plain round it is tinted alike, see update). */
function warmSand(ctx, k) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = 'rgba(190,142,86,.5)'; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore(); }

/** The paved square round a special building: sandstone, a double border, a star of darker stone under the house. */
function squares(ctx, list, k) {
  const { TS, OX, OY } = k;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.scale(TS, TS); ctx.translate(-OX, -OY);
  for (const p of list) {
    const box = (inset, col, fill, w = 0) => { const hw = p.hw - inset, hh = p.hh - inset, c = 190; ctx.beginPath();
      [[-hw + c, -hh], [hw - c, -hh], [hw, -hh + c], [hw, hh - c], [hw - c, hh], [-hw + c, hh], [-hw, hh - c], [-hw, -hh + c]].forEach(([u, v], i) => (i ? ctx.lineTo(p.x + u, p.y + v) : ctx.moveTo(p.x + u, p.y + v))); ctx.closePath();
      if (fill) { ctx.fillStyle = col; ctx.fill(); } else { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); } };
    box(-40, 'rgba(214,184,148,.55)', true); box(40, '#d2b48c', true); box(165, '#9a7458', false, 26); box(215, '#e3cba4', false, 16);
    for (const [n, R, col] of [[16, 0.86, '#b98f6c'], [12, 0.68, '#e0c8a0']]) { ctx.fillStyle = col; ctx.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * 6.28318, f = i % 2 ? R * 0.74 : R; const x = p.x + Math.cos(a) * (p.hw - 150) * f, y = p.y + Math.sin(a) * (p.hh - 150) * f; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.closePath(); ctx.fill(); }
    ctx.strokeStyle = 'rgba(128,96,74,.3)'; ctx.lineWidth = 5; ctx.beginPath(); // the joints of the flags
    for (let x = p.x - p.hw + 190; x < p.x + p.hw - 150; x += 120) { ctx.moveTo(x, p.y - p.hh + 60); ctx.lineTo(x, p.y + p.hh - 60); }
    for (let y = p.y - p.hh + 190; y < p.y + p.hh - 150; y += 120) { ctx.moveTo(p.x - p.hw + 60, y); ctx.lineTo(p.x + p.hw - 60, y); }
    ctx.stroke(); box(120, `rgba(${LIT},.4)`, false, 5);
  }
  ctx.restore();
}

export function paintTownOutpost(ctx, city, k) { bigTown = !!city.$zones; hasRiver = !!city.$river; if (city.$outline) beyond(ctx, city.$outline, k); if (bigTown) warmSand(ctx, k); paving(ctx, city, city.avenues || [], k); if (city.$plazas) squares(ctx, city.$plazas, k); if (city.$streets) streets(ctx, city.$streets, city.$outline, k); pads(ctx, city, k); }
/** The town of a map of the editor (city.$map). */
export const paintMapOutpost = paintTownOutpost;

// ---------- the surroundings
function sandTileOutpost() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d'), r = rng(515), R = (a, b) => a + r() * (b - a);
  g.fillStyle = '#bea6a0'; g.fillRect(0, 0, 512, 512);
  const wrap = (fn) => { for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) fn(dx, dy); };
  for (let i = 0; i < 240; i++) { const x = r() * 512, y = r() * 512, s = R(6, 40), col = r() < 0.5 ? 'rgba(232,212,204,.05)' : 'rgba(122,94,108,.05)'; wrap((dx, dy) => { g.fillStyle = col; g.beginPath(); g.arc(x + dx, y + dy, s, 0, 7); g.fill(); }); }
  for (let i = 0; i < 110; i++) { const x = r() * 512, y = r() * 512, L = R(20, 60), col = r() < 0.5 ? 'rgba(240,224,214,.14)' : 'rgba(104,80,96,.10)'; wrap((dx, dy) => { g.strokeStyle = col; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x + dx, y + dy - L / 2); g.quadraticCurveTo(x + dx + 10, y + dy, x + dx, y + dy + L / 2); g.stroke(); }); }
  for (let i = 0; i < 3200; i++) { g.fillStyle = r() < 0.5 ? 'rgba(244,230,222,.11)' : 'rgba(80,58,78,.11)'; g.fillRect(r() * 512, r() * 512, 1 + r() * 1.2, 1 + r() * 1.2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}

/** The far skyline, painted on the sky dome: thin spires, ring platforms on pylons and one tether that runs up out of sight. Costs no triangles. */
function paintSkyline(dome) {
  const tex = dome.material.map, cv = tex.image, g = cv.getContext('2d'), TW = cv.width, hy = cv.height * (0.5 / 0.62), deg = cv.height / (180 * 0.62), r = rng(3307), R = (a, b) => a + r() * (b - a);
  const wrap = (fn) => { for (const dx of [-TW, 0, TW]) fn(dx); };
  const col = (a) => `rgba(104,88,128,${a})`, spike = (x, w, h, a) => wrap((dx) => { g.fillStyle = col(a); g.beginPath(); g.moveTo(x + dx - w, hy); g.lineTo(x + dx - w * 0.22, hy - h * 0.55); g.lineTo(x + dx, hy - h); g.lineTo(x + dx + w * 0.22, hy - h * 0.55); g.lineTo(x + dx + w, hy); g.fill(); });
  const deck = (x, y, w, a) => wrap((dx) => { g.fillStyle = col(a); g.beginPath(); g.ellipse(x + dx, y, w, w * 0.14, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(190,245,248,.5)'; g.fillRect(x + dx - w * 0.6, y - 1, w * 1.2, 1.5); });
  for (let i = 0; i < 9; i++) { // groups of spires and masts
    const x0 = (i + R(0.1, 0.9)) * (TW / 9);
    for (let j = 0, n = 3 + Math.floor(r() * 4); j < n; j++) { const x = x0 + R(-90, 90), h = R(1.2, 4.6) * deg; spike(x, R(3, 9), h, R(0.45, 0.7)); if (r() < 0.45) deck(x, hy - h * R(0.45, 0.7), R(10, 24), 0.6); wrap((dx) => { g.fillStyle = 'rgba(255,190,110,.9)'; g.fillRect(x + dx - 1, hy - h - 2, 2.5, 2.5); }); }
  }
  for (const [x, w, h] of [[TW * 0.12, 74, 5.2], [TW * 0.57, 104, 4.2], [TW * 0.86, 58, 6]]) { // ring platforms on three legs
    const y = hy - h * deg; wrap((dx) => { g.strokeStyle = col(0.62); g.lineWidth = 4; for (const l of [-0.5, 0.05, 0.55]) { g.beginPath(); g.moveTo(x + dx + l * w * 0.7, y); g.lineTo(x + dx + l * w * 1.15, hy); g.stroke(); } g.lineWidth = 6; g.beginPath(); g.ellipse(x + dx, y, w, w * 0.17, 0, 0, 7); g.stroke(); }); deck(x, y - 6, w * 0.45, 0.65); spike(x, 5, h * deg + 26, 0.6);
  }
  for (const x of [TW * 0.33, TW * 0.72]) wrap((dx) => { // the tether: a slim mast on thin stays, its line leaves the sky
    g.strokeStyle = col(0.5); g.lineWidth = 2; for (const e of [-22, 22]) { g.beginPath(); g.moveTo(x + dx + e, hy); g.lineTo(x + dx, hy - 2.6 * deg); g.stroke(); }
    const q = g.createLinearGradient(0, hy, 0, 0); q.addColorStop(0, col(0.6)); q.addColorStop(1, col(0.08)); g.fillStyle = q; g.fillRect(x + dx - 2, 0, 4, hy);
    for (const e of [2.6, 4.4, 7]) { g.fillStyle = col(0.55); g.beginPath(); g.ellipse(x + dx, hy - e * deg, 13 - e, 2.5, 0, 0, 7); g.fill(); }
  });
  const hz = g.createLinearGradient(0, hy - 1.4 * deg, 0, hy + 1); hz.addColorStop(0, 'rgba(216,193,194,0)'); hz.addColorStop(1, 'rgba(216,193,194,.9)'); g.fillStyle = hz; g.fillRect(0, hy - 1.4 * deg, TW, 1.4 * deg + 1);
  tex.needsUpdate = true;
}

/** A prototype drawn once into a kit, then set down many times (one draw call). S: world units per unit of the drawing. */
function proto(S, seed, draw) { const k = makeWorldKit(S); mt(M.none); draw(k, rng(seed)); return k.done(); }

export function buildOutpostLand(k) {
  const { outline, loft, HX, HZ } = k, field = new THREE.Group(), env = new THREE.Group(), deko = new THREE.Group(), r = rng(2718), R = (a, b) => a + r() * (b - a);
  const PY = -0.14, S = Q * 0.01; // height of the plain; world units per kit unit
  const lam = new THREE.MeshLambertMaterial({ vertexColors: true }), lit = new THREE.MeshBasicMaterial({ vertexColors: true });
  // ---- plain, hills, sky
  const tile = sandTileOutpost(); tile.repeat.set(70, 70);
  const plain = new THREE.Mesh(plainGeometry(THREE, outline(0.992)), detailize(new THREE.MeshLambertMaterial({ map: tile }), 0.12, 0.45, 90, 22, 0.35));
  plain.rotation.x = -Math.PI / 2; plain.position.y = PY; plain.receiveShadow = true; env.add(plain);
  const plainMap = plain.material.map, plainCol = new THREE.Color(0xbea6a0); let plainFlat = false, plainWarm = false;
  const hill = landHeight(HX, HZ, 41);
  const sky = buildSky({ haze: HAZE, hazeRgb: '216,193,194', sky: ['#2b2c63', '#41488a', '#6573ac', '#8f97c0', '#c4b4c8', '#e2c3b8'], ridges: [[3.0, 0.5, 'rgba(140,122,158,.55)', 61], [2.2, 0.25, 'rgba(146,116,140,.7)', 73], [1.3, 0.05, 'rgba(158,122,132,.8)', 87]] });
  paintSkyline(sky); env.add(sky);
  const life = buildLife(HX, HZ, PY, { bird: 0x4a4058 }); deko.add(life.group);

  // ---- the kerb of the field: a low rim of pale ceramic with a line of light (nothing that stands in the way of a shot or the view)
  const kerb = new THREE.Mesh(loft(outline(1, 14), [{ y: PY, s: 1.018 }, { y: 0.03, s: 1.008 }, { y: 0.05, s: 1.0 }], 0.01, 11), new THREE.MeshLambertMaterial({ color: 0xb9adb4 }));
  kerb.castShadow = kerb.receiveShadow = true; field.add(kerb);
  const curve = new THREE.CatmullRomCurve3(outline(1.012, 10).map(([x, z]) => new THREE.Vector3(x, 0, z)), true), len = curve.getLength();
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
  const N = Math.floor(len / 1.1), dash = new THREE.InstancedMesh(new THREE.BoxGeometry(0.55, 0.03, 0.05), new THREE.MeshBasicMaterial({ color: 0x7fe8f0 }), N);
  for (let i = 0; i < N; i++) { const p = curve.getPointAt(i / N), t = curve.getTangentAt(i / N); q.setFromAxisAngle(up, Math.atan2(-t.z, t.x)); m4.compose(v.set(p.x, 0.055, p.z), q, one); dash.setMatrixAt(i, m4); }
  field.add(dash);

  // ---- places: outside the field, on the hills where there are any
  const gap = (x, z) => Math.hypot(Math.max(Math.abs(x) - HX, 0), Math.max(Math.abs(z) - (k.halfZ?.(x) ?? HZ), 0)); // distance to the table, whatever its shape
  const place = (d0, d1) => { for (let i = 0; i < 80; i++) { const x = R(-1, 1) * (HX + d1), z = R(-1, 1) * (HZ + d1), d = gap(x, z); if (d >= d0 && d <= d1) return [x, z]; } return [HX + d1, 0]; };
  /** Set `n` copies of a prototype down. at(i) -> [x, z], size(i) -> scale. */
  const scatter = (geo, n, at, size, mat = lam, cast = false, sink = 0.05, turn = () => r() * 6.283) => {
    const m = new THREE.InstancedMesh(geo, mat, n);
    for (let i = 0; i < n; i++) { const [x, z] = at(i), s = size(i); q.setFromAxisAngle(up, turn(i)); m4.compose(v.set(x, PY + hill(x, z) - sink * s, z), q, new THREE.Vector3(s, s, s)); m.setMatrixAt(i, m4); }
    m.castShadow = cast; m.receiveShadow = true; deko.add(m); return m;
  };

  // rocks and crystals round the field
  const rockGeo = proto(1, 11, (kit, s) => { for (const [x, y, q2] of [[0, 0, 1], [0.6, 0.3, 0.6], [-0.5, 0.45, 0.5], [0.1, -0.55, 0.4]]) shard(kit, x, y, -0.1, 0.55 * q2, q2 * (0.55 + s() * 0.4), s() < 0.5 ? ROCK : ROCK2, { n: 6, waist: 0.6, rot: s() * 6, dx: (s() - 0.5) * 0.25, dy: (s() - 0.5) * 0.25 }); });
  scatter(rockGeo, 190, () => place(1.2, 55), () => 0.25 + r() * r() * r() * 1.8);
  const crystalGeo = proto(1, 23, (kit, s) => { for (let i = 0; i < 5; i++) { const a = i * 2.4, e = i ? 0.4 : 0; shard(kit, Math.cos(a) * e, Math.sin(a) * e, -0.1, i ? 0.16 : 0.24, (i ? 0.6 : 1.3) + s() * 0.4, i % 3 ? VIOLET : MINT, { dx: Math.cos(a) * e * 0.8, dy: Math.sin(a) * e * 0.8, rot: s() * 6 }); } });
  scatter(crystalGeo, 46, () => place(2, 40), () => 0.5 + r() * r() * 2.2);
  const plantGeo = proto(S, 31, (kit, s) => { DRAW_OUTPOST.bush(kit, () => 0.8); void s; });
  scatter(plantGeo, 110, () => place(0.8, 24), () => 0.8 + r() * 0.9);

  // crags further out: clusters of hexagonal slate columns in banded tones, flat or slanted tops
  const column = (kit, x, y, R0, h, tone, rot, slant) => { const P = (i, z, f) => { const a = rot + (i / 6) * 6.28318; return [x + Math.cos(a) * R0 * f, y + Math.sin(a) * R0 * f, z + (z > 0 ? Math.cos(a) * slant : 0)]; }, bands = [[-0.6, 1.08, 0.72], [h * 0.3, 0.98, 0.9], [h * 0.36, 0.9, 1.22], [h * 0.42, 0.9, 0.88], [h, 0.8, 1.05]];
    for (let j = 0; j < bands.length - 1; j++) for (let i = 0; i < 6; i++) { const a = rot + ((i + 0.5) / 6) * 6.28318, nn = [Math.cos(a), Math.sin(a), 0.15], c0 = shade(tone, bands[j][2]), c1 = shade(tone, bands[j + 1][2]), A = P(i, bands[j][0], bands[j][1]), B = P(i + 1, bands[j][0], bands[j][1]), C = P(i + 1, bands[j + 1][0], bands[j + 1][1]), D = P(i, bands[j + 1][0], bands[j + 1][1]); kit.tn(A, B, C, nn, nn, nn, c0, c0, c1); kit.tn(A, C, D, nn, nn, nn, c0, c1, c1); }
    const top = shade(tone, 1.35), up2 = [0, 0, 1]; for (let i = 0; i < 6; i++) kit.tn([x, y, h], P(i, h, 0.8), P(i + 1, h, 0.8), up2, up2, up2, top, top, top); };
  const cragGeo = proto(1, 47, (kit, s) => { for (let i = 0; i < 13; i++) { const a = i * 2.39996, e = i ? 1.3 + Math.sqrt(i) * 1.15 : 0; column(kit, Math.cos(a) * e * 1.3, Math.sin(a) * e, 1.2 + s() * 0.9, Math.max(1, 7.5 - e * 1.3 + s() * 3), s() < 0.5 ? '#8d7180' : '#736078', s() * 6, (s() - 0.5) * 0.9); } });
  scatter(cragGeo, 20, (i) => { const a = (i / 20) * 6.283 + r() * 0.3; return [Math.cos(a) * (HX + R(30, 62)), Math.sin(a) * (HZ + R(30, 62))]; }, () => 0.6 + r() * 0.8, lam, false, 0.1);

  // ---- masts, dishes, pylons, spires
  const mastGeo = proto(1, 53, (kit) => { lathe(kit, 0, 0, 0, [[0.9, 0], [0.8, 0.25]], SAND, 6); lattice(kit, 0, 0, 0.2, 0.55, 6.4, { lv: 6, t: 0.05 }); });
  const beaconGeo = proto(1, 54, (kit) => { ball(kit, 0, 0, 8.14, 0.14, 0.14, 0.14, AMBER, { plain: true, dark: 0 }); });
  const masts = [];
  for (let i = 0; i < 11; i++) { const [x, z] = place(4, 16); masts.push([x, z, R(0.55, 1.05)]); }
  for (let i = 0; i < 16; i++) { const [x, z] = place(16, 48); masts.push([x, z, R(1.1, 2.1)]); }
  scatter(mastGeo, masts.length, (i) => masts[i], (i) => masts[i][2], lam, true, 0.02, () => 0);
  scatter(beaconGeo, masts.length, (i) => masts[i], (i) => masts[i][2], lit, false, 0.02, () => 0);

  const dishGeo = proto(1, 61, (kit) => { lathe(kit, 0, 0, 0, [[0.8, 0], [0.7, 0.35], [0.22, 0.7], [0.18, 1.7]], SAND, 8); ball(kit, 0, 0, 1.75, 0.3, 0.3, 0.3, METAL, { plain: true }); dish(kit, 0, 0, 2.1, 1.6, 0, 0.75, { seg: 12 }); });
  const dishes = [];
  for (const [cx, cz] of [[-HX * 0.55, -HZ - 13], [HX * 0.42, -HZ - 17], [-HX - 16, HZ * 0.3], [HX + 14, -HZ * 0.4], [HX * 0.6, HZ + 18], [-HX * 0.3, HZ + 26]]) for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) dishes.push([cx + (i - 1) * 4.4 + j * 1.6, cz + j * 4.2 - 2, cx]);
  scatter(dishGeo, dishes.length, (i) => dishes[i], () => 1, lam, true, 0.03, (i) => -1.2 + Math.sin(dishes[i][2]) * 0.9);

  const spireGeo = proto(1, 67, (kit) => { lathe(kit, 0, 0, 0, [[1.3, 0], [0.75, 1.2], [0.34, 6], [0.16, 13], [0.03, 16]], IVORY, 8); for (const [z, rr] of [[6.5, 1.15], [9.4, 0.8], [12, 0.52]]) { lathe(kit, 0, 0, z, [[0.2, 0], [rr, 0.14], [rr, 0.3], [0.2, 0.42]], STEEL, 10, { cap: false }); lathe(kit, 0, 0, z + 0.16, [[rr + 0.02, 0], [rr + 0.02, 0.1]], CYAN, 10, { cap: false }); } });
  const spires = [];
  for (let i = 0; i < 16; i++) { const [x, z] = place(9, 46); spires.push([x, z, R(0.45, 1.25)]); }
  scatter(spireGeo, spires.length, (i) => spires[i], (i) => spires[i][2], lam, true);

  // ---- pylon lines with cables, along the back and the front
  const big = makeWorldKit(1), glow = makeWorldKit(1); mt(M.none);
  const gy = (x, z) => hill(x, z); // kit (x, y, z) -> world (x, z up, y across)
  for (const [z0, x0, x1] of [[-HZ - 7.5, -HX - 20, HX + 20], [HZ + 11, -HX * 0.9, HX * 0.9]]) {
    const n = Math.round((x1 - x0) / 17), at = [];
    for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, z = z0 + Math.sin(i * 2.1) * 2; if (Math.abs(x) < 6) continue; const y = gy(x, z) - 0.1; at.push([x, z, y]);
      lathe(big, x, z, y, [[0.55, 0], [0.3, 0.6], [0.13, 4.6]], IVORY, 6); tube(big, [x, z - 1.1, y + 4.2], [x, z + 1.1, y + 4.2], 0.08, METAL, 4); for (const s of [-1, 1]) { tube(big, [x, z, y + 3.2], [x, z + s * 0.9, y + 4.2], 0.05, METAL, 3); ball(glow, x, z + s * 1.1, y + 4.25, 0.12, 0.12, 0.16, CYAN, { plain: true, dark: 0 }); } }
    for (let i = 1; i < at.length; i++) for (const s of [-1.05, 1.05]) { const A = at[i - 1], B = at[i], mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2 + s, my = (A[2] + B[2]) / 2 + 3.5; tube(big, [A[0], A[1] + s, A[2] + 4.2], [mx, mz, my], 0.03, METAL, 3); tube(big, [mx, mz, my], [B[0], B[1] + s, B[2] + 4.2], 0.03, METAL, 3); }
  }

  // ---- the far structures
  const ringAt = (kit, x, y, z, R0, R1, h, c, seg = 28) => lathe(kit, x, y, z, [[R0, 0], [R1, h * 0.25], [R1, h * 0.75], [R0, h], [R0, 0]], c, seg, { cap: false });
  { // the elevator: a buttressed anchor and a mast that leaves the picture, with stations on it
    const x = -HX * 0.34, z = -HZ - 30, y = gy(x, z) - 0.3;
    lathe(big, x, z, y, [[9, 0], [8.4, 1.2], [5, 2.2], [3, 5], [2.2, 7]], SAND, 14);
    for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.5, c = Math.cos(a), s = Math.sin(a); tube(big, [x + c * 11, z + s * 11, y], [x + c * 1.6, z + s * 1.6, y + 19], 0.75, IVORY, 6, 0.4); ball(glow, x + c * 11, z + s * 11, y + 1, 0.35, 0.35, 0.35, AMBER, { plain: true, dark: 0 }); }
    lathe(big, x, z, y + 6, [[2.2, 0], [1.5, 14], [0.85, 34], [0.4, 70], [0.16, 190]], IVORY, 8);
    for (const [h, rr] of [[21, 4.6], [36, 3.2], [58, 2.2], [92, 1.5]]) { ringAt(big, x, z, y + h, rr * 0.6, rr, 1.1, STEEL, 18); lathe(glow, x, z, y + h + 0.45, [[rr + 0.04, 0], [rr + 0.04, 0.25]], CYAN, 18, { cap: false }); for (let i = 0; i < 3; i++) { const a = i * 2.094; tube(big, [x, z, y + h + 0.5], [x + Math.cos(a) * rr * 0.7, z + Math.sin(a) * rr * 0.7, y + h + 0.55], 0.14, METAL, 4); } }
  }
  for (const [x, z, h, R0, tilt] of [[HX * 0.3, -HZ - 34, 15, 11, 0], [HX + 34, HZ * 0.5, 12, 8, 1], [-HX - 36, -HZ * 0.2, 17, 9, 2], [-HX * 0.55, HZ + 42, 11, 7.5, 3]]) { // ring platforms on pylons
    const y = gy(x, z) - 0.3;
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + tilt, c = Math.cos(a), s = Math.sin(a); tube(big, [x + c * R0 * 1.05, z + s * R0 * 1.05, y], [x + c * R0 * 0.82, z + s * R0 * 0.82, y + h], 0.55, SAND, 6, 0.35); tube(big, [x, z, y + h + 0.8], [x + c * R0 * 0.8, z + s * R0 * 0.8, y + h + 0.8], 0.28, METAL, 5); }
    ringAt(big, x, z, y + h, R0 * 0.72, R0, 1.7, IVORY); lathe(glow, x, z, y + h + 0.65, [[R0 + 0.05, 0], [R0 + 0.05, 0.3]], CYAN, 28, { cap: false });
    lathe(big, x, z, y + h - 2.2, [[0.3, 0], [2.4, 2], [2.8, 3.2], [1.6, 4.4], [0.3, 7], [0.06, 11]], SAND, 12);
    for (let i = 0; i < 8; i++) { const a = i * 0.785, m = [x + Math.cos(a) * R0 * 0.87, z + Math.sin(a) * R0 * 0.87, y + h + 1.9]; rbox(big, m[0], m[1], m[2] - 0.25, 1.4, 1.1, 0.7, i % 2 ? WARM : IVORY, { r: 0.25, b: 0.15, seg: 1, da: a }); }
    ball(glow, x, z, y + h + 9, 0.3, 0.3, 0.3, AMBER, { plain: true, dark: 0 });
  }
  for (const [x, z, sc] of [[HX * 0.72, -HZ - 26, 1.9], [-HX * 0.82, -HZ - 22, 1.5], [HX + 30, -HZ - 24, 2.2], [-HX - 28, HZ + 22, 1.7]]) { // the great masts
    const y = gy(x, z) - 0.2; lattice(big, x, z, y, 1.7 * sc, 15 * sc, { lv: 8, t: 0.14 * sc, panels: true }); ball(glow, x, z, y + 15 * sc * 1.24, 0.34, 0.34, 0.34, AMBER, { plain: true, dark: 0 });
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 1; tube(big, [x, z, y + 11 * sc], [x + Math.cos(a) * 6 * sc, z + Math.sin(a) * 6 * sc, y], 0.035, METAL, 3); }
    dish(big, x + 0.6 * sc, z + 0.6 * sc, y + 9 * sc, 1.2 * sc, 0.8, 0.15, { seg: 12 });
  }
  for (const [x, z, sc, az] of [[-HX * 0.08 - 14, -HZ - 19, 5.4, 1.3], [HX + 20, HZ * 0.1, 4.2, 3.6]]) { // two great listening dishes
    const y = gy(x, z) - 0.3; lathe(big, x, z, y, [[sc * 0.7, 0], [sc * 0.55, sc * 0.18], [sc * 0.2, sc * 0.5], [sc * 0.16, sc * 0.95]], SAND, 10); dish(big, x, z, y + sc * 1.15, sc, az, 0.8, { seg: 20 });
  }
  { // solar sail fields
    for (const [cx, cz] of [[HX * 0.12 + 10, -HZ - 15], [-HX * 0.7, HZ + 16]]) for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const x = cx + i * 2.9, z = cz + j * 3.1, y = gy(x, z); tube(big, [x, z, y - 0.2], [x, z, y + 0.9], 0.08, METAL, 3); slab(big, [x, z, y + 1], [1.25, 0, 0], [0, 0.85, 0.55], 0.08, PANEL, IVORY); }
  }
  const bm = new THREE.Mesh(big.done(), lam); bm.castShadow = false; bm.receiveShadow = true; deko.add(bm);
  deko.add(new THREE.Mesh(glow.done(), lit));

  // ---- the loose gear of both yards: cargo, cells, barriers, light posts. It keeps clear of the building sites, the oil rig and the workers in the middle.
  const gear = new THREE.Group(), HL = k.HL;
  const yardGear = (big) => { // big: the large map; the same places, each thing in its grown drawing instead of the plain 1.5
  const gk = makeWorldKit(S), f = big ? 1 : 1.5; mt(M.none);
  for (const tm of [0, 1]) {
    const s = rng(6100 + tm * 97), T = (a, b) => a + s() * (b - a), sg = tm ? -1 : 1, X = (lx) => sg * lx - sg * (k.W / 2) / k.Q, Y = (ly) => sg * ly;
    const put = (kind, lx, ly, a = 0) => { const x = X(lx), y = Y(ly), c = Math.cos(a + (tm ? Math.PI : 0)), si = Math.sin(a + (tm ? Math.PI : 0)), p = (w) => [x + (w[0] * c - w[1] * si) * f, y + (w[0] * si + w[1] * c) * f, w[2] * f], n = (w) => [w[0] * c - w[1] * si, w[0] * si + w[1] * c, w[2]];
      (big ? DRAW_OUTPOST_BIG[kind] : kind === 'lantern' ? yardLamp : DRAW_OUTPOST[kind])({ tn: (a1, b, d, na, nb, nc, ...cols) => gk.tn(p(a1), p(b), p(d), n(na), n(nb), n(nc), ...cols) }, rng((s() * 4294967296) >>> 0)); };
    const CL = [
      (lx, ly) => { put('barrel', lx, ly); put('barrel', lx + 26, ly + 22); put('barrel', lx + 8, ly - 30); put('sandbags', lx - 40, ly, 1.5708); },
      (lx, ly) => { for (let i = 0; i < 3; i++) put('crate', lx + (i - 1) * 38, ly + T(-8, 8), T(-0.2, 0.2)); put('baskets', lx + 8, ly + 38); },
      (lx, ly) => { put('tarpShelter', lx, ly, T(-0.2, 0.2)); put('rugStand', lx + 8, ly + 50, T(0, 3)); put('lantern', lx - 44, ly - 36); },
      (lx, ly) => { put('coop', lx, ly); put('sacks', lx + 34, ly + 20); put('sandbags', lx + 56, ly, 1.5708); },
      (lx, ly) => { put('cart', lx, ly, T(0, 3)); put('tyrePile', lx + 42, ly - 24); put('lantern', lx + 20, ly + 48, 3.14); },
      (lx, ly) => { put('hayStack', lx, ly); put('clayOven', lx + 44, ly + 8); },
    ];
    for (const side of [-1, 1]) for (let i = 0, ly = 780 + T(0, 60); ly < HL - 90; ly += T(150, 230), i++) CL[(i + (side > 0 ? 2 : 0) + tm) % CL.length](T(-640, -430), side * ly);
    for (let ly = -HL + 60; ly < HL - 60; ly += 62) if (!(ly > -720 && ly < -380) && s() > 0.12) put('sandbags', -748, ly, 1.5708); // the barrier along the back line, open behind the oil rig
    for (let ly = -HL + 200; ly < HL - 100; ly += 520) if (Math.abs(ly + 548) > 200) put('lantern', -722, ly + T(-30, 30));
  }
  const gm = new THREE.Mesh(gk.done(), lam); gm.castShadow = gm.receiveShadow = true; gear.add(gm); return gm;
  };
  const plainGear = yardGear(false); let grownGear = null, groves = null; field.add(gear);

  // ---- the large map only: trees round the field beyond the kerb (built the first time such a town is painted)
  const growGroves = () => {
    const s = rng(9203), at = [];
    for (let i = 0; i < 70; i++) { for (let n = 0; n < 40; n++) { const x = (s() * 2 - 1) * (HX + 16), z = (s() * 2 - 1) * (HZ + 16), d = gap(x, z); if (d > 1.6 && d < 14) { at.push([x, z, 0.8 + s() * 0.35, s() * 6.283]); break; } } }
    groves = new THREE.Group(); deko.add(groves);
    for (const [n, H, C] of [[0, 6.5, 4.2], [1, 8.4, 5.6]]) {
      const geo = proto(S, 71 + n, (kit, r2) => outpostTree(kit, r2, H, C)), list = at.filter((_, i) => i % 2 === n), m = new THREE.InstancedMesh(geo, lam, list.length);
      list.forEach(([x, z, sc, turn], i) => { q.setFromAxisAngle(up, turn); m4.compose(v.set(x, PY + hill(x, z) - 0.03, z), q, new THREE.Vector3(sc, sc, sc)); m.setMatrixAt(i, m4); });
      m.castShadow = m.receiveShadow = true; groves.add(m);
    }
  };

  // ---- dust on the wind
  const NDU = 200, dpos = new Float32Array(NDU * 3), dseed = [];
  for (let i = 0; i < NDU; i++) { dpos[i * 3] = R(-1, 1) * HX * 1.5; dpos[i * 3 + 1] = 0.3 + r() * 4; dpos[i * 3 + 2] = R(-1, 1) * HZ * 1.5; dseed.push(r() * 6.28); }
  const dgeo = new THREE.BufferGeometry(); dgeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  const dc = document.createElement('canvas'); dc.width = dc.height = 32; { const g = dc.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); }
  const dust = new THREE.Points(dgeo, new THREE.PointsMaterial({ color: 0xeedbd6, size: 0.4, map: new THREE.CanvasTexture(dc), transparent: true, opacity: 0.14, depthWrite: false })); dust.frustumCulled = false; deko.add(dust);

  mergeStill(env);
  const slopes = detailize(new THREE.MeshLambertMaterial({ map: tile }), 0.12, 0.45, 90, 22, 0.35); // the hills: warm with the plain on the large map
  deko.add(reliefMesh(hill, HX, HZ, PY, slopes, { a: 0xa88a92, b: 0x6a5670, dry: 0xc6b0ae }));
  env.add(deko);
  field.visible = env.visible = false;
  let lastT = 0;
  const update = (t) => {
    deko.visible = !PERF.on; gear.visible = !PERF.on;
    kerb.visible = dash.visible = !hasRiver; // a river leaves the field: no kerb dams it (the painted edge line stays)
    if (bigTown && !grownGear) { grownGear = yardGear(true); growGroves(); }
    plainGear.visible = !bigTown; if (grownGear) grownGear.visible = groves.visible = bigTown;
    if (plainFlat !== PERF.on || plainWarm !== bigTown) { plainFlat = PERF.on; plainWarm = bigTown; plain.material.map = plainFlat ? null : plainMap; plain.material.color.set(plainFlat ? (bigTown ? 0xbe966e : plainCol) : bigTown ? 0xffe6bc : 0xffffff); plain.material.needsUpdate = true; slopes.color.set(bigTown ? 0xffe6bc : 0xffffff); }
    if (PERF.on) return;
    life.update(t);
    const dt = Math.min(0.1, t - (lastT || t)); lastT = t;
    for (let i = 0; i < NDU; i++) { dpos[i * 3] += (1.1 + Math.sin(t * 0.3 + dseed[i]) * 0.4) * dt; dpos[i * 3 + 1] += Math.sin(t * 0.7 + dseed[i]) * 0.1 * dt; if (dpos[i * 3] > HX * 1.5) dpos[i * 3] = -HX * 1.5; }
    dgeo.attributes.position.needsUpdate = true;
  };
  return { field, env, update };
}

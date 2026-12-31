// world-terra.js - the green theme of the field ("terra", map-theme.js): the home of Terra Firma. Meadows, asphalt, tall flats, wind turbines.
// Picture only; the field, the town plan and every rule are those of the desert town. It gives render3d.js the same things desert3d.js gives it:
//   mkbgTerra(k)                        the meadow of the ground (painted once)
//   paintGroundTerra(ctx,bg,ME,k)       zone tints, lines, paved base yards
//   paintTownTerra(ctx,city,k)          asphalt roads with markings, pavements round the houses, courtyards
//   buildTerra(k)                       { field, env, update }: a verge round the field, the land with woods, farm fields, hills, turbines
// Performance mode, as in the desert: the scenery nothing in the game touches is hidden, the plain is one flat colour, nothing moves.
import * as THREE from 'three';
import { plainGeometry } from './plain-geo.js';
import { landHeight, reliefMesh } from './land-relief.js'; // hills and small mountains round the field
import { PERF } from './perf.js';
import { buildSky, buildYardDeco } from './world-desert.js';
import { buildLife } from './world-fx.js';
import { detailize, mergeStill } from './desert3d.js';
import { stripKit, shade, vary, pick, rng, mt } from './world-kit.js';
import { M } from './world-mats.js';
import { windMaterial } from './world-plants.js';
import { leafTree, fir, shrub, grass, flowers, boulders } from './props-modern.js';

const HAZE = '#c4d5cf';
/** The light of the green theme (render3d.js): the haze at the edge of the plain, the sun, the sky light and the light from the ground. */
export const TERRA_LOOK = { fog: 0xc4d5cf, mist: 0x38434a, mistLit: 0xa2ada8, sun: 0xfff2dc, sky: 0xdcebff, ground: 0x6a9042, fogOfWar: 0xd6dfda, clear: 0x1a2016 };

const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const blob = (c, x, y, rx, ry, a, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, 7); c.fill(); };

/** The meadow of the field: soft patches of richer and drier grass, blades in tufts, clover and flower specks, a few worn tracks. */
export function mkbgTerra(k) {
  const B = document.createElement('canvas'); B.width = k.TW; B.height = k.TH;
  const c = B.getContext('2d'), rnd = seeded(61), R = (a, b) => a + rnd() * (b - a);
  c.scale(k.TS, k.TS);
  c.fillStyle = '#66a238'; c.fillRect(0, 0, k.GW, k.GH);
  for (const [n, r0, r1, a] of [[150, 700, 1700, 0.11], [420, 240, 760, 0.11], [900, 80, 300, 0.1]])
    for (let i = 0; i < n; i++) { const q = rnd(), x = rnd() * k.GW, y = rnd() * k.GH, r = R(r0, r1); blob(c, x, y, r, r * R(0.45, 1), R(0, 3), q < 0.42 ? `rgba(146,196,58,${a + rnd() * 0.08})` : q < 0.82 ? `rgba(46,110,34,${a + rnd() * 0.08})` : `rgba(170,170,66,${a})`); }
  c.lineCap = 'round'; c.lineWidth = 3.2;
  for (const col of ['rgba(168,220,74,.46)', 'rgba(40,96,28,.42)', 'rgba(108,176,48,.5)']) { // blades: short strokes, one path per colour
    c.strokeStyle = col; c.beginPath();
    for (let i = 0; i < 2300; i++) { const x = rnd() * k.GW, y = rnd() * k.GH; for (let j = 0; j < 3; j++) { const px = x + R(-14, 14), py = y + R(-10, 10); c.moveTo(px, py); c.lineTo(px + R(-5, 5), py - R(8, 18)); } }
    c.stroke();
  }
  for (let i = 0; i < 520; i++) { // flowers and clover in small drifts
    const x = rnd() * k.GW, y = rnd() * k.GH, col = pick(rnd, ['rgba(244,242,224,.9)', 'rgba(232,200,70,.9)', 'rgba(244,242,224,.9)', 'rgba(182,130,190,.85)', 'rgba(214,96,70,.85)']);
    for (let j = 0, n = 5 + Math.floor(rnd() * 12); j < n; j++) blob(c, x + R(-46, 46), y + R(-34, 34), R(2.4, 4.4), R(2, 3.6), 0, col);
  }
  for (let i = 0; i < 9; i++) { // worn tracks across the meadow: two ruts of bare earth
    let y = R(0.1, 0.9) * k.GH; const pts = [];
    for (let x = -100; x <= k.GW + 100; x += 300) { y += R(-120, 120); y = Math.max(k.GH * 0.05, Math.min(k.GH * 0.95, y)); pts.push([x, y]); }
    for (const d of [-22, 22]) { c.strokeStyle = 'rgba(132,108,66,.22)'; c.lineWidth = 15; c.beginPath(); pts.forEach((p, j) => { if (!j) c.moveTo(p[0], p[1] + d); else { const q = pts[j - 1]; c.quadraticCurveTo(q[0], q[1] + d, (q[0] + p[0]) / 2, (q[1] + p[1]) / 2 + d); } }); c.stroke(); }
  }
  return { canvas: B };
}

/** The ground of the field: own and enemy half keep their team colours, the same lines as in the desert. */
export function paintGroundTerra(ctx, bg, ME, k) {
  const { TS, OX, OY, W, H, RT, Q, HL, BACK, zoneTint, current, mkzone } = k;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(bg, 0, 0);
  ctx.scale(TS, TS);
  ctx.translate(-OX, -OY);
  const own = zoneTint(current.own), foe = zoneTint(current.enemy);
  ctx.drawImage(mkzone(ME === 0 ? own : foe, 0, W / 2 + 10), 0, 0, W, H);
  ctx.drawImage(mkzone(ME === 0 ? foe : own, W / 2 - 10, W), 0, 0, W, H);
  ctx.fillStyle = 'rgba(40,62,28,.2)'; ctx.beginPath(); ctx.rect(-1600, -1600, W + 3200, H + 3200); ctx.rect(0, 0, W, H); ctx.fill('evenodd'); // outside the field: a darker, rougher meadow
  for (let x = 0, i = 0; x < W; x += 570, i++) { ctx.fillStyle = i % 2 ? 'rgba(236,248,190,.055)' : 'rgba(20,50,10,.045)'; ctx.fillRect(x, 0, Math.min(570, W - x), H); } // mown in stripes, faintly
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(34,46,14,.3)'; ctx.lineWidth = 18; ctx.strokeRect(-6, -6, W + 12, H + 12);
  for (const tm of [0, 1]) { // target zones: the end strip of each team
    const x0 = tm ? W - RT.zone : 0, col = tm === ME ? own : foe, rgbs = col.replace(/,[^,]*\)$/, '');
    const g = ctx.createLinearGradient(tm ? W : 0, 0, tm ? W - RT.zone : RT.zone, 0);
    g.addColorStop(0, rgbs + ',.55)'); g.addColorStop(1, rgbs + ',.14)');
    ctx.fillStyle = g; ctx.fillRect(x0, 0, RT.zone, H);
    ctx.save(); ctx.setLineDash([46, 30]); ctx.strokeStyle = rgbs + ',.9)'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(tm ? W - RT.zone : RT.zone, 0); ctx.lineTo(tm ? W - RT.zone : RT.zone, H); ctx.stroke(); ctx.restore();
  }
  ctx.save(); ctx.setLineDash([70, 50]); ctx.strokeStyle = 'rgba(250,250,240,.6)'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke(); ctx.restore();
  ctx.strokeStyle = 'rgba(250,250,240,.85)'; ctx.lineWidth = 7; ctx.strokeRect(0, 0, W, H);
  for (const tm of [0, 1]) { // the base yards: concrete slabs, stains of oil and tyres
    const ang = tm ? Math.PI : 0, ca = Math.cos(ang), sa = Math.sin(ang), ox = tm ? W : 0, oy = H / 2, r = rng(5200 + tm), R = (a, b) => a + r() * (b - a);
    const w = (lx, ly) => [ox + (lx * ca - ly * sa) * Q, oy + (lx * sa + ly * ca) * Q];
    const path = (pts) => { ctx.beginPath(); pts.forEach((p, i) => { const q = w(p[0], p[1]); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }); ctx.closePath(); };
    const line = (a, b, lw, col) => { const p = w(a[0], a[1]), q = w(b[0], b[1]); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); };
    ctx.fillStyle = '#8f9089'; path([[22, -HL], [22, HL], [-BACK, HL], [-BACK, -HL]]); ctx.fill();
    ctx.fillStyle = tm === ME ? 'rgba(70,110,170,.1)' : 'rgba(170,80,70,.1)'; ctx.fill();
    for (let i = 0; i < 240; i++) { const q = w(R(-BACK + 30, 0), R(-HL, HL) * 0.98); blob(ctx, q[0], q[1], R(14, 52), R(10, 34), R(0, 3), r() < 0.5 ? 'rgba(60,62,58,.1)' : 'rgba(214,214,204,.1)'); }
    for (let lx = -BACK + 120; lx < 0; lx += 120) line([lx, -HL], [lx, HL], 3, 'rgba(52,54,50,.3)');
    for (let ly = -Math.floor(HL / 120) * 120; ly < HL; ly += 120) line([-BACK, ly], [22, ly], 3, 'rgba(52,54,50,.3)');
    line([-300, -HL * 0.97], [-300, HL * 0.97], 58, 'rgba(58,60,62,.55)'); line([-300, -HL * 0.97], [-300, HL * 0.97], 3, 'rgba(236,196,70,.8)'); // the service road along the yard
    for (const side of [-548, -261, 261, 548]) for (let i = 0; i < 5; i++) { const q = w(-340 + R(-25, 25), side + R(-150, 150)), rr = R(9, 24); blob(ctx, q[0], q[1], rr, rr * R(0.6, 1), 0, `rgba(24,24,22,${R(0.12, 0.26)})`); }
    line([22, -HL], [22, HL], 9, 'rgba(216,216,206,.9)');
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

/** The town in the green theme: roads that run on as country roads to both bases, pavements round every house, courtyards. */
export function paintTownTerra(ctx, city, k) {
  const { TS, OX, OY, W, H } = k, r = rng(877), R = (a, b) => a + r() * (b - a);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.scale(TS, TS); ctx.translate(-OX, -OY);
  const av = city.avenues || [], along = av.filter((a) => a.hw > a.hh), across = av.filter((a) => a.hh >= a.hw);
  const ys = [...new Set(along.map((a) => Math.round(a.y)))];
  const speck = (x0, y0, x1, y1, n, a) => { for (let i = 0; i < n; i++) { const s = 2 + r() * 4; ctx.fillStyle = r() < 0.5 ? `rgba(22,24,26,${a})` : `rgba(190,190,184,${a * 0.8})`; ctx.fillRect(R(x0, x1), R(y0, y1), s, s * 0.8); } };
  // verges and country roads from base to base
  for (const y of ys) {
    ctx.fillStyle = 'rgba(128,112,74,.45)'; ctx.fillRect(0, y - 82, W, 164);
    ctx.fillStyle = '#55585b'; ctx.fillRect(0, y - 62, W, 124);
    speck(0, y - 60, W, y + 60, Math.round(W / 14), 0.18);
    ctx.fillStyle = 'rgba(236,236,226,.75)'; ctx.fillRect(0, y - 55, W, 4); ctx.fillRect(0, y + 51, W, 4);
    for (let x = 30; x < W; x += 140) ctx.fillRect(x, y - 2.5, 70, 5);
  }
  // pavements round the houses and courtyards
  for (const yd of city.yards || []) {
    ctx.fillStyle = '#5b9a36'; ctx.fillRect(yd.x - yd.hw, yd.y - yd.hh, 2 * yd.hw, 2 * yd.hh);
    ctx.fillStyle = 'rgba(196,192,178,.8)'; ctx.fillRect(yd.x - yd.hw, yd.y - 13, 2 * yd.hw, 26); ctx.fillRect(yd.x - 13, yd.y - yd.hh, 26, 2 * yd.hh);
    blob(ctx, yd.x, yd.y, Math.min(yd.hw, yd.hh) * 0.34, Math.min(yd.hw, yd.hh) * 0.34, 0, 'rgba(196,192,178,.95)');
  }
  for (const c of city) { ctx.fillStyle = '#8c8d86'; ctx.fillRect(c.x - c.hw - 34, c.y - c.hh - 34, 2 * c.hw + 68, 2 * c.hh + 68); }
  for (const c of city) { // paving on top of all curbs, so neighbours run into one another
    const x = c.x - c.hw - 29, y = c.y - c.hh - 29, w = 2 * c.hw + 58, h = 2 * c.hh + 58;
    ctx.fillStyle = '#aeaca1'; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(70,70,64,.22)'; ctx.lineWidth = 2; ctx.beginPath();
    for (let u = x + 34; u < x + w; u += 34) { ctx.moveTo(u, y); ctx.lineTo(u, y + h); }
    for (let v = y + 34; v < y + h; v += 34) { ctx.moveTo(x, v); ctx.lineTo(x + w, v); }
    ctx.stroke();
  }
  // the streets of the town: wider, with a pavement each side; along the field first, then across (their crossings lie on top)
  const street = (x0, y0, x1, y1, vert) => {
    ctx.fillStyle = '#b4b2a8'; ctx.fillRect(x0 - (vert ? 24 : 0), y0 - (vert ? 0 : 24), x1 - x0 + (vert ? 48 : 0), y1 - y0 + (vert ? 0 : 48));
    ctx.fillStyle = '#4b4e52'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    speck(x0, y0, x1, y1, Math.round(((x1 - x0) * (y1 - y0)) / 2600), 0.2);
    for (let i = 0, n = Math.round((vert ? y1 - y0 : x1 - x0) / 420); i < n; i++) { const x = R(x0 + 20, x1 - 60), y = R(y0 + 20, y1 - 60); ctx.fillStyle = 'rgba(34,36,40,.45)'; ctx.fillRect(x, y, R(26, 60), R(20, 50)); blob(ctx, R(x0 + 24, x1 - 24), R(y0 + 24, y1 - 24), 15, 15, 0, 'rgba(30,30,32,.8)'); } // repairs and manhole covers
    ctx.fillStyle = 'rgba(238,238,230,.85)';
    if (vert) { ctx.fillRect(x0 + 8, y0, 4, y1 - y0); ctx.fillRect(x1 - 12, y0, 4, y1 - y0); for (let y = y0 + 20; y < y1 - 50; y += 110) ctx.fillRect((x0 + x1) / 2 - 3, y, 6, 56); }
    else { ctx.fillRect(x0, y0 + 8, x1 - x0, 4); ctx.fillRect(x0, y1 - 12, x1 - x0, 4); for (let x = x0 + 20; x < x1 - 50; x += 110) ctx.fillRect(x, (y0 + y1) / 2 - 3, 56, 6); }
  };
  for (const a of along) street(a.x - a.hw, a.y - a.hh, a.x + a.hw, a.y + a.hh, false);
  for (const a of across) street(a.x - a.hw, -90, a.x + a.hw, H + 90, true);
  for (const a of across) for (const b of along) { // zebra crossings on the two arms of every junction
    if (Math.abs(a.x - b.x) > a.hw + b.hw) continue;
    ctx.fillStyle = 'rgba(238,238,230,.82)';
    for (const s of [-1, 1]) {
      const y = b.y + s * (b.hh + 46);
      for (let x = a.x - a.hw + 14; x < a.x + a.hw - 20; x += 30) ctx.fillRect(x, y - 28, 16, 56);
      const x = a.x + s * (a.hw + 46);
      for (let v = b.y - b.hh + 14; v < b.y + b.hh - 20; v += 30) ctx.fillRect(x - 28, v, 56, 16);
    }
  }
  for (const c of city) { ctx.fillStyle = 'rgba(24,28,30,.3)'; ctx.fillRect(c.x - c.hw - 11, c.y - c.hh - 11, 2 * c.hw + 22, 2 * c.hh + 22); } // contact shadow at the foot of the walls
  ctx.restore();
}

export function grassTile() { // the meadow of the wide plain, repeated
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d'), rnd = seeded(7), R = (a, b) => a + rnd() * (b - a);
  g.fillStyle = '#5f9a35'; g.fillRect(0, 0, 512, 512);
  const wrap = (fn) => { for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) fn(dx, dy); };
  for (let i = 0; i < 260; i++) { const x = rnd() * 512, y = rnd() * 512, r = R(6, 40), col = rnd() < 0.5 ? 'rgba(152,204,62,.07)' : 'rgba(34,94,28,.07)'; wrap((dx, dy) => blob(g, x + dx, y + dy, r, r, 0, col)); }
  for (let i = 0; i < 3600; i++) { const x = rnd() * 512, y = rnd() * 512; g.fillStyle = rnd() < 0.5 ? 'rgba(186,212,110,.16)' : 'rgba(34,58,22,.16)'; g.fillRect(x, y, 1 + rnd() * 1.4, 1.5 + rnd() * 2.5); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}

/** Where the groups of tall blocks stand. */
const BLOCKS = (HX, HZ, U = 1) => [[HX * 0.55, -HZ - 52 * U], [-HX * 0.62, -HZ - 60 * U], [HX + 58 * U, HZ * 0.2], [-HX - 60 * U, -HZ * 0.3], [HX * 0.3, HZ + 70 * U]];
// ---------- the land round the field, built into strips the camera can skip. Kit units (a soldier is 35 tall).
function landscape(k, py, hill) {
  const S = k.Q * 0.01, U = 1 / S, HX = k.HX * U, HZ = k.HZ * U, group = new THREE.Group(), WM = windMaterial();
  const near = stripKit(S, 30 * U), far = stripKit(S, 40 * U); // near the field things throw shadows, further out they do not
  const out = (x, y) => Math.max(Math.abs(x) - HX, Math.abs(y) - HZ);
  const on = (kk, x, y, w = 0) => { kk.land = (w ? hill.low(x * S, y * S, w * S) : hill(x * S, y * S)) * U - (w ? 0 : 1.5); return kk; }; // what is drawn next stands on the hill at this place; w: half its width (houses)
  const kit = (x, y) => on(out(x, y) < 9 * U ? near : far, x, y), away = (x, y) => on(far, x, y);
  const r = rng(9301), R = (a, b) => a + r() * (b - a), sd = () => rng((r() * 4294967296) >>> 0);
  const ring = (d0, d1) => { for (let i = 0; i < 60; i++) { const x = R(-1, 1) * (HX + d1), y = R(-1, 1) * (HZ + d1), d = out(x, y); if (d >= d0 && d <= d1) return [x, y]; } return [HX + d1, 0]; };
  const road = (x) => Math.abs(x) < 150; // the avenue across the field runs on out into the land: nothing stands on it
  const lowTree = (kk, x, y, s, col) => { mt(M.leaf); kk.blob(x, y, 40 * s, 30 * s, 30 * s, 34 * s, col, sd(), 0.4, true, 0.2); }; // far woods: one lump each

  // the verge all the way round the field: hedges, bushes, flowers, boulders and now and then a tree (the edge stays natural, no fence)
  const P = 4 * (HX + HZ), STEP = 1.7 * U;
  const at = (s, o) => {
    s = ((s % P) + P) % P;
    if (s < 2 * HX) return [-HX + s, HZ + o];
    s -= 2 * HX; if (s < 2 * HZ) return [HX + o, HZ - s];
    s -= 2 * HZ; if (s < 2 * HX) return [HX - s, -HZ - o];
    s -= 2 * HX; return [-HX - o, -HZ + s];
  };
  let tree = 0;
  for (let s = 0; s < P; s += STEP * R(0.7, 1.3)) {
    const q = (a, b) => at(s + R(-0.5, 0.5) * STEP, R(a, b) * U);
    { const [x, y] = q(0.1, 1.4); if (!road(x)) grass(kit(x, y), x, y, sd(), 7, 9); }
    if (r() < 0.5) { const [x, y] = q(0.2, 2.6); if (!road(x)) shrub(kit(x, y), x, y, sd(), R(1.2, 2.2)); }
    if (r() < 0.35) { const [x, y] = q(0.3, 3); if (!road(x)) flowers(kit(x, y), x, y, sd(), R(30, 60), 22); }
    if (r() < 0.14) { const [x, y] = q(0.2, 2); if (!road(x)) boulders(kit(x, y), x, y, sd(), R(8, 20), 3); }
    if (s > tree) { tree = s + R(5, 11) * U; const [x, y] = q(1.2, 4); if (!road(x)) { const n = 1 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const px = x + R(-70, 70) * i, py2 = y + R(-70, 70) * i; if (r() < 0.25) fir(kit(px, py2), px, py2, sd(), R(1.1, 1.6)); else leafTree(kit(px, py2), px, py2, sd(), R(1, 1.5)); } } }
  }
  // farm fields further out: strips of ripe wheat, rape, young crops and ploughed earth
  const CROPS = [['#c9a94a', '#b99a40'], ['#d8c63c', '#c8b634'], ['#7fa446', '#719440'], ['#8a6a46', '#7c5e3e'], ['#97ab55', '#889c4c']];
  const laid = []; // the fields that lie already: none over another
  for (let i = 0; i < 170 && laid.length < 48; i++) {
    const [x, y] = ring(12 * U, 70 * U), w = R(8, 20) * U, d = R(6, 14) * U; if (Math.abs(x) - w / 2 < 2 * U || out(x, y) < Math.max(w, d) / 2 + 6 * U) continue;
    const col = pick(r, CROPS), n = 9; mt(M.straw); if (laid.some(([a, b, c, e]) => Math.abs(x - a) < (w + c) / 2 && Math.abs(y - b) < (d + e) / 2)) continue; { let st = 0; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) st = Math.max(st, hill.slope(x * S + (a * w * S) / 4, y * S + (b * d * S) / 4)); if (st > 0.62) continue; } laid.push([x, y, w, d]); // no field on a steep slope
    far.land = 0; const lie = (px, y0, z) => { const X = px * S, Z = y0 * S, g = Math.max(hill(X, Z), hill(X + 0.9, Z), hill(X - 0.9, Z), hill(X, Z + 0.9), hill(X, Z - 0.9)); return [px, y0, z + (g > 0.02 ? (g + 0.16) * U : 0)]; };
    for (let j = 0; j < n; j++) { const y0 = y - d / 2 + (d * j) / n, y1 = y0 + d / n, z = 1.2 + i * 0.02; for (let e = 0, m = Math.ceil(w / (1.6 * U)); e < m; e++) { const a = x - w / 2 + (w * e) / m, b = x - w / 2 + (w * (e + 1)) / m; far.quad(lie(a, y0, z), lie(b, y0, z), lie(b, y1, z), lie(a, y1, z), col[j % 2], [x, y, -4000]); } } // it follows the ground
  }
  for (let i = 0; i < 420; i++) { const [x, y] = ring(3 * U, (8 + r() * r() * 70) * U); if (road(x)) continue; const t = r(); if (t < 0.45) grass(kit(x, y), x, y, sd(), 8, 10); else if (t < 0.65) shrub(away(x, y), x, y, sd(), R(1, 2)); else if (t < 0.9) lowTree(away(x, y), x, y, R(0.8, 1.4), vary('#4a7233', r, 0.3)); else flowers(away(x, y), x, y, sd(), 60, 16); }
  for (let i = 0; i < 46; i++) { // woods: clumps of many trees
    const [x, y] = ring(9 * U, 95 * U), n = 12 + Math.floor(r() * 26), col = pick(r, ['#3f6a30', '#4c7a36', '#35592c', '#587f34']); if (road(x) || Math.abs(x) < 500) continue;
    for (let j = 0; j < n; j++) { const a = r() * 6.283, dd = Math.sqrt(r()) * 4.5 * U, px = x + Math.cos(a) * dd, py2 = y + Math.sin(a) * dd; if (out(px, py2) < 5 * U) continue; lowTree(away(px, py2), px, py2, R(0.9, 1.8), vary(col, r, 0.25)); }
  }
  // farmhouses and a skyline of tall flats in the haze
  const house = (kk, x, y, w, d, h, wall, roof) => { mt(M.concrete); kk.box(x, y, w, d, 0, h, wall); mt(M.rooftile); const e = 6, z = h; for (const s of [-1, 1]) kk.quad([x - w / 2 - e, y + s * (d / 2 + e), z], [x + w / 2 + e, y + s * (d / 2 + e), z], [x + w / 2 + e, y, z + d * 0.42], [x - w / 2 - e, y, z + d * 0.42], roof, [x, y, z - 50]); for (const s of [-1, 1]) kk.tri([x + s * w / 2, y - d / 2, z], [x + s * w / 2, y + d / 2, z], [x + s * w / 2, y, z + d * 0.42], wall, [x, y, z]); };
  for (let i = 0; i < 24; i++) { const [x, y] = ring(8 * U, 45 * U); if (road(x)) continue; house(on(far, x, y, 90), x, y, R(110, 190), R(80, 120), R(70, 100), pick(r, ['#ece6d6', '#d9c9a8', '#c9b8a0']), pick(r, ['#a4523a', '#8a4232', '#55585c'])); if (r() < 0.6) { const bx = x + R(120, 220), by = y + R(-90, 90); house(on(far, bx, by, 50), bx, by, 90, 70, 60, '#b89a76', '#6a4a3a'); } }
  far.land = 0; near.land = 0;
  for (const [cx, cy] of BLOCKS(HX, HZ, U)) // three groups of tall blocks far off
    for (let i = 0; i < 9; i++) {
      const x = cx + R(-9, 9) * U, y = cy + R(-4, 4) * U, w = R(1.6, 2.6) * U, d = R(1.4, 2.2) * U, h = R(3, 8) * U, col = pick(r, ['#d8dad6', '#b9c2c8', '#c8b29a', '#a9604c']);
      mt(M.concrete); far.box(x, y, w, d, 0, h, col); mt(M.concreteFloor); far.box(x, y, w + 8, d + 8, h, 10, '#8a8e90');
      mt(M.glass); for (let z = 60; z < h - 40; z += 62) { far.box(x, y, w + 2, d + 2, z, 24, '#44596a'); }
    }
  // the avenue out into the land, both ways, and the poles of the power line beside it
  for (const s of [-1, 1]) {
    mt(M.paving);
    for (let j = 0; j < 30; j++) { const y0 = s * (HZ + j * 3 * U), y1 = s * (HZ + (j + 1) * 3 * U); far.quad([-112, y0, 2.6], [112, y0, 2.6], [112, y1, 2.6], [-112, y1, 2.6], '#55585b', [0, y0, -40]); far.quad([-5, y0 + s * 20, 3.2], [5, y0 + s * 20, 3.2], [5, y0 + s * 90, 3.2], [-5, y0 + s * 90, 3.2], '#e4e4da', [0, y0, -40]); }
    for (let j = 0; j < 12; j++) { const y = s * (HZ + 2 * U + j * 7 * U); mt(M.woodOld); far.cyl(-240, y, 7, 0, 210, '#5a4632', 5); far.box(-240, y, 70, 7, 196, 7, '#5a4632'); if (j) for (const u of [-266, -214]) { mt(M.none); far.box(u, y - s * 3.5 * U, 1.6, 7 * U, 188, 1.6, '#2b2e30'); } }
  }
  for (const [px, pz, rad, , , , big] of hill.peaks) for (let i = 0; i < (big ? 46 : 16); i++) { // firs climb the slopes, boulders lie where it gets steep
    const a = r() * 6.283, q = Math.sqrt(r()) * rad, x = (px + Math.cos(a) * q) * U, y = (pz + Math.sin(a) * q) * U, st = hill.slope(x * S, y * S), s = sd(), z = R(1, 1.7); if (road(x) || out(x, y) < 8 * U || hill(x * S, y * S) < 0.5) continue;
    if (st > 0.75) boulders(away(x, y), x, y, s, R(20, 60), 3); else if (st > 0.2) fir(away(x, y), x, y, s, z);
  }
  for (const [kk, cast] of [[near, true], [far, false]]) for (const geo of kk.done()) { const m = new THREE.Mesh(geo, WM); m.castShadow = cast; m.receiveShadow = true; m.position.y = py; group.add(m); }
  return { group, WM };
}

// ---------- wind turbines: the towers are one instanced mesh, the rotors another; only the rotors turn
function turbines(HX, HZ, py, hill) {
  const group = new THREE.Group(), r = rng(555), R = (a, b) => a + r() * (b - a);
  const white = new THREE.MeshLambertMaterial({ color: 0xf1f3f2 }); white.userData.simKeep = true; // never cut away for the view (sim-edge.js)
  const spots = [];
  for (let i = 0; i < 9; i++) spots.push([-HX * 0.95 + i * HX * 0.24 + R(-2, 2), -HZ - R(9, 17) - (i % 2) * 7, R(0.9, 1.15)]); // a row behind the far long side
  for (let i = 0; i < 4; i++) spots.push([HX + R(9, 30), -HZ + i * HZ * 0.66, R(0.85, 1.1)], [-HX - R(9, 30), -HZ * 0.8 + i * HZ * 0.6, R(0.85, 1.1)]); // beyond both ends
  for (let i = 0; i < 6; i++) spots.push([-HX * 0.8 + i * HX * 0.32 + R(-3, 3), HZ + R(16, 34), R(0.8, 1)]); // and a few on the near side
  for (let i = 0; i < 16; i++) { const a = R(0, 6.283); spots.push([Math.cos(a) * (HX + R(45, 90)), Math.sin(a) * (HZ + R(45, 90)), R(0.8, 1.2)]); }
  const H = 9;
  const tower = new THREE.CylinderGeometry(0.1, 0.26, H, 8); tower.translate(0, H / 2, 0);
  const nacelle = new THREE.BoxGeometry(0.42, 0.4, 1.05); nacelle.translate(0, H + 0.12, 0.05);
  const nose = new THREE.ConeGeometry(0.17, 0.36, 8); nose.rotateX(Math.PI / 2); nose.translate(0, H + 0.12, 0.75);
  const cat = (list) => { const g = new THREE.BufferGeometry(), pos = [], nor = []; for (const s of list) { const t = s.index ? s.toNonIndexed() : s; pos.push(...t.attributes.position.array); nor.push(...t.attributes.normal.array); } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g; };
  const blade = []; // three tapered blades in the plane of the rotor (x-y), with a little thickness
  for (let i = 0; i < 3; i++) {
    const b = new THREE.BoxGeometry(0.26, 3.9, 0.05); const p = b.attributes.position;
    for (let j = 0; j < p.count; j++) { const t = p.getY(j) / 3.9 + 0.5; p.setX(j, p.getX(j) * (1 - t * 0.8) + (1 - t) * 0.04); }
    b.translate(0, 2.05, 0); b.rotateZ((i / 3) * Math.PI * 2); b.computeVertexNormals(); blade.push(b);
  }
  blade.push(new THREE.SphereGeometry(0.17, 8, 6));
  const towers = new THREE.InstancedMesh(cat([tower, nacelle, nose]), white, spots.length), rotors = new THREE.InstancedMesh(cat(blade), white, spots.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
  const YAW = 0.35; // all face the same wind
  const hubs = spots.map(([x, z, sc], i) => {
    q.setFromEuler(e.set(0, YAW, 0)); const g = py + Math.max(0, hill.low(x, z, 0.3) - 0.05); m.compose(v.set(x, g, z), q, s.setScalar(sc)); towers.setMatrixAt(i, m);
    return { x: x + Math.sin(YAW) * 0.62 * sc, y: g + (H + 0.12) * sc, z: z + Math.cos(YAW) * 0.62 * sc, sc, ph: R(0, 6.28), v: R(0.8, 1.15) };
  });
  const turn = (t) => { hubs.forEach((h, i) => { q.setFromEuler(e.set(0, YAW, h.ph - t * h.v, 'YXZ')); m.compose(v.set(h.x, h.y, h.z), q, s.setScalar(h.sc)); rotors.setMatrixAt(i, m); }); rotors.instanceMatrix.needsUpdate = true; };
  turn(0);
  towers.frustumCulled = rotors.frustumCulled = false;
  group.add(towers, rotors);
  return { group, turn };
}

/** Everything around the field. field: a low verge and the gear of the base yards; env: the meadow with woods, fields, hills and turbines. */
export function buildTerra(k) {
  const { outline, loft, HX, HZ } = k;
  const field = new THREE.Group(), env = new THREE.Group(), deko = new THREE.Group(), rnd = seeded(777), PY = -0.14;
  const tile = grassTile(); tile.repeat.set(70, 70);
  const plain = new THREE.Mesh(plainGeometry(THREE, outline(0.992)), detailize(new THREE.MeshLambertMaterial({ map: tile }), 0.12, 0.45, 90, 22, 0.35));
  plain.rotation.x = -Math.PI / 2; plain.position.y = PY; plain.receiveShadow = true; env.add(plain);
  let plainFlat = false;
  env.add(buildSky({ haze: HAZE, hazeRgb: '196,213,207', sky: ['#3a6fb8', '#4f89cc', '#76a8dc', '#a2c6e4', '#c0d8e4', '#c6d8d6'], ridges: [[3.4, 0.5, 'rgba(132,158,176,.6)', 11], [2.5, 0.25, 'rgba(104,138,128,.75)', 23], [1.5, 0.05, 'rgba(92,124,82,.88)', 37]] }));
  const hill = landHeight(HX, HZ, 11, BLOCKS(HX, HZ).map(([x, z]) => [x, z, 12])); // the hills (land-relief.js); the blocks of flats stand on level ground
  const land = landscape(k, PY, hill); deko.add(land.group);
  const wind = turbines(HX, HZ, PY, hill); deko.add(wind.group);
  const life = buildLife(HX, HZ, PY, { dry: false, bird: 0x2f363a }); deko.add(life.group);
  const gear = buildYardDeco(k); field.add(gear);
  const verge = new THREE.Mesh(loft(outline(1, 14), [{ y: PY, s: 1.02 }, { y: 0.02, s: 1.006 }, { y: 0.05, s: 1.0 }], 0.008, 11), detailize(new THREE.MeshLambertMaterial({ color: 0x4c8a2c }), 0.5, 2.2, 60, 16, 0.5));
  verge.castShadow = verge.receiveShadow = true; field.add(verge);
  // gentle wooded hills all round, far off
  const hillMat = new THREE.MeshLambertMaterial({ color: 0xffffff }), hillGeo = new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), hills = new THREE.InstancedMesh(hillGeo, hillMat, 26);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * 6.283 + rnd() * 0.2, r = 260 + rnd() * 260;
    q.setFromEuler(new THREE.Euler(0, rnd() * 3, 0)); m4.compose(v.set(Math.cos(a) * r * 1.4, PY - 0.3, Math.sin(a) * r), q, sc.set(30 + rnd() * 60, 5 + rnd() * 13, 22 + rnd() * 40));
    hills.setMatrixAt(i, m4); hills.setColorAt(i, col.setHSL(0.26 + rnd() * 0.05, 0.46, 0.23 + rnd() * 0.1));
  }
  deko.add(hills);
  const plainMap = tile, flat = new THREE.Color();
  { const g = tile.image.getContext('2d'), d = g.getImageData(0, 0, 512, 512).data; let r = 0, gg = 0, b = 0; const n = d.length / 4; for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; } flat.setRGB(r / n / 255, gg / n / 255, b / n / 255, THREE.SRGBColorSpace); }
  const update = (t) => {
    deko.visible = !PERF.on;
    if (plainFlat !== PERF.on) { plainFlat = PERF.on; plain.material.map = plainFlat ? null : plainMap; plain.material.color.set(plainFlat ? flat : 0xffffff); plain.material.needsUpdate = true; }
    gear.visible = !PERF.on;
    if (PERF.on) return;
    life.update(t);
    wind.turn(t);
  };
  mergeStill(env); deko.add(reliefMesh(hill, HX, HZ, PY, detailize(new THREE.MeshLambertMaterial({ map: tile }), 0.12, 0.45, 90, 22, 0.35), { a: 0xb9b6a9, b: 0x74756c, dry: 0x8f9f5a })); env.add(deko);
  field.visible = env.visible = false;
  return { field, env, update };
}

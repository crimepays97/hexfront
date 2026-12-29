// world-desert.js - the wider desert round the field, for desert3d.js: the sky dome, the land outside the fence and the fine marks on the sand.
//   groundDetail(c, k)   fine, quiet marks in the sand texture of the field: wind ripples, dry pans with cracks, stone fields, worn trails
//   buildSky()           a dome with a blue-to-haze gradient, the sun where the light comes from, thin clouds and far ridges in the haze
//   buildOutskirts(k)    { group, update(t) }: crescent dunes, stone fields, dry plants and palms outside the fence, cloud shadows, birds
// Everything is placed by fixed seeds (never Math.random), so both players see the same world. Nothing here is known to the simulation.
import * as THREE from 'three';
import { litSky } from './day-cycle.js';
import { stripKit, makeWorldKit, rng, mixc, shade, pick, mt } from './world-kit.js';
import { M } from './world-mats.js';
import * as PL from './world-plants.js';
import * as PR from './world-props.js';

/** Switch for the marks painted on the sand of the field (ripples, dry pans, stone fields, trails, stalks). false, or ?marks=0 in the address: the calm sand as before. */
export const GROUND_MARKS = !(typeof location !== 'undefined' && /[?&]marks=0/.test(location.search));
const HAZE = '#e2d2b2'; // DESERT.fog: where the plain ends

/** Fine marks in the sand of the field. c: 2d context scaled to field units over the whole ground (k.GW x k.GH). Kept faint on purpose:
 *  units and tracers must stay the loudest thing on the field. */
export function groundDetail(c, k) {
  if (!GROUND_MARKS) return;
  const r = rng(7741), R = (a, b) => a + r() * (b - a), GW = k.GW, GH = k.GH;
  c.save(); c.lineCap = 'round';
  for (let i = 0; i < 170; i++) { // wind ripples: groups of short wavy lines, all lying across the wind
    const x = r() * GW, y = r() * GH, n = 5 + Math.floor(r() * 9), len = R(120, 380), gap = R(11, 17), a = 1.15 + R(-0.25, 0.25), ca = Math.cos(a), sa = Math.sin(a), wv = R(5, 12);
    for (let j = 0; j < n; j++) {
      const ox = x - sa * j * gap + R(-12, 12), oy = y + ca * j * gap, l = len * (0.5 + 0.5 * Math.sin(((j + 0.5) / n) * Math.PI)) * R(0.8, 1.1);
      for (const [dx, col, lw] of [[0, 'rgba(96,74,46,.12)', 3.6], [3, 'rgba(250,238,208,.14)', 3]]) {
        c.strokeStyle = col; c.lineWidth = lw; c.beginPath();
        for (let s = 0; s <= 8; s++) { const t = s / 8 - 0.5, px = ox + ca * t * l - sa * Math.sin(t * 7 + j) * wv + dx, py = oy + sa * t * l + ca * Math.sin(t * 7 + j) * wv + dx; s ? c.lineTo(px, py) : c.moveTo(px, py); }
        c.stroke();
      }
    }
  }
  for (let i = 0; i < 30; i++) { // dry pans: a pale crust with a net of fine cracks
    const x = r() * GW, y = r() * GH, rad = R(90, 240), pts = [], n = 11;
    for (let j = 0; j < n; j++) { const a = (j / n) * 6.283, d = rad * R(0.6, 1.1); pts.push([x + Math.cos(a) * d * 1.3, y + Math.sin(a) * d * 0.8]); }
    c.fillStyle = 'rgba(240,230,206,.13)'; c.beginPath(); pts.forEach((p, j) => (j ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fill();
    c.save(); c.clip(); c.strokeStyle = 'rgba(84,64,40,.13)'; c.lineWidth = 2.4;
    const cell = R(26, 40), nodes = new Map(), node = (gx, gy) => { const key = gx + ',' + gy; let v = nodes.get(key); if (!v) { const h = rng((gx * 7919 + gy * 104729 + i * 31) >>> 0); v = [x + (gx + (h() - 0.5) * 0.8) * cell, y + (gy + (h() - 0.5) * 0.8) * cell]; nodes.set(key, v); } return v; };
    const m = Math.ceil((rad * 1.4) / cell);
    c.beginPath();
    for (let gx = -m; gx < m; gx++) for (let gy = -m; gy < m; gy++) { const a = node(gx, gy), b = node(gx + 1, gy), d = node(gx, gy + 1); if (r() < 0.8) { c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); } if (r() < 0.8) { c.moveTo(a[0], a[1]); c.lineTo(d[0], d[1]); } }
    c.stroke(); c.restore();
  }
  for (let i = 0; i < 90; i++) { // stone fields: a scatter of small stones with their shadows
    const x = r() * GW, y = r() * GH, rad = R(60, 190), n = 8 + Math.floor(r() * 26);
    for (let j = 0; j < n; j++) {
      const a = r() * 6.283, d = Math.sqrt(r()) * rad, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.7, s = R(3, 9);
      c.fillStyle = 'rgba(64,48,30,.3)'; c.beginPath(); c.ellipse(px + s * 0.5, py + s * 0.5, s, s * 0.7, 0, 0, 7); c.fill();
      c.fillStyle = r() < 0.5 ? 'rgba(146,128,100,.8)' : 'rgba(182,164,132,.8)'; c.beginPath(); c.ellipse(px, py, s, s * 0.72, r() * 3, 0, 7); c.fill();
      c.fillStyle = 'rgba(236,222,192,.35)'; c.beginPath(); c.ellipse(px - s * 0.25, py - s * 0.25, s * 0.45, s * 0.3, 0, 0, 7); c.fill();
    }
  }
  for (let i = 0; i < 7; i++) { // worn trails along the field: a lighter, trodden band that wanders
    let y = R(0.12, 0.88) * GH; const pts = [];
    for (let x = -100; x <= GW + 100; x += 260) { y += R(-110, 110); y = Math.max(GH * 0.06, Math.min(GH * 0.94, y)); pts.push([x, y]); }
    for (const [lw, col] of [[46, 'rgba(232,214,176,.055)'], [20, 'rgba(120,96,62,.05)']]) {
      c.strokeStyle = col; c.lineWidth = lw; c.lineJoin = 'round'; c.beginPath();
      pts.forEach((p, j) => { if (!j) c.moveTo(p[0], p[1]); else { const q = pts[j - 1]; c.quadraticCurveTo(q[0], q[1], (q[0] + p[0]) / 2, (q[1] + p[1]) / 2); } });
      c.stroke();
    }
  }
  for (let i = 0; i < 260; i++) { // dry stalks: tiny strokes in small groups
    const x = r() * GW, y = r() * GH, n = 3 + Math.floor(r() * 7);
    for (let j = 0; j < n; j++) { const px = x + R(-26, 26), py = y + R(-20, 20), l = R(5, 11); c.strokeStyle = r() < 0.5 ? 'rgba(112,104,58,.4)' : 'rgba(150,128,74,.4)'; c.lineWidth = 2; c.beginPath(); c.moveTo(px, py); c.lineTo(px + R(-3, 3), py - l); c.stroke(); }
  }
  c.restore();
}

/** The sky: a dome that covers the screen-fixed gradient. u runs round the horizon, v from below the horizon (0) to the zenith (1). */
export function buildSky(o = {}) { // o: the colours of another theme (world-terra.js); without it the desert sky
  const haze = o.haze || HAZE, hzc = o.hazeRgb || '226,210,178', c = o.sky || ['#4a7fbd', '#5f93c9', '#7fadd6', '#a6c8de', '#cfdcd6', '#e6dcc2'];
  const TW = 4096, TH = 1024, SPAN = 0.62, HOR = 0.5 / SPAN; // SPAN: share of the half turn the dome covers; HOR: where the horizon lies in the picture (from the top)
  const cv = document.createElement('canvas'); cv.width = TW; cv.height = TH;
  const g = cv.getContext('2d'), r = rng(2203), R = (a, b) => a + r() * (b - a), hy = TH * HOR, deg = TH / (180 * SPAN);
  const gr = g.createLinearGradient(0, 0, 0, TH);
  const at = (el) => (hy - el * deg) / TH; // the camera never looks far up, so the blue has to begin low over the horizon
  gr.addColorStop(0, c[0]); gr.addColorStop(at(40), c[1]); gr.addColorStop(at(12), c[2]); gr.addColorStop(at(5), c[3]); gr.addColorStop(at(2.2), c[4]); gr.addColorStop(at(0.6), c[5]); gr.addColorStop(HOR, haze); gr.addColorStop(1, haze);
  g.fillStyle = gr; g.fillRect(0, 0, TW, TH);
  const wrap = (fn) => { for (const dx of [-TW, 0, TW]) fn(dx); };
  // the sun itself is drawn by the material (day-cycle.js litSky): it moves with the hour of the day
  // thin high clouds: long streaks made of many faint strokes, and a few small puffs lower down
  for (let i = 0; i < 46; i++) {
    const x = r() * TW, el = R(7, 55), y = hy - el * deg, len = R(160, 620) * (1 + el / 60), th = R(5, 16), tilt = R(-0.06, 0.06), n = 26;
    wrap((dx) => { const h = rng(i * 131 + 7); for (let j = 0; j < n; j++) { const t = h(), px = x + dx + (t - 0.5) * len, py = y + (t - 0.5) * len * tilt + (h() - 0.5) * th * 2.2, w = len * (0.12 + h() * 0.2) * (1 - Math.abs(t - 0.5)); g.fillStyle = `rgba(255,252,244,${0.035 + h() * 0.04})`; g.beginPath(); g.ellipse(px, py, w, th * (0.35 + h() * 0.5), tilt, 0, 7); g.fill(); } });
  }
  for (let i = 0; i < 22; i++) {
    const x = r() * TW, el = R(3.5, 14), y = hy - el * deg, w = R(40, 120), n = 9;
    wrap((dx) => { const h = rng(i * 977 + 3); for (let j = 0; j < n; j++) { const px = x + dx + (h() - 0.5) * w * 1.6, py = y - h() * w * 0.16, rr = w * (0.2 + h() * 0.25); g.fillStyle = 'rgba(255,250,238,.11)'; g.beginPath(); g.ellipse(px, py, rr, rr * 0.42, 0, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(170,160,150,.07)'; g.beginPath(); g.ellipse(x + dx, y + w * 0.05, w * 0.8, w * 0.07, 0, 0, 7); g.fill(); }); // a flat grey base
  }
  // far ridges: three rows, each nearer one a little darker and warmer; the haze swallows their feet
  for (const [amp, base, col, seed] of o.ridges || [[3.4, 0.5, 'rgba(176,170,172,.55)', 11], [2.5, 0.25, 'rgba(178,160,140,.7)', 23], [1.5, 0.05, 'rgba(184,158,124,.8)', 37]]) {
    const h = rng(seed), ph = [h() * 6, h() * 6, h() * 6, h() * 6], f = [3, 7, 17, 41];
    g.fillStyle = col; g.beginPath(); g.moveTo(0, hy + 2);
    for (let x = 0; x <= TW; x += 4) { const a = (x / TW) * 6.2832; let v = 0; f.forEach((q, j) => { v += Math.abs(Math.sin(a * q + ph[j])) / (j + 1.2); }); v = Math.max(0, v - 0.75) * (0.55 + 0.45 * Math.sin(a * 2 + ph[0])); g.lineTo(x, hy - (base + v * amp) * deg); }
    g.lineTo(TW, hy + 2); g.closePath(); g.fill();
  }
  const hz = g.createLinearGradient(0, hy - 2.4 * deg, 0, hy + 1); hz.addColorStop(0.3, `rgba(${hzc},0)`); hz.addColorStop(1, `rgba(${hzc},1)`); // the haze over the feet of the ridges
  g.fillStyle = hz; g.fillRect(0, hy - 2.4 * deg, TW, 2.4 * deg + 1); g.fillStyle = haze; g.fillRect(0, hy, TW, TH - hy);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.anisotropy = 4;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1300, 48, 20, 0, Math.PI * 2, 0, Math.PI * SPAN), litSky(new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false })));
  dome.renderOrder = -10; dome.frustumCulled = false;
  return dome;
}

// one dune: a long low back whose top is pushed downwind (+x of the dune), so the wind side climbs gently and the lee side drops steeply.
// Built as rings round the middle, so the foot is one clean line on the plain.
function dune(k, x, y, z, L, Wd, H, ang, r) { // a crescent dune (barchan): a long gentle back up the wind, a sharp crest, a short steep slip face in its lee, two horns pointing down the wind
  mt(M.sand);
  const NU = 16, NV = 12, ca = Math.cos(ang), sa = Math.sin(ang), G = [];
  const LIGHT = '#d9c090', DARK = '#b3966a', FOOT = '#cbb085', bow = 0.42 + r() * 0.2, skew = (r() - 0.5) * 0.3, wv = r() * 6.28;
  const sm = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  for (let i = 0; i <= NU; i++) { const row = []; for (let j = 0; j <= NV; j++) {
    const v = (j / NV) * 2 - 1, env = Math.pow(Math.max(0, 1 - v * v), 0.9), crest = 0.12 + bow * v * v + skew * v, len = 0.3 + 0.7 * env, t = i / NU, u = crest + len * (t < 0.75 ? -1.05 * (1 - t / 0.75) : 0.2 * (t - 0.75) / 0.25); // the rows follow the outline: three quarters up the back, one quarter down the slip face; // the crest bends down the wind towards the horns
    const q = (u - crest) / len, back = sm((q + 1.05) / 1.05), lee = 1 - sm(q / 0.2), h = (i === 0 || i === NU ? 0 : 1) * env * (q < 0 ? back * back : lee) * (0.92 + 0.08 * Math.sin(wv + v * 5 + u * 3));
    const lu = u * L / 2, lv = v * Wd / 2; row.push([x + lu * ca - lv * sa, y + lu * sa + lv * ca, z + h * H, t >= 0.75 ? 1 : 0, h]);
  } G.push(row); }
  const ref = [x, y, z - H * 4], col = (p, lee, n) => mixc(FOOT, lee ? DARK : shade(LIGHT, n % 2 ? 1 : 0.97), Math.min(1, p[4] * 3.2));
  const face = (p0, p1, p2, n, lee) => { if (p0[4] + p1[4] + p2[4] <= 0) return; k.tri(p0, p1, p2, col(p0, lee, n), ref, [col(p0, lee, n), col(p1, lee, n), col(p2, lee, n)]); };
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const lee = i >= NU * 0.75; face(G[i][j], G[i + 1][j], G[i + 1][j + 1], lee ? 0 : i + j, lee); face(G[i][j], G[i + 1][j + 1], G[i][j + 1], lee ? 0 : i + j + 1, lee); }
}


/** The land outside the fence. k: the numbers of render3d.js (HX, HZ half sizes of the island in world units, Q). py: height of the plain. */
const TRANSITION = !(typeof location !== 'undefined' && /[?&]edge=0/.test(location.search)); // sand drifts and rubble along the fence; ?edge=0 switches them off
const DUNES = false; // true = the crescent dunes outside the fence
const DRIFTS = false; // true = the sand drifts (dune waves) all round the field
export function buildOutskirts(k, py, hill) {
  const S = k.Q * 0.01, U = 1 / S, HX = k.HX * U, HZ = k.HZ * U, group = new THREE.Group(), r = rng(9001), R = (a, b) => a + r() * (b - a);
  const kitN = stripKit(S, 30 * U), kitF = stripKit(S, 30 * U), WM = PL.windMaterial(); // near the fence things throw shadows; further out they do not (the shadow map ends there, and it saves a third of its triangles)
  const K2 = (x, y) => { const kk = out(x, y) < 9 * U ? kitN : kitF; kk.land = hill(x * S, y * S) * U - 1.5; return kk; }; // what is drawn next stands on the hill at this place (land-relief.js)
  const out = (x, y) => Math.max(Math.abs(x) - HX, Math.abs(y) - HZ); // distance to the island (kit units); > 0 is outside
  const ring = (d0, d1) => { for (let i = 0; i < 60; i++) { const x = R(-1, 1) * (HX + d1), y = R(-1, 1) * (HZ + d1), d = out(x, y); if (d >= d0 && d <= d1) return [x, y]; } return [HX + d1, 0]; };
  for (let i = 0; i < 34; i++) { // dunes: small ones near the fence, big ones further out (off since 16.12.: Ben found them ugly; the random stream below stays the same)
    const far = i > 13, [x, y] = ring(far ? 26 * U : 9 * U, far ? 120 * U : 30 * U), L = far ? R(1400, 3400) : R(600, 1300), a = L * R(1.3, 1.9), h = L * R(0.075, 0.11), ang = 0.35 + R(-0.2, 0.2);
    if (DUNES) dune(kitF, x, y, 0.4, L * 1.25, a, h, ang, r);
  }
  // the edge of the field is natural (Bene 23.12.2026, instead of the barbed-wire fence): all the way round a continuous band of sand drifts, boulders and rubble, dry shrubs, agaves,
  // bushes and now and then a group of palms, thinning out into the land. TRANSITION = false (?edge=0): none of it. The fence itself only shows with ?fence=1 (desert3d.js).
  if (TRANSITION) {
    const tr = rng(7117), T = (lo, hi) => lo + tr() * (hi - lo), sd = () => rng((tr() * 4294967296) >>> 0);
    const P = 4 * (HX + HZ), STEP = 1.7 * U;
    const at = (s, o) => { // s: way round the field (0..P), o: distance outwards (kit units); returns the point and the angle that turns a drift's back to the outside
      s = ((s % P) + P) % P;
      if (s < 2 * HX) return { x: -HX + s, y: HZ + o, ang: -Math.PI / 2 };
      s -= 2 * HX; if (s < 2 * HZ) return { x: HX + o, y: HZ - s, ang: Math.PI };
      s -= 2 * HZ; if (s < 2 * HX) return { x: HX - s, y: -HZ - o, ang: Math.PI / 2 };
      s -= 2 * HX; return { x: -HX - o, y: -HZ + s, ang: 0 };
    };
    let palm = 0;
    for (let s = 0; s < P; s += STEP * T(0.7, 1.3)) {
      const q = (o) => at(s + T(-0.5, 0.5) * STEP, o * U);
      if (tr() < 0.6) { const e = q(T(-0.1, 1.4)), L = T(1.6, 3.2) * U, W = T(3, 7) * U, H = T(0.2, 0.5) * U, an = e.ang + T(-0.25, 0.25); if (DRIFTS) dune(K2(e.x, e.y), e.x, e.y, 0.3, L, W, H, an, tr); } // sand drift (off since 21.12.: Ben, the dune waves round the map; the random stream stays the same)
      { const e = q(T(-0.3, 1.8)); PL.rocks(K2(e.x, e.y), e.x, e.y, 5 + Math.floor(tr() * 9), T(4, 11), sd()); } // rubble and stones
      if (tr() < 0.35) { const e = q(T(0.2, 2.4)); PL.rocks(K2(e.x, e.y), e.x, e.y, 6 + Math.floor(tr() * 6), T(14, 30), sd()); } // a heap of boulders
      const u = tr(), e = q(T(0.1, 3.2));
      if (u < 0.34) PL.dryShrub(K2(e.x, e.y), e.x, e.y, sd(), 1 + tr() * 0.9); else if (u < 0.5) PL.agave(K2(e.x, e.y), e.x, e.y, sd(), 1 + tr() * 0.6); else if (u < 0.6) PL.opuntia(K2(e.x, e.y), e.x, e.y, sd(), 1 + tr() * 0.5); else if (u < 0.72) PL.bush(K2(e.x, e.y), e.x, e.y, sd(), 1.2 + tr() * 0.8); else if (u < 0.92) PL.grassPatch(K2(e.x, e.y), e.x, e.y, 40 + tr() * 60, 3 + Math.floor(tr() * 5), sd());
      if (s > palm) { palm = s + T(22, 44) * U; const e2 = q(T(1, 3.5)); PL.grove(K2(e2.x, e2.y), e2.x, e2.y, sd(), 1.2); PL.grassPatch(K2(e2.x, e2.y), e2.x, e2.y, 120, 10, sd()); } // a group of palms every 20 to 40 units
    }
  }
  for (let i = 0; i < 70; i++) { const [x, y] = ring(2.5 * U, 60 * U); PL.rocks(K2(x, y), x, y, 4 + Math.floor(r() * 9), r() < 0.3, rng((r() * 4294967296) >>> 0)); } // stone fields
  for (let i = 0; i < 640; i++) { // dry plants, thinning out with the distance
    const [x, y] = ring(2.2 * U, (6 + r() * r() * r() * 80) * U), s = rng((r() * 4294967296) >>> 0), t = r();
    if (t < 0.45) PL.grassPatch(K2(x, y), x, y, 40 + r() * 60, 3 + Math.floor(r() * 6), s); else if (t < 0.75) PL.dryShrub(K2(x, y), x, y, s, 1 + r() * 0.8); else if (t < 0.86) PL.agave(K2(x, y), x, y, s, 1 + r() * 0.6); else if (t < 0.93) PL.opuntia(K2(x, y), x, y, s, 1 + r() * 0.5); else PL.bush(K2(x, y), x, y, s, 1.2 + r() * 0.8);
  }
  for (let i = 0; i < 9; i++) { const [x, y] = ring(7 * U, 55 * U), s = rng((r() * 4294967296) >>> 0); PL.grove(K2(x, y), x, y, s, 1.25); PL.grassPatch(K2(x, y), x, y, 150, 14, s); PL.rocks(K2(x, y), x + 90, y + 40, 5, false, s); } // palm groups at damp spots
  for (let i = 0; i < 14; i++) { const [x, y] = ring(4 * U, 50 * U), s = rng((r() * 4294967296) >>> 0); r() < 0.6 ? PL.tree(K2(x, y), x, y, s, 1.2 + r() * 0.6) : PL.palmTree(K2(x, y), x, y, s, { kind: r() < 0.5 ? 'dead' : 'old' }); }
  for (const [px, pz, rad, , , , big] of hill.peaks) for (let i = 0; i < (big ? 40 : 14); i++) { // boulders and dry shrubs on the slopes
    const a = r() * 6.283, q = Math.sqrt(r()) * rad, x = (px + Math.cos(a) * q) * U, y = (pz + Math.sin(a) * q) * U, s = rng((r() * 4294967296) >>> 0), st = hill.slope(x * S, y * S); if (out(x, y) < 8 * U || hill(x * S, y * S) < 0.5) continue;
    if (st > 0.6 || i % 4 === 0) PL.rocks(K2(x, y), x, y, 4 + Math.floor(r() * 5), R(20, 55), s); else PL.dryShrub(K2(x, y), x, y, s, 1.2 + r());
  }
  for (const [kk, cast] of [[kitN, true], [kitF, false]]) for (const geo of kk.done()) { const m = new THREE.Mesh(geo, WM); m.castShadow = cast; m.receiveShadow = true; m.position.y = py; group.add(m); }
  return { group, U, HX, HZ, WM, dispose() { WM.dispose(); } };
}

/** The worn ground of a base yard, painted over the packed earth. w(lx, ly): kit units of the base (lx < 0 lies behind the base line) to field units;
 *  o: { HL half length of the base, BACK its depth, tm team }. Service tracks, turning marks at the building sites, oil stains, gravel, trodden paths. */
export function yardGround(c, w, o) {
  if (!GROUND_MARKS) return;
  const r = rng(4409 + o.tm * 17), R = (a, b) => a + r() * (b - a), HL = o.HL, BACK = o.BACK;
  const line = (pts, lw, col) => { c.strokeStyle = col; c.lineWidth = lw; c.lineJoin = c.lineCap = 'round'; c.beginPath(); pts.forEach((p, i) => { const q = w(p[0], p[1]); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); c.stroke(); };
  const spot = (lx, ly, rx, ry, col) => { const q = w(lx, ly); c.fillStyle = col; c.beginPath(); c.ellipse(q[0], q[1], rx, ry, 0, 0, 7); c.fill(); };
  c.save();
  for (let i = 0; i < 60; i++) spot(-BACK + R(-20, 30), R(-HL, HL), R(30, 80), R(40, 120), 'rgba(201,176,135,.4)'); // sand blown over the back edge: no ruler-straight border
  for (const [lx, a, wd] of [[-300, 0.13, 50], [-690, 0.09, 44]]) { // two service tracks along the yard, each a worn band with a pair of ruts
    const pts = []; for (let y = -HL * 0.97; y <= HL * 0.97; y += 60) pts.push([lx + Math.sin(y * 0.011 + lx) * 9 + R(-2, 2), y]);
    line(pts, wd, `rgba(84,60,34,${a})`); line(pts, wd * 0.5, 'rgba(226,204,160,.07)');
    for (const d of [-13, 13]) line(pts.map((p) => [p[0] + d, p[1]]), 6, `rgba(52,38,22,${a + 0.07})`);
  }
  for (const side of [-548, -261, 261, 548]) { // at each building site: ruts swinging from the track onto the apron, stains where engines stood
    for (const s of [-1, 1]) { const pts = []; for (let t = 0; t <= 1.001; t += 0.1) { const a = t * 1.5708; pts.push([-300 - Math.sin(a) * 52, side + s * (95 - Math.cos(a) * 60)]); } for (const d of [-6, 6]) line(pts.map((p) => [p[0] + d, p[1] + d * 0.4]), 5, 'rgba(52,38,22,.16)'); }
    for (let i = 0; i < 5; i++) { const rr = R(9, 24); spot(-340 + R(-25, 25), side + R(-150, 150), rr, rr * R(0.6, 1), `rgba(34,26,18,${R(0.12, 0.24)})`); }
  }
  for (let i = 0; i < 46; i++) { // gravel swept into patches: light and dark grains
    const lx = R(-BACK + 60, -250), ly = R(-HL, HL) * 0.96, n = 14 + Math.floor(r() * 30);
    for (let j = 0; j < n; j++) { const q = w(lx + R(-34, 34), ly + R(-26, 26)), s = R(2.5, 6); c.fillStyle = r() < 0.5 ? 'rgba(206,190,158,.5)' : 'rgba(92,72,48,.42)'; c.beginPath(); c.ellipse(q[0], q[1], s, s * 0.75, r() * 3, 0, 7); c.fill(); }
  }
  for (let i = 0; i < 9; i++) { const ly = (i - 4) * (HL / 4.6) + R(-30, 30); line([[-262, ly], [-290 + R(-6, 6), ly + R(-20, 20)], [-330, R(-120, 120)], [-430, R(-110, 130)]], 13, 'rgba(232,212,170,.085)'); } // paths trodden from the barracks to the workers
  for (let i = 0; i < 14; i++) { const lx = R(-760, -420), ly = R(-150, 170), rr = R(18, 40); spot(lx, ly, rr, rr * 0.7, 'rgba(70,50,28,.08)'); } // the ground the workers have churned up
  c.restore();
}

/** The loose gear of both base yards (picture only): fuel dumps, supply stacks, command posts, tank traps, a broken earth wall along the back and
 *  floodlights. It keeps clear of the four building sites, of the slab behind the oil rig and of the workers in the middle. k: numbers of render3d.js. */
export function buildYardDeco(k) {
  const S = k.Q * 0.01, HL = k.HL, group = new THREE.Group(), WM = PL.windMaterial(), kits = new Map();
  for (const tm of [0, 1]) {
    const r = rng(6100 + tm * 97), R = (a, b) => a + r() * (b - a), sub = () => rng((r() * 4294967296) >>> 0), sg = tm ? -1 : 1, da = tm ? Math.PI : 0;
    const kit = (ly) => { const key = tm + ':' + Math.floor((ly + HL) / 800); let q = kits.get(key); if (!q) kits.set(key, (q = makeWorldKit(S))); return q; };
    const X = (lx) => sg * lx - sg * (k.W / 2) / k.Q, Y = (ly) => sg * ly; // base units (lx < 0 behind the base line) to kit units round the middle of the field
    const put = (fn, lx, ly, ...a) => fn(kit(ly), X(lx), Y(ly), ...a);
    const CL = [
      (lx, ly) => { put(PR.oilDrums, lx, ly, sub()); put(PR.oilDrums, lx + 34, ly + 26, sub()); put(PR.jerrycans, lx + 8, ly - 34, sub()); put(PR.hesco, lx - 38, ly, da + 1.5708, 4, sub()); }, // fuel dump behind a blast wall
      (lx, ly) => { for (let i = 0; i < 3; i++) put(PR.palletStack, lx + (i - 1) * 44, ly + R(-8, 8), da + R(-0.15, 0.15), sub()); put(PR.ammoBoxes, lx + 10, ly + 46, da + R(0, 3), sub()); put(PR.crate, lx - 50, ly + 40, sub()); }, // supply stacks
      (lx, ly) => { put(PR.tarpShelter, lx, ly, da + R(-0.2, 0.2), sub()); put(PR.campTable, lx + 4, ly + 52, da + R(0, 3), sub()); put(PR.floodlight, lx - 44, ly - 36, da, sub()); put(PR.jerrycans, lx + 40, ly - 30, sub()); }, // command post
      (lx, ly) => { put(PR.ammoBoxes, lx, ly, da + R(0, 3), sub()); put(PR.ammoBoxes, lx + 30, ly + 22, da + R(0, 3), sub()); put(PR.sandbags, lx + 12, ly - 38, da, 5, sub()); put(PR.sandbags, lx + 58, ly + 6, da + 1.5708, 4, sub()); put(PR.barrel, lx - 30, ly + 30, sub()); }, // ammunition point
      (lx, ly) => { put(PR.tyrePile, lx, ly, sub()); put(PR.oilDrums, lx + 44, ly - 20, sub()); put(PR.palletStack, lx - 40, ly + 30, da + R(0, 3), sub()); put(PR.floodlight, lx + 20, ly + 50, da + 3.14, sub()); }, // motor park
      (lx, ly) => { for (let i = 0; i < 3; i++) put(PR.hedgehog, lx + R(-50, 50), ly + (i - 1) * 46, sub()); put(PR.sandbags, lx + 60, ly, da + 1.5708, 5, sub()); }, // spare tank traps
    ];
    for (const s of [-1, 1]) for (let i = 0, ly = 780 + R(0, 60); ly < HL - 90; ly += R(150, 230), i++) CL[(i + (s > 0 ? 2 : 0) + tm) % CL.length](R(-640, -430), s * ly);
    for (let ly = -HL + 60; ly < HL - 60;) { // the earth wall along the back line, with gaps; open behind the oil rig, where the refinery grows
      const n = 3 + Math.floor(r() * 5), len = n * 23;
      if (!(ly + len > -700 && ly < -400)) put(PR.hesco, -748, ly + len / 2, da + 1.5708, n, sub());
      ly += len + (r() < 0.3 ? R(40, 110) : 4);
    }
    for (let ly = -HL + 200; ly < HL - 100; ly += 520) if (Math.abs(ly + 548) > 200) put(PR.floodlight, -722, ly + R(-30, 30), da, sub());
  }
  for (const q of kits.values()) { const geo = q.done(); if (!geo) continue; const m = new THREE.Mesh(geo, WM); m.castShadow = m.receiveShadow = true; group.add(m); }
  return group;
}

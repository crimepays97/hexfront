// tug-field.js - the dressing of the "Tauziehen" field and the pictures of its two new traps: the minefield near the middle and the dam right in front of the house.
// Looks only. The rules say where things stand through b.tug; a trap the rules do not know is not drawn:
//   b.tug.mines[team] = { ready: tick }   the field of that side is loaded again at this tick (0: loaded now). A new, later value is shown as the blasts.
//   b.tug.dam[team]   = { at: tick }      the gate of that side broke at this tick (null or no at: still shut). The wave then runs towards the middle (tug-flood-data.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { WS, f2w } from './models3d.js';
import { DAY_AIR } from './day-cycle.js';
import { PERF } from './perf.js';
import { seeded } from './tug-look.js';
import { FIELD, LONG, damPhase, minePhase, trapX } from './tug-field-map.js';
import { createWater } from './tug-water.js';
import { createMarks } from './tug-marks.js';

// ----- the makings -----
const geoOf = (geo, color) => {
  const g = geo.index ? geo.toNonIndexed() : geo; if (g !== geo) geo.dispose();
  g.deleteAttribute('uv');
  const c = new THREE.Color(color), n = g.getAttribute('position').count, a = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], 3 * i);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
};
const place = (g, x, y, z, turn = 0) => { if (turn) g.rotateY(turn); const p = f2w(x, y, z); return g.translate(p.x, p.y, p.z); };
const box = (w, h, d, x, y, z, color, turn) => place(geoOf(new THREE.BoxGeometry(w * WS, h * WS, d * WS), color), x, y, z + h / 2, turn);
const cyl = (r0, r1, h, x, y, z, color, n = 10) => place(geoOf(new THREE.CylinderGeometry(r0 * WS, r1 * WS, h * WS, n), color), x, y, z + h / 2);
const rock = (r, x, y, z, color, turn = 0, squash = 0.7) => place(geoOf(new THREE.DodecahedronGeometry(r * WS, 0).scale(1, squash, 1), color), x, y, z, turn);
function canvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const STONE = ['#b8a078', '#a58d68', '#c7b08a'], WALL = ['#9d8c70', '#8b7a60', '#b0a084'];

/** rules: tugRules(v2); w, ch: the lane; burst(x, y, big): an explosion of the battle picture. */
export function createField(rules, w, ch, burst) {
  const group = new THREE.Group(), geos = [], mats = [], texs = [];
  const keep = (list, x) => { list.push(x); return x; };
  const solid = keep(mats, new THREE.MeshLambertMaterial({ vertexColors: true }));
  const mesh = (geo, mat, into = group, order = 0) => { const m = new THREE.Mesh(keep(geos, geo), mat); m.renderOrder = order; m.receiveShadow = true; into.add(m); return m; };
  const merged = (parts, into = group, cast = true, mat = solid) => { const g = mergeGeometries(parts); for (const p of parts) p.dispose(); const m = mesh(g, mat, into); m.castShadow = cast && !PERF.on; return m; };
  const sub = (into = group) => { const g = new THREE.Group(); into.add(g); return g; };
  const long = w > 4000; // the traps belong to the long lane
  const r = seeded(5), jit = (n) => (r() - 0.5) * n, pick = (l) => l[Math.floor(r() * l.length)];
  const dams = long ? [0, 1].map((t) => trapX(FIELD.dam.at, t, w)) : [];

  // ---- the dressing: a broken stone border, lamps, dry tufts, what is left of a colonnade beside the middle ----
  const deco = [], glow = [];
  const nearDam = (x, pad) => dams.some((d) => Math.abs(x - d) < pad);
  for (const y of [-18, ch + 18]) for (let x = 360; x < w - 360; x += 62) {
    if (r() < 0.2 || Math.abs(x - w / 2) < 180 || nearDam(x, 220)) continue;
    deco.push(box(52 + jit(10), 14 + r() * 12, 26, x, y + jit(8), 0, pick(STONE), jit(0.16)));
  }
  for (let x = 600; x <= w - 600; x += 400) for (const y of [-42, ch + 42]) {
    if (nearDam(x, 220)) continue;
    deco.push(cyl(5, 7, 74, x, y, 0, '#4c3a26', 6), box(22, 5, 22, x, y, 88, '#3a2c1c'));
    glow.push(box(16, 14, 16, x, y, 74, '#ffcf6a'));
  }
  for (let i = 0; i < (PERF.on ? 90 : Math.round(w / 15)); i++) {
    const x = 380 + r() * (w - 760), y = r() < 0.5 ? r() * 90 : ch - r() * 90;
    if (nearDam(x, 190)) continue;
    for (let k = 0; k < 4; k++) deco.push(place(geoOf(new THREE.ConeGeometry(3.4 * WS, (20 + r() * 16) * WS, 4).rotateZ(jit(0.6)), k % 2 ? '#8d8a3e' : '#a9973f'), x + jit(20), y + jit(20), 9, r() * 6));
  }
  for (const [y, n] of [[-95, 3], [ch + 95, 2]]) for (let i = 0; i < n; i++) {
    const x = w / 2 - 200 + i * 200 + (n === 2 ? 100 : 0), h = 90 + r() * 110;
    deco.push(box(62, 20, 62, x, y, 0, '#b59d76'), cyl(21, 24, h, x, y, 20, '#d3bd93'), rock(24, x, y, 22 + h, '#cbb489', r(), 0.5), place(geoOf(new THREE.CylinderGeometry(19 * WS, 19 * WS, 90 * WS, 10).rotateZ(Math.PI / 2), '#c9b389'), x + 62, y + 24, 19, jit(0.8)));
  }
  // the fire trench: a stone lining along the channels, gratings across them, striped posts at the four corners
  if (rules.trench) {
    const { half, y0, y1 } = rules.trench, lines = [-0.84 * half, 0, 0.84 * half];
    for (const cx of rules.trench.x) {
      for (const line of lines) for (const side of [-31, 31]) for (let y = y0 + 15; y < y1; y += 44) deco.push(box(13, 8 + r() * 4, 39, cx + line + side, y, 0, pick(['#a59076', '#8d7a60', '#bba98a']), jit(0.1)));
      for (let y = y0 + 150; y < y1 - 40; y += 290) for (const dx of lines) for (let k = -3; k <= 3; k++) deco.push(box(5, 5, 62, cx + dx + k * 11, y, 10, '#2c2a26'));
      for (const s of [-1, 1]) for (const y of [y0 - 30, y1 + 40]) {
        deco.push(cyl(9, 11, 64, cx + s * (half + 45), y, 0, '#2c2a26', 8));
        for (let k = 0; k < 3; k++) deco.push(box(24, 8, 24, cx + s * (half + 45), y, 14 + k * 18, k % 2 ? '#1a1406' : '#f2c230'));
      }
    }
  }
  merged(deco);
  const lampMat = keep(mats, new THREE.MeshBasicMaterial({ vertexColors: true }));
  merged(glow, group, false, lampMat);

  const blot = (rgb, a, seed) => keep(texs, canvas(128, 128, (g) => {
    const q = seeded(seed);
    for (let i = 0; i < 40; i++) { const x = 64 + (q() - 0.5) * 70, y = 64 + (q() - 0.5) * 70, rad = 8 + q() * 18, gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(x - rad, y - rad, 2 * rad, 2 * rad); }
  }));
  const flat = (map) => keep(mats, new THREE.MeshLambertMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  const lie = (wd, dp, x, y, z, turn) => { const g = new THREE.PlaneGeometry(wd * WS, dp * WS).rotateX(-Math.PI / 2); return place(g, x, y, z, turn); };
  const laid = (parts, mat, into, order) => { const g = mergeGeometries(parts); for (const p of parts) p.dispose(); return mesh(g, mat, into, order); };
  const marks = createMarks(w, ch);
  group.add(marks.group);

  // ---- the minefields ----
  const half = FIELD.mine.half;
  const skull = keep(texs, canvas(128, 128, (g) => {
    g.fillStyle = '#f2c230'; g.beginPath(); g.moveTo(64, 4); g.lineTo(124, 116); g.lineTo(4, 116); g.closePath(); g.fill(); g.lineWidth = 8; g.strokeStyle = '#1a1406'; g.stroke();
    g.fillStyle = '#1a1406'; g.beginPath(); g.arc(64, 68, 20, 0, 7); g.fill(); g.fillRect(53, 80, 22, 16); g.fillStyle = '#f2c230'; g.beginPath(); g.arc(56, 68, 5.5, 0, 7); g.arc(72, 68, 5.5, 0, 7); g.fill();
  }));
  const signMat = keep(mats, new THREE.MeshLambertMaterial({ map: skull, side: THREE.DoubleSide, alphaTest: 0.5 }));
  const dotMat = keep(mats, new THREE.MeshBasicMaterial({ vertexColors: true }));
  const soilMat = flat(blot('70,46,28', 0.62, 12)), holeMat = flat(blot('30,20,12', 0.9, 27));
  const mines = long && [0, 1].map((team) => {
    const cx = trapX(rules.mines?.x[team] ?? FIELD.mine.at, rules.mines ? 0 : team, w), g = sub(), armed = sub(g), spent = sub(g);
    const soil = [], fence = [], signs = [], bodies = [], dots = [], holes = [], shards = [], spots = [];
    for (let y = 100; y < ch; y += 190) soil.push(lie(420, 330, cx + jit(50), y, 2.8, r() * 6));
    for (const s of [-1, 1]) {
      for (let y = 30; y <= ch - 20; y += 165) fence.push(cyl(4, 4, 34, cx + s * half, y, 0, '#5a4630', 6), box(5, 14, 6, cx + s * half, y, 30, '#c8321e'));
      fence.push(box(2.4, 2.4, ch - 60, cx + s * half, ch / 2, 27, '#d8c9a0'));
    }
    for (const y of [-60, ch + 60]) for (const dx of [-150, 150]) { fence.push(cyl(4, 4, 60, cx + dx, y, 0, '#4c3a26', 6)); signs.push(place(new THREE.PlaneGeometry(58 * WS, 58 * WS).rotateX(-0.35), cx + dx, y + 3, 78)); }
    for (let i = 0; i < Math.floor(ch / 140) * 3; i++) {
      const x = cx + ((i % 3) - 1) * 115 + jit(60), y = 70 + Math.floor(i / 3) * 132 + jit(60);
      spots.push([x, y]);
      bodies.push(cyl(27, 33, 11, x, y, 0, '#4d5236', 14), cyl(14, 17, 7, x, y, 11, '#6d7350'));
      for (let k = 0; k < 4; k++) bodies.push(box(5, 6, 5, x + Math.cos(k * 1.57) * 27, y + Math.sin(k * 1.57) * 27, 9, '#2f3322'));
      dots.push(place(geoOf(new THREE.SphereGeometry(5.5 * WS, 8, 6), '#ff3b24'), x, y, 20));
      holes.push(lie(150, 130, x, y, 3.2, r() * 6));
      for (let k = 0; k < 5; k++) shards.push(rock(6 + r() * 8, x + jit(110), y + jit(100), 3, '#5b3f27', r() * 6));
    }
    laid(soil, soilMat, g, 2); merged(fence, g); laid(signs, signMat, g, 0);
    merged(bodies, armed); merged(dots, armed, false, dotMat);
    laid(holes, holeMat, spent, 3); merged(shards, spent, false);
    g.visible = false;
    return { cx, g, armed, spent, spots, ready: null };
  });

  // ---- the dams ----
  const dirt = keep(texs, canvas(64, 16, (g, wd, h) => { const gr = g.createLinearGradient(0, 0, wd, 0); for (const [at, a] of [[0, 0], [0.2, 0.85], [0.5, 0.9], [0.8, 0.85], [1, 0]]) gr.addColorStop(at, `rgba(92,68,44,${a})`); g.fillStyle = gr; g.fillRect(0, 0, wd, h); }));
  const bedMat = flat(dirt);
  const pool = keep(mats, new THREE.MeshPhongMaterial({ color: '#1f6f80', specular: '#ffe9b8', shininess: 80, transparent: true, opacity: 0.93 }));
  const water = long ? createWater() : null;
  const floods = long && [0, 1].map((team) => {
    const dir = team ? -1 : 1, cx = dams[team], g = sub(), shut = sub(g), broken = sub(g);
    const walls = [], bits = [], stones = [], gate = [], rubble = [];
    const wallLine = (x0, y0, x1, y1, h, size) => {
      const len = Math.hypot(x1 - x0, y1 - y0), turn = -Math.atan2(y1 - y0, x1 - x0);
      for (let row = 0; row * 26 < h; row++) for (let d = ((row % 2) * size) / 2; d < len; d += size) walls.push(box(size - 4, 24, 44, x0 + ((x1 - x0) * d) / len, y0 + ((y1 - y0) * d) / len, row * 26, pick(WALL), turn));
    };
    wallLine(cx - 270, -640, cx + 270, -640, 100, 72); wallLine(cx - 270, -640, cx - 270, -110, 100, 72); wallLine(cx + 270, -640, cx + 270, -110, 100, 72);
    wallLine(cx - 270, -100, cx - 105, -100, 125, 66); wallLine(cx + 105, -100, cx + 270, -100, 125, 66);
    for (const s of [-1, 1]) walls.push(box(70, 180, 70, cx + s * 108, -100, 0, '#857359'), box(86, 18, 86, cx + s * 108, -100, 180, '#c4b08c'));
    walls.push(box(300, 26, 46, cx, -100, 168, '#5d4329'), place(geoOf(new THREE.TorusGeometry(34 * WS, 6 * WS, 8, 18), '#2c2a26'), cx, -74, 214));
    for (let k = 0; k < 4; k++) walls.push(place(geoOf(new THREE.BoxGeometry(68 * WS, 6 * WS, 6 * WS).rotateZ(k * 0.785), '#2c2a26'), cx, -74, 214));
    // the dry spillway across the lane, lined with stones
    laid([lie(300, ch + 60, cx, ch / 2, 2.4, 0)], bedMat, g, 1);
    for (const s of [-1, 1]) for (let y = -10; y < ch + 20; y += 44) if (r() > 0.12) stones.push(rock(14 + r() * 9, cx + s * 138 + jit(14), y, 3, pick(WALL), r() * 6));
    for (let i = 0; i < ch / 16; i++) stones.push(rock(4 + r() * 6, cx + jit(230), r() * ch, 2, '#b9a98b', r() * 6, 0.5));
    for (let i = 0; i < 6; i++) gate.push(box(24, 140, 16, cx - 60 + i * 24, -96, 0, i % 2 ? '#6d4e2e' : '#5d4329'));
    for (const z of [34, 104]) gate.push(box(150, 9, 6, cx, -84, z, '#2c2a26'));
    for (let i = 0; i < 16; i++) rubble.push(rock(18 + r() * 18, cx + jit(290), -90 + r() * 110, 5, pick(WALL), r() * 6));
    for (const s of [-1, 1]) rubble.push(place(geoOf(new THREE.BoxGeometry(22 * WS, 120 * WS, 14 * WS).rotateZ(s * 0.5), '#5d4329'), cx + s * 62, -92, 56));
    merged(walls, g); merged(stones, g, false); merged(gate, shut); merged(rubble, broken);
    const lake = mesh(lie(500, 505, 0, 0, 0, 0).translate(-f2w(0, 0, 0).x, -f2w(0, 0, 0).y, -f2w(0, 0, 0).z), pool, g);
    const lakeAt = f2w(cx, -372, 92); lake.position.copy(lakeAt);
    // the water (tug-water.js)
    const flow = water.side(cx, dir); g.add(flow.group);
    g.visible = false;
    return { g, shut, broken, lake, lakeAt, flow, t: 0 };
  });

  let clock = 0;
  return {
    group,
    frame(b, dt) {
      clock += dt;
      lampMat.color.setScalar(0.75 + 0.25 * DAY_AIR.value.x);
      dotMat.color.setScalar(0.7 + 0.3 * Math.sin(clock * 4));
      mines && mines.forEach((m, team) => {
        const s = b?.tug?.mines?.[team], phase = minePhase(s, b?.tick ?? 0);
        m.g.visible = phase !== 'none';
        if (phase === 'none') { m.ready = null; return; }
        // a later "ready" than before: the field has just gone off
        if (m.ready !== null && (s.ready ?? 0) > m.ready && phase === 'spent') for (let i = team; i < m.spots.length; i += 4) burst(m.spots[i][0], m.spots[i][1], true);
        m.ready = s.ready ?? 0;
        m.armed.visible = phase === 'armed'; m.spent.visible = phase === 'spent';
      });
      floods && floods.forEach((f, team) => {
        const { phase, t } = damPhase(b?.tug?.dam?.[team], b?.tick ?? 0);
        f.g.visible = phase !== 'none';
        if (phase === 'none') return;
        f.shut.visible = phase === 'shut'; f.broken.visible = phase !== 'shut';
        // the picture runs smoothly between two ticks of the match and follows it when it jumps
        f.t = phase === 'shut' ? 0 : Math.abs(f.t - t) > 0.25 ? t : f.t + dt + (t - f.t - dt) * 0.15;
        f.lake.position.y = f.lakeAt.y - Math.min(1, f.t / 3.2) * 74 * WS + (phase === 'shut' ? Math.sin(clock * 1.7 + team) * 0.8 * WS : 0);
        f.flow.frame(phase, t, f.t);
      });
    },
    dispose() {
      for (const x of [...geos, ...mats, ...texs]) x.dispose();
      water?.dispose();
      marks.dispose();
      group.clear();
    },
  };
}

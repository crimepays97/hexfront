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
import { createBlasts } from './tug-mine-fx.js';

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

/** rules: tugRules(v2); w, ch: the lane. */
export function createField(rules, w, ch) {
  const group = new THREE.Group(), geos = [], mats = [], texs = [];
  const keep = (list, x) => { list.push(x); return x; };
  const solid = keep(mats, new THREE.MeshLambertMaterial({ vertexColors: true }));
  const mesh = (geo, mat, into = group, order = 0) => { const m = new THREE.Mesh(keep(geos, geo), mat); m.renderOrder = order; m.receiveShadow = true; into.add(m); return m; };
  const merged = (parts, into = group, cast = true, mat = solid) => { const g = mergeGeometries(parts); for (const p of parts) p.dispose(); const m = mesh(g, mat, into); m.castShadow = cast && !PERF.on; return m; };
  const sub = (into = group) => { const g = new THREE.Group(); into.add(g); return g; };
  const long = w > 4000; // the traps belong to the long lane
  const r = seeded(5), jit = (n) => (r() - 0.5) * n, pick = (l) => l[Math.floor(r() * l.length)];
  const damAt = rules.damBreak?.at ?? FIELD.dam.at, mineAt = rules.mineField?.at ?? FIELD.mine.at;
  const dams = long ? [0, 1].map((t) => trapX(damAt, t, w)) : [];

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
  const half = rules.mineField?.half ?? FIELD.mine.half;
  const skull = keep(texs, canvas(128, 128, (g) => {
    g.fillStyle = '#f2c230'; g.beginPath(); g.moveTo(64, 4); g.lineTo(124, 116); g.lineTo(4, 116); g.closePath(); g.fill(); g.lineWidth = 8; g.strokeStyle = '#1a1406'; g.stroke();
    g.fillStyle = '#1a1406'; g.beginPath(); g.arc(64, 68, 20, 0, 7); g.fill(); g.fillRect(53, 80, 22, 16); g.fillStyle = '#f2c230'; g.beginPath(); g.arc(56, 68, 5.5, 0, 7); g.arc(72, 68, 5.5, 0, 7); g.fill();
  }));
  const signMat = keep(mats, new THREE.MeshLambertMaterial({ map: skull, side: THREE.DoubleSide, alphaTest: 0.5 }));
  const dotMat = keep(mats, new THREE.MeshBasicMaterial({ vertexColors: true }));
  const soilMat = flat(blot('70,46,28', 0.62, 12));
  const blasts = createBlasts(); group.add(blasts.group);
  // a crater: black bowl, a lip of pale fresh earth, soot thrown outwards in tongues
  const craterMat = flat(keep(texs, canvas(128, 128, (g) => {
    const q = seeded(27), dab = (x, y, rad, rgb, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(0.6, `rgba(${rgb},${a * 0.7})`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(x - rad, y - rad, 2 * rad, 2 * rad); };
    for (let i = 0; i < 17; i++) { const a = q() * 6.283, len = 34 + q() * 26; for (let k = 0; k < 6; k++) { const d = 24 + (len - 24) * (k / 5); dab(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 9 - k, '38,24,14', 0.75); } }
    for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283 + q() * 0.2, d = 30 + q() * 6; dab(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 10 + q() * 5, '150,108,66', 0.95); }
    dab(64, 64, 36, '42,26,14', 1); dab(62, 58, 27, '12,7,3', 1); dab(68, 72, 14, '96,66,40', 0.6);
  })));
  const zero = f2w(0, 0, 0), local = (parts) => { const g = mergeGeometries(parts); for (const p of parts) p.dispose(); return g.translate(-zero.x, -zero.y, -zero.z); };
  const mineGeo = keep(geos, local([cyl(27, 33, 11, 0, 0, 0, '#4d5236', 14), cyl(14, 17, 7, 0, 0, 11, '#6d7350'), ...[0, 1, 2, 3].map((k) => box(5, 6, 5, Math.cos(k * 1.57) * 27, Math.sin(k * 1.57) * 27, 9, '#2f3322'))]));
  const dotGeo = keep(geos, local([place(geoOf(new THREE.SphereGeometry(5.5 * WS, 8, 6), '#ff3b24'), 0, 0, 20)]));
  const craterGeo = keep(geos, local([lie(175, 160, 0, 0, 3.2, 0)]));
  // the thrown up lip: uneven lumps, not all the way round
  const lipGeo = keep(geos, local(Array.from({ length: 15 }, (_, i) => { const a = (i / 17) * 6.283 + jit(0.4), d = 40 + jit(14); return rock(6 + r() * 11, Math.cos(a) * d, Math.sin(a) * d * 0.9, 3, pick(['#8a6640', '#6e4d2e', '#a27c50']), r() * 6, 0.6); })));
  const many = (geo, mat, n, into, order = 0) => { const m = new THREE.InstancedMesh(geo, mat, n); m.renderOrder = order; m.receiveShadow = true; m.frustumCulled = false; into.add(m); return m; };
  const mines = long && [0, 1].map((team) => {
    const cx = trapX(mineAt, team, w), g = sub();
    const soil = [], fence = [], signs = [], spots = [];
    for (let y = 100; y < ch; y += 190) soil.push(lie(420, 330, cx + jit(50), y, 2.8, r() * 6));
    for (const s of [-1, 1]) {
      for (let y = 30; y <= ch - 20; y += 165) fence.push(cyl(4, 4, 34, cx + s * half, y, 0, '#5a4630', 6), box(5, 14, 6, cx + s * half, y, 30, '#c8321e'));
      fence.push(box(2.4, 2.4, ch - 60, cx + s * half, ch / 2, 27, '#d8c9a0'));
    }
    for (const y of [-60, ch + 60]) for (const dx of [-150, 150]) { fence.push(cyl(4, 4, 60, cx + dx, y, 0, '#4c3a26', 6)); signs.push(place(new THREE.PlaneGeometry(58 * WS, 58 * WS).rotateX(-0.35), cx + dx, y + 3, 78)); }
    for (let i = 0; i < Math.floor(ch / 140) * 3; i++) {
      const x = cx + ((i % 3) - 1) * 115 + jit(60), y = 70 + Math.floor(i / 3) * 132 + jit(60);
      spots.push({ x, y, turn: r() * 6, delay: 0 });
    }
    spots.map((s) => [r(), s]).sort((a, b) => a[0] - b[0]).forEach(([, s], i) => { s.delay = 0.05 + (i / spots.length) * 1.15; }); // one after the other, all over the field
    laid(soil, soilMat, g, 2); merged(fence, g); laid(signs, signMat, g, 0);
    const n = spots.length, body = many(mineGeo, solid, n, g), dot = many(dotGeo, dotMat, n, g), crater = many(craterGeo, craterMat, n, g, 3), lip = many(lipGeo, solid, n, g);
    body.castShadow = !PERF.on;
    g.visible = false;
    return { cx, g, spots, body, dot, crater, lip, ready: null, spent: false, age: 0, done: true, drawn: false };
  });

  /** mines and craters of one side: age = seconds since they went off (spent) or since they are loaded again (not spent) */
  const d = new THREE.Object3D(), clamp = (v) => Math.min(1, Math.max(0, v));
  const put = (mesh, i, s, z, size, turn) => { d.position.copy(f2w(s.x, s.y, z)); d.rotation.set(0, turn, 0); d.scale.setScalar(size); d.updateMatrix(); mesh.setMatrixAt(i, d.matrix); };
  function layMines(m) {
    let done = true;
    m.spots.forEach((s, i) => {
      let mine, hole, rise = 0;
      if (m.spent) { const gone = m.age >= s.delay; mine = gone ? 0 : 1; hole = gone ? 1 : 0; done &&= gone; }
      else { const k = clamp((m.age - s.delay) / 0.55); mine = k > 0 ? 1 : 0; rise = (1 - k) * (1 - k) * -26 + Math.sin(k * Math.PI) * 9; hole = 1 - clamp((m.age - s.delay + 0.15) / 0.3); done &&= k >= 1; }
      put(m.body, i, s, rise, mine, s.turn); put(m.dot, i, s, rise, mine, 0); put(m.crater, i, s, 0, hole, s.turn); put(m.lip, i, s, 0, hole, s.turn);
    });
    for (const x of [m.body, m.dot, m.crater, m.lip]) x.instanceMatrix.needsUpdate = true;
    m.done = done; m.drawn = true;
  }

  // ---- the dams ----
  const dirt = keep(texs, canvas(64, 16, (g, wd, h) => { const gr = g.createLinearGradient(0, 0, wd, 0); for (const [at, a] of [[0, 0], [0.2, 0.85], [0.5, 0.9], [0.8, 0.85], [1, 0]]) gr.addColorStop(at, `rgba(92,68,44,${a})`); g.fillStyle = gr; g.fillRect(0, 0, wd, h); }));
  const bedMat = flat(dirt);
  const pool = keep(mats, new THREE.MeshPhongMaterial({ color: '#1f6f80', specular: '#ffe9b8', shininess: 80, transparent: true, opacity: 0.93 }));
  const water = long ? createWater(ch / 1400) : null; // the film is baked for a lane 1400 wide
  const floods = long && [0, 1].map((team) => {
    const dir = team ? -1 : 1, cx = dams[team], g = sub(), broken = sub(g);
    const walls = [], stones = [], rubble = [], planks = [], blocks = [];
    // a wall of coursed stone with a row of cap stones; loose: (x, y, row) -> this stone breaks out when the gate goes
    const wallLine = (x0, y0, x1, y1, h, size, loose) => {
      const len = Math.hypot(x1 - x0, y1 - y0), turn = -Math.atan2(y1 - y0, x1 - x0), rows = Math.ceil(h / 26);
      for (let row = 0; row <= rows; row++) for (let at = row === rows ? 0 : ((row % 2) * size) / 2; at < len; at += row === rows ? size * 0.66 : size) {
        const x = x0 + ((x1 - x0) * at) / len, y = y0 + ((y1 - y0) * at) / len, cap = row === rows;
        const block = { w: cap ? size * 0.4 : size - 4, h: cap ? 34 : 24 + jit(4), d: cap ? 16 : 44, x, y, z: row * 26 + (cap ? 18 : 0), color: cap ? '#c4b08c' : pick(WALL), turn };
        if (loose?.(x, row)) blocks.push(block); else walls.push(box(block.w, block.h, block.d, x, y, block.z, block.color, turn));
      }
    };
    wallLine(cx - 270, -640, cx + 270, -640, 100, 72); wallLine(cx - 270, -640, cx - 270, -110, 100, 72); wallLine(cx + 270, -640, cx + 270, -110, 100, 72);
    const near = (x, row) => Math.abs(x - cx) < 215 - (4 - row) * 14 && row > 0;
    wallLine(cx - 270, -100, cx - 140, -100, 125, 50, near); wallLine(cx + 140, -100, cx + 270, -100, 125, 50, near);
    for (const s of [-1, 1]) {
      // the gate towers: foot, shaft, banded top, merlons and a lantern
      walls.push(box(92, 30, 92, cx + s * 108, -100, 0, '#6f5f47'), box(70, 150, 70, cx + s * 108, -100, 30, '#857359'), box(86, 16, 86, cx + s * 108, -100, 180, '#c4b08c'));
      for (const dx of [-30, 30]) for (const dy of [-30, 30]) walls.push(box(24, 22, 24, cx + s * 108 + dx, -100 + dy, 196, '#b7a180'));
      for (const z of [58, 112]) walls.push(box(74, 8, 8, cx + s * 108, -64, z, '#5c4d37'));
      walls.push(box(18, 28, 8, cx + s * 108, -62, 134, '#2c2a26'), box(12, 18, 9, cx + s * 108, -61, 139, '#ffcf6a'));
      // buttresses in front of the wall and beside the basin
      for (const x of [232, 268]) walls.push(box(24, 62, 58, cx + s * x, -82, 0, '#7a6a52'), box(28, 12, 40, cx + s * x, -90, 62, '#b7a180'));
      for (const y of [-520, -370, -230]) walls.push(box(46, 74, 30, cx + s * 290, y, 0, '#7a6a52'), box(52, 10, 36, cx + s * 290, y, 74, '#c4b08c'));
    }
    // sacks, barrels and a ladder that the keepers left
    for (let i = 0; i < 7; i++) walls.push(rock(15, cx - 196 + (i % 4) * 22 + jit(6), -52 + Math.floor(i / 4) * 6, 8 + Math.floor(i / 4) * 17, '#b9a070', r() * 6, 0.6));
    for (const [x, y] of [[176, -56], [204, -46]]) walls.push(cyl(14, 14, 38, cx + x, y, 0, '#6d4e2e', 9), cyl(15, 15, 4, cx + x, y, 9, '#2c2a26', 9), cyl(15, 15, 4, cx + x, y, 27, '#2c2a26', 9));
    // the dry mud of the basin, seen once the water has run out
    for (let i = 0; i < 46; i++) stones.push(rock(5 + r() * 12, cx + jit(470), -372 + jit(470), 4, pick(['#5a4a34', '#6e5c40', '#453824']), r() * 6, 0.5));
    stones.push(box(504, 2, 508, cx, -372, 0, '#6b5133'));
    for (let i = 0; i < 7; i++) stones.push(rock(30 + r() * 34, cx + jit(360), -350 + jit(380), 0, '#4a3822', r() * 6, 0.08));
    // the dry spillway across the lane, lined with stones
    laid([lie(300, ch + 60, cx, ch / 2, 2.4, 0)], bedMat, g, 1);
    for (const s of [-1, 1]) for (let y = -10; y < ch + 20; y += 44) if (r() > 0.12) stones.push(rock(14 + r() * 9, cx + s * 138 + jit(14), y, 3, pick(WALL), r() * 6));
    for (let i = 0; i < ch / 16; i++) stones.push(rock(4 + r() * 6, cx + jit(230), r() * ch, 2, '#b9a98b', r() * 6, 0.5));
    // the gate: planks in two halves, iron bands with rivets, the beam, the wheel and its chains
    for (let i = 0; i < 9; i++) for (const [z, h] of [[0, 78], [78, 74]]) planks.push({ w: 15.5, h: h + jit(5), d: 18, x: cx - 64 + i * 16, y: -96, z, color: pick(['#7a5732', '#634526', '#6d4e2e']), turn: 0 });
    for (const z of [26, 112]) for (const s of [-1, 1]) planks.push({ w: 72, h: 7, d: 10, x: cx + s * 36, y: -85, z, color: '#2c2a26', turn: 0, rivets: true });
    planks.push({ w: 150, h: 30, d: 30, x: cx - 76, y: -100, z: 168, color: '#5d4329', turn: 0 }, { w: 150, h: 30, d: 30, x: cx + 76, y: -100, z: 168, color: '#6d4e2e', turn: 0 });
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) planks.push({ w: 6, h: 13, d: 5, x: cx + s * 40, y: -82, z: 118 + k * 14, color: '#3a3833', turn: 0 });
    for (let i = 0; i < 24; i++) rubble.push(rock(12 + r() * 20, cx + (i % 2 ? 1 : -1) * (60 + r() * 130), -90 + r() * 120, 5, pick(WALL), r() * 6));
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) rubble.push(box(38 - k * 8, 22 + k * 6, 26, cx + s * (150 + k * 24), -100, k * 16, pick(WALL), jit(0.5)));
    merged(walls, g); merged(stones, g, false); merged(rubble, broken);
    // what breaks: each piece flies from its place to where it comes to rest, all told by the time since the break
    const loose = [];
    const fly = (mesh, p, far) => {
      const side = Math.sign(p.x - cx) || 1, to = { x: p.x + side * (20 + r() * 90) + dir * r() * far * 0.5, y: p.y + 40 + r() * far, z: 3 + r() * 8 };
      mesh.position.copy(f2w(p.x, p.y, p.z)); g.add(mesh);
      loose.push({ mesh, from: mesh.position.clone(), to: f2w(to.x, to.y, to.z), turn: p.turn, rest: [(r() < 0.5 ? -1 : 1) * Math.PI / 2 + jit(0.3), p.turn + jit(3), jit(0.5)], spin: jit(9), arc: (60 + r() * 190) * WS, wait: r() * 0.22 + Math.abs(p.x - cx) * 0.0012, time: 0.7 + r() * 0.6 });
    };
    const piece = (p) => {
      const parts = [box(p.w, p.h, p.d, 0, 0, -p.h / 2, p.color)];
      if (p.rivets) for (let k = -2; k <= 2; k++) parts.push(box(5, 5, 4, k * 14, 5.5, -2.5, '#7c776c'));
      const m = new THREE.Mesh(keep(geos, local(parts)), solid); m.castShadow = !PERF.on; m.receiveShadow = true; return m;
    };
    for (const p of planks) fly(piece(p), { ...p, z: p.z + p.h / 2 }, 300);
    for (const p of blocks) fly(piece(p), { ...p, z: p.z + p.h / 2 }, 190);
    const spokes = [place(geoOf(new THREE.TorusGeometry(38 * WS, 6 * WS, 8, 18), '#2c2a26'), 0, 0, 0), place(geoOf(new THREE.SphereGeometry(9 * WS, 8, 6), '#7c776c'), 0, 0, 0)];
    for (let k = 0; k < 4; k++) spokes.push(place(geoOf(new THREE.BoxGeometry(76 * WS, 6 * WS, 6 * WS).rotateZ(k * 0.785), '#2c2a26'), 0, 0, 0));
    const wheel = new THREE.Mesh(keep(geos, local(spokes)), solid); wheel.castShadow = !PERF.on;
    fly(wheel, { x: cx + 1, y: -74, z: 218, turn: 0 }, 260);
    const lake = mesh(lie(504, 508, 0, 0, 0, 0).translate(-zero.x, -zero.y, -zero.z), pool, g);
    const lakeAt = f2w(cx, -372, 92); lake.position.copy(lakeAt);
    // the water (tug-water.js)
    const flow = water.side(cx, dir); g.add(flow.group);
    g.visible = false;
    return { g, cx, broken, loose, lake, lakeAt, flow, t: 0, was: null, laidAt: -1 };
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
        if (phase === 'none') { m.ready = null; m.drawn = false; return; }
        const spent = phase === 'spent';
        // a later "ready" than before: the field has just gone off
        const went = spent && m.ready !== null && (s.ready ?? 0) > m.ready;
        m.ready = s.ready ?? 0;
        if (went) { m.spent = true; m.age = 0; for (const p of m.spots) blasts.boom(p.x, p.y, p.delay); }
        else if (spent !== m.spent || !m.drawn) { // loaded again (they come up out of the ground), or first seen: no pictures of the past
          m.age = m.drawn && !spent ? 0 : 9; m.spent = spent;
        } else if (m.done) return; else m.age += dt;
        layMines(m);
      });
      floods && floods.forEach((f, team) => {
        const { phase, t } = damPhase(b?.tug?.dam?.[team], b?.tick ?? 0);
        f.g.visible = phase !== 'none';
        if (phase === 'none') { f.was = null; return; }
        if (f.was === 'shut' && phase === 'flood' && t < 0.6) blasts.burstWall(f.cx, -80);
        f.was = phase;
        // the picture runs smoothly between two ticks of the match and follows it when it jumps
        f.t = phase === 'shut' ? 0 : Math.abs(f.t - t) > 0.25 ? t : f.t + dt + (t - f.t - dt) * 0.15;
        // the basin runs empty: fast at first, then the last of it, down below the mud
        const low = Math.min(1, f.t / 4.5), sunk = 1 - (1 - low) * (1 - low);
        f.lake.visible = low < 1;
        f.lake.position.y = f.lakeAt.y - sunk * 92 * WS + (phase === 'shut' ? Math.sin(clock * 1.7 + team) * 0.8 * WS : 0);
        f.broken.visible = f.t > 0.45;
        const at = Math.min(2, f.t);
        if (at !== f.laidAt) {
          f.laidAt = at;
          for (const p of f.loose) {
            const k = clamp((at - p.wait) / p.time), e = 1 - (1 - k) * (1 - k);
            p.mesh.position.lerpVectors(p.from, p.to, e); p.mesh.position.y = p.from.y + (p.to.y - p.from.y) * k * k + p.arc * 4 * k * (1 - k);
            const tumble = Math.sin(k * Math.PI) * p.spin;
            p.mesh.rotation.set(p.rest[0] * k + tumble, p.turn + (p.rest[1] - p.turn) * k, p.rest[2] * k + tumble * 0.6);
          }
        }
        f.flow.frame(phase, t, f.t);
      });
      blasts.frame(dt);
    },
    dispose() {
      for (const x of [...geos, ...mats, ...texs]) x.dispose();
      water?.dispose();
      blasts.dispose();
      group.traverse((o) => { if (o.isInstancedMesh) o.dispose(); });
      marks.dispose();
      group.clear();
    },
  };
}

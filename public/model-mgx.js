// model-mgx.js - the fortified MG nest every side starts with: walls of stacked sandbags with openings, cracked dry earth,
// wooden crates, three men and a camouflage net on four poles with an edge in the team colour. All textures are painted here.
import * as THREE from 'three';
import { buildSoldier, poseSoldier } from './model-soldier.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { parts, PAL } from './model-parts.js';

// the former gun of plain boxes and one mesh per bag, kept for comparison: ?old=mgx
const OLD_FORT = typeof location !== 'undefined' && (new URLSearchParams(location.search).get('old') || '').split(',').includes('mgx');

const rng = (seed) => { let s = seed >>> 0; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; };

function canvasTex(w, h, paint) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  paint(c.getContext('2d'), w, h, rng(w * 31 + h));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
const speckle = (g, w, h, r, n, cols, max) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; const s = 0.6 + r() * max; g.fillRect(r() * w, r() * h, s, s); } };

/** Coarse burlap: weave, grime, a stitched seam along the bag. */
const burlap = () => canvasTex(128, 64, (g, w, h, r) => {
  g.fillStyle = '#b9aa88'; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 3) { g.fillStyle = `rgba(70,56,34,${0.1 + r() * 0.12})`; g.fillRect(x, 0, 1, h); }
  for (let y = 0; y < h; y += 3) { g.fillStyle = `rgba(245,232,196,${0.08 + r() * 0.14})`; g.fillRect(0, y, w, 1); }
  speckle(g, w, h, r, 700, ['rgba(60,46,28,.35)', 'rgba(240,226,190,.3)'], 2);
  for (let i = 0; i < 14; i++) { const x = r() * w, y = r() * h, R = 8 + r() * 20, gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, 'rgba(72,52,30,.28)'); gr.addColorStop(1, 'rgba(72,52,30,0)'); g.fillStyle = gr; g.fillRect(x - R, y - R, 2 * R, 2 * R); }
  g.strokeStyle = 'rgba(62,46,26,.75)'; g.lineWidth = 2; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(0, h * 0.5); g.lineTo(w, h * 0.5); g.stroke(); g.setLineDash([]);
});
/** A crate side: planks, a frame and a diagonal brace, nails. */
const planks = (base) => canvasTex(96, 96, (g, w, h, r) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.22})`; g.fillRect(0, (i * h) / 5, w, h / 5); g.fillStyle = 'rgba(20,12,4,.65)'; g.fillRect(0, (i * h) / 5, w, 2); }
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(30,18,6,${0.12 + r() * 0.2})`; g.fillRect(r() * w, r() * h, 6 + r() * 26, 1); }
  g.strokeStyle = 'rgba(255,235,200,.22)'; g.fillStyle = 'rgba(30,18,6,.3)';
  g.lineWidth = 12; g.strokeStyle = 'rgba(40,26,10,.42)'; g.strokeRect(6, 6, w - 12, h - 12);
  g.beginPath(); g.moveTo(10, h - 10); g.lineTo(w - 10, 10); g.stroke();
  g.fillStyle = '#2a2620'; for (const x of [7, w - 9]) for (const y of [7, h - 9]) g.fillRect(x, y, 3, 3);
});
/** Dry cracked earth, fading out at the edge. */
const earth = () => canvasTex(256, 256, (g, w, h, r) => {
  g.fillStyle = '#9a7f55'; g.fillRect(0, 0, w, h);
  speckle(g, w, h, r, 2600, ['rgba(60,42,22,.35)', 'rgba(226,202,150,.3)', 'rgba(110,86,52,.4)'], 3.5);
  g.strokeStyle = 'rgba(52,36,18,.7)';
  for (let i = 0; i < 150; i++) { let x = r() * w, y = r() * h, a = r() * 6.3; g.lineWidth = 0.6 + r() * 1.4; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 4; j++) { a += (r() - 0.5) * 1.8; x += Math.cos(a) * (5 + r() * 9); y += Math.sin(a) * (5 + r() * 9); g.lineTo(x, y); } g.stroke(); }
  g.globalCompositeOperation = 'destination-in';
  const gr = g.createRadialGradient(w / 2, h / 2, w * 0.28, w / 2, h / 2, w * 0.5); gr.addColorStop(0, '#000'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
});
/** Camouflage net: a knotted mesh with clumps of leaves and rags on it, holes in between. */
const netting = () => canvasTex(256, 256, (g, w, h, r) => {
  g.strokeStyle = 'rgba(92,84,48,.95)'; g.lineWidth = 1.6;
  for (let i = -w; i < w * 2; i += 13) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.moveTo(i, h); g.lineTo(i + h, 0); g.stroke(); }
  const cols = ['#77773c', '#9a8c4c', '#5c6630', '#8a7440', '#a89a5c', '#4d5428'];
  for (let i = 0; i < 190; i++) {
    const x = r() * w, y = r() * h; g.fillStyle = cols[Math.floor(r() * cols.length)];
    for (let j = 0; j < 7; j++) { g.beginPath(); g.ellipse(x + (r() - 0.5) * 17, y + (r() - 0.5) * 17, 2 + r() * 5, 1 + r() * 2.6, r() * 3.14, 0, 6.283); g.fill(); }
  }
});

let T = null; // the textures are painted once
function materials() {
  if (T) return T;
  const L = (o) => new THREE.MeshLambertMaterial(o), bag = burlap(), wood = planks('#8a6c46'), crate = planks('#c9c2ae');
  return (T = {
    bags: ['#ffffff', '#e4dccb', '#cfc6b2'].map((c) => L({ map: bag, color: c })),
    wood: L({ map: wood }), woodDark: L({ map: wood, color: '#b8ab98' }), painted: crate,
    earth: L({ map: earth(), transparent: true, depthWrite: false }),
    net: L({ map: netting(), alphaTest: 0.45, side: THREE.DoubleSide }),
    team: new Map(),
  });
}

// a pillow: a ball squared off towards a box, so bags lie flat on one another
const PILLOW = (() => {
  const geo = new THREE.SphereGeometry(0.5, 14, 10), p = geo.attributes.position, sq = (v, e) => Math.sign(v) * 0.5 * Math.pow(Math.min(1, Math.abs(v) * 2), e);
  for (let i = 0; i < p.count; i++) p.setXYZ(i, sq(p.getX(i), 0.5), sq(p.getY(i), 0.62), sq(p.getZ(i), 0.62));
  geo.computeVertexNormals();
  return geo;
})();
const BOX = new THREE.BoxGeometry(1, 1, 1), ROD = new THREE.CylinderGeometry(1, 1, 1, 8);

/** g = the unit's group; mat(col, ghost) the shared plain material; S = one kit unit. */
export function buildFortNest({ g, mat, ghost, S, sh, R, crew: look = '' }) {
  const M = materials(), r = rng(91), P = 0.4;
  const own = (m) => { if (!ghost) return m; const c = m.clone(); c.transparent = true; c.opacity = 0.5; c.depthWrite = false; return c; };
  const put = (geo, m, x, y, z, sx, sy, sz, turn = 0, shadow = true) => {
    const o = new THREE.Mesh(geo, own(m)); o.scale.set(sx * S, sz * S, sy * S); o.position.set(x * S, z * S, y * S); o.rotation.y = -turn;
    o.castShadow = shadow && !ghost; o.receiveShadow = !ghost; g.add(o); statics.push(o); return o;
  }, statics = [];
  const teamCrate = M.team.get(sh.C) || M.team.set(sh.C, new THREE.MeshLambertMaterial({ map: M.painted, color: sh.C })).get(sh.C);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry((R + 13) * 2 * S, (R + 13) * 2 * S).rotateX(-Math.PI / 2), own(M.earth));
  floor.position.y = P * S; floor.receiveShadow = !ghost; g.add(floor);

  // ---- the walls: straight runs of bags in a bond, open between them and at the back
  const run = (ax, ay, bx, by, rows) => {
    const len = Math.hypot(bx - ax, by - ay), dir = Math.atan2(by - ay, bx - ax), L = 6.4;
    for (let row = 0; row < rows; row++) {
      const n = Math.max(1, Math.round(len / L) - (row % 2)), from = (len - n * L) / 2;
      for (let i = 0; i < n; i++) {
        const t = (from + (i + 0.5) * L) / len, o = put(PILLOW, M.bags[Math.floor(r() * 3)], ax + (bx - ax) * t + (r() - 0.5) * 0.7, ay + (by - ay) * t + (r() - 0.5) * 0.7, P + 1.4 + row * 2.45, L * 1.07, 4.6 - row * 0.18, 2.95, dir + (r() - 0.5) * 0.12);
        o.rotation.z = (r() - 0.5) * 0.08;
      }
    }
  };
  const k = R / 20, w = (ax, ay, bx, by, rows) => run(ax * k, ay * k, bx * k, by * k, rows);
  w(21, -9, 21, 9, 3); // the front, low: the gun looks over it
  for (const s of [-1, 1]) {
    w(19.5, s * 12, 9, s * 22, 4);
    w(5, s * 23.5, -12, s * 21, 4);
    w(-14.5, s * 19, -21, s * 7, 3);
  }

  // ---- crates in the back: plain wood, and some painted in the team colour
  const box = (x, y, z, l, wd, h, m, turn) => put(BOX, m, x, y, z + h / 2, l, wd, h, turn);
  box(-9, -11, P, 7.5, 7, 6, M.wood, 0.2); box(-8.6, -10.6, P + 6, 6, 5.6, 4.6, M.woodDark, 0.42);
  box(-15, -5, P, 6.5, 6.5, 5.5, M.woodDark, -0.1); box(-10.5, 10, P, 8, 6, 4.6, teamCrate, -0.25); box(-10.8, 10.2, P + 4.6, 7, 5.2, 3.6, teamCrate, -0.05);
  box(-3, 14.5, P, 5.5, 5, 3.6, M.wood, 0.55); box(-14.5, 3, P, 5, 7, 4, teamCrate, 0.1); box(8, -12.5, P, 4.5, 3.2, 3, teamCrate, 0.5);

  // ---- the heavy MG on its tripod at the front, shield plate and belt box
  const DK = mat('#17181a', ghost), GR = mat('#2a2822', ghost), gunG = new THREE.Group();
  const TUR = new THREE.Group(), TI = new THREE.Group(); // the gun and its gunner turn together about the pintle (the wall, tripod and the other two men stay)
  TUR.position.set(10.5 * S, 0, 0); TI.position.set(-10.5 * S, 0, 0); TUR.add(TI); g.add(TUR); TI.add(gunG);
  if (!OLD_FORT) fineGun(g, gunG, (col) => mat(col, ghost), S, sh, P, ghost);
  const b2 = (x, y, L, Wd, z, h, m, turn = 0) => put(BOX, m, x, y, z + h / 2, L, Wd, h, turn);
  if (OLD_FORT) for (const s of [-1, 0, 1]) b2(6 + (s ? -1.5 : 2.5), s * 2.6, 1.2, 1.2, P, 8.5, DK, s * 0.3);
  if (OLD_FORT) { b2(7.5, 0, 11, 3.2, P + 8.5, 3, DK); b2(19, 0, 13, 1.3, P + 9.6, 1.3, DK); b2(25.6, 0, 1.6, 2, P + 9.3, 2, DK); }
  if (OLD_FORT) { b2(11, 0, 1.2, 9, P + 7.5, 6.5, mat(sh.D, ghost)); b2(7, 2.8, 3, 2.6, P + 9, 2.6, GR); }

  // ---- three men: the gunner, one watching at the side, one at the back
  const man = (x, y, an, o, par = g) => { const sg = new THREE.Group(); sg.position.set(x * S, P * S, y * S); sg.rotation.y = -an; par.add(sg); sg.userData.crew = true; const d = buildSoldier({ g: sg, mat: (col) => mat(col, ghost), S, sh, ...o }); poseSoldier(d, 0, 0, 0, 0, 0.3, 0.5, false); crew.push(d); }, crew = [];
  man(-4.5, -0.6, 0, { armed: false, weapon: look, grip: [[6.8, 1.3, 11.2], [8.6, -1.4, 11.6]] }, TI);
  man(2, -15, -1.1, { armed: true, weapon: look && look !== 'tf' ? look : 'ak' });
  man(-4, 6.5, 2.6, { armed: true, weapon: look && look !== 'tf' ? look : 'ak' });

  // ---- the net: one sheet on four poles, highest at the poles, sagging between them, with a thick edge in the team colour
  const H0 = 27, X0 = -R - 3, X1 = R + 1, Y0 = -R - 2, Y1 = R + 2, n = 20;
  const hz = (u, v) => { const su = Math.sin(Math.PI * u), sv = Math.sin(Math.PI * v); return H0 - 6 * su * sv - 3.2 * (su * (1 - sv) + sv * (1 - su)) + 0.6 * Math.sin(u * 23 + v * 7) * Math.sin(v * 19 - u * 5); };
  const at = (u, v) => { const su = Math.sin(Math.PI * u), sv = Math.sin(Math.PI * v); return new THREE.Vector3((X0 + u * (X1 - X0) + (u < 0.5 ? 1 : -1) * 3 * sv * Math.abs(1 - 2 * u) ** 3) * S, hz(u, v) * S, (Y0 + v * (Y1 - Y0) + (v < 0.5 ? 1 : -1) * 3 * su * Math.abs(1 - 2 * v) ** 3) * S); };
  const geo = new THREE.PlaneGeometry(1, 1, n, n), pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) { const v = at(uv.getX(i), uv.getY(i)); pos.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals();
  const net = new THREE.Mesh(geo, own(M.net)); net.castShadow = !ghost; g.add(net);
  const edge = [];
  for (const [u0, v0, u1, v1] of [[0, 0, 1, 0], [1, 0, 1, 1], [1, 1, 0, 1], [0, 1, 0, 0]]) for (let i = 0; i < 12; i++) edge.push(at(u0 + ((u1 - u0) * i) / 12, v0 + ((v1 - v0) * i) / 12));
  const rim = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge, true), 140, 0.75 * S, 6, true), mat(sh.C, ghost)); rim.castShadow = !ghost; g.add(rim);
  for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
    const top = at(u, v), x = top.x / S, y = top.z / S;
    put(ROD, mat('#3a332b', ghost), x, y, (H0 + P) / 2, 0.7, 0.7, H0 - P);
    put(ROD, mat(sh.C, ghost), x, y, H0 + 0.6, 1.1, 1.1, 1.8);
    put(ROD, mat(sh.C, ghost), x, y, H0 * 0.55, 0.85, 0.85, 2.4);
  }
  if (!OLD_FORT) bake(g, statics);
  // the gun runs back on its cradle with every shot and comes forward again (picture only: u.rc is set by the shot)
  const st = { a: 0, lt: 0 }, LIM = 1.25;
  return { crew, pose(u, t) {
    // the nest cannot turn (u.ang stays), but the gun swings round to the target it fires at, smoothly, and back when it has none (picture only)
    const dt = st.lt ? Math.min(0.1, (t - st.lt) / 1000) : 0; st.lt = t;
    const want = u.tg && Number.isFinite(u.tg.x) ? Math.max(-LIM, Math.min(LIM, Math.atan2(Math.sin(Math.atan2(u.tg.y - u.y, u.tg.x - u.x) - (u.ang || 0)), Math.cos(Math.atan2(u.tg.y - u.y, u.tg.x - u.x) - (u.ang || 0))))) : 0;
    st.a += (want - st.a) * (1 - Math.exp(-dt * (u.tg ? 7 : 2)));
    TUR.rotation.y = -st.a;
    gunG.position.x = -Math.min(1, u.rc || 0) * 1.5 * S;
  } };
}

/** All fixed bags, crates and poles of one material become one mesh: about 75 draw calls less, the picture stays the same. */
function bake(g, statics) {
  const by = new Map();
  for (const o of statics) { const k = o.material.uuid + (o.castShadow ? 's' : ''); if (!by.has(k)) by.set(k, []); by.get(k).push(o); }
  for (const list of by.values()) {
    if (list.length < 2) continue;
    const geos = list.map((o) => { o.updateMatrix(); const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const n of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(n)) q.deleteAttribute(n); return q.applyMatrix4(o.matrix); });
    const m = new THREE.Mesh(mergeGeometries(geos), list[0].material);
    m.castShadow = list[0].castShadow; m.receiveShadow = list[0].receiveShadow;
    for (const o of list) g.remove(o);
    for (const q of geos) q.dispose();
    g.add(m);
  }
}

/** The heavy machine gun (after the M2): tripod fixed in the ground; cradle, receiver with spade grips, perforated barrel
 *  jacket, muzzle, armour shield with a sight slot, belt box with the belt running into the feed. The hands of the gunner
 *  rest at [6.8, 1.3, 11.2] and [8.6, -1.4, 11.6] (see man() above): the grips sit there. */
function fineGun(g, gunG, mat, S, sh, P0, ghost) {
  const T = parts(S), G = parts(S), z = P0 + 9.9; // z: height of the bore
  // tripod: one leg forward, two back, feet dug in, a brace between the rear legs, the pintle head on top
  const apex = [10.5, 0, P0 + 8.2];
  for (const [x, y] of [[17, 0], [4.5, 4.6], [4.5, -4.6]]) { T.tube(apex, [x, y, P0 + 0.5], 0.62, 0.5, PAL.OLIVE_D, 6); T.bev(x, y, 2, 1.5, P0, 0.6, PAL.GUN, 0.15); }
  T.tube([6.3, 3.2, P0 + 2.9], [6.3, -3.2, P0 + 2.9], 0.3, 0.3, PAL.STEEL, 6);
  T.disc(10.5, 0, P0 + 7.7, 1.3, 1.25, PAL.GUN, 8, 1.0);
  T.flush(g, mat);
  // cradle and receiver
  G.bev(10.5, 0, 3.2, 2.6, z - 1.9, 1.1, PAL.OLIVE_D, 0.2);
  G.bev(11.2, 0, 8.6, 2.5, z - 1.15, 2.6, PAL.GUN, 0.3); // receiver
  G.bev(11.4, 0, 5.6, 1.7, z + 1.4, 0.5, PAL.STEEL, 0.15); // top cover
  G.box(8.9, 0, 0.5, 0.5, z + 1.8, 1.1, PAL.BLACK); G.box(14.6, 0, 0.4, 0.4, z + 1.8, 0.8, PAL.BLACK); // rear and front sight
  for (const s of [-1, 1]) { // spade grips on a frame behind the back plate, with the butterfly trigger between them
    G.tube([6.9, s * 1.35, z - 0.9], [6.9, s * 1.35, z + 1.6], 0.42, 0.42, PAL.WOOD_D, 6);
    for (const dz of [-0.9, 1.6]) G.tube([6.9, s * 1.35, z + dz], [7.4, s * 0.9, z + dz * 0.6 + 0.2], 0.22, 0.22, PAL.STEEL, 5);
  }
  G.box(7.2, 0, 0.5, 1.1, z + 0.1, 0.7, PAL.STEEL);
  G.tube([12.6, -1.25, z + 0.3], [12.6, -2.5, z + 0.3], 0.26, 0.26, PAL.STEEL, 5); G.tube([12.6, -2.5, z + 0.3], [11.6, -2.5, z + 0.3], 0.34, 0.34, PAL.BLACK, 5); // charging handle
  // barrel: support, jacket with cooling rings, bare barrel, muzzle
  G.tube([15.5, 0, z], [17.2, 0, z], 1.15, 1.0, PAL.GUN, 8);
  G.tube([17.2, 0, z], [22.6, 0, z], 0.86, 0.86, PAL.STEEL, 8);
  for (let i = 0; i < 6; i++) G.tube([17.6 + i * 0.85, 0, z], [17.95 + i * 0.85, 0, z], 1.02, 1.02, PAL.BLACK, 8);
  G.tube([22.6, 0, z], [26.4, 0, z], 0.55, 0.5, PAL.GUN, 8);
  G.tube([26.4, 0, z], [27.6, 0, z], 0.78, 0.7, PAL.BLACK, 8);
  // shield: two bevelled halves beside the barrel, a visor plate above with the sight slot, edge strip in the team colour
  for (const s of [-1, 1]) G.slab([15.2, 15.9, s * 0.95, s * 5.2, z - 2.6], [14.5, 15.2, s * 0.95, s * 4.5, z + 2.3], PAL.OLIVE);
  G.slab([14.5, 15.2, -4.5, 4.5, z + 2.3], [14.0, 14.6, -3.6, 3.6, z + 3.9], PAL.OLIVE_L);
  G.box(14.25, 0, 0.75, 2.2, z + 2.75, 0.55, PAL.BLACK);
  for (const s of [-1, 1]) G.box(14.85, s * 4.95, 0.9, 0.5, z - 2.4, 4.6, sh.C);
  // belt box on the left with the belt climbing into the feed, spent cases on the ground on the right
  G.bev(11.2, 3.3, 3.6, 2.3, z - 2.9, 2.7, PAL.OLIVE, 0.2); G.box(11.2, 3.3, 3.8, 2.5, z - 0.35, 0.3, PAL.OLIVE_D);
  for (let i = 0; i < 5; i++) G.tube([10.4 + i * 0.42, 3.1 - i * 0.34, z - 0.1 + i * 0.2], [11.9 + i * 0.1, 3.1 - i * 0.34, z - 0.1 + i * 0.2], 0.2, 0.2, PAL.BRASS, 5);
  G.flush(gunG, mat);
  const C = parts(S);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, d = 1.5 + (i % 4) * 0.9; C.tube([11 + Math.cos(a) * d, -4.5 + Math.sin(a) * d * 0.7, P0 + 0.15], [11 + Math.cos(a) * d + Math.cos(a * 1.7) * 0.9, -4.5 + Math.sin(a) * d * 0.7 + Math.sin(a * 1.7) * 0.9, P0 + 0.15], 0.17, 0.17, PAL.BRASS, 5); }
  C.flush(g, mat);
  if (ghost) return;
  gunG.traverse((o) => { if (o.isMesh) o.castShadow = true; });
}

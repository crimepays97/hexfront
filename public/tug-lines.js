// tug-lines.js - the two light lines of defence of "Tauziehen" towards the middle: rolls of barbed wire across the lane and, behind them, sandbag
// positions with a machine gun. Looks only, nothing here touches the rules; a line the rules do not know is not drawn:
//   b.tug.wire[team]          anything truthy: the wire of that side lies (at rules.wireLine.at from its end, else a little before the middle).
//   a unit with `post: true`  a light machine gun position of its team, drawn where the unit stands (render3d.js leaves its own model out).
//                             When such a unit is gone, its sandbags stay behind, torn open.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { WS, f2w } from './models3d.js';
import { current } from './colors.js';
import { PERF } from './perf.js';
import { seeded } from './tug-look.js';
import { trapX } from './tug-field-map.js';

const COIL = 26, PITCH = 36, SEG = 9; // radius and turn of a roll of wire, pieces per turn

const geoOf = (geo, color) => {
  const g = geo.index ? geo.toNonIndexed() : geo; if (g !== geo) geo.dispose();
  g.deleteAttribute('uv');
  const c = new THREE.Color(color), n = g.getAttribute('position').count, a = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], 3 * i);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
};
// everything here is built round its own foot: x along the lane, y up, z across it (field units)
const at = (g, x, y, z) => g.translate(x * WS, y * WS, z * WS);
const box = (w, h, d, x, y, z, color) => at(geoOf(new THREE.BoxGeometry(w * WS, h * WS, d * WS), color), x, y, z);
const rod = (r, len, color) => geoOf(new THREE.CylinderGeometry(r * WS, r * WS, len * WS, 5), color);
const bag = (x, y, z, turn, color) => at(geoOf(new THREE.DodecahedronGeometry(13 * WS, 0).scale(0.95, 0.62, 1.45).rotateY(turn), color), x, y, z);
const SACK = ['#b9a070', '#a98f60', '#c6ae7e'];

/** One roll of wire across the lane, len long, with its barbs and the pickets that hold it. */
function wireGeo(len) {
  const r = seeded(41), turns = Math.round(len / PITCH), pts = [];
  for (let i = 0; i <= turns * SEG; i++) {
    const a = (i / SEG) * Math.PI * 2, z = (i / (turns * SEG)) * len - len / 2, wide = COIL * (0.88 + r() * 0.22);
    pts.push(new THREE.Vector3(Math.cos(a) * wide * WS, (COIL + Math.sin(a) * wide) * WS, (z + Math.cos(a) * 9) * WS));
  }
  const path = new THREE.CatmullRomCurve3(pts), parts = [geoOf(new THREE.TubeGeometry(path, turns * (PERF.on ? 6 : SEG), 1.7 * WS, 3), '#6f6a62')];
  const p = new THREE.Vector3();
  for (let i = 0; i < turns * (PERF.on ? 1 : 3); i++) {
    path.getPoint((i + 0.5) / (turns * (PERF.on ? 1 : 3)), p);
    parts.push(geoOf(new THREE.OctahedronGeometry(3.6 * WS), i % 3 ? '#3b3834' : '#8a5a36').translate(p.x, p.y, p.z));
  }
  for (let z = -len / 2; z <= len / 2 + 1; z += len / Math.round(len / 150)) {
    for (const s of [-1, 1]) parts.push(at(rod(2.6, 78, '#4c3a26').rotateZ(s * 0.62), 0, 28, z));
    parts.push(at(rod(2, 62, '#4c3a26'), 0, 31, z));
  }
  return parts;
}

/** A sandbag position that fires towards +x. torn: what is left of it. */
function nestGeo(torn) {
  const r = seeded(torn ? 8 : 3), parts = [];
  for (let row = 0; row < (torn ? 2 : 3); row++) for (let k = -5; k <= 5; k++) {
    const a = (k + (row % 2) * 0.5) * 0.3;
    if (Math.abs(a) > 1.55 || (torn && r() < (row ? 0.65 : 0.25))) continue;
    parts.push(bag(Math.cos(a) * 52 + (torn ? (r() - 0.5) * 30 : 0), 8 + row * 15, Math.sin(a) * 60 + (torn ? (r() - 0.5) * 24 : 0), a + (torn ? r() - 0.5 : 0), SACK[(k + row + 9) % 3]));
  }
  if (torn) {
    for (let i = 0; i < 9; i++) parts.push(bag((r() - 0.3) * 110, 4, (r() - 0.5) * 130, r() * 6, '#8d7650'));
    parts.push(at(rod(3, 62, '#2c2a26').rotateZ(1.3).rotateY(0.8), 8, 6, 14), box(20, 9, 14, -18, 5, -26, '#3f4730'));
    return parts;
  }
  // the gun on its tripod, the barrel through the gap, a small shield, ammunition
  for (const [x, z, lean] of [[22, -12, -0.45], [22, 12, 0.45], [6, 0, 0]]) parts.push(at(rod(2.4, 34, '#2c2a26').rotateX(lean).rotateZ(lean ? 0 : -0.5), x, 16, z));
  parts.push(box(30, 11, 9, 24, 38, 0, '#35342f'), at(rod(2.8, 46, '#22211e').rotateZ(Math.PI / 2), 60, 40, 0), at(rod(4.2, 9, '#22211e').rotateZ(Math.PI / 2), 82, 40, 0));
  for (const s of [-1, 1]) parts.push(box(4, 24, 17, 42, 40, s * 15, '#4d5236'));
  parts.push(box(22, 15, 14, 14, 9, -34, '#4d5236'), box(22, 13, 14, 20, 8, -52, '#565c3c'), box(9, 3, 9, 14, 18, -34, '#c9a23a'));
  // the man behind it
  parts.push(box(17, 26, 27, -4, 27, 0, '#57603f'), box(26, 11, 11, 8, 34, -10, '#57603f'), box(26, 11, 11, 8, 34, 10, '#57603f'));
  parts.push(box(30, 12, 12, -18, 9, -9, '#46492f'), box(30, 12, 12, -16, 9, 10, '#46492f'), at(geoOf(new THREE.SphereGeometry(9 * WS, 8, 6), '#c59a72'), -1, 49, 0));
  return parts;
}

/** rules: tugRules(v2); w, ch: the lane; me: the seat of this browser. */
export function createLines(rules, w, ch, me = 0) {
  const group = new THREE.Group(), geos = [], mats = [];
  const keep = (list, x) => { list.push(x); return x; };
  const solid = keep(mats, new THREE.MeshLambertMaterial({ vertexColors: true }));
  const teamMat = [0, 1].map((t) => keep(mats, new THREE.MeshLambertMaterial({ color: t === me ? current.own : current.enemy, side: THREE.DoubleSide })));
  const merged = (parts) => { const g = keep(geos, mergeGeometries(parts)); for (const p of parts) p.dispose(); const m = new THREE.Mesh(g, solid); m.castShadow = !PERF.on; m.receiveShadow = true; return m; };
  const long = w > 4000;
  const wireAt = rules.wireLine?.at ?? Math.round(w * 0.475);
  const wires = long ? [0, 1].map((team) => {
    const m = merged(wireGeo(ch - 40)); m.position.copy(f2w(trapX(wireAt, team, w), ch / 2, 0)); m.visible = false; group.add(m); return m;
  }) : [];
  // the two shapes of a position, shared by all of them
  let whole = null, torn = null;
  const shape = (broken) => broken ? (torn ??= merged(nestGeo(true))) : (whole ??= merged(nestGeo(false)));
  const flag = keep(geos, new THREE.BoxGeometry(30 * WS, 18 * WS, 2 * WS)), cap = keep(geos, new THREE.SphereGeometry(11 * WS, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2)), mast = keep(geos, geoOf(new THREE.CylinderGeometry(2 * WS, 2 * WS, 96 * WS, 5), '#2c2a26'));
  const posts = new Map(); // unit id -> its picture
  const piece = (geo, mat, x, y, z, into) => { const m = new THREE.Mesh(geo, mat); m.position.set(x * WS, y * WS, z * WS); into.add(m); return m; };
  function build(u) {
    const g = new THREE.Group(), up = new THREE.Group(), down = shape(true).clone(), body = shape(false).clone();
    up.add(body);
    piece(cap, teamMat[u.team], -1, 50, 0, up); piece(mast, solid, -46, 48, 40, up); piece(flag, teamMat[u.team], -30, 86, 40, up);
    down.visible = false;
    g.add(up, down); g.rotation.y = u.team ? Math.PI : 0; group.add(g);
    return { g, up, down };
  }
  let last = -1, seen = 0;
  const clear = () => { for (const p of posts.values()) group.remove(p.g); posts.clear(); };
  return {
    group,
    frame(b) {
      const tick = b?.tick ?? 0;
      if (tick < last || !b) clear(); // a new match
      last = tick;
      wires.forEach((m, team) => { m.visible = !!b?.tug?.wire?.[team]; });
      seen++;
      for (const u of b?.units ?? []) {
        if (!u.post || u.dead) continue;
        let p = posts.get(u.id);
        if (!p) { p = build(u); posts.set(u.id, p); }
        p.g.position.copy(f2w(u.x, u.y, 0)); p.seen = seen;
        p.up.visible = true; p.down.visible = false;
      }
      for (const p of posts.values()) if (p.seen !== seen) { p.up.visible = false; p.down.visible = true; }
    },
    dispose() {
      clear();
      for (const x of [...geos, ...mats]) x.dispose();
      group.clear();
    },
  };
}

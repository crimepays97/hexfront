// tug-lines.js - the barbed wire of "Tauziehen": rolls of wire across the lane of each side, towards the middle. Looks only, nothing here touches
// the rules:  rules.wire = { at, half }  the wire lies this far from its side's end and slows who walks through, `half` wide to both sides.
// The sandbag MG positions of the same line are real units of the game and are drawn like every MG nest (models3d.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { WS, f2w } from './models3d.js';
import { current } from './colors.js';
import { PERF } from './perf.js';
import { seeded } from './tug-look.js';
import { trapX } from './tug-field-map.js';

const COIL = 27, PITCH = 38, SEG = 9; // radius and turn of a roll of wire, pieces per turn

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
const rod = (r, len, color) => geoOf(new THREE.CylinderGeometry(r * WS, r * WS, len * WS, 5), color);

/** One roll of wire across the lane, len long, with its barbs and the pickets that hold it. */
function wireGeo(len) {
  const r = seeded(41), turns = Math.round(len / PITCH), pts = [];
  for (let i = 0; i <= turns * SEG; i++) {
    const a = (i / SEG) * Math.PI * 2, z = (i / (turns * SEG)) * len - len / 2, wide = COIL * (0.88 + r() * 0.22);
    pts.push(new THREE.Vector3(Math.cos(a) * wide * WS, (COIL + Math.sin(a) * wide) * WS, (z + Math.cos(a) * 9) * WS));
  }
  const path = new THREE.CatmullRomCurve3(pts), parts = [geoOf(new THREE.TubeGeometry(path, turns * (PERF.on ? 6 : SEG), 2.4 * WS, 4), '#4a453e')];
  const p = new THREE.Vector3();
  for (let i = 0; i < turns * (PERF.on ? 1 : 3); i++) {
    path.getPoint((i + 0.5) / (turns * (PERF.on ? 1 : 3)), p);
    parts.push(geoOf(new THREE.OctahedronGeometry(4.8 * WS), i % 3 ? '#2b2824' : '#a05a2c').translate(p.x, p.y, p.z));
  }
  for (let z = -len / 2; z <= len / 2 + 1; z += len / Math.round(len / 150)) {
    for (const s of [-1, 1]) parts.push(at(rod(2.6, 78, '#4c3a26').rotateZ(s * 0.62), 0, 28, z));
    parts.push(at(rod(2, 62, '#4c3a26'), 0, 31, z));
  }
  return parts;
}

/** rules: tugRules(v2); w, ch: the lane; me: the seat of this browser. */
export function createLines(rules, w, ch, me = 0) {
  const group = new THREE.Group(), geos = [], mats = [];
  const keep = (list, x) => { list.push(x); return x; };
  const solid = keep(mats, new THREE.MeshLambertMaterial({ vertexColors: true }));
  const teamMat = [0, 1].map((t) => keep(mats, new THREE.MeshLambertMaterial({ color: t === me ? current.own : current.enemy, side: THREE.DoubleSide })));
  const merged = (parts) => { const g = keep(geos, mergeGeometries(parts)); for (const p of parts) p.dispose(); const m = new THREE.Mesh(g, solid); m.castShadow = !PERF.on; m.receiveShadow = true; return m; };
  // two rolls side by side fill the strip that slows; pennants in the team colour say whose it is
  const pennant = keep(geos, new THREE.BoxGeometry(30 * WS, 19 * WS, 2 * WS)), stake = keep(geos, geoOf(new THREE.CylinderGeometry(2.6 * WS, 2.6 * WS, 104 * WS, 5), '#2c2a26'));
  const wires = rules.wire ? [0, 1].map((team) => {
    const g = new THREE.Group(), roll = merged(wireGeo(ch - 40)), side = rules.wire.half * 0.55 * WS;
    for (const s of [-1, 1]) { const m = s < 0 ? roll : roll.clone(); m.position.x = s * side; g.add(m); }
    for (let z = -ch / 2 + 30; z <= ch / 2 - 30; z += (ch - 60) / 4) {
      const post = new THREE.Mesh(stake, solid), flag = new THREE.Mesh(pennant, teamMat[team]);
      post.position.set(0, 52 * WS, z * WS); flag.position.set((team ? -16 : 16) * WS, 94 * WS, z * WS); g.add(post, flag);
    }
    g.position.copy(f2w(trapX(rules.wire.at, team, w), ch / 2, 0)); g.visible = false; group.add(g); return g;
  }) : [];
  return {
    group,
    frame(b) { for (const m of wires) m.visible = !!b?.tug; },
    dispose() {
      for (const x of [...geos, ...mats]) x.dispose();
      group.clear();
    },
  };
}

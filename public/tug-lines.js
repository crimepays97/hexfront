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
import { DAY_AIR } from './day-cycle.js';

const COIL = 27, PITCH = 38, SEG = 9; // radius and turn of a roll of wire, pieces per turn
const SWITCH = 1; // seconds to pull the wire out or to take it away again
const clamp = (x) => Math.min(1, Math.max(0, x));
const pop = (p) => (p >= 1 ? 1 : 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2); // jumps a little too far, then settles
/** Does this side's wire stand? Tolerant: no entry = it stands, a bare boolean counts too. */
export const wireUp = (b, team) => { const w = b?.tug?.fence?.[team]; return typeof w === 'boolean' ? w : w?.up !== false; };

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
  // the dust of switching: a few puffs per side, built once and only moved afterwards (none in PERF mode)
  const puff = PERF.on || !rules.wire ? null : keep(geos, new THREE.IcosahedronGeometry(30 * WS, 1));
  const len = ch - 40;
  const wires = rules.wire ? [0, 1].map((team) => {
    const g = new THREE.Group(), roll = merged(wireGeo(len)), side = rules.wire.half * 0.55 * WS;
    const rolls = [-1, 1].map((s) => { const m = s < 0 ? roll : roll.clone(); m.position.x = s * side; g.add(m); return m; });
    const posts = [];
    for (let z = -ch / 2 + 30; z <= ch / 2 - 30; z += (ch - 60) / 4) {
      const post = new THREE.Mesh(stake, solid), flag = new THREE.Mesh(pennant, teamMat[team]);
      post.position.set(0, 52 * WS, z * WS); flag.position.set((team ? -16 : 16) * WS, 94 * WS, z * WS); g.add(post, flag);
      posts.push({ post, flag });
    }
    let dust = null;
    if (puff) {
      const mat = keep(mats, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }));
      dust = { mat, list: [0, 1, 2, 3, 4].map(() => { const m = new THREE.Mesh(puff, mat); m.visible = false; g.add(m); return m; }) };
    }
    g.position.copy(f2w(trapX(rules.wire.at, team, w), ch / 2, 0)); g.visible = false; group.add(g);
    return { g, rolls, posts, dust, k: -1 }; // k: 0 gone .. 1 stands; -1 not seen yet
  }) : [];
  /** The picture of one side at k: the rolls are pulled out from one end, the pickets jump up behind the running end. */
  function draw({ g, rolls, posts, dust }, k, moving) {
    g.visible = k > 0;
    const pulled = clamp(k / 0.85), out = pulled * pulled * (3 - 2 * pulled);
    for (const m of rolls) { m.scale.z = Math.max(0.02, out); m.position.z = -(1 - out) * len / 2 * WS; }
    posts.forEach(({ post, flag }, i) => {
      const p = clamp((k - 0.05 - i * 0.17) / 0.27), h = Math.max(0.01, pop(p));
      post.visible = flag.visible = p > 0;
      post.scale.y = h; post.position.y = 52 * WS * h;
      flag.position.y = 94 * WS * h; flag.scale.setScalar(Math.max(0.01, pop(clamp(p * 1.6 - 0.6))));
    });
    if (!dust) return;
    const show = moving && k > 0 && k < 1, a = DAY_AIR.value;
    if (show) { dust.mat.opacity = 0.42 * Math.sin(Math.PI * k); dust.mat.color.setRGB(0.36 * a.x, 0.24 * a.y, 0.12 * a.z); }
    dust.list.forEach((m, i) => {
      m.visible = show;
      if (!show) return;
      const age = (k * 3 + i * 0.2) % 1, size = 0.5 + age * 1.1;
      m.position.set((i % 2 ? 1 : -1) * (18 + i * 9) * WS, (10 + age * 45) * WS, Math.max(-len / 2, -len / 2 + len * out - i * 55 - age * 40) * WS);
      m.scale.set(size, size * 0.65, size);
    });
  }
  let tick = -1;
  return {
    group,
    frame(b, dt = 0) {
      if (!b?.tug) { tick = -1; for (const s of wires) { s.g.visible = false; s.k = -1; } return; }
      const fresh = b.tick < tick - 120; // the clock jumped back: a new match in the same scene
      tick = b.tick ?? 0;
      wires.forEach((s, team) => {
        const to = wireUp(b, team) ? 1 : 0, first = fresh || s.k < 0;
        if (!first && s.k === to) return;
        s.k = first ? to : to ? Math.min(1, s.k + dt / SWITCH) : Math.max(0, s.k - dt / SWITCH);
        draw(s, s.k, !first);
      });
    },
    dispose() {
      for (const x of [...geos, ...mats]) x.dispose();
      group.clear();
    },
  };
}

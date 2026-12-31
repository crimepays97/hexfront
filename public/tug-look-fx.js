// tug-look-fx.js - what tug-scene.js paints itself: the evening light, the marks on the lane, the fire trenches, the battle (front, team lights, bursts) and the fortress. Looks only.
// Shapes, textures and materials are made once per match and freed by dispose(); nothing is made anew between two pictures.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { WS, f2w } from './models3d.js';
import { terrainH } from './terrain.js';
import { DAY_AIR } from './day-cycle.js';
import { createCombo } from './tug-combo.js';
import { createUnitHover } from './tug-unit-hover.js';
import { createTugEvent } from './tug-event.js';
import { flameFire } from './flame-kit.js';
import { current } from './colors.js';
import { HB, UNITS } from './sim.js';
import { TUG } from './tug-cards.js';
import { PERF, FLOOR_GLOW, BLOOD } from './perf.js';
import { createScorches, laneMarks, seeded, trenchPhase } from './tug-look.js';

// ----- the light: the sun a little lower and warmer than in the field view, weaker than a sunset, so that both team colours stay clear -----
const SUN = { color: 0xffdca6, strength: 3.7, dir: new THREE.Vector3(-0.72, 0.66, -0.3).normalize() };
const SKY = { color: 0xffeccc, ground: 0xa88a5e, strength: 1.2 }; // the warm sky of the field view: the sand keeps its gold
const HAZE = 0xdcc096;

export function createEveningLight() {
  let was = null;
  return {
    on(scene) {
      if (was) return;
      const sun = scene.children.find((o) => o.isDirectionalLight), hemi = scene.children.find((o) => o.isHemisphereLight);
      if (!sun || !hemi) return;
      was = { scene, sun, hemi, before: scene.onBeforeRender, sunColor: sun.color.clone(), sunI: sun.intensity, sky: hemi.color.clone(), ground: hemi.groundColor.clone(), hemiI: hemi.intensity };
      scene.onBeforeRender = () => { // after the renderer has set its own light for this picture
        sun.color.set(SUN.color); sun.intensity = SUN.strength;
        const far = sun.position.distanceTo(sun.target.position);
        sun.position.copy(sun.target.position).addScaledVector(SUN.dir, far); sun.updateMatrixWorld();
        hemi.color.set(SKY.color); hemi.groundColor.set(SKY.ground); hemi.intensity = SKY.strength;
      };
    },
    /** After the map has set its haze for this picture: warmer, and it begins just behind the lane. dist: of the camera. */
    haze(scene, dist) {
      if (!scene.fog) return;
      scene.fog.color.set(HAZE); scene.background?.isColor && scene.background.set(HAZE);
      scene.fog.near = dist * 1.2; scene.fog.far = dist * 2.6; // depth from haze far behind, never over the lane
    },
    off() {
      if (!was) return;
      const { scene, sun, hemi } = was;
      scene.onBeforeRender = was.before;
      sun.color.copy(was.sunColor); sun.intensity = was.sunI; hemi.color.copy(was.sky); hemi.groundColor.copy(was.ground); hemi.intensity = was.hemiI;
      was = null;
    },
  };
}

// ----- painted pictures -----
function paint(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
/** A soft ragged blot: many small round dabs, thinner towards the rim. No closed line anywhere. */
function blot(g, n, cx, cy, rad, rgb, alpha, seed, dab = 0.34) {
  const r = seeded(seed);
  for (let i = 0; i < n; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * rad * (1 - dab), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d, s = rad * dab * (0.6 + r() * 0.6);
    const gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, `rgba(${rgb},${alpha})`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(x - s, y - s, 2 * s, 2 * s);
  }
}
const craterTex = () => paint(128, 128, (g) => {
  blot(g, 26, 58, 58, 58, '206,172,122', 0.35, 3); // thrown earth, lighter, towards the light
  blot(g, 44, 66, 66, 46, '96,66,40', 0.3, 5); // the dent, earth coloured
  blot(g, 20, 70, 70, 28, '70,46,28', 0.26, 9);
});
const scorchTex = () => paint(128, 128, (g) => {
  blot(g, 60, 64, 64, 62, '74,48,28', 0.22, 11);
  blot(g, 24, 64, 64, 36, '48,32,22', 0.22, 13);
});
const smokeTex = () => paint(64, 64, (g) => blot(g, 34, 32, 32, 31, '255,255,255', 0.42, 17, 0.5));
/** The light of a burning strip: full over its whole area, fading only just inside its rim, so that it shows exactly where the fire hurts. */
const glowTex = () => paint(64, 256, (g, w, h) => {
  g.fillStyle = 'rgba(255,128,34,0.75)'; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'destination-in';
  for (const [x1, y1, edge] of [[w, 0, 0.14], [0, h, 0.035]]) {
    const gr = g.createLinearGradient(0, 0, x1, y1); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(edge, '#000'); gr.addColorStop(1 - edge, '#000'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }
});
/** One painted tongue of fire, for the performance mode (it has no particle flames). */
const tongueTex = () => paint(64, 128, (g, w, h) => {
  for (const [rad, rgb] of [[1, '226,70,10'], [0.7, '255,150,26'], [0.4, '255,232,130']]) {
    g.fillStyle = `rgb(${rgb})`; g.beginPath(); g.moveTo(w / 2 + 6 * rad, h * (1 - 0.96 * rad));
    g.bezierCurveTo(w / 2 + 4, h * 0.5, w / 2 + 30 * rad, h * 0.66, w / 2 + 28 * rad, h - 18 * rad);
    g.bezierCurveTo(w / 2 + 24 * rad, h + 2, w / 2 - 24 * rad, h + 2, w / 2 - 28 * rad, h - 18 * rad);
    g.bezierCurveTo(w / 2 - 30 * rad, h * 0.62, w / 2 - 6, h * 0.55, w / 2 + 6 * rad, h * (1 - 0.96 * rad));
    g.fill();
  }
});
/** A flat square lying on the ground, side 1. */
const tile = () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

/** One picture many times over, each copy with its own strength (one draw call). */
function copies(geo, map, max, material = THREE.MeshLambertMaterial, more = {}) {
  const fade = new THREE.InstancedBufferAttribute(new Float32Array(max).fill(1), 1);
  geo.setAttribute('aFade', fade);
  const mat = new material({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, ...more });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = 'attribute float aFade; varying float vFade;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vFade = aFade;');
    sh.fragmentShader = 'varying float vFade;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.a *= vFade;');
  };
  mat.customProgramCacheKey = () => 'tug-copies';
  const mesh = new THREE.InstancedMesh(geo, mat, max);
  mesh.frustumCulled = false; mesh.count = 0; mesh.receiveShadow = material === THREE.MeshLambertMaterial;
  return {
    mesh, fade,
    set(i, at, turn, sx, sz, f = 1) {
      mesh.setMatrixAt(i, M4.compose(at, Q4.setFromAxisAngle(UP, turn), S.set(sx, 1, sz)));
      fade.array[i] = f;
    },
    done(n) { mesh.count = n; mesh.instanceMatrix.needsUpdate = true; fade.needsUpdate = true; },
  };
}

// ----- the lane: a few faint craters, pebbles and the scorch marks of the fallen (the tracks are in tug-marks.js) -----
export function createLane(w, ch) {
  const group = new THREE.Group(), textures = [craterTex(), scorchTex()], [crater, scorch] = textures;
  const { craters, pebbles } = laneMarks(w, ch);
  const holes = copies(tile(), crater, craters.length, THREE.MeshLambertMaterial, { opacity: 0.4 }); // only a hint, no blotches under the troops
  craters.forEach(([x, y, size], i) => holes.set(i, f2w(x, y, 2.5), (i % 5) * 0.25 - 0.5, size * WS, size * 0.85 * WS));
  holes.done(craters.length); holes.mesh.renderOrder = 2; group.add(holes.mesh);
  const stone = new THREE.DodecahedronGeometry(1, 0), stoneMat = new THREE.MeshLambertMaterial({ color: 0xa4835c });
  const stones = new THREE.InstancedMesh(stone, stoneMat, pebbles.length);
  pebbles.forEach(([x, y, rad, turn], i) => stones.setMatrixAt(i, M4.compose(f2w(x, y, 2), Q4.setFromAxisAngle(UP, turn), S.set(rad * WS, rad * 0.6 * WS, rad * 0.8 * WS))));
  stones.receiveShadow = true; stones.visible = !PERF.on; group.add(stones);
  const marks = copies(tile(), scorch, 40), fallen = createScorches(40);
  marks.mesh.renderOrder = 3; group.add(marks.mesh);
  let drawn = -1e9; // the tick the marks were last painted at
  return {
    group,
    frame(b) {
      if (!b) return;
      const changed = fallen.read(b);
      if (!changed && Math.abs(b.tick - drawn) < 30) return; // fading is slow: twice a second of the match is enough
      drawn = b.tick;
      const list = fallen.list;
      list.forEach((m, i) => marks.set(i, f2w(m.x, m.y, 3), m.turn, m.size * WS, m.size * WS, fallen.strength(m, b.tick)));
      marks.done(list.length);
    },
    dispose() {
      for (const g of [holes.mesh.geometry, stone, marks.mesh.geometry]) g.dispose();
      for (const m of [holes.mesh.material, stoneMat, marks.mesh.material]) m.dispose();
      for (const t of textures) t.dispose();
      holes.mesh.dispose(); stones.dispose(); marks.mesh.dispose();
    },
  };
}

// ----- the fire trenches: per side three dug channels across the lane, a tank behind it feeds them -----
// Without a word: oil stands in the channels as far as the tank has filled them (and the gauge on it rises), full with pilot flames = ready, ablaze = burning.
const SMOKE = 13; // puffs per side
const PILOT = { rate: 16 }, BLAZE = { rate: 17 }, DAY_WHITE = new THREE.Color(1, 1, 1);
function painted(geo, color) {
  const g = geo.index ? geo.toNonIndexed() : geo, c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv');
  if (g !== geo) geo.dispose();
  return g;
}
const merge = (parts) => { const g = mergeGeometries(parts); for (const p of parts) p.dispose(); return g; };
const box = (w, h, d, x, y, z, color) => painted(new THREE.BoxGeometry(w * WS, h * WS, d * WS).translate(x * WS, y * WS, z * WS), color);
const roll = (rad, len, x, y, z, color, sides = 14) => painted(new THREE.CylinderGeometry(rad * WS, rad * WS, len * WS, sides).rotateZ(Math.PI / 2).translate(x * WS, y * WS, z * WS), color);
const post = (rad, h, x, z, color) => painted(new THREE.CylinderGeometry(rad * WS, rad * WS, h * WS, 8).translate(x * WS, (h / 2) * WS, z * WS), color);

export function createTrenches(rules, me = 0) {
  const group = new THREE.Group();
  if (!rules) return { group, frame() {}, dispose() {} };
  const { half, y0, y1, tankY } = rules, len = y1 - y0, lines = [-0.84 * half, 0, 0.84 * half]; // the outer flames reach the edge of the strip that burns
  const solid = new THREE.MeshLambertMaterial({ vertexColors: true }), oil = new THREE.MeshPhongMaterial({ color: 0x4a2c14, specular: 0xd9a564, shininess: 70, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const bedTex = paint(64, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(110,78,48,0)'); gr.addColorStop(0.25, 'rgba(110,78,48,0.5)'); gr.addColorStop(0.5, 'rgba(78,52,30,0.72)'); gr.addColorStop(0.75, 'rgba(110,78,48,0.5)'); gr.addColorStop(1, 'rgba(110,78,48,0)');
    g.fillStyle = gr; g.fillRect(0, 6, w, h - 12);
    const r = seeded(41); g.fillStyle = 'rgba(46,30,18,0.35)'; for (let i = 0; i < 60; i++) g.fillRect(8 + r() * (w - 20), r() * h, 3 + r() * 5, 3 + r() * 5);
  });
  const smoke = smokeTex(), glow = glowTex(), tongue = tongueTex();
  // the shapes both sides share: channel beds, the spoil thrown up beside them, the oil (from y0 on, so that it can rise)
  const bedGeo = merge(lines.map((dx) => new THREE.PlaneGeometry(118 * WS, (len + 30) * WS).rotateX(-Math.PI / 2).translate(dx * WS, 0, (len / 2) * WS)));
  const oilGeo = merge(lines.map((dx) => new THREE.PlaneGeometry(30 * WS, len * WS).rotateX(-Math.PI / 2).translate(dx * WS, 0, (len / 2) * WS)));
  const r = seeded(53), clumps = [];
  for (const dx of lines) for (const s of [-1, 1]) for (let y = 0; y <= len; y += 34) {
    if (r() < 0.18) continue; // trodden down here and there
    const k = 6 + r() * 8;
    clumps.push(painted(new THREE.DodecahedronGeometry(1, 0).scale(k * WS, k * 0.62 * WS, k * 1.4 * WS).rotateY(r() - 0.5).translate((dx + s * (32 + r() * 14)) * WS, 2 * WS, (y + r() * 14) * WS), r() < 0.5 ? 0xb08a5c : 0x93704a));
  }
  const spoilGeo = merge(clumps);
  // the tank stands behind the back edge of the lane and its pipes lie flat in the ground, so that no vehicle drives through them
  const tankAt = tankY - 300; // far enough back that the control of the match (at tankY) does not cover it
  // the tank: a lying drum on two cradles, the pipe along the head of the channels
  const drum = [roll(40, 200, 0, 46, 0, 0x6f7268), roll(43, 12, -100, 46, 0, 0x4a4c44), roll(43, 12, 100, 46, 0, 0x4a4c44), box(22, 20, 78, -60, 10, 0, 0x4a3f30), box(22, 20, 78, 60, 10, 0, 0x4a3f30), post(12, 96, 34, 0, 0x4a4c44)];
  const pipe = [roll(6, 2 * lines[2] + 40,0, 1, y0 - tankAt - 18, 0x3d3a32, 8), box(14, 6, y0 - tankAt - 40, 0, 1, (y0 - tankAt) / 2, 0x3d3a32)];
  const tankGeo = merge([...drum, ...pipe]);
  // the gauge lies on top of the drum and fills from the left (in front of the tank the control of the match covers it); the lamp sits at the right end
  const gaugeBack = box(176, 10, 34, 0, 0, 0, 0x221d17), gaugeGeo = new THREE.BoxGeometry(164 * WS, 8 * WS, 24 * WS).translate(82 * WS, 0, 0), lampGeo = new THREE.SphereGeometry(17 * WS, 10, 8);
  const bedMat = new THREE.MeshLambertMaterial({ map: bedTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const glowGeo = tile(), own = [], burnOil = new THREE.MeshBasicMaterial({ color: 0xff8a1e, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const fires = []; for (const [i, dx] of lines.entries()) for (let y = y0 + 20 + i * 30; y < y1; y += 95) fires.push([dx, y]);
  const sides = [0, 1].map((team) => {
    const x = rules.x[team], g = new THREE.Group(), color = team === me ? current.own : current.enemy;
    const mesh = (geo, mat, at, order = 0) => { const m = new THREE.Mesh(geo, mat); m.position.copy(at); m.renderOrder = order; m.receiveShadow = true; g.add(m); return m; };
    mesh(bedGeo, bedMat, f2w(x, y0, 2.6), 2);
    const liquid = mesh(oilGeo, oil, f2w(x, y0, 3.6), 3);
    mesh(spoilGeo, solid, f2w(x, y0, 0)).castShadow = true;
    mesh(tankGeo, solid, f2w(x, tankAt, 0)).castShadow = true;
    // the team colour only as a small mark: a band round the drum and two stakes at the near end
    const mark = new THREE.MeshLambertMaterial({ color });
    const marks = merge([roll(42, 34, -40, 46, 0, 0xffffff), ...[-1, 1].flatMap((s) => [post(5, 56, s * half, y1 + 20 - tankAt, 0xffffff), box(30, 20, 8, s * half + 12, 52, y1 + 20 - tankAt, 0xffffff)])]);
    mesh(marks, mark, f2w(x, tankAt, 0)).castShadow = true;
    mesh(gaugeBack, solid, f2w(x, tankAt + 8, 90));
    const fillMat = new THREE.MeshBasicMaterial({ color: 0xffa62b }), fill = mesh(gaugeGeo, fillMat, f2w(x - 82, tankAt + 8, 97));
    const lampMat = new THREE.MeshBasicMaterial({ color: 0x3a130c }), lamp = mesh(lampGeo, lampMat, f2w(x + 116, tankAt, 92));
    const glowMat = new THREE.MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 });
    const shine = mesh(glowGeo, glowMat, f2w(x, (y0 + y1) / 2, 5), 4); shine.scale.set(2 * half * WS, 1, len * WS); shine.visible = false; shine.receiveShadow = false;
    const puffs = copies(new THREE.PlaneGeometry(1, 1), smoke, SMOKE, THREE.MeshBasicMaterial, { polygonOffset: false });
    puffs.mesh.renderOrder = 7; puffs.mesh.visible = false; g.add(puffs.mesh);
    own.push(marks, mark, fillMat, lampMat, glowMat, puffs.mesh.geometry, puffs.mesh.material);
    // performance mode: painted tongues instead of the particle flames, one draw call
    const tongues = copies(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), tongue, fires.length, THREE.MeshBasicMaterial, { polygonOffset: false });
    tongues.mesh.renderOrder = 6; tongues.mesh.visible = false; g.add(tongues.mesh);
    own.push(tongues.mesh.geometry, tongues.mesh.material);
    group.add(g);
    return { x, liquid, fill, fillMat, lampMat, shine, glowMat, puffs, tongues, state: {}, from: f2w(x, y0, 0), mouths: lines.map((dx) => f2w(x + dx, y0 + 6, 6)) };
  });
  const rnd = seeded(61), seeds = Array.from({ length: SMOKE }, () => [rnd(), rnd(), rnd(), rnd()]);
  const spots = sides.map((s) => fires.map(([dx, y]) => f2w(s.x + dx, y, 8))), face = new THREE.Quaternion(), at = new THREE.Vector3(), one = new THREE.Vector3();
  let clock = 0, step = 1 / 60; // step: of the last picture that ran; the fire goes on burning through a pause
  return {
    group,
    /** camera: the smoke puffs turn towards it. */
    frame(b, dt, camera) {
      if (dt > 0) step = dt;
      clock += step;
      sides.forEach((s, team) => {
        const tick = b?.tick ?? 0, state = b?.tug?.trench?.[team], { phase, fill } = trenchPhase(state, tick, rules, s.state);
        const burning = phase === 'burn', ready = phase === 'ready';
        s.liquid.material = burning ? burnOil : oil; s.liquid.visible = fill > 0.02; s.liquid.scale.z = Math.max(0.02, fill);
        s.fill.scale.x = Math.max(0.03, fill);
        s.fillMat.color.set(ready ? 0xffc23a : burning ? 0xfff0b0 : 0xb0621c).multiplyScalar(DAY_AIR.value.x);
        s.lampMat.color.set(ready ? 0xffd35a : burning ? 0xfff6d0 : 0x4a1a10).multiplyScalar(DAY_AIR.value.x);
        s.shine.visible = burning;
        if (burning) s.glowMat.opacity = ((PERF.on ? 0.95 : 0.6) + 0.1 * Math.sin(clock * 17 + team) + 0.05 * Math.sin(clock * 41)) * DAY_AIR.value.x;
        if (ready && !PERF.on) for (const m of s.mouths) flameFire(m.x, m.y, m.z, 11 * WS, 0.8, step, PILOT); // pilot flames
        if (burning && !PERF.on) for (const p of spots[team]) flameFire(p.x, p.y, p.z, 27 * WS, 1.1, step, BLAZE);
        if (camera && (burning || s.puffs.mesh.visible)) group.getWorldQuaternion(face).invert().multiply(camera.quaternion);
        s.tongues.mesh.visible = burning && PERF.on;
        if (s.tongues.mesh.visible) {
          spots[team].forEach((p, i) => {
            const k = 0.8 + 0.2 * Math.sin(clock * 11 + i * 2.3) + 0.1 * Math.sin(clock * 23 + i);
            s.tongues.mesh.setMatrixAt(i, M4.compose(p, face, one.set(66 * WS, 120 * k * WS, 1)));
          });
          s.tongues.mesh.material.color.copy(DAY_WHITE).multiplyScalar(DAY_AIR.value.x);
          s.tongues.done(spots[team].length);
        }
        // smoke: dark puffs rise out of the strip while it burns and for a moment after
        // until 0: the trench was never lit, so there is no smoke
        const since = state?.until > 0 ? (tick - (state.until - rules.burn)) / 60 : -1, long = (rules.burn ?? 240) / 60, smoking = !PERF.on && since >= 0 && since < long + 1;
        s.puffs.mesh.visible = smoking;
        if (!smoking) return;
        seeds.forEach(([a, c, d, e], i) => {
          const born = e * 0.8, age = (since - born) % 0.95, alive = since >= born && since - age < long;
          const k = alive ? age / 0.95 : 0, size = (110 + 190 * k) * (0.7 + d * 0.6);
          at.set(s.from.x + ((a - 0.5) * 2 * half + 90 * k) * WS, s.from.y + (90 + 380 * k) * WS, s.from.z + (c * len - 40 * k) * WS);
          s.puffs.mesh.setMatrixAt(i, M4.compose(at, face, one.setScalar(alive ? size * WS : 0)));
          s.puffs.fade.array[i] = alive ? Math.sin(Math.PI * Math.min(1, k * 1.15)) * 0.9 : 0;
        });
        s.puffs.mesh.material.color.setRGB(0.07 * DAY_AIR.value.x, 0.06 * DAY_AIR.value.y, 0.055 * DAY_AIR.value.z);
        s.puffs.done(SMOKE);
      });
    },
    dispose() {
      for (const g of [bedGeo, oilGeo, spoilGeo, tankGeo, gaugeBack, gaugeGeo, lampGeo, glowGeo]) g.dispose();
      for (const m of [solid, oil, burnOil, bedMat, ...own]) m.dispose();
      for (const t of [bedTex, smoke, glow, tongue]) t.dispose();
      for (const s of sides) { s.puffs.mesh.dispose(); s.tongues.mesh.dispose(); }
    },
  };
}

// ----- the battle seen from above: the ground in the colour of its holder with the wandering front, a light under everyone, hits, deaths, smoking wrecks, the burning house -----
// Looks only, everything is read off the match (b) and nothing is written into it.
// the front line: one place along the lane, the middle between the foremost few of both sides, so that no single runner tears it with him; it follows slowly
const LEAD = 3, FOLLOW = 0.6, CREEP = 220; // how many count, how fast it closes in (per second), and its top speed (field units per second)
const LIGHTS = 900, GLOWS = 420, FALLS = 90, HEAVY = 40, DUSTS = 320, WRECKS = 10, HOLES = 30, WRECK_LIFE = 25, FIRE_LIFE = 12;

/** A soft round light, no edge and no ring. */
const discTex = () => paint(96, 96, (g) => {
  const gr = g.createRadialGradient(48, 48, 0, 48, 48, 48);
  gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.8)'); gr.addColorStop(0.72, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 96, 96);
});
/** A point of light. */
const sparkTex = () => paint(64, 64, (g) => {
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
});

const territoryMaterial = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  uniforms: { front: { value: 0 }, size: { value: new THREE.Vector2(1, 1) }, left: { value: new THREE.Color() }, right: { value: new THREE.Color() }, clock: { value: 0 }, air: { value: new THREE.Vector3(1, 1, 1) } },
  vertexShader: 'varying vec2 vAt; void main() { vAt = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform float front; uniform vec2 size; uniform vec3 left, right, air; uniform float clock; varying vec2 vAt;
    void main() {
      float x = vAt.x * size.x, y = (1.0 - vAt.y) * size.y;
      float d = x - front - 7.0 * sin(y / 240.0 + clock * 0.4); // all but straight, a slow breath
      vec3 side = d < 0.0 ? left : right;
      float tint = 0.05 + 0.1 * exp(-abs(d) / 420.0), line = exp(-d * d / 500.0), halo = exp(-abs(d) / 60.0);
      float edge = smoothstep(0.0, 0.07, vAt.y) * smoothstep(0.0, 0.07, 1.0 - vAt.y) * smoothstep(0.0, 260.0, x) * smoothstep(0.0, 260.0, size.x - x);
      vec3 col = mix(mix(side, vec3(1.0, 0.3, 0.0), halo * 0.85), vec3(1.0, 0.8, 0.25), line) * air;
      gl_FragColor = vec4(col, clamp(tint + 0.3 * halo + 0.8 * line, 0.0, 0.95) * edge);
      #include <colorspace_fragment>
    }`,
});

/** The mark of the fallen: a plain white cross with a dark rim, tinted in the team colour. */
function crossTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'); g.lineCap = 'round';
  for (const [width, color] of [[20, '#14100c'], [10, '#ffffff']]) { g.lineWidth = width; g.strokeStyle = color; g.beginPath(); g.moveTo(16, 16); g.lineTo(48, 48); g.moveTo(48, 16); g.lineTo(16, 48); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** me: the seat of this browser. */
export function createBattle(me = 0) {
  const group = new THREE.Group(), colors = [0, 1].map((team) => new THREE.Color(team === me ? current.own : current.enemy));
  const textures = [discTex(), sparkTex(), smokeTex(), craterTex(), crossTex()], [disc, spark, smoke, crater, cross] = textures;
  // the ground: whose side of the front it is
  const land = new THREE.Mesh(tile(), territoryMaterial()); land.renderOrder = 2; land.frustumCulled = false; land.visible = false; group.add(land);
  const uni = land.material.uniforms; uni.left.value.copy(colors[0]); uni.right.value.copy(colors[1]);
  // many small pictures, one draw call each
  const layer = (map, max, order, more, flat = false) => {
    const set = copies(flat ? tile() : new THREE.PlaneGeometry(1, 1), map, max, THREE.MeshBasicMaterial, more);
    for (let i = 0; i < max; i++) set.mesh.setColorAt(i, DAY_WHITE);
    set.mesh.renderOrder = order; group.add(set.mesh);
    return set;
  };
  const lights = layer(disc, LIGHTS, 4, { polygonOffsetFactor: -4, polygonOffsetUnits: -4 }, true);
  const holes = layer(crater, HOLES, 3, {}, true);
  const dust = layer(smoke, DUSTS, 8, { polygonOffset: false });
  const glow = layer(spark, GLOWS, 9, { polygonOffset: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false }); // flashes are wide: the ground must not cut them
  const pool = (n) => ({ list: Array.from({ length: n }, () => ({ age: 1, life: 0 })), at: 0 });
  const marks = layer(cross, FALLS, 10, { polygonOffset: false, depthTest: false, fog: false });
  const flames = pool(GLOWS), puffs = pool(DUSTS), falls = pool(FALLS);
  /** One particle: from where, how fast, how big from a to b, how long, which colour; g: pulls it down; f: strength. */
  const emit = (p, x, y, z, vx, vy, vz, a, b, life, color, g = 0, f = 1) => {
    const o = p.list[p.at]; p.at = (p.at + 1) % p.list.length;
    Object.assign(o, { x, y, z, vx, vy, vz, a, b, life, g, f, age: 0 }); (o.color ??= new THREE.Color()).set(color);
  };
  const rnd = seeded(97), around = (k) => (rnd() - 0.5) * 2 * k;
  const sparks = (x, y, z, n, speed) => { for (let i = 0; i < n; i++) emit(flames, x, y, z, around(speed), speed * (0.6 + rnd()), around(speed), 16, 3, 0.35 + rnd() * 0.35, 0xffc860, 900); };
  /** A man falls, a vehicle goes up, or (big) a shell lands. */
  function burst(x, y, big) {
    if (!big) {
      emit(flames, x, y, 34, 0, 0, 0, 120, 30, 0.22, 0xffdca0);
      for (let i = 0; i < 5; i++) emit(puffs, x + around(20), y + around(20), 16 + rnd() * 20, around(50), 35 + rnd() * 45, around(50), 38, 120, 0.8 + rnd() * 0.5, i % 2 ? 0x9a7b52 : 0x6e563a, 0, 0.8);
      if (!PERF.on) sparks(x, y, 30, 5, 170);
      return;
    }
    emit(flames, x, y, 70, 0, 0, 0, 420, 170, 0.34, 0xfff0c0);
    for (let i = 0; i < 7; i++) emit(flames, x + around(45), y + around(45), 40 + rnd() * 50, around(90), 60 + rnd() * 120, around(90), 100, 220, 0.45 + rnd() * 0.3, i % 2 ? 0xff8a1e : 0xd8480e, 0, 0.9);
    if (PERF.on) return;
    for (let i = 0; i < 5; i++) emit(puffs, x + around(55), y + around(55), 40 + rnd() * 60, around(60), 90 + rnd() * 130, around(60), 110, 300, 0.7 + rnd() * 0.5, 0x241c16, 0, 0.92);
    sparks(x, y, 50, 14, 330);
  }

  /** A hit, in two steps: a small one only glints, a heavy one flashes white, throws sparks and kicks up dust. */
  function hit(u, lost) {
    const heavy = lost >= HEAVY || lost >= 0.25 * u.mh;
    if (!heavy) { if (rnd() < 0.7) emit(flames, u.x + around(14), u.y + around(14), 32 + rnd() * 22, 0, 0, 0, 50, 12, 0.14, 0xffd070); return; }
    emit(flames, u.x, u.y, 46, 0, 0, 0, 90, 30, 0.18, 0xfff4d8, 0, 0.85);
    if (PERF.on) return;
    sparks(u.x, u.y, 42, 5, 190);
    for (let i = 0; i < 2; i++) emit(puffs, u.x + around(16), u.y + around(16), 24, around(60), 50 + rnd() * 40, around(60), 30, 90, 0.5, 0x8a7050, 0, 0.85);
  }
  /** Whoever falls leaves his mark: a cross in the team colour that rises; a man also a dark red burst. */
  function fall(u) {
    const man = u.t === 'sol';
    emit(falls, u.x, u.y, 60, 0, man ? 120 : 160, 0, man ? 46 : 84, man ? 36 : 66, man ? 0.9 : 1.3, colors[u.team], 70, 2.6);
    if (man && BLOOD.on) for (let i = 0; i < 3; i++) emit(puffs, u.x + around(12), u.y + around(12), 30 + rnd() * 16, around(70), 30 + rnd() * 60, around(70), 26, 74, 0.45 + rnd() * 0.25, 0x6e0d08, 220, 0.95);
  }
  /** An emplacement falls (on the roof or a sandbag position): a white flash and its pieces flying. */
  function collapse(u) {
    emit(flames, u.x, u.y, 150, 0, 0, 0, 340, 150, 0.28, 0xfff0d0);
    for (let i = 0; i < (PERF.on ? 5 : 14); i++) emit(puffs, u.x, u.y, 50, around(260), 140 + rnd() * 220, around(260), 34, 26, 0.9 + rnd() * 0.5, i % 2 ? 0x2c241c : 0x9a7b52, 620, 1);
  }

  const seen = new Map(); // id -> hit points at the last picture
  const wrecks = [], pits = [], lead = [new Array(LEAD), new Array(LEAD)];
  let front = null;
  const M = new THREE.Matrix4(), flat = new THREE.Quaternion(), face = new THREE.Quaternion(), at = new THREE.Vector3(), one = new THREE.Vector3(), tint = new THREE.Color();
  let clock = 0, last = -1, origin = f2w(0, 0);
  /** As f2w, written into the one vector: the picture of a full field makes nothing anew. */
  const place = (x, y, z) => at.set(origin.x + x * WS, (z + terrainH(x, y)) * WS, origin.z + y * WS);
  // the numbers of the mass hits and of the damage; a slam throws sparks and dust out of the same pools
  const slam = (x, y, step) => {
    sparks(x, y, 60, 5 + 4 * step, 240 + 60 * step);
    for (let i = 0; i < 3 + 2 * step; i++) emit(puffs, x + around(70), y + around(40), 14, around(150 + 40 * step), 25 + rnd() * 50, around(110), 40, 130 + 25 * step, 0.55 + rnd() * 0.35, i % 2 ? 0x8a7050 : 0x4a3b2a, 0, 0.8);
  };
  let view = null;
  const combo = createCombo(colors, place, slam, me, (x, y, z) => view && place(x, y, z).applyMatrix4(group.matrixWorld).project(view)); group.add(combo.group);
  const hover = createUnitHover(colors, (x, y, z) => place(x, y, z).applyMatrix4(group.matrixWorld).project(view));
  // the supply crate, the assault and the drums; their dust and flashes come out of the pools above
  const event = createTugEvent(colors, me, { place, camera: () => view, project: (x, y, z) => place(x, y, z).applyMatrix4(group.matrixWorld).project(view), glow: (...a) => emit(flames, ...a), dust: (...a) => emit(puffs, ...a) }); group.add(event.group);
  /** A new match in the same scene (the next one against the same person): nothing of the old one stays. */
  function forget() {
    combo.forget(); hover.forget(); event.forget(); seen.clear(); wrecks.length = 0; pits.length = 0; front = null; last = -1;
    for (const p of [flames, puffs, falls]) for (const o of p.list) o.age = o.life;
  }

  function setFront(b, dt, houses) {
    const w = b.w ?? TUG.w, ch = b.ch ?? TUG.ch;
    for (const l of lead) l.fill(-1); // how far the foremost have come from their own end
    for (const u of b.units) {
      if (u.dead || u.born === undefined || UNITS[u.t].air) continue;
      const l = lead[u.team];
      let p = u.team === 0 ? u.x : w - u.x;
      for (let i = 0; i < LEAD; i++) if (p > l[i]) { const q = l[i]; l[i] = p; p = q; }
    }
    const [a, c] = lead.map((l, team) => {
      let n = 0, sum = 0;
      for (const p of l) if (p >= 0) { n++; sum += p; }
      return n ? (team ? w - sum / n : sum / n) : null;
    });
    const lo = (houses[0]?.x ?? TUG.hqX) + 260, hi = (houses[1]?.x ?? w - TUG.hqX) - 260;
    const want = Math.max(lo, Math.min(hi, a !== null && c !== null ? (a + c) / 2 : a !== null ? a + 150 : c !== null ? c - 150 : front ?? w / 2)); // nobody out: it stays
    const step = front === null ? 0 : (want - front) * (1 - Math.exp(-dt * FOLLOW)), most = CREEP * dt;
    front = front === null ? want : front + Math.max(-most, Math.min(most, step));
    uni.front.value = front;
    land.visible = true; land.scale.set(w * WS, 1, ch * WS); land.position.copy(f2w(w / 2, ch / 2, 3.4)); uni.size.value.set(w, ch);
  }

  return {
    group, burst,
    frame(b, dt, camera) {
      if (!b?.tug) return;
      if (b.tick < last) forget();
      origin = f2w(0, 0);
      clock += dt; uni.clock.value = clock; uni.air.value.set(DAY_AIR.value.x, DAY_AIR.value.y, DAY_AIR.value.z);
      const houses = b.tug.hq.map((id) => b.units.find((u) => u.id === id));
      setFront(b, dt, houses);
      // whoever is new dead or newly hurt since the last picture; after a jump in time nothing bursts at once
      const live = last >= 0 && b.tick - last < 120;
      last = b.tick;
      let n = 0;
      for (const u of b.units) {
        const was = seen.get(u.id);
        if (u.born === undefined && !u.roof && u.t !== 'mg') continue; // houses and the like: they show their damage their own way
        if (u.dead) {
          if (live && was > 0) {
            const killed = !(u.die <= (u.deadAt ?? b.tick)); // whose time ran out was not killed
            if (killed) combo.loss(u.team, u.x, u.y, was);
            const big = u.t !== 'sol';
            burst(u.x, u.y, big); fall(u);
            if (killed) combo.kill(1 - u.team, u.x, u.y, b.tick);
            if (u.roof || u.t === 'mg') collapse(u);
            if (big) { wrecks.push({ x: u.x, y: u.y, t: clock, next: 0 }); pits.push({ x: u.x, y: u.y, turn: (u.id % 7) * 0.9 }); }
            if (wrecks.length > WRECKS) wrecks.shift();
            if (pits.length > HOLES) pits.shift();
          }
          seen.set(u.id, 0);
          continue;
        }
        if (live && was !== undefined && u.hp < was - 0.5) { hit(u, was - u.hp); combo.loss(u.team, u.x, u.y, was - u.hp); }
        seen.set(u.id, u.hp);
        if (u.born === undefined || n >= LIGHTS || !FLOOR_GLOW.on) continue; // the option that switches the light on the ground off counts here too
        const air = !!UNITS[u.t].air, size = (HB[u.t] ?? 24) * 5.2 * WS;
        lights.set(n, place(u.x, u.y, 4.6), 0, size, size, air ? 0.4 : 0.82);
        lights.mesh.setColorAt(n, tint.copy(colors[u.team]).multiplyScalar(DAY_AIR.value.x));
        n++;
      }
      lights.done(n); if (lights.mesh.instanceColor) lights.mesh.instanceColor.needsUpdate = true;
      if (seen.size > 2 * b.units.length + 300) { const ids = new Set(b.units.map((u) => u.id)); for (const id of seen.keys()) if (!ids.has(id)) seen.delete(id); }
      pits.forEach((p, i) => holes.set(i, place(p.x, p.y, 3.9), p.turn, 210 * WS, 180 * WS)); holes.done(pits.length);
      // wrecks burn for a while and smoke a while longer
      while (wrecks.length && clock - wrecks[0].t > WRECK_LIFE) wrecks.shift();
      if (!PERF.on) for (const w of wrecks) {
        const age = clock - w.t;
        if (age < FIRE_LIFE && dt > 0) { const p = f2w(w.x, w.y, 26); flameFire(p.x, p.y, p.z, 34 * WS, 1 - age / FIRE_LIFE / 2, dt); }
        if (clock < w.next) continue;
        w.next = clock + 0.44;
        emit(puffs, w.x + around(18), w.y + around(18), 60, 20 + around(14), 120 + rnd() * 50, around(14), 60, 230, 1.3, 0x1e1a17, 0, 0.75 * Math.min(1, 2 * (1 - age / WRECK_LIFE)));
      }
      // the house shows its damage: smoke from 70 %, fire from 45 %, much of it from 20 %
      houses.forEach((u, team) => {
        if (!u) return;
        const share = u.hp / u.mh, spots = [[-70, -55, 118], [60, 70, 104], [104, -30, 66], [-30, 104, 44]], count = share < 0.2 ? 4 : share < 0.45 ? 2 : share < 0.7 ? 1 : 0;
        for (let i = 0; i < count; i++) {
          const [dx, dy, z] = spots[i], x = u.x + (team ? -dx : dx), y = u.y + dy;
          if (share < 0.45 && !PERF.on && dt > 0) { const p = f2w(x, y, z); flameFire(p.x, p.y, p.z, (share < 0.2 ? 24 : 17) * WS, 0.8, dt); }
          if (rnd() < dt * (PERF.on ? 0.75 : 2.5)) emit(puffs, x, y, z + 40, 25 + around(16), 90 + rnd() * 60, around(16), 50, 210, 1.2, 0x221d19, 0, 0.7);
        }
      });
      view = camera;
      combo.frame(b, clock, dt, DAY_AIR.value.x);
      if (view) hover.frame(b);
      event.frame(b, dt, lead);
      // move and draw the particles
      group.getWorldQuaternion(face).invert(); if (camera) face.multiply(camera.quaternion);
      for (const [p, set, lit] of [[flames, glow, true], [puffs, dust, false], [falls, marks, true]]) {
        let m = 0;
        for (const o of p.list) {
          if (o.age >= o.life) continue;
          o.age += dt;
          const k = Math.min(1, o.age / o.life); // f2w: x along the lane, y across, z up
          o.x += o.vx * dt; o.y += o.vz * dt; o.z += o.vy * dt; o.vy -= o.g * dt;
          const size = (o.a + (o.b - o.a) * k) * WS;
          set.mesh.setMatrixAt(m, M.compose(place(o.x, o.y, Math.max(6, o.z)), camera ? face : flat, one.set(size, size, 1)));
          set.fade.array[m] = (1 - k) * o.f * (lit ? 1 : Math.min(1, k * 6));
          set.mesh.setColorAt(m, tint.copy(o.color).multiplyScalar(DAY_AIR.value.x));
          m++;
        }
        set.done(m); set.mesh.instanceColor.needsUpdate = true;
      }
    },
    dispose() {
      combo.dispose(); hover.dispose(); event.dispose();
      for (const o of [land, lights.mesh, holes.mesh, dust.mesh, glow.mesh, marks.mesh]) { o.geometry.dispose(); o.material.dispose(); o.dispose?.(); }
      for (const t of textures) t.dispose();
    },
  };
}

// ----- the head quarters grows into a fortress: four stages, from the second on in one of three directions (b.tug.keep[team] = { level, dir, at, seal, next, stun }) -----
// Without b.tug.keep nothing is built. The weapons on the roof are the real units of the match; what is built here keeps their places free.
const FORT_ROOF = [[10, -34], [22, 0], [-12, 34]]; // where they stand, x towards the enemy (TUG.forts)
const LIFT = { wall: [0, 20, 20, 92, 92], guns: [0, 20, 20, 104, 150], spark: [0, 20, 150, 160, 230] }; // how far the life bar moves up
const REACH = { wall: 700, spark: [0, 0, 0, 850, 1100] };

/** me: the seat of this browser; base: per team { hw, hh, top } of the house; burst(x, y, big): an explosion of createBattle. */
export function createKeeps(me, base, burst) {
  const group = new THREE.Group(), own = [new THREE.Group(), new THREE.Group()];
  group.add(...own);
  const lam = (color) => new THREE.MeshLambertMaterial({ color }), lit = (color, opacity = 0.9) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const mats = {
    sand: lam(0xb99662), sand2: lam(0xa8844f), steel: lam(0x8c96a1), plate: lam(0xa9b2bc), dark: lam(0x414852), conc: lam(0xb7ae9c), copper: lam(0xc4743a), wood: lam(0x8a6a44), yellow: lam(0xf2c032),
    team0: lam(me === 0 ? current.own : current.enemy), team1: lam(me === 1 ? current.own : current.enemy),
    lamp: lit(0xffe2a0), flash: lit(0xffb040), bolt: lit(0xdff1ff, 1), arc: new THREE.MeshBasicMaterial({ color: 0x2f7dff, transparent: true, opacity: 0.75, depthWrite: false, fog: false }), charge: new THREE.MeshBasicMaterial({ color: 0x3f9cff, transparent: true, opacity: 0.85, depthWrite: false, fog: false }), wave: new THREE.MeshBasicMaterial({ color: 0x2f8cff, transparent: true, opacity: 0.5, depthWrite: false, fog: false }), beam: lit(0xfff0b8, 0.13), shield: lit(0x6ab8ff, 0.16),
  };
  const sides = [0, 1].map((team) => ({ team, key: '', anim: null, next: 0, recoil: 0, zap: 0 }));

  /** The model of one stage; returns what moves. */
  function build(team, { level, dir }, scaffold) {
    const G = own[team], { hw, hh, top } = base[team], team_ = mats[`team${team}`], anim = { flashes: [], turret: null, barrels: [], light: null, lift: null, waves: [], coil: null, charge: [], rings: [], gates: [], shield: null, casings: [], mast: 0 };
    const { sand, sand2, steel, plate, dark, conc, copper, wood, yellow } = mats;
    const put = (geo, m, x, y, z, into = G) => { const o = new THREE.Mesh(geo, m); o.position.set(x * WS, y * WS, z * WS); if (!m.blending || m.blending === THREE.NormalBlending) o.castShadow = o.receiveShadow = true; into.add(o); return o; };
    const bx = (w, h, d, x, y, z, m, into) => put(new THREE.BoxGeometry(w * WS, h * WS, d * WS), m, x, y, z, into);
    const cy = (r1, r2, h, x, y, z, m, seg = 12, into) => put(new THREE.CylinderGeometry(r1 * WS, r2 * WS, h * WS, seg), m, x, y, z, into);
    const rod = (r, len, x, y, z, m, into) => { const o = cy(r, r, len, x, y, z, m, 10, into); o.rotation.z = Math.PI / 2; return o; };
    const orb = (r, x, y, z, m, into) => put(new THREE.SphereGeometry(r * WS, 10, 8), m, x, y, z, into);
    const torus = (r, t, x, y, z, m, into) => { const o = put(new THREE.TorusGeometry(r * WS, t * WS, 8, 40), m, x, y, z, into); o.rotation.x = Math.PI / 2; return o; };
    const sackGeo = new THREE.SphereGeometry(10 * WS, 8, 6).scale(1.15, 0.6, 0.8);
    const bags = (x0, z0, x1, z1, y, layers) => {
      const n = Math.max(2, Math.round(Math.hypot(x1 - x0, z1 - z0) / 18)), a = -Math.atan2(z1 - z0, x1 - x0);
      for (let l = 0; l < layers; l++) for (let i = 0; i < n - (l % 2); i++) {
        const t = (i + 0.5 + (l % 2) * 0.5) / n;
        put(sackGeo, l % 2 ? sand2 : sand, x0 + (x1 - x0) * t, y + 6 + l * 9, z0 + (z1 - z0) * t).rotation.y = a;
      }
    };
    const flag = (x, z, h, w) => { cy(2.4, 2.4, h, x, top + h / 2, z, dark, 6); bx(w, w * 0.6, 3, x + w / 2, top + h - w * 0.3, z, team_); };

    if (level >= 1) { // the ring of sand bags with steel posts and two lamps, the same for everyone
      for (const s of [-1, 1]) { bags(-hw + 6, s * (hh - 6), hw - 6, s * (hh - 6), top, 2); bags(s * (hw - 6), -hh + 6, s * (hw - 6), hh - 6, top, 2); }
      for (const x of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || z) bx(8, 40, 8, x * (hw - 4), top + 20, z * (hh - 4), steel);
      for (const s of [-1, 1]) { bx(14, 12, 14, hw - 4, top + 46, s * (hh - 4), dark); orb(8, hw + 4, top + 46, s * (hh - 4), mats.lamp); }
      flag(-hw + 12, -hh + 12, 110 + level * 26, 44 + level * 8);
    }
    if (dir === 'wall' && level >= 2) { // riveted steel over every wall up to the roof edge, the windows become slits
      const plates = (axis, s, len, off) => {
        const n = 3, each = len / n;
        for (let i = 0; i < n; i++) {
          const along = -len / 2 + (i + 0.5) * each, face = off + 6;
          const at = (a, f, y) => (axis === 'x' ? [a, y, s * f] : [s * f, y, a]), dim = (a, f, y) => (axis === 'x' ? [a, y, f] : [f, y, a]);
          bx(...dim(each - 5, 8, top + 4), ...at(along, face, (top + 4) / 2), i % 2 ? steel : plate);
          bx(...dim(each * 0.55, 3, 7), ...at(along, face + 5, top * 0.58), dark);
          for (let r = 0; r < 4; r++) for (const y of [9, top - 8]) bx(...dim(5, 3, 5), ...at(along - each * 0.36 + r * each * 0.24, face + 5, y), dark);
          bx(...dim(each - 5, 10, 8), ...at(along, face, top - 24), team_);
        }
      };
      plates('x', 1, 2 * hw, hh); plates('x', -1, 2 * hw, hh); plates('z', 1, 2 * hh, hw); plates('z', -1, 2 * hh, hw);
    }
    if (dir === 'wall' && level >= 3) for (const s of [-1, 1]) { // square loophole towers at the front corners
      const x = hw + 4, z = s * (hh + 6), h = top + 92;
      bx(68, h, 68, x, h / 2, z, level >= 4 ? steel : conc); bx(82, 16, 82, x, h + 8, z, dark); bx(72, 9, 72, x, h - 26, z, team_);
      for (const dx of [-26, 26]) for (const dz of [-26, 26]) bx(18, 18, 18, x + dx, h + 25, z + dz, level >= 4 ? plate : conc);
      bx(4, 9, 40, x + 36, h - 8, z, dark); bx(40, 9, 4, x, h - 8, z + s * 36, dark);
      anim.flashes.push(orb(15, x + 52, h - 8, z, mats.flash));
    }
    if (dir === 'wall' && level >= 4) { // twice as wide: the steel fortress with battlements and a ramming slope
      for (const s of [-1, 1]) {
        const z = s * (hh + 72);
        bx(2 * hw - 16, top * 0.82, 120, -8, top * 0.41, z, steel); bx(2 * hw - 10, 10, 124, -8, top * 0.82 + 5, z, dark); bx(2 * hw - 12, 11, 122, -8, top * 0.6, z, team_);
        for (let i = -2; i <= 2; i++) bx(24, 24, 18, -8 + i * 36, top * 0.82 + 20, z + s * 52, plate);
        const corner = -hw + 6; cy(30, 38, top + 62, corner, (top + 62) / 2, s * (hh + 120), plate, 8); cy(38, 38, 14, corner, top + 68, s * (hh + 120), dark, 8); flag(corner, s * (hh + 120), 140, 46);
      }
      const ram = bx(30, top * 1.08, 2 * hh + 150, hw + 62, top * 0.36, 0, plate); ram.rotation.z = 0.62;
      for (let i = -5; i <= 5; i++) { const t = bx(12, 20, 16, hw + 100, 14, i * 30, i % 2 ? yellow : dark); t.rotation.z = 0.62; }
      for (const z of [-hh * 0.62, 0, hh * 0.62]) { // the bulkheads that slam down when the house is sealed
        const gate = bx(12, top * 0.9, hh * 0.56, hw + 116, top * 1.6, z, steel); gate.visible = false; anim.gates.push(gate);
        for (const y of [-top * 0.3, 0, top * 0.3]) bx(15, 10, hh * 0.5, 0, y, 0, yellow, gate);
      }
      anim.shield = bx(2 * hw + 190, top + 150, 2 * hh + 290, 14, (top + 150) / 2, 0, mats.shield); anim.shield.visible = false;
    }
    if (dir === 'guns' && level >= 2) for (const [x, z] of FORT_ROOF) { // turning pedestals with double barrels under the roof weapons
      cy(24, 27, 12, x, top + 6, z, steel, 16); torus(25, 3, x, top + 12, z, team_);
      for (const s of [-1, 1]) { rod(3.4, 96, x + 56, top + 30, z + s * 11, dark); rod(5.5, 16, x + 100, top + 30, z + s * 11, steel); }
      bx(16, 16, 30, x + 8, top + 30, z, plate);
    }
    if (dir === 'guns' && level >= 3) { // a second deck with long barrels, the ammunition lift and a searchlight
      for (const x of [-hw + 16, -26]) for (const z of [-hh + 26, hh - 26]) bx(9, 94, 9, x, top + 47, z, dark);
      bx(78, 12, 2 * hh - 24, -56, top + 98, 0, steel); bx(80, 9, 2 * hh - 22, -56, top + 90, 0, team_);
      for (const z of [-hh * 0.6, hh * 0.6]) { bx(40, 26, 40, -50, top + 117, z, plate); rod(7, 190, 56, top + 122, z, dark); rod(11, 24, 156, top + 122, z, steel); anim.flashes.push(orb(20, 180, top + 122, z, mats.flash)); }
      for (const dz of [-16, 16]) bx(6, top + 100, 6, -hw - 18, (top + 100) / 2, dz, dark);
      anim.lift = bx(24, 26, 28, -hw - 18, 30, 0, wood);
      const lamp = new THREE.Group(); lamp.position.set(-56 * WS, (top + 130) * WS, 0); G.add(lamp);
      cy(16, 12, 18, 0, 0, 0, plate, 12, lamp).rotation.z = -1.35; orb(10, 12, 3, 0, mats.lamp, lamp);
      const beam = put(new THREE.ConeGeometry(80 * WS, 330 * WS, 16, 1, true).rotateZ(Math.PI / 2).translate(175 * WS, 0, 0), mats.beam, 0, 0, 0, lamp); beam.rotation.z = 0.24;
      anim.light = lamp;
    }
    if (dir === 'guns' && level >= 4) { // the triple turret towering over the house
      cy(54, 68, 118, -48, top + 59, 0, conc, 12); cy(58, 58, 10, -48, top + 112, 0, team_, 12);
      const turret = new THREE.Group(); turret.position.set(-48 * WS, (top + 150) * WS, 0); G.add(turret);
      bx(132, 62, 150, 0, 8, 0, steel, turret); bx(136, 11, 154, 0, -10, 0, team_, turret); bx(78, 26, 96, -20, 52, 0, dark, turret); bx(30, 44, 130, 74, 4, 0, plate, turret);
      const guns = new THREE.Group(); turret.add(guns);
      for (const z of [-46, 0, 46]) { rod(13, 70, 108, 6, z, dark, guns); rod(9, 180, 222, 8, z, steel, guns); rod(13, 26, 312, 8, z, dark, guns); const f = orb(30, 346, 8, z, mats.flash, guns); f.visible = false; anim.barrels.push(f); }
      for (let i = 0; i < 6; i++) { const c = bx(9, 9, 22, 0, 0, 0, mats.copper, turret); c.visible = false; anim.casings.push(c); }
      anim.turret = guns;
    }
    if (dir === 'spark' && level >= 2) { // the tall lattice mast that sends rings over the lane
      const h = level >= 4 ? 220 : 250, x = -52, legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      for (const [a, c] of legs) { const leg = bx(7, h, 7, x + a * 21, top + h / 2, c * 21, steel); leg.rotation.z = a * 0.055; leg.rotation.x = -c * 0.055; }
      for (let i = 1; i < 6; i++) { const r = 34 - i * 3.4, y = top + (h * i) / 6; for (const s of [-1, 1]) { bx(2 * r, 4, 4, x, y, s * r, dark); bx(4, 4, 2 * r, x + s * r, y, 0, dark); } }
      bx(26, 8, 60, x, top + h, 0, team_); for (const z of [-24, 24]) cy(2, 2, 46, x, top + h + 26, z, dark, 5); orb(7, x, top + h + 52, 24, mats.flash);
      for (let i = 0; i < 3; i++) { const w = torus(40, 1.3, x, top + h + 10, 0, mats.wave.clone()); w.userData.own = true; anim.waves.push(w); }
      anim.mast = top + h;
    }
    if (dir === 'spark' && level >= 3) for (const z of [-hh * 0.58, hh * 0.58]) { // two copper coils that charge and strike
      cy(9, 13, 128, -52, top + 64, z, dark, 10);
      for (let i = 0; i < 7; i++) torus(24 - i, 5.5, -52, top + 40 + i * 13, z, copper);
      anim.charge.push(orb(21, -52, top + 144, z, mats.charge));
    }
    if (dir === 'spark' && level >= 4) { // the coil as tall as a tower with rings circling round it
      cy(30, 46, 40, 18, top + 20, -hh * 0.05, conc, 14); cy(11, 18, 290, 18, top + 180, -hh * 0.05, dark, 12);
      for (let i = 0; i < 17; i++) torus(36 - i * 1.3, 6.5, 18, top + 56 + i * 15, -hh * 0.05, copper);
      for (let i = 0; i < 3; i++) { const ring = torus(62 + i * 18, 4, 18, top + 190 + i * 55, -hh * 0.05, i === 1 ? team_ : mats.charge); anim.rings.push(ring); }
      anim.charge.push(orb(34, 18, top + 336, -hh * 0.05, mats.charge));
      anim.coil = [18, top + 336, -hh * 0.05];
    }
    if (scaffold) { // while it is built: timber round the house
      for (const x of [-hw - 30, 0, hw + 30]) for (const z of [-hh - 30, 0, hh + 30]) if (x || z) bx(8, top + 100, 8, x, (top + 100) / 2, z, wood);
      for (const y of [top * 0.55, top + 40, top + 96]) for (const s of [-1, 1]) { bx(2 * hw + 68, 7, 14, 0, y, s * (hh + 30), wood); bx(14, 7, 2 * hh + 68, s * (hw + 30), y, 0, wood); }
    }
    return anim;
  }

  const strip = (G) => { G.traverse((o) => { o.geometry?.dispose(); if (o.userData.own) o.material.dispose(); }); G.clear(); };
  // lightning from a point of the fortress to whoever the rules strike: the nearest ones
  const bolts = [], boltGeo = new THREE.BoxGeometry(1, 1, 1);
  function bolt(from, to) {
    let p = from.clone();
    for (let i = 1; i <= 5; i++) {
      const q = from.clone().lerp(to, i / 5);
      if (i < 5) q.add(new THREE.Vector3((Math.random() - 0.5) * 70 * WS, (Math.random() - 0.5) * 70 * WS, (Math.random() - 0.5) * 70 * WS));
      const d = q.clone().sub(p), len = d.length() || 1e-3, way = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.clone().divideScalar(len));
      for (const [mat, wide] of [[mats.arc, 11], [mats.bolt, 3.5]]) {
        const m = new THREE.Mesh(boltGeo, mat); m.position.copy(p).addScaledVector(d, 0.5); m.quaternion.copy(way); m.scale.set(len, wide * WS, wide * WS);
        group.add(m); bolts.push({ m, left: 0.25 });
      }
      p = q;
    }
  }
  const foesNear = (b, team, at, reach) => b.units.filter((u) => u.team !== team && !u.dead && u.born !== undefined && Math.hypot(u.x - at.x, u.y - at.y) <= reach)
    .sort((p, q) => Math.hypot(p.x - at.x, p.y - at.y) - Math.hypot(q.x - at.x, q.y - at.y) || p.id - q.id);

  const glowing = Object.values(mats).filter((m) => m.isMeshBasicMaterial).map((m) => [m, m.color.clone()]);
  let clock = 0;
  return {
    group,
    /** How far above the roof the life bar of a side belongs. */
    lift: (team) => sides[team].up ?? 0,
    frame(b, dt, fallen, sink) {
      clock += dt;
      for (const [m, c] of glowing) m.color.copy(c).multiplyScalar(DAY_AIR.value.x);
      for (let i = bolts.length - 1; i >= 0; i--) if ((bolts[i].left -= dt) <= 0) { group.remove(bolts[i].m); bolts.splice(i, 1); }
      sides.forEach((s) => {
        const { team } = s, keep = b?.tug?.keep?.[team], house = keep && b.units.find((u) => u.id === b.tug.hq[team]);
        const building = !!keep && (keep.done ?? 0) > b.tick, shown = keep?.level ?? 0;
        const key = keep && (shown || building) ? `${shown}|${keep.dir}|${building}` : '';
        if (key !== s.key) {
          strip(own[team]); s.anim = key && house ? build(team, { level: shown, dir: keep.dir }, building) : null;
          if (s.anim && !building && s.key) burst(house.x, house.y, true); // the new stage is there: a jolt everyone sees
          s.key = key; s.next = keep?.next ?? 0;
          s.up = key ? LIFT[keep.dir ?? 'wall']?.[shown] ?? 0 : 0;
        }
        const a = s.anim, G = own[team];
        if (!a || !house) return;
        G.position.copy(f2w(house.x, house.y)); G.rotation.y = team ? Math.PI : 0; G.scale.y = sink[team];
        const shot = !!keep.next && keep.next > s.next && s.next > 0 && s.next <= b.tick + 2; // the rules set the next time: it has just fired
        s.next = keep.next ?? 0;
        const near = shown >= 3 && keep.dir === 'wall' ? foesNear(b, team, house, REACH.wall).length > 0 : true;
        a.flashes.forEach((f, i) => { f.visible = !building && near && !fallen[team] && (clock * 7 + i * 0.37) % 1 < 0.3; if (dt > 0) f.scale.setScalar(0.7 + Math.random() * 0.6); });
        if (a.light) a.light.rotation.y = 0.75 * Math.sin(clock * 0.55 + team * 2);
        if (a.lift) a.lift.position.y = (22 + ((Math.sin(clock * 1.1) + 1) / 2) * (base[team].top + 66)) * WS;
        a.waves.forEach((w, i) => { const k = (clock * 0.45 + i / 3) % 1; w.scale.setScalar(1 + k * 6); w.material.opacity = 0.65 * (1 - k); w.material.color.copy(mats.wave.color); w.visible = !fallen[team]; });
        a.rings.forEach((r, i) => { r.rotation.x = Math.PI / 2 + 0.35 * Math.sin(clock * 1.7 + i * 2); r.rotation.y = 0.35 * Math.cos(clock * 1.3 + i); r.rotation.z = clock * (1.4 + i * 0.5); });
        const wait = keep.next ? Math.max(0, Math.min(1, (keep.next - b.tick) / 360)) : 0.5;
        a.charge.forEach((c, i) => c.scale.setScalar(0.45 + (1 - wait) * 0.75 + 0.08 * Math.sin(clock * 23 + i * 2)));
        a.gates.forEach((g) => { const down = b.tick < (keep.seal ?? 0); g.visible = down; g.position.y += ((down ? base[team].top * 0.45 : base[team].top * 1.6) * WS - g.position.y) * Math.min(1, dt * 14); });
        if (a.shield) a.shield.visible = b.tick < (keep.seal ?? 0);
        if (b.tick < (keep.stun ?? 0) && Math.random() < dt * 9) burst(house.x + (Math.random() - 0.5) * 180, house.y + (Math.random() - 0.5) * 180, false);
        const dir = team ? -1 : 1;
        if (keep.aim && !s.aim) s.recoil = 1; // a salvo is in the air: the guns kick
        else if (!keep.aim && s.aim && b.tick >= s.aim.at) for (const [x, y] of s.aim.pts) burst(x, y, true); // and lands where the rules aimed
        s.aim = keep.aim ?? null;
        if (shot && keep.dir === 'spark' && shown >= 3) {
          const foes = foesNear(b, team, house, REACH.spark[shown]).slice(0, shown >= 4 ? 12 : 5), top = base[team].top;
          const from = a.coil ? [a.coil] : [[-52, top + 144, -base[team].hh * 0.58], [-52, top + 144, base[team].hh * 0.58]];
          foes.forEach((f, i) => { const [x, y, z] = from[i % from.length]; bolt(f2w(house.x + dir * x, house.y + dir * z, y), f2w(f.x, f.y, 30)); burst(f.x, f.y, false); });
        }
        if (a.turret) {
          s.recoil = Math.max(0, s.recoil - dt * 2.2);
          a.turret.position.x = -46 * s.recoil * s.recoil * WS;
          a.barrels.forEach((f) => { f.visible = s.recoil > 0.8; });
          a.casings.forEach((c, i) => { const k = 1 - s.recoil; c.visible = s.recoil > 0.05; c.position.set((-60 - i * 9 - 90 * k) * WS, (30 + 260 * k * (1 - k) * 2 - 150 * k) * WS, (80 + i * 6 + 90 * k) * (i % 2 ? 1 : -1) * WS); c.rotation.set(k * 9 + i, k * 5, 0); });
        }
      });
    },
    dispose() {
      for (const G of own) strip(G);
      boltGeo.dispose();
      for (const m of Object.values(mats)) m.dispose();
    },
  };
}

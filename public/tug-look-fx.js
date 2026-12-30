// tug-look-fx.js - what tug-scene.js paints itself: the evening light, the marks on the lane and the fire trenches. Looks only.
// Shapes, textures and materials are made once per match and freed by dispose(); nothing is made anew between two pictures.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { WS, f2w } from './models3d.js';
import { DAY_AIR } from './day-cycle.js';
import { flameFire } from './flame-kit.js';
import { current } from './colors.js';
import { PERF } from './perf.js';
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
/** Two worn wheel tracks along the whole strip: they wander, break off and come back; soft and pale, no tread and no straight edge. */
const rutTex = (seed) => paint(2048, 128, (g, w) => {
  const r = seeded(seed);
  for (const y of [42, 86]) {
    const p = r() * 6.3, q = r() * 6.3;
    for (let x = 30; x < w - 30; x += 4) {
      const worn = Math.sin(x / 97 + p) + 0.7 * Math.sin(x / 41 + q) + (r() - 0.5) * 0.9;
      if (worn < -0.35) continue;
      const cy = y + 9 * Math.sin(x / 173 + q) + 4 * Math.sin(x / 53 + p) + (r() - 0.5) * 5, rad = 7 + r() * 9, fade = Math.min(1, x / 220, (w - x) / 220);
      const gr = g.createRadialGradient(x, cy, 0, x, cy, rad);
      gr.addColorStop(0, `rgba(92,62,36,${(0.13 + 0.08 * Math.min(1, worn + 0.35)) * fade})`); gr.addColorStop(1, 'rgba(92,62,36,0)');
      g.fillStyle = gr; g.fillRect(x - rad, cy - rad, 2 * rad, 2 * rad);
    }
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

// ----- the lane: ruts, a few soft craters, pebbles and the scorch marks of the fallen -----
export function createLane(w, ch) {
  const group = new THREE.Group(), textures = [craterTex(), scorchTex(), rutTex(23), rutTex(67)], [crater, scorch, ...ruts] = textures;
  const { craters, pebbles } = laneMarks(w, ch);
  const from = 330, long = w - 2 * from, rutGeo = tile();
  const rutMats = ruts.map((map) => new THREE.MeshLambertMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  [ch / 2 - 210, ch / 2 + 210].forEach((y, i) => {
    const m = new THREE.Mesh(rutGeo, rutMats[i]); m.position.copy(f2w(w / 2, y, 2.2)); m.scale.set(long * WS, 1, 180 * WS); m.receiveShadow = true; m.renderOrder = 1; group.add(m);
  });
  const holes = copies(tile(), crater, craters.length);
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
      for (const g of [rutGeo, holes.mesh.geometry, stone, marks.mesh.geometry]) g.dispose();
      for (const m of [...rutMats, holes.mesh.material, stoneMat, marks.mesh.material]) m.dispose();
      for (const t of textures) t.dispose();
      holes.mesh.dispose(); stones.dispose(); marks.mesh.dispose();
    },
  };
}

// ----- the fire trenches: per side three dug channels across the lane, a tank behind it feeds them -----
// Without a word: oil stands in the channels as far as the tank has filled them (and the gauge on it rises), full with pilot flames = ready, ablaze = burning.
const SMOKE = 26; // puffs per side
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
        const since = state?.until > 0 ? (tick - (state.until - rules.burn)) / 60 : -1, long = (rules.burn ?? 240) / 60, smoking = !PERF.on && since >= 0 && since < long + 2;
        s.puffs.mesh.visible = smoking;
        if (!smoking) return;
        seeds.forEach(([a, c, d, e], i) => {
          const born = e * 1.6, age = (since - born) % 1.9, alive = since >= born && since - age < long;
          const k = alive ? age / 1.9 : 0, size = (110 + 190 * k) * (0.7 + d * 0.6);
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

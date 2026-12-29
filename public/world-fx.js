// world-fx.js - the small moving things of the desert world (picture only, never known to the simulation):
//   makePuffs(max)                soft round puffs in one draw call: set(i, x, y, z, size, alpha, shade), commit(n)
//   smokeSources(list)            { points, update(t, alive) }: thin smoke over chimneys, ovens and fires (positions in world units)
//   buildLife(HX, HZ, py)         { group, update(t) }: cloud shadows, circling birds, dust whirls and sand drifting low over the ground
// Everything runs on the time handed in and on fixed seeds; nothing uses Math.random, so the motion is the same on every screen.
import { DAY_AIR } from './day-cycle.js'; // dust and smoke darken with the evening
import { PERF } from './perf.js';
import * as THREE from 'three';
import { rng } from './world-kit.js';
import { WIND } from './world-plants.js';

let puffTex = null;
function softTex() {
  if (puffTex) return puffTex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return (puffTex = new THREE.CanvasTexture(c));
}

/** Up to `max` soft puffs as one set of points. size in world units (of the parent), shade: grey value 0..1 times the base colour. */
export function makePuffs(max, color = 0xffffff) {
  const pos = new Float32Array(max * 3), dat = new Float32Array(max * 3), geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aDat', new THREE.BufferAttribute(dat, 3));
  const m = new THREE.ShaderMaterial({
    uniforms: { tMap: { value: softTex() }, uCol: { value: new THREE.Color(color) }, uAir: DAY_AIR, uH: { value: 900 } },
    vertexShader: 'attribute vec3 aDat; uniform float uH; varying vec2 vD; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; vD = aDat.yz; gl_PointSize = min(240.0, aDat.x * length(modelViewMatrix[0].xyz) * projectionMatrix[1][1] * uH * 0.5 / max(0.05, -mv.z)); }',
    fragmentShader: 'uniform sampler2D tMap; uniform vec3 uCol, uAir; varying vec2 vD; void main(){ float a = texture2D(tMap, gl_PointCoord).a * vD.x; if (a < 0.004) discard; gl_FragColor = vec4(uCol * vD.y * uAir * uAir, a); }',
    transparent: true, depthWrite: false,
  });
  const points = new THREE.Points(geo, m); points.frustumCulled = false; points.renderOrder = 3;
  const sz = new THREE.Vector2();
  points.onBeforeRender = (r) => { m.uniforms.uH.value = r.getDrawingBufferSize(sz).y; };
  return {
    points,
    set(i, x, y, z, size, alpha, shade = 1) { pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; dat[i * 3] = size; dat[i * 3 + 1] = alpha; dat[i * 3 + 2] = shade; },
    commit(n = max) { geo.setDrawRange(0, n); geo.attributes.position.needsUpdate = true; geo.attributes.aDat.needsUpdate = true; },
    dispose() { geo.dispose(); m.dispose(); },
  };
}

/** Thin smoke rising from fixed places. list: [{ x, y, z, s }] in the units of the parent (s: strength, 1 = a kitchen chimney). */
export function smokeSources(list) { // the smoke drifts with the one wind of the picture (WIND of world-plants.js): its direction, and farther in a gust
  const PER = 7, P = makePuffs(Math.max(1, list.length * PER), 0xd8d0c4);
  return {
    points: P.points,
    /** t in seconds; alive(i) false: this source is out (its house fell). */
    update(t, alive) {
      P.points.visible = !PERF.on;
      if (PERF.on) return;
      let n = 0;
      const g = 0.45 + 0.55 * WIND.gust.value, wind = [WIND.dir.value.x * g, WIND.dir.value.y * g];
      for (let i = 0; i < list.length; i++) {
        if (alive && !alive(i)) continue;
        const s = list[i], k = s.s || 1;
        for (let j = 0; j < PER; j++) {
          const a = (t * 0.16 + j / PER + i * 0.37) % 1, up = a * 1.5 * k, sway = Math.sin(t * 0.7 + i + a * 5) * 0.06 * a; // each puff rises, widens, drifts with the wind and fades
          P.set(n++, s.x + wind[0] * a * a * 0.9 * k + sway, s.y + up, s.z + wind[1] * a * a * 0.9 * k + sway, (0.1 + a * 0.4) * k, 0.42 * Math.sin(Math.min(1, a * 6) * 1.5708) * (1 - a) * (1 - a), 0.72 + a * 0.28);
        }
      }
      P.commit(n);
    },
    dispose: P.dispose,
  };
}

/** The life over the land. HX, HZ: half sizes of the island in world units; py: height of the plain outside. */
export function buildLife(HX, HZ, py, o = {}) { // o.dry: false = no dust whirls and no running sand (the green theme)
  const group = new THREE.Group(), r = rng(5151), R = (a, b) => a + r() * (b - a);
  // cloud shadows: a few wide soft patches wandering with the wind just over the ground
  const cc = document.createElement('canvas'); cc.width = cc.height = 128;
  { const g = cc.getContext('2d'), h = rng(77); for (let i = 0; i < 26; i++) { const x = 64 + (h() - 0.5) * 60, y = 64 + (h() - 0.5) * 44, rad = 14 + h() * 22, q = g.createRadialGradient(x, y, 0, x, y, rad); q.addColorStop(0, 'rgba(0,0,0,.2)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); } }
  const ctex = new THREE.CanvasTexture(cc), cmat = new THREE.MeshBasicMaterial({ map: ctex, transparent: true, opacity: 0.34, depthWrite: false, color: 0x2a2014 }); cmat.userData.simFlat = true; // flat patches: they end where the hills begin (sim-edge.js)
  const SPANX = HX + 70, clouds = [];
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), cmat), s = R(46, 90);
    m.rotation.x = -Math.PI / 2; m.rotation.z = R(0, 6.28); m.scale.set(s, s * R(0.6, 0.9), 1); m.renderOrder = 1;
    clouds.push({ m, x0: R(-SPANX, SPANX), z0: R(-HZ - 40, HZ + 40), v: R(0.9, 1.5) }); group.add(m);
  }
  // birds: vultures turning slowly high up, a few swifts hunting low near the middle; all in one mesh, wings moved on the processor
  const B = [];
  for (let g = 0; g < 3; g++) { const cx = R(-HX * 0.7, HX * 0.7), cz = (g % 2 ? 1 : -1) * (HZ + R(8, 20)); /* outside the fence: nothing dark may circle over the fight */ for (let i = 0; i < 3; i++) B.push({ cx, cz, rad: R(4, 9), h: R(7, 11), w: R(0.1, 0.16) * (r() < 0.5 ? 1 : -1), ph: R(0, 6.28), span: 0.3, flap: 0.5, glide: 1 }); }
  for (let i = 0; i < 5; i++) B.push({ cx: R(-8, 8), cz: R(-HZ * 0.7, HZ * 0.7), rad: R(2, 6), h: R(1.6, 3), w: R(0.5, 0.9) * (r() < 0.5 ? 1 : -1), ph: R(0, 6.28), span: 0.06, flap: 9, glide: 0 }); // swifts over the town: tiny, far smaller than any unit
  const bpos = new Float32Array(B.length * 4 * 9), bgeo = new THREE.BufferGeometry(); bgeo.setAttribute('position', new THREE.BufferAttribute(bpos, 3));
  const birds = new THREE.Mesh(bgeo, new THREE.MeshBasicMaterial({ color: o.bird ?? 0x5a4c3e, side: THREE.DoubleSide })); birds.frustumCulled = false; group.add(birds);
  // dust: two whirls wandering outside the fence, and sand running low over the ground in gusts
  const dry = o.dry !== false, WH = 2, WN = 46, SN = 90, P = makePuffs(WH * WN + SN, 0xe6d2a8); if (dry) group.add(P.points);
  const whirl = Array.from({ length: WH }, (_, i) => ({ ax: R(0, 6.28), az: R(0, 6.28), side: i ? 1 : -1 }));
  const sand = Array.from({ length: SN }, () => ({ x: R(-1, 1), z: R(-1, 1), ph: R(0, 6.28), v: R(2.2, 4.2), y: R(0.06, 0.3) }));
  const put = (i, x, y, z) => { bpos[i] = x; bpos[i + 1] = y; bpos[i + 2] = z; };
  return {
    group,
    update(t) {
      for (const c of clouds) { const span = SPANX * 2, x = ((c.x0 + t * c.v + SPANX) % span + span) % span - SPANX; c.m.position.set(x, 0.09, c.z0 + Math.sin(t * 0.02 + c.x0) * 6); }
      let o = 0;
      for (const b of B) {
        const a = b.ph + t * b.w, x = b.cx + Math.cos(a) * b.rad, z = b.cz + Math.sin(a) * b.rad, y = b.h + Math.sin(t * 0.3 + b.ph) * 0.5;
        const fx = -Math.sin(a) * Math.sign(b.w), fz = Math.cos(a) * Math.sign(b.w), sx = fz, sz = -fx, s = b.span; // forward and sideways
        const up = b.glide ? 0.12 + Math.sin(t * b.flap + b.ph) * 0.05 : Math.sin(t * b.flap + b.ph) * 0.7, bank = b.glide ? 0.25 * Math.sign(b.w) : 0;
        for (const sd of [-1, 1]) { // a wing: body, elbow, tip
          const tipy = y + s * (up - sd * bank), tx = x + sx * s * sd, tz = z + sz * s * sd;
          put(o, x + fx * s * 0.35, y, z + fz * s * 0.35); put(o + 3, x - fx * s * 0.3, y, z - fz * s * 0.3); put(o + 6, tx - fx * s * 0.1, tipy, tz - fz * s * 0.1); o += 9;
        }
        put(o, x + fx * s * 0.5, y, z + fz * s * 0.5); put(o + 3, x - fx * s * 0.55 + sx * s * 0.12, y, z - fz * s * 0.55 + sz * s * 0.12); put(o + 6, x - fx * s * 0.55 - sx * s * 0.12, y, z - fz * s * 0.55 - sz * s * 0.12); o += 9; // body and tail
        put(o, 0, -9, 0); put(o + 3, 0, -9, 0); put(o + 6, 0, -9, 0); o += 9;
      }
      bgeo.attributes.position.needsUpdate = true;
      P.points.visible = !PERF.on;
      if (PERF.on || !dry) return;
      let n = 0;
      whirl.forEach((w, wi) => { // a whirl: a leaning column of puffs turning round its axis; it wanders along the long side outside the fence and comes and goes
        const life = Math.max(0, Math.sin(t * 0.045 + wi * 2.4)), wx = Math.sin(t * 0.021 + w.ax) * HX * 0.9, wz = w.side * (HZ + 9 + Math.sin(t * 0.033 + w.az) * 5);
        for (let j = 0; j < WN; j++) { const q = j / WN, a = t * (5 - q * 2.5) + j * 2.4, rad = 0.12 + q * q * 1.1, lean = q * q * 1.6; P.set(n++, wx + Math.cos(a) * rad + lean * 0.94, py + 0.1 + q * 4.2, wz + Math.sin(a) * rad + lean * 0.34, 0.5 + q * 1.3, 0.2 * life * (1 - q * 0.7), 1); }
      });
      const gust = 0.5 + 0.5 * Math.sin(t * 0.21) * Math.sin(t * 0.083 + 1); // the sand runs in gusts
      for (const s of sand) { const span = (HX + 14) * 2, x = ((s.x * (HX + 14) + t * s.v + span / 2) % span + span) % span - span / 2, z = s.z * (HZ + 10) + x * 0.36 * 0.15 + Math.sin(t * 0.4 + s.ph) * 0.4; P.set(n++, x, s.y + 0.04 * Math.sin(t * 2 + s.ph), z, 0.9 + s.y * 2.2, Math.max(0, gust) * 0.12 * (0.5 + 0.5 * Math.sin(t * 0.6 + s.ph)), 1); }
      P.commit(n);
    },
  };
}

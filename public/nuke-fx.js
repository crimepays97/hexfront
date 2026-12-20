// nuke-fx.js - the atom bomb as it is seen: it falls, a ball of fire climbs into a mushroom cloud, a shock wave runs over the
// table, and for 20 s the ground stays contaminated. Looks only: sim.js decides when it goes off and whom it hurts.
import * as THREE from 'three';
import { DT, NUKE } from './sim.js';
import { f2w, WS } from './models3d.js';
import { PERF } from './perf.js';
import { REAL } from './real.js';
import { realFx } from './real-fx.js'; // the cloud is the same lit smoke as everywhere (Ben 21.12.2026)
import { flamePuff } from './flame-kit.js'; // the ball of fire is made of flame-kit.js puffs (not in the performance mode)

const smooth = (v) => { const k = Math.max(0, Math.min(1, v)); return k * k * (3 - 2 * k); };
const GREEN = '150,255,60';

/** The stain on the ground: sickly blotches, the radiation sign, a torn hazard border. */
function stainTexture() {
  const N = 1024, c = document.createElement('canvas'), g = c.getContext('2d'), m = N / 2;
  c.width = c.height = N;
  let seed = 7; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
  const blob = (x, y, r, colour, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${colour},${a})`); q.addColorStop(1, `rgba(${colour},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
  blob(m, m, m * 0.98, '120,210,30', 0.55);
  for (let i = 0; i < 260; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * m * 0.86; blob(m + Math.cos(a) * d, m + Math.sin(a) * d, 20 + rnd() * 70, rnd() < 0.45 ? '30,40,6' : rnd() < 0.5 ? '190,255,60' : '120,170,20', 0.28 + rnd() * 0.3); }
  blob(m, m, m * 0.3, '10,12,4', 0.85); // the crater
  g.lineWidth = 3; // cracks glowing from within
  for (let i = 0; i < 26; i++) {
    let a = rnd() * 6.283, x = m + Math.cos(a) * m * 0.12, y = m + Math.sin(a) * m * 0.12;
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 9; k++) { a += (rnd() - 0.5) * 0.9; x += Math.cos(a) * m * 0.07; y += Math.sin(a) * m * 0.07; g.lineTo(x, y); }
    g.strokeStyle = `rgba(200,255,90,${0.35 + rnd() * 0.4})`; g.stroke();
  }
  // the sign: three blades and the hub
  const sign = (r, colour) => {
    g.fillStyle = colour;
    for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 3; g.beginPath(); g.arc(m, m, r, a - Math.PI / 6, a + Math.PI / 6); g.arc(m, m, r * 0.28, a + Math.PI / 6, a - Math.PI / 6, true); g.closePath(); g.fill(); }
    g.beginPath(); g.arc(m, m, r * 0.17, 0, 6.283); g.fill();
  };
  g.fillStyle = 'rgba(245,215,40,.8)'; g.beginPath(); g.arc(m, m, m * 0.36, 0, 6.283); g.fill();
  sign(m * 0.31, 'rgba(14,14,8,.92)');
  g.lineWidth = m * 0.045; // hazard tape all round
  for (let i = 0; i < 48; i++) { g.beginPath(); g.arc(m, m, m * 0.95, (i / 48) * 6.283, ((i + 1) / 48) * 6.283 + 0.005); g.strokeStyle = i % 2 ? 'rgba(12,12,8,.9)' : 'rgba(250,214,30,.95)'; g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function puffTexture() {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 128;
  let seed = 3; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
  for (let i = 0; i < 40; i++) { const x = 64 + (rnd() - 0.5) * 62, y = 64 + (rnd() - 0.5) * 62, r = 14 + rnd() * 24, q = g.createRadialGradient(x, y, 0, x, y, r); const l = 170 + (rnd() * 85 | 0); q.addColorStop(0, `rgba(${l},${l},${l},.55)`); q.addColorStop(1, `rgba(${l},${l},${l},0)`); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }
  return new THREE.CanvasTexture(c);
}

/** Returns update(nukes, tick, now): nukes = [{ id, x, y, tick }] of the match, or null. */
/** The falling bomb (also the picture on its card). */
export function buildBomb() {
  const bomb = new THREE.Group(), steel = new THREE.MeshLambertMaterial({ color: 0x30352c });
  const part = (geo, y) => { const m = new THREE.Mesh(geo, steel); m.position.y = y * WS; bomb.add(m); return m; };
  part(new THREE.CylinderGeometry(34 * WS, 34 * WS, 110 * WS, 14), 0); part(new THREE.SphereGeometry(34 * WS, 14, 10), -55); part(new THREE.ConeGeometry(30 * WS, 70 * WS, 12), 80);
  for (const a of [0, Math.PI / 2]) part(new THREE.BoxGeometry(96 * WS, 44 * WS, 5 * WS), 112).rotation.y = a;
  return bomb;
}

export function createNukeFx(scene) {
  const live = new Map();
  let stainMap = null, puffMap = null;
  const sprite = (colour, additive) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffMap, color: colour, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending })); s.renderOrder = 30; return s; };
  const R = NUKE.r * WS;

  function build(n) {
    stainMap ??= stainTexture(); puffMap ??= puffTexture();
    const g = new THREE.Group(); g.position.copy(f2w(n.x, n.y, 0));
    const flat = (mat, geo, h) => { const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.y = h * WS; m.renderOrder = 8; g.add(m); return m; };
    const stain = flat(new THREE.MeshBasicMaterial({ map: stainMap, transparent: true, depthWrite: false }), new THREE.PlaneGeometry(2 * R, 2 * R), 3);
    const wave = flat(new THREE.MeshBasicMaterial({ color: 0xffe2b0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), new THREE.RingGeometry(0.9, 1, 72), 6);
    const bomb = buildBomb();
    g.add(bomb);
    const core = [sprite(0xffffff, true), sprite(0xffb040, true), sprite(0xff6a10, true)];
    core.forEach((s) => g.add(s));
    let seed = n.id * 977 + 11; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
    const puffs = [];
    const add = (part_, count) => { for (let i = 0; i < count; i++) { const s = sprite(0xffffff, false); g.add(s); puffs.push({ s, part: part_, i: i / count, a: rnd() * 6.283, r: Math.sqrt(rnd()), h: rnd(), size: 0.75 + rnd() * 0.5 }); } };
    add('stem', 46); add('cap', 90); add('base', 40);
    const motes = new THREE.BufferGeometry(), N = 220, seeds = [];
    for (let i = 0; i < N; i++) seeds.push({ a: rnd() * 6.283, r: Math.sqrt(rnd()), h: rnd(), v: 0.12 + rnd() * 0.25 });
    motes.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    const green = new THREE.Points(motes, new THREE.PointsMaterial({ color: 0xbaff4a, size: 3.5, sizeAttenuation: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    green.frustumCulled = false; g.add(green);
    scene.add(g);
    return { g, stain, wave, bomb, core, puffs, green, seeds };
  }
  const drop = (e) => { scene.remove(e.g); e.g.traverse((o) => { if (o.isMesh || o.isPoints) { o.geometry.dispose(); o.material.dispose(); } else if (o.isSprite) o.material.dispose(); }); };

  const hot = new THREE.Color(0xffd27a), ember = new THREE.Color(0xc24a14), smoke = new THREE.Color(0x4a3f38), ash = new THREE.Color(0x8d8378), dust = new THREE.Color(0xb99a6c);
  return function update(nukes, tick, now) {
    const list = (nukes ?? []).filter((n) => (tick - n.tick) * DT < NUKE.delay + NUKE.secs), ids = new Set(list.map((n) => n.id));
    for (const [id, e] of live) if (!ids.has(id)) { drop(e); live.delete(id); }
    for (const n of list) {
      let e = live.get(n.id);
      if (!e) live.set(n.id, (e = build(n)));
      const age = (tick - n.tick) * DT - NUKE.delay; // seconds since the blast, negative while it falls
      e.bomb.visible = age < 0;
      if (e.bomb.visible) { const k = 1 + age / NUKE.delay; e.bomb.position.y = 2600 * (1 - k * k) * WS + 60 * WS; e.bomb.rotation.y = k * 3; e.bomb.scale.setScalar(1.6); }
      const after = age >= 0;
      const real = REAL && !PERF.on && realFx.ready; // real: fireball, stem, cap and dust are real puffs, the old sprites stay hidden
      if (real && after) {
        const gp = { x: e.g.position.x, y: 0, z: e.g.position.z };
        if (!e.boomed) { e.boomed = true; realFx.blast(gp, 150); }
        const dtf = e.lastAge === undefined ? 0 : Math.max(0, Math.min(0.1, age - e.lastAge)); e.lastAge = age;
        realFx.nukeCloud(gp, age, NUKE.r, dtf, n.id);
      }
      e.stain.visible = e.green.visible = after;
      // the ball of fire: white, then orange, climbing and going out
      const fire = after ? smooth(age / 0.45) : 0, gone = smooth((age - 0.8) / 2.4);
      e.core.forEach((s, i) => {
        s.visible = after && gone < 1 && !real;
        const size = R * [0.9, 1.5, 2.3][i] * fire * (1 - 0.35 * gone);
        s.scale.set(size, size, 1); s.position.y = (120 + 620 * smooth(age / 3)) * WS;
        s.material.opacity = (1 - gone) * [1, 0.9, 0.55][i];
        if (!PERF.on) s.visible = false; // the old glow sprites stay for the performance mode only
      });
      if (!PERF.on && !real && after && gone < 1) { // flame-kit.js: a torn ball of fire, white hot first, then orange and dark red, with tongues that roll up round it
        const gx = e.g.position.x, gy = e.g.position.y, gz = e.g.position.z, cy = (120 + 620 * smooth(age / 3)) * WS, hs = n.id * 0.37, a0 = smooth(age / 2.8) * 0.8, al = 0.95 * (1 - gone), rr = R * fire * (1 - 0.35 * gone);
        flamePuff(gx, gy + cy, gz, rr * 1.15, Math.min(1, a0 + 0.28), hs, 1, al * 0.8);
        flamePuff(gx, gy + cy, gz, rr * 0.8, Math.min(1, a0 + 0.1), hs + 1.7, 1, al);
        flamePuff(gx, gy + cy, gz, rr * 0.45, a0 * 0.5, hs + 3.1, 1, al);
        for (let i = 0; i < 18; i++) { // tongues round the ball
          const u = (age * 0.45 + i / 18) % 1, an = i * 2.4 + age * 0.5, rad = rr * (0.55 + 0.45 * u) * (0.7 + 0.3 * Math.sin(i * 5.3));
          flamePuff(gx + Math.cos(an) * rad, gy + cy - rr * 0.45 + rr * 0.9 * u, gz + Math.sin(an) * rad, rr * (0.17 + 0.1 * u), Math.min(1, a0 * 0.6 + u * 0.55), hs + i * 3.7, 0, al * Math.min(1, u * 6) * 0.9);
        }
        const sk = smooth((age - 0.2) / 0.4) * (1 - smooth((age - 1.8) / 2.4)); // a skirt of fire on the ground that dies down
        if (sk > 0.01) for (let i = 0; i < 16; i++) { const u = (age * 0.8 + i / 16) % 1, an = i * 0.39 + age * 0.3, rad = R * (0.3 + 0.6 * ((i % 4) / 4) + 0.3 * u);
          flamePuff(gx + Math.cos(an) * rad, gy + R * (0.1 + 0.12 * u), gz + Math.sin(an) * rad, R * (0.07 + 0.05 * u), Math.min(1, 0.15 + u * 0.7), hs + 50 + i * 2.9, 0, sk * Math.min(1, u * 5) * 0.9); }
      }
      e.wave.visible = after && age < 1.4;
      if (e.wave.visible) { const r = R * (0.15 + 2.1 * Math.sqrt(age / 1.4)); e.wave.scale.set(r, r, 1); e.wave.material.opacity = 0.9 * (1 - age / 1.4); }
      // the mushroom: a column, a rolling cap and the dust skirt on the ground
      const rise = smooth(age / 3.2), fade = 1 - smooth((age - 6) / 6), cool = smooth((age - 0.4) / 3), top = (200 + 1150 * rise) * WS;
      for (const p of e.puffs) {
        const s = p.s;
        s.visible = after && fade > 0 && !real;
        if (!s.visible) continue;
        let x, y, z, size, col;
        const swirl = p.a + age * 0.25;
        if (p.part === 'stem') {
          const h = (p.i + age * 0.22) % 1, w = R * (0.13 + 0.16 * (1 - h) ** 2 + 0.1 * h * h) * p.r;
          x = Math.cos(swirl) * w; z = Math.sin(swirl) * w; y = h * top; size = R * 0.36 * p.size * (0.5 + rise * 0.5);
          col = ember.clone().lerp(smoke, smooth(cool + (1 - h) * 0.2));
        } else if (p.part === 'cap') {
          const roll = p.h * 6.283 + age * (p.r > 0.6 ? 1.1 : 0.5), w = R * (0.18 + 0.62 * rise) * p.r;
          x = Math.cos(p.a) * (w + Math.cos(roll) * R * 0.1); z = Math.sin(p.a) * (w + Math.cos(roll) * R * 0.1);
          y = top + Math.sin(roll) * R * 0.13 + (1 - p.r * p.r) * R * 0.34 * rise; size = R * 0.46 * p.size * (0.45 + 0.55 * rise);
          col = hot.clone().lerp(ember, smooth(age / 1.2)).lerp(p.h > 0.55 ? ash : smoke, smooth((age - 1) / 2.5));
        } else {
          const w = R * (0.2 + 1.15 * Math.sqrt(Math.min(1, age / 2.6))) * (0.75 + 0.25 * p.r);
          x = Math.cos(p.a) * w; z = Math.sin(p.a) * w; y = (25 + 70 * p.h) * WS; size = R * 0.34 * p.size;
          col = dust;
        }
        s.position.set(x, y, z); s.scale.set(size, size, 1); s.material.color.copy(col);
        s.material.opacity = fade * smooth(age / 0.25) * (p.part === 'base' ? 0.6 * (1 - smooth((age - 2) / 4)) : 0.92);
      }
      if (!after) continue;
      const left = NUKE.secs - age, on = Math.min(smooth(age / 0.6), smooth(left / 2));
      e.stain.material.opacity = on * (0.86 + 0.14 * Math.sin(now / 260));
      e.green.material.opacity = on;
      const pos = e.green.geometry.attributes.position;
      e.seeds.forEach((s, i) => { const h = (s.h + (now / 1000) * s.v) % 1; pos.setXYZ(i, Math.cos(s.a + h) * s.r * R * 0.95, h * 190 * WS, Math.sin(s.a + h) * s.r * R * 0.95); });
      pos.needsUpdate = true;
    }
  };
}

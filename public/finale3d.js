// finale3d.js - the last picture of a match: the battlefield turns out to be a board game on a table, and two generals are laughing over it.
// Everything is a pure function of the time t (seconds since the start of the scene), so that game.js only has to count seconds:
//   camera path (from where the briefing left it, back and up, to a three-quarter view over the table), the dissolve (a ring with a ragged cyan edge
//   runs out from the field and uncovers the table in a dark room), the laughing. Drawing only; nothing here touches the match.
import * as THREE from 'three';
import { buildSoldier, poseSoldier } from './model-soldier.js';
import { teamShades } from './colors.js';

export const FINALE = { total: 11.9, rise: 2.0, dissolve0: 1.5, dissolve1: 4.1, laugh0: 3.4, fade0: 7.0, fade1: 8.4 }; // seconds
const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;

function woodTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#6b4a2b'; g.fillRect(0, 0, 512, 512);
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 90; i++) { const y = r() * 512, h = 2 + r() * 9; g.fillStyle = `rgba(${r() < 0.5 ? '40,24,10' : '150,104,60'},${0.08 + r() * 0.16})`; g.fillRect(0, y, 512, h); }
  for (let i = 0; i < 10; i++) { g.fillStyle = 'rgba(30,18,8,.5)'; g.fillRect(0, i * 51.2, 512, 1.5); } // the seams between the planks
  for (let i = 0; i < 14; i++) { const x = r() * 512, y = r() * 512; g.strokeStyle = 'rgba(40,24,10,.35)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x, y, 10 + r() * 14, 3 + r() * 3, 0, 0, 6.3); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function dieTexture(n) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#f2ead6'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#16120d';
  const P = { 1: [[.5, .5]], 2: [[.28, .28], [.72, .72]], 3: [[.28, .28], [.5, .5], [.72, .72]], 4: [[.28, .28], [.72, .28], [.28, .72], [.72, .72]], 5: [[.28, .28], [.72, .28], [.5, .5], [.28, .72], [.72, .72]], 6: [[.28, .25], [.72, .25], [.28, .5], [.72, .5], [.28, .75], [.72, .75]] };
  for (const [x, y] of P[n]) { g.beginPath(); g.arc(x * 64, y * 64, 6, 0, 6.3); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** kit: { scene, ZG, camera, K, HX, HZ, PY, hemi, sun, getDesert() }. Returns { start(colors), stop(), apply(t, camera) }. */
export function createFinale(kit) {
  const { scene, K, HX, HZ, PY } = kit;
  const FXw = HX * K, FZw = HZ * K; // half sizes of the field in world units
  const TX = FXw * 1.75, TZ = FZw * 2.7, TOP = PY * K - 0.03; // half sizes of the table, height of its top
  const U = { uR: { value: 0 }, uA: { value: 1 }, uE: { value: new THREE.Vector3(1, FXw / FZw, 0) } }; // dissolve radius (world), edge scale
  const root = new THREE.Group(); root.visible = false; scene.add(root);
  const mats = [];
  /** A standard material that is cut away outside a growing ellipse round the field, with a ragged, glowing cyan edge. */
  function mat(opts) {
    const m = new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.85, metalness: 0.02, ...opts });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uR = U.uR; sh.uniforms.uA = U.uA;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform float uR; uniform float uA; varying vec3 vWP;
float hsh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float nz(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(hsh(i), hsh(i+vec2(1,0)), f.x), mix(hsh(i+vec2(0,1)), hsh(i+vec2(1,1)), f.x), f.y); }
float dis(){ vec2 q = vec2(vWP.x * ${(FZw / FXw).toFixed(5)}, vWP.z); return length(q) + (nz(vWP.xz * 1.7) - 0.5) * 1.6 + (hsh(floor(vWP.xz * 14.0)) - 0.5) * 0.35; }`)
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (uA > 0.5 && dis() > uR) discard;')
        .replace('#include <dithering_fragment>', '#include <dithering_fragment>\nif (uA > 0.5) { float e = smoothstep(0.55, 0.0, uR - dis()); gl_FragColor.rgb += vec3(0.25, 0.85, 1.0) * e * 1.4; }');
    };
    mats.push(m); return m;
  }
  const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  const keep = (o) => { o.traverse((c) => { c.userData.parts = true; c.castShadow = false; }); return o; }; // `parts`: the model view leaves it out

  // ----- the table -----
  const wood = woodTexture(); wood.repeat.set(5, 3);
  const top = box(TX * 2, 0.5, TZ * 2, mat({ map: wood })); top.position.y = TOP - 0.25;
  const rim = box(TX * 2 + 0.5, 0.35, TZ * 2 + 0.5, mat({ color: 0x3e2a17 })); rim.position.y = TOP - 0.5;
  const cloth = box(FXw * 2.2, 0.02, FZw * 2.3, mat({ color: 0x1f3b2a, roughness: 1 })); cloth.position.y = TOP + 0.011; // a green playing mat under the field
  root.add(top, rim, cloth);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(160, 24), new THREE.MeshBasicMaterial({ color: 0x0b0806 })); floor.rotation.x = -Math.PI / 2; floor.position.y = TOP - 9; root.add(floor);
  // dice, a pencil and a cup of dice lie on the table
  const dice = [];
  const pips = [3, 5, 2, 6, 4, 1];
  const dieMats = pips.map((n) => mat({ map: dieTexture(n), roughness: 0.4 }));
  for (const [x, z, ry, size] of [[FXw * 1.2, TZ * 0.55, 0.5, 0.7], [FXw * 1.2 + 1.1, TZ * 0.55 + 0.6, 1.1, 0.7], [-FXw * 1.35, -TZ * 0.5, 0.2, 0.7]]) {
    const d = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), dieMats); d.position.set(x, TOP + size / 2, z); d.rotation.y = ry; root.add(d); dice.push(d);
  }
  const pencil = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.2, 6), mat({ color: 0xd9a227 })); pencil.rotation.z = Math.PI / 2; pencil.rotation.y = 0.6; pencil.position.set(-FXw * 1.2, TOP + 0.08, TZ * 0.4); root.add(pencil);

  // ----- the generals: the soldier figures of the game, dressed as generals (buildSoldier with `general`, model-soldier.js) -----
  const SG = 0.65, HANDZ = 9.4; // scale of the figure (he is about 9 world units tall), height of the hands on the table in model units
  const matCache = new Map(), matOf = (col) => matCache.get(col) || matCache.set(col, mat(col === 'vc' ? { vertexColors: true, roughness: 0.8 } : { color: col, roughness: 0.8 })).get(col);
  const gens = [];
  const COATS = [['#59603a', '#2f3320', false], ['#4a5764', '#262d34', true]];
  function makeGenerals(colors) {
    for (const g of gens) root.remove(g.G);
    gens.length = 0;
    [1, -1].forEach((side, i) => {
      const hex = '#' + new THREE.Color(colors[i]).getHexString(), sh = teamShades(hex), [coat, cap, flair] = COATS[i];
      const G = new THREE.Group(), man = new THREE.Group(); G.add(man);
      const R = { gen: true, hat: 'peak', hatCol: cap, jacket: coat, shirt: '#e8e1cc', trousers: cap, band: hex, flair };
      const d = buildSoldier({ g: man, mat: matOf, S: SG, sh, armed: false, general: R, grip: [[6.2, 2.6, HANDZ], [6.2, -2.6, HANDZ]] });
      G.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2; // the figure looks along +x: turn him to the field
      G.position.set(0, TOP - (HANDZ - 0.7) * SG, side * (TZ + 1.9));
      root.add(G);
      // the champagne flute: in the right hand of the first general, in the left hand of the second (so that, facing each other at the toast, the two glasses meet on one line)
      const gi = i, hand = d.arms[gi], glass = flute(), hp = [[6.2, 2.6, HANDZ], [6.2, -2.6, HANDZ]];
      hand.e.children[0].add(glass); glass.position.set(0.1 * SG, 7.7 * SG, hand.sho.z * SG); // the palm, in the frame of the forearm (model units × SG)
      d.grip = hp; // the hands are moved by apply(): the arrays are read by poseSoldier on every call
      keep(G);
      gens.push({ G, man, d, side, gi, sg: gi === 0 ? 1 : -1, glass, hp, seed: side > 0 ? 0 : 1.7, home: { x: 0, z: side * (TZ + 1.9), ry: G.rotation.y } });
    });
    floor.position.y = TOP - HANDZ * SG - 0.03;
  }
  /** A champagne flute, the hand around the stem (origin): foot, stem, a tall thin bowl of glass with the golden wine in it. */
  function flute() {
    const g = new THREE.Group();
    const glassM = mat({ color: 0xdfeef5, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.38 }); glassM.depthWrite = false;
    const wine = mat({ color: 0xf0c75a, roughness: 0.25, emissive: 0x6a4a08, emissiveIntensity: 0.5 });
    const cyl = (rt, rb, h, y, m) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 10), m); o.position.y = y; g.add(o); return o; };
    cyl(0.3, 0.3, 0.05, -0.55, glassM); cyl(0.04, 0.04, 1.0, 0, glassM); // foot, stem
    cyl(0.27, 0.07, 1.5, 1.2, glassM); cyl(0.235, 0.065, 1.05, 1.0, wine); // bowl, wine
    return g;
  }
  // the ice bucket with the bottle on the table, at the end where the two generals meet for the toast (the staging of the closing minutes, see stage())
  const bucket = new THREE.Group();
  { const steel = mat({ color: 0xc9ced3, roughness: 0.3, metalness: 0.6 });
    const part = (geo, m, y) => { const o = new THREE.Mesh(geo, m); o.position.y = y; bucket.add(o); };
    part(new THREE.CylinderGeometry(0.85, 0.62, 1.3, 12), steel, 0.65);
    part(new THREE.CylinderGeometry(0.78, 0.78, 0.06, 12), mat({ color: 0xf4fbff, roughness: 0.6 }), 1.28); // the ice
    part(new THREE.CylinderGeometry(0.2, 0.22, 1.5, 10), mat({ color: 0x143a22, roughness: 0.3 }), 1.9); // the bottle
    part(new THREE.CylinderGeometry(0.085, 0.2, 0.55, 10), mat({ color: 0x143a22, roughness: 0.3 }), 2.9);
    part(new THREE.CylinderGeometry(0.1, 0.1, 0.34, 10), mat({ color: 0xd9a227, roughness: 0.3, metalness: 0.5 }), 3.3); // the foil on the cork
    bucket.position.set(0, TOP, TZ - 0.8); root.add(bucket); keep(bucket); }
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const leg = box(1.6, HANDZ * SG, 1.6, mat({ color: 0x3e2a17 })); leg.position.set(x * (TX - 1.2), TOP - 0.5 - HANDZ * SG / 2, z * (TZ - 1.2)); root.add(leg); }
  makeGenerals([0x2f78ff, 0xff3b3b]);
  keep(root);

  // lamp over the table and the room
  const lamp = new THREE.SpotLight(0xffd8a0, 0, 0, 0.75, 0.75, 0); lamp.position.set(0, 24, 3); lamp.target.position.set(0, 0, 0); root.add(lamp, lamp.target);
  const fill = new THREE.PointLight(0x8aa6c8, 0, 0, 0); fill.position.set(-TX * 1.2, 9, TZ * 1.6); root.add(fill);
  const saved = {};
  let started = false, from = null;

  function start(colors) {
    if (started) return; started = true;
    const D = kit.getDesert();
    saved.bg = scene.background; saved.fog = scene.fog; saved.env = D ? D.env.visible : null;
    if (D) D.env.visible = false;
    scene.background = new THREE.Color(0x0b0806); scene.fog = new THREE.Fog(0x0b0806, 55, 190);
    if (colors) makeGenerals(colors);
    kit.hemi.intensity = 0.5; kit.sun.intensity = 1.05; lamp.intensity = 5.5; fill.intensity = 0.9;
    root.visible = true; U.uR.value = 0; U.uA.value = 1; from = null;
    staged = false; tailT0 = null; // makeGenerals put the men at their places at the two ends again
  }
  function stop() {
    if (!started) return; started = false; root.visible = false; U.uA.value = 0; lamp.intensity = 0; fill.intensity = 0; stage(false); tailT0 = null;
    const D = kit.getDesert(); if (D && saved.env !== null) D.env.visible = saved.env;
    scene.background = saved.bg; scene.fog = saved.fog; // the caller runs applySkin() for the light
  }

  const tmp = new THREE.Vector3(), look = new THREE.Vector3();
  /** Poses the camera and the figures for the time t. */
  function apply(t, camera) {
    if (!started) return;
    if (!from) { from = { p: camera.position.clone(), l: tmp.set(0, 0, 0).clone(), fov: camera.fov }; const d = camera.position.length(); from.d = d; }
    const rise = ease(t / FINALE.rise), settle = ease((t - 1.2) / 5.8);
    // end pose: three quarters from the end of the table, above it; slow push-in while the generals laugh
    const endP = new THREE.Vector3(TX * 2.25, FZw * 3.7, TZ * 1.05), endL = new THREE.Vector3(0, FZw * 1.0, 0);
    const push = ease((t - FINALE.laugh0) / (FINALE.fade1 - FINALE.laugh0));
    const e = ease((t - 0.3) / 5.2);
    const p = tmp.copy(from.p).lerp(endP, e); p.y += Math.sin(Math.PI * Math.min(1, e)) * FZw * 1.6; // the way back swings up first
    p.lerp(endL, push * 0.18);
    // the closing minutes (Bene 21.12.2026): once the scene has run out (t = total) the statistics are on screen over the table. From then on the clock is the wall clock: the camera
    // goes round the table very slowly, and the two generals stay face to face at their two sides of it, laugh and toast each other across the table with champagne
    const tail = t >= FINALE.total - 1e-3;
    if (tail && tailT0 === null) tailT0 = performance.now();
    const e2 = tail ? (performance.now() - tailT0) / 1000 : 0;
    stage(tail);
    look.copy(from.l).lerp(endL, settle);
    if (tail) {
      // the start is behind the black of the fade, so the camera may begin anywhere: from the long side of the end of the table, where the two stand in profile
      const zc = 0, R = Math.hypot(p.x, p.z - zc) * 1.32;
      const ang = Math.PI / 2 - 0.2 + ORBIT_W * e2 * ease(e2 / 4); // eased in: no jerk at the start of the statistics
      p.x = Math.cos(ang) * R; p.z = zc + Math.sin(ang) * R; p.y = p.y * 1.3 +Math.sin(e2 * 0.17) * FZw * 0.28; // a slow rise and fall on the way round
      look.set(0, FZw * 1.0, zc);
    }
    camera.position.copy(p); camera.lookAt(look); camera.updateMatrixWorld(true);
    camera.fov = lerp(from.fov, 30, rise); camera.updateProjectionMatrix();
    // the dissolve: radius from the field's edge to beyond the table
    const k = ease((t - FINALE.dissolve0) / (FINALE.dissolve1 - FINALE.dissolve0));
    U.uR.value = lerp(FZw * 0.2, Math.hypot(TX * FZw / FXw, TZ) * 1.25, k);
    if (k >= 1) U.uA.value = 0;
    // the laughing
    const lh = ease((t - FINALE.laugh0) / 0.5); // they go on laughing to the end (the statistics are shown over it)
    for (const g of gens) {
      toast(g, t, e2, tail);
      const w = t * 12 + g.seed * 5, bob = Math.sin(w) * 0.5 + Math.sin(w * 1.7 + 1) * 0.5, big = Math.sin(t * 2.3 + g.seed) * 0.5 + 0.5; // a fit of laughing that swells and ebbs
      poseSoldier(g.d, 0, 0, 0, 1000 + t * 1000, 0.3, 0.5, false); // keeps the hands on the table
      g.man.position.y = lh * Math.abs(bob) * 0.35; // he shakes
      g.man.rotation.z = lh * Math.sin(w * 0.8) * 0.03;
      g.d.hd.rotation.z += lh * (0.35 + 0.25 * big) + lh * Math.sin(w * 1.3) * 0.06; // the head goes back
      g.d.hd.rotation.x += lh * Math.sin(w * 0.5 + g.seed) * 0.08;
      g.d.hd.rotation.y += -g.side * 0.55 * ease((t - 1.5) / 2.5) * (tail ? 0 : 1); // and turns to the camera (at the toast he looks at the other one)
      g.d.hd.rotation.z += g.sip * 0.3; // the head goes back to drink
      g.G.updateMatrixWorld(true); // the flute stays upright in the hand, tilted only for the sip
      g.glass.parent.getWorldQuaternion(qw); qw.invert().multiply(tq.setFromAxisAngle(AXZ, (tail ? (g.gi === 0 ? 1 : -1) : 0) * 0.95 * g.sip)); g.glass.quaternion.copy(qw);
    }
  }
  // ----- the toast -----
  const ORBIT_W = 0.09; // rad/s of the camera round the table (a lap in about 70 s)
  const AXZ = new THREE.Vector3(0, 0, 1), qw = new THREE.Quaternion(), tq = new THREE.Quaternion();
  let tailT0 = null, staged = false;
  /** Before the end: the generals at the two ends of the table, facing each other over the field. Afterwards: both at the same end, face to face, the bucket between them and the table. */
  function stage(on) {
    if (on === staged) return; staged = on;
    for (const g of gens) {
      if (!on) { g.G.position.x = g.home.x; g.G.position.z = g.home.z; g.G.rotation.y = g.home.ry; continue; }
      g.G.position.x = g.home.x; g.G.position.z = g.home.z; g.G.rotation.y = g.home.ry; // Bene 22.12.2026: they stay at their two sides of the table, face to face, and toast across it
    }
  }
  const TOAST_X = 3.0, mix = (a, b, k) => a + (b - a) * k;
  const REST_G = [3.4, 2.8, 10.4], TOAST_G = [4.0, 2.7, 15.4], SIP_G = [2.7, 1.0, 12.9], FREE = [2.3, 3.0, 8.8];
  /** Moves the hands of a general (g.hp) and the flute for the time t: before the end the glass is raised to the other across the table; at the end the toast goes round in a cycle:
   *  glasses up, a clink, a pause, the sip with the head back, glasses down. g.sip: 0..1, how far the glass is at the mouth. */
  function toast(g, t, e2, tail) {
    const gh = g.hp[g.gi], fh = g.hp[1 - g.gi], sg = g.sg, fs = -sg;
    g.sip = 0;
    if (!tail) { // hands on the table, the glass raised a little to the other over the field before the picture fades
      const k = ease((t - 4.4) / 0.8);
      gh[0] = mix(6.2, 6.8, k); gh[1] = sg * 2.6; gh[2] = mix(HANDZ, 15.2, k);
      fh[0] = 6.2; fh[1] = fs * 2.6; fh[2] = HANDZ;
      return;
    }
    const CYC = 5.4, u = e2 < 0.8 ? -1 : (((e2 - 0.8) % CYC) + CYC) % CYC / CYC;
    let pT = 0, pS = 0;
    if (u >= 0 && u < 0.46) pT = ease(u / 0.14);
    else if (u >= 0.46 && u < 0.7) { const a = ease((u - 0.46) / 0.12); pT = 1 - a; pS = a; }
    else if (u >= 0.7) pS = 1 - ease((u - 0.7) / 0.14);
    const clink = u > 0.18 && u < 0.3 ? Math.sin(Math.PI * (u - 0.18) / 0.12) : 0; // the glasses touch
    for (let c = 0; c < 3; c++) gh[c] = REST_G[c] + (TOAST_G[c] - REST_G[c]) * pT + (SIP_G[c] - REST_G[c]) * pS;
    gh[0] += 0.4 * clink; gh[1] *= sg; gh[2] += 0.12 * Math.sin(e2 * 3.1 + g.seed);
    const w = e2 * 11 + g.seed * 5; // the other hand rests on the belly and shakes with the laughter
    fh[0] = FREE[0]; fh[1] = fs * FREE[1]; fh[2] = FREE[2] + 0.35 * Math.abs(Math.sin(w * 0.8));
    g.sip = pS;
  }
  return { start, stop, apply, total: FINALE.total, get active() { return started; } };
}

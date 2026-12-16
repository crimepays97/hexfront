// finale3d.js - the last picture of a match: the battlefield turns out to be a board game on a table, and two generals are laughing over it.
// Everything is a pure function of the time t (seconds since the start of the scene), so that game.js only has to count seconds:
//   camera path (from where the briefing left it, back and up, to a three-quarter view over the table), the dissolve (a ring with a ragged cyan edge
//   runs out from the field and uncovers the table in a dark room), the laughing. Drawing only; nothing here touches the match.
import * as THREE from 'three';

export const FINALE = { total: 9.2, rise: 2.0, dissolve0: 1.5, dissolve1: 4.1, laugh0: 3.4, fade0: 7.0, fade1: 8.4 }; // seconds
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

  // ----- a general -----
  const SKIN = 0xd9a77e;
  /** side: +1 stands on the +z edge (looks to -z), -1 the other one. coat/trim: colours; flair: a variant of the face (moustache or whiskers). */
  function general(side, coat, band, flair) {
    const G = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(), arms = [];
    const mCoat = mat({ color: coat }), mDark = mat({ color: 0x1b1812 }), mGold = mat({ color: 0xd8b13a, roughness: 0.35, metalness: 0.5 }), mSkin = mat({ color: SKIN }), mBand = mat({ color: band, roughness: 0.6 });
    const S = FZw * 0.85; // the figure is as tall as the field is deep
    // torso (a chest that tapers to the belt), leaning forward over the table edge
    const chest = new THREE.Mesh(new THREE.CylinderGeometry(S * 0.56, S * 0.46, S * 1.05, 6), mCoat); chest.scale.z = 0.66; chest.position.y = S * 0.55; body.add(chest);
    const belly = box(S * 0.98, S * 0.5, S * 0.66, mCoat); belly.position.y = -S * 0.1; body.add(belly);
    const belt = box(S * 1.02, S * 0.1, S * 0.7, mDark); belt.position.y = S * 0.14; body.add(belt);
    const buckle = box(S * 0.14, S * 0.12, S * 0.05, mGold); buckle.position.set(0, S * 0.14, -S * 0.36); body.add(buckle);
    const collar = box(S * 0.5, S * 0.12, S * 0.4, mat({ color: 0xece4cf })); collar.position.y = S * 1.1; body.add(collar);
    for (const sx of [-1, 1]) { // shoulder boards and the arm band in the team colour
      const ep = box(S * 0.3, S * 0.05, S * 0.18, mGold); ep.position.set(sx * S * 0.52, S * 1.04, 0); ep.rotation.z = sx * -0.25; body.add(ep);
    }
    // medals on the left chest: a row of small gold and red plates
    for (let i = 0; i < 5; i++) { const md = box(S * 0.085, S * 0.1, S * 0.03, i % 2 ? mat({ color: 0xb21f2d }) : mGold); md.position.set(-S * 0.3 + i * S * 0.1, S * 0.82 - (i % 2) * S * 0.07, -S * 0.34); md.rotation.z = (i - 2) * 0.05; body.add(md); }
    const sash = box(S * 0.12, S * 1.0, S * 0.04, mBand); sash.position.set(S * 0.12, S * 0.58, -S * 0.345); sash.rotation.z = 0.42; body.add(sash);
    // arms: upper arm from the shoulder, forearm lying on the table edge, a fist
    for (const sx of [-1, 1]) {
      const sh = new THREE.Group(); sh.position.set(sx * S * 0.62, S * 0.98, 0);
      const up = box(S * 0.26, S * 0.78, S * 0.26, mCoat); up.position.y = -S * 0.34; sh.add(up);
      const el = new THREE.Group(); el.position.y = -S * 0.72; sh.add(el);
      const fo = box(S * 0.23, S * 0.23, S * 0.72, mCoat); fo.position.z = -S * 0.34; el.add(fo);
      const cuff = box(S * 0.26, S * 0.26, S * 0.12, mBand); cuff.position.z = -S * 0.62; el.add(cuff);
      const fist = box(S * 0.25, S * 0.25, S * 0.24, mSkin); fist.position.z = -S * 0.78; el.add(fist);
      sh.rotation.x = -0.55; el.rotation.x = 0.55 + 0.0; arms.push({ sh, el, sx }); body.add(sh);
    }
    // head
    head.position.set(0, S * 1.32, -S * 0.05);
    const skull = new THREE.Mesh(new THREE.IcosahedronGeometry(S * 0.34, 1), mSkin); skull.scale.set(1, 1.08, 0.98); head.add(skull);
    const nose = box(S * 0.09, S * 0.16, S * 0.14, mSkin); nose.position.set(0, -S * 0.02, -S * 0.34); head.add(nose);
    const mouthPivot = new THREE.Group(); mouthPivot.position.set(0, -S * 0.17, -S * 0.3); head.add(mouthPivot);
    const mouth = box(S * 0.26, S * 0.14, S * 0.06, mat({ color: 0x3a0d0d })); mouth.position.y = -S * 0.05; mouthPivot.add(mouth);
    const teeth = box(S * 0.22, S * 0.04, S * 0.065, mat({ color: 0xf2efe6 })); teeth.position.y = S * 0.01; mouthPivot.add(teeth);
    for (const sx of [-1, 1]) { // closed laughing eyes: two small arcs (tilted bars), eyebrows
      const eye = box(S * 0.13, S * 0.025, S * 0.03, mDark); eye.position.set(sx * S * 0.13, S * 0.07, -S * 0.325); eye.rotation.z = sx * 0.35; head.add(eye);
      const brow = box(S * 0.16, S * 0.045, S * 0.05, mat({ color: flair ? 0xcfcfcf : 0x2a2018 })); brow.position.set(sx * S * 0.14, S * 0.15, -S * 0.31); brow.rotation.z = sx * -0.2; head.add(brow);
      const ear = box(S * 0.06, S * 0.14, S * 0.1, mSkin); ear.position.set(sx * S * 0.34, 0, 0); head.add(ear);
    }
    if (!flair) { const mo = box(S * 0.34, S * 0.05, S * 0.08, mat({ color: 0x2a2018 })); mo.position.set(0, -S * 0.1, -S * 0.33); head.add(mo); for (const sx of [-1, 1]) { const tip = box(S * 0.1, S * 0.04, S * 0.06, mat({ color: 0x2a2018 })); tip.position.set(sx * S * 0.2, -S * 0.08, -S * 0.32); tip.rotation.z = sx * -0.5; head.add(tip); } }
    else for (const sx of [-1, 1]) { const w = box(S * 0.1, S * 0.3, S * 0.1, mat({ color: 0xdadada })); w.position.set(sx * S * 0.3, -S * 0.1, -S * 0.2); head.add(w); } // white side whiskers
    // peaked cap with a gold badge
    const cap = new THREE.Group(); cap.position.y = S * 0.26; cap.rotation.x = -0.12;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(S * 0.34, S * 0.4, S * 0.2, 8), mCoat); crown.position.y = S * 0.08; cap.add(crown);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(S * 0.48, S * 0.4, S * 0.06, 8), mCoat); disc.position.y = S * 0.2; cap.add(disc);
    const capBand = new THREE.Mesh(new THREE.CylinderGeometry(S * 0.405, S * 0.415, S * 0.07, 8), mDark); capBand.position.y = -S * 0.0; cap.add(capBand);
    const visor = box(S * 0.46, S * 0.03, S * 0.26, mDark); visor.position.set(0, -S * 0.04, -S * 0.42); visor.rotation.x = 0.1; cap.add(visor);
    const badge = box(S * 0.11, S * 0.11, S * 0.03, mGold); badge.position.set(0, S * 0.04, -S * 0.42); cap.add(badge);
    head.add(cap);
    body.add(head);
    // the body leans over the table edge, the figure faces the field
    G.add(body); body.rotation.x = 0.28;
    G.rotation.y = side > 0 ? 0 : Math.PI; // the figure's front is -z; the one on the -z side turns round
    G.position.set(0, TOP - S * 0.35, side * (TZ + S * 0.52));
    return { G, body, head, arms, mouthPivot, S, side, seed: side > 0 ? 0 : 1.7 };
  }
  const gens = [general(1, 0x59603a, 0x2f78ff, false), general(-1, 0x4a5764, 0xff3b3b, true)];
  for (const g of gens) root.add(g.G);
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
    if (colors) { gens[0].G.traverse((o) => { if (o.material && o.material.color && o.material.color.getHex() === 0x2f78ff) o.material.color.set(colors[0]); }); gens[1].G.traverse((o) => { if (o.material && o.material.color && o.material.color.getHex() === 0xff3b3b) o.material.color.set(colors[1]); }); }
    kit.hemi.intensity = 0.5; kit.sun.intensity = 1.05; lamp.intensity = 5.5; fill.intensity = 0.9;
    root.visible = true; U.uR.value = 0; U.uA.value = 1; from = null;
  }
  function stop() {
    if (!started) return; started = false; root.visible = false; U.uA.value = 0; lamp.intensity = 0; fill.intensity = 0;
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
    p.lerp(endL, push * 0.18); camera.position.copy(p);
    look.copy(from.l).lerp(endL, settle); camera.lookAt(look); camera.updateMatrixWorld(true);
    camera.fov = lerp(from.fov, 30, rise); camera.updateProjectionMatrix();
    // the dissolve: radius from the field's edge to beyond the table
    const k = ease((t - FINALE.dissolve0) / (FINALE.dissolve1 - FINALE.dissolve0));
    U.uR.value = lerp(FZw * 0.2, Math.hypot(TX * FZw / FXw, TZ) * 1.25, k);
    if (k >= 1) U.uA.value = 0;
    // the laughing
    const lh = ease((t - FINALE.laugh0) / 0.5) * (1 - ease((t - (FINALE.fade0 + 0.4)) / 1.2));
    for (const g of gens) {
      const w = t * 12 + g.seed * 5, bob = Math.sin(w) * 0.5 + Math.sin(w * 1.7 + 1) * 0.5, big = Math.sin(t * 2.3 + g.seed) * 0.5 + 0.5; // a fit of laughing that swells and ebbs
      g.body.rotation.x = 0.28 - lh * (0.1 + 0.08 * big) + lh * bob * 0.035;
      g.body.position.y = lh * Math.abs(bob) * g.S * 0.03;
      g.head.rotation.x = -lh * (0.42 + 0.22 * big) + lh * Math.sin(w * 1.3) * 0.05;
      g.head.rotation.y = -g.side * 0.8 * ease((t - 1.5) / 2.5); // the head turns to the camera
      g.head.rotation.z = lh * Math.sin(w * 0.5 + g.seed) * 0.09;
      g.mouthPivot.scale.y = 0.35 + lh * (0.65 + 0.35 * bob);
      g.arms.forEach((ar, i) => { // one fist slaps the table, the other hand holds the belly
        const slap = i === (g.side > 0 ? 0 : 1) ? Math.max(0, Math.sin(t * 5.1 + g.seed)) : 0;
        ar.sh.rotation.x = -0.55 + lh * (slap * 0.55 + Math.sin(w * 0.9 + i) * 0.04);
        ar.el.rotation.x = 0.55 - lh * slap * 0.3;
      });
    }
  }
  return { start, stop, apply, total: FINALE.total, get active() { return started; } };
}

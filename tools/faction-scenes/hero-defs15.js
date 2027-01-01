// hero-defs15.js - menu pictures made anew after historical photographs (Bene 02.01.2027). Dev only, rendered by show-new.mjs in the high-quality mode.
// Homages: own town, own flags, own men, no real people. Composition and arrangement by the AI.
import { LOGO } from '/faction-logos.js';
import { mushroom, ring, embers } from '/nuke-look.js';
const A = window.__api, { THREE, V, R } = A, H = window.__hero, SC = window.SCENES, { hqMatFor, M } = window.__site;
const { light, arm, hand, bend, rod, noGun, mesh, shot, column, burst, haze, signTex } = H;
const own = (c) => { A.current.own = c; A.current.enemy = '#6f747c'; };
const surf = (col, id, o = {}) => hqMatFor(new THREE.MeshLambertMaterial({ color: col, ...o }), M[id]);
const box = (scene, w, h, d, col, id, p, ry = 0, rz = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), surf(col, id)); m.position.copy(p); m.rotation.set(0, ry, rz, 'YXZ'); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
const turned = (scene, profile, col, id, p, s = 1) => { const m = new THREE.Mesh(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r * s, y * s)), 28), surf(col, id)); m.position.copy(p); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
const add = (p, x, y, z) => p.clone().add(V(x, y, z));

/* the flag over the citadel, after the photograph of 2 May 1945 on the roof of the Reichstag: seen from behind and above, a man crouched on an ornament of the roof
 * leans out with the flag over the street, another holds him, two stand on the parapet behind; at the right edge the dark corner tower; below the burning town. In black and white. */
SC.krasny12 = async () => { own('#e2ae1c');
  const Z = await shot({ mood: { sky: [[0, '#8f8f8f'], [0.3, '#b4b4b4'], [0.5, '#d6d6d6'], [1, '#8a8a8a']], fog: ['#c4c4c4', 60, 520], sun: ['#ffffff', 3.3, V(-46, 40, 52)], hemi: ['#f0f0f0', '#5a5a5a', 1.15] }, from: [9600, 1250, 66], to: [8560, 2800, 24], fov: 52, sun: [2.3, 0.62], box: 200, at: 70 }), { scene, S, cam, pt } = Z;
  // the town burns: smoke over the roofs, fires in the streets, the air thick behind them
  for (const [x, y, h, r] of [[8200, 2300, 38, 4], [9050, 3050, 30, 3.5], [7600, 3300, 46, 5], [9700, 3900, 44, 5], [6900, 2500, 40, 4], [8700, 4300, 52, 6], [10400, 3100, 34, 4], [7900, 4700, 50, 6]]) column(scene, S.P(x, y, 2), h, r, { col: '#3a3a3a', top: '#8c8c8c', op: 0.6, lx: 0.5 });
  for (const [x, y] of [[8400, 2450], [9000, 3000], [7700, 3200], [9500, 3800]]) burst(scene, S.P(x, y, 3), 3.2, { light: 0.4 });
  haze(scene, S.P(6000, 4200, 2), S.P(11000, 5200, 16), 40, 34, '#d0d0d0', 0.14); haze(scene, S.P(7400, 2800, 1), S.P(9800, 3400, 6), 18, 16, '#b8b8b8', 0.1);
  const STN = '#9a948a', DK = '#5c574f', LT = '#b4aea2';
  // the foot: a turned ornament of the roof, on it the man with the flag
  const base = pt(0.735, 0.775, 8.4);
  turned(scene, [[0.01, 0], [0.5, -0.02], [0.56, -0.16], [0.34, -0.26], [0.26, -0.5], [0.5, -0.72], [0.62, -1.05], [0.44, -1.4], [0.3, -1.55], [0.72, -1.72], [0.78, -2.05], [0.72, -2.2], [0.72, -7]], STN, 'sandstone', base);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; const p = add(base, Math.cos(a) * 0.55, -0.9, Math.sin(a) * 0.55); const m = box(scene, 0.14, 0.5, 0.14, DK, 'sandstone', p, -a); m.rotation.z = 0.22; } // the leaves round it
  // the parapet behind, running back to the left, with balusters and a broad coping
  const run = (a, b, n, drop) => { const d = b.clone().sub(a), ry = Math.atan2(-d.z, d.x), len = d.length(), mid = a.clone().add(b).multiplyScalar(0.5), rz = Math.atan2(d.y, Math.hypot(d.x, d.z));
    box(scene, len, 0.22, 0.75, LT, 'sandstone', add(mid, 0, 0.86, 0), ry, rz); box(scene, len, 0.14, 0.62, DK, 'sandstone', add(mid, 0, 0.7, 0), ry, rz); box(scene, len, 0.3, 0.7, STN, 'plasterOld', add(mid, 0, -0.06, 0), ry, rz); box(scene, len, drop, 0.55, STN, 'plasterOld', add(mid, 0, -0.2 - drop / 2, 0), ry, rz);
    for (let i = 0; i < n; i++) turned(scene, [[0.13, 0.08], [0.09, 0.14], [0.17, 0.3], [0.13, 0.42], [0.07, 0.56], [0.12, 0.62], [0.13, 0.68]], LT, 'plaster', a.clone().lerp(b, (i + 0.5) / n)); };
  const q0 = pt(0.79, 0.64, 10), q1 = pt(0.93, 0.6, 9), q2 = pt(0.745, 0.5, 17);
  run(q0, q1, 4, 6); run(q2, q0, 13, 7);
  // pinnacles on the parapet
  for (const p of [q0, q2, q0.clone().lerp(q2, 0.55)]) { box(scene, 0.75, 0.9, 0.75, STN, 'sandstone', add(p, 0, 0.55, 0), 0.4); box(scene, 0.95, 0.16, 0.95, LT, 'sandstone', add(p, 0, 1.08, 0), 0.4); turned(scene, [[0.34, 0], [0.2, 0.12], [0.32, 0.36], [0.24, 0.62], [0.08, 0.86], [0.14, 0.98], [0.01, 1.22]], DK, 'sandstone', add(p, 0, 1.16, 0)); }
  // the corner tower at the right edge: dark, with rings of mouldings
  { const at = (v) => pt(0.962, v, 9.0), seg = (v, w, h, c) => box(scene, w, h, w, c, 'sandstone', at(v), 0.5); seg(0.99, 2.0, 2.2, DK); seg(0.86, 1.75, 0.3, STN); seg(0.72, 1.15, 2.4, DK); seg(0.58, 1.6, 0.34, STN); seg(0.46, 1.0, 2.0, DK); seg(0.35, 1.35, 0.28, STN); seg(0.27, 0.7, 1.3, DK); turned(scene, [[0.5, 0], [0.28, 0.2], [0.46, 0.55], [0.3, 0.9], [0.09, 1.25], [0.16, 1.4], [0.01, 1.7]], DK, 'sandstone', at(0.2)); for (const v of [0.64, 0.52, 0.78]) for (let i = 0; i < 3; i++) box(scene, 0.17, 0.75, 0.17, STN, 'sandstone', add(at(v), -0.62 + i * 0.13, 0, 0.5 + i * 0.1), 0.5); }
  for (let i = 0; i < 90; i++) { const p = pt(R(0.66, 1), R(0.86, 1.05), R(8.2, 10.5)); box(scene, R(0.08, 0.5), R(0.06, 0.3), R(0.08, 0.4), i % 2 ? STN : DK, 'plaster', p, R(0, 3), R(-0.5, 0.5)); } // broken stone round the foot
  // two stand on the parapet behind, looking out
  for (const [t, a, k] of [[0.28, 2.9, 'rek1'], [0.76, 3.4, 'rek2']]) Z.man(k, add(q0.clone().lerp(q2, t), 0, 0.98, 0), 0, a, { s: 15, ex: { tg: 0, rc: 0 } });
  // the man with the flag: crouched on the ornament, leaning out to the left, the pole in both hands
  const m1 = noGun(Z.man('rek0', add(base, 0, 0.02, 0), 0, 3.45, { s: 16.5, ex: { tg: 0, rc: 0 } })); bend(m1, { hips: [1.25, 0.35], knees: [1.75, 1.35], feet: [0.15, 0], out: 0.16, lean: 0.55, nod: -0.25, sink: 6.4 });
  arm(m1, 0, [0.75, -0.35, 0.2], [0.95, -0.15, -0.25]); arm(m1, 1, [0.8, -0.2, -0.25], [0.95, 0.05, 0.25]); m1.group.updateMatrixWorld(true);
  const grip = hand(m1, 0).lerp(hand(m1, 1), 0.5), tipP = pt(0.275, 0.265, 9.6), D = tipP.clone().sub(grip).normalize(), L = tipP.distanceTo(grip);
  rod(scene, grip.clone().addScaledVector(D, -1.1), tipP, 0.055, '#2a2622'); turned(scene, [[0.01, 0], [0.09, 0.06], [0.06, 0.18], [0.01, 0.34]], '#c8c4bc', 'metalPaint', tipP);
  // the flag: its upper edge along the pole, its lower corners hang and swing to the left
  { const pole = (t) => grip.clone().addScaledVector(D, L * t), C = [pole(0.97), pole(0.33), pt(0.43, 0.865, 9.0), pt(0.255, 0.775, 9.5)], geo = new THREE.PlaneGeometry(1, 1, 70, 70), p = geo.attributes.position, uv = geo.attributes.uv, f = cam.getWorldDirection(V(0, 0, 0));
    for (let i = 0; i < p.count; i++) { const s = uv.getX(i), t = 1 - uv.getY(i), top = C[0].clone().lerp(C[1], s), bot = C[3].clone().lerp(C[2], s), q = top.lerp(bot, t), w = Math.sin(s * 13 + t * 5) * 0.46 * Math.sqrt(t) + Math.sin(t * 9 - s * 5) * 0.24 * t; q.addScaledVector(f, w).add(V(Math.sin(t * 7) * 0.12 * t, Math.sin(s * 8) * 0.1 * t - Math.sin(s * 3.14) * 0.18 * t, 0)); p.setXYZ(i, q.x, q.y, q.z); }
    geo.computeVertexNormals(); const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: signTex('krasny', '#6a6a6a', 1024, 760, 470, 0.4), side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; scene.add(m); }
  // the second holds him by the leg
  const foot = pt(0.815, 0.905, 9.1); box(scene, 1.9, 0.26, 1.5, LT, 'sandstone', add(foot, 0, -0.14, 0), 0.35); box(scene, 1.6, 4, 1.2, STN, 'plasterOld', add(foot, 0, -2.25, 0), 0.35); const m2 = noGun(Z.man('rek1', foot, 0, 3.55, { s: 14.5, ex: { tg: 0, rc: 0 } })); bend(m2, { hips: [0.9, -0.2], knees: [1.2, 0.5], lean: 0.3, nod: -0.5, sink: 7.6 }); arm(m2, 0, [0.6, 0.75, 0.2], [0.75, 0.65, -0.15]); arm(m2, 1, [0.6, 0.65, -0.2], [0.8, 0.6, 0.15]);
  light(scene, add(base, -1, 2.5, 3), '#ffffff', 14, 12);
  return { scene, cam, grade: { vig: 0.42, tint: '#808080', tintA: 0, bloom: 0.14, lift: 'grayscale(1) contrast(1.24) brightness(1.04)' } }; };

/* the soldiers watch the bomb (Desert Rock, Nevada 1951): hundreds sit on the flat sand with their backs to us; the mushroom in the colours of the old colour slide Bene sent
 * (01.01.2027): a deep teal sky that pales to the horizon, the glowing peach and white cap, the thin dark stem, the broad foot of dust, blue-grey hills, a white band of dust. */
const noise = (x) => { const i = Math.floor(x), u = (x - i) ** 2 * (3 - 2 * (x - i)), h = (n) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); }; return h(i) * (1 - u) + h(i + 1) * u; };
/** The shaders of the effect write linear light; the scene tool wants it toned and in sRGB. */
const toned = (o) => { const m = o.mesh.material; if (m.fragmentShader && !m.fragmentShader.includes('colorspace_fragment')) m.fragmentShader = m.fragmentShader.replace(/\}\s*$/, '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'); return o; };
SC.aegis12 = () => { A.current.own = '#56603c'; A.current.enemy = '#6f747c';
  window.__blue = true; const scene = A.base([[0, '#0a4566'], [0.2, '#16678a'], [0.38, '#3c8ca8'], [0.52, '#86b8c2'], [0.57, '#a8ccca'], [1, '#b49a74']], '#9cc2c6', 420, 2600, '#fff4e0', V(-40, 44, 30), ['#d4e8f0', '#7a6448', 1.2]); window.__blue = false;
  H.sunI(scene, 3.0, '#fff0da'); A.ground(scene, { base: '#b89c70', dark: '#7c6446', rough: 0.22, size: 2600 });
  // the hills: two silhouettes, blue in the haze
  for (const [z, h, col, f, ph] of [[-1150, 82, '#6c929c', 0.011, 1.3], [-960, 44, '#4e6a6c', 0.019, 4.1]]) { const s = new THREE.Shape(); s.moveTo(-1400, -20); for (let x = -1400; x <= 1400; x += 7) s.lineTo(x, Math.max(2, h * (0.55 + 0.3 * Math.sin(x * f + ph) + 0.18 * Math.sin(x * f * 2.7 + ph * 3) + 0.14 * (noise(x * 0.05 + z) - 0.5)))); s.lineTo(1400, -20); const m = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: col, fog: false })); m.position.z = z; scene.add(m); }
  // the explosion is the one of the game (nuke-look.js): the burning mushroom, its ring of dust, the pressure wave and the embers
  const B = V(112, 0, -420), age = 3.4, RR = 80;
  for (const [o, dy] of [[toned(mushroom(RR, 3.1)), 0], [toned(ring(RR, 3.1)), 0.6], [toned(embers(RR, 4.1, 420, 300)), 0]]) { o.set(age); o.mesh.position.add(B).y += dy; scene.add(o.mesh); }
  // its foot: the dust the blast drives out, seen from the side (the game's pressure wave is made for looking down and stands here like a wall of glass)
  for (let i = 0; i < 700; i++) { const t = R(-1, 1), w = Math.abs(t), r = R(9, 24) * (1.2 - w * 0.6); A.sprite(scene, A.puffTex, V(B.x + t * 128 + R(-7, 7), r * 0.35 + R(0, 24) * (1 - w) * (1 - w), B.z + R(20, 55)), r, i % 7 === 0 ? '#8a8270' : i % 3 ? '#e4d8c2' : '#c4b69c', 0.5, false); }
  A.sprite(scene, A.glowTex, V(B.x, 125, B.z + 70), 250, '#ffb060', 0.3); A.sprite(scene, A.glowTex, V(B.x, 6, B.z + 60), 150, '#ffc080', 0.3);
  for (let i = 0; i < 110; i++) A.sprite(scene, A.glowTex, V(R(-420, 330), R(1, 7), B.z + R(40, 130)), R(30, 70), '#e4ecea', 0.18, false); // the white band of dust along the ground
  // fourteen men as patterns, the crowd are instances of their parts
  const sit = { hips: [1.95, 1.8], knees: [2.1, 1.9], out: 0.22, sink: 1.7 };
  const patterns = Array.from({ length: 14 }, (_, i) => { const m = H.noGun(H.soldier(scene, 0, 0, 0, i % 5 === 4 ? 'gl' : 'ak', { s: 13, t: 700 + i * 211, ex: { tg: 0, rc: 0 } }));
    H.bend(m, i % 7 === 6 ? { hips: [0.1, 1.5], knees: [1.62, 1.5], out: 0.12, sink: 4.4, lean: 0.1, turn: R(-0.4, 0.4) } : { ...sit, lean: R(0.02, 0.3), nod: R(-0.18, 0.06), turn: R(-0.35, 0.35), twist: R(-0.12, 0.12) });
    arm(m, 0, [0.55, -0.8, 0.2], [0.95, -0.15, -0.3]); arm(m, 1, [0.55, -0.8, -0.2], [0.95, -0.15, 0.3]); m.group.updateMatrixWorld(true); const parts = [];
    m.group.traverseVisible((q) => { if (q.isMesh && !q.isSkinnedMesh && !q.isSprite && !q.material?.transparent) parts.push({ geo: q.geometry, mat: q.material, at: q.matrixWorld.clone() }); });
    scene.remove(m.group); return { parts, spots: [] }; });
  const Q = new THREE.Quaternion(), up = V(0, 1, 0); let n = 0;
  for (let z = 12.4, row = 0; z > -30; z -= 1.6 + row * 0.05, row++) { const half = (20 - z) * 0.78 + 2;
    for (let x = -half + R(0, 1); x < half; x += R(1.15, 1.55) + row * 0.008) { if (z < -8 && R(0, 1) < (-8 - z) / 30) continue; const k = R(0.94, 1.06);
      patterns[(n * 5 + Math.floor(R(0, 14))) % 14].spots.push(new THREE.Matrix4().compose(V(x + R(-0.15, 0.15), 0, z + R(-0.35, 0.35)), Q.setFromAxisAngle(up, 1.57 - R(-0.16, 0.16) - x * 0.004), V(k, k, k))); n++; } }
  const tmp = new THREE.Matrix4();
  for (const p of patterns) for (const part of p.parts) { const im = new THREE.InstancedMesh(part.geo, part.mat, p.spots.length); p.spots.forEach((spot, i) => im.setMatrixAt(i, tmp.multiplyMatrices(spot, part.at))); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; scene.add(im); }
  for (let i = 0; i < 220; i++) A.rock(scene, R(-70, 70), R(-75, -30), R(0.1, 0.45), i % 2 ? '#7a6c54' : '#948468'); // scrub and stones on the flat
  const cam = A.camera(V(0, 4.1, 20), V(0, 4.1 + 50 * 0.052, -30), 46); cam.far = 3200; cam.updateProjectionMatrix();
  return { scene, cam, grade: { vig: 0.4, tint: '#808080', tintA: 0, bloom: 0.12, lift: 'saturate(1.02) contrast(1.1)' } }; };

/* ---------- cartel18: the two at the bow of a great liner at sunset (the historical liner by name; own men and own gesture, no film pose) ----------
 * The ship at its real size against the men (2.2 units = 2 m): 270 long, 31 broad, 20 from the water to the bow deck, funnels 19. +x = ahead, the stem at x = 0, y = 0 the sea. */
const LIN = { L: 270, B: 15.5 };
const hash2 = (x) => { const v = Math.sin(x * 127.1) * 43758.5453; return v - Math.floor(v); };
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const halfB = (d) => LIN.B * Math.pow(sstep(-1, 70, d) * 0.55 + Math.min(1, Math.max(0, d) / 70) * 0.45, 0.8) * (d > 205 ? Math.sqrt(Math.max(0.02, 1 - ((d - 205) / 68) ** 2 * 0.86)) : 1);
const sheer = (d) => 20 - 2 * sstep(0, 70, d) + 1.2 * sstep(225, 270, d);
/** A point of the hull: d back from the stem, y over the sea, s the side. */
const hullP = (d, y, s) => { const k = Math.max(0, y) / sheer(d); return V(-d - (1 - k) * 6.5 * Math.exp(-d / 22), y, s * halfB(d) * (0.84 + 0.16 * Math.sqrt(k))); };
const tex = (w, h, draw, rep = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
/** Riveted plates: 12 x 6 units of hull. */
const plates = (base) => tex(1024, 512, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let r = 0; r < 4; r++) for (let i = -1; i < 4; i++) { const x = i * 256 + (r % 2) * 128; g.fillStyle = `rgba(${R(0, 1) < 0.5 ? '255,255,255' : '0,0,0'},${R(0.015, 0.06)})`; g.fillRect(x, r * 128, 256, 128);
    g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x, r * 128, 256, 3); g.fillRect(x, r * 128, 3, 128); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x, r * 128 + 3, 256, 2);
    for (let k = 10; k < 256; k += 17) for (const yy of [11, 118]) { g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.arc(x + k + 1, r * 128 + yy + 1.5, 3.4, 0, 7); g.fill(); g.fillStyle = 'rgba(255,240,220,.25)'; g.beginPath(); g.arc(x + k, r * 128 + yy, 2.4, 0, 7); g.fill(); } }
  for (let i = 0; i < 90; i++) { const x = R(0, w), y = R(0, h), l = R(20, 150), q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, `rgba(${i % 3 ? '150,80,40' : '220,220,210'},${R(0.08, 0.3)})`); q.addColorStop(1, 'rgba(120,70,40,0)'); g.fillStyle = q; g.fillRect(x, y, R(1, 5), l); } });
const planks = tex(512, 512, (g, w, h) => { for (let i = 0; i < 16; i++) { const l = R(-14, 14); g.fillStyle = `rgb(${168 + l},${128 + l},${86 + l})`; g.fillRect(0, i * 32, w, 32); for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(80,50,25,${R(0.08, 0.25)})`; g.fillRect(R(0, w), i * 32 + R(2, 30), R(15, 90), 1); } g.fillStyle = '#2c2016'; g.fillRect(0, i * 32, w, 2.5); g.fillRect((i * 197) % w, i * 32, 2.5, 32); } });
const note = tex(256, 128, (g, w, h) => { g.fillStyle = '#b7c4a2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#47653f'; g.lineWidth = 7; g.strokeRect(9, 9, w - 18, h - 18); g.beginPath(); g.arc(w / 2, h / 2, 34, 0, 7); g.stroke(); g.fillStyle = '#47653f'; g.font = 'bold 30px Georgia'; g.fillText('100', 22, 46); g.fillText('100', w - 78, h - 24); g.fillText('$', w / 2 - 8, h / 2 + 11); }, false);

SC.cartel18 = () => { A.current.own = '#3b3b44'; A.current.enemy = '#6f747c';
  const STOPS = [[0, '#3a3560'], [0.24, '#8a5672'], [0.38, '#d8785c'], [0.47, '#ffae62'], [0.535, '#ffd894'], [1, '#6a4038']], SUN = V(-0.6, 0.05, 0.8).normalize();
  const scene = A.base(STOPS, '#e09a6c', 240, 1500, '#ffc48c', SUN.clone().setY(0.34).multiplyScalar(220), ['#f0c8c8', '#5a3c48', 1.35]);
  const sun = H.sunI(scene, 2.6, '#ffb878'); scene.add(sun.target); Object.assign(sun.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, near: 1, far: 600 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.mapSize.set(8192, 8192);
  { const fill = new THREE.DirectionalLight('#ffc4a8', 1.35); fill.position.set(20, 40, -60); scene.add(fill); }
  H.sunDisc(scene, SUN.clone().multiplyScalar(900).setY(34), 130, '#ffe0a0');
  /* ---- the sea: long swell and small chop, the sky mirrored in it, the glitter under the sun, foam at the stem, along the hull and in the wake ---- */
  { const U = { uSun: { value: SUN.clone().setY(0.09).normalize() }, uDeep: { value: new THREE.Color('#0d1c2c') }, uHor: { value: new THREE.Color('#e09a6c') }, uMid: { value: new THREE.Color('#a8607a') }, uTop: { value: new THREE.Color('#3a3560') }, uGlow: { value: new THREE.Color('#ffd494') } };
    const WAVE = `float hs(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float nz(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hs(i), hs(i + vec2(1, 0)), f.x), mix(hs(i + vec2(0, 1)), hs(i + vec2(1, 1)), f.x), f.y); }
float swell(vec2 p) { return sin(dot(p, vec2(0.085, 0.052))) * 0.75 + sin(dot(p, vec2(-0.047, 0.115)) + 2.0) * 0.45 + sin(dot(p, vec2(0.19, -0.08)) + 4.0) * 0.18; }
float chop(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * abs(nz(p) * 2.0 - 1.0); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; a *= 0.5; } return v; }`;
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2600, 520, 520).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: U,
      vertexShader: WAVE + ` varying vec3 vP; void main() { vec3 p = position; p.y += swell(p.xz); vP = p; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: WAVE + ` varying vec3 vP; uniform vec3 uSun, uDeep, uHor, uMid, uTop, uGlow;
float hgt(vec2 p) { return swell(p) + chop(p * 0.34) * 0.62 + chop(p * 1.25) * 0.13; }
float halfB(float d) { float t = smoothstep(-1.0, 70.0, d); float k = pow(t * 0.55 + clamp(d / 70.0, 0.0, 1.0) * 0.45, 0.8); if (d > 205.0) k *= sqrt(max(0.02, 1.0 - pow((d - 205.0) / 68.0, 2.0) * 0.86)); return 15.5 * k * 0.84; }
void main() { vec2 p = vP.xz; float dist = length(cameraPosition - vP), e = 0.12 + dist * 0.0015; vec3 N = normalize(vec3(hgt(p - vec2(e, 0)) - hgt(p + vec2(e, 0)), 2.0 * e, hgt(p - vec2(0, e)) - hgt(p + vec2(0, e)))); N = normalize(mix(N, vec3(0, 1, 0), smoothstep(80.0, 900.0, dist) * 0.8));
  vec3 Vd = normalize(cameraPosition - vP), Rf = reflect(-Vd, N); Rf.y = abs(Rf.y); float up = clamp(Rf.y * 1.9, 0.0, 1.0); vec3 sky = mix(mix(uHor, uMid, smoothstep(0.0, 0.42, up)), uTop, smoothstep(0.35, 1.0, up));
  float s = max(0.0, dot(Rf, uSun)); sky += uGlow * (pow(s, 12.0) * 0.5); float F = 0.04 + 0.96 * pow(1.0 - max(0.0, dot(N, Vd)), 4.0);
  vec3 col = mix(uDeep * (0.7 + 0.6 * max(0.0, dot(N, uSun))), sky * 0.86, F) + uGlow * (pow(s, 220.0) * 5.0 + pow(s, 60.0) * 0.7);
  float d = -p.x, side = abs(p.y) - halfB(d), hull = (d > -6.0 && d < 275.0) ? side : 1e3, n = chop(p * 0.9), n2 = chop(p * 0.23);
  float foam = smoothstep(5.0, 0.2, hull) * smoothstep(0.28, 0.62, n + 0.18); float arm = abs(side - (d + 4.0) * 0.34); foam += smoothstep(3.6, 0.0, arm) * smoothstep(-5.0, 2.0, d) * smoothstep(120.0, 10.0, d) * smoothstep(0.3, 0.75, n + 0.1);
  foam += smoothstep(15.0, 0.0, length(vec2((d + 2.0) * 0.8, p.y))) * smoothstep(0.2, 0.6, n + 0.2); foam += step(262.0, d) * smoothstep(12.0 + (d - 262.0) * 0.14, 0.0, abs(p.y)) * exp(-(d - 262.0) / 260.0) * smoothstep(0.2, 0.6, n2 + n * 0.4);
  col = mix(col, mix(uDeep, vec3(1.0, 0.82, 0.72), 0.86) * (0.7 + 0.5 * n), clamp(foam, 0.0, 0.92)); col = mix(col, uHor, smoothstep(300.0, 1400.0, dist));
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` }));
    sea.frustumCulled = false; scene.add(sea); }
  /* ---- tools ---- */
  const std = (col, o = {}) => new THREE.MeshStandardMaterial({ color: col, roughness: 0.62, metalness: 0.15, ...o });
  const WHITE = std('#d9d2c4'), BUFF = std('#b98536', { roughness: 0.5 }), BLACK = std('#17161a'), IRON = std('#2a2b2f', { metalness: 0.5, roughness: 0.5 }), WOOD = std('#6e4a2c', { roughness: 0.7 }), ROPE = std('#1e1a18'), BRASS = std('#a8864c', { metalness: 0.75, roughness: 0.35 });
  const add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
  const box = (w, h, d, mat, x, y, z) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
  const cyl = (r0, r1, h, mat, x, y, z, n = 24) => add(new THREE.CylinderGeometry(r0, r1, h, n), mat, x, y, z);
  /** Many round bars at once: [from, to, radius] */
  const bars = (list, mat) => { const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 7), mat, list.length), Q = new THREE.Quaternion(), M4 = new THREE.Matrix4(), up = V(0, 1, 0);
    list.forEach(([a, b, r], i) => { const d = b.clone().sub(a), L = d.length(); M4.compose(a.clone().add(b).multiplyScalar(0.5), Q.setFromUnitVectors(up, d.divideScalar(L || 1)), V(r, L, r)); m.setMatrixAt(i, M4); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; };
  const many = (geo, mat, list) => { const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(); list.forEach(([p, ry = 0, rx = 0, rz = 0, sc = 1, col], i) => { o.position.copy(p); o.rotation.set(rx, ry, rz, 'YXZ'); o.scale.setScalar(sc); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (col) m.setColorAt(i, new THREE.Color(col)); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; };
  /** A railing along a line of points: posts and three rails. */
  const railing = (pts, h = 1.15, step = 1.1, mat = WHITE) => { const out = [];
    for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], L = a.distanceTo(b), n = Math.max(1, Math.round(L / step)); for (let k = 0; k < n; k++) { const p = a.clone().lerp(b, k / n); out.push([p, p.clone().add(V(0, h, 0)), 0.05]); } for (const [y, r] of [[h, 0.065], [h * 0.66, 0.035], [h * 0.33, 0.035]]) out.push([a.clone().add(V(0, y, 0)), b.clone().add(V(0, y, 0)), r]); }
    bars(out, mat); };
  /* ---- the hull ---- */
  const DS = []; for (let i = 0; i <= 130; i++) DS.push(Math.pow(i / 130, 1.5) * LIN.L);
  const band = (y0, y1, rows, mat, s, out = 0) => { const P = [], UV = [], ix = []; for (const d of DS) for (let j = 0; j <= rows; j++) { const y = THREE.MathUtils.lerp(y0(d), y1(d), j / rows), p = hullP(d, y, s); P.push(p.x, p.y, p.z + s * out); UV.push(s * d / 12, y / 6); }
    for (let i = 0; i + 1 < DS.length; i++) for (let j = 0; j < rows; j++) { const k = i * (rows + 1) + j, n = k + rows + 1; if (s > 0) ix.push(k, n, k + 1, k + 1, n, n + 1); else ix.push(k, k + 1, n, k + 1, n + 1, n); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(ix); g.computeVertexNormals(); return add(g, mat); };
  const hullMat = (base, o) => { const t = plates(base); return new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 1.4, roughness: 0.52, metalness: 0.28, side: THREE.DoubleSide, ...o }); };
  const RED = hullMat('#7c2a22'), BLK = hullMat('#222229'), WHT = hullMat('#d6cfc0', { metalness: 0.1 });
  for (const s of [-1, 1]) { band(() => -3, () => 1.7, 4, RED, s); band(() => 1.7, (d) => sheer(d) - 3.4, 16, BLK, s); band((d) => sheer(d) - 3.4, (d) => sheer(d) - 3.05, 1, BRASS, s, 0.08); band((d) => sheer(d) - 3.05, (d) => sheer(d) + 0.12, 4, WHT, s);
    bars(DS.slice(0, -1).map((d, i) => [hullP(d, sheer(d) + 0.18, s), hullP(DS[i + 1], sheer(DS[i + 1]) + 0.18, s), 0.16]), WOOD); }
  bars(Array.from({ length: 22 }, (_, i) => [hullP(0, -2 + i, 1), hullP(0, -1 + i, 1), 0.22]), BLK); // the stem
  /* ---- the decks ---- */
  const well = (d) => (d > 52 && d < 76 ? -2.8 : 0);
  { const P = [], UV = [], ix = [], N = 300; for (let i = 0; i <= N; i++) { const d = (i / N) * LIN.L, y = sheer(d) - 0.04 + well(d), b = hullP(d, sheer(d), 1); for (const t of [-1, 0, 1]) { P.push(-d, y, t * (b.z - 0.12)); UV.push(d / 4.8, (t * b.z) / 4.8); } }
    for (let i = 0; i < N; i++) for (let j = 0; j < 2; j++) { const k = i * 3 + j; ix.push(k, k + 3, k + 1, k + 1, k + 3, k + 4); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(ix); g.computeVertexNormals(); add(g, new THREE.MeshStandardMaterial({ map: planks, roughness: 0.7, side: THREE.DoubleSide })); }
  for (const d of [52, 76]) box(0.3, 2.8, 2 * halfB(d) * 0.99, WHITE, -d, sheer(d) - 1.4, 0);
  for (const s of [-1, 1]) for (const [a, b] of [[0.5, 52], [76, 262]]) { const pts = DS.filter((d) => d > a && d < b); railing([a, ...pts, b].map((d) => hullP(d, sheer(d) + 0.1, s).add(V(0, 0, -s * 0.25)))); }
  /* ---- windows and portholes in the sides ---- */
  { const ports = [], frames = [], LIT = ['#ffd890', '#ffc870', '#ffe8b8', '#ffd890'];
    for (const s of [-1, 1]) for (const [off, d0, d1, step, r] of [[-1.6, 14, 258, 1.9, 0.33], [-5.4, 20, 255, 2.3, 0.3], [-8.2, 24, 250, 2.3, 0.3], [-11, 34, 245, 2.3, 0.28]]) for (let d = d0; d < d1; d += step) { const y = sheer(d) + off, p = hullP(d, y, s), tx = hullP(d + 0.4, y, s).sub(hullP(d - 0.4, y, s)), ty = hullP(d, y + 0.5, s).sub(hullP(d, y - 0.5, s)), n = ty.cross(tx).normalize(); if (n.z * s < 0) n.negate();
      const o = new THREE.Object3D(); o.position.copy(p).addScaledVector(n, 0.07); o.lookAt(p.clone().add(n)); const dark = hash2(d * 7 + off) < 0.24; ports.push([o.position.clone(), o.rotation.clone(), r, dark ? '#1c2028' : LIT[Math.floor(d) % 4]]); frames.push([o.position.clone(), o.rotation.clone(), r]); }
    const disc = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 16), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), ports.length), rim = new THREE.InstancedMesh(new THREE.TorusGeometry(1.12, 0.22, 8, 20), BRASS, frames.length), o = new THREE.Object3D();
    ports.forEach(([p, r, sc, col], i) => { o.position.copy(p); o.rotation.copy(r); o.scale.setScalar(sc); o.updateMatrix(); disc.setMatrixAt(i, o.matrix); disc.setColorAt(i, new THREE.Color(col)); rim.setMatrixAt(i, o.matrix); }); disc.frustumCulled = rim.frustumCulled = false; scene.add(disc, rim); }
  /* ---- the name at the bow ---- */
  for (const s of [-1, 1]) { const t = tex(1024, 160, (g, w, h) => { g.fillStyle = '#d9b45c'; g.font = 'bold 118px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('T I T A N I C', w / 2, h / 2); }, false), d = 17, y = sheer(d) - 5.9, n = hullP(d, y + 0.5, s).sub(hullP(d, y - 0.5, s)).cross(hullP(d + 2, y, s).sub(hullP(d - 2, y, s))).normalize(); if (n.z * s < 0) n.negate();
    const m = add(new THREE.PlaneGeometry(12, 1.9), new THREE.MeshStandardMaterial({ map: t, transparent: true, metalness: 0.5, roughness: 0.4 })); m.position.copy(hullP(d, y, s)).addScaledVector(n, 0.35); m.lookAt(m.position.clone().add(n)); }
  /* ---- the anchors ---- */
  for (const s of [-1, 1]) { const d = 8.5, p = hullP(d, 13.2, s).add(V(0.3, 0, s * 1.75)), P = (x, y, z = 0) => p.clone().add(V(x, y, s * z));
    bars([[P(0, -2.2), P(0, 1.5), 0.22], [P(-1.5, -2.1), P(1.5, -2.1), 0.26], [P(-1.5, -2.1), P(-1.75, -0.7), 0.2], [P(1.5, -2.1), P(1.75, -0.7), 0.2], [P(-0.9, 1.0), P(0.9, 1.0), 0.14], [P(0, 1.5), P(0, 3.6, -0.5), 0.1]], std('#8b8f96', { metalness: 0.55, roughness: 0.4 }));
    add(new THREE.TorusGeometry(0.42, 0.11, 8, 20), std('#8b8f96', { metalness: 0.55, roughness: 0.4 }), p.x, p.y + 1.85, p.z); add(new THREE.TorusGeometry(0.75, 0.2, 8, 24), std('#8b8f96', { metalness: 0.55, roughness: 0.4 }), p.x, p.y + 3.9, p.z - s * 0.55); }
  /* ---- the bow deck: chains, capstans, bollards, hatches, ventilators, breakwater, the middle anchor ---- */
  const dy = (d) => sheer(d);
  { const links = []; for (const z of [-2.1, 2.1]) for (let i = 0; i < 44; i++) { const d = 8 + i * 0.34; links.push([V(-d, dy(d) + 0.14, z * (0.55 + i / 80)), 0, i % 2 ? Math.PI / 2 : 0, 0]); } const g = new THREE.TorusGeometry(0.17, 0.055, 6, 12); g.scale(1.5, 1, 1); many(g, IRON, links); }
  const lathe = (prof, mat, x, y, z) => add(new THREE.LatheGeometry(prof.map(([r, h]) => new THREE.Vector2(r, h)), 24), mat, x, y, z);
  for (const z of [-2.6, 2.6]) lathe([[0.01, 0], [0.95, 0], [0.9, 0.18], [0.5, 0.35], [0.42, 0.9], [0.72, 1.2], [0.7, 1.38], [0.01, 1.45]], IRON, -24, dy(24), z);
  for (const d of [6, 12, 27, 44]) for (const s of [-1, 1]) for (const o of [0, 1.0]) lathe([[0.01, 0], [0.28, 0], [0.24, 0.55], [0.34, 0.62], [0.34, 0.75], [0.01, 0.78]], IRON, -d - o, dy(d), s * (halfB(d) * 0.72));
  for (const [d, w, l] of [[17, 3.4, 3], [35, 6, 6], [64, 9, 9]]) { const y = dy(d) + well(d); box(l, 0.55, w, WHITE, -d, y + 0.28, 0); box(l - 0.4, 0.2, w - 0.4, std('#6d6858'), -d, y + 0.66, 0); }
  for (const s of [-1, 1]) { const w = box(9.5, 1.3, 0.22, WHITE, -31.5, dy(30) + 0.65, s * 3.9); w.rotation.y = s * 0.72; }
  for (const [d, z, r] of [[38, -6, 0.75], [38, 6, 0.75], [47, -8.5, 0.6], [47, 8.5, 0.6], [50, -3, 0.55], [50, 3, 0.55], [82, 0, 0.7]]) { const y = dy(d) + well(d) + (d > 78 ? 8.4 : 0); cyl(r * 0.6, r * 0.7, 2.2, WHITE, -d, y + 1.1, z); const m = add(new THREE.CylinderGeometry(r, r * 0.6, r * 1.1, 24, 1, true), std('#d9d2c4', { side: THREE.DoubleSide }), -d + r * 0.35, y + 2.45, z); m.rotation.z = -Math.PI / 2; add(new THREE.CircleGeometry(r * 0.95, 24), std('#6e2018', { side: THREE.DoubleSide }), -d + r * 0.86, y + 2.45, z).rotation.y = Math.PI / 2; add(new THREE.SphereGeometry(r * 0.6, 20, 12), WHITE, -d, y + 2.35, z); }
  /* cranes in the well */
  for (const s of [-1, 1]) for (const d of [56, 72]) { const y = dy(d) - 2.8; cyl(0.35, 0.5, 4.5, IRON, -d, y + 2.25, s * 7.5); bars([[V(-d, y + 4.4, s * 7.5), V(-d + (d < 64 ? -8 : 8), y + 6.4, s * 3), 0.17], [V(-d, y + 5.6, s * 7.5), V(-d + (d < 64 ? -8 : 8), y + 6.4, s * 3), 0.04], [V(-d, y + 4.4, s * 7.5), V(-d, y + 5.6, s * 7.5), 0.2]], IRON); }
  /* ---- the superstructure ---- */
  const WIN = [], WINF = [], TIERS = [[78, 214, 13.6], [80, 208, 12.6], [84, 200, 11.4]], TH = 2.8, Y0 = 18;
  TIERS.forEach(([d0, d1, w], t) => { const y = Y0 + t * TH, L = d1 - d0, x = -(d0 + d1) / 2; box(L, TH, w * 2, WHITE, x, y + TH / 2, 0); box(L + 1.6, 0.22, w * 2 + 1.4, WHITE, x, y + TH + 0.02, 0); box(L + 1.5, 0.08, w * 2 + 1.3, std('#8a6844'), x, y + TH + 0.16, 0);
    for (const s of [-1, 1]) for (let d = d0 + 1.2; d < d1 - 1; d += 1.5) { const dark = hash2(d * 13 + t * 5 + s) < 0.28; WIN.push([V(-d, y + 1.5, s * (w + 0.04)), s > 0 ? 0 : Math.PI, 0, 0, 1, dark ? '#242a34' : '#ffd48c']); WINF.push([V(-d, y + 1.5, s * (w + 0.02)), s > 0 ? 0 : Math.PI]); }
    for (let z = -w + 1.1; z < w - 0.8; z += 1.55) { WIN.push([V(-d0 + 0.04, y + 1.5, z), Math.PI / 2, 0, 0, 1, hash2(z * 9 + t) < 0.25 ? '#242a34' : '#ffd48c']); WINF.push([V(-d0 + 0.02, y + 1.5, z), Math.PI / 2]); }
    railing([V(x - L / 2 - 0.7, y + TH + 0.2, -w - 0.55), V(x + L / 2 + 0.7, y + TH + 0.2, -w - 0.55), V(x + L / 2 + 0.7, y + TH + 0.2, w + 0.55), V(x - L / 2 - 0.7, y + TH + 0.2, w + 0.55)], 1.1, 1.4); });
  many(new THREE.PlaneGeometry(1.08, 1.42), WOOD, WINF); many(new THREE.PlaneGeometry(0.84, 1.18), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), WIN);
  { const y = Y0 + 3 * TH; box(4.5, 2.6, 21, WHITE, -88, y + 1.5, 0); box(0.15, 1.1, 20.4, std('#1a2230', { metalness: 0.7, roughness: 0.2 }), -85.7, y + 1.9, 0); for (let z = -10; z <= 10; z += 1.25) box(0.2, 1.25, 0.14, WHITE, -85.65, y + 1.9, z); box(5.4, 0.28, 22, WHITE, -88, y + 2.95, 0);
    for (const s of [-1, 1]) { box(2.6, 1.15, 4.4, WHITE, -86.5, y + 0.8, s * 12.6); box(2.8, 0.14, 4.6, WOOD, -86.5, y + 1.45, s * 12.6); cyl(0.22, 0.22, 0.5, std('#c23a28', { emissive: '#601408' }), -86.5, y + 3.3, s * 10.6); } }
  /* ---- four funnels ---- */
  const FUN = [102, 132, 162, 192], smoke = [];
  FUN.forEach((d, k) => { const g = new THREE.Group(), y = Y0 + 3 * TH; g.position.set(-d, y, 0); g.rotation.z = 0.1; scene.add(g);
    const el = (r, h, at, mat) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 48), mat); m.position.y = at; m.scale.z = 0.76; m.castShadow = m.receiveShadow = true; g.add(m); };
    el(5.2, 1.4, 0.7, WHITE); el(4.4, 13.6, 8, BUFF); el(4.42, 4.6, 17.1, BLACK); el(4.62, 0.4, 19.5, BLACK); for (const h of [3.5, 7.5, 11.5, 14.8, 16.6]) el(4.47, 0.14, h, h > 15 ? IRON : std('#9a6c2a')); g.updateMatrixWorld(true);
    const top = g.localToWorld(V(0, 20, 0)); if (k < 3) smoke.push(top);
    for (const [px, h] of [[4.6, 17], [-4.6, 15]]) { const a = g.localToWorld(V(px, 0, 0)), b = g.localToWorld(V(px, h, 0)); bars([[a, b, 0.22]], IRON); }
    const wires = []; for (const s of [-1, 1]) for (const ox of [-9, -3, 3, 9]) wires.push([g.localToWorld(V(0, 15, s * 3.3)), V(-d + ox, y + 0.2, s * 11.6), 0.045]); bars(wires, ROPE); });
  for (const [k, top] of smoke.entries()) for (let i = 0; i < 70; i++) { const t = i / 70; A.sprite(scene, A.puffTex, V(top.x - t * 70 + R(-1.5, 1.5), top.y + Math.sqrt(t) * 14 + R(-1.2, 1.2) * (1 + t * 3), top.z + t * 22 + R(-1, 1)), 4 + t * 20, k % 2 ? '#4c3c46' : '#5c4652', 0.36 * (1 - t * 0.85), false); }
  /* ---- the boats in their davits ---- */
  { const y = Y0 + 3 * TH + 0.2; for (const s of [-1, 1]) for (const d of [94, 112, 121, 142, 151, 172, 181]) { const z = s * 10.4; const hull = add(new THREE.SphereGeometry(1, 28, 12, 0, 6.29, Math.PI / 2, Math.PI / 2), std('#e2dccd', { side: THREE.DoubleSide }), -d, y + 2.25, z); hull.scale.set(3.7, 1.25, 1.35);
      const top = add(new THREE.SphereGeometry(1, 28, 8, 0, 6.29, 0, Math.PI / 2), std('#a89a80', { roughness: 0.9 }), -d, y + 2.25, z); top.scale.set(3.65, 0.5, 1.3); const gw = add(new THREE.TorusGeometry(1, 0.05, 6, 40), WOOD, -d, y + 2.27, z); gw.rotation.x = Math.PI / 2; gw.scale.set(3.72, 1.37, 2);
      for (const ox of [-3, 3]) { add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-d + ox, y, z - s * 1.4), V(-d + ox, y + 2.4, z - s * 1.4), V(-d + ox, y + 3.6, z - s * 0.6), V(-d + ox, y + 3.5, z + s * 0.2)]), 20, 0.14, 8), WHITE); bars([[V(-d + ox, y + 3.5, z + s * 0.2), V(-d + ox, y + 2.3, z), 0.03]], ROPE); box(1.3, 0.35, 0.35, WOOD, -d + ox * 0.75, y + 0.9, z); bars([[V(-d + ox * 0.75, y, z), V(-d + ox * 0.75, y + 1, z), 0.1]], IRON); } } }
  /* ---- masts and rigging ---- */
  for (const [d, h, nest] of [[42, 58, 26], [232, 50, 0]]) { const y = dy(d), top = V(-d - h * 0.06, y + h, 0), foot = V(-d, y, 0), at = (k) => foot.clone().lerp(top, k / h);
    const m = cyl(0.22, 0.6, h, BUFF, 0, 0, 0, 18); m.position.copy(foot).lerp(top, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), top.clone().sub(foot).normalize());
    if (nest) { const p = at(nest); add(new THREE.CylinderGeometry(1.25, 1.0, 1.4, 24, 1, true), std('#d9d2c4', { side: THREE.DoubleSide }), p.x + 0.5, p.y, 0); cyl(1.05, 1.05, 0.12, WOOD, p.x + 0.5, p.y - 0.7, 0); add(new THREE.SphereGeometry(0.28, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffd890' }), p.x + 0.9, p.y + 2.4, 0); }
    const yard = at(h * 0.72); bars([[yard.clone().add(V(0, 0, -8)), yard.clone().add(V(0, 0, 8)), 0.16]], BUFF);
    const L = [[at(h * 0.92), V(d < 100 ? -3 : -268, dy(d < 100 ? 3 : 268) + 0.1, 0), 0.04], [at(h), V(-FUN[d < 100 ? 0 : 3], Y0 + 3 * TH + 19, 0), 0.05]]; for (const s of [-1, 1]) { for (const o of [-4, 0, 4]) L.push([at(h * 0.78), V(-d - o - 3, dy(d), s * (halfB(d) * 0.93)), 0.05]); L.push([yard.clone().add(V(0, 0, s * 8)), at(h * 0.95), 0.03]); }
    bars(L, ROPE); bars(Array.from({ length: 22 }, (_, i) => { const k = i / 22, a = at(h * 0.78), s = -1, b = V(-d - 7, dy(d), s * halfB(d) * 0.93), c = V(-d + 1, dy(d), s * halfB(d) * 0.93); return [b.clone().lerp(a, k * 0.9), c.clone().lerp(a, k * 0.9), 0.025]; }), ROPE); }
  /* ---- the smuggler at the tip, the Sicarios on the railing ---- */
  const man = (w, x, y, z, a) => H.noGun(H.soldier(scene, x, z, a, w, { y, s: 13, ex: { tg: 0, rc: 0 } }));
  { const m = man('smu', -0.95, dy(1) + 0.02, 0, 0); H.bend(m, { hips: [0.02, 0.04], knees: [0.02, 0.05], out: 0.02, lean: 0.1, nod: -0.16, sink: 8.38 }); arm(m, 0, [0.2, 0.75, 0.6], [0.05, 1, 0.15]); arm(m, 1, [0.55, -0.55, -0.45], [0.9, -0.2, -0.2]); m.group.updateMatrixWorld(true); const p = H.hand(m, 0); for (let i = 0; i < 16; i++) { const a = -0.7 + i * 0.09, q = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.3), new THREE.MeshLambertMaterial({ map: note, side: THREE.DoubleSide, emissive: '#223018' })); q.position.set(p.x + Math.sin(a) * 0.3, p.y + 0.22 + Math.cos(a) * 0.18, p.z + (i - 8) * 0.012); q.rotation.set(0, Math.PI / 2, a); q.castShadow = true; scene.add(q); } }
  const seat = (s, d, turnTo, ar, o) => { const p = hullP(d, dy(d) + 1.25, s).add(V(0, 0, -s * 0.25)), m = man('sic', p.x, p.y, p.z, s * turnTo), U = (m.box.max.y - p.y) / 18; H.bend(m, { hips: [1.42, 1.3], knees: [1.35, 1.15], feet: [0.1, 0.1], out: 0.14, sink: 8.4, lean: 0.08, ...o }); m.group.position.y = p.y - 9.4 * U; m.group.updateMatrixWorld(true); ar.forEach((q, i) => q && arm(m, i, ...q)); };
  seat(-1, 4.2, 0.85, [[[0.3, -0.85, 0.35], [0.95, -0.35, -0.2]], [[-0.25, -0.95, -0.35], [0.1, -1, -0.1]]], { turn: 0.35, nod: -0.05 });
  seat(1, 6.5, 0.8, [[[-0.25, -0.95, 0.35], [0.1, -1, 0.1]], [[0.3, 0.75, -0.6], [0.3, 1, -0.2]]], { turn: 0.1, nod: -0.1 });
  { const geo = new THREE.PlaneGeometry(0.42, 0.2, 6, 1), q = geo.attributes.position; for (let j = 0; j < q.count; j++) q.setZ(j, Math.sin(q.getX(j) * 7) * 0.04); geo.computeVertexNormals();
    many(geo, new THREE.MeshLambertMaterial({ map: note, side: THREE.DoubleSide }), Array.from({ length: 46 }, () => { const t = R(0, 1); return [V(-1.2 - t * 9, dy(0) + 2 + R(0, 2.4) + t * 1.6, R(-2.6, 2.6)), R(0, 6), R(0, 6), R(0, 6)]; })); }
  for (const [x, y, z, r, k] of [[-6, 27, 9, 0.3, 1], [-18, 33, 16, -0.2, 1.2], [-34, 40, 4, 0.1, 1.5], [6, 25, 14, -0.3, 1], [-60, 52, 24, 0.2, 2]]) for (const s of [-1, 1]) { const m = add(new THREE.PlaneGeometry(1.1, 0.24), new THREE.MeshLambertMaterial({ color: '#f4ece2', side: THREE.DoubleSide }), x, y + 0.14, z + s * 0.5 * Math.cos(r) * k); m.rotation.set(s * 0.4 + r, Math.PI / 2, 0, 'YXZ'); m.rotation.x = -1.2 + s * 0.35; m.scale.setScalar(k); } // gulls
  for (let i = 0; i < 70; i++) A.sprite(scene, A.glowTex, V(R(-14, 7), R(0.3, 4) * R(0, 1), (i % 2 ? 1 : -1) * R(0, 9)), R(1.5, 5), '#ffe4d4', 0.22, false); // the spray at the stem
  light(scene, V(2, 25, -7), '#ffc890', 14, 18);
  const cam = A.camera(V(7.6, 25.1, -11.6), V(-20, 22.4, 3.4), 51); cam.far = 3200; cam.near = 0.3; cam.updateProjectionMatrix();
  return { scene, cam, grade: { vig: 0.34, tint: '#ff9a60', tintA: 0.2, bloom: 0.28 } }; };

/* ---------- cartel29: the boss has his portrait painted, as kings did (Bene, 01.01.2027). Own room, own painting. ---------- */
SC.cartel29 = async () => {
  const A = window.__api, H = window.__hero, V = (x, y, z) => new THREE.Vector3(x, y, z), R = A.R, IDLE = { mv: 0, ex: { tg: 0, rc: 0 } };
  const mk = (col) => { const scene = A.base([[0, col], [1, col]], col, 400, 900, '#ffd9a8', V(-30, 34, 26), ['#f0d8c0', '#3a2418', 0.9]); return scene; };
  const probe = H.soldier(mk('#000000'), 0, 0, 0, 'bos', { s: 14, ...IDLE }); probe.group.updateMatrixWorld(true); const M = new THREE.Box3().setFromObject(probe.group).getSize(V(0, 0, 0)).y / 1.85;
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0, ...o }), GOLD = std('#c99a3c', { metalness: 0.75, roughness: 0.34 }), VEL = std('#7a1622', { roughness: 0.92 }), WOOD = std('#3a2014', { roughness: 0.55 });
  const kit = (scene) => { const put = (geo, m, x, y, z, o = {}) => { const q = new THREE.Mesh(geo, m); q.position.set(x * M, y * M, z * M); if (o.rx) q.rotation.x = o.rx; if (o.ry) q.rotation.y = o.ry; if (o.rz) q.rotation.z = o.rz; q.castShadow = q.receiveShadow = true; (o.in ?? scene).add(q); return q; };
    return { put, box: (w, h, d, m, x, y, z, o) => put(new THREE.BoxGeometry(w * M, h * M, d * M), m, x, y, z, o), cyl: (r0, r1, h, m, x, y, z, o) => put(new THREE.CylinderGeometry(r0 * M, r1 * M, h * M, 24), m, x, y, z, o), ball: (r, m, x, y, z, o) => put(new THREE.SphereGeometry(r * M, 20, 14), m, x, y, z, o) }; };
  /* the armchair: a high tufted back in a gold frame, rolled arms, turned legs */
  const chair = (scene, x, z, ry) => { const g = new THREE.Group(); g.position.set(x * M, 0, z * M); g.rotation.y = ry; scene.add(g); const K = kit(scene), o = { in: g };
    K.box(0.86, 0.18, 0.78, VEL, 0, 0.44, 0, o); K.box(0.94, 0.07, 0.86, GOLD, 0, 0.34, 0, o); K.box(0.8, 1.15, 0.14, VEL, 0, 1.1, -0.38, o);
    for (const s of [-1, 1]) { K.cyl(0.035, 0.035, 1.35, GOLD, s * 0.45, 1.08, -0.4, o); K.ball(0.075, GOLD, s * 0.45, 1.8, -0.4, o); K.box(0.13, 0.26, 0.7, VEL, s * 0.47, 0.64, 0, o); K.cyl(0.085, 0.085, 0.74, VEL, s * 0.47, 0.79, 0, { in: g, rx: Math.PI / 2 }); K.ball(0.09, GOLD, s * 0.47, 0.79, 0.38, o); for (const f of [-1, 1]) K.cyl(0.055, 0.028, 0.32, GOLD, s * 0.42, 0.16, f * 0.37, o); }
    K.put(new THREE.TorusGeometry(0.43 * M, 0.04 * M, 12, 40, Math.PI), GOLD, 0, 1.66, -0.4, o); K.ball(0.07, GOLD, 0, 2.12, -0.4, o);
    for (let r = 0; r < 5; r++) for (let i = 0; i < 4 - (r % 2); i++) K.ball(0.018, GOLD, -0.24 + i * 0.16 + (r % 2) * 0.08, 0.8 + r * 0.19, -0.3, o); return g; };
  const seated = (scene, x, z, ang) => { const m = H.noGun(H.soldier(scene, x * M, z * M, ang, 'bos', { s: 14, ...IDLE })); H.bend(m, { hips: [1.42, 1.42], knees: [1.4, 1.4], out: 0.12, sink: 8.4, lean: -0.06, nod: -0.04 }); m.group.updateMatrixWorld(true);
    { const w = (o) => o.getWorldPosition(V(0, 0, 0)), L = m.dyn.legs, mid = (a, b) => a.add(b).multiplyScalar(0.5), hip = mid(w(L[0].hip), w(L[1].hip)), knee = mid(w(L[0].knee), w(L[1].knee)), fwd = V(Math.sin(m.chairRy ?? 0.75), 0, Math.cos(m.chairRy ?? 0.75)), reach = (knee.x - hip.x) * fwd.x + (knee.z - hip.z) * fwd.z;
      const at = V(x * M, 0, z * M).addScaledVector(fwd, Math.max(-0.16 * M, 0.43 * M - reach)); m.group.position.x += at.x - hip.x; m.group.position.z += at.z - hip.z; m.group.position.y += 0.66 * M - hip.y; m.group.updateMatrixWorld(true);
      let low = 1e9; const b = new THREE.Box3(); for (const l of L) l.knee.traverseVisible((o) => { if (o.isMesh) low = Math.min(low, b.setFromObject(o).min.y); }); m.userData = { low, front: at.clone().addScaledVector(fwd, reach + 0.06 * M) }; } H.arm(m, 0, [0.35, -0.8, 0.5], [0.95, -0.1, 0.1]); H.arm(m, 1, [0.35, -0.8, -0.5], [0.95, -0.1, -0.1]); m.group.updateMatrixWorld(true); return m; };

  /* 1. the sitting itself, drawn once on its own: the painter's view of him */
  const study = mk('#241610'); { chair(study, 0, 0, 0); seated(study, 0, 0.05, Math.PI / 2); const K = kit(study); for (let i = -6; i <= 6; i++) K.ball(0.34, VEL, i * 0.22 - 1.6, 1.4 + Math.abs(i % 2) * 0.1, -1.1); H.light(study, V(1.2 * M, 2.2 * M, 1.6 * M), '#ffd6a0', 10, 20); study.traverse((o) => { if (o.isDirectionalLight) o.intensity = 1.6; if (o.isHemisphereLight) o.intensity = 0.55; }); }
  const PW = 640, PH = 820, src = document.createElement('canvas'); src.width = PW; src.height = PH; { const size = A.renderer.getSize(new THREE.Vector2()), c = new THREE.PerspectiveCamera(30, PW / PH, 0.1, 900); c.position.set(0.5 * M, 1.35 * M, 3.5 * M); c.lookAt(V(0, 1.18 * M, 0)); A.renderer.setSize(PW, PH, false); A.renderer.render(study, c); src.getContext('2d').drawImage(A.renderer.domElement, 0, 0); A.renderer.setSize(size.x, size.y, false); }
  /* 2. painted by hand: thousands of strokes that follow the picture; the lower part is still charcoal on the primed cloth */
  const art = document.createElement('canvas'); art.width = PW; art.height = PH; { const g = art.getContext('2d'), d = src.getContext('2d').getImageData(0, 0, PW, PH).data, at = (x, y) => { const k = (Math.max(0, Math.min(PH - 1, y | 0)) * PW + Math.max(0, Math.min(PW - 1, x | 0))) * 4; return [d[k], d[k + 1], d[k + 2]]; }, lum = (x, y) => { const c = at(x, y); return c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1; };
    g.fillStyle = '#d9c9a6'; g.fillRect(0, 0, PW, PH); const edge = (x) => PH * 0.76 + Math.sin(x * 0.021) * 38 + Math.sin(x * 0.067) * 17; g.lineCap = 'round';
    for (const [n, len, w, a] of [[2600, 34, 20, 0.96], [6000, 17, 8, 0.9], [9000, 9, 4, 0.85]]) for (let i = 0; i < n; i++) { const x = R(0, PW), y = R(0, PH); if (y > edge(x) + R(-20, 20)) continue; const dx = lum(x + 4, y) - lum(x - 4, y), dy = lum(x, y + 4) - lum(x, y - 4), t = Math.abs(dx) + Math.abs(dy) > 12 ? Math.atan2(dy, dx) + Math.PI / 2 : -0.7 + R(-0.35, 0.35), c = at(x, y), j = R(0.92, 1.14);
      g.strokeStyle = `rgba(${Math.min(255, c[0] * j * 1.08)},${Math.min(255, c[1] * j * 1.02)},${Math.min(255, c[2] * j * 0.94)},${a})`; g.lineWidth = w * R(0.7, 1.2); g.beginPath(); g.moveTo(x - Math.cos(t) * len / 2, y - Math.sin(t) * len / 2); g.lineTo(x + Math.cos(t) * len / 2, y + Math.sin(t) * len / 2); g.stroke(); }
    g.strokeStyle = 'rgba(60,42,30,.75)'; g.lineWidth = 2; for (let y = PH * 0.72; y < PH - 4; y += 3) for (let x = 4; x < PW - 8; x += 5) if (y > edge(x) && Math.abs(lum(x + 5, y) - lum(x, y)) + Math.abs(lum(x, y + 5) - lum(x, y)) > 16) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(2, 7), y + R(-3, 3)); g.stroke(); } }
  const artTex = new THREE.CanvasTexture(art); artTex.colorSpace = THREE.SRGBColorSpace; artTex.anisotropy = 16;

  /* 3. the room */
  const scene = mk('#140b07'), K = kit(scene), sun = H.sunI(scene, 0.35, '#ffb066'); scene.traverse((o) => { if (o.isHemisphereLight) { o.intensity = 0.32; o.color.set('#c89a80'); o.groundColor.set('#1a0e08'); } }); sun.position.set(-26 * M, 13 * M, 9 * M); Object.assign(sun.shadow.camera, { left: -8 * M, right: 8 * M, top: 8 * M, bottom: -8 * M, near: 1, far: 70 * M }); sun.shadow.camera.updateProjectionMatrix();
  for (let i = -9; i <= 9; i++) for (let j = -5; j <= 9; j++) K.box(0.6, 0.06, 0.6, std((i + j) & 1 ? '#1c1512' : '#b7a48a', { roughness: 0.28, metalness: 0.1 }), i * 0.6, -0.03, j * 0.6);
  K.box(14, 5, 0.2, std('#2b1a12'), 0, 2.5, -2.4); for (let i = -6; i <= 6; i++) { const x = i * 0.98; K.box(0.8, 1.0, 0.05, WOOD, x, 0.62, -2.28); for (const [w, h, y] of [[0.84, 0.035, 1.14], [0.84, 0.035, 0.1]]) K.box(w, h, 0.07, GOLD, x, y, -2.27); K.box(0.035, 1.9, 0.04, GOLD, x + 0.49, 2.2, -2.29); } K.box(14, 0.09, 0.12, GOLD, 0, 1.22, -2.26);
  /* velvet curtains in real folds, tied back */
  const curtain = (cx, w, tie, z) => { const geo = new THREE.PlaneGeometry(w * M, 3.9 * M, 90, 60), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / M, y = p.getY(i) / M + 1.95, pinch = 1 - 0.55 * Math.exp(-((y - 1.15) ** 2) / 0.14); p.setX(i, (tie * w / 2 + (x - tie * w / 2) * pinch) * M); p.setZ(i, (Math.sin(x * 26) * 0.08 + Math.sin(x * 11 + y) * 0.04) * M * pinch); } geo.computeVertexNormals(); K.put(geo, std('#73121e', { roughness: 0.95, side: THREE.DoubleSide }), cx, 1.95, z); K.box(0.2, 0.09, 0.22, GOLD, cx + tie * w / 2 * 0.75, 1.15, z + 0.06); };
  curtain(-3.35, 1.0, -1, -1.75); curtain(-1.0, 0.75, 1, -2.05); K.box(3.6, 0.28, 0.25, VEL, -2.2, 3.35, -1.9); K.box(3.7, 0.06, 0.3, GOLD, -2.2, 3.2, -1.9);
  /* the window with the evening over the sea */
  { const c = document.createElement('canvas'); c.width = 512; c.height = 768; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 768); for (const [s, col] of [[0, '#2a1830'], [0.35, '#5a2c40'], [0.62, '#a8503c'], [0.72, '#e08a50'], [0.73, '#3a2028'], [1, '#140c10']]) gr.addColorStop(s, col); g.fillStyle = gr; g.fillRect(0, 0, 512, 768); g.fillStyle = '#ffeeb8'; g.beginPath(); g.arc(290, 520, 44, Math.PI, 0); g.fill(); for (let i = 0; i < 240; i++) { g.fillStyle = `rgba(255,210,130,${R(0.1, 0.6)})`; g.fillRect(290 + R(-1, 1) * (20 + (i % 60) * 2), 566 + R(0, 190), R(8, 40), 3); }
    g.fillStyle = '#1c0f10'; for (const [x, h] of [[70, 330], [140, 420], [450, 380]]) { g.fillRect(x - 5, 768 - h, 10, h); for (let i = 0; i < 9; i++) { const a = -Math.PI + i * Math.PI / 8; g.beginPath(); g.moveTo(x, 768 - h); g.quadraticCurveTo(x + Math.cos(a) * 60, 768 - h + Math.sin(a) * 70, x + Math.cos(a) * 100, 768 - h + Math.sin(a) * 30 + 30); g.quadraticCurveTo(x + Math.cos(a) * 55, 768 - h + Math.sin(a) * 45, x, 768 - h + 10); g.fill(); } }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; K.put(new THREE.PlaneGeometry(1.5 * M, 2.25 * M), new THREE.MeshBasicMaterial({ map: t }), -2.2, 2.0, -2.27); for (const x of [-2.97, -2.2, -1.43]) K.box(0.06, 2.32, 0.08, WOOD, x, 2.0, -2.24); for (const y of [0.86, 1.65, 2.4, 3.14]) K.box(1.6, 0.06, 0.08, WOOD, -2.2, y, -2.24); }
  /* pictures of the ancestors in heavy frames: empty darkness with a gold rim */
  for (const [x, y, w, h] of [[0.15, 2.45, 0.8, 1.05], [3.1, 2.55, 0.95, 0.75]]) { K.box(w + 0.16, h + 0.16, 0.08, GOLD, x, y, -2.25); K.box(w, h, 0.1, std('#1a1310'), x, y, -2.24); { const c = document.createElement('canvas'); c.width = 400; c.height = Math.round(400 * h / w); const g = c.getContext('2d'), H2 = c.height, sky = g.createLinearGradient(0, 0, 0, H2); sky.addColorStop(0, '#2a1c20'); sky.addColorStop(0.6, '#a85a34'); sky.addColorStop(0.62, '#3a2418'); sky.addColorStop(1, '#150d09'); g.fillStyle = sky; g.fillRect(0, 0, 400, H2); for (let i = 0; i < 900; i++) { g.strokeStyle = `rgba(${R(40, 200) | 0},${R(30, 110) | 0},${R(20, 60) | 0},.25)`; g.lineWidth = R(3, 9); const a = R(0, 400), b = R(0, H2); g.beginPath(); g.moveTo(a, b); g.lineTo(a + R(8, 40), b + R(-6, 6)); g.stroke(); } g.fillStyle = '#140c08'; for (const px of [90, 300]) { g.fillRect(px, H2 * 0.3, 7, H2 * 0.34); for (let i = 0; i < 8; i++) { g.beginPath(); g.ellipse(px + 3 + Math.cos(i * 0.8) * 30, H2 * 0.3 + Math.sin(i * 0.8) * 16, 34, 6, i * 0.8, 0, 7); g.fill(); } } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; K.put(new THREE.PlaneGeometry(w * M, h * M), std('#ffffff', { map: t }), x, y, -2.185); } }
  /* a red carpet with a gold border under the chair */
  K.box(2.4, 0.025, 2.2, std('#5e1019', { roughness: 0.96 }), -2.15, 0.012, 0.1); for (const [w, d, x, z] of [[2.2, 0.06, -2.15, -0.9], [2.2, 0.06, -2.15, 1.1], [0.06, 2.06, -3.22, 0.1], [0.06, 2.06, -1.08, 0.1]]) K.box(w, 0.03, d, GOLD, x, 0.014, z);
  chair(scene, -2.2, -0.05, 0.75); const boss = seated(scene, -2.2, -0.05, 0.82);
  { const { low, front } = boss.userData; if (low > 0.07 * M) { const fx = front.x / M, fz = front.z / M, h = low / M; K.box(0.56, h - 0.07, 0.34, GOLD, fx, (h - 0.07) / 2, fz, { ry: 0.75 }); K.box(0.6, 0.08, 0.38, VEL, fx, h - 0.04, fz, { ry: 0.75 }); } }
  { const p = H.hand(boss, 0); const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.035 * M, 0.026 * M, 0.09 * M, 20), std('#a85a1c', { roughness: 0.1, transparent: true, opacity: 0.85 })); gl.position.copy(p).add(V(0.02 * M, 0.05 * M, 0)); scene.add(gl); }
  /* side table: bottle, gold bars, a bowl of fruit */
  K.cyl(0.26, 0.26, 0.04, WOOD, -3.2, 0.72, 0.5); K.cyl(0.03, 0.05, 0.7, GOLD, -3.2, 0.36, 0.5); K.cyl(0.18, 0.2, 0.03, GOLD, -3.2, 0.02, 0.5); K.cyl(0.055, 0.065, 0.24, std('#5a3010', { roughness: 0.1 }), -3.3, 0.86, 0.45); K.cyl(0.018, 0.028, 0.1, GOLD, -3.3, 1.02, 0.45); for (const [y, x] of [[0.77, -3.12], [0.77, -2.99], [0.82, -3.055]]) K.box(0.11, 0.045, 0.22, GOLD, x, y, 0.5);
  /* the easel with the canvas, turned to us */
  const EX = 1.35, EZ = 0.15, ry = -0.42, E = new THREE.Group(); E.position.set(EX * M, 0, EZ * M); E.rotation.y = ry; scene.add(E); const eo = { in: E };
  for (const s of [-1, 1]) K.box(0.06, 2.3, 0.06, WOOD, s * 0.44, 1.1, -0.06, { in: E, rz: s * 0.15 }); K.box(0.06, 2.25, 0.06, WOOD, 0, 1.06, -0.5, { in: E, rx: 0.36 }); K.box(1.14, 0.07, 0.12, WOOD, 0, 0.64, 0.03, eo); K.box(0.4, 0.06, 0.08, WOOD, 0, 2.08, -0.02, eo);
  K.box(1.0, 1.28, 0.05, std('#c9b690'), 0, 1.33, 0, eo); K.put(new THREE.PlaneGeometry(0.98 * M, 1.256 * M), std('#ffffff', { map: artTex, roughness: 0.55, emissive: '#ffffff', emissiveMap: artTex, emissiveIntensity: 0.02, color: '#c8bcaa' }), 0, 1.33, 0.028, eo);
  /* stool with paints and brushes */
  K.cyl(0.24, 0.24, 0.05, WOOD, 0.55, 0.62, 0.75); for (const [x, z] of [[-0.14, -0.14], [0.14, -0.14], [0, 0.17]]) K.cyl(0.022, 0.028, 0.62, WOOD, 0.55 + x, 0.31, 0.75 + z);
  for (let i = 0; i < 8; i++) K.cyl(0.022, 0.022, 0.12, std(['#a81c24', '#d8a020', '#2a6a4a', '#e8e0d0', '#5a2a6a', '#c85a20', '#1a1a1a', '#7a4a2a'][i], { roughness: 0.3, metalness: 0.4 }), 0.43 + (i % 4) * 0.075, 0.67, 0.69 + (i >> 2) * 0.1, { rz: Math.PI / 2, ry: R(-0.5, 0.5) });
  K.cyl(0.055, 0.05, 0.13, std('#8a6a4a'), 0.68, 0.71, 0.82); for (let i = 0; i < 7; i++) K.cyl(0.006, 0.006, 0.26, WOOD, 0.68 + R(-0.03, 0.03), 0.86, 0.82 + R(-0.03, 0.03), { rz: R(-0.3, 0.3), rx: R(-0.3, 0.3) });
  /* the painter: brush in the raised hand, palette on the arm, head bent to one side */
  const man = H.noGun(H.soldier(scene, 2.45 * M, 0.55 * M, 2.72, 'uzi0', { s: 13.6, ...IDLE })); H.bend(man, { nod: 0.08, turn: 0.28, lean: 0.04, twist: 0.1 }); H.arm(man, 0, [0.55, -0.55, 0.35], [0.75, 0.55, -0.15]); H.arm(man, 1, [0.25, -0.85, -0.35], [0.85, 0.05, 0.2]); man.group.updateMatrixWorld(true);
  { const p = H.hand(man, 0), tip = V((EX + 0.28) * M, 1.5 * M, (EZ + 0.24) * M), d = tip.clone().sub(p).normalize(); const stick = (a, b, r, m) => { const v = b.clone().sub(a), q = new THREE.Mesh(new THREE.CylinderGeometry(r * M, r * M, v.length(), 10), m); q.position.copy(a).add(b).multiplyScalar(0.5); q.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize()); q.castShadow = true; scene.add(q); };
    const e = p.clone().addScaledVector(d, 0.28 * M); stick(p.clone().addScaledVector(d, -0.08 * M), e, 0.007, std('#c8904a')); stick(e, e.clone().addScaledVector(d, 0.04 * M), 0.01, GOLD); stick(e.clone().addScaledVector(d, 0.04 * M), e.clone().addScaledVector(d, 0.085 * M), 0.009, std('#a81c24')); }
  { const p = H.hand(man, 1), g = new THREE.Group(); g.position.copy(p).add(V(0, 0.04 * M, 0.06 * M)); g.rotation.set(0.75, 0.25, 0); scene.add(g); const sh = new THREE.Shape(); sh.absellipse(0, 0, 0.21 * M, 0.15 * M, 0, Math.PI * 2); const hole = new THREE.Path(); hole.absellipse(0.11 * M, -0.03 * M, 0.035 * M, 0.028 * M, 0, Math.PI * 2, true); sh.holes.push(hole);
    const pal = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.012 * M, bevelEnabled: false }), std('#a8743c', { roughness: 0.4 })); pal.castShadow = true; g.add(pal); ['#a81c24', '#d8a020', '#2a6a4a', '#f0e8d8', '#5a2a6a', '#c85a20', '#3a241a'].forEach((col, i) => { const a = 0.5 + i * 0.62, q = new THREE.Mesh(new THREE.SphereGeometry(0.028 * M, 14, 10), std(col, { roughness: 0.25 })); q.position.set(Math.cos(a) * 0.14 * M, Math.sin(a) * 0.095 * M, 0.018 * M); q.scale.z = 0.45; g.add(q); }); }
  /* light: the evening through the window, candles, a soft key on canvas and faces */
  for (const [x, z] of [[-3.75, -0.9], [3.35, -0.9]]) { K.cyl(0.14, 0.18, 0.05, GOLD, x, 0.02, z); K.cyl(0.028, 0.04, 1.45, GOLD, x, 0.75, z); for (const s of [-1, 0, 1]) { K.cyl(0.016, 0.016, 0.16, std('#f0e4cc'), x + s * 0.14, 1.55 + (s ? 0 : 0.09), z); A.sprite(scene, A.glowTex, V((x + s * 0.14) * M, (1.68 + (s ? 0 : 0.09)) * M, z * M), 0.2 * M, '#ffb850', 1); } K.box(0.3, 0.025, 0.025, GOLD, x, 1.46, z); H.light(scene, V(x * M, 1.8 * M, (z + 0.25) * M), '#ff9a3c', 26, 5.5 * M); }
  { const cx = -0.55, cy = 3.05, cz = -0.7; K.cyl(0.008, 0.008, 0.9, GOLD, cx, cy + 0.5, cz); K.put(new THREE.TorusGeometry(0.42 * M, 0.018 * M, 8, 48), GOLD, cx, cy, cz, { rx: Math.PI / 2 }); K.ball(0.09, GOLD, cx, cy - 0.06, cz);
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, x = cx + Math.cos(a) * 0.42, z = cz + Math.sin(a) * 0.42; K.cyl(0.014, 0.014, 0.13, std('#f0e4cc', { emissive: '#4a3418' }), x, cy + 0.08, z); A.sprite(scene, A.glowTex, V(x * M, (cy + 0.19) * M, z * M), 0.15 * M, '#ffb040', 1); K.ball(0.016, std('#ffe8c0', { emissive: '#ffd080' }), x, cy - 0.06, z); } H.light(scene, V(cx * M, (cy - 0.15) * M, cz * M), '#ffa446', 34, 7 * M); }
  for (const [x, y, z] of [[-3.32, 0.9, 0.62], [0.33, 0.72, 0.72]]) { K.cyl(0.05, 0.06, 0.02, GOLD, x, y - 0.06, z); K.cyl(0.018, 0.018, 0.12, std('#f0e4cc', { emissive: '#3a2810' }), x, y, z); A.sprite(scene, A.glowTex, V(x * M, (y + 0.1) * M, z * M), 0.14 * M, '#ffb850', 1); H.light(scene, V(x * M, (y + 0.15) * M, z * M), '#ff8c30', 2.5, 2.2 * M); }
  H.light(scene, V(-0.9 * M, 2.2 * M, 2.0 * M), '#ffb874', 38, 8 * M); H.light(scene, V(1.9 * M, 1.9 * M, 1.5 * M), '#ffc488', 22, 5 * M); H.light(scene, V(-2.6 * M, 2.2 * M, -1.6 * M), '#c8607a', 14, 5 * M);
  for (let i = 0; i < 120; i++) { const t = R(0, 1); A.sprite(scene, A.glowTex, V((-2.4 + t * 2.6 + R(-0.4, 0.4)) * M, (2.6 - t * 1.9 + R(-0.4, 0.4)) * M, (-1.6 + t * 1.6 + R(-0.3, 0.3)) * M), R(0.008, 0.02) * M, '#ffd8a0', R(0.2, 0.7)); }
  const cam = A.camera(V(0.05 * M, 1.5 * M, 5.9 * M), V(0, 1.22 * M, 0), 35); cam.far = 2000; cam.updateProjectionMatrix();
  return { scene, cam, grade: { vig: 0.62, tint: '#ff9448', tintA: 0.2, bloom: 0.42, lift: 'contrast(1.05) saturate(0.96) brightness(1.04)' } };
};

/* ---------- cartel30: dice in front of the café (Bene, 01.01.2027). Own street, own men. ---------- */
SC.cartel30 = async () => {
  const A = window.__api, H = window.__hero, V = (x, y, z) => new THREE.Vector3(x, y, z), R = A.R, IDLE = { mv: 0, ex: { tg: 0, rc: 0 } };
  const mk = () => A.base([[0, '#2a1830'], [0.45, '#8a3c48'], [0.62, '#e08a50'], [1, '#2a1610']], '#5a2c28', 300, 900, '#ffb470', V(-30, 22, 30), ['#b87a70', '#24140c', 0.55]);
  const probe = H.soldier(mk(), 0, 0, 0, 'uzi0', { s: 13.5, ...IDLE }); probe.group.updateMatrixWorld(true); const M = new THREE.Box3().setFromObject(probe.group).getSize(V(0, 0, 0)).y / 1.82;
  const scene = mk(), std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...o }), GOLD = std('#b8903c', { metalness: 0.7, roughness: 0.35 }), WOOD = std('#5a3620', { roughness: 0.55 }), IRON = std('#1c1a1a', { metalness: 0.6, roughness: 0.45 });
  const put = (geo, m, x, y, z, o = {}) => { const q = new THREE.Mesh(geo, m); q.position.set(x * M, y * M, z * M); q.rotation.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0); q.castShadow = q.receiveShadow = true; scene.add(q); return q; };
  const box = (w, h, d, m, x, y, z, o) => put(new THREE.BoxGeometry(w * M, h * M, d * M), m, x, y, z, o), cyl = (r0, r1, h, m, x, y, z, o) => put(new THREE.CylinderGeometry(r0 * M, r1 * M, h * M, 28), m, x, y, z, o), ball = (r, m, x, y, z) => put(new THREE.SphereGeometry(r * M, 16, 12), m, x, y, z);
  const spr = (tex, x, y, z, s, col, op, add) => A.sprite(scene, tex, V(x * M, y * M, z * M), s * M, col, op, add), glow = (x, y, z, s, col, op = 1) => spr(A.glowTex, x, y, z, s, col, op), lamp = (x, y, z, col, i, r) => H.light(scene, V(x * M, y * M, z * M), col, i, r * M);
  const sun = H.sunI(scene, 0.9, '#ff9a5c'); sun.position.set(-22 * M, 9 * M, 14 * M); Object.assign(sun.shadow.camera, { left: -9 * M, right: 9 * M, top: 9 * M, bottom: -9 * M, near: 1, far: 60 * M }); sun.shadow.camera.updateProjectionMatrix();
  const tiles = (cols, w, h, cell, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); for (let y = 0; y < h; y += cell[1]) for (let x = (y / cell[1] % 2) * -cell[0] / 2; x < w; x += cell[0]) { g.fillStyle = cols[(R(0, cols.length)) | 0]; g.fillRect(x + 2, y + 2, cell[0] - 4, cell[1] - 4); } draw?.(g); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const speck = (g) => { for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${R(0, 1) < 0.5 ? '0,0,0' : '255,240,220'},${R(0.04, 0.16)})`; g.fillRect(R(0, 1024), R(0, 1024), R(1, 4), R(1, 4)); } };
  /* pavement and street */
  { const t = tiles(['#8a6a54', '#96745c', '#7e6050', '#a07a60'], 1024, 1024, [128, 128], speck); t.repeat.set(5, 2.2); put(new THREE.PlaneGeometry(22 * M, 7 * M), std('#ffffff', { map: t, roughness: 0.6 }), 0, 0, 0.3, { rx: -Math.PI / 2 }); box(22, 0.14, 0.24, std('#6a564a'), 0, -0.05, 3.9); put(new THREE.PlaneGeometry(22 * M, 8 * M), std('#2c2422', { roughness: 0.4 }), 0, -0.12, 7.9, { rx: -Math.PI / 2 }); }
  /* the front of the café: plaster, arched door and windows with warm light inside, the sign, a striped awning */
  { const t = tiles(['#9c6a58', '#a07060', '#966250'], 1024, 1024, [512, 512], (g) => { speck(g); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(80,35,20,${R(0.03, 0.1)})`; g.beginPath(); g.ellipse(R(0, 1024), R(0, 1024), R(20, 90), R(40, 200), 0, 0, 7); g.fill(); } }); t.repeat.set(4, 1.2); box(22, 5.4, 0.3, std('#ffffff', { map: t }), 0, 2.7, -2.5); }
  const inside = (w, h, bottles) => { const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const g = c.getContext('2d'), gr = g.createRadialGradient(256, c.height * 0.25, 20, 256, c.height * 0.4, c.height); gr.addColorStop(0, '#ffd890'); gr.addColorStop(0.4, '#b8642c'); gr.addColorStop(1, '#2c1208'); g.fillStyle = gr; g.fillRect(0, 0, 512, c.height); if (bottles) for (let r = 0; r < 3; r++) { g.fillStyle = '#2a140a'; g.fillRect(20, c.height * (0.3 + r * 0.18), 470, 10); for (let i = 0; i < 16; i++) { g.fillStyle = ['#3a5a2c', '#7a3a14', '#c89040', '#5a1418'][(i + r) % 4]; const x = 34 + i * 29; g.fillRect(x, c.height * (0.3 + r * 0.18) - 56, 17, 56); g.fillRect(x + 5, c.height * (0.3 + r * 0.18) - 78, 7, 24); } } g.fillStyle = '#1c0c06'; g.fillRect(0, c.height * 0.8, 512, c.height * 0.2); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshBasicMaterial({ map: t, color: '#c8c8c8' }); };
  for (const [x, w, h, y, bt] of [[-3.4, 1.7, 2.0, 1.75, true], [-0.9, 1.25, 2.55, 1.28, false], [1.65, 1.9, 2.0, 1.75, true], [4.4, 1.3, 2.0, 1.75, false]]) { put(new THREE.PlaneGeometry(w * M, h * M), inside(w, h, bt), x, y, -2.33); put(new THREE.CircleGeometry(w / 2 * M, 40, 0, Math.PI), inside(w, w / 2, false), x, y + h / 2, -2.33); put(new THREE.TorusGeometry(w / 2 * M, 0.07 * M, 10, 48, Math.PI), std('#e8d0b0'), x, y + h / 2, -2.3);
    for (const s of [-1, 0, 1]) box(s ? 0.1 : 0.04, h, 0.08, s ? std('#e8d0b0') : WOOD, x + s * w / 2, y, -2.3); box(w, 0.05, 0.07, WOOD, x, y + h / 2, -2.3); if (h < 2.3) { box(w + 0.24, 0.1, 0.22, std('#e8d0b0'), x, y - h / 2 - 0.04, -2.25); box(w * 0.9, 0.16, 0.18, std('#8a4a30'), x, y - h / 2 + 0.07, -2.18); for (let i = 0; i < 40; i++) ball(R(0.03, 0.06), std(R(0, 1) < 0.25 ? '#c83858' : '#3c5a30'), x + R(-w * 0.43, w * 0.43), y - h / 2 + R(0.16, 0.26), -2.16); } lamp(x, y, -1.8, '#ff9a48', 5, 3.5); }
  { const c = document.createElement('canvas'); c.width = 1024; c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#1f4a46'; g.fillRect(0, 0, 1024, 160); g.strokeStyle = '#e0b858'; g.lineWidth = 8; g.strokeRect(12, 12, 1000, 136); g.fillStyle = '#f0d488'; g.font = 'italic bold 100px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Café La Paloma', 512, 86); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; put(new THREE.PlaneGeometry(3.4 * M, 0.53 * M), std('#ffffff', { map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.22 }), 1.65, 3.92, -2.32); }
  for (const [x, w] of [[-3.4, 2.5], [1.65, 2.9]]) { const n = Math.round(w / 0.24); for (let i = 0; i < n; i++) { const px = x - w / 2 + (i + 0.5) * w / n, m = std(i % 2 ? '#e8d8bc' : '#1f6a62'); box(w / n * 1.01, 0.035, 1.0, m, px, 3.28, -1.9, { rx: 0.38 }); put(new THREE.CircleGeometry(w / n * 0.5 * M, 18, Math.PI, Math.PI), m, px, 3.09, -1.43); } cyl(0.02, 0.02, w, IRON, x, 3.1, -1.43, { rz: Math.PI / 2 }); }
  /* strings of lamps over the pavement, a lantern by the door, palms in clay pots, a board */
  for (const [y0, z] of [[3.3, -0.6], [3.75, 0.9]]) { let prev; for (let i = 0; i <= 46; i++) { const x = -6 + i * 0.27, y = y0 - Math.abs(Math.sin(i / 46 * Math.PI * 3)) * 0.28, p = V(x * M, y * M, z * M); if (prev) H.rod(scene, prev, p, 0.004 * M, '#1a1210'); prev = p; if (i % 2 === 0) { ball(0.026, std('#fff0c8', { emissive: '#ffc860' }), x, y - 0.05, z); glow(x, y - 0.05, z, 0.16, '#ffb040', 0.85); } } }
  for (const x of [-3.4, -0.3, 2.9]) lamp(x, 2.9, -0.4, '#ffaa50', 13, 5);
  for (const [x, z, s] of [[-4.75, -1.8, 1.15], [0.25, -1.95, 0.85], [3.45, -1.7, 1]]) { cyl(0.24 * s, 0.17 * s, 0.46 * s, std('#a05230'), x, 0.23 * s, z); cyl(0.26 * s, 0.26 * s, 0.05, std('#a05230'), x, 0.46 * s, z); for (let i = 0; i < 15; i++) { const a = i * 2.4, len = R(0.55, 0.95) * s, up = R(0.35, 1.25); for (let k = 0; k < 14; k++) { const u = (k + 0.5) / 14, px = x + Math.cos(a) * len * u * Math.cos(up * (1 - u * 0.5)), pz = z + Math.sin(a) * len * u * Math.cos(up * (1 - u * 0.5)), py = 0.48 * s + len * (u * Math.sin(up) - u * u * 0.45); box(len / 12, 0.006, 0.13 * s * Math.sin(Math.PI * (0.12 + u * 0.85)), std(i % 3 ? '#3a5c34' : '#4a6a38'), px, py, pz, { ry: -a, rz: up - u * 1.3 }); } } }
  /* the table */
  const CX = 1.75, CZ = 0.55, TH = 0.74;
  cyl(0.62, 0.62, 0.045, std('#c8b498', { roughness: 0.25 }), CX, TH, CZ); put(new THREE.TorusGeometry(0.625 * M, 0.018 * M, 10, 60), GOLD, CX, TH, CZ, { rx: Math.PI / 2 }); cyl(0.04, 0.05, TH - 0.04, IRON, CX, TH / 2, CZ); for (let i = 0; i < 3; i++) box(0.34, 0.035, 0.06, IRON, CX + Math.cos(i * 2.09) * 0.17, 0.03, CZ + Math.sin(i * 2.09) * 0.17, { ry: -i * 2.09 });
  const top = TH + 0.025;
  /* dice with their pips, a leather cup, stakes, glasses, bottle, ashtray */
  { const pips = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]] }, face = (n) => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#f4ecdc'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#16100c'; for (const [a, b] of pips[n]) { g.beginPath(); g.arc(32 + a * 17, 32 + b * 17, 7, 0, 7); g.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return std('#ffffff', { map: t, roughness: 0.3 }); };
    for (const [x, z, a, order] of [[-0.06, 0.08, 0.4, [2, 5, 6, 1, 3, 4]], [0.05, 0.16, 1.1, [1, 6, 5, 2, 4, 3]], [0.1, 0.02, -0.5, [3, 4, 6, 1, 2, 5]]]) { const q = new THREE.Mesh(new THREE.BoxGeometry(0.062 * M, 0.062 * M, 0.062 * M), order.map(face)); q.position.set((CX + x) * M, (top + 0.031) * M, (CZ + z) * M); q.rotation.y = a; q.castShadow = true; scene.add(q); } }
  cyl(0.06, 0.048, 0.13, std('#5a2e18'), CX - 0.26, top + 0.062, CZ + 0.16, { rz: Math.PI / 2, ry: 0.5 });
  for (let i = 0; i < 16; i++) { const a = R(0, 6.28), d = R(0.2, 0.46); box(0.155, 0.004, 0.068, std(i % 3 ? '#8aa878' : '#a8b890'), CX + Math.cos(a) * d * 0.9, top + 0.003 + i * 0.0009, CZ + Math.sin(a) * d * 0.6 - 0.08, { ry: R(0, 3.1) }); }
  for (const [x, z, n] of [[-0.3, -0.18, 6], [0.32, 0.2, 4], [0.36, 0.08, 8]]) for (let i = 0; i < n; i++) cyl(0.027, 0.027, 0.009, GOLD, CX + x, top + 0.006 + i * 0.01, CZ + z);
  for (const [x, z] of [[-0.4, 0.06], [0.22, -0.34], [0.44, -0.06]]) { cyl(0.032, 0.027, 0.09, std('#c8701c', { transparent: true, opacity: 0.85, roughness: 0.08 }), CX + x, top + 0.046, CZ + z); }
  cyl(0.045, 0.05, 0.22, std('#4a2408', { roughness: 0.08 }), CX - 0.06, top + 0.11, CZ - 0.3); cyl(0.016, 0.026, 0.09, std('#4a2408', { roughness: 0.08 }), CX - 0.06, top + 0.265, CZ - 0.3); cyl(0.075, 0.06, 0.035, std('#7a8488', { metalness: 0.8, roughness: 0.3 }), CX + 0.16, top + 0.018, CZ - 0.16);
  cyl(0.035, 0.045, 0.05, GOLD, CX - 0.16, top + 0.025, CZ - 0.16); cyl(0.018, 0.018, 0.1, std('#f0e4cc', { emissive: '#5a3a14' }), CX - 0.16, top + 0.1, CZ - 0.16); glow(CX - 0.16, top + 0.19, CZ - 0.16, 0.12, '#ffb850'); lamp(CX - 0.16, top + 0.28, CZ - 0.16, '#ff8c30', 5, 2.6);
  /* a bentwood chair and the man on it: seat and feet fit each other */
  const smoke = (x, y, z, n, h) => { for (let i = 0; i < n; i++) { const u = i / n; spr(A.puffTex, x + Math.sin(u * 9) * 0.05 * (0.4 + u) + u * 0.12, y + u * h, z + Math.cos(u * 7) * 0.03, 0.03 + u * 0.2, '#e8d4c0', 0.24 * (1 - u * 0.8), false); } };
  const sitter = (w, ang, dist, arms, o = {}) => { const a = ang, x = CX + Math.cos(a) * dist, z = CZ + Math.sin(a) * dist, face = Math.atan2(CZ - z, CX - x);
    const m = H.noGun(H.soldier(scene, x * M, z * M, face + (o.turn ?? 0), w, { s: 13.5, ...IDLE })); H.bend(m, { hips: [1.42, 1.42], knees: [1.4, 1.4], out: o.out ?? 0.14, sink: 8.4, lean: o.lean ?? 0.08, nod: o.nod ?? 0.04 }); m.group.updateMatrixWorld(true);
    const L = m.dyn.legs, W0 = (j) => j.getWorldPosition(V(0, 0, 0)), hip = W0(L[0].hip).add(W0(L[1].hip)).multiplyScalar(0.5); let low = 1e9; const b = new THREE.Box3(); for (const l of L) l.knee.traverseVisible((q) => { if (q.isMesh) low = Math.min(low, b.setFromObject(q).min.y); });
    m.group.position.x += x * M - hip.x; m.group.position.z += z * M - hip.z; m.group.position.y -= low - 0.005 * M; m.group.updateMatrixWorld(true); const seat = (hip.y - low) / M - 0.11;
    const fx = Math.cos(face), fz = Math.sin(face), bx = x - fx * 0.24, bz = z - fz * 0.24; cyl(0.22, 0.22, 0.04, WOOD, x - fx * 0.03, seat, z - fz * 0.03); for (const [p, q] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) cyl(0.022, 0.016, seat, WOOD, x + p * 0.15 * fx - q * 0.15 * fz, seat / 2, z + p * 0.15 * fz + q * 0.15 * fx, { rz: 0 });
    for (const q of [-1, 1]) cyl(0.02, 0.022, 0.52, WOOD, bx + q * 0.17 * fz, seat + 0.26, bz - q * 0.17 * fx); put(new THREE.TorusGeometry(0.17 * M, 0.022 * M, 10, 30, Math.PI), WOOD, bx, seat + 0.5, bz, { ry: Math.PI / 2 - face }); box(0.34, 0.07, 0.03, WOOD, bx, seat + 0.36, bz, { ry: Math.PI / 2 - face });
    arms.forEach((q, i) => q && H.arm(m, i, ...q)); m.group.updateMatrixWorld(true); return m; };
  const joint = (m, i) => { const p = H.hand(m, i).divideScalar(M), h = m.group.position.clone().divideScalar(M), d = V(CX - p.x, 0.25, CZ - p.z).normalize(), a = p.clone().add(V(0, 0.045, 0)), b = a.clone().addScaledVector(d, 0.13);
    const q = new THREE.Mesh(new THREE.CylinderGeometry(0.014 * M, 0.008 * M, 0.13 * M, 10), std('#f4ecd8')); q.position.copy(a).add(b).multiplyScalar(0.5 * M); q.quaternion.setFromUnitVectors(V(0, 1, 0), d); scene.add(q); ball(0.015, std('#ff7a20', { emissive: '#ff5a10', emissiveIntensity: 2 }), b.x, b.y, b.z); glow(b.x, b.y, b.z, 0.07, '#ff6a20'); smoke(b.x, b.y + 0.03, b.z, 30, 0.75); };
  const up = [[0.4, -0.75, 0.35], [0.7, 0.7, -0.35]], rest = [[0.45, -0.85, 0.2], [1, -0.05, -0.15]], throwing = [[0.85, -0.25, 0.1], [1, -0.1, -0.15]], mir = (q) => q.map(([x, y, z]) => [x, y, -z]);
  const a1 = sitter('uzi1', Math.PI * 0.98, 0.93, [rest, mir(up)], { lean: 0.02, nod: -0.08 }); joint(a1, 1);
  const a2 = sitter('uzi4', Math.PI * 1.52, 0.95, [throwing, mir(rest)], { lean: 0.2, nod: 0.12 });
  const a3 = sitter('uzi0', Math.PI * 0.06, 0.93, [up, mir(rest)], { lean: -0.06, turn: -0.12 }); joint(a3, 0);
  /* a fourth leans in the door and watches */
  const w4 = H.noGun(H.soldier(scene, -0.9 * M, -1.75 * M, 0.55, 'smu', { s: 13.5, ...IDLE })); H.arm(w4, 0, [0.35, -0.85, 0.3], [0.65, 0.7, -0.35]); w4.group.updateMatrixWorld(true);
  for (let i = 0; i < 26; i++) spr(A.puffTex, CX + R(-0.9, 0.9), 1.6 + R(-0.2, 0.9), CZ + R(-0.5, 0.4), R(0.4, 0.9), '#c8a08a', R(0.03, 0.07), false);
  lamp(0.2, 2.2, 2.4, '#ffb478', 22, 7); lamp(3.6, 1.9, 1.6, '#ff9a5a', 16, 5); lamp(-2.5, 2.4, 1.5, '#c86a70', 12, 7);
  const cam = A.camera(V(-0.15 * M, 1.72 * M, 4.9 * M), V(0.1 * M, 1.62 * M, -0.3 * M), 43); cam.far = 2000; cam.updateProjectionMatrix();
  return { scene, cam, grade: { vig: 0.52, tint: '#ff9a50', tintA: 0.08, bloom: 0.34, lift: 'contrast(1.08) saturate(0.9) brightness(1.02)' } };
};

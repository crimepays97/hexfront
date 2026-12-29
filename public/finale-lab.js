// finale-lab.js - a closing scene (finale-scenes.js, Bene 29.12.2026): the world dissolves, the battlefield lies under a small hydroponic dome in a laboratory. Scientists watch it and take notes;
// on the screen beside the dome the bar runs full and then says "Test successful". Everything is built in metres (floor at y = 0) and scaled so that the field fits under the dome.
import * as THREE from 'three';
import { HQ } from './perf.js';
import { MATCH } from './finale-pick.js';
import { makePeople } from './finale-people.js';
import { ease, lerp, span, bump, matFactory, mesh, ball, cyl, box, rod, V, tailClock, finish, canvasTex, rnd } from './finale-kit.js';

export const SCENE = { total: 9.6, dissolve0: 0.6, dissolve1: 2.6, fade0: 8.2, fade1: 9.4, title: 9.2, end: 14.2, simFrom: 0.4, simTo: 1.7, warm: 9, sound: 'lab', // seconds
  run: [2.1, 4.5], ok: 4.6, write: [[2.3, 4.3], [6.0, 9.6]], hm: [[3.3, 0], [5.2, 1], [5.8, 2]] };

const RD = 0.8, DH = 0.6, TOP = 0.92; // metres: radius and height of the dome, height of the table

export function createFinale(kit) {
  const { scene, K, HX, HZ, PY } = kit, FXw = HX * K, FZw = HZ * K, M = Math.hypot(FXw, FZw) * 1.05 / RD; // M: world units per metre
  const fx = FXw / M, fz = FZw / M, FLOOR = PY * K - (TOP + 0.035) * M;
  const U = { uR: { value: 0 }, uA: { value: 1 }, uW: { value: 1 } }, { std, glow } = matFactory(U, true, 1);
  const root = new THREE.Group(); root.visible = false; root.position.y = FLOOR; root.scale.setScalar(M); scene.add(root);
  const add = (g, m, x = 0, y = 0, z = 0, p = root) => mesh(g, m, x, y, z, p);
  const white = std({ color: 0xe9edf0, roughness: 0.45 }), steel = std({ color: 0x9aa5ae, roughness: 0.32, metalness: 0.55 }), dark = std({ color: 0x20262c, roughness: 0.5 }), black = std({ color: 0x0d1013, roughness: 0.35 });
  const pink = glow({ color: 0xff7be0 }), cool = glow({ color: 0xdff4ff }), green = glow({ color: 0x59f08d });
  /** Many small things of one material in one mesh. put(geometry, x, y, z, turn, scale) */
  function pack(m) {
    const P = [], N = [], T = [], o = new THREE.Object3D();
    return { put(g, x, y, z, ry = 0, s = 1, rx = 0) { o.position.set(x, y, z); o.rotation.set(rx, ry, 0, 'YXZ'); o.scale.setScalar(s); o.updateMatrix(); const q = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(o.matrix); for (const [a, k] of [[P, 'position'], [N, 'normal'], [T, 'uv']]) for (const v of q.attributes[k].array) a.push(v); },
      done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); return add(g, m); } };
  }

  // ----- the room -----
  const floorT = canvasTex(1024, 1024, (g, w) => { g.fillStyle = '#7d8890'; g.fillRect(0, 0, w, w); const q = rnd(4); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${q() < 0.5 ? '255,255,255' : '40,50,60'},${q() * 0.09})`; g.fillRect(q() * w, q() * w, 1 + q() * 3, 1 + q() * 3); } g.strokeStyle = 'rgba(50,60,68,.55)'; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 256, 0); g.lineTo(i * 256, w); g.moveTo(0, i * 256); g.lineTo(w, i * 256); g.stroke(); } }, [4, 4]);
  add(new THREE.PlaneGeometry(16, 16), std({ map: floorT, roughness: 0.38 })).rotation.x = -Math.PI / 2;
  const wallT = canvasTex(1024, 512, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#4b5a66'); q.addColorStop(1, '#647480'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(20,28,34,.6)'; g.lineWidth = 4; for (let i = 0; i <= 4; i++) { g.strokeRect(i * 256, 0, 256, h); } g.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 4; i++) g.fillRect(i * 256 + 5, 0, 3, h); }, [3, 1]);
  const wall = std({ map: wallT, roughness: 0.7 }); add(new THREE.PlaneGeometry(16, 3.6), wall, 0, 1.8, -3.6); for (const s of [-1, 1]) add(new THREE.PlaneGeometry(16, 3.6), wall, s * 5.4, 1.8, 0).rotation.y = -s * Math.PI / 2;
  add(box(11, 0.12, 0.04), dark, 0, 0.06, -3.57); add(box(11, 0.035, 0.03), cool, 0, 3.0, -3.57);

  // a head of lettuce: rings of curved, wavy leaves, the inner ones lighter
  function leaf(len, wide, up, curl, wave) { const P = [], I = [], T = [], nx = 4, ny = 5; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const v = j / ny, u = i / nx * 2 - 1, w = wide * Math.sin(Math.PI * (0.12 + v * 0.75)), a = up - curl * v; P.push(u * w, Math.sin(a) * len * v + (u * u) * w * 0.5 + Math.sin(i * 2.4 + j * 1.9 + wave) * 0.05 * len * v, Math.cos(a) * len * v); T.push(i / nx, v); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; I.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); g.computeVertexNormals(); return g; }
  const leafT = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,220,1)'; const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(90,140,60,.25)'); q.addColorStop(1, 'rgba(255,255,230,.2)'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(70,110,50,.5)'; g.lineWidth = 2; for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2, h - i * 16); g.lineTo(w / 2 + s * 30, h - i * 16 - 22); g.stroke(); } });
  const leafy = (c, e) => std({ map: leafT, color: c, side: THREE.DoubleSide, roughness: 0.7, emissive: e }), LO = pack(leafy(0x4f9a3c, 0x07140a)), LI = pack(leafy(0x9fd65c, 0x101c06)), LR = pack(leafy(0x8a3550, 0x14060c)), pots = pack(dark), q0 = rnd(77);
  const outer = leaf(1, 0.42, 0.55, 0.5, 0), inner = leaf(0.7, 0.34, 1.15, 0.35, 2);
  const plant = (x, y, z, s, red) => { const a = q0() * 6; pots.put(cyl(0.3, 0.24, 0.2, 8), x, y + 0.02 * s, z, 0, s); for (let i = 0; i < 7; i++) (red ? LR : LO).put(outer, x, y + 0.08 * s, z, a + i * 0.9, s * (0.85 + q0() * 0.3)); for (let i = 0; i < 5; i++) LI.put(inner, x, y + 0.14 * s, z, a + 0.4 + i * 1.257, s); };

  // vertical farms along the wall behind, with their violet lamps
  const frames = pack(steel), trays = pack(white), tubes = pack(pink);
  for (const X of [-2.75, 2.75]) { for (const x of [-1.15, 1.15]) for (const z of [-3.45, -2.95]) frames.put(box(0.035, 2.4, 0.035), X + x, 1.2, z); for (let i = 0; i < 4; i++) { const y = 0.35 + i * 0.6; trays.put(box(2.3, 0.07, 0.5), X, y, -3.2); if (i < 3) { tubes.put(box(2.1, 0.018, 0.03), X, y + 0.535, -3.1); tubes.put(box(2.1, 0.018, 0.03), X, y + 0.535, -3.3); for (let k = 0; k < 9; k++) for (const z of [-3.08, -3.32]) plant(X - 1.04 + k * 0.26, y + 0.04, z, 0.125, (k + i) % 5 === 0); } } }
  // a white board between them: the field as a sketch
  { const T = canvasTex(1024, 640, (g, w, h) => { g.fillStyle = '#f3f6f7'; g.fillRect(0, 0, w, h); g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = '#2456a8'; g.strokeRect(120, 90, 560, 190); g.beginPath(); g.ellipse(400, 285, 350, 235, 0, Math.PI, 0); g.stroke(); g.strokeStyle = '#c23b32'; for (const [a, b, c, d] of [[180, 150, 330, 170], [620, 210, 470, 195], [180, 240, 340, 220]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); const s = Math.sign(c - a); g.lineTo(c - s * 26, d - 16); g.moveTo(c, d); g.lineTo(c - s * 26, d + 18); g.stroke(); } g.strokeStyle = '#2c3338'; g.lineWidth = 5; g.beginPath(); g.moveTo(120, 590); g.lineTo(120, 370); g.moveTo(120, 590); g.lineTo(560, 590); for (let i = 0; i <= 40; i++) g[i ? 'lineTo' : 'moveTo'](130 + i * 10, 575 - 180 / (1 + Math.exp(-(i - 20) / 4)) + Math.sin(i * 1.7) * 5); g.stroke(); g.fillStyle = '#2c3338'; g.font = "italic 44px 'Segoe Print','Comic Sans MS',cursive"; ['Σ F = 0 ?', 'v → 20 s', 'n = 4096', 'pH 5.8'].forEach((s, i) => g.fillText(s, 740, 130 + i * 110)); g.strokeStyle = '#2b8f4e'; g.lineWidth = 8; g.beginPath(); g.ellipse(835, 340, 130, 46, -0.05, 0, 7); g.stroke(); });
    add(box(1.98, 1.26, 0.04), steel, 0, 1.75, -3.56); add(new THREE.PlaneGeometry(1.9, 1.18), std({ map: T, roughness: 0.3 }), 0, 1.75, -3.535); }
  // a bench along the left wall with a microscope and flasks
  { const b = new THREE.Group(); b.position.set(-4.5, 0, -1.2); b.rotation.y = Math.PI / 2; root.add(b); add(box(3, 0.05, 0.75), white, 0, 0.92, 0, b); add(box(2.9, 0.85, 0.65), std({ color: 0x51606b, roughness: 0.6 }), 0, 0.46, -0.02, b); for (let i = 0; i < 4; i++) add(box(0.3, 0.015, 0.02), steel, -1.05 + i * 0.7, 0.75, 0.32, b);
    const m = new THREE.Group(); m.position.set(0.5, 0.945, 0.05); b.add(m); add(box(0.2, 0.03, 0.26), black, 0, 0.015, 0, m); add(box(0.06, 0.34, 0.06), white, 0, 0.19, -0.09, m); add(box(0.14, 0.015, 0.14), black, 0, 0.14, 0.02, m); const t = add(cyl(0.028, 0.028, 0.2, 16), white, 0, 0.36, 0.0, m); t.rotation.x = 0.5; add(cyl(0.018, 0.012, 0.09, 12), steel, 0, 0.23, 0.03, m);
    [[-0.9, 0x4fc3e8], [-0.6, 0x7fe08a], [-0.35, 0xf0a14e]].forEach(([x, c]) => { add(cyl(0.02, 0.07, 0.1, 18), std({ color: c, roughness: 0.1, transparent: true, opacity: 0.75 }), x, 0.995, 0, b); add(cyl(0.02, 0.02, 0.09, 12, true), std({ color: 0xe8f6ff, roughness: 0.05, transparent: true, opacity: 0.4 }), x, 1.09, 0, b); }); }

  // ----- the table with the dome -----
  add(cyl(RD + 0.13, RD + 0.13, 0.05, 72), white, 0, TOP - 0.025); add(cyl(RD + 0.135, RD + 0.135, 0.012, 72), cool, 0, TOP - 0.056); add(cyl(RD + 0.1, RD * 0.62, 0.16, 48), dark, 0, TOP - 0.142); add(cyl(0.3, 0.36, 0.7, 32), white, 0, 0.42); add(cyl(0.52, 0.56, 0.06, 40), steel, 0, 0.03);
  const soil = canvasTex(1024, 1024, (g, w) => { g.fillStyle = '#4a3a2d'; g.fillRect(0, 0, w, w); const q = rnd(15); for (let i = 0; i < 9000; i++) { const l = 24 + q() * 26; g.fillStyle = `hsl(${16 + q() * 14},${28 + q() * 18}%,${l}%)`; g.beginPath(); g.arc(q() * w, q() * w, 2 + q() * 5, 0, 7); g.fill(); } }); // clay pebbles
  const bed = add(new THREE.CircleGeometry(RD, 72), std({ map: soil, roughness: 1 }), 0, TOP + 0.006); bed.rotation.x = -Math.PI / 2;
  for (const s of [-1, 1]) { add(box(fx * 2 + 0.02, 0.03, 0.01), steel, 0, TOP + 0.017, s * (fz + 0.006)); add(box(0.01, 0.03, fz * 2 + 0.02), steel, s * (fx + 0.006), TOP + 0.017, 0); }
  // the gullies of the hydroponics on both sides of the field, a feed pipe across their ends
  for (const s of [-1, 1]) for (let r = 0; r < 4; r++) { const z = fz + (s > 0 ? 0.17 : 0.075) + r * 0.115; if (z > RD - 0.13) break; const half = Math.sqrt((RD - 0.07) ** 2 - z * z) - 0.03, n = Math.floor(half * 2 / 0.115); trays.put(box(half * 2, 0.035, 0.06), 0, TOP + 0.024, s * z); for (let i = 0; i < n; i++) plant((i - (n - 1) / 2) * 0.115, TOP + 0.045, s * z, (s > 0 ? 0.04 : 0.056) + (r % 2) * 0.006, (i + r * 2) % 6 === 0); for (const e of [-1, 1]) frames.put(cyl(0.006, 0.006, 0.05, 8), e * (half - 0.012), TOP + 0.05, s * z); }
  for (const p of [LO, LI, LR, pots, frames, trays, tubes]) p.done();
  // the dome: a frame of thin ribs and glass that shines at its edge
  const rib = std({ color: 0xf2f6f8, roughness: 0.3, metalness: 0.2 }), ringO = add(new THREE.TorusGeometry(RD, 0.016, 12, 96), rib, 0, TOP + 0.012); ringO.rotation.x = Math.PI / 2;
  for (let i = 0; i < 4; i++) { const g = new THREE.TorusGeometry(RD, 0.0045, 6, 64, Math.PI), o = add(g, rib, 0, TOP + 0.01); o.rotation.y = Math.PI / 8 + i * Math.PI / 4; o.scale.y = DH / RD; }
  { const a = 0.95, o = add(new THREE.TorusGeometry(RD * Math.cos(a), 0.0045, 6, 64), rib, 0, TOP + 0.01 + DH * Math.sin(a)); o.rotation.x = Math.PI / 2; const c = add(new THREE.TorusGeometry(RD * Math.cos(a) - 0.03, 0.009, 8, 64), pink, 0, TOP + DH * Math.sin(a) - 0.005); c.rotation.x = Math.PI / 2; add(cyl(0.05, 0.07, 0.035, 24), white, 0, TOP + DH + 0.02); }
  const glassM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uK: { value: 0 } },
    vertexShader: 'varying vec3 n, v, p; void main(){ p = position; vec4 q = modelViewMatrix * vec4(position, 1.0); n = normalize(normalMatrix * normal); v = normalize(-q.xyz); gl_Position = projectionMatrix * q; }',
    fragmentShader: 'uniform float uK; varying vec3 n, v, p; void main(){ float f = pow(1.0 - abs(dot(normalize(n), normalize(v))), 3.0); float a = atan(p.z, p.x), h = p.y; float w = smoothstep(0.0, 0.05, a - 1.95) * smoothstep(0.0, 0.05, 2.3 - a) * smoothstep(0.34, 0.42, h) * smoothstep(0.8, 0.72, h); w += 0.5 * smoothstep(0.0, 0.03, a - 0.75) * smoothstep(0.0, 0.03, 0.86 - a) * smoothstep(0.3, 0.4, h) * smoothstep(0.75, 0.65, h); gl_FragColor = vec4(mix(vec3(0.62, 0.85, 0.95), vec3(1.0), w), (0.012 + f * 0.42 + w * 0.14) * uK); }' });
  const glass = add(new THREE.SphereGeometry(1, 72, 24, 0, Math.PI * 2, 0, Math.PI / 2), glassM, 0, TOP + 0.012); glass.scale.set(RD, DH, RD); glass.renderOrder = 6;
  // the tank with the nutrient: bubbles rise in it, a hose leads to the table
  const bub = []; { const T = new THREE.Group(); T.position.set(-1.12, 0, 0.5); root.add(T); add(cyl(0.15, 0.15, 0.08, 28), dark, 0, 0.04, 0, T); add(cyl(0.15, 0.15, 0.05, 28), dark, 0, 0.72, 0, T); add(cyl(0.125, 0.125, 0.52, 28), std({ color: 0x57d889, roughness: 0.15, transparent: true, opacity: 0.55, emissive: 0x0e5a2c }), 0, 0.34, 0, T); const bm = glow({ color: 0xd9ffe6 }), q = rnd(8); for (let i = 0; i < 14; i++) bub.push({ o: add(ball(0.007 + q() * 0.007, 1), bm, (q() - 0.5) * 0.15, 0, 0.09 + q() * 0.03, T), p: q(), w: 0.25 + q() * 0.25 });
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-1.12, 0.74, 0.5), V(-1.1, 0.95, 0.49), V(-0.95, 0.99, 0.42), V(-0.78, 0.94, 0.34)]), 24, 0.012, 8), std({ color: 0xb8f0cc, roughness: 0.3 })); }

  // ----- the screen beside the dome -----
  const cv = document.createElement('canvas'); cv.width = 1280; cv.height = 768; const cg = cv.getContext('2d'), scrT = new THREE.CanvasTexture(cv); scrT.colorSpace = THREE.SRGBColorSpace; scrT.anisotropy = 8;
  const scr = new THREE.Group(); scr.position.set(1.4, 1.36, -0.38); scr.rotation.set(-0.04, -0.3, 0, 'YXZ'); root.add(scr);
  add(box(1.12, 0.69, 0.035), black, 0, 0, 0, scr); add(new THREE.PlaneGeometry(1.08, 0.648), glow({ map: scrT }), 0, 0.004, 0.0185, scr); add(box(0.12, 0.12, 0.05), dark, 0, 0, -0.04, scr); add(cyl(0.025, 0.03, 1.36, 16), steel, 1.4 + 0.02, 0.68, -0.45); add(cyl(0.24, 0.26, 0.03, 32), steel, 1.42, 0.015, -0.45);
  let drawn = '';
  function screen(t) {
    const k = Math.min(1, Math.max(0, (t - SCENE.run[0]) / (SCENE.run[1] - SCENE.run[0]))), ok = t >= SCENE.ok, pop = ok ? Math.min(1, (t - SCENE.ok) / 0.35) : 0, id = ok ? 'ok' + Math.round(pop * 12) : 'r' + Math.round(k * 60); if (id === drawn) return; drawn = id;
    const g = cg, w = 1280, h = 768; g.fillStyle = ok ? '#06251a' : '#081a26'; g.fillRect(0, 0, w, h); g.strokeStyle = ok ? 'rgba(89,240,141,.10)' : 'rgba(110,200,240,.10)'; g.lineWidth = 2; g.beginPath(); for (let x = 0; x < w; x += 64) { g.moveTo(x, 0); g.lineTo(x, h); } for (let y = 0; y < h; y += 64) { g.moveTo(0, y); g.lineTo(w, y); } g.stroke();
    const c = ok ? '#59f08d' : '#6ed0f5'; g.strokeStyle = c; g.fillStyle = c; g.textBaseline = 'middle';
    // the combat strength of the two players over the match that was just played (MATCH.curve), uncovered from left to right while the test runs
    const y0 = ok ? 400 : 370, y1 = 700, x0 = 70, x1 = w - 210, cu = MATCH.curve; g.lineWidth = 3; g.globalAlpha = 0.45; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0, y1); g.lineTo(x1, y1); g.stroke(); g.globalAlpha = 1;
    if (cu && cu[0].length > 1) { const n = cu[0].length - 1, top = Math.max(1, ...cu[0], ...cu[1]), at = (l, q) => { const i = Math.min(n - 1, Math.floor(q)); return y1 - 6 - lerp(l[i], l[i + 1], q - i) / top * (y1 - y0 - 12); }, e = k * n, ends = cu.map((l) => at(l, e));
      if (Math.abs(ends[0] - ends[1]) < 46) { const m = Math.min(y1 - 28, Math.max(y0 + 28, (ends[0] + ends[1]) / 2)), d = ends[0] <= ends[1] ? -23 : 23; ends[0] = m + d; ends[1] = m - d; } // the two numbers never lie on each other
      [1, 0].forEach((s) => { const l = cu[s]; g.strokeStyle = g.fillStyle = MATCH.colors?.[s] ?? ['#3f86ff', '#ff5b52'][s]; g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x0, at(l, 0)); for (let i = 1; i <= e; i++) g.lineTo(lerp(x0, x1, i / n), at(l, i)); g.lineTo(lerp(x0, x1, k), at(l, e)); g.stroke(); g.textAlign = 'left'; g.font = "700 46px 'Segoe UI',system-ui,sans-serif"; g.fillText(String(Math.round(lerp(l[Math.min(n, Math.floor(e))], l[Math.min(n, Math.ceil(e))], e % 1))), lerp(x0, x1, k) + 16, ends[s]); }); g.strokeStyle = g.fillStyle = c; }
    if (!ok) { g.textAlign = 'left'; g.font = "600 64px 'Segoe UI',system-ui,sans-serif"; g.fillText('Test running …', 70, 130); g.textAlign = 'right'; g.fillText(Math.round(k * 100) + ' %', w - 70, 130); g.strokeStyle = c; g.lineWidth = 5; g.strokeRect(70, 210, w - 140, 80); g.fillRect(82, 222, (w - 164) * k, 56); }
    else { const s = 1 + (1 - pop) * 0.25; g.save(); g.translate(w / 2, 145); g.scale(s * 0.78, s * 0.78); g.globalAlpha = pop; g.lineWidth = 16; g.strokeStyle = c; g.beginPath(); g.arc(0, -40, 92, 0, 7); g.stroke(); g.lineCap = g.lineJoin = 'round'; g.lineWidth = 22; g.beginPath(); g.moveTo(-42, -38); g.lineTo(-10, -4); g.lineTo(48, -76); g.stroke(); g.textAlign = 'center'; g.font = "700 138px 'Segoe UI',system-ui,sans-serif"; g.fillText('Test successful', 0, 182); g.restore(); }
    scrT.needsUpdate = true;
  }

  // ----- the scientists -----
  const { hand, lath, head, limb } = makePeople(std, glow);
  const coatM = std({ color: 0xf4f6f7, roughness: 0.85, side: THREE.DoubleSide }), seam = std({ color: 0xc9d0d5, roughness: 0.9 }), paperT = canvasTex(256, 360, (g, w, h) => { g.fillStyle = '#fbfaf4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#38465a'; g.lineWidth = 3; const q = rnd(6); for (let i = 0; i < 11; i++) { g.beginPath(); for (let x = 24; x < 110 + q() * 120; x += 6) g.lineTo(x, 60 + i * 26 + (q() - 0.5) * 9); g.stroke(); } g.fillStyle = '#2b6cb0'; g.fillRect(24, 20, 120, 12); });
  /** o: { x, z, look: turn, s: size, skin, hair, style, shirt, pants, tie, fem, glasses, gloves, beard }. Faces +z of its own group; his right hand is at -x. */
  function person(o) {
    const G = new THREE.Group(); G.position.set(o.x, 0, o.z); G.rotation.y = o.look; G.scale.setScalar(o.s); root.add(G); const skin = std({ color: o.skin, roughness: 0.6 }), hairM = std({ color: o.hair, roughness: 0.75, side: THREE.DoubleSide }), shirt = std({ color: o.shirt, roughness: 0.9 }), pants = std({ color: o.pants, roughness: 0.9 }), w = o.fem ? 0.9 : 1;
    for (const s of [-1, 1]) { rod(0.058, 0.066, pants, G, 16)(V(s * 0.075, 0.06, -0.01), V(s * 0.062, 0.86, 0)); const f = add(ball(0.055, 3), black, s * 0.08, 0.04, 0.05, G); f.scale.set(0.85, 0.75, 2.2); add(box(0.085, 0.018, 0.22), black, s * 0.08, 0.01, 0.045, G); }
    const T = new THREE.Group(); T.position.y = 0.86; G.add(T); // from the hips up; the coat hangs from here
    const body = add(lath([[0.13, -0.05], [0.142, 0.05], [0.13, 0.2], [0.15, 0.36], [0.168, 0.46], [0.13, 0.555], [0.055, 0.6]]), shirt, 0, 0, 0, T); body.scale.set(w, 1, 0.68);
    // the coat is open in front: a slit that gets wider downwards
    const cl = o.fem ? [[0.225, -0.4], [0.2, -0.2], [0.178, 0], [0.15, 0.17], [0.172, 0.36], [0.186, 0.46], [0.165, 0.535], [0.085, 0.59]] : [[0.215, -0.42], [0.2, -0.2], [0.186, 0], [0.176, 0.17], [0.186, 0.34], [0.2, 0.46], [0.178, 0.54], [0.085, 0.595]], cg2 = lath(cl, 0.17, Math.PI * 2 - 0.34, 56), p = cg2.attributes.position; // LatheGeometry begins at +z
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), f = Math.max(0, 0.1 - y) * 0.055 * Math.sin(a * 9); p.setXYZ(i, x * (1 + f) * w, y, z * (1 + f) * 0.72); } cg2.computeVertexNormals(); add(cg2, coatM, 0, 0, 0, T);
    for (const s of [-1, 1]) { const lp = new THREE.Shape(); lp.moveTo(0, 0); lp.lineTo(s * 0.062, 0.1); lp.lineTo(s * 0.05, 0.135); lp.lineTo(s * 0.072, 0.15); lp.lineTo(s * 0.045, 0.24); lp.lineTo(s * 0.018, 0.235); const l = add(new THREE.ExtrudeGeometry(lp, { depth: 0.006, bevelEnabled: false }), coatM, s * 0.022, 0.3, 0.13, T); l.rotation.set(-0.2, s * 0.25, 0); add(box(0.1, 0.012, 0.006), seam, s * 0.105 * w, 0.02, 0.118, T).rotation.y = s * 0.6; const po = add(box(0.1, 0.11, 0.004), coatM, s * 0.105 * w, -0.04, 0.12, T); po.rotation.y = s * 0.6; }
    if (o.tie) { const t = add(cyl(0.013, 0.026, 0.27, 4), std({ color: o.tie, roughness: 0.6 }), 0, 0.4, 0.118, T); t.scale.z = 0.35; t.rotation.x = -0.05; }
    add(box(0.055, 0.075, 0.004), white, 0.085 * w, 0.3, 0.13, T).rotation.y = 0.4; add(box(0.055, 0.016, 0.005), std({ color: 0x2f7fd0 }), 0.085 * w, 0.333, 0.131, T).rotation.y = 0.4; for (const k of [0, 1]) add(cyl(0.004, 0.004, 0.06, 6), k ? std({ color: 0xc23b32 }) : black, -0.08 * w - k * 0.014, 0.385, 0.136, T);
    const { H, eyes } = head(o, T, skin, hairM, shirt);
    // arms: [0] the right one (x < 0), [1] the left one
    const hm = o.gloves ? std({ color: 0x4f8fe0, roughness: 0.45 }) : skin, arms = [-1, 1].map((s) => { const N = hand(hm, s); T.add(N.h); add(ball(0.068, 3), coatM, s * 0.168 * w, 0.485, 0, T).scale.set(1, 0.95, 0.95); return { s, N, up: rod(0.062, 0.05, coatM, T, 18), lo: rod(0.051, 0.043, coatM, T, 18), el: add(ball(0.051, 3), coatM, 0, 0, 0, T), cu: rod(0.044, 0.044, seam, T, 18) }; });
    // clip board and pen
    let B = null, pen = null; if (o.board) { B = new THREE.Group(); T.add(B); add(box(0.23, 0.32, 0.006), std({ color: 0x8a5f38, roughness: 0.7 }), 0, 0, 0, B); const pa = add(new THREE.PlaneGeometry(0.205, 0.285), std({ map: paperT, roughness: 0.9 }), 0, -0.01, 0.0045, B); pa.userData.noCast = true; add(box(0.09, 0.03, 0.014), steel, 0, 0.145, 0.006, B); pen = new THREE.Group(); T.add(pen); add(cyl(0.0045, 0.0045, 0.13, 8), std({ color: 0x1f4fa8, roughness: 0.3 }), 0, 0.075, 0, pen); add(new THREE.ConeGeometry(0.0045, 0.014, 8), steel, 0, 0.006, 0, pen).rotation.x = Math.PI; }
    if (o.tablet) { B = new THREE.Group(); T.add(B); add(box(0.2, 0.28, 0.009), black, 0, 0, 0, B); add(new THREE.PlaneGeometry(0.18, 0.255), glow({ color: 0x8fdcff }), 0, 0, 0.0052, B); }
    return { G, T, H, eyes, arms, B, pen, o, w };
  }
  const P = [
    person({ x: -0.62, z: -1.12, look: 0.35, s: 1.0, fem: true, skin: 0xe9b793, hair: 0x5a3218, style: 'bun', shirt: 0x3f7f9c, pants: 0x2a3140, glasses: 0x1b1d22, lip: 0xb8555a, board: true }),
    person({ x: 0.42, z: -1.16, look: -0.25, s: 1.05, skin: 0xe7b99a, hair: 0xb9bcc0, style: 'bald', beard: true, shirt: 0xdfe6ec, tie: 0x8c2f39, pants: 0x3a3d44, glasses: 0x8a8f96, iris: 0x4f7896, lean: 0.34 }),
    person({ x: -1.5, z: -0.18, look: 1.45, s: 1.04, skin: 0x7a4a2e, hair: 0x15110f, style: 'short', shirt: 0x7ba06a, pants: 0x4a4438, gloves: true, lip: 0x7a4038, board: true }),
    person({ x: 1.98, z: 0.32, look: -1.75, s: 0.97, fem: true, skin: 0xf0c8a6, hair: 0x17151a, style: 'bob', shirt: 0xb5566a, pants: 0x23262d, lip: 0xb2505a, tablet: true }),
  ];
  finish(root); glass.castShadow = glass.receiveShadow = false;

  // ----- light -----
  const lamp = new THREE.SpotLight(0xf4f8ff, 0, 0, 0.85, 0.6, 0); lamp.position.set(0.7, 3.9, 1.6); lamp.target.position.set(0, 0.9, -0.3); lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.camera.near = 0.8 * M; lamp.shadow.camera.far = 7 * M; lamp.shadow.bias = -0.0006; lamp.shadow.normalBias = 0.012 * M;
  const fill = new THREE.PointLight(0xbfe0ff, 0, 0, 0); fill.position.set(-2.6, 2.2, 2.8); const farm = new THREE.PointLight(0xff6fdc, 0, 0, 0); farm.position.set(0, 1.6, -3.0); const mood = new THREE.PointLight(0x9fe6ff, 0, 0, 0); mood.position.set(1.2, 1.4, 0.4); const in0 = new THREE.PointLight(0xfff1dc, 0, 0.95 * M, 0.6); in0.position.set(0, TOP + 0.5, 0.05); root.add(lamp, lamp.target, fill, farm, mood, in0);

  const clock = tailClock(SCENE.total, 0, 60), saved = {}; let started = false, from = null;
  function start() { if (started) return; started = true; const D = kit.getDesert(); saved.bg = scene.background; saved.fog = scene.fog; saved.env = D ? D.env.visible : null; if (D) D.env.visible = false; scene.background = new THREE.Color(0x0a1016); scene.fog = null; root.visible = true; U.uR.value = 0; U.uA.value = 1; from = null; drawn = ''; clock.reset(); }
  function stop() { if (!started) return; started = false; root.visible = false; for (const l of [lamp, fill, farm, mood, in0]) l.intensity = 0; kit.sunK = 1; const D = kit.getDesert(); if (D && saved.env !== null) D.env.visible = saved.env; scene.background = saved.bg; scene.fog = saved.fog; }

  const a = V(0, 0, 0), b = V(0, 0, 0), d = V(0, 0, 0), up = V(0, 0, 0), X = V(0, 0, 0), Z = V(0, 0, 0), mt = new THREE.Matrix4();
  /** The hand of arm A at b (in the space of the upper body), fingers along dir, back of the hand towards back; grip 0..1 bends the fingers. */
  function reach(p, i, dir, back, grip) {
    limb(p, i, b, dir, back, grip);
  }
  const tgt = V(0, 0, 0), qh = new THREE.Quaternion();
  /** Turns the head to a place in the room (metres), as far as a neck goes. */
  function gaze(p, x, y, z, nod, tilt) { p.G.updateMatrix(); p.T.updateMatrix(); mt.multiplyMatrices(p.G.matrix, p.T.matrix).invert(); tgt.set(x, y, z).applyMatrix4(mt).sub(p.H.position); tgt.y -= 0.1; const yaw = Math.atan2(tgt.x, tgt.z), pit = Math.atan2(-tgt.y, Math.hypot(tgt.x, tgt.z)), c = THREE.MathUtils.clamp; p.H.rotation.set(c(pit * 0.8, -0.35, 0.62) + nod, c(yaw * 0.85, -1.15, 1.15), tilt, 'YXZ'); for (const { p: q } of p.eyes) { q.position.x = c((yaw - p.H.rotation.y) * 0.012, -0.004, 0.004); q.position.y = -0.0016; } }
  const act = (t, l) => { let k = 0; for (const [x, y] of l) k = Math.max(k, bump(t, x, y, 0.5)); return k; };

  function apply(time, camera) {
    if (!started) return; const { c: t, tail } = clock.at(time); if (!from) from = { p: camera.position.clone(), q: camera.quaternion.clone(), fov: camera.fov };
    const k = ease((t - SCENE.dissolve0) / (SCENE.dissolve1 - SCENE.dissolve0)); U.uR.value = FZw * (Math.pow(8 * M / FZw * 1.3, k) - 0.98 * (1 - k)); U.uW.value = Math.max(0.6, U.uR.value / 16); if (k >= 1) U.uA.value = 0;
    const on = span(t, 0.6, 2.2), br = HQ.on ? 1 : 0.85; kit.sunK = 1 - on; kit.hemi.intensity = lerp(0.9, 0.62, on); lamp.intensity = 1.7 * br * on; fill.intensity = 0.34 * br * on; farm.intensity = 0.32 * br * on; in0.intensity = 1.5 * Math.pow(0.5 * M, 0.6) * br * on; mood.color.setHex(t > SCENE.ok ? 0x7dffab : 0x9fe6ff); mood.intensity = 0.16 * br * on; glassM.uniforms.uK.value = span(t, 1.8, 3.0);
    screen(tail ? 99 : t); for (const x of bub) x.o.position.y = 0.1 + ((x.p + t * x.w) % 1) * 0.48;

    // camera: straight back from the field, through the glass, down to the height of the people; then slowly closer, behind the statistics it sways round the dome
    const go = span(t, 0.2, 3.7), near = span(t, 3.8, 9.4), ang = tail ? 0.02 + 0.24 * Math.sin((t - SCENE.total) * 0.09) : lerp(-0.16, 0.05, span(t, 2, 9.4)), R = lerp(4.5, 4.1, near) + (tail ? 0.2 : 0);
    b.set(0.28 + Math.sin(ang) * R, lerp(2.55, 2.4, near), -0.25 + Math.cos(ang) * R).multiplyScalar(M); b.y += FLOOR; d.set(0.28, lerp(1.27, 1.33, near), -0.25).multiplyScalar(M); d.y += FLOOR;
    camera.up.set(0, 1, 0); mt.lookAt(b, d, camera.up); qh.setFromRotationMatrix(mt); camera.position.copy(from.p).lerp(b, go); camera.position.y += Math.sin(Math.PI * go) * 0.35 * M; camera.quaternion.copy(from.q).slerp(qh, span(t, 0.2, 3.3)); camera.fov = lerp(from.fov, 32, go); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);

    P.forEach((p, i) => {
      const o = p.o, w = t + i * 2.3, turn = tail ? bump(w % 17, 9, 12.5, 0.6) : bump(t, SCENE.ok + 0.15 + i * 0.12, SCENE.ok + 1.7 + i * 0.25, 0.4); // to the screen
      const wr = o.board ? (tail ? 1 - bump(w % 9, 5, 9, 0.6) : act(t, SCENE.write.map(([x, y]) => [x + i * 0.25, y + i * 0.2]))) * (1 - turn) : 0, nod = (tail ? 0 : bump(t, SCENE.ok + 0.6 + i * 0.15, SCENE.ok + 1.7 + i * 0.15, 0.25)) * Math.sin(t * 9) * 0.09;
      const br2 = Math.sin(w * 1.6) * 0.004, ln = (o.lean ?? 0.05) * (1 - turn * 0.75); p.T.rotation.set(ln + br2, turn * (i === 3 ? 0.5 : i === 1 ? 0.3 : 0.2) + Math.sin(w * 0.5) * 0.02, Math.sin(w * 0.6) * 0.012); p.T.position.z = -ln * 0.12;
      const fxs = Math.sin(w * 0.45) * fx * 0.7; b.set(lerp(fxs, scr.position.x, turn), lerp(TOP + 0.03, 1.4, turn), lerp(0, scr.position.z, turn));
      if (p.B && wr > 0) { p.G.updateMatrix(); p.T.updateMatrix(); d.set(0.0, 0.25, 0.3).applyMatrix4(p.T.matrix).applyMatrix4(p.G.matrix); b.lerp(d, wr); }
      if (o.tablet) { const r = (tail ? bump(w % 11, 3, 8, 0.5) : bump(t, 2.7, 4.5, 0.4)) * (1 - turn); p.G.updateMatrix(); p.T.updateMatrix(); d.set(0.03, 0.25, 0.3).applyMatrix4(p.T.matrix).applyMatrix4(p.G.matrix); b.lerp(d, r); }
      gaze(p, b.x, b.y, b.z, nod, Math.sin(w * 0.7) * 0.04); const bl = (w * 0.31 + i * 0.37) % 1 < 0.035 ? 0.1 : 1; for (const y of p.eyes) { y.e.scale.y = bl; y.b.position.y = 0.021 + turn * 0.004; }
      if (p.B) { // the board on the left forearm, the pen in the right hand
        const by = 0.26 + Math.sin(w * 1.6) * 0.002, bz = 0.29; Z.set(0, 0.83, -0.56); up.set(0, 0.56, 0.83); X.crossVectors(up, Z); p.B.quaternion.setFromRotationMatrix(mt.makeBasis(X, up, Z)); p.B.position.set(0.03, by, bz);
        b.set(0.145, by - 0.035, bz - 0.03); reach(p, 1, V(-0.75, 0.12, 0.6), V(0.3, -0.75, 0.45), 0.42);
        if (o.tablet) { const tap = Math.max(0, Math.sin(t * 5.2)) * 0.012, sw = Math.sin(t * 1.1) * 0.035; b.set(-0.075 + sw, by + 0.065 + tap, bz - 0.095); reach(p, 0, V(0.42, -0.55, 0.62), V(-0.1, 0.8, 0.45), 0.35); }
        else { const l = (t * 0.32 + i * 0.4) % 1, row = Math.floor(t * 0.32 + i * 0.4) % 6, px = lerp(-0.075, 0.075, l) + Math.sin(t * 31) * 0.004 * wr, py = 0.07 - row * 0.026 + Math.sin(t * 24 + 1) * 0.005 * wr; // X of the board points to his right
          d.set(-px * -1, 0, 0); d.copy(p.B.position).addScaledVector(X.set(-1, 0, 0), -px).addScaledVector(up.set(0, 0.56, 0.83), py).addScaledVector(Z.set(0, 0.83, -0.56), 0.008); d.y += (1 - wr) * 0.05; d.x -= (1 - wr) * 0.05; p.pen.position.copy(d); X.set(-0.42, 0.78, -0.46).normalize(); p.pen.quaternion.setFromUnitVectors(V(0, 1, 0), X); b.copy(d).addScaledVector(X, 0.05).add(V(-0.045, 0.012, -0.062)); reach(p, 0, V(0.5, -0.28, 0.8), V(-0.55, 0.8, 0.1), 0.62); }
      } else { // the old professor: one hand on the edge of the table, the other at his chin, at the good news a fist of joy
        const joy = tail ? 0 : bump(t, SCENE.ok + 0.5, SCENE.ok + 2.0, 0.3); b.set(0.21, 0.1, 0.36).lerp(V(0.2, 0.0, 0.14), turn); reach(p, 1, V(-0.1, -0.35, 1), V(0, 1, 0.3), 0.12);
        d.set(0, 0.67, 0).add(X.set(-0.03, 0.0, 0.1).applyEuler(p.H.rotation)); b.copy(d).add(V(-0.03, -0.085, 0.045)).lerp(V(-0.24, 0.5 + Math.sin(t * 15) * 0.025 * joy, 0.27), joy); reach(p, 0, V(0.35, 1, -0.15), V(-0.3, 0.2, 1), 0.55 + joy * 0.4); }
    });
    root.updateMatrixWorld(true);
  }
  return { start, stop, apply, total: SCENE.total, get active() { return started; } };
}

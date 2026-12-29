// finale-alien.js - a closing scene (finale-scenes.js): the battlefield is a hologram over a table in a space ship; two very different aliens have played and shake hands.
import * as THREE from 'three';
import { ease, lerp, span, bump, matFactory, mesh, ball, cyl, box, rod, elbow, V, tailClock, finish, canvasTex, rnd } from './finale-kit.js';

export const SCENE = { total: 9.6, dissolve0: 0.9, dissolve1: 3.0, fade0: 8.2, fade1: 9.4, title: 9.2, end: 14.2, // seconds
  simFrom: 99, simTo: 100, warm: 9, sound: 'alien', // the model view stays: it is the hologram
  talk: [[2.7, 1.1, 0], [3.8, 0.9, 1], [5.2, 0.6, 1], [5.8, 0.9, 0], [6.6, 0.9, 1], [7.6, 0.9, 0]], reach: 4.3, touch: 5.1, loose: 8.9, clap: [5.3, 9.2] };

export function createFinale(kit) {
  const { scene, K, HX, HZ, PY } = kit, FXw = HX * K, FZw = HZ * K;
  const FY = PY * K, TOP = FY - 1.5, D = Math.max(FZw + 3.4, 6.2), TX = FXw * 1.12, TZ = D - 1.0, FLOOR = TOP - 5.6, RR = 34;
  const U = { uR: { value: 0 }, uA: { value: 1 }, uW: { value: 1 } }, { std, flat, glow } = matFactory(U, false, FZw / FXw * 1.6);
  const root = new THREE.Group(); root.visible = false; scene.add(root);
  const steel = flat({ color: 0x3a4454, metalness: 0.55, roughness: 0.42 }), dark = flat({ color: 0x1b212c, metalness: 0.4, roughness: 0.5 }), pale = flat({ color: 0x74808f, metalness: 0.5, roughness: 0.4 });
  const cyan = glow({ color: 0x5fe9ff }), violet = glow({ color: 0xb06bff }), amber = glow({ color: 0xffb04a });

  // ----- the table: an oval of dark metal with the ring of the projector -----
  const oval = (r, h, n, m, y, sx = TX, sz = TZ, p = root) => { const o = mesh(cyl(r, r * 0.97, h, n), m, 0, y, 0, p); o.scale.set(sx, 1, sz); return o; };
  oval(1, 0.45, 48, steel, TOP - 0.22); oval(0.93, 0.06, 48, dark, TOP + 0.02); oval(1.015, 0.1, 48, cyan, TOP - 0.24);
  { const foot = mesh(cyl(0.45, 0.75, 5.2, 24), dark, 0, TOP - 3, 0, root); foot.scale.set(TX * 0.6, 1, TZ * 0.6); }
  const ring = (a, b, y, m) => { const o = mesh(new THREE.RingGeometry(a, b, 64), m, 0, y, 0, root); o.rotation.x = -Math.PI / 2; o.scale.set(TX, TZ, 1); return o; };
  ring(0.8, 0.815, TOP + 0.07, cyan); ring(0.62, 0.628, TOP + 0.07, cyan);
  // the light that carries the hologram: a fan from the table up to the edge of the field, and rising scan lines
  const beamM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uK: { value: 0 } },
    vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uT, uK; varying vec3 p; void main(){ float h = p.y + 0.5; float l = 0.5 + 0.5 * sin(h * 60.0 - uT * 5.0); float a = (0.10 + 0.10 * l) * (1.0 - h * 0.65); gl_FragColor = vec4(vec3(0.25, 0.85, 1.0) * a * uK, 1.0); }' });
  { const g = new THREE.BufferGeometry(), a = [[-1, -1], [1, -1], [1, 1], [-1, 1]], P = []; const lo = 0.55; for (let i = 0; i < 4; i++) { const p = a[i], q = a[(i + 1) % 4], b = (c, y, s) => [c[0] * FXw * s, y, c[1] * FZw * s]; P.push(...b(p, -0.5, lo), ...b(q, -0.5, lo), ...b(q, 0.5, 1), ...b(p, -0.5, lo), ...b(q, 0.5, 1), ...b(p, 0.5, 1)); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const m = mesh(g, beamM, 0, (TOP + FY) / 2, 0, root); m.scale.y = FY - TOP; }
  const scanM = new THREE.MeshBasicMaterial({ color: 0x6ff0ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const scan = mesh(new THREE.PlaneGeometry(0.12, FZw * 2), scanM, 0, FY + 0.35, 0, root); scan.rotation.x = -Math.PI / 2;
  const frameM = new THREE.LineBasicMaterial({ color: 0x7ff2ff, transparent: true, opacity: 0 });
  { const g = new THREE.EdgesGeometry(box(FXw * 2.02, 1.5, FZw * 2.03)); const l = new THREE.LineSegments(g, frameM); l.position.y = FY + 0.72; root.add(l); }

  // ----- the ship: round bridge, windows all round, stars and a planet -----
  const floorT = canvasTex(1024, 1024, (g, w) => { g.fillStyle = '#1a202b'; g.fillRect(0, 0, w, w); g.translate(w / 2, w / 2); g.strokeStyle = '#0c1017'; g.lineWidth = 4; for (let i = 0; i < 24; i++) { g.rotate(Math.PI / 12); g.beginPath(); g.moveTo(120, 0); g.lineTo(512, 0); g.stroke(); } for (const r of [120, 230, 340, 450]) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); } g.strokeStyle = '#2b3546'; g.lineWidth = 2; for (const r of [126, 236, 346, 456]) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); } });
  const floor = mesh(new THREE.CircleGeometry(RR, 64), std({ map: floorT, metalness: 0.1, roughness: 0.6 }), 0, FLOOR, 0, root); floor.rotation.x = -Math.PI / 2;
  for (const [a, m] of [[17, cyan], [25.5, violet]]) { const o = mesh(new THREE.RingGeometry(a, a + 0.16, 96), m, 0, FLOOR + 0.03, 0, root); o.rotation.x = -Math.PI / 2; }
  const inner = (m) => { m.side = THREE.BackSide; return m; };
  const wallM = inner(flat({ color: 0x303a4b, metalness: 0.45, roughness: 0.5 }));
  mesh(cyl(RR, RR, 6.5, 48, true), wallM, 0, FLOOR + 3.25, 0, root); mesh(cyl(RR * 0.8, RR, 8, 48, true), wallM, 0, FLOOR + 25, 0, root);
  mesh(cyl(RR * 0.985, RR * 0.985, 0.22, 64, true), inner(glow({ color: 0x5fe9ff })), 0, FLOOR + 6.7, 0, root); mesh(cyl(RR * 0.985, RR * 0.985, 0.22, 64, true), inner(glow({ color: 0xb06bff })), 0, FLOOR + 20.8, 0, root);
  const r = rnd(11), blink = [];
  for (let i = 0; i < 16; i++) {
    const a = (i + 0.5) / 16 * Math.PI * 2, rib = new THREE.Group(); rib.rotation.y = a; root.add(rib);
    const p = mesh(box(1.5, 15.5, 1.3), steel, 0, FLOOR + 13.8, RR - 0.7, rib); mesh(box(0.22, 14, 0.1), i % 2 ? violet : cyan, 0, FLOOR + 13.8, RR - 1.4, rib); p.userData.noCast = true; if (Math.sin(a) > 0.45) rib.visible = false; // the side of the camera: it would drive through them
    // a console under every window, with little lamps and a screen
    const c = new THREE.Group(); c.rotation.y = i / 16 * Math.PI * 2; c.visible = Math.sin(c.rotation.y) < 0.45; root.add(c);
    const desk = mesh(box(8.5, 3.4, 2.4), dark, 0, FLOOR + 1.7, RR - 2.2, c), slab = mesh(box(8.8, 0.25, 3), pale, 0, FLOOR + 3.7, RR - 2.6, c); slab.rotation.x = -0.35;
    for (let k = 0; k < 9; k++) { const l = mesh(box(0.36, 0.14, 0.3), glow({ color: [0x5fe9ff, 0xff5fa8, 0xffb04a, 0x7dff9a][Math.floor(r() * 4)] }), -3.6 + k * 0.9, FLOOR + 3.55 + (k % 2) * 0.32, RR - 3.3 + (k % 2) * 0.9, c); blink.push({ l, w: 1 + r() * 4, p: r() * 6 }); }
  }
  const starG = new THREE.BufferGeometry(), sp = [], sc = [], col = new THREE.Color();
  for (let i = 0; i < 2600; i++) { const v = V(r() - 0.5, (r() - 0.5) * 0.9, r() - 0.5).normalize().multiplyScalar(420); sp.push(v.x, v.y, v.z); col.setHSL(r() < 0.5 ? 0.6 : 0.08, 0.5, 0.45 + r() * 0.5); sc.push(col.r, col.g, col.b); }
  starG.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); starG.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
  const outside = new THREE.Group(); root.add(outside); const stars = new THREE.Points(starG, new THREE.PointsMaterial({ size: 2, sizeAttenuation: false, vertexColors: true, fog: false, transparent: true, opacity: 0 })); outside.add(stars);
  const soft = (c0, c1) => canvasTex(256, 256, (g) => { const q = g.createRadialGradient(128, 128, 0, 128, 128, 128); q.addColorStop(0, c0); q.addColorStop(0.45, c1); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); });
  const haze = []; for (const [x, y, z, s, a, b] of [[-330, 40, -190, 330, 'rgba(120,60,200,.5)', 'rgba(60,30,130,.22)'], [-300, 70, 200, 280, 'rgba(30,130,170,.4)', 'rgba(20,60,110,.2)'], [-360, 10, 30, 260, 'rgba(210,70,130,.3)', 'rgba(90,30,90,.15)']]) { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft(a, b), blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0 })); o.position.set(x, y, z); o.scale.setScalar(s); outside.add(o); haze.push(o); }
  // the planet: they have only played a war on it
  const planetT = canvasTex(1024, 512, (g, w, h) => { g.fillStyle = '#b4693c'; g.fillRect(0, 0, w, h); const q = rnd(5); for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(${q() < 0.5 ? '236,178,116' : '110,52,30'},${0.05 + q() * 0.16})`; g.beginPath(); g.ellipse(q() * w, q() * h, 20 + q() * 110, 4 + q() * 16, 0, 0, 7); g.fill(); } for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(70,32,20,.35)'; g.beginPath(); g.arc(q() * w, q() * h, 2 + q() * 9, 0, 7); g.fill(); } });
  const planetM = new THREE.MeshLambertMaterial({ map: planetT, fog: false, transparent: true, opacity: 0 }), planet = mesh(new THREE.SphereGeometry(54, 48, 32), planetM, -300, 14, 4, outside);
  const air = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(256, 256, (g) => { const q = g.createRadialGradient(128, 128, 88, 128, 128, 128); q.addColorStop(0, 'rgba(255,170,110,0)'); q.addColorStop(0.12, 'rgba(255,180,120,.55)'); q.addColorStop(1, 'rgba(255,120,80,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); }), blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0 })); air.position.copy(planet.position); air.scale.setScalar(150); outside.add(air);

  // ----- the aliens -----
  /** Both sit facing +z of their own group, the table edge in front. Feet are hidden under the table. */
  function seat(G, m, trim, w) { const s = new THREE.Group(); G.add(s); const back = mesh(new THREE.SphereGeometry(1, 24, 16, 0.2 * Math.PI, 0.6 * Math.PI, 0.35, 1.9), m, 0, 2.6, -0.5, s); m.side = THREE.DoubleSide; back.rotation.y = Math.PI; back.scale.set(w, 4.6, 1.5); mesh(cyl(w * 0.95, w * 0.7, 0.8, 20), m, 0, -0.5, 0.2, s); mesh(cyl(0.6, 1.8, 4.6, 16), dark, 0, -3.2, 0, s); for (const x of [-1, 1]) { const t = mesh(cyl(0.05, 0.05, 4.2, 6), trim, x * w * 0.78, 2.6, -1.42, s); } return s; }
  const eyeM = () => std({ color: 0x07090f, roughness: 0.06, metalness: 0.2 }), shine = glow({ color: 0xffffff });
  function hand(skin, n, s, side) { const h = new THREE.Group(); mesh(ball(0.42 * s, 1), skin, 0, 0, 0, h).scale.set(1, 0.6, 1.15); const fs = []; for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 0.42, f = new THREE.Group(); f.rotation.y = a; f.position.set(Math.sin(a) * 0.3 * s, 0, Math.cos(a) * 0.3 * s); f.userData.a = a; const seg = mesh(cyl(0.09 * s, 0.13 * s, 0.75 * s, 7), skin, 0, 0, 0.36 * s, f); seg.rotation.x = Math.PI / 2; mesh(ball(0.15 * s, 1), skin, 0, 0, 0.76 * s, f); h.add(f); fs.push(f); } const th = new THREE.Group(); th.rotation.set(0, 1.1 * side, 0); const q = mesh(cyl(0.1 * s, 0.14 * s, 0.6 * s, 7), skin, 0, 0.05, 0.4 * s, th); q.rotation.x = Math.PI / 2; mesh(ball(0.16 * s, 1), skin, 0, 0.05, 0.72 * s, th); h.add(th); return { h, fs }; }
  function arm(G, skin, sleeve, r0, n, s, side) { const up = rod(r0 * 1.1, r0 * 0.85, sleeve, G), lo = rod(r0 * 0.85, r0 * 0.55, skin, G), el = mesh(ball(r0 * 0.95, 2), sleeve, 0, 0, 0, G), sh = mesh(ball(r0 * 1.35, 2), sleeve, 0, 0, 0, G), H = hand(skin, n, s, side); G.add(H.h); return { up, lo, el, sh, H }; }
  const e = V(0, 0, 0), look = V(0, 0, 0);
  function setArm(A, a, b, l1, l2, pole, dir, roll = 0, grip = 0) { elbow(a, b, l1, l2, pole, e); A.up(a, e); A.lo(e, b); A.el.position.copy(e); A.sh.position.copy(a); A.H.h.position.copy(b); look.copy(b).add(dir); A.H.h.up.set(0, 1, 0); const G = A.H.h.parent; A.H.h.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(look, b, V(0, 1, 0))); A.H.h.rotateZ(roll); for (const f of A.H.fs) f.rotation.set(grip, f.userData.a * (1 - Math.min(1, grip * 1.3) * 0.75), 0); }

  // the first: tall and thin, a huge pale head with black almond eyes, silver suit
  const A = { G: new THREE.Group(), hip: new THREE.Group(), head: new THREE.Group() }, skA = std({ color: 0x9fd6b4, roughness: 0.45, emissive: 0x16352a }), suitA = flat({ color: 0xc3cedb, metalness: 0.6, roughness: 0.32 });
  { const { G, hip, head } = A; G.position.set(0, TOP, -D); root.add(G); seat(G, flat({ color: 0x2b3850, metalness: 0.5, roughness: 0.4 }), cyan, 2.7); G.add(hip); hip.position.y = -0.3;
    const body = mesh(new THREE.LatheGeometry([[0.05, 0], [1.05, 0.1], [0.95, 1.2], [1.0, 2.2], [1.28, 3.2], [1.0, 3.75], [0.45, 4.0], [0.0, 4.02]].map(([x, y]) => new THREE.Vector2(x, y)), 14), suitA, 0, 0, 0, hip); body.scale.z = 0.72;
    const col1 = mesh(new THREE.TorusGeometry(0.72, 0.16, 8, 20), cyan, 0, 3.86, 0, hip); col1.rotation.x = Math.PI / 2; col1.scale.y = 0.8;
    const badge = mesh(cyl(0.3, 0.3, 0.1, 6), amber, 0.5, 2.9, 0.86, hip); badge.rotation.x = Math.PI / 2 - 0.15;
    mesh(cyl(0.26, 0.34, 1.7, 10), skA, 0, 4.6, 0, hip); head.position.set(0, 5.5, 0.05); hip.add(head);
    const pts = [[0, -1.0], [0.34, -0.95], [0.62, -0.55], [0.95, 0.1], [1.38, 0.95], [1.62, 1.75], [1.5, 2.5], [1.05, 3.05], [0.45, 3.32], [0, 3.36]].map(([x, y]) => new THREE.Vector2(x, y)); const sk = mesh(new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(26).map((p) => p.setX(Math.max(0, p.x))), 28), skA, 0, 0, 0, head); sk.scale.z = 0.95;
    A.eyes = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(s * 0.62, 0.78, 0.93); g.rotation.set(-0.22, s * 0.5, s * 0.5); head.add(g); mesh(ball(0.55, 3), eyeM(), 0, 0, 0, g).scale.set(0.72, 1.12, 0.42); mesh(ball(0.085, 1), shine, -0.12, 0.42, 0.2, g); mesh(ball(0.045, 1), shine, 0.12, 0.2, 0.235, g); return g; });
    A.mouth = mesh(ball(0.24, 2), std({ color: 0x23363a }), 0, -0.42, 0.63, head); A.mouth.scale.set(1.1, 0.12, 0.4);
    for (const s of [-1, 1]) mesh(ball(0.05, 1), std({ color: 0x3a5a4c }), s * 0.12, 0.0, 0.88, head);
    A.r = arm(G, skA, suitA, 0.34, 3, 1.15, 1); A.l = arm(G, skA, suitA, 0.34, 3, 1.05, -1); }

  // the second: short and heavy, orange with spots, three eyes on stalks, a wide mouth with tusks, four arms, violet robe
  const B = { G: new THREE.Group(), hip: new THREE.Group(), head: new THREE.Group() }, skB = flat({ color: 0xe8793a, roughness: 0.6, emissive: 0x2a0d04 }), robe = flat({ color: 0x5b2f86, roughness: 0.75 }), spot = flat({ color: 0xa8401f, roughness: 0.7 });
  { const { G, hip, head } = B; G.position.set(0, TOP, D); G.rotation.y = Math.PI; root.add(G); seat(G, flat({ color: 0x4a2a45, metalness: 0.4, roughness: 0.5 }), amber, 3.5); G.add(hip); hip.position.y = -0.4;
    const body = mesh(new THREE.LatheGeometry([[0.05, 0], [1.9, 0.05], [2.15, 1.0], [2.05, 2.1], [1.6, 3.1], [1.0, 3.6], [0, 3.7]].map(([x, y]) => new THREE.Vector2(x, y)), 14), robe, 0, 0, 0, hip); body.scale.z = 0.8;
    const belt = mesh(new THREE.TorusGeometry(2.14, 0.16, 6, 22), amber, 0, 1.05, 0, hip); belt.rotation.x = Math.PI / 2; belt.scale.y = 0.8; const collar = mesh(new THREE.TorusGeometry(1.25, 0.32, 7, 18), flat({ color: 0xd9a73c, metalness: 0.6, roughness: 0.35 }), 0, 3.4, 0, hip); collar.rotation.x = Math.PI / 2; collar.scale.y = 0.85;
    head.position.set(0, 4.25, 0.25); hip.add(head); const sk = mesh(ball(1.55, 2), skB, 0, 0.35, 0, head); sk.scale.set(1.18, 0.8, 1.0); const jaw = B.jaw = new THREE.Group(); jaw.position.set(0, 0.05, 0); head.add(jaw);
    mesh(ball(1.5, 2), skB, 0, -0.3, 0.12, jaw).scale.set(1.12, 0.5, 1.0); for (const s of [-1, 1]) { const t = mesh(new THREE.ConeGeometry(0.15, 0.62, 7), std({ color: 0xf6ecd0, roughness: 0.4 }), s * 0.85, 0.12, 1.3, jaw); t.rotation.x = 0.1; }
    B.gape = mesh(ball(1.36, 2), std({ color: 0x3b0b18 }), 0, 0.02, 0.17, head); B.gape.scale.set(1.08, 0.2, 1.0);
    B.eyes = [[-1.0, 1.0, 0.25, 0.42], [0, 1.45, 0.1, 0.52], [1.0, 1.0, 0.25, 0.42]].map(([x, h, z, q], i) => { const g = new THREE.Group(); g.position.set(x * 0.85, 1.15, z); head.add(g); const st = mesh(cyl(0.17, 0.27, h, 8), skB, 0, h / 2, 0, g), ev = new THREE.Group(); ev.position.y = h + q * 0.6; g.add(ev); mesh(ball(q, 3), std({ color: 0xfff6dc, roughness: 0.15 }), 0, 0, 0, ev); const ir = mesh(ball(q * 0.62, 2), std({ color: 0x2d7d3a, roughness: 0.2 }), 0, 0, q * 0.7, ev); ir.scale.z = 0.6; const pu = mesh(ball(q * 0.34, 2), eyeM(), 0, 0, q * 0.95, ev); pu.scale.set(0.5, 1.2, 0.5); mesh(ball(q * 0.13, 1), shine, -q * 0.22, q * 0.3, q * 1.02, ev); const lid = mesh(new THREE.SphereGeometry(q * 1.07, 14, 8, 0, 6.3, 0, 1.2), skB, 0, 0, 0, ev); return { g, ev, lid, i }; });
    for (let i = 0; i < 9; i++) { const a = 2.0 + r() * 2.3, y = 0.55 + r() * 0.75, q = Math.sqrt(Math.max(0, 1 - ((y - 0.35) / 1.24) ** 2)); mesh(ball(0.14 + r() * 0.16, 1), spot, Math.sin(a) * 1.8 * q, y, Math.cos(a) * 1.52 * q, head); }
    for (let i = 0; i < 4; i++) { const f = mesh(new THREE.ConeGeometry(0.32 - i * 0.03, 1.0, 4), spot, 0, 1.2 - i * 0.62, -1.0 - Math.sin(i * 0.8) * 0.6, head); f.rotation.x = -0.9 - i * 0.35; }
    B.r = arm(G, skB, robe, 0.52, 4, 1.35, 1); B.l = arm(G, skB, robe, 0.52, 4, 1.25, -1); B.r2 = arm(G, skB, robe, 0.36, 3, 0.95, 1); B.l2 = arm(G, skB, robe, 0.36, 3, 0.95, -1); }
  finish(root); for (const o of [stars, ...haze, planet, air]) { o.castShadow = o.receiveShadow = false; }

  // ----- light -----
  const lamp = new THREE.SpotLight(0xe6f0ff, 0, 0, 1.05, 0.7, 0); lamp.position.set(9, 27, -3); lamp.target.position.set(0, TOP, 0); lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.camera.near = 6; lamp.shadow.camera.far = 70; lamp.shadow.bias = -0.0006; lamp.shadow.normalBias = 0.03;
  const holo = new THREE.PointLight(0x4fdcff, 0, 0, 0); holo.position.set(0, FY + 1.2, 0); const rimL = new THREE.PointLight(0xb06bff, 0, 0, 0); rimL.position.set(-22, 9, 14); const warm = new THREE.PointLight(0x9fc4ff, 0, 0, 0); warm.position.set(24, 15, 2);
  root.add(lamp, lamp.target, holo, rimL, warm);

  const clock = tailClock(SCENE.total, 2.65, 12.2), M = () => kit.simMats?.(), c0 = {}, saved = {}; let started = false, from = null;
  const HOLO = { solid: [0x2f8fb4, 0x0b3c50, 0.86], ground: [0x0d4458, 0x062b3a, 0.5], edge: [0x9ff4ff, 0, 0.5] };
  function holoLook(k) { const m = M(); if (!m) return; for (const n of ['solid', 'ground', 'edge']) { const s = m[n]; for (const x of [s, ...(m.copies(s) ?? [])]) { if (!x) continue; const o = c0[x.uuid] ??= c0[s.uuid] ?? { c: x.color.clone(), e: x.emissive?.clone(), o: x.opacity, t: x.transparent }; x.color.copy(o.c).lerp(new THREE.Color(HOLO[n][0]), k); if (o.e) x.emissive.copy(o.e).lerp(new THREE.Color(HOLO[n][1]), k); x.opacity = lerp(o.o, HOLO[n][2], k); const tr = o.t || k > 0; if (x.transparent !== tr) { x.transparent = tr; x.needsUpdate = true; } } } }
  function start() {
    if (started) return; started = true; const S = kit.getDesert(); saved.bg = scene.background; saved.fog = scene.fog; saved.env = S ? S.env.visible : null; if (S) S.env.visible = false;
    scene.background = new THREE.Color(0x04050c); scene.fog = null; root.visible = true; U.uR.value = 0; U.uA.value = 1; from = null; clock.reset();
  }
  function stop() { if (!started) return; started = false; root.visible = false; for (const o of cast) o.castShadow = true; cast.clear(); holoLook(0); for (const l of [lamp, holo, rimL, warm]) l.intensity = 0; const S = kit.getDesert(); if (S && saved.env !== null) S.env.visible = saved.env; scene.background = saved.bg; scene.fog = saved.fog; }

  const talk = (t, w) => { let k = 0; for (const [a, d, who] of SCENE.talk) if (who === w) k = Math.max(k, bump(t, a, a + d, 0.12)); return k; };
  const sA = V(0, 0, 0), h1 = V(0, 0, 0), P = V(0, 0, 0), L = V(0, 0, 0);
  let tick = 0, cast = new Set(); // light throws no shadow: the hologram stops casting while the scene runs
  function noShadow() { scene.traverse((o) => { if (o.castShadow && o.isMesh && !o.userData.real) { o.castShadow = false; cast.add(o); } }); }
  function apply(time, camera) {
    if (!started) return; const { c: t, q, tail } = clock.at(time); if (t > 1.2 && tick++ % 6 === 0) noShadow(); if (!from) from = { p: camera.position.clone(), fov: camera.fov };
    const k = ease((t - SCENE.dissolve0) / (SCENE.dissolve1 - SCENE.dissolve0)), on = span(t, 0.7, 2.5);
    U.uR.value = lerp(0.5, 46, k * k); U.uW.value = 1 + k * 2.2; if (k >= 1) U.uA.value = 0;
    kit.hemi.intensity = lerp(0.8, 0.5, on); kit.sun.intensity = lerp(1.0, 0.0, on); lamp.intensity = 1.55 * on; holo.intensity = 0.95 * on * (1 + 0.06 * Math.sin(t * 23)); rimL.intensity = 0.9 * on; warm.intensity = 0.22 * on;
    holoLook(on); beamM.uniforms.uT.value = t; beamM.uniforms.uK.value = on; frameM.opacity = 0.55 * on; scanM.opacity = 0.5 * on; scan.position.x = ((t * 0.28) % 1 * 2 - 1) * FXw;
    const sky = span(t, 2.0, 3.0); stars.material.opacity = sky; for (const o of haze) o.material.opacity = sky; planetM.opacity = sky; planetM.transparent = sky < 1; air.material.opacity = sky; outside.rotation.y = t * 0.004; planet.rotation.y = t * 0.02;
    for (const b of blink) b.l.visible = Math.sin(t * b.w + b.p) > -0.45;
    // camera: back from the field, down to the height of the two, slowly round, close to the hands
    const go = span(t, 0.2, 3.5), near = tail ? 0.35 : span(t, 4.2, 5.7), a = tail ? 0.02 + 0.2 * Math.sin((t - SCENE.total) * 0.09) : 0.34 - 0.045 * t - near * 0.12, R = lerp(33, 26.5, near);
    P.set(Math.cos(a) * R, TOP + lerp(9.0, 6.6, near), Math.sin(a) * R); const cp = from.p.clone().lerp(P, go); cp.y += Math.sin(Math.PI * go) * 3; camera.position.copy(cp);
    L.set(0, 0, 0).lerp(V(0, TOP + lerp(3.5, 4.0, near), 0), go); camera.fov = lerp(from.fov, 32, go); camera.updateProjectionMatrix(); camera.up.set(0, 1, 0); camera.lookAt(L); camera.updateMatrixWorld(true);

    // the figures
    const rc = span(q, SCENE.reach, SCENE.touch) * (1 - span(q, SCENE.loose, SCENE.loose + 0.9)), sh = bump(q, SCENE.touch, SCENE.loose, 0.25), shake = Math.sin((q - SCENE.touch) * Math.PI * 2 * 2.1) * 0.42 * sh, my = FY + 1.65 + shake;
    const ta = talk(q, 0), tb = talk(q, 1);
    { // A
      const { G, hip, head } = A, br = Math.sin(t * 1.7) * 0.02; hip.rotation.set(0.05 + rc * 0.34 + br, 0.22 * on * (1 - rc), Math.sin(t * 0.9) * 0.02 - ta * 0.03 * Math.sin(t * 7)); hip.updateMatrix();
      head.rotation.set(0.12 - rc * 0.3 + ta * 0.07 * Math.sin(t * 9) + sh * 0.06 * Math.sin(t * 13), 0.42 * on + 0.12 * Math.sin(t * 1.4), Math.sin(t * 1.1) * 0.07 + tb * 0.13); A.mouth.scale.set(1.1 - ta * 0.35, 0.12 + ta * (0.35 + 0.75 * Math.abs(Math.sin(t * 15))), 0.45);
      const bl = Math.sin(t * 0.9 + 1) > 0.985 || (t > 4.1 && t < 4.22) ? 0.1 : 1; for (const o of A.eyes) o.scale.y = bl;
      sA.set(-1.2, 3.3, 0.1).applyMatrix4(hip.matrix); h1.set(-2.0, 0.35, 1.5); h1.y += ta * 0.5 * Math.abs(Math.sin(t * 5)); h1.lerp(V(0.12, my - TOP, D - 0.35), rc); setArm(A.r, sA, h1, 3.3, 3.3, V(-1, -0.7, -0.4), V(lerp(0.35, 0.25, rc), 0, 1), rc * 1.35, rc * 0.75);
      sA.set(1.2, 3.3, 0.1).applyMatrix4(hip.matrix); const pt = bump(q, 2.6, 3.9, 0.35); h1.set(2.0, 0.35, 1.5).lerp(V(1.7 + Math.sin(t * 3.2) * 1.0, 2.9 + 0.35 * Math.sin(t * 5), 3.4), pt); setArm(A.l, sA, h1, 3.3, 3.3, V(1, -0.7, -0.4), V(-0.3, -pt * 0.6, 1), 0, 0.12 + pt * 0.25); }
    { // B
      const { hip, head } = B, lg = sh * Math.abs(Math.sin(t * 11)) * 0.12; hip.rotation.set(0.03 + rc * 0.4, -0.25 * on * (1 - rc), Math.sin(t * 1.3) * 0.03); hip.position.y = -0.4 + lg; hip.updateMatrix();
      head.rotation.set(-0.02 - rc * 0.5 - tb * 0.08 * Math.sin(t * 8), -0.5 * on + Math.sin(t * 0.8) * 0.1, Math.sin(t * 1.6) * 0.05); const op = tb * (0.3 + 0.7 * Math.abs(Math.sin(t * 10.5))); B.jaw.rotation.x = op * 0.34; B.jaw.position.y = 0.05 - op * 0.22; B.gape.scale.y = 0.1 + op * 0.26; B.gape.position.y = -0.06 - op * 0.14;
      for (const o of B.eyes) { const w = t * (1.5 + o.i * 0.35) + o.i * 2; o.g.rotation.set(Math.sin(w) * 0.12 + 0.12, 0, (o.i - 1) * -0.28 + Math.sin(w * 0.8) * 0.12); o.ev.rotation.set(0.12 + Math.sin(w * 0.6) * 0.15, -0.6 * on + Math.sin(w * 0.7) * 0.3, 0); o.lid.rotation.x = Math.sin(t * 1.1 + o.i * 2.1) > 0.97 ? 1.1 : -0.55; }
      sA.set(-1.65, 2.75, 0.2).applyMatrix4(hip.matrix); h1.set(-2.5, 0.4, 1.7).lerp(V(0.12, my - TOP, D - 0.35), rc); setArm(B.r, sA, h1, 3.1, 3.1, V(-1, -0.6, -0.3), V(0.25, 0, 1), rc * 1.35, rc * 0.75);
      sA.set(1.65, 2.75, 0.2).applyMatrix4(hip.matrix); const pt = bump(q, 3.7, 4.7, 0.3); h1.set(2.5, 0.4, 1.7).lerp(V(2.6, 4.2 + 0.5 * Math.sin(t * 9), 2.2), pt); setArm(B.l, sA, h1, 3.1, 3.1, V(1, -0.6, -0.3), V(-0.25, pt * 0.8, 1), 0, 0.12);
      const cl = bump(q, ...SCENE.clap, 0.35), c = Math.abs(Math.sin(t * 9)) * 0.9 * cl; // the small pair of arms claps while the big hand shakes
      sA.set(-1.7, 1.6, 0.6).applyMatrix4(hip.matrix); h1.set(-1.0, 0.45, 2.0).lerp(V(-0.35 - c, 1.75, 2.9), cl); setArm(B.r2, sA, h1, 1.7, 1.7, V(-1, -0.4, 0), V(0.5, cl * 0.8, 0.8), cl * 1.4, 0.1);
      sA.set(1.7, 1.6, 0.6).applyMatrix4(hip.matrix); h1.set(1.0, 0.45, 2.0).lerp(V(0.35 + c, 1.75, 2.9), cl); setArm(B.l2, sA, h1, 1.7, 1.7, V(1, -0.4, 0), V(-0.5, cl * 0.8, 0.8), -cl * 1.4, 0.1); }
    root.updateMatrixWorld(true);
  }
  return { start, stop, apply, total: SCENE.total, get active() { return started; } };
}

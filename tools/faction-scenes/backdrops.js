// backdrops.js - what stands behind the units on their action pictures (Bene 30.12.2026): every faction has four backdrops, one per tier, each a clear step wilder than the
// one below, so that the tier shows before anybody reads a number. The grammar is the same for all: I a pale, calm horizon; II a coloured sky, columns of smoke; III the horizon
// burns, underlit storm clouds, fighting in the distance; IV the end of the world (one giant event of the faction). No blue sky in any action picture (rule of Bene).
// The sky is painted for the whole picture, the horizon lies on GH of its height (card-defs.js GOLD); fires, smoke and silhouettes stand on the ground of the scene.
const A = window.__api, { THREE, V } = A;
export const GH = 0.382;
const T13 = Math.tan(13 * Math.PI / 180);

// sky: colours from the upper edge (0) to the horizon (1). glow: the light on the horizon. cloud: [dark side, lit underside, how many]. g: ground. rim: light from behind. amb: light from the sky.
export const MOODS = {
  aegis: [
    { sky: [[0, '#a9a67e'], [0.6, '#d3c99c'], [1, '#f1e6bf']], glow: ['#fff3cc', 0.35], cloud: ['#c2bb91', '#eee2ba', 5], fog: '#ddd3a8', sun: '#fff3d8', g: ['#b3a981', '#8b8260'], tint: '#e6e0a0', rim: 0, amb: 1.75, events: ['turbines'] },
    { sky: [[0, '#4d5a3a'], [0.55, '#a29a4e'], [1, '#f4d27c']], glow: ['#ffe08a', 0.6], cloud: ['#59613c', '#e0bf66', 9], fog: '#b9a75e', sun: '#ffeabc', g: ['#94895a', '#645c38'], tint: '#d8d070', rim: 0.9, amb: 1.5, plumes: 2, fires: 1, events: ['turbines'] },
    { sky: [[0, '#141f14'], [0.5, '#46561f'], [0.82, '#c08a24'], [1, '#ffc04a']], glow: ['#ffb63a', 0.9], cloud: ['#1c2817', '#c08c2a', 15], fog: '#7d6a2a', sun: '#ffdf9a', g: ['#5f5a38', '#37341e'], tint: '#c8c040', rim: 2, amb: 1.25, plumes: 4, fires: 4, booms: 1, tracers: 9, embers: 26, ruins: 1 },
    { sky: [[0, '#030604'], [0.42, '#12301a'], [0.76, '#5f8a1e'], [1, '#fff3a0']], glow: ['#f4ff8a', 1.1], cloud: ['#07100a', '#7fae2c', 22], fog: '#5f6f22', sun: '#f6ffc8', g: ['#5a5436', '#2c2917'], tint: '#c8cc60', rim: 3.4, amb: 1.5, plumes: 5, fires: 7, booms: 3, tracers: 10, embers: 60, ruins: 1, events: ['bolts', 'rain'], bolt: '#eaffb0' },
  ],
  krasny: [
    { sky: [[0, '#7a5a48'], [0.6, '#b98a68'], [1, '#e3bd92']], glow: ['#ffdcae', 0.35], cloud: ['#8f6a54', '#d8ac84', 6], fog: '#c79c78', sun: '#ffe6cc', g: ['#94745a', '#694e3b'], tint: '#e8a878', rim: 0, amb: 1.7, events: ['chimneys'] },
    { sky: [[0, '#4a1c10'], [0.55, '#ab4318'], [1, '#ffa04a']], glow: ['#ffb054', 0.65], cloud: ['#51200f', '#f08038', 10], fog: '#a4502a', sun: '#ffd0a0', g: ['#6f4a36', '#40291d'], tint: '#ff9a50', rim: 1, amb: 1.5, plumes: 3, fires: 1, events: ['chimneys'] },
    { sky: [[0, '#1a0504'], [0.5, '#6e1006'], [0.82, '#d83a0c'], [1, '#ff8a2a']], glow: ['#ff6a1a', 1], cloud: ['#1d0706', '#d8380e', 16], fog: '#8a2c10', sun: '#ffc090', g: ['#4a2c20', '#27150f'], tint: '#ff6a28', rim: 2.4, amb: 1.4, plumes: 3, fires: 3, booms: 1, tracers: 7, embers: 30, events: ['derricks'] },
    { sky: [[0, '#050101'], [0.42, '#3a0403'], [0.78, '#c01a06'], [1, '#ffc45a']], glow: ['#ff5a14', 1.2], cloud: ['#0c0202', '#a81606', 22], fog: '#7a1c0a', sun: '#ffb888', g: ['#33190f', '#170a07'], tint: '#ff3c18', rim: 3.6, amb: 1.35, plumes: 3, fires: 7, booms: 2, tracers: 6, embers: 70, ruins: 1, events: ['derricks', 'mushroom'] },
  ],
  freedom: [
    { sky: [[0, '#c9ad72'], [0.6, '#e4cc92'], [1, '#f8eab8']], glow: ['#fff4cc', 0.35], cloud: ['#d3b87e', '#f4e2ae', 5], fog: '#ead49c', sun: '#fff0c8', g: ['#c0a266', '#917644'], tint: '#ffe49a', rim: 0, amb: 1.7, events: ['village'] },
    { sky: [[0, '#8a5526'], [0.55, '#d8933a'], [1, '#ffdf86']], glow: ['#ffe48c', 0.7], cloud: ['#94602c', '#ffc864', 9], fog: '#d09a4c', sun: '#ffe2a6', g: ['#a07a42', '#6c4e28'], tint: '#ffc85a', rim: 1, amb: 1.5, plumes: 3, fires: 1, disc: '#fff2c0', events: ['village'] },
    { sky: [[0, '#1f1008'], [0.5, '#7c3410'], [0.82, '#e0801a'], [1, '#ffc850']], glow: ['#ff9c28', 1], cloud: ['#28140a', '#e8781c', 16], fog: '#a85a1c', sun: '#ffd088', g: ['#6a4724', '#38230f'], tint: '#ff9a30', rim: 2.4, amb: 1.3, plumes: 4, fires: 5, booms: 2, tracers: 10, embers: 40, events: ['village', 'storm'] },
    { sky: [[0, '#070302'], [0.42, '#4a1206'], [0.78, '#e04a0c'], [1, '#ffd860']], glow: ['#ff7a1c', 1.2], cloud: ['#100503', '#d04410', 22], fog: '#8c3410', sun: '#ffc070', g: ['#43280f', '#1e1006'], tint: '#ff6a1c', rim: 3.4, amb: 1.2, plumes: 5, fires: 8, booms: 3, tracers: 12, embers: 70, events: ['village', 'storm', 'bolts'], bolt: '#ffe9b0' },
  ],
  cartel: [ // La Familia stays at its shore (V633), pastel by day at the bottom, a burning neon night at the top
    { sky: [[0, '#ffc9b4'], [0.55, '#ffd6cc'], [1, '#fff3df']], glow: ['#fff6e0', 0.35], cloud: ['#ffcfc4', '#fff4e8', 5], fog: '#ffe2d6', sun: '#fff0dc', g: ['#dea48b', '#d89c83'], sea: '#7fcdbd', tint: '#ffc4d0', rim: 0, amb: 1.7, palms: 1, pastel: 1 },
    { sky: [[0, '#d8408a'], [0.5, '#ff7a90'], [1, '#ffdc94']], glow: ['#ffe09a', 0.7], cloud: ['#d9558f', '#ffc08c', 9], fog: '#ffa49a', sun: '#ffdcb8', g: ['#cf8078', '#b96a68'], sea: '#d96a86', tint: '#ff9ab0', rim: 1.1, amb: 1.6, palms: 1, disc: '#fff0b8', events: ['skyline'] },
    { sky: [[0, '#1c0626'], [0.5, '#7c125e'], [0.82, '#e83a7a'], [1, '#ffa05c']], glow: ['#ff5c8c', 1], cloud: ['#220a2c', '#e0327c', 15], fog: '#8c2060', sun: '#ffc8c0', g: ['#75485a', '#46283a'], sea: '#6a1a52', tint: '#ff4a9a', rim: 2.6, amb: 1.45, palms: 1, plumes: 3, fires: 3, booms: 2, tracers: 9, embers: 34, events: ['skyline'], lit: 1 },
    { sky: [[0, '#08020c'], [0.42, '#3c0638'], [0.78, '#d81c70'], [1, '#ffc070']], glow: ['#ff3c84', 1.2], cloud: ['#0e0412', '#c41c70', 22], fog: '#6a1048', sun: '#ffb8c0', g: ['#43203a', '#200e1e'], sea: '#4a0c3a', tint: '#ff2c8c', rim: 3.6, amb: 1.3, palms: 1, plumes: 5, fires: 6, booms: 3, tracers: 12, embers: 70, events: ['skyline', 'bolts'], lit: 1, bolt: '#ffd0f0' },
  ],
  aurora: [{ sky: [[0, '#77786f'], [0.6, '#a9a89a'], [1, '#dedaca']], glow: ['#fffbe8', 0.35], cloud: ['#8d8d82', '#d2cebe', 8], fog: '#b9b7a8', sun: '#fffaf0', g: ['#8a8f8c', '#5c6260'], tint: '#dcd8c4', rim: 0, amb: 1.7 }],
};
export const moodOf = (f, tier) => { const l = MOODS[f]; return l[Math.max(0, Math.min(l.length, tier) - 1)]; };

const rng = (key) => { let s = 2166136261; for (const c of key) s = Math.imul(s ^ c.charCodeAt(0), 16777619) >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
const mix = (a, b, t) => { const p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16), c = (s) => Math.round(((p >> s) & 255) * (1 - t) + ((q >> s) & 255) * t); return '#' + ((1 << 24) | (c(16) << 16) | (c(8) << 8) | c(0)).toString(16).slice(1); };

/** Paints the sky of a mood for a picture of W x H. */
function paintSky(M, key, W, H) {
  const r = rng(key), R = (a, b) => a + (b - a) * r(), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), hz = H * GH;
  const soft = (x, y, rx, ry, col, a, add) => { g.save(); g.globalCompositeOperation = add ? 'lighter' : 'source-over'; g.translate(x, y); g.scale(1, ry / rx); const q = g.createRadialGradient(0, 0, 0, 0, 0, rx); q.addColorStop(0, rgba(col, a)); q.addColorStop(0.45, rgba(col, a * 0.6)); q.addColorStop(1, rgba(col, 0)); g.fillStyle = q; g.fillRect(-rx, -rx, 2 * rx, 2 * rx); g.restore(); };
  const l = g.createLinearGradient(0, 0, 0, hz); for (const [p, col] of M.sky) l.addColorStop(p, col); g.fillStyle = l; g.fillRect(0, 0, W, hz + 2); g.fillStyle = M.fog; g.fillRect(0, hz + 1, W, H);
  soft(W * 0.55, hz, W * 0.75, hz * 0.75, M.glow[0], 0.55 * M.glow[1], true);
  if (M.disc) { const x = W * 0.74, y = hz * 0.66, s = hz * 0.2; soft(x, y, s * 3.4, s * 3.4, M.glow[0], 0.75, true); g.fillStyle = M.disc; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }
  // clouds: long banks of puffs, dark on top, lit from the horizon below
  const [dark, lit, n] = M.cloud, storm = n > 12;
  for (let i = 0; i < n; i++) {
    const t = (i + R(0, 1)) / n, y = hz * (storm ? -0.05 + t * 0.72 : 0.08 + t * 0.66), x = R(-0.1, 1.1) * W, len = W * R(0.2, 0.5), th = hz * R(0.035, 0.08) * (storm ? 2.1 - t : 1);
    for (let k = 0; k < 16; k++) { const u = R(-1, 1), px = x + u * len, py = y + R(-0.5, 0.5) * th, s = th * R(1, 2) * (1.15 - Math.abs(u) * 0.6); soft(px, py + s * 0.55, s * 2.2, s * 0.8, lit, (storm ? 0.3 : 0.28) * (0.35 + t), false); soft(px, py, s * 2.2, s, mix(dark, M.sky[0][1], 0.2), storm ? 0.5 : 0.24, false); }
  }
  const ev = M.events || [];
  if (ev.includes('bolts')) for (const [x0, x1, w] of [[0.16, 0.08, 1], [0.86, 0.95, 0.8], [0.6, 0.7, 0.45]]) {
    const arm = (x, y, tx, ty, w2, depth) => { const m = 11, p = [[x, y]]; for (let i = 1; i <= m; i++) p.push([x + (tx - x) * i / m + (i < m ? R(-1, 1) * hz * 0.06 : 0), y + (ty - y) * i / m]); g.save(); g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round'; for (const [lw, a] of [[hz * 0.075, 0.1], [hz * 0.032, 0.25], [hz * 0.011, 1]]) { g.strokeStyle = rgba(M.bolt, a); g.lineWidth = lw * w2; g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.stroke(); } g.restore(); if (depth) for (const i of [3, 6]) arm(...p[i], p[i][0] + R(-1, 1) * hz * 0.4, p[i][1] + hz * R(0.2, 0.36), w2 * 0.5, 0); };
    soft(W * x0, hz * 0.1, W * 0.3, hz * 0.4, M.bolt, 0.3 * w, true); arm(W * x0, -4, W * x1, hz, w, 1);
  }
  // columns of smoke, glowing at the foot
  const col = (x, w, h, lean, a = 0.55) => { for (let i = 0; i < 30; i++) { const t = i / 29, s = w * (0.45 + t * 1.5), px = x + lean * t * t + R(-0.35, 0.35) * s, py = hz - t * h; soft(px - s * 0.25, py + s * 0.2, s, s * 0.9, mix(M.glow[0], dark, Math.min(1, t * 2.4)), a * 0.8, false); soft(px, py, s, s * 0.9, mix(dark, '#0a0605', storm ? 0.6 : 0.3), a * (1 - t * 0.55), false); } };
  const spots = [0.1, 0.92, 0.3, 0.76, 0.52]; for (let i = 0; i < (M.plumes || 0); i++) { const big = storm ? 1 : 0.6; col(W * (spots[i] + R(-0.04, 0.04)), hz * R(0.07, 0.11) * big, hz * R(0.75, 1.1) * (storm ? 1 : 0.8), W * R(0.05, 0.16), storm ? 0.6 : 0.38); }
  if (ev.includes('storm')) for (let i = 0; i < 90; i++) { const t = r(), x = R(-0.1, 1.1) * W, s = hz * R(0.1, 0.24); soft(x, hz - t * t * hz * (0.34 + 0.2 * Math.sin(x / W * 5)), s * 1.3, s, mix(M.glow[0], M.cloud[0], 0.25 + t * 0.55), 0.3, false); } // the wall of a sandstorm
  if (ev.includes('mushroom')) {
    const x = W * 0.5, s = hz; soft(x, hz * 0.62, s * 1.25, s * 0.95, '#ff7a20', 0.85, true);
    for (let i = 0; i < 40; i++) { const t = i / 39; soft(x + R(-0.05, 0.05) * s, hz - t * s * 0.55, s * (0.15 - Math.sin(t * 3.1) * 0.06), s * 0.11, t < 0.35 ? '#ffc060' : '#b04818', 0.6); }
    for (let i = 0; i < 80; i++) { const a = R(0, 6.283), d = Math.sqrt(r()), px = x + Math.cos(a) * d * s * 0.52, py = hz * 0.34 + Math.sin(a) * d * s * 0.2, low = Math.sin(a) * d; soft(px, py, s * R(0.1, 0.17), s * R(0.09, 0.14), low > 0.25 ? '#ffb048' : low > -0.2 ? '#d8541a' : '#5c1a0c', 0.55); }
    for (let i = 0; i < 26; i++) soft(x + R(-0.42, 0.42) * s, hz * 0.34 + R(-0.2, -0.05) * s, s * R(0.07, 0.13), s * R(0.06, 0.1), '#2c0c08', 0.4); soft(x, hz * 0.42, s * 0.34, s * 0.16, '#ffe9a0', 0.75, true); soft(x, hz, s * 0.7, s * 0.2, '#ffd880', 0.9, true);
  }
  if (ev.includes('rain')) for (const [x, y, len] of [[0.04, 0.5, 0.8], [0.24, 0.3, 0.6], [0.97, 0.62, 0.9], [0.8, 0.26, 0.6], [0.52, 0.16, 0.45]]) { const dx = -hz * 0.5 * len, X = W * x, Y = hz * y; for (let i = 0; i < 40; i++) { const t = i / 39; soft(X - dx * (1 - t), Y - hz * len * (1 - t), hz * (0.022 + (1 - t) * 0.045), hz * (0.022 + (1 - t) * 0.045), mix('#b9b184', '#fff0a0', t * t), 0.25 + t * 0.55); } soft(X, Y, hz * 0.07, hz * 0.07, '#ffe88a', 0.8, true); g.save(); g.translate(X, Y); g.rotate(Math.atan2(hz * len, dx)); g.fillStyle = '#15160c'; g.beginPath(); g.moveTo(hz * 0.1, 0); g.lineTo(hz * 0.06, hz * 0.016); g.lineTo(0, hz * 0.016); g.lineTo(0, -hz * 0.016); g.lineTo(hz * 0.06, -hz * 0.016); g.fill(); g.restore(); } // missiles come down
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** A scene with the light and the ground of a mood (instead of A.base and A.ground). */
export function moodScene(M, key, sun, floor = 0, size = 3000) {
  const s = A.base([[0, '#000000'], [1, '#000000']], M.fog, 90, 1300, M.sun, sun, ['#fff8ee', '#6a5a48', M.amb]); s.background = paintSky(M, key, A.W, A.H);
  A.ground(s, { base: M.g[0], dark: M.g[1], rough: 0, size }).position.y = floor;
  if (M.rim) { const l = new THREE.DirectionalLight(M.glow[0], M.rim); l.position.set(-10, 9, -26); s.add(l); }
  return s;
}
/** What happens between the unit and the horizon. Call it once the camera stands. D = its distance to the unit, floor = height of the ground, skip = leave the silhouettes out. */
export function moodFar(scene, M, key, cam, D, floor = 0) {
  const r = rng(key + '*'), R = (a, b) => a + (b - a) * r(), W = A.W, H = A.H, ev = M.events || [], fwd = cam.getWorldDirection(V(0, 0, 0));
  const ray = (x, y) => V(x * 2 - 1, 1 - y * 2, 0.5).unproject(cam).sub(cam.position).normalize();
  /** The ground at a place of the picture (y just under the horizon) and how long a whole picture height is there. */
  const G = (x, y) => { const d = ray(x, y), k = (floor - cam.position.y) / d.y, p = cam.position.clone().addScaledVector(d, k); return [p, 2 * T13 * p.clone().sub(cam.position).dot(fwd)]; };
  const air = (x, y, k) => cam.position.clone().addScaledVector(ray(x, y), D * k), high = (k) => 2 * T13 * D * k;
  const slab = (p, w, h, d, col) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: col })); m.position.copy(p).add(V(0, h / 2, 0)); scene.add(m); return m; };
  const dim = mix(M.fog, M.cloud[0], 0.62), low = GH + 0.012;
  const lights = (p, w, h, col, share) => { const nx = Math.max(2, Math.round(w / h * 9)), ny = 9; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if (r() < share) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w / nx * 0.55, h / ny * 0.5), new THREE.MeshBasicMaterial({ color: col, fog: false })); m.position.copy(p).add(V((i + 0.5) / nx * w - w / 2, (j + 0.6) / ny * h, w * 0.51)); scene.add(m); } };
  if (ev.includes('turbines')) for (const [x, h] of [[0.08, 0.17], [0.9, 0.2], [0.72, 0.12]]) { const [p, s] = G(x, low); A.turbine(scene, p.x, p.z, s * h, mix(M.fog, '#ffffff', M.rim ? 0.05 : 0.45), R(0, 2)); }
  if (ev.includes('chimneys')) { for (const [x, h, w] of [[0.06, 0.13, 0.016], [0.13, 0.17, 0.018], [0.87, 0.15, 0.018], [0.95, 0.11, 0.016]]) { const [p, s] = G(x, low); slab(p, s * w, s * h, s * w, dim); } for (const [x, w, h] of [[0.1, 0.16, 0.045], [0.92, 0.14, 0.05]]) { const [p, s] = G(x, low); slab(p, s * w, s * h, s * 0.05, dim); } }
  if (ev.includes('village')) for (let i = 0; i < 15; i++) { const x = i < 8 ? R(-0.02, 0.32) : R(0.68, 1.02), [p, s] = G(x, low + R(0, 0.006)), w = s * R(0.03, 0.06), h = s * R(0.022, 0.05); slab(p, w, h, w, mix(M.fog, M.cloud[0], R(0.3, 0.75))); if (i % 4 === 0) { const d = new THREE.Mesh(new THREE.SphereGeometry(w * 0.4, 14, 8, 0, 6.29, 0, 1.571), new THREE.MeshLambertMaterial({ color: dim })); d.position.copy(p).add(V(0, h, 0)); scene.add(d); } }
  if (ev.includes('skyline')) for (let i = 0; i < 15; i++) { const x = i < 8 ? R(-0.02, 0.34) : R(0.66, 1.02), [p, s] = G(x, GH + 0.007), w = s * R(0.022, 0.045), h = s * R(0.05, 0.17); slab(p, w, h, w, mix(M.fog, M.cloud[0], M.lit ? 0.8 : 0.35)); if (M.lit) lights(p, w, h, ['#ffd890', '#ff7ac8', '#fff0c8'][i % 3], 0.5); }
  if (ev.includes('derricks')) for (const [x, h] of [[0.07, 0.27], [0.93, 0.31], [0.24, 0.18], [0.78, 0.17]]) { const [p, s] = G(x, low + 0.006), hh = s * h, top = p.clone().add(V(0, hh, 0)); A.derrick(scene, p.x, p.z, hh, '#0f0705'); A.fire(scene, top, s * 0.028); A.sprite(scene, A.glowTex, top, s * 0.3, '#ff7a20', 0.7); A.smoke(scene, top, { n: 14, r: s * 0.032, h: s * 0.3, op: 0.6, color: '#140807', drift: s * 0.03 }); }
  if (M.ruins) for (let i = 0; i < 12; i++) { const x = i < 6 ? R(-0.02, 0.3) : R(0.7, 1.02), [p, s] = G(x, low + R(0, 0.008)), w = s * R(0.02, 0.05); const m = slab(p, w, s * R(0.025, 0.1), w, mix(M.cloud[0], '#000000', 0.2)); m.rotation.z = R(-0.12, 0.12); }
  // fires with their smoke, the nearer ones larger; a pool of light on the ground under each
  const places = [[0.86, 0.425], [0.13, 0.435], [0.7, 0.412], [0.3, 0.41], [0.97, 0.45], [0.04, 0.415], [0.55, 0.405], [0.42, 0.408]];
  for (let i = 0; i < (M.fires || 0); i++) { const [x, y] = places[i], [p, s] = G(x + R(-0.02, 0.02), y), k = s * R(0.02, 0.03); const wood = slab(p, k * 1.6, k * 0.3, k, '#120c0a'); wood.rotation.y = R(0, 3); A.fire(scene, p, k); A.sprite(scene, A.glowTex, p.clone().add(V(0, k, 0)), k * 8, M.glow[0], 0.5); A.smoke(scene, p.clone().add(V(0, k, 0)), { n: 14, r: k * 1.1, h: k * 9, op: 0.6, color: mix(M.cloud[0], '#0c0807', 0.6), drift: k * 0.9 }); }
  for (let i = 0; i < (M.booms || 0); i++) { const [p, s] = G([0.95, 0.06, 0.8][i], [0.415, 0.41, 0.4][i]); A.boom(scene, p.clone().add(V(0, s * 0.02, 0)), s * [0.05, 0.045, 0.034][i]); }
  // fire across the distant sky, sparks in the air
  for (let i = 0; i < (M.tracers || 0); i++) { const x = i % 2 ? R(0.66, 1) : R(0, 0.34), y = GH - R(0.03, 0.1), a = air(x, y, 5), b = air(x + R(-0.12, 0.12), y - R(0.05, 0.14), 5); A.tracer(scene, a, a.clone().lerp(b, 0.6), i % 3 ? '#ffd070' : '#ff8a4a', high(5) * 0.0011); }
  for (let i = 0; i < (M.embers || 0); i++) { const k = r() < 0.2 ? R(0.7, 0.85) : R(1.25, 2.2); A.sprite(scene, A.glowTex, air(R(0, 1), R(0.02, 0.8), k), high(k) * R(0.006, 0.016), i % 3 ? '#ffa040' : '#ffe0a0', 0.9); }
}
/** The finishing of a mood: the higher the tier, the darker the corners and the stronger the glow. */
export const moodGrade = (M) => (M.pastel ? { tint: '#ffc4d0', tintA: 0.14, bloom: 0.1, vig: 0.1, lift: 'brightness(1.06) contrast(1.04) saturate(1.08)' } : { tint: M.tint, tintA: 0.12, bloom: 0.16 + M.rim * 0.045, vig: 0.22 + M.rim * 0.07, lift: 'brightness(1.1) contrast(1.1) saturate(1.1)' });

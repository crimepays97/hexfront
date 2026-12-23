// card-model.js - the small turning 3D model of a unit inside the hover pop of its card (one canvas, one WebGL context for all cards).
// The model is the same one the field uses (models3d.js buildUnit). Cards without a unit (air strike, buildings) get no model.
import * as THREE from 'three';
import { UNITS, WEAPONS } from './sim.js';
import { buildUnit, poseUnit, siteModel, WS } from './models3d.js';
import { buildCardWorker } from './yard-crew.js';
import { fineJet } from './strike-fx.js';
import { buildPlane } from './gunship-fx.js';
import { buildBomb } from './nuke-fx.js';
import { current, teamShades } from './colors.js';

const W0 = 220, H0 = 118; // css pixels of the canvas (the pop of a card)
const PW = 140, PH = 100; // a card picture: the shape of the picture area of a card (about 104 x 74 css pixels, Bene 22.12.2026: the model fills it as far as it fits)
const POW = 280, POH = 400; // the poster over a whole card of the units overview (units-menu.js): its shape
let shadowT = null;
const shadowTex = () => { // a dark soft spot (radial gradient, alpha)
  if (shadowT) return shadowT;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  gr.addColorStop(0, 'rgba(0,0,0,.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return (shadowT = new THREE.CanvasTexture(c));
};

/** Which model a card shows: a soldier with this weapon, or the machine itself; null = none. */
const MANNED = new Set(['mg', 'pak', 'mor', 'mgx']); // fortifications with a crew: pictured without the men (the crew on the field is the faction's own)
export function modelOf(key) {
  if (key === 'rek') return { k: 'sol', w: 'rek0', squad: ['rek1', 'rek0'] }; // the squad: two recruits in the picture, as many as one card brings (three only with the Wehrpflicht-Dekret, not pictured)
  if (WEAPONS[key]) return { k: 'sol', w: key };
  if (UNITS[key]) return { k: key, w: '' };
  return null;
}

/** The model of a card: one unit, or the men of a squad side by side (`turn`: the camera's heading, they stand across it). pose() poses them all. */
function cardUnit(m, turn, fac = null, level = 1) { // fac: an emplacement in this faction's look, level: its upgrade
  const one = (w) => buildUnit(m.k, false, false, true, w + (MANNED.has(m.k) ? (level > 1 ? `L${level}` : '') + (fac ? `@${fac} nomen` : '@none') : ''));
  if (!m.squad) { const o = one(m.w); return { ...o, pose: (now, lk = 0, st = 0, ex) => poseUnit(o, { t: m.k, ang: 0, ta: 0, rc: 0, lk, st, ...ex }, now), men: [o] }; }
  const group = new THREE.Group(), men = m.squad.map(one);
  poseUnit(men[0], { t: m.k, ang: 0, ta: 0, rc: 0 }, 1000);
  men[0].group.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(men[0].group), gap = (b.max.y - b.min.y) * 0.52;
  men.forEach((o, i) => {
    const holder = new THREE.Group(), side = i - 1, back = side ? -gap * 0.45 : gap * 0.2; // the middle man a step ahead
    holder.position.set(Math.sin(turn) * side * gap + Math.cos(turn) * back, 0, -Math.cos(turn) * side * gap + Math.sin(turn) * back);
    holder.add(o.group); group.add(holder);
  });
  return { group, men, pose: (now, lk = 0, st = 0, ex) => men.forEach((o, i) => poseUnit(o, { t: m.k, ang: 0, ta: 0, rc: 0, lk: lk * (i % 2 ? -1 : 1), st, ...ex }, now + i * 370)) };
}

/** The EMP has no model on the field: a pulse generator with coil rings and arcs, only for its card. */
function buildEmp() {
  const g = new THREE.Group(), lam = (c) => new THREE.MeshLambertMaterial({ color: c }), glow = new THREE.MeshBasicMaterial({ color: '#8fe9ff' });
  const add = (geo, m, y) => { const o = new THREE.Mesh(geo, m); o.position.y = y; g.add(o); return o; };
  add(new THREE.BoxGeometry(1.5, 0.3, 1.5), lam('#4a4f45'), 0.15);
  add(new THREE.CylinderGeometry(0.16, 0.24, 1.1, 10), lam('#2f332c'), 0.85);
  for (const [r, y] of [[0.6, 0.55], [0.48, 0.85], [0.36, 1.15]]) add(new THREE.TorusGeometry(r, 0.07, 8, 28), lam('#c8803a'), y).rotation.x = Math.PI / 2;
  add(new THREE.SphereGeometry(0.27, 16, 12), glow, 1.55);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2, pts = [[0.25, 1.55], [0.55, 1.75], [0.68, 1.42], [1.05, 1.5]].map(([r, y]) => new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    for (let k = 1; k < pts.length; k++) add(new THREE.TubeGeometry(new THREE.LineCurve3(pts[k - 1], pts[k]), 1, 0.035, 5), glow, 0);
  }
  return g;
}

/** The pictures of the research cards: a few plain solids each. */
function props() {
  const g = new THREE.Group(), mats = new Map();
  const mat = (c) => mats.get(c) ?? mats.set(c, new THREE.MeshLambertMaterial({ color: c })).get(c);
  const add = (geo, c, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, typeof c === 'string' ? mat(c) : c); o.position.set(x, y, z); g.add(o); return o; };
  const box = (w, h, d, c, x, y, z) => add(new THREE.BoxGeometry(w, h, d), c, x, y, z);
  const cyl = (rt, rb, h, c, x, y, z, n = 16) => add(new THREE.CylinderGeometry(rt, rb, h, n), c, x, y, z);
  return { g, add, box, cyl };
}
const barrel = (p, c, x, z, y = 0) => { p.cyl(0.36, 0.36, 0.95, c, x, y + 0.48, z); for (const h of [0.05, 0.32, 0.66, 0.93]) p.cyl(0.385, 0.385, 0.06, '#2b2b28', x, y + h, z); };
// seen from the camera at turn 0: it looks along -x, so width runs along z and the front is +x
const RESEARCH = {
  kevlar() {
    const p = props();
    p.box(0.42, 1.15, 1.1, '#4d5a3a', 0, 0.6, 0);
    for (const s of [-1, 1]) { p.box(0.38, 0.42, 0.24, '#4d5a3a', 0, 1.33, s * 0.36); p.box(0.44, 0.09, 0.27, '#2c3322', 0, 1.56, s * 0.36); }
    p.box(0.1, 0.6, 0.72, '#66754a', 0.24, 0.82, 0);
    for (const z of [-0.33, 0, 0.33]) { p.box(0.18, 0.34, 0.28, '#7d8a58', 0.3, 0.3, z); p.box(0.2, 0.08, 0.3, '#2c3322', 0.31, 0.46, z); }
    p.box(0.47, 0.12, 1.14, '#2c3322', 0, 0.07, 0);
    return p.g;
  },
  diy() {
    const p = props();
    p.box(1.0, 0.14, 1.9, '#8a5a30', 0, 0.5, 0);
    for (const z of [-0.82, 0.82]) p.box(0.8, 0.45, 0.12, '#5d3b1e', 0, 0.22, z);
    p.box(0.2, 0.17, 0.85, '#34373c', 0.2, 0.67, -0.25); // slide
    p.box(0.19, 0.11, 0.55, '#222428', 0.2, 0.56, -0.1);
    p.box(0.18, 0.46, 0.2, '#4a2f1a', 0.2, 0.83, 0.1).rotation.x = 0.35;
    p.box(0.1, 0.07, 0.8, '#b9bec4', -0.15, 0.6, 0.45).rotation.y = 0.5; // spanner
    p.add(new THREE.TorusGeometry(0.13, 0.05, 8, 18, 4.6), '#b9bec4', -0.33, 0.62, 0.82).rotation.x = Math.PI / 2;
    for (const [x, z] of [[0.3, 0.55], [0.12, 0.66], [0.34, 0.74]]) { p.cyl(0.05, 0.05, 0.22, '#d2a24a', x, 0.68, z); p.cyl(0.001, 0.05, 0.08, '#a8632c', x, 0.83, z); }
    return p.g;
  },
  napalm() {
    const p = props(), hot = new THREE.MeshBasicMaterial({ color: '#ff7a18' }), core = new THREE.MeshBasicMaterial({ color: '#ffd24a' });
    barrel(p, '#a8321f', 0, 0);
    p.box(0.02, 0.2, 0.4, '#f0c33c', 0.37, 0.5, 0);
    for (const [x, z, r, h] of [[0, 0, 0.3, 0.9], [0.1, -0.18, 0.17, 0.55], [-0.08, 0.2, 0.19, 0.65]]) p.cyl(0.001, r, h, hot, x, 0.95 + h / 2, z, 9);
    for (const [x, z, r, h] of [[0.2, 0.02, 0.15, 0.55], [0.18, 0.2, 0.08, 0.3]]) p.cyl(0.001, r, h, core, x, 0.95 + h / 2, z, 9);
    for (const [z, h] of [[-0.62, 0.45], [0.66, 0.6], [-0.85, 0.22]]) { p.cyl(0.001, 0.2, h, hot, 0.15, h / 2, z, 9); p.cyl(0.001, 0.1, h * 0.6, core, 0.3, h * 0.3, z, 9); }
    return p.g;
  },
  stim() {
    const p = props(), syr = new THREE.Group(), q = props();
    q.cyl(0.19, 0.19, 1.0, '#dfe8ea', 0, 0, 0); q.cyl(0.2, 0.2, 0.55, '#37c46a', 0, -0.2, 0);
    q.cyl(0.3, 0.3, 0.07, '#8d959c', 0, 0.53, 0); q.cyl(0.06, 0.06, 0.34, '#8d959c', 0, 0.72, 0); q.cyl(0.17, 0.17, 0.08, '#8d959c', 0, 0.9, 0);
    q.cyl(0.07, 0.12, 0.14, '#8d959c', 0, -0.57, 0); q.cyl(0.018, 0.018, 0.5, '#f2f5f7', 0, -0.88, 0);
    for (let i = 0; i < 4; i++) q.cyl(0.205, 0.205, 0.015, '#3a4146', 0, -0.35 + i * 0.22, 0);
    syr.add(q.g); syr.position.set(0.1, 1.0, -0.28); syr.rotation.x = 0.7; p.g.add(syr);
    p.cyl(0.26, 0.26, 0.6, '#c9822e', 0, 0.3, 0.55); p.cyl(0.28, 0.28, 0.14, '#efe6d2', 0, 0.67, 0.55); p.box(0.02, 0.26, 0.3, '#efe6d2', 0.26, 0.32, 0.55);
    for (const [x, z, c] of [[0.45, 0.1, '#e8e8e8'], [0.55, 0.38, '#d2463a'], [0.35, -0.12, '#e8e8e8']]) p.add(new THREE.CapsuleGeometry(0.07, 0.14, 4, 8), c, x, 0.07, z).rotation.x = Math.PI / 2;
    return p.g;
  },
  armor() {
    const p = props();
    p.box(0.3, 1.15, 1.85, '#5b6146', -0.1, 0.62, 0);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) {
      const y = 0.27 + i * 0.36, z = -0.66 + j * 0.44;
      p.box(0.16, 0.3, 0.38, (i + j) % 2 ? '#7b8361' : '#6e7656', 0.13, y, z);
      for (const dy of [-0.09, 0.09]) for (const dz of [-0.13, 0.13]) p.box(0.04, 0.04, 0.04, '#26281f', 0.23, y + dy, z + dz);
    }
    p.box(0.45, 0.12, 2.0, '#33362a', -0.08, 0.06, 0);
    return p.g;
  },
  combat() {
    const p = props();
    [[0.82, '#e9e2d0'], [0.64, '#b8362a'], [0.46, '#e9e2d0'], [0.28, '#b8362a'], [0.1, '#f0c33c']].forEach(([r, c], i) => { p.cyl(r, r, 0.08, c, i * 0.04, 1.1, 0, 32).rotation.z = Math.PI / 2; });
    for (const s of [-1, 1]) p.box(0.1, 1.2, 0.1, '#6b4523', -0.15, 0.55, s * 0.5).rotation.x = -s * 0.22;
    for (const [y, z] of [[1.3, 0.18], [0.95, -0.12], [1.12, 0.04]]) p.add(new THREE.SphereGeometry(0.045, 8, 6), '#141414', 0.22, y, z);
    return p.g;
  },
  fort2() {
    const p = props();
    for (const z of [-0.5, 0.5]) p.box(0.5, 0.55, 0.9, '#8a8982', 0, 0.28, z);
    p.box(0.5, 0.55, 0.9, '#74736c', 0, 0.83, 0);
    p.box(0.12, 0.8, 1.5, '#5d6066', 0.34, 1.1, 0);
    return p.g;
  },
  fort3() {
    const p = props();
    for (const z of [-0.55, 0.55]) { p.box(0.5, 0.55, 0.8, '#8f8e87', 0, 0.28, z); p.box(0.5, 0.55, 0.8, '#74736c', 0, 0.83, z); }
    p.box(0.12, 1, 1.7, '#5d6066', 0.34, 1.2, 0);
    p.box(1.3, 0.1, 1.5, '#4d5a3a', -0.1, 1.95, 0);
    for (const z of [-0.65, 0.65]) p.cyl(0.05, 0.05, 1.4, '#5d6066', -0.1, 1.25, z);
    return p.g;
  },
  warhead() { // a nuclear warhead on a small stand: a fat dark body, a yellow trefoil band and a red tip
    const p = props();
    p.box(1.1, 0.1, 0.8, '#2c3036', 0, 0.05, 0);
    p.cyl(0.38, 0.38, 0.9, '#4c5448', 0, 0.55, 0); p.cyl(0.05, 0.38, 0.45, '#b02a20', 0, 1.2, 0);
    p.cyl(0.4, 0.4, 0.14, '#e3c22a', 0, 0.55, 0);
    return p.g;
  },
  koks() { // a mirror with white lines, a rolled banknote and a small heap of powder
    const p = props();
    p.box(1.3, 0.05, 0.8, '#2c3036', 0, 0.03, 0); p.box(1.2, 0.02, 0.7, '#9fb4c0', 0, 0.07, 0);
    for (const z of [-0.2, 0, 0.2]) p.box(0.9, 0.025, 0.05, '#f4f6f8', -0.05, 0.1, z);
    p.cyl(0.05, 0.05, 0.5, '#4c9a56', 0.45, 0.3, 0.25);
    p.cyl(0.16, 0.34, 0.2, '#f4f6f8', -0.45, 0.17, -0.38);
    return p.g;
  },
  recruit() { // a recruiting poster on two posts: a star, a raised fist block and a row of small helmets
    const p = props();
    for (const z of [-0.6, 0.6]) p.cyl(0.05, 0.05, 1.5, '#6b5a3f', 0, 0.75, z);
    p.box(0.06, 0.95, 1.4, '#d8d1b8', 0, 1.05, 0); p.box(0.07, 0.3, 1.1, '#c0392b', 0, 1.35, 0); p.box(0.075, 0.12, 0.5, '#d8d1b8', 0, 1.35, 0);
    for (let i = 0; i < 4; i++) p.box(0.075, 0.14, 0.2, '#4d5a3a', 0, 0.8, -0.5 + i * 0.33);
    return p.g;
  },
  gazprom() { // share certificates, a rising line of bars and a pile of coins
    const p = props();
    for (const [x, h] of [[-0.55, 0.35], [-0.2, 0.6], [0.15, 0.95], [0.5, 1.35]]) p.box(0.24, h, 0.24, '#2f7fd0', x, h / 2, -0.35);
    p.box(1.1, 0.04, 0.8, '#e8e2cc', -0.15, 0.04, 0.45); p.box(0.8, 0.05, 0.1, '#2f7fd0', -0.15, 0.05, 0.2);
    for (const [x, z, n] of [[0.6, 0.45, 5], [0.45, 0.8, 3]]) for (let i = 0; i < n; i++) p.cyl(0.18, 0.18, 0.08, i % 2 ? '#d9a62e' : '#f0c33c', x, 0.05 + i * 0.1, z);
    return p.g;
  },
  opec() {
    const p = props();
    barrel(p, '#27282b', -0.25, -0.62); barrel(p, '#33353a', -0.3, 0.14); barrel(p, '#27282b', -0.25, -0.24, 0.98);
    for (const [x, z, n] of [[0.35, 0.45, 6], [0.3, 0.82, 4], [0.55, 0.7, 2]]) for (let i = 0; i < n; i++) p.cyl(0.19, 0.19, 0.08, i % 2 ? '#d9a62e' : '#f0c33c', x, 0.05 + i * 0.1, z);
    for (const h of [0.3, 0.6]) p.cyl(0.001, 0.09, 0.2, '#111214', 0.55, h - 0.2, -0.15);
    return p.g;
  },
};

/** Pictures of the cards without a unit: tactics and yard buildings. fit = how close the camera comes, turn = heading of the camera. */
const EXTRA = {
  strike: () => ({ o: fineJet(current.own), fit: 0.72, turn: 0.9 }),
  gunship: () => ({ o: buildPlane(teamShades(current.own).C), fit: 0.7, turn: 0.9 }),
  nuke: () => { const o = buildBomb(); o.rotation.z = 1.15; return { o, fit: 0.72, turn: 1.3 }; },
  emp: () => ({ o: buildEmp(), fit: 0.78, turn: 0.75 }),
  worker: () => ({ o: buildCardWorker(), fit: 0.62, turn: 0.75 }), // the jointed yard worker (yard-crew.js), no longer the block figure
};
for (const [k, make] of Object.entries(RESEARCH)) EXTRA['r_' + k] = () => ({ o: make(), fit: 0.74, turn: 0.28 });
let artFac = null; // faction of the pictured buildings (set by portrait)
for (const key of ['oil', 'chip', 'lab', 'sat', 'meth', 'fact', 'air', 'hq', 'silo']) EXTRA[key] = () => { const s = siteModel(key, artFac); return { o: s.root, fit: 0.62, turn: 0.75, site: s }; };

/** opts.w / opts.h: canvas size in css pixels (default the pop of a card); opts.stage: a stage on the end screen: soldiers look from side to side, the loop ends and frees the context once the canvas has left the page. */
export function createCardModel(opts = {}) {
  const W = opts.w ?? W0, H = opts.h ?? H0;
  const canvas = document.createElement('canvas');
  canvas.className = 'ct-model';
  canvas.style.cssText = `width:${W}px;height:${H}px;display:block`;
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  let sized = 'big';
  r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  r.setSize(W, H, false);
  const sc = new THREE.Scene();
  sc.add(new THREE.HemisphereLight('#cfeeff', '#1a2a3a', 1.2));
  const dl = new THREE.DirectionalLight('#ffffff', 2); dl.position.set(-3, 6, 4); sc.add(dl);
  const cam = new THREE.PerspectiveCamera(30, W / H, 0.01, 50);
  const cache = new Map();
  let cur = null, curK = '', curMoves = false, raf = 0, t0 = 0, dist = 1, look = new THREE.Vector3();

  const draw = (now) => {
    if (!cur) { raf = 0; return; }
    if (opts.stage && !canvas.isConnected) { cur = null; raf = 0; r.dispose(); r.forceContextLoss(); return; }
    const a = opts.stage ? 0.6 : ((now - t0) / 1000) * 0.7 + 0.6, e = 0.38; // on the end screen the camera stands still: the unit walks diagonally towards the viewer (Ben 19.12.2026), it does not turn
    cam.position.set(look.x + Math.cos(a) * Math.cos(e) * dist, look.y + Math.sin(e) * dist, look.z + Math.sin(a) * Math.cos(e) * dist);
    cam.lookAt(look);
    if (curMoves) for (const o of cur.men) { o.mv = 30; o.dist = ((now - t0) / 1000) * 30; } // the model walks on the spot
    cur.pose(now, opts.stage && curK === 'sol' ? 1.1 * Math.sin((now - t0) / 1250) : 0, opts.stage ? 1 : 0); // the soldier glances to the left and to the right while he walks
    r.render(sc, cam);
    raf = requestAnimationFrame(draw);
  };
  return {
    canvas,
    /** Shows the model of a card; returns false when the card has none (the canvas stays out of the pop). */
    show(key) {
      if (sized !== 'big') { if (sized === 'poster') r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.setSize(W, H, false); sized = 'big'; }
      const m = modelOf(key);
      if (!m) { this.hide(); return false; }
      if (cur) sc.remove(cur.group);
      cur = cache.get(key);
      if (!cur) { cur = cardUnit(m, 0.75); cache.set(key, cur); }
      sc.add(cur.group);
      curK = m.k;
      curMoves = !!(UNITS[m.k] && UNITS[m.k].s > 0);
      if (curMoves) for (const o of cur.men) { o.mv = 30; o.dist = 0; }
      cur.pose(performance.now()); // measure the model in its real pose (the biker sits and holds the blade; in the bare model he stands and the centre is off)
      cur.group.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(cur.group), size = box.getSize(new THREE.Vector3());
      box.getCenter(look);
      dist = (size.length() / 2) * 0.78 / Math.sin((cam.fov * Math.PI) / 360);
      if (!raf) { t0 = performance.now(); raf = requestAnimationFrame(draw); }
      return true;
    },
    /** A still picture of a card's model (transparent PNG data URL) for the card face; '' when the card has no model. */
    portrait(key, fac = null, level = 1) {
      artFac = fac;
      const x = EXTRA[key]?.(), m = x ? { k: '' } : modelOf(key);
      if (!m) return '';
      const o = x ? { group: x.o, men: [] } : cardUnit(m, 0.75, fac, level), view = new THREE.PerspectiveCamera(26, PW / PH, 0.01, 50), mid = new THREE.Vector3(), one = new THREE.Scene();
      one.add(new THREE.HemisphereLight('#fff1d6', '#4a3418', 1.6));
      const sun = new THREE.DirectionalLight('#ffffff', 2.4); sun.position.set(-3, 6, 4); one.add(sun, o.group);
      if (UNITS[m.k]?.s > 0) for (const u of o.men) { u.mv = 30; u.dist = 8; }
      if (!x) o.pose(1000);
      o.group.updateMatrixWorld(true);
      r.clippingPlanes = [];
      const box = new THREE.Box3().setFromObject(o.group), size = box.getSize(new THREE.Vector3()), fit = x ? x.fit : m.squad ? 0.66 : m.k === 'sol' ? 0.56 : 0.8, turn = x ? x.turn : 0.75;
      if (x?.site) { // only this site's pad of the whole base: clip the rest away and frame what is left
        const { at, half } = x.site;
        r.clippingPlanes = [[1, 0, at.x - half], [-1, 0, -at.x - half], [0, 1, at.z - half], [0, -1, -at.z - half]].map(([nx, nz, edge]) => new THREE.Plane(new THREE.Vector3(nx, 0, nz), -edge));
        box.min.set(at.x - half, at.y, at.z - half); box.max.set(at.x + half, at.y + half * (key === 'oil' || key === 'sat' ? 1.5 : 1), at.z + half);
        box.getSize(size);
      }
      // the model as large as it fits (Bene 22.12.2026): the distance is the smallest at which all eight corners of the box lie inside the picture, with a small margin;
      // the name lies over the lower fifth of the picture, so the model sits in the upper part
      box.getCenter(mid);
      if (m.k === 'sol') mid.y += size.y * 0.04;
      const up = x?.site ? 0.5 : 0.3, dirv = new THREE.Vector3(Math.cos(turn) * Math.cos(up), Math.sin(up), Math.sin(turn) * Math.cos(up)), fwd = dirv.clone().negate();
      const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize(), upv = new THREE.Vector3().crossVectors(right, fwd).normalize();
      const ty = Math.tan((view.fov * Math.PI) / 360), tx = ty * view.aspect, usable = 0.78, margin = 0.94; // usable: the share of the height above the name
      let d = 0;
      for (let i = 0; i < 8; i++) {
        const c = new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).sub(mid);
        const px = c.dot(right), py = c.dot(upv), pz = c.dot(dirv);
        d = Math.max(d, Math.abs(px) / (tx * margin) + pz, Math.abs(py) / (ty * usable * margin) + pz);
      }
      view.position.copy(mid).addScaledVector(dirv, d);
      mid.addScaledVector(upv, -2 * d * ty * (0.5 - usable / 2));
      view.lookAt(mid);
      if (sized !== 'card') { if (sized === 'poster') r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.setSize(PW, PH, false); sized = 'card'; } // resized only when the kind changes: a resize of the big canvas back and forth cost 60 to 130 ms for every picture
      r.render(one, view);
      const url = canvas.toDataURL('image/png'); // same task as the draw: the buffer is still there
      r.clippingPlanes = [];
      return url;
    },
    /** The picture over the whole face of a card in the units overview (Bene 21.12.2026): the model very large, low and from a slanting front, in an action pose
     *  (soldiers aim and fire, vehicles with the turret turned and the gun just kicked back, helicopters banking), lit from the front with a coloured rim light
     *  from behind. The lower third stays calm: the name and the numbers lie over it. Transparent PNG; '' when the card has no model. */
    poster(key, color = '#8fb8d8') {
      const m = modelOf(key);
      if (!m) return '';
      const o = cardUnit(m, 0.7), one = new THREE.Scene(), view = new THREE.PerspectiveCamera(32, POW / POH, 0.01, 80);
      const h = [...key].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7), sgn = h & 1 ? 1 : -1, var1 = ((h >> 3) % 100) / 100; // a fixed look for every card: which side, a little different each
      const soldier = m.k === 'sol', air = ['dro', 'dhe', 'vos', 'hal'].includes(m.k), plane = m.k === 'bmb', fort = MANNED.has(m.k) || m.k === 'mor' || m.k === 'tun' || m.k === 'tux';
      const turn = sgn * ((soldier ? 0.5 : 1.0) + 0.2 * var1), el = air || plane ? -0.05 : soldier ? 0.04 : 0.1;
      one.add(new THREE.HemisphereLight('#fff1d6', '#3a2c1c', 1.25));
      const key1 = new THREE.DirectionalLight('#fff4e0', 2.6); key1.position.set(Math.cos(turn - sgn * 0.9) * 5, 4, Math.sin(turn - sgn * 0.9) * 5); one.add(key1);
      const rim = new THREE.DirectionalLight(color, 2.4); rim.position.set(-Math.cos(turn) * 5 + Math.sin(turn) * 2 * sgn, 3.5, -Math.sin(turn) * 5 - Math.cos(turn) * 2 * sgn); one.add(rim); // the rim light in the colour of the faction: the outline stands out of the dark
      one.add(o.group);
      if (UNITS[m.k]?.s > 0) for (const u of o.men) { u.mv = air ? 100 : soldier ? 0 : 55; u.dist = 40 + 30 * var1; u.acc = air ? 0 : 160; u.yr = air ? sgn * 1.4 : sgn * 0.8; } // wheels turned, the nose up a little, the lean into a bend
      const ex = soldier ? { tg: 1, rc: 0.35 } : air ? { rc: 0.2 } : fort ? { rc: 0.25, ta: -sgn * 0.3 } : { rc: 0.16, ta: -sgn * 0.42 }; // the gun a little to the side of the line of travel
      for (let i = 0; i < 40; i++) o.pose(1000 + 400 * var1 + i * 40, 0, 0, ex); // the pose is eased in over several frames (aiming, lean): let it settle
      o.group.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(o.group), mid = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
      const dir = new THREE.Vector3(Math.cos(turn) * Math.cos(el), Math.sin(el), Math.sin(turn) * Math.cos(el)), fwd = dir.clone().negate();
      const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize(), upv = new THREE.Vector3().crossVectors(right, fwd).normalize();
      const ty = Math.tan((view.fov * Math.PI) / 360), tx = ty * view.aspect;
      let dx = 0, dy = 0; // the distance at which the box fills the width (it may run over the edge a little: wide machines) and the upper part of the height
      for (let i = 0; i < 8; i++) {
        const c = new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).sub(mid);
        const x = c.dot(right), y = c.dot(upv), z = c.dot(dir);
        dx = Math.max(dx, Math.abs(x) / tx + z); dy = Math.max(dy, Math.abs(y) / (ty * 1.0) + z);
      }
      const d = Math.max(dy, dx / (soldier ? 1.15 : air || plane ? 1.1 : 0.95)); // the height decides; only wide machines may leave the picture sideways
      const vis = 2 * d * ty, target = mid.clone().addScaledVector(upv, -vis * 0.1); // the unit stands a little above the middle: below it the writing
      view.position.copy(mid).addScaledVector(dir, d); view.lookAt(target);
      // a soft ground shadow under the feet
      const sh = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false }));
      sh.rotation.x = -Math.PI / 2; sh.position.set(mid.x, box.min.y + 0.01, mid.z); sh.scale.setScalar(Math.max(size.x, size.z) * (air || plane ? 0.0 : 0.8)); one.add(sh);
      if (sized !== 'poster') { r.setPixelRatio(1.5); r.setSize(POW, POH, false); sized = 'poster'; }
      r.clippingPlanes = [];
      r.render(one, view);
      const url = canvas.toDataURL('image/png');
      sh.geometry.dispose(); sh.material.dispose();
      return url;
    },
    hide() { if (cur) sc.remove(cur.group); cur = null; if (raf) cancelAnimationFrame(raf); raf = 0; },
  };
}

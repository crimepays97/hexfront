// card-model.js - the small turning 3D model of a unit inside the hover pop of its card (one canvas, one WebGL context for all cards).
// The model is the same one the field uses (models3d.js buildUnit). Cards without a unit (air strike, buildings) get no model.
import * as THREE from 'three';
import { UNITS, WEAPONS } from './sim.js';
import { buildUnit, buildWorker, poseUnit, siteModel, WS } from './models3d.js';
import { fineJet } from './strike-fx.js';
import { buildPlane } from './gunship-fx.js';
import { buildBomb } from './nuke-fx.js';
import { current, teamShades } from './colors.js';

const W = 220, H = 118; // css pixels of the canvas
const PW = 138, PH = 86; // a card picture: the shape of the picture area of a card

/** Which model a card shows: a soldier with this weapon, or the machine itself; null = none. */
export function modelOf(key) {
  if (key === 'rek') return { k: 'sol', w: 'rek0' }; // the squad: one recruit in the picture
  if (WEAPONS[key]) return { k: 'sol', w: key };
  if (UNITS[key]) return { k: key, w: '' };
  return null;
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

/** Pictures of the cards without a unit: tactics and yard buildings. fit = how close the camera comes, turn = heading of the camera. */
const EXTRA = {
  strike: () => ({ o: fineJet(current.own), fit: 0.72, turn: 0.9 }),
  gunship: () => ({ o: buildPlane(teamShades(current.own).T), fit: 0.7, turn: 0.9 }),
  nuke: () => { const o = buildBomb(); o.rotation.z = 1.15; return { o, fit: 0.72, turn: 1.3 }; },
  emp: () => ({ o: buildEmp(), fit: 0.78, turn: 0.75 }),
  worker: () => ({ o: buildWorker(), fit: 0.66, turn: 0.75 }),
};
for (const key of ['oil', 'chip', 'lab', 'sat']) EXTRA[key] = () => { const s = siteModel(key); return { o: s.root, fit: 0.62, turn: 0.75, site: s }; };

export function createCardModel() {
  const canvas = document.createElement('canvas');
  canvas.className = 'ct-model';
  canvas.style.cssText = `width:${W}px;height:${H}px;display:block`;
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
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
    const a = ((now - t0) / 1000) * 0.7 + 0.6, e = 0.38;
    cam.position.set(look.x + Math.cos(a) * Math.cos(e) * dist, look.y + Math.sin(e) * dist, look.z + Math.sin(a) * Math.cos(e) * dist);
    cam.lookAt(look);
    if (curMoves) { cur.mv = 30; cur.dist = ((now - t0) / 1000) * 30; } // the model walks on the spot
    poseUnit(cur, { t: curK, ang: 0, ta: 0, rc: 0 }, now);
    r.render(sc, cam);
    raf = requestAnimationFrame(draw);
  };
  return {
    canvas,
    /** Shows the model of a card; returns false when the card has none (the canvas stays out of the pop). */
    show(key) {
      const m = modelOf(key);
      if (!m) { this.hide(); return false; }
      if (cur) sc.remove(cur.group);
      cur = cache.get(key);
      if (!cur) { cur = buildUnit(m.k, false, false, true, m.w); cache.set(key, cur); }
      sc.add(cur.group);
      curK = m.k;
      curMoves = !!(UNITS[m.k] && UNITS[m.k].s > 0);
      if (curMoves) { cur.mv = 30; cur.dist = 0; }
      poseUnit(cur, { t: curK, ang: 0, ta: 0, rc: 0 }, performance.now()); // measure the model in its real pose (the biker sits and holds the blade; in the bare model he stands and the centre is off)
      cur.group.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(cur.group), size = box.getSize(new THREE.Vector3());
      box.getCenter(look);
      dist = (size.length() / 2) * 0.78 / Math.sin((cam.fov * Math.PI) / 360);
      if (!raf) { t0 = performance.now(); raf = requestAnimationFrame(draw); }
      return true;
    },
    /** A still picture of a card's model (transparent PNG data URL) for the card face; '' when the card has no model. */
    portrait(key) {
      const x = EXTRA[key]?.(), m = x ? { k: '' } : modelOf(key);
      if (!m) return '';
      const o = x ? { group: x.o } : buildUnit(m.k, false, false, true, m.w), view = new THREE.PerspectiveCamera(26, PW / PH, 0.01, 50), mid = new THREE.Vector3(), one = new THREE.Scene();
      one.add(new THREE.HemisphereLight('#fff1d6', '#4a3418', 1.6));
      const sun = new THREE.DirectionalLight('#ffffff', 2.4); sun.position.set(-3, 6, 4); one.add(sun, o.group);
      if (UNITS[m.k]?.s > 0) { o.mv = 30; o.dist = 8; }
      if (!x) poseUnit(o, { t: m.k, ang: 0, ta: 0, rc: 0 }, 1000);
      o.group.updateMatrixWorld(true);
      r.clippingPlanes = [];
      const box = new THREE.Box3().setFromObject(o.group), size = box.getSize(new THREE.Vector3()), fit = x ? x.fit : m.k === 'sol' ? 0.56 : 0.8, turn = x ? x.turn : 0.75;
      if (x?.site) { // only this site's pad of the whole base: clip the rest away and frame what is left
        const { at, half } = x.site;
        r.clippingPlanes = [[1, 0, at.x - half], [-1, 0, -at.x - half], [0, 1, at.z - half], [0, -1, -at.z - half]].map(([nx, nz, edge]) => new THREE.Plane(new THREE.Vector3(nx, 0, nz), -edge));
        box.min.set(at.x - half, at.y, at.z - half); box.max.set(at.x + half, at.y + half * (key === 'oil' || key === 'sat' ? 1.5 : 1), at.z + half);
        box.getSize(size);
      }
      const d = ((size.length() / 2) * fit) / Math.sin((view.fov * Math.PI) / 360); // soldiers closer: head, torso and weapon
      box.getCenter(mid);
      if (m.k === 'sol') mid.y += size.y * 0.14;
      const up = x?.site ? 0.5 : 0.3;
      view.position.set(mid.x + Math.cos(turn) * Math.cos(up) * d, mid.y + Math.sin(up) * d, mid.z + Math.sin(turn) * Math.cos(up) * d);
      view.lookAt(mid);
      r.setSize(PW, PH, false);
      r.render(one, view);
      const url = canvas.toDataURL('image/png'); // same task as the draw: the buffer is still there
      r.setSize(W, H, false);
      r.clippingPlanes = [];
      return url;
    },
    hide() { if (cur) sc.remove(cur.group); cur = null; if (raf) cancelAnimationFrame(raf); raf = 0; },
  };
}

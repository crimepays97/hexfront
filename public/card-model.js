// card-model.js - the small turning 3D model of a unit inside the hover pop of its card (one canvas, one WebGL context for all cards).
// The model is the same one the field uses (models3d.js buildUnit). Cards without a unit (air strike, buildings) get no model.
import * as THREE from 'three';
import { UNITS, WEAPONS } from './sim.js';
import { buildUnit, poseUnit } from './models3d.js';

const W = 220, H = 118; // css pixels of the canvas
const PW = 138, PH = 86; // a card picture: the shape of the picture area of a card

/** Which model a card shows: a soldier with this weapon, or the machine itself; null = none. */
export function modelOf(key) {
  if (key === 'rek') return { k: 'sol', w: 'rek0' }; // the squad: one recruit in the picture
  if (WEAPONS[key]) return { k: 'sol', w: key };
  if (UNITS[key]) return { k: key, w: '' };
  return null;
}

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
      const m = modelOf(key);
      if (!m) return '';
      const o = buildUnit(m.k, false, false, true, m.w), view = new THREE.PerspectiveCamera(26, PW / PH, 0.01, 50), mid = new THREE.Vector3(), one = new THREE.Scene();
      one.add(new THREE.HemisphereLight('#fff1d6', '#4a3418', 1.6));
      const sun = new THREE.DirectionalLight('#ffffff', 2.4); sun.position.set(-3, 6, 4); one.add(sun, o.group);
      if (UNITS[m.k]?.s > 0) { o.mv = 30; o.dist = 8; }
      poseUnit(o, { t: m.k, ang: 0, ta: 0, rc: 0 }, 1000);
      o.group.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(o.group), size = box.getSize(new THREE.Vector3()), d = ((size.length() / 2) * (m.k === 'sol' ? 0.56 : 0.8)) / Math.sin((view.fov * Math.PI) / 360); // soldiers closer: head, torso and weapon
      box.getCenter(mid);
      if (m.k === 'sol') mid.y += size.y * 0.14;
      view.position.set(mid.x + Math.cos(0.75) * Math.cos(0.3) * d, mid.y + Math.sin(0.3) * d, mid.z + Math.sin(0.75) * Math.cos(0.3) * d);
      view.lookAt(mid);
      r.setSize(PW, PH, false);
      r.render(one, view);
      const url = canvas.toDataURL('image/png'); // same task as the draw: the buffer is still there
      r.setSize(W, H, false);
      return url;
    },
    hide() { if (cur) sc.remove(cur.group); cur = null; if (raf) cancelAnimationFrame(raf); raf = 0; },
  };
}

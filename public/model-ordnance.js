// model-ordnance.js - the shapes of rockets, missiles and bombs as they fly (Bene 23.12.2026): a turned body with an ogive nose, bands,
// tail fins, fuses and a nozzle, merged into one geometry with a colour per vertex. It lies along +x, its middle at the origin, in units
// of its own (the user scales it).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

function paint(geo, col) {
  const g = geo.index ? geo.toNonIndexed() : geo, c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g;
}
/** A turned piece along x: profile [[x, radius], ...] from back to front. */
export function turned(profile, col, seg = 20) {
  const g = new THREE.LatheGeometry(profile.map(([x, r]) => new THREE.Vector2(Math.max(0, r), x)), seg);
  g.rotateZ(-Math.PI / 2);
  return paint(g, col);
}
/** n thin fins round the tail: from x0 to x1 at the root (radius r), swept out to the span; turned by `at`. */
export function fins(x0, x1, r, span, col, n = 4, at = Math.PI / 4, th = 0.45, sweep = 0.45) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const s = new THREE.Shape([new THREE.Vector2(x0, r * 0.8), new THREE.Vector2(x1, r * 0.8), new THREE.Vector2(x1 - (x1 - x0) * sweep, span), new THREE.Vector2(x0 - (x1 - x0) * 0.1, span)]);
    const g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: false });
    g.translate(0, 0, -th / 2); g.rotateX(at + (i * Math.PI * 2) / n);
    out.push(paint(g, col));
  }
  return out;
}
export const merged = (list) => mergeGeometries(list.flat(), false);

/** A salvo rocket (Babushka, pods): body 26 long with an ogive nose out to x = 22, fins at the tail, a nozzle. Radius 3.2. */
export function salvoRocket(body = '#b9bdba', nose = '#8c9294', band = '#8a2f22') {
  return merged([
    turned([[-13, 0.1], [-13, 2.5], [-11.4, 3.1], [-10, 3.2], [13, 3.2]], body),
    turned([[13, 3.25], [15.5, 3.1], [18, 2.55], [20, 1.7], [21.4, 0.8], [22, 0.05]], nose),
    turned([[21, 1.0], [23, 0.5], [24, 0.05]], '#54585a', 10), // the fuse
    turned([[8, 3.3], [9.4, 3.3]], band), turned([[-5, 3.3], [-4.4, 3.3]], '#4a4e50'), turned([[1, 3.3], [1.4, 3.3]], '#4a4e50'),
    turned([[-15.4, 2.3], [-13, 1.5], [-13, 0.1]], '#2b2d2f', 14), // nozzle
    fins(-13.6, -5, 3.1, 7.2, '#8c9294'),
    turned([[-12.6, 3.45], [-11.8, 3.45]], '#54585a'), turned([[-6.2, 3.4], [-5.6, 3.4]], '#54585a'),
  ]);
}
/** The ballistic missile of the K2-Volga, same length frame: a long nose cone, four small fins with their struts, raceway and markings. */
export function ballisticMissile(body = '#525c44', nose = '#69745a', tip = '#d9b72f') {
  return merged([
    turned([[-13, 0.1], [-13, 3.0], [-12, 3.25], [12, 3.2]], body, 24),
    turned([[12, 3.2], [15, 2.8], [18, 2.1], [21, 1.15], [22.4, 0.5]], nose, 24),
    turned([[22.4, 0.5], [23.6, 0.05]], tip, 12),
    ...[-9.5, -2, 6, 11.6].map((x) => turned([[x, 3.34], [x + 0.35, 3.34]], '#2e3426', 24)),
    turned([[-6.5, 3.32], [-5.2, 3.32]], '#c23a2a', 24), turned([[8, 3.3], [8.6, 3.3]], '#d9d6c8', 24),
    turned([[-16.4, 2.4], [-15, 1.9], [-13, 1.4], [-13, 0.1]], '#26282a', 18),
    fins(-13.4, -7.6, 3.1, 6.4, '#465038', 4, 0, 0.4, 0.4),
    paint(new THREE.BoxGeometry(17, 0.55, 0.9).translate(1.5, 3.3, 0), '#3a422f'),
  ]);
}
/** A free-fall bomb (Bene 23.12.2026: slim, not like a cartoon), after a low-drag general purpose bomb: a long thin body with a pointed ogive
 *  nose and fuse, a tapering tail cone and four flat fins. Length 40, radius 2.5; drab, one thin dull band behind the nose, two lugs. */
export function ironBomb(body = '#41463a', band = '#a8904a', finCol = '#393e33') {
  return merged([
    turned([[-20, 0.1], [-20, 0.7], [-16, 0.95], [-11, 1.75], [-6, 2.35], [-1, 2.5], [6, 2.5], [10, 2.25], [14, 1.7], [17, 1.0], [18.4, 0.55]], body, 24),
    turned([[18.4, 0.55], [19.4, 0.45], [20, 0.05]], '#6c7072', 10), // the fuse
    turned([[9.2, 2.38], [9.8, 2.32]], band, 24),
    turned([[-5.6, 2.42], [-5.2, 2.45]], '#2c3028', 24), turned([[2, 2.53], [2.3, 2.53]], '#2c3028', 24), // welded joints
    ...fins(-20.4, -11.5, 1.4, 4.2, finCol, 4, Math.PI / 4, 0.28, 0.5),
    ...[-2.6, 4.2].map((x) => paint(new THREE.TorusGeometry(0.55, 0.16, 6, 12).translate(x, 2.75, 0), '#232527')), // the lugs
  ]);
}

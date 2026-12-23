// model-gunship.js - the gunship of the tactical strike, after the AC-130 (Bene 23.12.2026): the fat transport fuselage with its black radome,
// the high straight wing with four turboprops and their drop tanks, the tall fin, the gear fairings, sensor turrets, and on the left side the
// three guns (rotary cannon, 40 mm, 105 mm howitzer). Flat grey; the team colour only on the wing tips, the fin and a band.
// Field units: x forward, y sideways (the left side is -y, the guns), z height. buildGunship(color) returns a group; userData.props turn.
import * as THREE from 'three';
import { parts } from './model-parts.js';
import { mat, WS } from './models3d.js';

const GREY = '#69727a', GREY_D = '#525a62', BELLY = '#7c848b', DARK = '#22272c', BLACK = '#141618', GLASS = '#1c2d3a', METAL = '#8b9298', SEAM = '#4a5158';
const N = 20; // points round the fuselage
// cross-sections of the fuselage, front to back: [x, half width, belly, top]
const FUS = [[68, 1.2, -3.6, -1.4], [65, 5.4, -7.4, 2.6], [59, 9.4, -10.6, 7.2], [50, 12.4, -12.4, 11.2], [38, 13.2, -13, 13], [-26, 13.2, -13, 13], [-40, 12, -9.6, 13.2], [-56, 8.6, -1.6, 13.4], [-70, 4.8, 5.4, 13.4], [-84, 1.2, 10.4, 12.8]];
const at = (s, a, lift = 0) => { const [x, w, zb, zt] = s, zc = (zb + zt) / 2, h = (zt - zb) / 2, c = Math.cos(a), sn = Math.sin(a); return [x, (w + lift) * Math.sign(c) * Math.abs(c) ** 0.85, zc + (h + lift) * Math.sign(sn) * Math.abs(sn) ** 0.85]; };
const section = (x) => { let i = 0; while (i < FUS.length - 2 && x < FUS[i + 1][0]) i++; const a = FUS[i], b = FUS[i + 1], t = Math.max(0, Math.min(1, (a[0] - x) / (a[0] - b[0]))); return [x, ...[1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * t)]; };
const rad = (d) => (d * Math.PI) / 180;
/** A thin plate lying on the fuselage between x0 and x1 and the angles a0..a1 (degrees; 0 = right side, 90 = top). */
function plate(p, x0, x1, a0, a1, col, lift = 0.25) {
  const pts = [];
  for (const x of [x0, x1]) for (const a of [a0, (a0 + a1) / 2, a1]) pts.push(at(section(x), rad(a), lift), at(section(x), rad(a), -0.3));
  p.hull(pts, col);
}
/** A round porthole or hub on the side s of the fuselage. */
const port = (p, x, s, z, r, col) => { const y = section(x)[1] * 0.99; p.tube([x, s * (y - 0.6), z], [x, s * (y + 0.35), z], r, r * 0.9, col, 10); };

function airframe(p, C) {
  for (let i = 0; i + 1 < FUS.length; i++) { // the skin in strips, a little darker on top
    const col = (a) => (i < 2 ? BLACK : a > 200 && a < 340 ? BELLY : a > 30 && a < 150 ? GREY_D : GREY);
    for (let k = 0; k < N; k++) {
      const a0 = (k / N) * 360, a1 = ((k + 1) / N) * 360, pts = [];
      for (const s of [FUS[i], FUS[i + 1]]) pts.push(at(s, rad(a0)), at(s, rad(a1)), at(s, rad(a0), -1), at(s, rad(a1), -1));
      p.hull(pts, col((a0 + a1) / 2));
    }
  }
  for (const x of [50, 38, 24, 8, -10, -26, -40]) for (let k = 0; k < N; k++) plate(p, x - 0.22, x + 0.22, (k / N) * 360, ((k + 1) / N) * 360, SEAM, 0.12);
  // the flight deck: a ring of panes under a dark eyebrow, chin windows
  for (const [a0, a1] of [[14, 36], [39, 62], [65, 89], [91, 115], [118, 141], [144, 166]]) plate(p, 51.5, 57.5, a0, a1, GLASS, 0.45);
  for (const [a0, a1] of [[24, 56], [124, 156]]) plate(p, 45.5, 50, a0, a1, GLASS, 0.35);
  plate(p, 50.2, 51, 12, 168, DARK, 0.6);
  for (const s of [-1, 1]) {
    plate(p, 57, 61, s > 0 ? 330 : 196, s > 0 ? 344 : 210, GLASS, 0.3);
    for (const x of [30, 18, 2, -14]) port(p, x, s, 3.4, 1.5, GLASS);
    port(p, 42, s, -1, 2.2, DARK);
    // the fairing of the main gear with its vents
    p.hull([[24, s * 10, -12.6], [20, s * 17.4, -11.6], [-14, s * 17.6, -11.6], [-22, s * 10, -12.4], [22, s * 11, -3.4], [16, s * 16.6, -5.4], [-12, s * 16.8, -5.4], [-19, s * 11, -3.6]], GREY);
    for (const x of [9, 5, -3, -7]) p.box(x, s * 17.3, 1.8, 0.4, -10, 3, DARK);
    p.box(-33, s * 11.6, 9, 0.5, 2, 6.4, SEAM); // the side door
  }
  // sensor turrets and antennas
  for (const [x, y, z, r] of [[47, 0, -14.6, 3.6], [22, -9, -13.6, 2.8]]) {
    p.tube([x, y, z + r], [x, y, z + r + 2], r * 0.8, r * 0.8, GREY_D, 12);
    p.tube([x, y, z - r * 0.7], [x, y, z], r * 0.62, r, DARK, 14); p.tube([x, y, z], [x, y, z + r], r, r * 0.8, DARK, 14);
    p.tube([x + r * 0.7, y, z], [x + r * 1.02, y, z], r * 0.42, r * 0.42, '#3b6a86', 10);
  }
  for (const [x, h] of [[40, 5], [22, 3.6], [-22, 4.4], [-38, 3.4]]) p.hull([[x + 1.6, 0, 12.8], [x - 1.8, 0, 12.8], [x - 1.4, 0, 12.8 + h], [x - 2.6, 0, 12.8 + h], [x, 0.3, 12.8], [x, -0.3, 12.8]], METAL);
  p.tube([64, -4, 0], [73, -4, 0], 0.35, 0.18, METAL, 6); // pitot

  // ---- the guns, all out of the left side (-y), barrels a little down ----
  const frame = (x, z, L, H) => p.box(x, -13.1, L, 0.7, z - H / 2, H, BLACK);
  frame(27, -4, 8, 6); // rotary cannon
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; p.tube([27 + Math.cos(a) * 1.1, -13, -4 + Math.sin(a) * 1.1], [27 + Math.cos(a) * 1.1, -23, -5.6 + Math.sin(a) * 1.1], 0.36, 0.36, DARK, 6); }
  for (const y of [-16.5, -21.6]) p.tube([27, y, -4 - (-y - 13) * 0.16], [27, y - 0.7, -4 - (-y - 12.3) * 0.16], 1.75, 1.75, METAL, 12);
  frame(-14, -4, 9, 7); // 40 mm
  p.tube([-14, -13, -4], [-14, -18, -4.8], 2.3, 2, GREY_D, 14); p.tube([-14, -18, -4.8], [-14, -27, -6.2], 1.05, 0.9, DARK, 12); p.tube([-14, -26.2, -6.08], [-14, -28.4, -6.42], 1.5, 1.5, BLACK, 12);
  frame(-27, -3, 11, 9); // 105 mm howitzer
  p.tube([-27, -13, -3], [-27, -19, -3.9], 3.6, 3.2, GREY_D, 16); p.tube([-27, -19, -3.9], [-27, -27, -5.1], 2.1, 1.9, DARK, 14); p.tube([-27, -26.5, -5.02], [-27, -30, -5.55], 2.9, 2.9, BLACK, 14);
  for (const x of [-30.6, -23.4]) p.tube([x, -13, -1.4], [x + (x < -27 ? 1.4 : -1.4), -20, -3], 0.7, 0.7, METAL, 8); // recoil cylinders

  // ---- the wing on top of the fuselage, with the fairing over it ----
  p.hull([[20, -8, 12], [20, 8, 12], [-14, -8, 12], [-14, 8, 12], [14, -5, 17.2], [14, 5, 17.2], [-8, -5, 17], [-8, 5, 17]], GREY_D);
  for (const s of [-1, 1]) {
    const wing = (y, x0, x1, z, t) => [[x0, s * y, z + t * 0.2], [x0 - 2.4, s * y, z + t], [x0 - 2.4, s * y, z - t * 0.55], [x1 + 4, s * y, z + t * 0.55], [x1, s * y, z], [x1 + 4, s * y, z - t * 0.3]];
    p.hull([...wing(0, 16, -12, 14.4, 2.6), ...wing(36, 15.4, -10.6, 14.8, 2.3)], GREY);
    p.hull([...wing(36, 15.4, -10.6, 14.8, 2.3), ...wing(80, 10.6, -6.4, 16.6, 1.4)], GREY);
    p.hull([...wing(80, 10.6, -6.4, 16.6, 1.4), ...wing(95, 8, -4.6, 17.2, 0.9)], C); // tip in the colour of the side
    for (const [y0, y1] of [[10, 34], [38, 62], [64, 92]]) p.hull([[-6.6, s * y0, 16], [-6.6, s * y1, 16.6], [-7.2, s * y0, 16], [-7.2, s * y1, 16.6], [-6.6, s * y0, 16.6], [-6.6, s * y1, 17.2]], SEAM); // flap and aileron gaps
    p.box(9, s * 95.4, 2.6, 1, 16.6, 1.2, s < 0 ? '#c33' : '#2a9a4a'); // navigation lights
    // engines
    for (const y of [27, 52]) {
      const z = 11.8 + (y > 40 ? 1 : 0);
      p.tube([26, s * y, z], [31, s * y, z], 4.6, 3.6, GREY_D, 16); p.tube([6, s * y, z], [26, s * y, z], 4.8, 4.6, GREY, 16); p.tube([-8, s * y, z + 1], [6, s * y, z], 2.6, 4.8, GREY, 16);
      p.tube([31, s * y, z], [31.8, s * y, z], 3.6, 3.4, METAL, 16); // the lip behind the spinner
      p.box(28, s * y, 5, 3.6, z - 6.2, 2.2, DARK); // the oil cooler scoop under the chin
      p.tube([-7, s * y, z - 1.2], [-11, s * y, z - 1.4], 2, 1.7, BLACK, 12); // exhaust
      p.hull([[10, s * (y - 1.4), 15.4], [10, s * (y + 1.4), 15.4], [-6, s * (y - 1), 15.6], [-6, s * (y + 1), 15.6], [2, s * y, 16.8]], GREY);
    }
    // drop tank between the engines, on its pylon
    p.hull([[6, s * 39, 12.6], [6, s * 41, 12.6], [-6, s * 39, 12.6], [-6, s * 41, 12.6], [4, s * 39.4, 6], [4, s * 40.6, 6], [-4, s * 39.4, 6], [-4, s * 40.6, 6]], GREY_D);
    p.tube([14, s * 40, 3], [24, s * 40, 3], 3.6, 0.8, BELLY, 14); p.tube([-10, s * 40, 3], [14, s * 40, 3], 3.6, 3.6, BELLY, 14); p.tube([-20, s * 40, 3], [-10, s * 40, 3], 1, 3.6, BELLY, 14);
    for (const [dy, dz] of [[3.4, 0], [-3.4, 0], [0, -3.4]]) p.hull([[-13, s * 40 + dy * 0.6, 3 + dz * 0.6], [-19, s * 40 + dy * 0.6, 3 + dz * 0.6], [-17, s * 40 + dy * 1.6, 3 + dz * 1.6], [-20, s * 40 + dy * 1.6, 3 + dz * 1.6], [-16, s * 40 + dy * 0.6 + 0.2, 3 + dz * 0.6 + 0.2]], GREY_D);
    // flare dispensers
    p.box(-24, s * 13.3, 6, 0.8, -6, 2.6, DARK);
    // tailplane, high on the upswept tail
    p.hull([[-60, s * 3, 10.6], [-60, s * 3, 13], [-80, s * 3, 11.2], [-80, s * 3, 12.4], [-69, s * 38, 11.6], [-69, s * 38, 12.8], [-81, s * 38, 12], [-81, s * 38, 12.4]], GREY);
    p.hull([[-69, s * 38, 11.6], [-69, s * 38, 12.8], [-81, s * 38, 12], [-81, s * 38, 12.4], [-73, s * 43, 12.2], [-81, s * 43, 12.2], [-77, s * 43, 12.8]], C);
  }
  // fin with its long fillet, and the band of the side
  const fin = (z, x0, x1, t) => [[x0, 0, z], [x0 - 3, -t, z], [x0 - 3, t, z], [x1 + 4, -t * 0.7, z], [x1 + 4, t * 0.7, z], [x1, 0, z]];
  p.hull([[-30, -0.8, 13], [-30, 0.8, 13], [-56, -1.2, 13], [-56, 1.2, 13], [-58, -0.9, 21], [-58, 0.9, 21]], GREY_D);
  p.hull([...fin(12, -52, -81, 2.4), ...fin(38, -66, -85, 1.5)], GREY);
  p.hull([...fin(38, -66, -85, 1.5), ...fin(46, -70.5, -86.2, 1.1)], C);
  p.hull([...fin(46, -70.5, -86.2, 1.1), ...fin(49.5, -76, -86, 0.6)], GREY_D);
  p.tube([-80, 0, 50], [-86, 0, 50], 0.9, 0.9, DARK, 8);
  p.tube([-84, 0, 11.6], [-86.5, 0, 11.6], 0.8, 0.8, '#d8d8d0', 8); // tail light
  for (const s of [-1, 1]) plate(p, 33, 36.5, s > 0 ? -40 : 140, s > 0 ? 40 : 220, C, 0.35); // band round the sides
}

const vmat = (col) => mat(col);
let GEO = null; // body per team colour, one blade set for all
const bodies = new Map();
function geometryOf(draw) { const tmp = new THREE.Group(), p = parts(WS); draw(p); p.flush(tmp, vmat); return tmp.children[0].geometry; }

export function buildGunship(color) {
  const g = new THREE.Group(), key = String(color);
  if (!bodies.has(key)) bodies.set(key, geometryOf((p) => airframe(p, color)));
  g.add(new THREE.Mesh(bodies.get(key), mat('vc')));
  GEO = GEO || geometryOf((p) => { // one propeller round its hub: four blades with yellow tips and the spinner
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.35, c = Math.cos(a), s = Math.sin(a), pt = (r, w, x) => [x, c * r - s * w, s * r + c * w];
      p.hull([pt(2, -0.9, 0.5), pt(2, 0.9, -0.5), pt(9, -1.7, 0.45), pt(9, 1.7, -0.45), pt(15.4, -1.2, 0.3), pt(15.4, 1.2, -0.3)], DARK);
      p.hull([pt(15.4, -1.2, 0.3), pt(15.4, 1.2, -0.3), pt(17, -0.7, 0.2), pt(17, 0.7, -0.2)], '#d7b32e');
    }
    p.tube([-0.8, 0, 0], [3, 0, 0], 2.7, 2.2, METAL, 14); p.tube([3, 0, 0], [6, 0, 0], 2.2, 0.3, METAL, 14);
  });
  const blur = new THREE.MeshBasicMaterial({ color: '#1a1d20', transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
  const disc = new THREE.CircleGeometry(17 * WS, 28), props = [];
  for (const s of [-1, 1]) for (const y of [27, 52]) {
    const prop = new THREE.Mesh(GEO, mat('vc'));
    prop.position.set(32.6 * WS, (11.8 + (y > 40 ? 1 : 0)) * WS, s * y * WS);
    const d = new THREE.Mesh(disc, blur); d.rotation.y = Math.PI / 2; prop.add(d);
    g.add(prop); props.push(prop);
  }
  g.userData.props = props;
  return g;
}

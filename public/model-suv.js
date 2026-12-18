// model-suv.js - the Cartel boss's black SUV (a big full-size luxury SUV in the manner of an Escalade, Bene 18.12.2026): long, square, glossy black,
// a tall chrome grille, vertical LED lamps, black-tinted glass all round, chrome roof rails and running boards. It carries the boss and his five guards;
// when they get out at the house (u.empty), its four doors swing open and stay open while it stands parked.
// Units: field units as in model-technical.js: x forward, y sideways, z height.
import * as THREE from 'three';
import { collector, pivotGroup } from './model-tank.js';

const PAINT = '#101114', PAINT_L = '#1f2126', CHROME = '#c9ced4', GLASS = '#0a0d10', TRIM = '#060607', INSIDE = '#2a2522', LED = '#f2f0e4', RED = '#9c1f18', RUB = '#131314';
const R = 5.6, WX = [17.6, -16.4], WY = 10;
const both = [-1, 1];

export function buildSuv({ g, mat, S, sh }) {
  S *= 0.95; // smaller (Bene 18.12.2026; was 1.1)
  const h = collector(S);
  h.box(0, 0, 52, 15, 3.4, 2.4, TRIM); // chassis
  h.box(20.2, 0, 14, 19, 5.2, 8.8, PAINT); // front: wings and nose
  h.box(-18, 0, 18, 19, 5.2, 8.8, PAINT); // rear quarter
  h.box(1.8, 0, 20.6, 17.4, 5.6, 8.4, INSIDE); h.box(1.8, 0, 20, 16.6, 6.2, 0.4, '#1b1715'); // behind the doors: the inside (seen when they open), its floor
  for (const y of [-4.6, 4.6]) { h.box(5.6, y, 4.4, 5, 6.6, 3.8, '#3b2f28'); h.box(3.8, y, 1.4, 5, 10.4, 8, '#3b2f28'); } // tan leather seats
  h.box(-4.6, 0, 4.4, 15, 6.6, 3.8, '#3b2f28'); h.box(-6.6, 0, 1.4, 15, 10.4, 8, '#3b2f28');
  h.prism([[13, 14], [13, 14.8], [25.6, 14.2], [27.6, 13.6], [27.6, 14]], -9.1, 9.1, PAINT); // flat bonnet
  h.box(20, 0, 14, 9.6, 14.1, 0.6, PAINT_L);
  // greenhouse: windscreen, roof, the square rear
  h.prism([[13.2, 14.0], [10, 23.2], [9.2, 23.2], [12.4, 14.0]], -8.8, 8.8, GLASS);
  h.box(-8.4, 0, 37.4, 17.4, 23.0, 1.4, PAINT); // roof
  h.box(-26.4, 0, 1, 16.6, 14.6, 8.2, GLASS); // rear window
  h.box(-18, 0, 15, 18.6, 14.0, 9.0, PAINT); // the rear body up to the roof
  for (const s of both) {
    h.box(-18.4, s * 9.35, 12.4, 0.3, 15.4, 6.2, GLASS); // the third side window
    h.limb([13.4, s * 9, 14], [10.2, s * 9, 23.2], 0.9, TRIM); h.box(-9.2, s * 9.3, 1.2, 0.5, 14, 9, TRIM); h.box(-26.8, s * 9.2, 1.2, 0.6, 14, 9, TRIM); // pillars
    h.box(-6, s * 7.4, 38, 0.7, 24.4, 0.7, CHROME); for (const x of [-24, 10]) h.box(x, s * 7.4, 0.8, 0.8, 23.4, 1.2, CHROME); // roof rails
    h.box(1.2, s * 10.5, 26, 2.4, 4.6, 0.7, CHROME); h.box(1.2, s * 10.5, 26, 2.2, 4.2, 0.5, TRIM); // running board
    for (const x of WX) { h.box(x, s * 9.75, 13.4, 1.4, 11, 1.2, PAINT_L); h.limb([x + 6.5, s * 9.75, 11], [x + 7.4, s * 9.75, 5.6], 0.8, PAINT_L); h.limb([x - 6.5, s * 9.75, 11], [x - 7.4, s * 9.75, 5.6], 0.8, PAINT_L); }
    h.box(-18, s * 9.55, 16, 0.2, 12.2, 0.4, CHROME); h.box(20, s * 9.55, 14, 0.2, 12.2, 0.4, CHROME); // chrome line along the flank
    h.box(11.6, s * 10.6, 2.2, 2.2, 15.6, 2, PAINT); // mirrors
    h.box(27.8, s * 8.2, 0.5, 1.4, 7.2, 6.4, LED); h.box(27.6, s * 8.2, 0.6, 2, 7.2, 6.4, TRIM); // tall vertical lamps
    h.box(-27.3, s * 8.4, 0.5, 1.2, 9, 12, RED); // tall tail lamps
    h.box(22, s * 9.6, 1.2, 0.2, 11, 2.4, CHROME); // the side vent on the wing
  }
  h.box(27.8, 0, 0.6, 13, 7.6, 6, CHROME); // the tall chrome grille
  for (const z of [8.4, 10, 11.6]) for (const y of [-4.5, -1.5, 1.5, 4.5]) h.box(28.15, y, 0.2, 2.4, z, 1, TRIM); // its dark mesh
  h.box(28.3, 0, 0.2, 2.6, 11.8, 1.2, CHROME); // badge
  h.box(28, 0, 2, 19, 4.6, 3, PAINT); h.box(28.9, 0, 0.3, 14, 5.4, 0.6, CHROME); // bumper with a chrome strip
  h.box(-27.6, 0, 1, 12, 7, 6, PAINT); h.box(-28.2, 0, 0.3, 6, 11, 1.2, CHROME); h.box(-28.2, 0, 1.8, 19, 4.4, 2.6, PAINT); // tailgate, handle, rear bumper
  h.box(-10, 0, 8, 6, 24.4, 0.3, sh.C); // the team colour on the roof
  h.flush(g, mat);
  // ---- four doors, hinged at the front edge: they swing out when the six get out ----
  const doors = [];
  for (const s of both) for (const [x0, x1] of [[13, 1.8], [1.4, -9]]) {
    const p = pivotGroup(g, [x0, s * 9.3, 0], [x0, s * 9.3, 0], S), c = collector(S), m = (x0 + x1) / 2, L = x0 - x1;
    c.box(m, s * 9.3, L - 0.3, 0.5, 5.6, 8.6, PAINT); // door skin
    c.box(m, s * 9.3, L - 1, 0.45, 14.4, 8.2, GLASS); // window
    c.box(m, s * 9.55, L - 0.4, 0.2, 12.2, 0.4, CHROME); // chrome line
    c.box(x1 + 2.2, s * 9.6, 1.6, 0.3, 12.4, 0.5, CHROME); // handle
    c.box(m, s * 8.95, L - 1, 0.3, 6, 7.4, '#3b2f28'); // door card inside
    c.flush(p.I, mat);
    doors.push({ G: p.G, s, rear: x0 < 5 });
  }
  // ---- wheels: big black rims with a chrome ring ----
  const wheels = [];
  for (const s of both) for (const x of WX) {
    const w = pivotGroup(g, [x, s * WY, R], [x, s * WY, R], S), c = collector(S), y = s * WY, out = (d) => y + s * d;
    c.wheel(x, R, R, y - 2.2, y + 2.2, RUB);
    c.wheel(x, R, 3.9, out(2.2) - 0.15, out(2.2) + 0.15, '#17181a');
    c.wheel(x, R, 3.9, out(2.25) - 0.1, out(2.25) + 0.1, CHROME);
    c.wheel(x, R, 3.3, out(2.3) - 0.12, out(2.3) + 0.12, '#141416');
    for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; c.limb([x + Math.cos(a) * 0.9, out(2.45), R + Math.sin(a) * 0.9], [x + Math.cos(a) * 3.2, out(2.45), R + Math.sin(a) * 3.2], 0.5, CHROME); }
    c.wheel(x, R, 0.9, out(2.5) - 0.15, out(2.5) + 0.15, CHROME);
    c.flush(w.I, mat);
    wheels.push(w.G);
  }
  return { suv: { doors, o: 0, lt: 0 }, wheels };
}

/** The doors swing open once the car is empty (they got out) and stay open. */
export function poseSuv(d, u, t) {
  const n = d.suv, dt = n.lt ? Math.min(0.1, (t - n.lt) / 1000) : 0;
  n.lt = t;
  n.o += ((u.empty ? 1 : 0) - n.o) * (1 - Math.exp(-dt * 4));
  for (const dr of n.doors) dr.G.rotation.y = dr.s * (dr.rear ? 1.05 : 1.2) * n.o;
}

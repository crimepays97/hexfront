// model-narco.js - the "Narco-Pickup" (Tier II, Drug Cartel), after Bene's picture of a blue double-cab pickup (Ford Ranger): bonnet, four-door crew cab,
// open bed with a sports bar, big all-terrain tyres with mud on the sills. Three Hoodlums ride in it: two stand in the bed and turn to either side and to the rear
// (u.na = the angle each one fires at), the passenger sits in the front window with an Uzi; when his target is on the driver's side he leans out over the roof.
// Units: field units as in model-technical.js: x forward, y sideways, z height, drawn at SIZE.
import * as THREE from 'three';
import { collector, pivotGroup } from './model-tank.js';
import { buildSoldier, poseSoldier } from './model-soldier.js';

const BLUE = '#1f4ea5', BLUE_L = '#2c63c4', BLUE_D = '#173a7c', GLASS = '#1d2a33', DARK = '#262729', BLACK = '#121213', BED = '#33363a', STEEL = '#6b7076';
const LAMP = '#f2ecd0', CHROME = '#b9c0c8', MUD = '#6a5638', CREAM = '#dcd6bd', RED = '#8e2a20';
const R = 5.2, WX = [16, -15], WY = 9.4, SEAT_Z = 4.4;
const norm = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function buildNarco({ g, mat, S, sh }) {
  S *= 1.1;
  const h = collector(S);
  // ---- chassis, body, bonnet, cab ----
  h.box(0, 0, 50, 14.4, 3.6, 2.2, DARK);
  h.box(10, 0, 32, 18, 5, 5.4, BLUE);
  h.prism([[12.4, 10.4], [12.4, 12.4], [24, 12.6], [26.2, 11.2], [26.2, 10.4]], -8.8, 8.8, BLUE_L); // bonnet
  h.box(16, 0, 10, 0.5, 12.6, 0.4, BLUE_D); for (const s of [-1, 1]) h.box(17, s * 4, 8, 0.4, 12.7, 0.3, BLUE_D); // bonnet creases
  h.box(2, 0, 18.4, 17.6, 10.4, 3.0, BLUE); // cab lower body to the window line
  h.box(2, 0, 17, 16, 10.4, 0.6, '#2a2a2c'); // cab floor and seats seen through the windows
  h.box(-6.6, 0, 1.2, 15, 10.6, 8, '#202224'); for (const y of [-4.2, 4.2]) h.box(-1, y, 4, 4, 10.4, 5.4, '#2d2f31'); // rear seat back and the front seats
  h.box(1, 0, 17.4, 16.6, 22.4, 1.4, BLUE_L); // roof
  h.prism([[12.4, 13.4], [9.2, 22.4], [8.0, 22.4], [11.2, 13.4]], -8, 8, GLASS); // windscreen
  h.box(-8.2, 0, 0.8, 15.2, 13.4, 9, GLASS); // rear window
  for (const s of [-1, 1]) {
    h.limb([12, s * 8.6, 13.4], [9, s * 8.6, 22.4], 1, BLUE_D); h.limb([-7.6, s * 8.6, 13.4], [-6.8, s * 8.6, 22.4], 1.3, BLUE_D); h.box(1.4, s * 8.8, 1, 0.5, 13.4, 9.0, BLUE_D); // pillars, B pillar
    h.box(8, s * 9, 0.7, 0.4, 12.6, 0.5, BLACK); h.box(-5, s * 9, 0.7, 0.4, 12.6, 0.5, BLACK); // door handles
    h.box(9.2, s * 10, 1.6, 1.6, 15, 2, DARK); // mirrors
    h.box(0, s * 9.1, 30, 0.3, 5.9, 1, sh.C); // the team colour as a sill stripe
    for (const x of WX) { h.box(x, s * 9.5, 12.4, 1.5, 9.8, 0.9, BLACK); h.box(x + (x > 0 ? 6 : -6), s * 9.2, 0.6, 1.3, 5.2, 4.6, BLACK); h.box(x, s * 9.15, 11, 0.3, 5.1, 1.5, MUD); } // flares, mud
    if (s > 0) h.box(2.6, s * 8.75, 6.6, 0.5, 13.4, 9, GLASS); h.box(-5.4, s * 8.75, 3.6, 0.5, 13.4, 9, GLASS); // side windows (the passenger's one stands open)
    h.box(26.4, s * 7.2, 0.8, 3.8, 11.3, 2.3, LAMP); h.box(26.5, s * 4.6, 0.5, 2.4, 11, 0.8, '#fff7d8'); // headlamps and a light strip
    h.box(26.5, s * 8.3, 0.5, 2.2, 8.2, 1.1, '#e08a2a'); // indicators
    h.box(-25.8, s * 8, 0.7, 1.8, 8.2, 2.2, RED); // tail lamps
  }
  h.box(26.2, 0, 0.7, 11.6, 9.3, 3.6, BLACK); for (const z of [9.9, 10.9, 11.9]) h.box(26.6, 0, 0.3, 11.2, z, 0.35, CHROME); // grille
  h.box(26.7, 0, 0.3, 3.8, 10.5, 1.7, '#c9d5ee'); // oval badge
  h.box(27.2, 0, 2.2, 17.8, 5.4, 2.8, DARK); h.box(27.4, 0, 0.3, 5.2, 6.2, 1.2, CREAM); // bumper and plate
  h.box(26.2, 0, 1, 17, 8.2, 0.9, BLUE_D); h.box(26, 0, 0.9, 10, 4.2, 1.2, BLACK); // lower valance and skid plate
  // ---- the bed with sports bar ----
  h.box(-17, 0, 18.4, 16.8, 5.6, 0.7, BED);
  for (const s of [-1, 1]) { h.box(-17, s * 8.6, 18.4, 1.2, 6, 5.8, BLUE); h.box(-17, s * 8.6, 18.6, 1.5, 11.8, 0.5, BLUE_L); }
  h.box(-26, 0, 1.2, 17.6, 6, 5.8, BLUE); h.box(-26.2, 0, 0.5, 15, 10.6, 0.7, BLUE_L); h.box(-26.7, 0, 0.3, 4, 8.6, 1.6, BLUE_D); // tailgate with handle
  h.box(-8.4, 0, 1, 16.8, 6, 6, BLUE_D); // bulkhead behind the cab
  for (const s of [-1, 1]) h.limb([-11, s * 7.4, 11.8], [-11, s * 7.4, 25], 1, BLACK);
  h.limb([-11, -7.4, 25], [-11, 7.4, 25], 1, BLACK); h.limb([-11, -7.4, 21], [-11, 7.4, 21], 0.6, BLACK); // the sports bar the men hold on to
  h.box(-24, 4.6, 3.2, 3.2, 6.3, 3, '#4b4e3a'); h.box(-22.2, -5.2, 3.4, 3.4, 6.3, 3.4, '#5a4b33'); // a couple of crates and sacks on the bed
  h.limb([-18, -6.6, 3.8], [-27, -6.6, 3.8], 0.45, STEEL); // exhaust
  h.box(1, 0, 12, 7, 23.8, 0.5, sh.C); // team marker on the roof
  h.flush(g, mat);
  // ---- wheels: tyres, black alloys, mud ----
  const wheels = [];
  for (const s of [-1, 1]) for (const x of WX) {
    const w = pivotGroup(g, [x, s * WY, R], [x, s * WY, R], S), c = collector(S), y = s * WY, out = (d) => y + s * d;
    c.wheel(x, R, R, y - 2.1, y + 2.1, BLACK);
    c.wheel(x, R, R - 0.5, y - 2.15, y + 2.15, '#1a1a1c');
    c.wheel(x, R, 3.2, out(2.1) - 0.15, out(2.1) + 0.15, '#17181a');
    c.wheel(x, R, 1, out(2.3) - 0.15, out(2.3) + 0.15, STEEL);
    c.box(x, out(2.3), 5.8, 0.25, R - 0.3, 0.6, DARK); c.box(x, out(2.3), 0.6, 0.25, R - 2.6, 5.2, DARK);
    c.box(x, y, 1.2, 4.2, R + R - 0.4, 0.6, MUD); // a patch of mud on the tread
    c.flush(w.I, mat);
    wheels.push(w.G);
  }
  // ---- the three Hoodlums ----
  const man = (x, y, z, rest) => {
    const gr = new THREE.Group();
    gr.position.set(x * S, z * S, y * S);
    gr.userData.crew = true;
    g.add(gr);
    const d = buildSoldier({ g: gr, mat, S, sh, armed: true, weapon: 'uzi' });
    d.lod = false;
    return { gr, d, x, y, z, a: rest };
  };
  const crew = [man(-17.5, 4.6, 6.1, Math.PI / 2), man(-17.5, -4.6, 6.1, -Math.PI / 2), man(3.2, -4.2, SEAT_Z, 0)];
  const sit = (d) => { for (const l of d.legs) { l.hip.rotation.z = 1.4; l.knee.rotation.z = -0.55; l.foot.rotation.z = -0.85; l.hip.rotation.y = -0.28 * l.side; } };
  crew.forEach((m, i) => { poseSoldier(m.d, 0, 0, 0, 0, 0.3 + i, 0.5 + i, false); if (i === 2) sit(m.d); m.gr.rotation.y = -m.a; });
  return { nar: { crew, sit, lt: 0, lean: 0, S }, wheels };
}

/** The two gunners swing to what they fire at (`u.na`, an absolute angle each, or nothing: they look out to their side), the passenger to `u.ga`; he leans over the roof for the driver's side. */
export function poseNarco(d, u, t) {
  const n = d.nar, head = u.ang || 0, dt = n.lt ? Math.min(0.1, (t - n.lt) / 1000) : 0, k = 1 - Math.exp(-dt * 12);
  n.lt = t;
  n.crew.forEach((m, i) => {
    const want = i < 2 ? (u.na && u.na[i] !== undefined ? u.na[i] : head + (i ? -1 : 1) * Math.PI / 2) : (u.ga !== undefined ? u.ga : head);
    const busy = i < 2 ? !!(u.na && u.na[i] !== undefined) : u.ga !== undefined;
    if (m.rel === undefined) m.rel = m.a - head;
    m.rel += norm(norm(want - head) - m.rel) * k; // the angle to the heading, smoothed
    m.gr.rotation.y = -m.rel;
    if (i === 2) { // the passenger: on his own side the window is enough, on the other he comes up and leans out over the roof
      const over = busy && m.rel > 0.35 ? 1 : 0;
      n.lean += (over - n.lean) * k;
      m.gr.position.set(m.x * n.S, (m.z + 7 * n.lean) * n.S, (m.y + 4.2 * n.lean) * n.S);
    }
    poseSoldier(m.d, 0, 0, u.rc || 0, t, 0.3 + i, 0.5 + i, busy);
    if (i === 2) n.sit(m.d);
  });
}

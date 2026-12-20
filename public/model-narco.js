// model-narco.js - the "Narco-Pickup" (Tier II, Drug Cartel), after Bene's picture of a Ford Ranger, in white and sporty (Bene 18.12.2026): raked windscreen, black roof,
// wide black flares over chunky all-terrain tyres, LED light bar, C-shaped lamps, big black grille, side steps, a sports bar over the bed.
// Three Hoodlums ride in it. The two in the bed stand at the sports bar and turn to their side and to the rear (u.na = the angle each fires at, u.ns = shots fired:
// each kicks with his own shot); they sway with the truck (braking, accelerating, turning) and look round when there is nothing to shoot.
// The passenger sits in the front seat; a target on his side (or ahead, or behind): he leans out of the open window and fires; a target on the driver's side:
// he climbs up and sits in the window frame, firing across the roof.
// Units: field units as in model-technical.js: x forward, y sideways, z height.
import * as THREE from 'three';
import { collector, pivotGroup } from './model-tank.js';
import { sand } from './model-parts.js';
import { buildSoldier, poseSoldier } from './model-soldier.js';

const BODY = sand('#eceeeb', 0.3), BODY_L = sand('#f7f8f6', 0.3), BODY_D = sand('#c9cdca', 0.3), ROOF = '#1b1c1e', GLASS = '#1d2a33', DARK = '#262729', BLACK = '#121213', BED = '#2f3134', STEEL = '#6b7076';
const LED = '#f5f2dc', LAMP = '#2a2d31', MUD = '#7a6646', CREAM = '#dcd6bd', RED = '#a3271c', SEAT = '#252628';
const R = 5.6, WX = [16.5, -15.5], WY = 9.9;
const HIP = 8.4; // the soldier's hip height (model-soldier.js HIPZ)
const TWIST = 1.75, SEAT_HIP = 10.6, SILL_HIP = 17.2, WIN_Y = 8.9; // the passenger: hips on the seat, or on the window frame of his door
const norm = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v, l) => Math.max(-l, Math.min(l, v));

export function buildNarco({ g, mat, S, sh }) {
  S *= 0.95; // smaller (Bene 18.12.2026; was 1.1)
  const h = collector(S), both = [-1, 1];
  // ---- chassis, lower body, bonnet ----
  h.box(0, 0, 50, 15, 3.2, 2.4, DARK);
  h.box(19.8, 0, 15.2, 18, 5, 6.8, BODY); // front: wings and nose up to the bonnet line
  h.box(2, 0, 20, 18, 5, 8.4, BODY); // the four doors up to the waistline
  h.prism([[12.4, 11.8], [12.4, 14.0], [24.6, 13.3], [27.4, 12.3], [27.4, 11.8]], -8.9, 8.9, BODY); // bonnet, falling to the nose
  h.prism([[13.4, 14.0], [13.4, 14.6], [22.6, 13.9], [22.6, 13.3]], -4.6, 4.6, BODY_L); // the power bulge
  for (const y of [-2.4, 0, 2.4]) h.box(19.4, y, 3.4, 1.1, 14.05, 0.3, BLACK); // its vents
  // ---- cab: raked windscreen, black roof, open passenger window, the floor and seats inside ----
  h.prism([[12.4, 13.4], [8.9, 21.6], [8.1, 21.6], [11.6, 13.4]], -8.4, 8.4, GLASS); // windscreen
  h.prism([[9.3, 21.4], [8.6, 22.6], [-5.6, 22.6], [-6.5, 21.4]], -8.8, 8.8, ROOF); // roof
  h.prism([[-8.4, 13.4], [-6.5, 21.4], [-7.2, 21.4], [-9.1, 13.4]], -8.1, 8.1, GLASS); // rear window
  h.box(1.5, 0, 18, 16, 6.4, 0.4, SEAT); h.box(10.6, 0, 2.4, 16, 12.2, 1.9, '#1c1d1f'); // floor, dashboard
  for (const y of [-4.4, 4.4]) { h.box(-0.6, y, 4.4, 4.6, 6.8, 3.6, SEAT); h.prism([[-1.6, 10.4], [-2.8, 18.6], [-1.4, 18.6], [-0.2, 10.4]], y - 2.2, y + 2.2, SEAT); } // front seats
  h.box(-6.4, 0, 3.6, 15, 6.8, 3.6, SEAT); h.box(-7.4, 0, 1.4, 15, 10.4, 7, SEAT); // rear bench
  h.box(-0.4, 4.4, 2.4, 3.6, 10.4, 5.4, '#2b2c30'); h.box(-0.2, 4.4, 2.2, 2.2, 15.8, 2.6, '#3a2d24'); h.box(-0.2, 4.4, 2.6, 2.6, 18.2, 0.8, BLACK); // the driver: a dark figure with a cap
  h.limb([10.2, 4.4, 14.6], [8.4, 4.4, 15.4], 1.2, BLACK); // steering wheel
  for (const s of both) {
    const full = s > 0; // the driver's side has all its glass; the passenger's front window is wound down
    h.prism(full ? [[11.9, 13.6], [8.7, 21.3], [-6.3, 21.3], [-8.3, 13.6]] : [[1.0, 13.6], [1.0, 21.3], [-6.3, 21.3], [-8.3, 13.6]], s * 8.6 - 0.25, s * 8.6 + 0.25, GLASS); // side windows
    if (!full) h.box(6.4, s * 8.7, 10.6, 0.4, 13.2, 0.4, BLACK); // the top edge of the wound-down glass in the door
    h.limb([12.3, s * 8.7, 13.4], [8.9, s * 8.7, 21.6], 0.85, BLACK); h.box(1.2, s * 8.75, 1.2, 0.45, 13.4, 8.2, BLACK); h.limb([-8.5, s * 8.6, 13.4], [-6.6, s * 8.6, 21.6], 1.1, BLACK); // A, B, C pillars
    h.box(2.2, s * 9.06, 20.4, 0.25, 12.7, 0.45, BODY_D); // the waistline crease
    h.box(1.2, s * 9.06, 0.35, 0.2, 5.6, 7.6, BODY_D); h.box(12.2, s * 9.06, 0.3, 0.2, 5.6, 7.6, BODY_D); h.box(-8.1, s * 9.06, 0.3, 0.2, 5.6, 7.6, BODY_D); // door shut lines
    for (const x of [7, -4.6]) h.box(x, s * 9.15, 1.4, 0.35, 11.4, 0.5, BLACK); // door handles
    h.box(10.9, s * 10.4, 2, 2, 14.6, 1.8, BLACK); h.limb([11.4, s * 9, 15], [11, s * 10, 15.4], 0.4, BLACK); // mirrors
    h.box(4, s * 9.12, 42, 0.2, 9.3, 1.1, sh.C); h.box(4, s * 9.12, 42, 0.2, 8.6, 0.35, BLACK); // a sporty side stripe in the team colour
    h.box(17.4, s * 9.1, 3.4, 0.2, 10.6, 1.4, BLACK); // fender vent
    for (const x of WX) { // wide black flares, mud behind the wheels
      h.box(x, s * 9.7, 13.6, 2.1, 10.9, 1.5, BLACK);
      h.limb([x + 6.6, s * 9.7, 11], [x + 7.9, s * 9.7, 5.6], 1, BLACK); h.limb([x - 6.6, s * 9.7, 11], [x - 7.9, s * 9.7, 5.6], 1, BLACK);
      h.box(x - 8.2, s * 9.2, 1.4, 0.3, 5.2, 2.6, MUD);
    }
    h.box(0.4, s * 10, 15.6, 2.2, 4.8, 0.8, BLACK); // side steps
    h.box(27.25, s * 7.4, 0.9, 3.8, 10, 2.2, LAMP); h.box(27.75, s * 7.4, 0.25, 3.2, 11.7, 0.32, LED); h.box(27.75, s * 7.4, 0.25, 3.2, 10.1, 0.32, LED); h.box(27.75, s * 5.95, 0.25, 0.32, 10.1, 1.9, LED); // C-shaped LED lamps
    h.box(28.85, s * 6.6, 0.25, 1.8, 5.5, 1, '#fff3c4'); h.box(28.6, s * 3.6, 1.2, 0.8, 5.2, 1.2, RED); // fog lamp, red tow hook
    h.box(-27.3, s * 8.1, 0.6, 1.5, 8.4, 4.8, RED); h.box(-27.6, s * 8.1, 0.2, 1.1, 11, 0.4, '#ff6a55'); // tail lamps
  }
  h.box(27.3, 0, 0.8, 13.6, 7.4, 4.4, BLACK); // the big grille
  for (const z of [8.2, 9.4, 10.6]) for (const y of [-4.8, -1.6, 1.6, 4.8]) h.box(27.7, y, 0.3, 2.6, z, 0.7, '#2e3033'); // its mesh
  h.box(27.75, 0, 0.3, 13.2, 9.75, 0.6, BODY_D); // a bar across it
  h.box(27.6, 0, 2.4, 18.6, 4.8, 2.6, BLACK); h.box(27.4, 0, 2.6, 11, 3.2, 1.6, STEEL); // bumper, skid plate
  // light bar on the roof, roof rails, a shark-fin antenna
  h.box(7.4, 0, 1.4, 13, 22.6, 1.1, BLACK); h.box(8.15, 0, 0.2, 12.2, 22.8, 0.6, LED);
  for (const s of both) h.box(1.2, s * 6.9, 13, 0.6, 22.6, 0.6, BLACK);
  h.box(-4.6, 0, 2.2, 0.8, 22.6, 0.9, BLACK);
  // ---- the bed and the sports bar ----
  h.box(-17.9, 0, 18.4, 16.8, 5.6, 0.6, BED);
  for (const s of both) { h.box(-17.9, s * 8.6, 18.4, 1.4, 6.2, 7.2, BODY); h.box(-17.9, s * 8.6, 18.6, 1.6, 13.4, 0.45, BLACK); }
  h.box(-26.9, 0, 1.2, 17.6, 6.2, 7.2, BODY); h.box(-27.55, 0, 0.2, 12, 8.4, 3.2, BLACK); h.box(-27.6, 0, 0.25, 2.6, 12, 0.8, DARK); // tailgate
  h.box(-8.8, 0, 0.6, 16.8, 6.2, 7.2, BODY_D); // bulkhead
  h.box(-27.8, 0, 1.6, 18, 4.6, 1.8, BLACK); // rear bumper
  for (const s of both) { h.limb([-11.4, s * 8.3, 13.4], [-11.4, s * 7.7, 24.8], 1, BLACK); h.limb([-11.4, s * 7.7, 24.8], [-16, s * 8.4, 13.6], 0.7, BLACK); }
  h.limb([-11.4, -7.7, 24.8], [-11.4, 7.7, 24.8], 1, BLACK); h.box(-11.4, 0, 0.6, 4.6, 25.4, 0.7, RED); // bar, its brake light
  h.box(-24.6, 5.2, 3, 3, 6.2, 2.6, '#5a4b33'); // a sack in the corner
  h.limb([-18, -6.6, 3.6], [-28.4, -6.6, 3.6], 0.45, STEEL); // exhaust
  h.box(1, 0, 10, 7, 22.6, 0.3, sh.C); // the team colour on the roof
  h.flush(g, mat);
  // ---- improvised armour (research 'kuh', Kuhfänger & Platten): a bull bar, welded steel sheets on doors and bed, a plate with a slit on the windscreen; u.rf > 1 shows it ----
  const armor = new THREE.Group(); g.add(armor);
  const a = collector(S), PLATE = '#575b55', PLATE2 = '#6a5742', WELD = '#232323', BOLT = '#9a9ea2', RUSTY = '#7a4a2c';
  for (const y of [-8.4, -4.2, 0, 4.2, 8.4]) a.box(29.4, y, 1, 1, 3.4, 7.4, PLATE); // bull bar: uprights
  a.box(29.8, 0, 1.3, 18.6, 3.2, 1, PLATE); a.box(29.8, 0, 1.3, 18.6, 9.4, 1, PLATE); a.box(30.1, 0, 1.2, 18, 6.2, 0.8, RUSTY); // bull bar: rails
  for (const s of both) { a.limb([27.6, s * 8.6, 4.4], [29.4, s * 8.6, 4.4], 0.7, PLATE); a.limb([27.6, s * 8.6, 9.6], [29.4, s * 8.6, 9.6], 0.7, PLATE); }
  for (const s of both) {
    a.box(2.4, s * 9.4, 17, 0.7, 5.1, 7.9, PLATE); a.box(2.4, s * 9.8, 8, 0.4, 5.9, 4.4, PLATE2); // a sheet over both doors, a patch on it
    for (const x of [-5.6, 10.2]) a.box(x, s * 9.95, 0.5, 0.3, 5.3, 7.5, WELD); // weld seams
    for (const x of [-5.2, 9.8]) for (const z of [6, 11.8]) a.box(x, s * 10, 0.9, 0.5, z, 0.9, BOLT); // bolts
    a.box(-17.9, s * 9.3, 17.4, 0.7, 6.3, 7, PLATE2); a.box(-17.9, s * 9.7, 6, 0.35, 8.2, 3, PLATE); a.box(-17.9, s * 9.95, 17.4, 0.3, 6.3, 0.5, WELD); // sheets on the bed
    a.box(-24.4, s * 9.7, 0.6, 0.4, 7, 5.6, WELD);
  }
  a.prism([[13.0, 13.4], [11.5, 17.6], [10.6, 17.6], [12.1, 13.4]], -8.3, 8.3, PLATE); // plate over the lower windscreen
  a.box(11.2, 0, 0.7, 14, 15.5, 0.5, GLASS); // the vision slit
  a.flush(armor, mat);
  armor.visible = false;
  // ---- wheels: chunky tread, black alloys ----
  const wheels = [];
  for (const s of both) for (const x of WX) {
    const w = pivotGroup(g, [x, s * WY, R], [x, s * WY, R], S), c = collector(S), y = s * WY, out = (d) => y + s * d;
    c.wheel(x, R, R - 0.2, y - 2.3, y + 2.3, BLACK);
    for (let i = 0; i < 22; i++) { const a = (i * Math.PI) / 11; c.box(x + Math.cos(a) * (R - 0.55), y + (i % 2 ? 0.5 : -0.5), 1.1, 3.6, R + Math.sin(a) * (R - 0.55) - 0.35, 0.7, '#1c1c1e'); } // staggered tread blocks
    c.wheel(x, R, 3.3, out(2.3) - 0.15, out(2.3) + 0.15, '#141415');
    for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; c.limb([x + Math.cos(a) * 0.9, out(2.45), R + Math.sin(a) * 0.9], [x + Math.cos(a) * 3, out(2.45), R + Math.sin(a) * 3], 0.45, '#3a3d42'); } // spokes
    c.wheel(x, R, 0.9, out(2.5) - 0.15, out(2.5) + 0.15, STEEL);
    c.box(x, y, 1.6, 4.9, R + R - 0.7, 0.5, MUD);
    c.flush(w.I, mat);
    wheels.push(w.G);
  }
  // ---- the three Hoodlums: each in a lean group about his hips (sway, leaning out), inside it the body that turns to the target ----
  const man = (x, y, hip, rest, i) => {
    const L = new THREE.Group();
    L.position.set(x * S, hip * S, y * S);
    L.userData.crew = true;
    g.add(L);
    const gr = new THREE.Group();
    gr.position.set(0, -HIP * S, 0);
    L.add(gr);
    const d = buildSoldier({ g: gr, mat, S, sh, armed: true, weapon: 'uzi' });
    d.lod = false;
    poseSoldier(d, 0, 0, 0, 0, 0.3 + i, 0.5 + i, false);
    gr.rotation.y = -rest;
    const gr2 = new THREE.Group(); // the same seat with a Sicario (research 'killer', u.sk): one of the two shows
    gr2.position.set(0, -HIP * S, 0); gr2.visible = false;
    L.add(gr2);
    const d2 = buildSoldier({ g: gr2, mat, S, sh, armed: true, weapon: 'sic' });
    d2.lod = false;
    poseSoldier(d2, 0, 0, 0, 0, 0.3 + i, 0.5 + i, false);
    gr2.rotation.y = -rest;
    return { L, gr, d, gr2, d2, x, y, hip, rest, rel: rest, kick: 0, ns: 0, sw: [0, 0] };
  };
  const crew = [man(-18.6, 4.4, 6.2 + HIP, Math.PI / 2, 0), man(-18.6, -4.4, 6.2 + HIP, -Math.PI / 2, 1), man(3.6, -4.4, SEAT_HIP, 0, 2)];
  sit(crew[2].d); sit(crew[2].d2);
  return { nar: { crew, lt: 0, side: 0, sill: 0, S, armor }, wheels };
}
/** Seated: thighs forward, shins down (after poseSoldier). On the window frame the knees bend more, the shins hang into the cab. */
function sit(d, deep = 0) { for (const l of d.legs) { l.hip.rotation.z = 1.45; l.knee.rotation.z = -0.55 - 0.5 * deep; l.foot.rotation.z = -0.85; l.hip.rotation.y = -0.22 * l.side; } }

/** m: the drawn unit (acc, yr, mv) for the sway. */
export function poseNarco(d, u, t, m = {}) {
  const n = d.nar, head = (u.ang || 0) + (u.yaw || 0), dt = n.lt ? Math.min(0.1, (t - n.lt) / 1000) : 0, k = 1 - Math.exp(-dt * 9), S = n.S;
  n.lt = t;
  n.armor.visible = (u.rf ?? 1) > 1; // Kuhfänger & Platten researched: the improvised armour
  const acc = m.acc || 0, yr = m.yr || 0, mv = m.mv || 0, rough = Math.min(1, mv / 60);
  n.crew.forEach((c, i) => {
    const gun = i < 2, sk = !!u.sk, dd = sk ? c.d2 : c.d; // Hoodlum or Sicario
    c.gr.visible = !sk; c.gr2.visible = sk;
    const busy = gun ? !!(u.na && u.na[i] !== undefined) : u.ga !== undefined;
    const want = gun ? (busy ? norm(u.na[i] - head) : c.rest + 0.5 * Math.sin(t / 1900 + i * 2.1)) : busy ? norm(u.ga - head) : 0;
    c.rel += norm(want - c.rel) * (busy ? k * 1.4 : k * 0.5); // swing to the target quickly, wander slowly when idle
    // his own shot: the bed gunners count theirs, the passenger takes the truck's recoil
    if (gun) { const ns = u.ns ? u.ns[i] : 0; if (ns !== c.ns) { c.ns = ns; c.kick = 1; } else c.kick = Math.max(0, c.kick - dt * 9); }
    else c.kick = u.rc || 0;
    // sway: the body lags behind the truck (leans back when it speeds up, forward when it brakes, out of a turn), plus the bumps of the ground
    c.sw[0] += (clamp(acc * 0.0007, 0.16) - c.sw[0]) * k; c.sw[1] += (clamp(-yr * 0.09, 0.14) - c.sw[1]) * k;
    const bump = rough * 0.05 * Math.sin(t / 95 + i * 1.7) * Math.sin(t / 233 + i);
    if (gun) {
      c.gr.rotation.y = c.gr2.rotation.y = -c.rel;
      c.L.rotation.set(c.sw[1] + bump, 0, c.sw[0]);
      c.L.position.set(c.x * S, (c.hip + bump * 4) * S, c.y * S);
      poseSoldier(dd, 0, 0, c.kick, t, 0.3 + i, 0.5 + i, busy, 0, busy ? 0 : 0.35 * Math.sin(t / 1300 + i));
      return;
    }
    // the passenger: on his side (and ahead, behind) he leans out of the window; for the driver's side he sits up in the window frame
    const onSill = busy && c.rel > 0.45 && c.rel < Math.PI - 0.45, outW = busy && !onSill ? 1 : 0, sillW = onSill ? 1 : 0;
    n.side += (outW - n.side) * k; n.sill += (sillW - n.sill) * k;
    // in the seat he keeps facing forward and turns at the waist (up to TWIST); only what is beyond that turns the hips, a little. On the window frame he faces the target.
    const sideA = Math.abs(Math.sin(c.rel)), seatYaw = Math.sign(c.rel) * Math.min(0.55, Math.max(0, Math.abs(c.rel) - TWIST) * 0.8);
    const bodyYaw = seatYaw + (c.rel - seatYaw) * n.sill, twist = c.rel - bodyYaw;
    const y = c.y - 1.3 * n.side * sideA + (-WIN_Y - c.y) * n.sill, hip = SEAT_HIP + 0.5 * n.side + (SILL_HIP - SEAT_HIP) * n.sill;
    c.L.position.set((c.x - 1.2 * n.sill) * S, hip * S, y * S);
    c.L.rotation.set(-0.3 * n.side * sideA + 0.1 * n.sill + c.sw[1] * 0.5, 0, c.sw[0] * 0.6); // hips tip towards the window (-y); on the frame a little over the roof
    c.gr.rotation.y = c.gr2.rotation.y = -bodyYaw;
    poseSoldier(dd, 0, 0, c.kick, t, 2.3, 2.5, busy);
    sit(dd, n.sill);
    if (dd.up) { dd.up.rotation.y -= twist; dd.up.rotation.z -= 0.34 * n.side * (0.3 + 0.7 * sideA); } // the chest turns out to the target and leans through the window
  });
}

// model-medic.js - the "Medic": a small Red Cross ambulance truck of the Second World War (Opel Blitz / Ford style): round bonnet with
// free-standing wings, a single round headlamp on each wing, a boxy rear body with a rounded roof, rear door with handle and spare wheel,
// small side windows, running boards, a roof hatch and big red crosses left, right and on the roof. The team colour runs round the
// body as a belt, along the roof edge and along the wing edges. No crew, no weapon.
// Units are field units like models3d.js: x forward, y sideways, z height.
import { collector, pivotGroup } from './model-tank.js';

const BODY = '#e6e1cf', GREY = '#bcbcb3', DARK = '#2b2b2c', BLACK = '#141414', STEEL = '#565c60', GLASS = '#26323a', CHROME = '#aeb2b0';
const LAMP = '#f2eac4', RED = '#c1272d', TAIL = '#8e2a20', RIM = '#a4a49a';
const WHEEL = 4.6;
const AX_REAR = -13, AX_FRONT = 14.5, TRACK = 7.6; // axle positions and the sideways position of the wheels

/** Builds the medic truck into group g. Returns the moving parts { wheels, steer, crew }. */
export function buildMedic({ g, mat, S, sh }) {
  const wheels = [], steer = [];
  const h = collector(S);
  // chassis frame and rear bumper
  h.box(-1, 0, 44, 9, 3.4, 2, DARK);
  h.box(-22.6, 0, 1.2, 17, 3.6, 1.4, CHROME);
  for (const s of [-1, 1]) h.box(-22.4, s * 6.2, 0.4, 1.8, 5, 1.2, TAIL); // tail lights
  // rear body: grey skirt, cream sides, a rounded roof built from three narrowing tiers
  h.box(-11, 0, 22, 13.6, 4.6, 2.6, GREY);
  h.box(-11, 0, 22, 13.6, 7.2, 12, BODY);
  h.box(-11, 0, 21, 13.2, 19.2, 1.4, BODY);
  h.box(-11, 0, 19.6, 11, 20.6, 0.9, BODY);
  h.box(-11, 0, 17, 8, 21.4, 0.6, BODY);
  // team colour: belt round the body, edge of the roof
  h.box(-11, 0, 22.4, 14, 7, 1.4, sh.C);
  h.box(-11, 0, 21.6, 13.8, 18.8, 0.5, sh.T);
  h.box(-11, 0, 19.8, 11.4, 20.5, 0.25, sh.D);
  // rear door with seam, hinges and handle; spare wheel on it
  h.box(-22.05, 0, 0.2, 0.25, 4.8, 14.2, DARK);
  for (const z of [6.5, 16.5]) for (const s of [-1, 1]) h.box(-22.1, s * 6.5, 0.4, 0.8, z, 1.2, STEEL);
  h.box(-22.35, 5.2, 0.5, 1.6, 10.2, 0.6, DARK); h.box(-22.35, 5.8, 0.5, 0.6, 9.4, 2.4, DARK);
  h.tube(-23.7, -22, 0, 9.2, 3.6, BLACK);
  h.tube(-23.8, -23.5, 0, 9.2, 2.2, RIM);
  h.tube(-24, -23.6, 0, 9.2, 0.8, STEEL);
  h.box(-22.4, 0, 0.4, 5, 15.7, 1.7, RED); h.box(-22.4, 0, 0.4, 1.7, 14.2, 4.6, RED); // small cross above the spare wheel
  // red crosses on both sides (two flat crossing boxes each) and the roof
  for (const s of [-1, 1]) {
    h.box(-11, s * 6.95, 2.4, 0.3, 10, 6.8, RED); h.box(-11, s * 6.95, 7, 0.3, 12.2, 2.4, RED);
    for (const x of [-4.6, -18.4]) { h.box(x, s * 6.85, 3.2, 0.3, 14.6, 3.6, GLASS); h.box(x, s * 6.95, 3.8, 0.25, 14.3, 0.4, BODY); }
    h.box(-8, s * 6.9, 0.8, 0.3, 5.6, 1.2, DARK); h.box(-14, s * 6.9, 0.8, 0.3, 5.6, 1.2, DARK); // body door seams
  }
  h.box(-11, 0, 8.8, 2.4, 22, 0.2, RED); h.box(-11, 0, 2.4, 6.8, 22, 0.2, RED);
  // roof hatch, ventilator
  h.box(-18.4, 0, 2.6, 2.6, 22, 0.5, BODY); h.box(-18.4, 0, 2.8, 2.8, 22.4, 0.25, DARK);
  h.post(-3.8, 0, 0.9, 22, 0.7, DARK);
  // cab: lower body, glass house, roof with team edge, doors
  h.box(3.5, 0, 7.8, 14, 4.8, 6.4, BODY);
  h.box(3.5, 0, 8, 14.3, 7, 1.4, sh.C);
  h.prism([[-0.2, 11.2], [-0.2, 17], [5.6, 17], [7.4, 11.2]], -6.7, 6.7, GLASS);
  for (const s of [-1, 1]) {
    h.box(-0.1, s * 6.9, 0.8, 0.6, 11.2, 5.8, BODY); h.box(2.7, s * 6.9, 0.6, 0.5, 11.2, 5.8, BODY);
    h.limb([7.4, s * 6.9, 11.2], [5.6, s * 6.9, 17], 0.7, BODY);
    h.box(3.5, s * 7.05, 0.3, 0.2, 4.8, 6.4, DARK); // door seam
    h.box(1.2, s * 7.3, 1.2, 0.4, 9.4, 0.5, DARK); // handle
    h.limb([6.6, s * 7.1, 15], [6.8, s * 8.5, 15.6], 0.3, DARK); h.box(6.8, s * 8.5, 0.7, 0.5, 14.6, 1.8, DARK); // mirror
  }
  h.box(2.9, 0, 7.2, 14.2, 17, 0.8, BODY);
  h.box(2.9, 0, 7.4, 14.6, 16.8, 0.3, sh.T);
  // bonnet: wide lower block, narrower upper one, radiator front
  h.box(12.9, 0, 11, 9, 6.2, 5.8, BODY);
  h.box(12.4, 0, 9.2, 6.6, 12, 1.3, BODY);
  h.box(12.4, 0, 9.2, 0.35, 13.3, 0.12, STEEL); // ridge line
  h.box(18.9, 0, 0.8, 6.2, 6.4, 5.8, DARK);
  for (let i = -2; i <= 2; i++) h.box(19.35, i * 1.1, 0.3, 0.4, 6.8, 5, CHROME);
  h.box(19.3, 0, 0.3, 7, 12.3, 0.4, CHROME);
  h.box(19, 0, 0.5, 6.6, 6.2, 0.5, sh.C);
  // free-standing wings with a rolled edge in the team colour, front and rear
  for (const s of [-1, 1]) {
    h.box(16.4, s * 6.8, 10, 4.4, 10, 0.7, BODY);
    h.box(16.4, s * 8.85, 10, 0.4, 9.8, 0.9, sh.C);
    h.limb([21.4, s * 6.8, 10.4], [21.8, s * 6.8, 7.2], 0.8, BODY);
    h.limb([21.4, s * 8.85, 10.4], [21.8, s * 8.85, 7.6], 0.5, sh.C);
    h.limb([11.4, s * 6.8, 10.4], [11, s * 6.8, 8.2], 0.8, BODY);
    h.box(AX_REAR, s * 7.6, 10.6, 3.8, 9.8, 0.7, BODY);
    h.box(AX_REAR, s * 8.9, 10.6, 0.4, 9.6, 0.9, sh.C);
    h.limb([AX_REAR + 5.3, s * 7.6, 10.2], [AX_REAR + 6, s * 7.6, 8], 0.8, BODY);
    h.limb([AX_REAR - 5.3, s * 7.6, 10.2], [AX_REAR - 6, s * 7.6, 8], 0.8, BODY);
    h.box(-1.6, s * 8.4, 10.6, 2, 4.2, 0.6, DARK); // running board
    h.box(-1.6, s * 8.4, 10.6, 0.35, 4.55, 0.25, sh.D);
    h.box(AX_REAR - 6.2, s * 7.6, 0.3, 3.6, 2.2, 3.8, BLACK); // mud flap
    // headlamp on the wing: stalk, chrome shell, glass
    h.post(19.2, s * 5.6, 0.45, 10.7, 0.7, DARK);
    h.tube(18.6, 20.6, s * 5.6, 12, 1.3, CHROME);
    h.tube(20.5, 20.95, s * 5.6, 12, 0.95, LAMP);
  }
  // front bumper, number plate, exhaust
  h.box(22.4, 0, 1.2, 17.2, 3.8, 1.4, CHROME);
  h.box(22.4, 0, 0.4, 17.4, 5.2, 0.5, sh.D);
  h.box(23, 0, 0.3, 3.6, 4.2, 1.1, BODY);
  h.limb([-5, -4.8, 3.2], [-21.5, -4.8, 3.2], 0.5, STEEL);
  h.flush(g, mat);
  // wheels: each rolls on its axle, the front pair also steers
  for (const s of [-1, 1]) for (const x of [AX_REAR, AX_FRONT]) {
    const y = s * TRACK;
    const axle = pivotGroup(g, [x, y, WHEEL], [x, y, WHEEL], S);
    const w = pivotGroup(axle.I, [x, y, WHEEL], [x, y, WHEEL], S), c = collector(S);
    const out = (d) => y + s * d;
    c.wheel(x, WHEEL, WHEEL, y - 1.5, y + 1.5, BLACK);
    c.wheel(x, WHEEL, 2.8, out(1.5) - 0.15, out(1.5) + 0.15, RIM);
    c.wheel(x, WHEEL, 1.1, out(1.8) - 0.15, out(1.8) + 0.15, sh.D);
    c.box(x, out(1.8), 4.8, 0.25, WHEEL - 0.3, 0.6, STEEL); c.box(x, out(1.8), 0.6, 0.25, WHEEL - 2.3, 4.6, STEEL); // spokes (they show the turning)
    for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5; c.limb([x + Math.cos(a) * (WHEEL - 0.25), y - 1.55, WHEEL + Math.sin(a) * (WHEEL - 0.25)], [x + Math.cos(a + 0.22) * (WHEEL - 0.25), y + 1.55, WHEEL + Math.sin(a + 0.22) * (WHEEL - 0.25)], 0.42, DARK); } // tread lugs
    c.flush(w.I, mat);
    wheels.push(w.G);
    if (x > 0) steer.push(axle.G);
  }
  return { wheels, steer, crew: [] };
}

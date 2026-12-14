// model-heli.js - the gunship, modelled on the AH-64 Apache: slim fuselage with tandem cockpit (gunner in front and lower, pilot behind
// and higher), chin cannon, nose sensors, two engine pods, stub wings with rocket pods and missile rails, long tail boom with tail
// fin, stabilator and a tail rotor, main rotor with four blades. Units are field units (x forward, y sideways, z height).
import * as THREE from 'three';
import { collector } from './model-tank.js';

const Z = 26; // flying height (the same as the former model)
export const GUN_LENGTH = 10; // from the pivot of the gun to its muzzle
const GLASS = '#16323f', DARK = '#23282b', BLACK = '#121415', METAL = '#4a5257';

/** Builds the helicopter into group g. Returns { rg } (main rotor, turned every frame) and { tr } (tail rotor). */
export function buildApache({ g, mat, S, sh }) {
  const B = sh.T, A = sh.C, D = sh.D;
  const c = collector(S);
  const z = (v) => Z + v;
  // fuselage and cockpits
  c.prism([[-10, z(1.2)], [-10, z(6.2)], [4, z(6.2)], [10, z(4.6)], [12.2, z(3)], [12.2, z(1.4)], [6, z(0.8)]], -2.2, 2.2, B);
  c.prism([[-4, z(6.2)], [-4, z(8.8)], [-1, z(9.8)], [1.4, z(9.8)], [3, z(6.2)]], -1.5, 1.5, GLASS); // pilot canopy (high, rear)
  c.prism([[3.4, z(5.4)], [3.8, z(7.4)], [7, z(7.6)], [9.8, z(4.9)]], -1.4, 1.4, GLASS); // gunner canopy (low, front)
  c.box(-0.6, 0, 0.5, 3.4, z(6.2), 3.6, DARK); // canopy frame
  // nose: sensor turret and night-vision sensor, chin cannon
  c.box(12.4, 0, 2.6, 2.8, z(3.4), 2.2, DARK); c.box(13.9, 0, 0.5, 1.6, z(4.0), 0.9, GLASS);
  c.box(9.6, 0, 2.2, 1.8, z(7.6), 1.6, DARK);
  c.box(8, 0, 1.4, 1.2, z(-0.6), 1.8, DARK); // mount of the machine gun under the chin
  // engine pods with intakes and exhausts
  for (const s of [-1, 1]) {
    c.box(-3.2, s * 3.3, 9, 2.2, z(5.4), 2.6, B);
    c.box(1.5, s * 3.3, 0.6, 2.0, z(5.6), 2.2, BLACK);
    c.box(-8.4, s * 3.3, 2.2, 1.6, z(5.8), 1.8, DARK);
    c.box(-3.2, s * 3.3, 6, 0.5, z(7.9), 0.25, A); // trim stripe in the team colour
  }
  // stub wings with rocket pods and missile rails
  c.box(1.4, 0, 3.6, 17.6, z(3), 0.5, B);
  for (const s of [-1, 1]) {
    for (const yy of [s * 4.8, s * 7.6]) {
      c.tube(-1.2, 5.2, yy, z(2.0), 0.95, METAL);
      c.box(5.8, yy, 0.8, 1.7, z(1.4), 1.2, BLACK);
    }
    for (const yy of [s * 6.2]) for (const dz of [0, 1.1]) c.box(1.6, yy + (dz ? s * 0.4 : 0), 5, 0.7, z(2.2 + dz), 0.7, A); // missiles
    c.box(1.4, s * 9, 3.6, 0.5, z(2.8), 0.9, A); // wing tip
  }
  // tail boom, fin, stabilator
  c.prism([[-10, z(3.2)], [-10, z(5.8)], [-31, z(6.8)], [-31, z(4.6)]], -0.85, 0.85, B);
  c.prism([[-31, z(4.6)], [-31, z(6.8)], [-28, z(12.4)], [-25.4, z(12.4)], [-25.2, z(5.2)]], -0.3, 0.3, B); // vertical fin
  c.box(-28.4, 0, 3.2, 9.4, z(5.4), 0.4, B); // stabilator
  c.box(-30.2, 0, 1.4, 1.0, z(11.4), 1.0, A);
  // landing gear: two main wheels, one tail wheel
  for (const s of [-1, 1]) { c.box(1.2, s * 2.4, 0.6, 0.5, z(-0.8), 2.2, DARK); c.wheel(1.2, z(-1), 1.0, s * 2.4 - 0.5, s * 2.4 + 0.5, BLACK); }
  c.box(-20, 0, 0.5, 0.5, z(1.4), 3.4, DARK); c.wheel(-20, z(1.2), 0.9, -0.4, 0.4, BLACK);
  // main rotor mast and hub
  c.box(-1.6, 0, 1.8, 1.8, z(6.2), 5.2, DARK);
  c.flush(g, mat);

  const gun = new THREE.Group(); // the small machine gun under the belly: turns to its target, barrel along +x
  gun.position.set(8 * S, z(-1.4) * S, 0);
  g.add(gun);
  const mg = collector(S);
  mg.box(0.4, 0, 3.6, 2.0, -0.9, 1.8, DARK); mg.tube(2, GUN_LENGTH, 0, 0, 0.55, BLACK);
  mg.flush(gun, mat);

  const rg = new THREE.Group();
  rg.position.set(-1.6 * S, z(11.6) * S, 0);
  g.add(rg);
  const R = 19, k = collector(S);
  k.box(0, 0, 2.4, 2.4, -0.7, 1.4, DARK);
  k.box(0, 0, 2 * R, 1.5, 0, 0.35, BLACK); // four blades, as two crossed pairs
  const rot = collector(S);
  rot.box(0, 0, 2 * R, 1.5, 0.45, 0.35, BLACK);
  k.flush(rg, mat);
  const cross = new THREE.Group();
  cross.rotation.y = Math.PI / 2;
  rg.add(cross);
  rot.flush(cross, mat);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshBasicMaterial({ color: '#141414', transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }));
  disc.rotation.x = -Math.PI / 2; disc.scale.setScalar(R * S);
  rg.add(disc);

  const tr = new THREE.Group(); // tail rotor, axle sideways
  tr.position.set(-30 * S, z(8.6) * S, 1.2 * S);
  g.add(tr);
  const t = collector(S);
  t.box(0, 0, 0.5, 0.3, -3.2, 6.4, BLACK); t.box(0, 0, 6.4, 0.3, -0.2, 0.4, BLACK);
  t.flush(tr, mat);
  return { rg, tr, gun };
}

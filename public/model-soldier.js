// model-soldier.js - the infantry soldier: one body for everybody (boots, legs with knee pads, belt with pouches, plate carrier with chest
// pouches, backpack, shoulder pads, neck, head with goggles and helmet, both arms with gloves) and, separately, one model per weapon in
// his hands. Soldiers look the same; only the weapon differs. Units are field units: x forward, y sideways, z height (feet at 0).
// Everything is merged per colour (a few draw calls per soldier).
import { collector } from './model-tank.js';

const BLACK = '#17191a', DARK = '#2a2e30', STEEL = '#4a5257', OLIVE = '#4a5238', TAN = '#8a7a58', SKIN = '#c9a07e', GLASS = '#1d3a46', ORANGE = '#ff9b3d', RED = '#d32f2f';
const HAND_R = [3.6, 2.4, 6.7], HAND_L = [8, 0.6, 6.7]; // where the hands hold a normal rifle (x, y, z)

/** The body. u = uniform, v = vest, h = helmet (team shades). Returns nothing, writes into collector c. */
function body(c, u, v, h, armed, shoulder) {
  for (const s of [-1, 1]) {
    c.box(0.8, s * 1.7, 3.8, 2.1, 0, 1.3, BLACK); // boots
    c.box(-0.9, s * 1.7, 1.2, 2.1, 0.3, 1.8, BLACK); // heel
    c.box(0, s * 1.7, 2.4, 2.1, 1.3, 3.4, u); // shin
    c.box(0.5, s * 1.7, 0.6, 1.8, 2.2, 1.3, DARK); // knee pad
    c.box(0, s * 1.7, 2.7, 2.3, 4.6, 3.2, u); // thigh
  }
  c.box(0, 0, 3.4, 5.6, 5.6, 0.9, BLACK); // belt
  for (const s of [-1, 1]) c.box(2, s * 2.2, 1.3, 1.5, 5.4, 1.8, DARK); // belt pouches
  c.box(-2, 0, 1, 2.6, 4.9, 1.6, DARK); // rear pouch
  c.box(0, 0, 3.6, 5.8, 6.5, 3.6, u); // torso
  c.box(0.4, 0, 3.9, 5.6, 6.9, 3.2, v); // plate carrier
  for (const y of [-1.8, 0, 1.8]) c.box(2.5, y, 1, 1.5, 7, 1.7, DARK); // chest pouches
  c.box(2.5, 0, 0.5, 4.4, 9, 0.8, STEEL); // collar plate
  c.box(-2.7, 0, 2.6, 5, 6.8, 3.8, DARK); // backpack
  c.box(-3.6, 0, 1, 4, 9.2, 0.9, OLIVE); // rolled mat on top
  for (const s of [-1, 1]) c.box(0, s * 3.2, 2.6, 1.8, 8.8, 1.5, v); // shoulder pads
  c.box(0, 0, 1.6, 1.8, 10.2, 0.8, SKIN); // neck
  c.box(0.3, 0, 3, 2.9, 10.8, 2.7, SKIN); // head
  c.box(1.8, 0, 0.5, 2.6, 11.7, 0.9, GLASS); // goggles
  c.box(0.1, 0, 3.7, 3.7, 12.3, 1.5, h); // helmet shell
  c.box(0.1, 0, 3.2, 3.2, 13.7, 0.7, h);
  c.box(1.9, 0, 0.8, 3.6, 13, 0.6, DARK); // helmet front edge
  c.box(-1.7, 0, 0.7, 3.6, 12.2, 1.1, DARK); // helmet rear
  // arms: upper arm down from the shoulder, forearm forward to the hands, gloves
  const [rx, ry, rz] = shoulder || HAND_R, [lx, ly, lz] = shoulder ? [shoulder[0] + 3.4, 0.4, shoulder[2] - 0.4] : HAND_L;
  c.box(0.6, 3.5, 1.7, 1.7, 6.2, 2.8, u); // right upper arm
  c.box((0.6 + rx) / 2 + 0.4, (3.5 + ry) / 2 + 0.3, Math.max(1.8, rx - 0.6 + 1), 1.6, rz - 0.9, 1.6, u); // right forearm
  c.box(rx + 0.2, ry, 1.9, 1.9, rz - 0.9, 1.8, BLACK); // right glove
  c.box(0.8, -3.2, 1.7, 1.7, 6.3, 2.7, u); // left upper arm
  c.box((0.8 + lx) / 2 + 0.2, (-3.2 + ly) / 2, Math.max(1.8, lx - 0.8 + 1), 1.6, lz - 0.9, 1.6, u); // left forearm
  c.box(lx + 0.2, ly, 1.9, 1.9, lz - 0.9, 1.8, BLACK); // left glove
  if (!armed) c.box(5, 0, 1, 1, 0, 0.1, u);
}

/** Assault rifle (also the fallback): receiver, handguard, barrel with flash hider, curved magazine, stock, optic. */
function rifle(c) {
  c.box(5.6, 1.3, 7, 1.5, 6.2, 1.9, BLACK); // receiver
  c.box(0.6, 1.3, 4.2, 1.2, 6.2, 1.8, DARK); // stock
  c.box(-1.8, 1.3, 0.8, 1.3, 5.9, 2.4, STEEL); // butt plate
  c.box(11.6, 1.3, 5.2, 1.5, 6.3, 1.6, DARK); // handguard
  c.tube(14, 19.5, 1.3, 7, 0.38, BLACK); // barrel
  c.tube(19.5, 21.2, 1.3, 7, 0.6, STEEL); // flash hider
  c.prism([[6.3, 6.2], [8.4, 6.2], [9.4, 3.8], [7.7, 3.8]], 0.7, 1.9, DARK); // curved magazine
  c.box(3.6, 1.3, 1.4, 1.2, 4.4, 2, BLACK); // pistol grip
  c.box(6.2, 1.3, 3.4, 1.1, 8.1, 0.9, BLACK); // optic
  c.box(6.2, 1.3, 1, 0.9, 9, 0.7, GLASS);
  c.box(13, 1.3, 0.6, 0.6, 7.7, 0.9, BLACK); // front sight
}

/** Submachine gun (Gangster): short boxy body, short barrel, straight magazine, wire stock. */
function smg(c) {
  c.box(5.4, 1.3, 5.6, 1.5, 6.2, 1.8, BLACK);
  c.box(8.6, 1.3, 1.4, 1.7, 6.1, 2, DARK); // barrel shroud
  c.tube(9.2, 11.4, 1.3, 7, 0.3, BLACK);
  c.box(5, 1.3, 1.3, 1.1, 3.4, 2.8, DARK); // straight magazine
  c.box(3.1, 1.3, 1.4, 1.1, 4.4, 1.8, BLACK); // grip
  c.box(1.1, 1.3, 3.4, 0.4, 6.8, 0.4, STEEL); c.box(-0.5, 1.3, 0.4, 0.4, 5.6, 1.6, STEEL); // folded wire stock
  c.box(5.6, 1.3, 2, 1, 8, 0.6, BLACK); // top rail
}

/** Sniper rifle (Scharfschuetze): long heavy barrel, big scope, bipod, thick stock with cheek rest. */
function sniper(c) {
  c.box(5, 1.3, 7, 1.5, 6.2, 1.9, DARK); // action
  c.box(-0.2, 1.3, 6, 1.5, 5.9, 2.3, OLIVE); // stock
  c.box(0.2, 1.3, 3, 1.5, 8.1, 0.9, OLIVE); // cheek rest
  c.box(-3.2, 1.3, 0.8, 1.5, 5.6, 2.7, BLACK); // butt pad
  c.tube(8.5, 26, 1.3, 7.2, 0.42, BLACK); // long barrel
  c.tube(26, 28.4, 1.3, 7.2, 0.7, STEEL); // muzzle brake
  c.tube(4, 10.4, 1.3, 8.9, 0.8, BLACK); // scope
  c.tube(3.4, 4.2, 1.3, 8.9, 1, DARK); c.tube(10.2, 11.2, 1.3, 8.9, 1.05, DARK); // scope bells
  c.box(5.3, 1.3, 0.9, 0.9, 7.8, 1.1, STEEL); c.box(9.2, 1.3, 0.9, 0.9, 7.8, 1.1, STEEL); // rings
  c.prism([[13.4, 6.8], [14.2, 6.8], [15.8, 3.4], [15, 3.4]], 0.4, 0.9, STEEL); c.prism([[13.4, 6.8], [14.2, 6.8], [15.8, 3.4], [15, 3.4]], 1.7, 2.2, STEEL); // bipod
  c.box(5.6, 1.3, 1.4, 1.1, 4.4, 1.8, BLACK); c.box(7.4, 1.3, 2.2, 1.1, 4.8, 1.4, DARK); // grip, magazine
}

/** Stinger (Luftabwehr): shoulder tube with a seeker head, grip stock and sight. */
function stinger(c) {
  c.tube(-4, 12, 2.5, 8.7, 1.25, OLIVE); // launch tube on the shoulder
  c.tube(-4.6, -4, 2.5, 8.7, 1.45, DARK); // rear cap
  c.tube(12, 13.5, 2.5, 8.7, 1.4, DARK); // front ring
  c.tube(13.5, 16.8, 2.5, 8.7, 0.85, STEEL); // seeker head
  c.box(15.8, 2.5, 1.2, 1.2, 8.1, 1.2, BLACK);
  c.box(4.4, 1.6, 2.4, 1.6, 6.2, 2.1, DARK); // grip stock
  c.box(2.8, 1.6, 1.2, 1.1, 4.8, 1.6, BLACK); // pistol grip
  c.box(6.6, 3.9, 2.4, 0.8, 8.9, 1.6, BLACK); // folded sight
  c.box(3.6, 3.6, 2.2, 1, 8.4, 1.4, STEEL); // battery unit
}

/** Grenade launcher: short thick barrel, revolving drum, wooden-style stock, sight. */
function launcher(c) {
  c.tube(7, 15.5, 1.3, 7, 1.0, DARK); // fat barrel
  c.tube(15.5, 16.8, 1.3, 7, 1.15, STEEL); // muzzle
  c.box(4.4, 1.3, 5.2, 1.8, 6, 2.2, BLACK); // frame
  c.wheel(7.2, 6.3, 1.7, 0.2, 2.4, STEEL); // revolving drum (axis sideways)
  c.wheel(7.2, 6.3, 0.9, -0.1, 2.7, BLACK);
  c.box(-0.4, 1.3, 4.6, 1.5, 6, 2, TAN); // stock
  c.box(3.2, 1.3, 1.4, 1.1, 4.4, 1.8, BLACK); // grip
  c.box(7.6, 1.3, 1.2, 1, 8.4, 1.3, BLACK); // rear sight
}

/** Javelin: fat launch tube on the shoulder with end covers and the command launch unit below. */
function javelin(c) {
  c.tube(-5, 12, 2.4, 8.7, 1.7, OLIVE); // launch tube
  c.tube(-5.6, -4.4, 2.4, 8.7, 1.95, DARK); // rear cover
  c.tube(11.4, 12.6, 2.4, 8.7, 1.95, DARK); // front cover
  c.box(4, 2.4, 5, 3, 5.4, 2.4, DARK); // command launch unit
  c.box(6.8, 2.4, 2.6, 2.4, 6.9, 1.7, BLACK); // thermal sight
  c.box(7.2, 2.4, 0.8, 1.9, 7.2, 1.2, GLASS);
  c.box(2.2, 1.3, 1.4, 1.1, 4.6, 1.8, BLACK); // grip
  c.box(-2.4, 2.4, 3.4, 1.2, 10.4, 0.6, STEEL); // carry strap
}

/** Flamethrower: two fuel tanks on the back, a hose, the gun with a nozzle and the pilot flame. */
function flame(c) {
  for (const s of [-1, 1]) {
    c.post(-4, s * 1.7, 1.5, 3, 7.2, '#8a3a22'); // tank
    c.post(-4, s * 1.7, 1.7, 3, 0.7, STEEL); c.post(-4, s * 1.7, 1.7, 9.7, 0.7, STEEL); // bands
  }
  c.box(-4, 0, 1.4, 2.4, 9.8, 0.9, STEEL); // valve block
  c.tube(0, 3, 3.6, 8.6, 0.3, BLACK); // hose
  c.box(4, 3.4, 2, 0.6, 6.2, 2.5, BLACK); // hose down to the gun
  c.box(5.8, 1.3, 6.5, 1.5, 6.2, 1.8, DARK); // gun body
  c.tube(9, 16, 1.3, 7.1, 0.55, STEEL); // barrel
  c.tube(16, 17.4, 1.3, 7.1, 0.8, BLACK); // nozzle
  c.box(18, 1.3, 1.8, 1.8, 6.4, 1.8, ORANGE); // pilot flame
  c.box(18.8, 1.3, 1, 1.1, 6.8, 1, '#ffd36b');
  c.box(3.6, 1.3, 1.4, 1.1, 4.4, 1.8, BLACK); // grip
}

/** Pump shotgun (kept for old tests): barrel with tube magazine and pump. */
function shotgun(c) {
  c.box(5, 1.3, 6, 1.5, 6.2, 1.8, DARK);
  c.tube(8, 17, 1.3, 7.1, 0.42, BLACK);
  c.tube(8, 15, 1.3, 6.5, 0.4, STEEL);
  c.box(11, 1.3, 3, 1.5, 5.7, 1.2, TAN); // pump
  c.box(0.2, 1.3, 5, 1.3, 5.9, 2.2, TAN); // stock
  c.box(3.2, 1.3, 1.4, 1.1, 4.4, 1.8, BLACK);
}

const GUNS = { ak: rifle, uzi: smg, snp: sniper, pzf: stinger, gl: launcher, jav: javelin, flame, sg: shotgun };
const SHOULDER = new Set(['pzf', 'jav']); // carried on the shoulder: the right hand holds a lower grip, the left steadies

/** Builds one soldier into group g. weapon = key of WEAPONS ('' = no weapon in the hands). */
export function buildSoldier({ g, mat, S, sh, armed, weapon }) {
  const key = weapon ? Object.keys(GUNS).find((k) => weapon.startsWith(k)) || 'ak' : '';
  const gun = armed && key ? GUNS[key] : null;
  const c = collector(S);
  body(c, sh.T, sh.C, sh.D, !!gun, gun && SHOULDER.has(key) ? [3.8, 3, 6.8] : null);
  if (gun) gun(c);
  c.flush(g, mat);
}

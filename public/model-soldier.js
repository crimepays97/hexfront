// model-soldier.js - the infantry soldier: one jointed body for everybody and, separately, one model per weapon in his hands.
// A skeleton: pelvis - hip, knee, ankle on each side - chest (turns at the waist) - neck - shoulder and elbow on each side.
// The shapes stay faceted hulls (plastic army men, a little more real), no spheres. Proportions of a man 18 units tall:
// head 3.15 (a sixth), legs 8.4 (47 %), shoulders 6.75, hips 4.45 (sturdy: muscular, not taller); weapons are about 1.3 times their real size (never longer than the man).
// Units are field units: x forward, y sideways (+ = right), z height (feet at 0). Everything is merged per rigid part.
import { rockBack } from './rock-back.js';
import * as THREE from 'three';
import { levelPart } from './model-level.js';
import { fitPart, fitTag } from './model-fit.js';
import { collector, pivotGroup } from './model-tank.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildHorse, poseHorse, SEAT_HIP, RIDE } from './model-horse.js';
import { hasRole, roleOf, TF_HOLD, TF_GUNS, TF_EXTRA, TF_BACK, tfMesh, tfPelvis, tfThigh, tfShin, tfFoot, tfChest, tfHead, tfUpperArm, tfForearm } from './model-tf.js';
import './model-krasny.js'; // adds the soldiers of Krasny Vektor to those parts
import './model-cartel.js'; // and the men of La Familia
import './model-worker.js'; // the workers of the yard
import './model-vip.js'; // the VIPs of the other factions (vip.js)
import { VIP_W } from './vip.js';
import './model-freedom.js'; // and the fighters of Nunca Voltar

const BLACK = '#17191a', DARK = '#2a2e30', STEEL = '#4a5257', OLIVE = '#4a5238', TAN = '#8a7a58', SKIN = '#c9a07e', GLASS = '#1d3a46', ORANGE = '#ff9b3d', RED = '#d32f2f';

// ---- the skeleton (rest pose: standing straight, arms hanging) ----
const HIPZ = 8.4, HIPY = 1.08, KNEEZ = 4.5, ANK = 1.0, L1 = HIPZ - KNEEZ, L2 = KNEEZ - ANK; // thigh 3.9, shin 3.5
const WAISTZ = 10.0, NECKP = [0.2, 0, 15.0], SHY = 2.45, SHZ = 14.2, LA = 3.4, LF = 3.3; // upper arm 3.4, elbow to the palm 3.3
const FIELD = 2.88; // a soldier is drawn this many times larger than the field (USC in render3d.js): field speed / FIELD = his own speed

// ---- faceted shapes (convex hulls of a few rings): a little more body than boxes, still low poly and hard edged ----
const K = Math.cos(Math.PI / 8);
/** Octagon ring around centre (cx, cy, cz): w wide (sideways), d deep (forward). */
const ring = (cx, cy, cz, w, d) => Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) * Math.PI / 4; return [cx + Math.cos(a) * d / 2 / K, cy + Math.sin(a) * w / 2 / K, cz]; });
/** A stack of rings = one solid: rows [z, w, d, dx] around centre (cx, cy); dx pushes one ring forward or back. */
const loft = (c, cx, cy, rows, col) => c.hull(rows.flatMap(([z, w, d, dx = 0]) => ring(cx + dx, cy, z, w, d)), col);
/** A limb from p0 to p1 with a rectangular-ish section w0 x d0 at p0 and w1 x d1 at p1. */
function limb2(c, p0, p1, w0, d0, w1, d1, col) {
  const ax = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], L = Math.hypot(...ax) || 1, a = ax.map((v) => v / L);
  let r = Math.abs(a[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]; const dp = r[0] * a[0] + r[1] * a[1] + r[2] * a[2];
  let f = [r[0] - a[0] * dp, r[1] - a[1] * dp, r[2] - a[2] * dp]; const fl = Math.hypot(...f) || 1; f = f.map((v) => v / fl);
  const s = [a[1] * f[2] - a[2] * f[1], a[2] * f[0] - a[0] * f[2], a[0] * f[1] - a[1] * f[0]], pts = [];
  for (const [p, w, d] of [[p0, w0, d0], [p1, w1, d1]]) for (let i = 0; i < 8; i++) { const an = (i + 0.5) * Math.PI / 4, cf = Math.cos(an) * d / 2 / K, cs = Math.sin(an) * w / 2 / K; pts.push([p[0] + f[0] * cf + s[0] * cs, p[1] + f[1] * cf + s[1] * cs, p[2] + f[2] * cf + s[2] * cs]); }
  c.hull(pts, col);
}

/** Pelvis with the belt and its pouches (moves with the hips). */
function pelvis(c, u, gang) {
  loft(c, 0, 0, [[7.9, 2.9, 2.1], [8.9, 4.1, 2.65], [10.2, 3.65, 2.45]], u);
  loft(c, 0, 0, [[9.55, 4.0, 2.72], [10.0, 3.9, 2.65]], BLACK); // belt
  if (gang) return;
  for (const s of [-1, 1]) c.box(1.1, s * 1.35, 0.7, 1.0, 8.85, 0.85, DARK); // belt pouches
  c.box(-1.4, 0, 0.7, 1.9, 8.8, 0.9, DARK); // rear pouch
}

/** Chest, backpack, neck (c) and the head (hc, its own group on the neck). u = uniform, v = vest, h = helmet.
 *  gang: the Hoodlum - open jacket instead of plate carrier and backpack, bare head with short hair, sunglasses, a cloth over mouth and nose. */
function torso(c, u, v, h, gang, hc, pack = true, rek = null, ush = false, che = false, dig = false, agt = false, ama = false, eli = false, smu = false) {
  loft(c, 0, 0, [[9.8, 3.5, 2.3], [11.2, 3.9, 2.6], [12.7, 4.9, 3.15], [13.8, 5.1, 3.05], [14.6, 3.9, 2.2]], u); // narrow at the waist, broad at the shoulders, sloping to the neck
  limb2(c, [0.05, 0, 14.3], [0.25, 0, 15.3], 1.5, 1.5, 1.3, 1.3, SKIN); // neck
  if (rek) { rekTorso(c, hc, rek); return; }
  if (che) { guerrillaGear(c, hc); return; }
  if (dig) { diggerGear(c, hc); return; }
  if (agt) { agentGear(c, hc); return; }
  if (eli) { eliteGear(c, hc); return; }
  if (smu) { (smu === 'sic' ? sicarioGear : smu === 'erp' ? extortGear : smu === 'bos' ? bossGear : smugglerGear)(c, hc, v); return; }
  if (ama) { amateurGear(c, hc, v); return; }
  if (gang) {
    for (const s of [-1, 1]) loft(c, 0.15, s * 1.45, [[10.1, 2.0, 2.8], [12.6, 2.4, 3.5], [14.0, 2.4, 3.2], [14.55, 1.8, 2.3]], v); // open jacket, two halves
    loft(c, -1.15, 0, [[13.9, 3.2, 1.4], [15.0, 2.4, 1.5]], v); // hood bunched up at the neck
    loft(c, 0.1, 0, [[9.95, 4.5, 3.1], [10.45, 4.6, 3.2]], DARK); // knitted hem of the jacket
    for (const s of [-1, 1]) {
      c.box(1.78, s * 1.5, 0.22, 1.15, 10.8, 0.9, DARK); // jacket pockets
      limb2(c, [1.62, s * 0.5, 10.5], [1.45, s * 0.62, 14.3], 0.22, 0.22, 0.22, 0.22, DARK); // the open zip down both edges
    }
    loft(hc, 0.3, 0, [[15.0, 1.45, 1.6], [15.7, 1.95, 2.25], [16.6, 2.05, 2.4], [17.3, 1.8, 2.1], [17.65, 1.1, 1.3]], SKIN); // head
    loft(hc, 0.2, 0, [[16.75, 2.2, 2.6], [17.5, 2.05, 2.3], [17.95, 1.2, 1.4]], BLACK); // short hair on top
    loft(hc, -0.75, 0, [[15.9, 1.9, 1.0], [16.9, 2.1, 1.2]], BLACK); // and at the back
    face(hc, SKIN, RED);
    hc.box(1.42, 0, 0.3, 1.85, 16.35, 0.42, BLACK); // dark sunglasses
    for (const s of [-1, 1]) hc.box(0.75, s * 1.06, 1.3, 0.1, 16.5, 0.14, BLACK); // their temples back to the ears
    loft(hc, 0.4, 0, [[14.95, 1.65, 1.95], [15.95, 2.15, 2.45]], RED); // the cloth over mouth and nose, tied round the head
    hc.box(1.35, 0, 0.3, 1.2, 14.45, 0.6, RED); // its tip hanging under the chin
    hc.box(-1.0, 0, 0.45, 0.6, 15.35, 0.6, RED); // the knot at the back
    return;
  }
  loft(c, 0.12, 0, [[10.9, 4.1, 3.2], [12.6, 5.05, 3.75], [13.9, 4.9, 3.5], [14.4, 3.6, 2.6]], v); // plate carrier
  for (const y of [-1.25, 0, 1.25]) c.box(2.05, y, 0.6, 1.0, 11.1, 1.15, DARK); // chest pouches
  c.box(1.95, 0, 0.35, 2.7, 13.0, 0.5, STEEL); // collar plate
  if (pack) {
    loft(c, -2.4, 0, [[10.9, 2.9, 1.2], [11.6, 3.4, 1.6], [13.4, 3.3, 1.55], [14.05, 2.8, 1.25]], DARK); // backpack: a soft sack, fuller in the middle
    loft(c, -2.48, 0, [[13.55, 3.5, 1.75], [14.15, 3.3, 1.6], [14.4, 2.4, 1.05]], OLIVE); // its lid
    c.box(-3.32, 0, 0.42, 2.1, 11.3, 1.35, OLIVE); // outer pocket
    for (const s of [-1, 1]) {
      loft(c, -2.4, s * 1.9, [[11.2, 0.75, 1.15], [12.5, 0.75, 1.15], [12.85, 0.5, 0.8]], OLIVE); // side pockets
      c.box(-3.3, s * 0.75, 0.14, 0.26, 12.75, 1.5, BLACK); // lid straps
      c.box(-2.5, s * 1.25, 1.05, 0.2, 14.4, 0.95, BLACK); // straps round the mat
    }
    limb2(c, [-2.5, -2.05, 14.87], [-2.5, 2.05, 14.87], 0.85, 0.85, 0.85, 0.85, OLIVE); // rolled mat on top
  }
  loft(hc, 0.3, 0, [[15.0, 1.25, 1.45, 0.22], [15.45, 1.8, 2.15, 0.12], [16.1, 2.1, 2.4], [16.6, 2.1, 2.45], [17.4, 1.8, 2.1], [17.75, 1.1, 1.3]], SKIN); // head with a chin and a jaw
  face(hc, SKIN);
  hc.box(1.38, 0, 0.3, 2.0, 16.28, 0.56, DARK); // goggles: the frame
  for (const s of [-1, 1]) hc.box(1.5, s * 0.5, 0.2, 0.74, 16.36, 0.4, GLASS); // and two lenses
  loft(hc, 0.3, 0, [[16.36, 2.24, 2.56], [16.62, 2.24, 2.58]], DARK); // their strap round the head
  for (const s of [-1, 1]) limb2(hc, [0.45, s * 1.08, 16.6], [1.0, s * 0.72, 15.2], 0.14, 0.34, 0.14, 0.3, DARK); // chin strap down both cheeks
  hc.box(1.22, 0, 0.5, 1.2, 14.98, 0.3, DARK); // and its cup under the chin
  if (ush) { krasnyHead(c, hc); return; }
  loft(hc, 0.2, 0, [[16.55, 2.75, 3.1], [17.25, 2.8, 3.2], [17.85, 2.3, 2.65], [18.15, 1.3, 1.5]], h); // helmet shell
  hc.box(1.55, 0, 0.5, 2.3, 16.85, 0.28, DARK); // helmet front edge
  loft(hc, -0.95, 0, [[15.95, 2.3, 0.8], [16.6, 2.5, 1.0]], DARK); // helmet rear with the strap
}

const KRED = '#c4161c', FUR = '#2b2420', FURL = '#443830', WOOD = '#4a2a16';
/** Krasny Vektor sniper: a dark fur ushanka (ear flaps tied up, red star badge) instead of the western helmet, and a red scarf at the neck. */
function krasnyHead(c, hc) {
  loft(hc, 0.15, 0, [[16.45, 2.9, 3.25], [17.2, 3.0, 3.4], [17.95, 2.7, 3.0], [18.45, 1.7, 1.9]], FUR); // fat fur crown, taller than a helmet
  loft(hc, 0.55, 0, [[16.5, 2.7, 0.9], [17.1, 2.8, 1.0]], FURL); // fur band over the brow
  for (const s of [-1, 1]) loft(hc, -0.1, s * 1.5, [[16.6, 0.9, 1.7], [17.5, 1.1, 2.0]], FURL); // ear flaps tied up at the sides
  hc.box(1.9, 0, 0.3, 0.7, 17.15, 0.7, KRED); // red star badge on the front
  hc.box(1.95, 0, 0.2, 0.3, 17.15, 0.35, '#e8c040');
  hc.box(1.28, 0, 0.5, 1.2, 14.98, 0.3, DARK); // chin
  loft(c, 0.3, 0, [[14.0, 3.7, 2.7], [14.9, 3.1, 2.4], [15.35, 2.2, 2.0]], KRED); // thick red scarf round the neck and shoulders
  c.box(1.25, 0, 0.5, 1.6, 14.0, 1.0, KRED); // its end hanging on the chest
  // elite sniper look (Ben 19.12.2026): a ghillie mantle with cloth strips over the shoulders and back, a hood bunched at the neck and a pale face wrap; different from the Elite soldier's black armour and balaclava
  const GH = ['#47543f', '#5c6a4a', '#39452f', '#6e7a58'];
  loft(c, -0.1, 0, [[12.3, 6.6, 4.9], [13.7, 6.9, 4.7], [14.6, 4.6, 3.2]], GH[0]); // the mantle over the shoulders
  loft(c, -1.3, 0, [[13.0, 3.4, 2.0], [15.1, 3.0, 2.2], [15.8, 1.6, 1.4]], GH[2]); // hood bunched up at the back of the neck
  for (let i = 0; i < 9; i++) c.box(-2.0 - (i % 3) * 0.35, -3.6 + i * 0.9, 0.4, 0.7, 10.6 - (i % 4) * 0.9, 2.6 + (i % 3) * 0.7, GH[i % 4]); // torn cloth strips hanging down the back
  for (let i = 0; i < 6; i++) c.box(0.2, (i < 3 ? -1 : 1) * (3.6 + (i % 3) * 0.6), 0.5, 0.7, 13.0 - (i % 2) * 0.5, 1.5, GH[(i + 1) % 4]); // and short ones lying on both shoulders
  loft(hc, 0.4, 0, [[14.95, 1.65, 1.95], [15.95, 2.15, 2.45]], '#8f9a8a'); // pale face wrap over mouth and nose
}

const CHE_SHIRT = '#cfc9b6', CHE_JACKET = '#59623f', CHE_TROUSERS = '#3b4048', CHE_HAIR = '#1b1411', CHE_STRAP = '#5b4529';
/** The Guerrilla of the rebels (card gue, a battle-hardened civilian with a touch of Che Guevara): light shirt (the base torso), olive field jacket worn open, crossed rucksack straps with a small
 *  canvas pack, a thick dark curly mop and a full beard under a black beret with a small red and yellow star. No uniform, no helmet, no plate carrier. */
function guerrillaGear(c, hc) {
  for (const s of [-1, 1]) {
    loft(c, 0.15, s * 1.75, [[9.6, 2.1, 3.2], [11.2, 2.3, 3.55], [12.7, 2.7, 3.75], [13.85, 2.6, 3.4], [14.5, 1.9, 2.4]], CHE_JACKET); // open field jacket, two halves
    c.box(1.95, s * 1.85, 0.3, 1.2, 11.2, 1.1, CHE_JACKET); c.box(2.0, s * 1.85, 0.2, 1.25, 12.0, 0.25, DARK); // chest pocket with its flap
    c.box(1.8, s * 1.9, 0.3, 1.4, 9.9, 1.0, '#4a5234'); // hip pocket
    loft(c, 0.3, s * 1.05, [[14.0, 1.2, 1.9], [14.85, 1.3, 2.0], [15.25, 0.8, 1.3]], CHE_JACKET); // collar, standing up a little
    limb2(c, [1.9, s * 1.2, 14.4], [2.1, s * 1.95, 10.5], 0.55, 0.45, 0.55, 0.45, CHE_STRAP); // rucksack strap over the shoulder and down the chest
  }
  c.box(1.45, 0, 0.3, 1.3, 14.2, 1.7, SKIN); // the open shirt collar: a bit of chest
  loft(c, -2.4, 0, [[10.6, 3.3, 1.5], [11.4, 3.7, 1.9], [13.0, 3.6, 1.8], [13.5, 3.0, 1.4]], '#6b6246'); // small worn canvas pack, held by the straps
  c.box(-3.4, 0, 0.5, 2.6, 11.0, 1.2, '#4f4a36'); // its flap pocket
  limb2(c, [-2.5, -1.9, 13.4], [-2.5, 1.9, 13.4], 0.8, 0.8, 0.8, 0.8, '#4f4a36'); // blanket rolled on top
  // head: dark curly mop, full beard, black beret
  loft(hc, 0.3, 0, [[15.0, 1.25, 1.45, 0.22], [15.45, 1.8, 2.15, 0.12], [16.1, 2.1, 2.4], [16.6, 2.1, 2.45], [17.4, 1.8, 2.1], [17.75, 1.1, 1.3]], SKIN); // head
  face(hc, SKIN);
  loft(hc, 0.1, 0, [[16.8, 2.6, 2.7], [17.2, 2.95, 3.15], [17.8, 2.6, 2.85], [18.1, 1.7, 1.9]], CHE_HAIR); // thick hair under the beret (a fringe above the brows)
  loft(hc, -0.2, 0, [[15.3, 2.2, 1.6], [16.3, 2.7, 1.8], [17.0, 2.9, 2.0]], CHE_HAIR); // curls at the back, down to the neck
  for (const s of [-1, 1]) {
    for (const [x, z, w] of [[0.35, 16.9, 0.9], [-0.35, 16.3, 1.0], [-0.9, 15.7, 1.0]]) hc.box(x, s * 1.35, 0.9, w, z, 0.8, CHE_HAIR); // curls over the ears
    hc.box(1.25, s * 1.05, 0.5, 0.5, 16.2, 1.1, CHE_HAIR); // sideburns
    hc.box(1.42, s * 0.55, 0.3, 0.32, 16.3, 0.3, BLACK); // eyes
    hc.box(1.45, s * 0.55, 0.3, 0.75, 16.65, 0.2, CHE_HAIR); // strong brows
  }
  loft(hc, 0.65, 0, [[14.75, 1.3, 1.5], [15.3, 2.25, 2.1], [15.75, 2.3, 2.15], [15.95, 2.05, 1.9]], CHE_HAIR); // the full beard, fuller at the chin
  hc.box(1.7, 0, 0.35, 1.5, 15.9, 0.32, CHE_HAIR); // moustache
  loft(hc, -0.15, 0.3, [[17.0, 3.1, 3.35], [17.5, 3.55, 3.8], [17.95, 3.7, 4.0], [18.25, 3.1, 3.3]], BLACK); // black beret, wide and flat, pushed back
  loft(hc, 0.1, 0.15, [[16.8, 2.6, 2.95], [17.3, 2.65, 3.0]], BLACK); // its band
  loft(hc, -0.1, 1.5, [[16.9, 1.7, 2.6], [17.5, 1.9, 2.8]], BLACK); // drooping a little over the right ear
  hc.box(1.78, 0, 0.3, 0.5, 17.5, 0.5, KRED); // small star badge at the front
  hc.box(1.83, 0, 0.2, 0.22, 17.5, 0.22, '#e8c040');
}
const ELI_CAM = '#596138', ELI_PANTS = '#555a38', ELI_RED = '#86472a', ELI_DK = '#323d22', ELI_VEST = '#1b1d1e', ELI_BALA = '#1e2433', ELI_GLOVE = '#33402b';
/** The Elite soldier of Krasny Vektor (card eli, after the Spetsnaz): green-brown-red camouflage uniform (the base torso), a black plate carrier with ammunition pouches on the belt,
 *  fingerless green gloves, a dark balaclava with only the eyes free and a black beret with a small orange badge. */
function eliteGear(c, hc) {
  for (const [y, z, w, h] of [[-3.0, 10.4, 1.7, 1.2], [2.2, 11.6, 1.5, 1.4], [-1.2, 13.1, 1.6, 1.0], [3.3, 13.4, 1.2, 0.9]]) c.box(1.25, y, 0.5, w, z, h, y < 0 ? ELI_RED : ELI_DK); // camouflage patches on the chest and waist
  loft(c, 0.14, 0, [[9.8, 4.9, 3.9], [11.6, 6.0, 4.5], [13.6, 6.1, 4.3], [14.5, 4.3, 3.0]], ELI_VEST); // heavy black body armour: broader and deeper than the plain soldier's vest
  c.box(3.0, 0, 0.6, 5.2, 9.9, 3.8, '#24272a'); // front plate
  for (const s of [-1, 1]) {
    loft(c, 0.1, s * 5.3, [[11.8, 1.3, 1.9], [13.6, 1.5, 2.1], [14.3, 1.1, 1.5]], ELI_VEST); // shoulder pads: the armour reaches out over the shoulders
  }
  c.box(-0.6, 0, 1.4, 4.4, 14.1, 0.8, '#24272a'); // neck guard / collar
  for (const y of [-1.6, 0, 1.6]) c.box(3.5, y, 0.7, 1.3, 10.4, 1.4, '#303437'); // three magazine pouches on the front plate
  loft(c, 0.1, 0, [[9.2, 3.7, 2.7], [9.9, 3.8, 2.75]], '#2c3022'); // belt
  for (const y of [-2.6, -1.1, 1.1, 2.6]) c.box(1.9, y, 0.8, 1.3, 9.4, 1.5, y < 0 ? '#6b6648' : '#40482c'); // pouches on the belt
  loft(c, -1.6, 0, [[10.8, 3.2, 1.0], [13.4, 3.4, 1.1]], ELI_VEST); // the back of the vest
  for (const s of [-1, 1]) c.box(0.2, s * 5.1, 0.5, 1.0, 13.4, 0.9, s < 0 ? '#2b4a8a' : '#a22a30'); // small flag patch on the shoulder (right side drawn red-white-blue by two boxes)
  // head: dark balaclava with the eyes free, black beret with an orange badge
  loft(hc, 0.3, 0, [[15.0, 1.25, 1.45, 0.22], [15.45, 1.8, 2.15, 0.12], [16.1, 2.1, 2.4], [16.6, 2.1, 2.45], [17.4, 1.8, 2.1], [17.75, 1.1, 1.3]], ELI_BALA);
  hc.box(1.5, 0, 0.3, 1.6, 16.4, 0.55, SKIN); // the eye slit: a band of skin
  for (const s of [-1, 1]) { hc.box(1.78, s * 0.6, 0.2, 0.34, 16.45, 0.3, BLACK); hc.box(1.8, s * 0.6, 0.2, 0.8, 16.8, 0.2, ELI_BALA); } // eyes and brows
  loft(hc, -0.15, 0.2, [[17.0, 3.1, 3.35], [17.5, 3.55, 3.8], [17.95, 3.7, 4.0], [18.25, 3.1, 3.3]], BLACK); // black beret
  loft(hc, 0.1, 0.1, [[16.8, 2.6, 2.95], [17.3, 2.65, 3.0]], BLACK);
  hc.box(1.78, 0.9, 0.5, 0.55, 17.5, 0.55, '#d9701c'); // orange badge at the front
}
/** The Elite soldier's rifle: an AK with wooden furniture and a scope. */
function eliRifle(c) {
  rifle(c);
  c.box(11.9, 1.3, 5.6, 1.7, 6.3, 1.5, '#8a5a2c'); // wooden handguard
  limb2(c, [-0.2, 1.3, 6.0], [4.4, 1.3, 6.4], 1.1, 1.0, 1.7, 1.2, '#8a5a2c'); // wooden stock
  c.tube(4.6, 9.2, 1.3, 8.4, 0.62, BLACK); // scope tube on its mount
  c.box(4.4, 1.3, 0.8, 0.8, 7.5, 0.5, DARK); c.box(8.6, 1.3, 0.8, 0.8, 7.5, 0.5, DARK);
}
const SMU_COAT = '#6b5a3c', SMU_COAT_D = '#554730', SMU_PANTS = '#2b2a2e', SMU_HAT = '#2a2522', SMU_BAG = '#3b4a3a', CASH = '#6fa86a';
/** The Smuggler of the Drug Cartel (card smu): a long brown coat over a light shirt, a dark fedora, sunglasses, a gold chain, and a fat duffel bag stuffed with cash on his back. A small pistol in one hand. */
function smugglerGear(c, hc) {
  for (const s of [-1, 1]) loft(c, 0.12, s * 1.7, [[8.0, 2.2, 3.4], [10.0, 2.3, 3.55], [12.6, 2.8, 3.8], [13.9, 2.7, 3.4], [14.5, 1.9, 2.4]], SMU_COAT); // the coat, two halves, reaching down below the waist
  loft(c, 0.05, 0, [[5.6, 4.6, 3.6], [8.0, 4.3, 3.4]], SMU_COAT_D); // coat skirt over the hips
  c.box(1.65, 0, 0.3, 1.6, 9.6, 5.0, '#d8d2c0'); // the light shirt between the lapels
  for (const s of [-1, 1]) limb2(c, [1.95, s * 1.1, 14.3], [2.0, s * 0.45, 9.0], 0.5, 0.4, 0.5, 0.4, SMU_COAT_D); // lapels
  c.box(2.0, 0, 0.3, 0.8, 11.4, 0.5, '#d9b441'); // gold chain
  limb2(c, [-2.8, -2.9, 12.4], [-2.8, 2.9, 12.4], 0.9, 0.9, 0.9, 0.9, SMU_BAG); // handles over the shoulders
  loft(c, -3.0, 0, [[8.6, 3.4, 1.9], [10.0, 4.0, 2.3], [12.8, 4.1, 2.35], [13.6, 3.3, 1.9]], SMU_BAG); // the duffel bag, fat
  c.box(-4.05, 0, 0.6, 3.6, 12.4, 0.6, '#444f43'); c.box(-4.1, 0, 0.5, 2.4, 9.4, 1.2, '#2f3a2e'); // its zipper seam and pocket, on the bag's back face (the bag ends at x = -4.18)
  for (const y of [-1.2, 0, 1.2]) c.box(-3.3, y, 1.0, 0.9, 12.9, 1.0, CASH); // bundles of banknotes sticking out of the top
  c.box(-4.2, 0, 0.35, 3.2, 11.0, 0.6, CASH); // a band of notes under the flap
  // head: sunglasses, a short beard shadow, dark fedora
  loft(hc, 0.3, 0, [[15.0, 1.25, 1.45, 0.22], [15.45, 1.8, 2.15, 0.12], [16.1, 2.1, 2.4], [16.6, 2.1, 2.45], [17.4, 1.8, 2.1], [17.75, 1.1, 1.3]], SKIN);
  face(hc, SKIN);
  hc.box(1.42, 0, 0.3, 1.9, 16.35, 0.46, BLACK); // sunglasses
  for (const s of [-1, 1]) hc.box(0.75, s * 1.06, 1.3, 0.1, 16.5, 0.14, BLACK);
  loft(hc, 0.55, 0, [[14.8, 1.3, 1.5], [15.4, 2.0, 2.0], [15.75, 1.9, 1.95]], '#3a2c22'); // dark stubble on the chin
  loft(hc, 0.1, 0, [[17.0, 2.5, 2.7], [18.2, 2.2, 2.4], [18.9, 1.4, 1.6]], SMU_HAT); // the crown of the fedora
  loft(hc, 0.1, 0, [[17.0, 4.0, 4.2], [17.3, 3.8, 4.0]], SMU_HAT); // its wide brim
  loft(hc, 0.1, 0, [[17.25, 2.55, 2.75], [17.65, 2.5, 2.7]], '#c9b06a'); // pale hat band
}
const SIC_JACKET = '#15161a', SIC_PANTS = '#202329', SIC_VEST = '#2c3036', SIC_HAIR = '#0f0c0a';
/** The Sicario of the Drug Cartel (card sic, tier II): a tailored black jacket over an open white shirt, a dark ballistic vest with magazine pouches and a team-coloured strap, gold chain, slicked-back hair, a trimmed beard and
 *  sunglasses. Much sharper than the Hoodlum; an AK-47 in both hands. Own-made look (Bene 19.12.2026: "looks more high-tier cartel"). */
function sicarioGear(c, hc, v) {
  for (const s of [-1, 1]) loft(c, 0.1, s * 1.7, [[8.0, 2.2, 3.4], [10.0, 2.3, 3.55], [12.6, 2.8, 3.8], [13.9, 2.7, 3.4], [14.5, 1.9, 2.4]], SIC_JACKET); // the jacket, two halves
  c.box(1.85, 0, 0.3, 1.5, 11.4, 4.2, '#ecebe4'); // the open white shirt
  for (const s of [-1, 1]) limb2(c, [2.0, s * 1.2, 14.4], [2.05, s * 0.45, 9.4], 0.5, 0.4, 0.5, 0.4, '#0b0b0d'); // lapels
  limb2(c, [2.15, -0.9, 14.0], [2.3, 0, 12.2], 0.18, 0.18, 0.18, 0.18, '#d9b441'); limb2(c, [2.3, 0, 12.2], [2.15, 0.9, 14.0], 0.18, 0.18, 0.18, 0.18, '#d9b441'); // gold chain
  loft(c, 0.12, 0, [[8.4, 4.6, 3.4], [11.0, 4.9, 3.6], [13.0, 4.5, 3.4]], SIC_VEST); // the ballistic vest over the jacket (front)
  for (const y of [-2.2, 0, 2.2]) { c.box(2.7, y, 1.1, 1.5, 9.2, 1.7, '#1b1e22'); c.box(2.75, y, 1.15, 0.35, 10.2, 1.5, '#3a3f46'); } // three magazine pouches
  c.box(2.6, 0, 0.5, 4.8, 12.4, 0.9, v); // a team-coloured chest band across the vest
  loft(hc, 0.3, 0, [[15.0, 1.3, 1.5, 0.22], [15.45, 1.85, 2.2, 0.12], [16.1, 2.15, 2.45], [16.6, 2.15, 2.5], [17.4, 1.85, 2.15], [17.75, 1.1, 1.3]], SKIN);
  face(hc, SKIN);
  hc.box(1.42, 0, 0.3, 1.9, 16.35, 0.46, BLACK); // sunglasses
  for (const s of [-1, 1]) hc.box(0.75, s * 1.06, 1.3, 0.1, 16.5, 0.14, BLACK);
  loft(hc, 0.5, 0, [[14.8, 1.3, 1.5], [15.4, 2.0, 2.0], [15.8, 1.9, 1.95]], '#2a2018'); // a trimmed beard
  loft(hc, 0.1, 0, [[17.0, 2.35, 2.55], [18.0, 2.1, 2.3], [18.5, 1.3, 1.5]], SIC_HAIR); // slicked-back hair
}
const ERP_JACKET = '#26262c', ERP_BALA = '#101114', ERP_PANTS = '#34383f';
/** The Protection racketeer of the Drug Cartel (card erp): a black balaclava with only the eyes free, a black leather jacket over a dark shirt, gold chains and a heavy ring. A pistol in one hand. */
function extortGear(c, hc) {
  for (const s of [-1, 1]) loft(c, 0.12, s * 1.7, [[8.4, 2.2, 3.4], [10.0, 2.4, 3.6], [12.6, 2.9, 3.9], [13.9, 2.8, 3.5], [14.5, 1.9, 2.4]], ERP_JACKET); // leather jacket, two halves, short
  c.box(1.7, 0, 0.3, 1.6, 9.6, 4.8, '#17181b'); // the dark shirt
  for (const s of [-1, 1]) { limb2(c, [1.95, s * 1.15, 14.3], [2.0, s * 0.5, 9.0], 0.55, 0.45, 0.55, 0.45, '#111214'); c.box(1.9, s * 2.4, 0.3, 1.5, 11.0, 1.0, '#303036'); } // lapels and chest pockets
  limb2(c, [2.0, -1.6, 13.9], [2.15, 0, 11.8], 0.18, 0.18, 0.18, 0.18, '#d9b441'); limb2(c, [2.15, 0, 11.8], [2.0, 1.6, 13.9], 0.18, 0.18, 0.18, 0.18, '#d9b441'); // thick gold chain
  c.box(2.2, 0, 0.5, 0.9, 11.4, 0.9, '#d9b441'); // its pendant
  loft(c, 0.05, 0, [[7.2, 4.4, 3.5], [9.0, 4.2, 3.4]], '#1b1c20'); // belt line and hem
  // head: black balaclava, eyes free
  loft(hc, 0.3, 0, [[14.9, 1.35, 1.55, 0.22], [15.45, 1.85, 2.2, 0.12], [16.1, 2.15, 2.45], [16.6, 2.15, 2.5], [17.4, 1.85, 2.15], [17.8, 1.15, 1.35]], ERP_BALA);
  hc.box(1.5, 0, 0.3, 1.7, 16.38, 0.52, SKIN); // eye slit
  for (const s of [-1, 1]) { hc.box(1.78, s * 0.6, 0.2, 0.34, 16.45, 0.3, BLACK); hc.box(1.8, s * 0.6, 0.2, 0.8, 16.8, 0.2, ERP_BALA); } // eyes, brows
}
const BOSS_SUIT = '#e8e1cc', BOSS_PANTS = '#d9d2bc', BOSS_HAT = '#f1ecdc', GOLD = '#d9b441';
/** The Cartel boss (card bos): a cream three-piece suit with a dark shirt, wide shoulders, a panama hat with a black band, sunglasses, a gold chain, a thick cigar and gold rings. A pistol in one hand. */
function bossGear(c, hc) {
  for (const s of [-1, 1]) loft(c, 0.1, s * 1.85, [[7.6, 2.3, 3.7], [10.0, 2.5, 3.9], [12.6, 3.2, 4.2], [14.0, 3.1, 3.8], [14.6, 2.1, 2.6]], BOSS_SUIT); // broad jacket halves
  loft(c, 0.05, 0, [[5.4, 4.8, 3.8], [7.8, 4.5, 3.6]], BOSS_SUIT);
  c.box(1.85, 0, 0.3, 1.8, 9.4, 5.3, '#2a2a30'); // dark shirt
  for (const s of [-1, 1]) limb2(c, [2.05, s * 1.2, 14.4], [2.1, s * 0.5, 8.8], 0.55, 0.45, 0.55, 0.45, '#cbc3aa'); // lapels
  c.box(2.15, 0, 0.3, 0.7, 12.4, 3.4, GOLD); // gold tie
  limb2(c, [2.1, -1.7, 14.0], [2.25, 0, 11.4], 0.2, 0.2, 0.2, 0.2, GOLD); limb2(c, [2.25, 0, 11.4], [2.1, 1.7, 14.0], 0.2, 0.2, 0.2, 0.2, GOLD); // gold chain
  loft(hc, 0.3, 0, [[15.0, 1.3, 1.5, 0.22], [15.45, 1.85, 2.2, 0.12], [16.1, 2.15, 2.45], [16.6, 2.15, 2.5], [17.4, 1.85, 2.15], [17.8, 1.15, 1.35]], SKIN);
  face(hc, SKIN);
  hc.box(1.42, 0, 0.3, 1.9, 16.35, 0.46, BLACK); // sunglasses
  for (const s of [-1, 1]) hc.box(0.75, s * 1.06, 1.3, 0.1, 16.5, 0.14, BLACK);
  hc.box(2.6, 0.9, 2.2, 0.6, 15.1, 0.6, '#6b4a2a'); hc.box(3.72, 0.9, 0.12, 0.64, 15.08, 0.64, '#b9b1a4'); hc.box(3.95, 0.9, 0.4, 0.5, 15.15, 0.5, '#e07b2a'); // the cigar between his lips, its ash ring and the glowing end (all three touch: nothing hangs in the air)
  loft(hc, 0.1, 0, [[17.0, 2.5, 2.7], [18.1, 2.2, 2.4], [18.7, 1.4, 1.6]], BOSS_HAT); // crown of the panama
  loft(hc, 0.1, 0, [[17.0, 4.3, 4.5], [17.3, 4.1, 4.3]], BOSS_HAT); // wide brim
  loft(hc, 0.1, 0, [[17.25, 2.55, 2.75], [17.65, 2.5, 2.7]], BLACK); // black hat band
}
const AG_SUIT = '#1c2231', AG_SHIRT = '#ecebe4', AG_HAIR = '#1b140f';
/** The standard man of AURORA Intelligence (key agt): a secret agent in a black dinner jacket, white shirt, black bow tie, red pocket square, short combed dark hair. Used as the crew of the fortifications. */
function agentGear(c, hc) {
  for (const s of [-1, 1]) loft(c, 0.14, s * 1.6, [[9.7, 2.3, 3.2], [11.3, 2.5, 3.5], [12.8, 2.9, 3.8], [13.9, 2.7, 3.4], [14.5, 1.9, 2.4]], AG_SUIT); // dinner jacket, two halves
  c.box(1.75, 0, 0.3, 1.9, 12.3, 3.8, AG_SHIRT); // the white shirt front between them
  for (const s of [-1, 1]) limb2(c, [1.95, s * 1.0, 14.3], [2.0, s * 0.4, 10.8], 0.5, 0.4, 0.5, 0.4, '#0d0f14'); // satin lapels
  c.box(2.0, 0, 0.5, 1.9, 14.05, 0.7, '#0b0b0d'); c.box(2.05, 0, 0.35, 0.5, 14.05, 0.5, '#2a2a30'); // bow tie and its knot
  c.box(2.0, 1.7, 0.3, 0.9, 12.7, 0.9, '#b3202a'); // red pocket square
  loft(hc, 0.3, 0, [[15.0, 1.45, 1.6], [15.7, 1.95, 2.25], [16.6, 2.05, 2.4], [17.3, 1.8, 2.1], [17.65, 1.1, 1.3]], SKIN); // head
  face(hc, SKIN);
  for (const s of [-1, 1]) { hc.box(1.42, s * 0.55, 0.3, 0.32, 16.3, 0.3, '#10131a'); hc.box(1.45, s * 0.55, 0.3, 0.75, 16.62 + (s > 0 ? 0.12 : 0), 0.16, AG_HAIR); } // eyes, one brow raised
  loft(hc, 0.15, 0, [[16.7, 2.3, 2.7], [17.4, 2.25, 2.65], [17.9, 1.7, 2.0], [18.1, 1.0, 1.2]], AG_HAIR); // short dark hair
  hc.box(0.9, -0.7, 1.5, 0.5, 18.05, 0.3, AG_HAIR); // with a side parting
}
/** The standard man of Krasny Vektor (key ama): a would-be soldier, badly equipped. A thin vest patched with tape, a red scarf, an old steel pot too big for him; knee pads stay on his trousers. */
function amateurGear(c, hc, v) {
  loft(c, 0.12, 0, [[10.9, 4.0, 3.1], [12.6, 4.8, 3.5], [13.9, 4.6, 3.3], [14.4, 3.5, 2.5]], v); // thin vest
  c.box(2.0, -1.0, 0.5, 1.0, 11.2, 1.0, DARK); // one single pocket
  limb2(c, [2.0, -1.8, 13.6], [2.0, 1.8, 11.0], 0.45, 0.2, 0.45, 0.2, TAN); // a patch of tape
  loft(c, 0.3, 0, [[14.0, 3.5, 2.5], [14.8, 2.9, 2.2]], KRED); // red scarf
  loft(hc, 0.3, 0, [[15.0, 1.45, 1.6], [15.7, 1.95, 2.25], [16.6, 2.05, 2.4], [17.3, 1.8, 2.1], [17.65, 1.1, 1.3]], SKIN); // head
  face(hc, SKIN);
  for (const s of [-1, 1]) hc.box(1.42, s * 0.55, 0.3, 0.32, 16.3, 0.3, DARK); // eyes
  hc.box(1.3, 0, 0.3, 1.0, 15.45, 0.25, '#5a4a3a'); // stubble
  loft(hc, 0.2, 0, [[16.45, 3.1, 3.4], [17.2, 3.15, 3.5], [17.85, 2.55, 2.9], [18.3, 1.4, 1.6]], '#66704f'); // old steel pot, a size too big
  loft(hc, 0.2, 0, [[16.35, 3.7, 3.95], [16.55, 3.7, 3.95]], '#66704f'); // its rim
  hc.box(1.8, 0, 0.3, 0.5, 17.5, 0.5, KRED); // a hand-painted star
  for (const s of [-1, 1]) limb2(hc, [0.45, s * 1.08, 16.4], [1.0, s * 0.72, 15.2], 0.14, 0.3, 0.14, 0.26, DARK); // thin chin strap
}
/** The M2 carbine of the Guerrilla: short and slim, wooden stock and handguard, short barrel, curved 30-round magazine, no scope. */
function carbine(c) {
  const WOODL = '#8a5a2e';
  c.box(5.0, 1.3, 6, 1.4, 6.2, 1.7, DARK); // receiver
  limb2(c, [-0.2, 1.3, 5.9], [4.6, 1.3, 6.4], 1.1, 1.0, 1.7, 1.3, WOODL); // wooden stock, tapering to the shoulder
  c.box(-1.7, 1.3, 0.7, 1.3, 5.8, 2.3, STEEL); // butt plate
  limb2(c, [8.0, 1.3, 6.2], [13.2, 1.3, 6.2], 1.5, 1.3, 1.3, 1.2, WOODL); // wooden handguard
  c.tube(13, 18.2, 1.3, 6.9, 0.32, BLACK); // short slim barrel
  c.box(17.8, 1.3, 0.5, 0.5, 7.1, 0.8, STEEL); // front sight (stands on the barrel)
  c.box(6.6, 1.3, 0.9, 0.9, 7.2, 0.5, STEEL); // rear sight
  c.prism([[5.8, 5.9], [7.3, 5.9], [8.2, 3.7], [6.9, 3.7]], 0.85, 1.75, DARK); // curved magazine
  c.box(3.5, 1.3, 1.3, 1.1, 4.4, 2, WOODL); // pistol grip
}

/** The digger's folding spade, in its carried place across his back (the part has its own group: poseSoldier takes it into his hands, see digPose). */
function diggerSpade(c) {
  // blade to his left side, handle with a D grip to the right, two straps round it
  limb2(c, [-2.7, -4.1, 11.8], [-2.7, 3.3, 12.7], 0.45, 0.45, 0.45, 0.45, DIG_WOOD); // handle
  c.hull([[-2.5, -3.2, 12.9], [-2.5, -3.2, 11.7], [-2.9, -6.6, 12.9], [-2.9, -6.6, 11.7], [-2.7, -7.4, 12.3], [-2.5, -4.0, 14.0], [-2.9, -6.0, 13.7]], STEEL); // the blade, flat against his back
  limb2(c, [-2.7, 3.0, 12.3], [-2.7, 4.0, 13.5], 0.4, 0.4, 0.4, 0.4, DIG_WOOD); limb2(c, [-2.7, 4.0, 13.5], [-2.7, 3.4, 14.2], 0.4, 0.4, 0.4, 0.4, DIG_WOOD); // D grip
  for (const y of [-1.4, 1.3]) c.box(-2.75, y, 0.9, 0.9, 11.4, 2.3, '#2a2018'); // straps over the handle
}

const DIG_JACKET = '#6b5238', DIG_TROUSERS = '#57452f', DIG_GLOVE = '#3a2a1b', DIG_HELMET = '#f0a818', DIG_SCARF = '#8a7c5c', DIG_WOOD = '#8a5a2e';
/** The Tunnel digger of the rebels (card grb): a miner. Dusty brown work jacket (the base torso) with a belt and pouches, a yellow hard hat with a small head lamp, a scarf over mouth and nose,
 *  leather gloves and a folding spade strapped across his back. The armband in the team colour. */
function diggerGear(c, hc) {
  loft(c, 0.1, 0, [[9.7, 4.0, 3.0], [10.4, 4.4, 3.2]], '#5a4630'); // wide work belt over the jacket hem
  c.box(1.9, 0, 0.5, 1.0, 10.1, 0.9, STEEL); // buckle
  for (const s of [-1, 1]) {
    c.box(1.9, s * 1.7, 0.4, 1.5, 11.0, 1.3, '#5d462f'); c.box(1.95, s * 1.7, 0.25, 1.55, 11.8, 0.3, '#3d2e1e'); // chest pockets with flaps
    c.box(1.7, s * 3.0, 1.4, 1.2, 10.2, 1.7, '#4a3a26'); // pouch on the belt
    limb2(c, [1.7, s * 1.3, 14.4], [1.9, s * 1.9, 10.4], 0.5, 0.35, 0.5, 0.35, '#3d2e1e'); // braces
  }
  c.box(1.45, 0, 0.3, 2.0, 14.2, 0.6, DIG_SCARF); // scarf end at the collar
  // the folding spade across the back is its own part (diggerSpade): he takes it into his hands to dig
  c.box(-2.6, 0, 1.6, 3.0, 10.4, 1.4, '#4a3a26'); // a small roll under the spade
  // head: dusty face, scarf over mouth and nose, yellow hard hat with a lamp
  loft(hc, 0.3, 0, [[15.0, 1.25, 1.45, 0.22], [15.45, 1.8, 2.15, 0.12], [16.1, 2.1, 2.4], [16.6, 2.1, 2.45], [17.3, 1.8, 2.1]], SKIN); // head
  face(hc, SKIN);
  for (const s of [-1, 1]) {
    hc.box(1.42, s * 0.55, 0.3, 0.34, 16.3, 0.3, BLACK); // eyes
    hc.box(1.45, s * 0.55, 0.3, 0.75, 16.65, 0.16, '#3a2a1c'); // brows
    hc.box(1.3, s * 0.9, 0.3, 0.5, 15.9, 0.4, '#a58a68'); // dust on the cheeks
  }
  loft(hc, 0.45, 0, [[14.9, 1.65, 1.95], [15.5, 2.2, 2.45], [16.0, 2.2, 2.45]], DIG_SCARF); // the scarf over mouth and nose
  hc.box(1.5, 0, 0.35, 1.6, 15.75, 0.25, '#6a5e42'); // its top edge, with the nose pushing under it
  hc.box(1.2, 0, 0.5, 1.6, 14.55, 0.5, DIG_SCARF); // its knotted end under the chin
  loft(hc, 0.15, 0, [[16.75, 2.85, 3.2], [17.5, 2.95, 3.3], [18.2, 2.45, 2.8], [18.6, 1.4, 1.6]], DIG_HELMET); // hard hat shell
  hc.box(0.15, 0, 0.35, 1.0, 18.4, 0.4, '#d49010'); // the ridge along the top
  loft(hc, 0.55, 0, [[16.6, 3.1, 3.7], [16.8, 3.1, 3.7]], DIG_HELMET); // the brim, a little wider in front
  loft(hc, -0.9, 0, [[16.4, 2.6, 0.9], [16.9, 2.8, 1.0]], '#d49010'); // its neck guard at the back
  hc.box(1.75, 0, 0.7, 1.4, 17.35, 1.0, '#3d3a30'); // lamp bracket on the front
  hc.box(2.05, 0, 0.6, 1.0, 17.45, 0.8, '#fff0a0'); // the lamp itself
  hc.box(1.65, 0, 0.25, 2.2, 17.0, 0.3, '#3d3a30'); // lamp strap round the hat
}
/** The digger's machine pistol: short, blocky, a stubby barrel and a straight magazine, folded stock. */
/** The Smuggler's pistol: a compact semi-automatic, short slide. */
function pistol(c) {
  c.box(4.4, 1.3, 4.2, 1.3, 6.3, 1.3, STEEL); // slide
  c.box(3.9, 1.3, 3.6, 1.2, 5.3, 1.0, BLACK); // frame
  c.box(2.7, 1.3, 1.1, 1.0, 3.5, 2.2, BLACK); // grip
  c.tube(6.5, 7.6, 1.3, 6.9, 0.3, BLACK); // barrel
  c.box(4.2, 1.3, 1.3, 0.6, 5.4, 0.35, DARK); // trigger guard
}
function machinePistol(c) {
  c.box(4.6, 1.3, 4.6, 1.5, 6.2, 1.7, BLACK); // body
  c.box(7.1, 1.3, 1.0, 1.7, 6.1, 1.9, DARK); // short shroud
  c.tube(7.4, 8.8, 1.3, 6.9, 0.28, BLACK); // stubby barrel
  c.box(4.4, 1.3, 1.1, 1.0, 3.4, 2.7, DARK); // straight magazine
  c.box(2.9, 1.3, 1.3, 1.0, 4.4, 1.8, BLACK); // grip
  c.box(1.2, 1.3, 2.4, 0.4, 6.8, 0.4, STEEL); // wire stock folded alongside
  c.box(5.0, 1.3, 1.8, 0.9, 7.1, 0.5, BLACK); // top rail
}

/** The recruits of Krasny Vektor (card rek): four mismatched outfits, handed out by unit id. Surplus field jacket a size too big, civilian trousers, no plate carrier, a single
 *  bandolier, a different headgear each: they want to look like soldiers and do not quite. The team colour is only the armband. */
export const REKS = [
  { jacket: '#5a6743', shirt: '#8c8f7c', trousers: '#39434f', hat: 'pot', hatCol: '#4d5535' }, // olive jacket, jeans, an old steel pot
  { jacket: '#7b6c4c', shirt: '#9a9484', trousers: '#4d5a3a', hat: 'beanie', hatCol: '#2b2d31' }, // khaki-brown jacket, olive trousers, knitted cap
  { jacket: '#4a583c', shirt: '#777a6a', trousers: '#6c6b62', hat: 'cap', hatCol: '#5c6642' }, // dark green jacket, grey trousers, baseball cap
  { jacket: '#6f6b59', shirt: '#a39e8c', trousers: '#2e382c', hat: 'bandana', hatCol: '#9d2c22' }, // grey-brown jacket, dark trousers, red bandana
];
/** A general: peaked cap with a gold badge, shoulder boards, a row of medals, a sash and a belt in the colour R.band, a laughing mouth, a moustache (grey with R.flair). */
function generalGear(c, hc, R) {
  const GOLD = '#d8b13a';
  loft(hc, 0.1, 0, [[16.6, 2.6, 2.9], [17.4, 2.65, 2.95], [17.95, 2.5, 2.75]], R.hatCol); // crown
  loft(hc, 0.25, 0, [[17.7, 3.5, 3.8], [18.15, 3.4, 3.7]], R.hatCol); // the wide top
  loft(hc, 0.1, 0, [[16.55, 2.7, 3.0], [17.0, 2.7, 3.0]], DARK); // band
  hc.box(2.3, 0, 1.7, 2.5, 16.7, 0.2, DARK); // peak
  hc.box(1.62, 0, 0.2, 0.8, 17.15, 0.75, GOLD); // badge
  hc.box(1.5, 0, 0.35, 1.25, 15.12, 0.5, '#3a0d0d'); // open mouth
  hc.box(1.55, 0, 0.2, 1.05, 15.55, 0.14, '#f2efe6'); // teeth
  for (const s of [-1, 1]) hc.box(1.4, s * 0.55, 0.3, 0.7, 16.55, 0.12, R.flair ? '#cfcfcf' : DARK); // brows
  { const hair = R.flair ? '#b8b8b8' : '#2a2018'; hc.box(1.6, 0, 0.45, 1.7, 15.6, 0.3, hair); for (const s of [-1, 1]) hc.box(1.5, s * 0.95, 0.4, 0.6, 15.45, 0.35, hair); } // moustache (grey on the older one)
  for (const s of [-1, 1]) c.box(0, s * 2.5, 2.4, 2.2, 14.3, 0.35, GOLD); // shoulder boards
  loft(c, 0.12, 0, [[10.0, 4.6, 3.35], [10.6, 4.6, 3.35]], DARK); // belt
  c.box(2.0, 0, 0.2, 0.9, 10.0, 0.7, GOLD); // buckle
  limb2(c, [2.0, -2.0, 14.0], [2.0, 2.0, 10.4], 0.45, 0.9, 0.45, 0.9, R.band); // sash across the chest
  for (let i = 0; i < 5; i++) c.box(2.05, -2.1 + i * 0.5, 0.2, 0.45, 12.6 - (i % 2) * 0.7, 0.5, i % 2 ? '#b21f2d' : GOLD); // medals
}
/** Torso of a recruit: buttoned surplus jacket, bandolier, headgear. */
function rekTorso(c, hc, R) {
  loft(c, 0.12, 0, [[9.6, 4.3, 3.05], [11.1, 4.6, 3.35], [12.7, 5.5, 3.8], [13.85, 5.55, 3.55], [14.5, 4.2, 2.5]], R.jacket); // jacket, wide on the shoulders and loose at the hem
  loft(c, 0.2, 0, [[14.1, 3.5, 2.5], [14.85, 2.7, 2.0]], R.jacket); // collar
  c.box(1.8, 0, 0.5, 0.45, 10.0, 4.2, DARK); // the button strip
  for (const s of [-1, 1]) { c.box(1.75, s * 1.55, 0.35, 1.25, 11.6, 1.35, R.shirt); c.box(1.8, s * 1.55, 0.2, 1.3, 12.7, 0.25, DARK); } // breast pockets with flaps
  if (!R.gen) limb2(c, [1.9, -2.0, 13.9], [2.0, 1.9, 9.8], 0.55, 0.7, 0.55, 0.7, TAN); // a bandolier across the chest ...
  for (let i = 0; i < 5 && !R.gen; i++) { const f = i / 4; c.box(2.1, -1.7 + f * 3.4, 0.75, 0.55, 13.2 - f * 3.8, 0.9, OLIVE); } // ... with its loops
  loft(hc, 0.3, 0, [[15.0, 1.45, 1.6], [15.7, 1.95, 2.25], [16.6, 2.05, 2.4], [17.3, 1.8, 2.1], [17.65, 1.1, 1.3]], SKIN); // head
  face(hc, SKIN);
  for (const s of [-1, 1]) hc.box(1.42, s * 0.55, 0.3, 0.32, 16.3, 0.3, DARK); // eyes
  hc.box(1.3, 0, 0.3, 1.0, 15.45, 0.25, '#5a4a3a'); // a stubble of a moustache
  if (R.hat === 'pot') {
    loft(hc, 0.2, 0, [[16.5, 3.1, 3.4], [17.2, 3.15, 3.5], [17.85, 2.55, 2.9], [18.3, 1.4, 1.6]], R.hatCol); // old steel helmet, too big
    loft(hc, 0.2, 0, [[16.35, 3.7, 3.95], [16.55, 3.7, 3.95]], R.hatCol); // its rim
  } else if (R.hat === 'beanie') {
    loft(hc, 0.1, 0, [[16.4, 2.3, 2.6], [17.3, 2.35, 2.65], [18.0, 1.7, 1.9], [18.35, 0.9, 1.0]], R.hatCol); // knitted cap pulled low
    loft(hc, 0.1, 0, [[16.3, 2.55, 2.85], [16.75, 2.55, 2.85]], DARK); // its rolled brim
  } else if (R.hat === 'cap') {
    loft(hc, 0.1, 0, [[16.5, 2.35, 2.7], [17.3, 2.4, 2.75], [17.95, 1.8, 2.0], [18.2, 1.0, 1.1]], R.hatCol); // baseball cap
    hc.box(2.1, 0, 0.3, 1.9, 16.6, 0.3, R.hatCol); // its peak
  } else if (R.hat === 'peak') generalGear(c, hc, R); // a general: peaked cap, medals, shoulder boards (the closing scene, finale3d.js)
  else { // bandana
    loft(hc, 0.25, 0, [[16.45, 2.2, 2.55], [16.9, 2.25, 2.6]], R.hatCol); // knotted round the head
    loft(hc, 0.2, 0, [[16.8, 2.1, 2.4], [17.5, 1.9, 2.1], [17.85, 1.1, 1.3]], '#2a2118'); // dark hair above it
    hc.box(-1.2, 0, 0.5, 0.7, 16.3, 0.7, R.hatCol); // the knot
  }
}

/** Nose and ears (nc: the colour of the nose - the Hoodlum's is under his cloth). */
function face(hc, skin, nc = skin) {
  hc.hull([[1.42, -0.26, 15.9], [1.42, 0.26, 15.9], [1.42, -0.16, 16.5], [1.42, 0.16, 16.5], [1.82, -0.17, 15.93], [1.82, 0.17, 15.93], [1.66, -0.1, 16.3], [1.66, 0.1, 16.3]], nc); // nose
  for (const s of [-1, 1]) hc.hull([[0.5, s * 1.0, 15.85], [0.5, s * 1.0, 16.5], [0.05, s * 1.0, 15.95], [0.05, s * 1.0, 16.45], [0.1, s * 1.24, 16.0], [0.1, s * 1.24, 16.45], [0.4, s * 1.16, 16.2]], skin); // ears
}

/** Legs as hinged groups (hip, knee, ankle) hanging straight down; poseSoldier() sets the joints from where each foot has to be. */
function legRig(parent, mat, S, u, gang) { // gang: the Hoodlum wears plain trousers without knee pads
  const out = [];
  for (const side of [-1, 1]) { // -1 = left leg, 1 = right leg
    const y = side * HIPY, hip = [0, y, HIPZ], knee = [0, y, KNEEZ], ank = [0, y, ANK];
    const h = pivotGroup(parent, hip, hip, S), c1 = collector(S);
    limb2(c1, [0, y, HIPZ + 0.35], [0, y, KNEEZ - 0.1], 2.3, 2.5, 1.65, 1.8, u); // thigh, thick at the hip, slim at the knee
    c1.flush(h.I, mat);
    const k = pivotGroup(h.I, knee, knee, S), c2 = collector(S);
    loft(c2, 0, y, [[KNEEZ + 0.3, 1.65, 1.8], [3.45, 1.75, 2.15, -0.24], [1.6, 1.15, 1.25]], u); // shin with a calf
    loft(c2, 0, y, [[KNEEZ + 0.6, 1.5, 1.65, 0.05], [KNEEZ, 1.85, 2.05, 0.1], [KNEEZ - 0.6, 1.7, 1.9]], u); // the knee itself: closes the gap when the leg bends, the kneecap stands out
    if (!gang) c2.box(0.88, y, 0.35, 1.4, 4.0, 1.05, DARK); // knee pad
    loft(c2, 0, y, [[3.35, 1.85, 2.25, -0.2], [2.2, 1.55, 1.8, -0.06], [0.95, 1.4, 1.55]], BLACK); // boot shaft up to the calf (moves with the shin)
    loft(c2, 0, y, [[3.95, 1.85, 2.2, -0.22], [3.45, 2.15, 2.6, -0.2], [3.2, 2.0, 2.4, -0.2]], u); // trousers bloused over the boot
    for (const z of [1.45, 1.95, 2.45, 2.95]) c2.box(0.86 - (z - 1.45) * 0.03, y, 0.12, 0.62, z, 0.16, STEEL); // laces
    c2.flush(k.I, mat);
    const f = pivotGroup(k.I, ank, ank, S), c3 = collector(S);
    const bw = (pts) => pts.flatMap(([x, w, z]) => [[x, y - w * 1.22, z], [x, y + w * 1.22, z]]);
    c3.hull(bw([[-0.9, 0.5, 0.3], [-0.9, 0.52, 1.3], [-0.7, 0.56, 1.6], [0.75, 0.56, 1.6], [1.3, 0.56, 1.1], [1.7, 0.58, 0.3]]), BLACK); // combat boot: heel counter, ankle, instep
    c3.hull(bw([[1.2, 0.58, 0.3], [1.3, 0.55, 1.0], [1.95, 0.52, 0.92], [2.25, 0.42, 0.62], [2.25, 0.44, 0.3]]), BLACK); // bulbous toe cap
    c3.box(0.68, y, 3.3, 1.5, 0.14, 0.18, DARK); // welt: the sole stands out all round
    c3.box(1.35, y, 1.95, 1.44, 0, 0.14, DARK); c3.box(-0.55, y, 0.85, 1.44, 0, 0.14, DARK); // tread under the ball, a separate heel
    c3.flush(f.I, mat);
    out.push({ side, hip: h.G, knee: k.G, foot: f.G });
  }
  return out;
}

/** One arm: shoulder and elbow joints, hanging straight down. cap = colour of the shoulder (vest or jacket), hand = glove or skin. */
function armRig(parent, side, mat, S, u, cap, hand, pad, band = null) {
  const y = side * SHY, sho = [0, y, SHZ], elb = [0, y, SHZ - LA];
  const s = pivotGroup(parent, sho, sho, S), c1 = collector(S);
  limb2(c1, [0, y, SHZ + 0.1], [0, y, SHZ - LA - 0.1], 1.85, 2.0, 1.4, 1.5, u); // upper arm
  loft(c1, 0, y, [[13.2, 2.0, 2.15], [14.3, 2.15, 2.3], [14.9, 1.3, 1.45]], cap); // shoulder
  if (band) loft(c1, 0, y, [[11.3, 2.2, 2.35], [12.3, 2.2, 2.35]], band); // the armband in the team colour (recruits)
  c1.flush(s.I, mat);
  const e = pivotGroup(s.I, elb, elb, S), c2 = collector(S);
  limb2(c2, [0, y, SHZ - LA + 0.15], [0, y, 8.0], 1.45, 1.55, 1.0, 1.05, u); // forearm
  loft(c2, 0, y, [[SHZ - LA + 0.55, 1.3, 1.4, -0.05], [SHZ - LA, 1.6, 1.75, -0.1], [SHZ - LA - 0.55, 1.45, 1.55]], u); // the elbow itself: closes the gap when the arm bends, its tip stands out behind
  if (pad) c2.box(-0.68, y, 0.35, 1.3, 10.3, 0.9, DARK); // elbow pad
  const in_ = -side; // towards the body: the palm faces in, the fingers curl in
  if (hand !== SKIN) limb2(c2, [0, y, 8.5], [0, y, 8.05], 1.2, 1.3, 1.1, 1.2, hand); // glove cuff
  limb2(c2, [0, y, 8.15], [0.05, y, 7.35], 0.7, 1.15, 0.78, 1.3, hand); // back of the hand and palm
  limb2(c2, [0.05, y, 7.45], [0.05, y + in_ * 0.3, 6.85], 0.72, 1.28, 0.62, 1.15, hand); // fingers, first joints
  limb2(c2, [0.05, y + in_ * 0.3, 6.95], [0.05, y + in_ * 0.72, 7.3], 0.56, 1.12, 0.46, 1.0, hand); // fingers curled in
  limb2(c2, [0.6, y + in_ * 0.1, 7.95], [0.78, y + in_ * 0.45, 7.25], 0.42, 0.46, 0.34, 0.36, hand); // thumb
  c2.flush(e.I, mat);
  return { side, s: s.G, e: e.G, sho: new THREE.Vector3(0, SHZ, y) };
}

/** Five slightly different gaits, handed out in turn at the spawn (unit id mod 5): cadence, stride, knee lift, step bob, sway, lean, arm swing. */
export const GAITS = [
  { cad: 1.0, amp: 1.0, knee: 1.0, bob: 1.0, sway: 1.0, lean: 0, arm: 1.0 }, // even
  { cad: 1.1, amp: 0.9, knee: 0.85, bob: 0.8, sway: 0.7, lean: 0.03, arm: 0.8 }, // short quick steps, a little forward
  { cad: 0.9, amp: 1.12, knee: 1.1, bob: 1.25, sway: 1.1, lean: -0.02, arm: 1.2 }, // long loping strides
  { cad: 0.96, amp: 0.96, knee: 1.25, bob: 0.9, sway: 1.45, lean: 0.01, arm: 1.05 }, // rolling, swaying from foot to foot
  { cad: 1.05, amp: 1.04, knee: 0.9, bob: 1.35, sway: 0.85, lean: 0.05, arm: 0.9 }, // springy, leaning into it
];

// How each weapon is held. ws = size of the weapon model (they were drawn about twice their real size), R and L = where the right and the
// left hand grip it, in the weapon's own coordinates. mode: rifle = carried low across the body, shouldered to aim; hip = the
// flamethrower, low at the hip; tube = launcher on the right shoulder; gang = the Hoodlum's SMG in one hand.
const HOLD = {
  fco: { ws: 0.52, R: [2.9, 1.3, 5.0], L: [11.2, 1.3, 6.0], mode: 'rifle' }, // La Familia's sniper with the heavy .50 rifle
  ak: { ws: 0.56, R: [3.4, 1.3, 5.4], L: [9.6, 1.3, 6.2], mode: 'rifle' },
  snp: { ws: 0.52, R: [2.6, 1.3, 5.3], L: [9.4, 1.3, 6.5], mode: 'rifle' },
  snk: { ws: 0.52, R: [2.6, 1.3, 5.3], L: [9.4, 1.3, 6.5], mode: 'rifle' }, // Krasny Vektor's sniper: held like snp
  gue: { ws: 0.56, R: [3.4, 1.3, 5.4], L: [9.6, 1.3, 6.2], mode: 'rifle' }, // the rebels' Guerrilla: held like ak
  sic: { ws: 0.56, R: [3.4, 1.3, 5.4], L: [9.6, 1.3, 6.2], mode: 'rifle' }, // the Cartel's Sicario: an AK held in both hands
  eli: { ws: 0.56, R: [3.4, 1.3, 5.4], L: [9.6, 1.3, 6.2], mode: 'rifle' }, // the Elite soldier of Krasny Vektor: held like ak
  gur: { ws: 0.56, R: [3.4, 1.3, 5.4], L: [9.6, 1.3, 6.2], mode: 'rifle' }, // the mounted Guerrillero: the same carbine, held the same way, from the saddle
  gl: { ws: 0.6, R: [3.2, 1.3, 5.2], L: [8.6, 1.3, 5.8], mode: 'rifle' },
  mol: { ws: 0.7, R: [3, 1.3, 5.3], mode: 'throw' }, // the rebels' Molotov thrower: a burning bottle in the right hand, thrown overarm
  sg: { ws: 0.6, R: [3.2, 1.3, 5.2], L: [9.6, 1.3, 5.7], mode: 'rifle' },
  flame: { ws: 0.64, R: [3.6, 1.3, 5.2], L: [9.4, 1.3, 6.6], mode: 'hip' },
  pzf: { ws: 0.62, R: [3, 2.5, 5.2], L: [6.8, 2.5, 7.3], mode: 'tube' },
  jav: { ws: 0.62, R: [2.2, 2.4, 5.4], L: [5.8, 2.4, 6.5], mode: 'tube' },
  uzi: { ws: 0.62, R: [3.1, 1.3, 5.3], mode: 'gang' },
  rpg: { ws: 0.62, R: [2.2, 2.4, 5.4], L: [5.8, 2.4, 6.5], mode: 'tube' }, // Krasny Vektor's RPG soldier
  rkt: { ws: 0.62, R: [2.2, 2.4, 5.4], L: [5.8, 2.4, 6.5], mode: 'tube' }, // the rebels' Panzerfaust man: held like the Javelin
  bos: { ws: 0.62, R: [3.1, 1.3, 5.3], mode: 'gang' }, // the Cartel boss
  smu: { ws: 0.62, R: [3.1, 1.3, 5.3], mode: 'gang' }, // the Cartel's Smuggler: a pistol in one hand
  erp: { ws: 0.62, R: [3.1, 1.3, 5.3], mode: 'gang' }, // the Cartel's racketeer: the same
  agt: { ws: 0.62, R: [3.1, 1.3, 5.3], mode: 'gang' }, // AURORA's agent (crew look; he holds a small machine pistol if armed)
  ama: { ws: 0.56, R: [3.4, 1.3, 5.4], L: [9.6, 1.3, 6.2], mode: 'rifle' }, // Krasny Vektor's amateur
  grb: { ws: 0.62, R: [3.1, 1.3, 5.3], mode: 'gang' }, // the rebels' Tunnel digger: his machine pistol in one hand like the Hoodlum's SMG
  rsn: { ws: 0.52, R: [2.6, 1.3, 5.3], L: [9.4, 1.3, 6.5], mode: 'rifle' }, // the rebels' sniper: held like snp
};
// carrying (c) and aiming (a): where the grip is (body coordinates, heights of the rest pose), the weapon's yaw (+ = muzzle to the left),
// pitch (+ = muzzle up) and roll, and how far the chest turns (- = left shoulder forward)
const MODE = {
  rifle: { c: { p: [1.9, 1.75, 11.3], yaw: 0.42, pitch: -0.62, roll: 0, chest: -0.2 }, a: { p: [2.3, 0.95, 14.0], yaw: 0, pitch: 0, roll: 0, chest: -0.58 } },
  hip: { c: { p: [2.1, 1.75, 10.9], yaw: 0.12, pitch: -0.2, roll: 0, chest: -0.25 }, a: { p: [1.9, 1.7, 11.3], yaw: 0, pitch: 0.02, roll: 0, chest: -0.3 } },
  throw: { c: { p: [3, 2, 11.2], yaw: 0, pitch: 0, roll: 0, chest: -0.15 }, a: { p: [3, 2, 11.2], yaw: 0, pitch: 0, roll: 0, chest: -0.5 } }, // the bottle thrower: the right shoulder goes back for the wind-up
  tube: { c: { p: [1.5, 2.45, 13.55], yaw: 0, pitch: 0.16, roll: 0, chest: -0.3 }, a: { p: [1.7, 2.45, 13.6], yaw: 0, pitch: 0.03, roll: 0, chest: -0.36 } },
};
const KICK = { sic: 0.8, fco: 0.5 /* and rockBack */, rsn: 1, bos: 0.5, smu: 0.5, erp: 0.5, ak: 0.8, eli: 0.8, gue: 0.8, gur: 0.8, snp: 1.5, snk: 1.5, uzi: 0.5, grb: 0.5, gl: 1, mol: 0, pzf: 1.2, jav: 1.2, rkt: 1.3, rpg: 1.3, flame: 0, sg: 1.3 }; // how hard each weapon kicks

// ---- posing ----
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const DOWN = new THREE.Vector3(0, -1, 0);
const HIPC = new THREE.Vector3(0, HIPZ, 0), WAIST = new THREE.Vector3(0, WAISTZ, 0); // three's order: x forward, y up, z right
const vB = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), vE = new THREE.Vector3(), vH = new THREE.Vector3(), vG = new THREE.Vector3(), vL = new THREE.Vector3(), vO = new THREE.Vector3();
const q1 = new THREE.Quaternion(), qPi = new THREE.Quaternion(), qCi = new THREE.Quaternion(), qW = new THREE.Quaternion(), qA = new THREE.Quaternion(), eu = new THREE.Euler(0, 0, 0, 'YZX');
const FT = [{}, {}];

/** Where one foot is at phase phi (0..1, 0 = it touches down): x forward of the hip, z = height of the ankle, p = pitch of the boot
 *  (+ = toe up), g = on the ground, sw = 0..1..0 while it swings. sf = share of the cycle on the ground, reach = how far it travels there. */
function footAt(o, phi, sf, reach, rf, lift) {
  const strike = 0.3 * (1 - rf) + 0.05, off = 0.55 + 0.15 * rf;
  if (phi < sf) { // on the ground: heel first, flat, then rolling off over the ball of the foot
    const u = phi / sf, hs = Math.max(0, 1 - u / 0.16), ho = Math.max(0, (u - 0.58) / 0.42);
    o.x = reach * (0.5 - u) - 0.7 * rf; o.p = strike * hs * hs - off * ho * ho;
    o.z = ANK + 0.75 * Math.sin(strike * hs * hs) + 1.6 * Math.sin(off * ho * ho); o.g = 1; o.sw = 0;
    const he = Math.max(0, (u - 0.72) / 0.28); o.fr = Math.min(1, hs * hs + he * he); // how little this foot carries: 1 at both ends of its time on the ground
  } else { // in the air: the heel comes up behind, the knee swings through, the foot reaches forward
    const w = (phi - sf) / (1 - sf), e = w * w * (3 - 2 * w), n = 1 - w;
    o.x = reach * (e - 0.5) - 0.7 * rf; o.p = -off * n * n * n + strike * w * w * w;
    o.z = ANK + 1.6 * Math.sin(off) * n * n * n + 0.75 * Math.sin(strike) * w * w * w + lift * Math.sin(Math.PI * Math.pow(w, 0.78)); o.g = 0; o.sw = Math.sin(Math.PI * w); o.fr = 1;
  }
}

export { legIK, armIK, HIPZ, HIPY, ANK }; // the joints, for the people who move in the bases (base-life.js)

/** Sets hip, knee and ankle of one leg so that its ankle is at (tx, ty, tz) in the pelvis' own coordinates; pitch = the boot against the ground. */
function legIK(l, tx, ty, tz, pitch) {
  const off = ty - l.side * HIPY, dv = HIPZ - tz, ax = Math.atan2(off, dv), D = Math.hypot(dv, off);
  const len = clamp(Math.hypot(tx, D), 2.2, L1 + L2 - 0.02);
  const hip = Math.atan2(tx, D) + Math.acos(clamp((L1 * L1 + len * len - L2 * L2) / (2 * L1 * len), -1, 1));
  const knee = Math.acos(clamp((L1 * L1 + L2 * L2 - len * len) / (2 * L1 * L2), -1, 1)) - Math.PI;
  l.hip.rotation.set(-ax, 0, hip); l.knee.rotation.z = knee; l.foot.rotation.z = pitch - hip - knee;
}

/** Sets shoulder and elbow of one arm from its elbow point E and hand point H (chest coordinates, three's order). */
function setArm(a, E, H) {
  v1.subVectors(E, a.sho).normalize(); a.s.quaternion.setFromUnitVectors(DOWN, v1);
  v2.subVectors(H, E).normalize().applyQuaternion(q1.copy(a.s.quaternion).invert()); a.e.quaternion.setFromUnitVectors(DOWN, v2);
}
/** The same from the hand point alone: the elbow bends towards hint. A hand out of reach is pulled in. */
function armIK(a, H, hx, hy, hz) {
  v1.subVectors(H, a.sho); const d = Math.max(0.6, Math.min(v1.length(), LA + LF - 0.05)); v1.normalize();
  const al = (LA * LA - LF * LF + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, LA * LA - al * al));
  v2.set(hx, hy, hz); v2.addScaledVector(v1, -v2.dot(v1)).normalize();
  vE.copy(a.sho).addScaledVector(v1, al).addScaledVector(v2, hh);
  v3.copy(a.sho).addScaledVector(v1, d);
  setArm(a, vE, v3);
}

// ---- liveliness: every man moves a little differently, and now and then he does something else for a moment (drawing only) ----
const frac = (x) => x - Math.floor(x);
const hsh = (a, b) => frac(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);
/** 0 -> 1 -> 0 over u = 0..1, eased; a = share of the way it takes to rise (0.5 = a hill without a plateau). */
const bump = (u, a = 0.3) => { const x = clamp(Math.min(u, 1 - u) / a, 0, 1); return x * x * (3 - 2 * x); };
/** The smaller of a and b, without a kink where they cross (w = width of the blend). */
const smin = (a, b, w) => { const h = clamp(0.5 + 0.5 * (b - a) / w, 0, 1); return b + (a - b) * h - w * h * (1 - h); };
// How each weapon changes the walk: tw = hip twist, flex = how deep he sits in his knees, sway = from foot to foot, bob = up and down,
// amp = stride, cad = cadence, wide = feet further apart, ctr = how far the shoulders turn against the hips, wob = loose head and shoulders,
// lean = forward under a load.
const STYLE = {
  none: { tw: 1.1, flex: 1, sway: 1, bob: 1, amp: 1, cad: 1, wide: 0, ctr: 1.7, wob: 1, lean: 0 },
  uzi: { tw: 1.3, flex: 0.9, sway: 1.35, bob: 1.1, amp: 1, cad: 1.04, wide: 0.22, ctr: 1.75, wob: 1.6, lean: 0 }, // loose, swaggering
  ak: { tw: 1, flex: 1, sway: 1, bob: 1, amp: 1, cad: 1, wide: 0, ctr: 1.6, wob: 1, lean: 0 },
  gue: { tw: 1, flex: 1, sway: 1, bob: 1, amp: 1, cad: 1, wide: 0, ctr: 1.6, wob: 1, lean: 0 }, // same gait as ak
  erp: { tw: 1, flex: 1.1, sway: 1.1, bob: 1, amp: 1, cad: 1, wide: 0.3, ctr: 1.5, wob: 1, lean: 0.02 }, // the racketeer: a swaggering walk
  bos: { tw: 1, flex: 1, sway: 1.2, bob: 1, amp: 0.95, cad: 0.9, wide: 0.5, ctr: 1.5, wob: 1, lean: 0 }, // the boss: a slow, heavy swagger
  smu: { tw: 1.1, flex: 1.2, sway: 1.1, bob: 1.1, amp: 1.05, cad: 1.15, wide: 0, ctr: 1.5, wob: 1, lean: 0.03 }, // the Smuggler: a brisk, hurried stride
  sic: { tw: 1, flex: 1.05, sway: 1.05, bob: 1, amp: 1, cad: 1, wide: 0.1, ctr: 1.55, wob: 1, lean: 0.01 }, // the Sicario: a confident stride
  eli: { tw: 0.9, flex: 1.1, sway: 0.85, bob: 0.9, amp: 1, cad: 1, wide: 0, ctr: 1.5, wob: 0.8, lean: 0.01 }, // the Elite soldier: a measured, businesslike stride
  gur: { tw: 1, flex: 1, sway: 1, bob: 1, amp: 1, cad: 1, wide: 0, ctr: 1.6, wob: 1, lean: 0 }, // the rider: the horse sets the gait (poseHorse), these values only matter for the upper body
  grb: { tw: 1.3, flex: 0.9, sway: 1.35, bob: 1.1, amp: 1, cad: 1.04, wide: 0.22, ctr: 1.75, wob: 1.6, lean: 0 }, // same gait as uzi
  sg: { tw: 1, flex: 1, sway: 1, bob: 1, amp: 1, cad: 1.02, wide: 0, ctr: 1.5, wob: 1, lean: 0 },
  snp: { tw: 0.85, flex: 1.3, sway: 0.8, bob: 0.75, amp: 0.97, cad: 0.95, wide: 0, ctr: 1.3, wob: 0.6, lean: 0.01 }, // careful, low, the long rifle kept still
  fco: { tw: 0.8, flex: 1.3, sway: 0.9, bob: 0.8, amp: 0.96, cad: 0.93, wide: 0.05, ctr: 1.3, wob: 0.6, lean: 0.02 }, // La Familia's sniper: the heavy rifle slows his step
  rsn: { tw: 0.85, flex: 1.3, sway: 0.8, bob: 0.75, amp: 0.97, cad: 0.95, wide: 0, ctr: 1.3, wob: 0.6, lean: 0.01 }, // the rebels' sniper: the same careful gait as snp
  snk: { tw: 0.85, flex: 1.3, sway: 0.8, bob: 0.75, amp: 0.97, cad: 0.95, wide: 0, ctr: 1.3, wob: 0.6, lean: 0.01 }, // same careful gait as snp
  mol: { tw: 1, flex: 1.08, sway: 1.05, bob: 1.02, amp: 1, cad: 1, wide: 0.05, ctr: 1.2, wob: 1, lean: 0 }, // a bit lower and looser than ak: he carries fire in front of him
  gl: { tw: 0.95, flex: 1.1, sway: 1.1, bob: 1.05, amp: 0.98, cad: 0.97, wide: 0.05, ctr: 1.4, wob: 0.9, lean: 0.01 },
  flame: { tw: 0.8, flex: 1.3, sway: 1.25, bob: 1.2, amp: 0.96, cad: 1.03, wide: 0.15, ctr: 1.25, wob: 0.8, lean: 0.05 }, // the tanks pull at his back
  pzf: { tw: 0.8, flex: 1.3, sway: 1.25, bob: 1.15, amp: 0.95, cad: 0.98, wide: 0.15, ctr: 1.2, wob: 0.7, lean: 0.02 },
  rkt: { tw: 0.78, flex: 1.3, sway: 1.35, bob: 1.2, amp: 0.94, cad: 0.96, wide: 0.18, ctr: 1.15, wob: 0.65, lean: 0.03 }, // heavy warhead on the shoulder: short steps, deep in the knees
  rpg: { tw: 0.8, flex: 1.25, sway: 1.3, bob: 1.15, amp: 0.95, cad: 0.98, wide: 0.16, ctr: 1.1, wob: 0.65, lean: 0.03 },
  jav: { tw: 0.75, flex: 1.3, sway: 1.4, bob: 1.25, amp: 0.93, cad: 0.94, wide: 0.2, ctr: 1.15, wob: 0.6, lean: 0.03 }, // heavy: short steps, deep in the knees
};
const PLAIN = { sd: -1, tw: 1, flex: 1, arm: 1, wob: 0, T: 5, o: 0, f1: 1, f2: 1 };
/** His own values, from his two random numbers: hip twist, knee flex, arm swing, loose head, and the rhythm of his changes. */
const own = (sd) => ({ sd, tw: 0.8 + 0.4 * hsh(sd, 1), flex: 0.7 + 0.6 * hsh(sd, 2), arm: 0.8 + 0.4 * hsh(sd, 3), wob: 0.6 + 0.8 * hsh(sd, 4),
  T: 4 + 2.5 * hsh(sd, 5), o: 60 * hsh(sd, 6), f1: 0.55 + 0.5 * hsh(sd, 7), f2: 0.8 + 0.6 * hsh(sd, 8) });

// ---- far away: one mesh per man instead of 14 moving parts ----
// A man who is small on the screen (d.lod, set by the renderer) is drawn as one mesh: his own body, baked in 8 phases of the run, 8 of the
// sprint, standing, aiming and kneeling. The jointed body is taken out of the scene meanwhile, so it costs neither draw calls nor matrices.
// Baked once per kind of soldier (weapon, colours, size) and shared by all of them. Near the camera nothing changes.
const FAR = new Map(), FARN = 8, mI = new THREE.Matrix4(), mT = new THREE.Matrix4();
function bakeFar(d) {
  const keep = [d.lt, d.aimK, d.hl, d.cr, d.ph, d.kn, d.st, d.guard], out = [];
  d.guard = false;
  const shot = (mv, aim, gph) => {
    d.lt = undefined; d.aimK = aim ? 1 : 0; d.hl = 0; d.cr = 0;
    poseSoldier(d, mv, 0, 0, 1, 0.5, 0.5, aim, 0, 0, gph, -1);
    d.rig.updateMatrixWorld(true); mI.copy(d.rig.matrixWorld).invert();
    const gs = [];
    d.rig.traverse((o) => { if (o.isMesh) gs.push((o.geometry.userData.lite || o.geometry).clone().applyMatrix4(mT.multiplyMatrices(mI, o.matrixWorld))); });
    const g = mergeGeometries(gs, false); for (const x of gs) x.dispose();
    out.push(g);
  };
  for (const mv of [65, 170]) for (let i = 0; i < FARN; i++) shot(mv, false, (i + 0.5) / FARN * 6.283185);
  shot(0, false, 0); shot(0, true, 0);
  d.guard = true; shot(0, true, 0); // kneeling (defensive stance)
  [d.lt, d.aimK, d.hl, d.cr, d.ph, d.kn, d.st, d.guard] = keep;
  return out.every(Boolean) ? out : null;
}
/** Shows the baked mesh that fits his step; false = no baked mesh for him (then he is posed as usual). */
function farPose(d, mv, t, s1, s2, aim, gv) {
  let F = FAR.get(d.fkey);
  if (F === undefined) { const on = d.far; if (on) nearAgain(d); FAR.set(d.fkey, (F = bakeFar(d))); }
  if (!F) return false;
  const dt = d.lt ? Math.min(0.1, (t - d.lt) / 1000) : 0; d.lt = t;
  d.aimK = aim ? 1 : 0; d.hl = 0; d.cr = 0;
  const G = GAITS[gv % 5] || GAITS[0], v = mv / FIELD, step = (3.2 + 0.2 * v) / ((0.91 + 0.18 * s2) * G.cad * (d.sty || STYLE.none).cad * (d.gang ? 0.92 : 1));
  if (d.ph === undefined) d.ph = s1 * 6.283;
  d.ph += (Math.PI * v / step) * dt; // the same step as near the camera, so nothing jumps when he comes close
  const i = mv < 14 ? 2 * FARN + (d.guard ? 2 : aim ? 1 : 0) : (mv > 110 ? FARN : 0) + (Math.floor((((d.ph / 6.283185) % 1 + 1) % 1) * FARN) % FARN);
  if (!d.fmesh) { d.fmesh = new THREE.Mesh(F[i], d.fmat); d.fmesh.castShadow = d.fshadow; d.fmesh.receiveShadow = d.fshadow; }
  if (!d.far) { d.far = true; d.host.remove(d.rig); d.host.add(d.fmesh); skinShow(d, false); }
  if (d.fmesh.geometry !== F[i]) d.fmesh.geometry = F[i];
  return true;
}
/** Parts that are hidden at times stay out of the skinned body: it draws every part it holds, "visible" or not, and a hidden joint stops moving, so the part hung in the air (Bene 26.12.2026, the RPG's grenade). */
const solo = (g) => g.traverse((o) => { if (o.isMesh) o.userData.solo = true; });
/** The skinned body of a soldier (skinify in models3d.js) hangs on the bones inside d.rig: while the rig is out of the scene those bones stand still, so it must not be drawn (it was left behind as a stiff copy). */
function skinShow(d, on) { for (const c of d.host.children) if (c.isSkinnedMesh) c.visible = on; }
function nearAgain(d) { d.far = false; if (d.fmesh) d.host.remove(d.fmesh); d.host.add(d.rig); skinShow(d, true); }

/** Poses a soldier. mv = his speed (field units/s), rc = weapon recoil, t = time (ms), s1, s2 = his own random values (0..1),
 *  aim = he has a target, gv = which of the five gaits, lk = how far he looks to the side (radians), gph = a fixed step phase (development view),
 *  vr = his changes over time: undefined = by themselves, -1 = none and no values of his own (comparison pictures), 0..4 = always this one
 *  (0 trot, 1 shifts his weapon, 2 glances over his shoulder, 3 stumbles, 4 long strides).
 *  The step is driven by the real speed: step length and cadence grow with it (walk, run, sprint with both feet off the ground),
 *  and a foot on the ground moves back exactly as fast as the man moves forward. `dist` is no longer needed (kept for the callers).
 *  d.guard = he holds the defensive stance: down on the right knee, whatever he carries.
 *  Everything here is drawing only: his own values come from s1 and s2 (his id), the changes from the time; the simulation never reads them. */
const ROCK = { lean: 0.42, yaw: -0.26, back: 0.9, hip: 0.7, gun: 0.13, head: 0.24 }; // how far at the peak: chest tips back and turns with the right shoulder, slides back, hips give, the muzzle climbs on top of that, the chin goes up

export function poseSoldier(d, mv, dist, rc, t, s1 = 0, s2 = 0, aim = false, gv = 0, lk = 0, gph, vr, cs = 0, cw = 0, dg = -1) { // cs: 0..1, he kneels (a man in a camp, set by the sim); cw: 0..1.3, he runs bent over (in a tunnel); dg: 0..1, the digging stroke (-1: not digging)
  const G = GAITS[gv % 5] || GAITS[0], g = d.gang, S = d.S, M = d.mode, Y = d.sty || STYLE.none;
  if (!t) vr = -1; // posed once and never again (men in emplacements, ghosts, the fallen): the plain pose
  if (d.lod && d.fkey && t && gph === undefined && vr === undefined && !cs && !cw && dg < 0 && farPose(d, mv, t, s1, s2, aim, gv)) return; // small on the screen: one baked mesh
  if (d.far) nearAgain(d);
  const dt = d.lt ? Math.min(0.1, (t - d.lt) / 1000) : 0; d.lt = t;
  d.aimK = (d.aimK || 0) + ((aim ? 1 : 0) - (d.aimK || 0)) * Math.min(1, dt * 7);
  // looking round: the head turns first and fast, the shoulders and the weapon follow a little, he sinks into a crouch while he clears a corner
  const tr = 1 - Math.exp(-dt * (g ? 22 : 15)), looking = Math.abs(lk) > 0.02 ? 1 : 0;
  d.hl = (d.hl || 0) + (clamp(lk, -1.25, 1.25) - (d.hl || 0)) * tr;
  d.cr = (d.cr || 0) + (Math.max(looking, cs) - (d.cr || 0)) * Math.min(1, dt * 5);
  d.cwk = (d.cwk || 0) + (cw - (d.cwk || 0)) * Math.min(1, dt * 5); const cwk = d.cwk; // how far he is bent over
  const hl = d.hl, cr = d.cr, ak = d.aimK * d.aimK * (3 - 2 * d.aimK), kick = rc * (d.kick || 0);

  // ---- his own values and what he is doing differently right now ----
  const sd = s1 * 31.7 + s2 * 17.3, V = vr === -1 ? PLAIN : d.V && d.V.sd === sd ? d.V : (d.V = own(sd));
  let eTrot = 0, eShift = 0, eLook = 0, eTrip = 0, eLong = 0, dir = 1; // each 0..1, rising and falling softly; never more than one at a time
  if (vr !== -1) { // time is cut into slots of 4 to 6.5 s (his own length and offset); in about 6 of 10 slots he does one of five things
    const ts = t / 1000 / V.T + V.o, n = Math.floor(ts), u = ts - n, r = hsh(n, sd);
    const kind = vr >= 0 ? vr : r < 0.4 ? -1 : r < 0.54 ? 0 : r < 0.68 ? 1 : r < 0.82 ? 2 : r < 0.94 ? 4 : 3;
    dir = hsh(n + 0.5, sd) < 0.5 ? -1 : 1;
    if (kind === 0) eTrot = bump(u); else if (kind === 1) eShift = bump(u, 0.22); else if (kind === 2) eLook = bump(clamp((u - 0.2) / 0.4, 0, 1), 0.28);
    else if (kind === 3) eTrip = bump(clamp((u - 0.4) / 0.14, 0, 1), 0.5); else if (kind === 4) eLong = bump(u);
  }
  const quiet = (1 - ak) * (1 - looking), n1 = V.wob * Math.sin((t / 1000) * V.f1 + sd), n2 = V.wob * Math.sin((t / 1000) * V.f2 + sd * 1.7); // slow drift
  eShift *= quiet; eLook *= quiet;

  // ---- Terra Firma: how he stands to the enemy, and what he does after a shot ----
  const ready = d.tf && !d.grip && d.wg && aim ? 1 : 0, stands = mv < 12 ? 1 : 0;
  const ease = (now, want, rate) => (dt ? now + (want - now) * Math.min(1, dt * rate) : want);
  d.kn = ease(d.kn || 0, d.guard && !d.grip && !d.horse ? stands : d.kneels && !d.rest ? ready * stands : 0, 3.2); // sniper and anti-tank man go down on the right knee
  d.st = ease(d.st || 0, d.kneels || d.guard ? 0 : ready * stands, 4); // the others take a low, staggered stance
  d.tc = ease(d.tc || 0, ready * (1 - stands), 4); // and walk bent while they have a target
  const kn = d.kn * d.kn * (3 - 2 * d.kn), sta = d.st, tac = d.tc;
  if (d.tf) { const hot = rc > 0.5; if (hot && !d.rcHi) { d.shotT = t; d.shots = (d.shots || 0) + 1; } d.rcHi = hot; }
  const since = d.shotT === undefined ? 99 : (t - d.shotT) / 1000, rock = d.anim === 'rock' ? rockBack(since) * ak : 0;

  // ---- the step ----
  const rid = !!d.horse; // the mounted Guerrillero: the horse walks, the man sits (k = 0 for him), see poseHorse in model-horse.js
  const k = d.grip || rid ? 0 : Math.min(1, mv / 14), v = mv / FIELD; // k: 0 = standing, 1 = moving
  let hp = null, gg = 0, km = 0;
  if (rid) {
    km = Math.min(1, mv / 14); gg = clamp((mv - 50) / 80, 0, 1); // gg: 0 = walk, 1 = gallop
    if (d.hph === undefined) d.hph = s1 * 6.283;
    d.hph += 6.283185 * v / (18 + 10 * gg) * dt * km; // one stride cycle per (18 to 28) own units
    hp = poseHorse(d.horse, gph !== undefined ? gph * 2 : d.hph, gg, km, t / 1000, s1);
  }
  const f = (0.91 + 0.18 * s2) * G.cad * Y.cad * (g ? 0.92 : 1) * (1 + 0.2 * eTrot + 0.1 * eTrip - 0.1 * eLong) * (1 + 0.45 * cwk), step = (3.2 + 0.2 * v) / f; // step length; cadence = v / step
  const reach = Math.min(1.2 * step, (6.3 + 0.032 * v) * G.amp * Y.amp * (0.94 + 0.12 * s1) * (1 - 0.2 * eTrot + 0.1 * eLong) * (1 - 0.3 * Math.min(1, cwk))); // how far a foot travels on the ground
  const sf = clamp(reach / (2 * step), 0.22, 0.62), rf = clamp((0.56 - sf) / 0.2, 0, 1) * k; // share on the ground; rf: 0 = walk, 1 = sprint
  if (d.ph === undefined) d.ph = s1 * 6.283;
  d.ph += (Math.PI * v / step) * dt;
  const ph = gph !== undefined ? gph : d.ph, pR = ((ph / 6.283185) % 1 + 1) % 1, pL = (pR + 0.5) % 1;
  const lift = (0.85 + 2.7 * rf) * G.knee * (1 + 0.25 * eTrot - 0.45 * eTrip), fR = FT[1], fL = FT[0];
  footAt(fR, pR, sf, reach, rf, lift); footAt(fL, pL, sf, reach, rf, lift);
  const sw = clamp((fR.x - fL.x) / reach, -1, 1) * k, air = (fR.sw - fL.sw) * k; // sw: + = right foot in front; air: + = right foot swinging
  // pelvis: turns with the leg that swings forward (the hip twist), drops a little on that side, shifts over the standing foot
  const sway = G.sway * Y.sway, idle = (1 - k) * (eTrot + eLong) * dir; // standing, two of the changes become a shift of his weight
  const tw = (0.33 + 0.1 * rf) * Y.tw * V.tw * (1 + 0.25 * eLong) * sw;
  const pYaw = tw + (!rid && (M === 'rifle' || M === 'hip') ? -0.12 * (1 - k) : 0), pRoll = 0.1 * sway * air * (1 - 0.4 * rf) + 0.05 * idle;
  const sy = -0.42 * sway * air * (1 - 0.6 * rf) + 0.32 * idle, s2p = (2 * pR) % 1;
  // up and down. Walking: lowest just after a foot has touched down (he gives in the knee), highest as the other leg passes.
  // Running: lowest in the middle of the stance, highest in flight. On top he sits a little into his knees all the time.
  const wp = 6.283 * (s2p - 0.13);
  const bob = G.bob * Y.bob * k * (1 + 0.4 * eTrot) * ((1 - rf) * -0.29 * (Math.cos(wp) + 0.22 * Math.cos(2 * wp)) + rf * -0.36 * Math.cos(6.283 * (s2p - sf)));
  const sink = ((0.4 + 0.18 * rf) * Y.flex * V.flex + 0.38 * eTrip) * k;
  let hz = 8.12 - 0.07 * (1 - k) - 1.25 * cr * (1 - 0.4 * k) - 0.1 * rf - sink + bob - 0.04 * Math.abs(idle) - 2.3 * cwk - 0.5 * sta - 0.65 * tac; // bent over: deep in the knees
  const wide = 0.7 + Y.wide * (1 - 0.5 * rf);
  const st = g ? [[0.5, -1.45], [-0.3, 1.45]] : d.grip ? [[0.2, -1.0], [0.2, 1.0]] : [[0.95, -1.2], [-1.3, 1.25]]; // standing: left foot, right foot
  const full = L1 + L2 - 0.06 - 0.05 * k; // a leg on the ground is never quite straight
  for (let i = 0; i < 2; i++) { // where each ankle has to be (body coordinates), and the hip no higher than a standing leg can reach
    const o = FT[i], side = i ? 1 : -1;
    o.tx = st[i][0] + (o.x - st[i][0]) * k; o.ty = st[i][1] + (side * wide - st[i][1]) * k; o.tz = ANK + (o.z - ANK) * k; o.tp = o.p * k;
    if (sta) { const q = sta * (1 - k); o.tx += (side < 0 ? 0.8 : -0.5) * q; o.ty += side * 0.3 * q; } // feet apart, the left one forward
    if (kn) { o.tx += ((side < 0 ? 3.0 : -3.3) - o.tx) * kn; o.ty += (side * 1.2 - o.ty) * kn; o.tz += ((side < 0 ? ANK : 1.6) - o.tz) * kn; o.tp += ((side < 0 ? 0 : -1.05) - o.tp) * kn; }
    const free = k < 0.5 ? 0 : 1.5 * o.fr; // a foot in the air, just touching down or rolling off does not pull the hip down (it did: a twitch twice a step)
    hz = smin(hz, o.tz + free + Math.sqrt(Math.max(0.1, full * full - o.tx * o.tx - (o.ty - side * HIPY - sy) ** 2)), 0.14);
  }
  if (d.grip) hz = HIPZ;
  hz += (4.75 - hz) * kn; // the right knee on the ground
  d.pel.rotation.set(rid ? 0 : pRoll * (1 - kn), pYaw, rid ? hp.pitch : 0);
  d.pel.position.set(-ROCK.hip * rock * S, (rid ? SEAT_HIP + hp.bob : hz) * S, rid ? 0 : sy * S);
  qPi.copy(d.pel.quaternion).invert();
  for (const l of d.legs) {
    if (rid) { l.hip.rotation.set(0, -l.side * RIDE.yaw, RIDE.hip); l.knee.rotation.z = RIDE.knee; l.foot.rotation.set(0, l.side * RIDE.toe, -(RIDE.hip + RIDE.knee) + 0.1); continue; } // in the saddle: thighs forward and out, boots in the stirrups
    const o = FT[l.side < 0 ? 0 : 1];
    v1.set(o.tx + ROCK.hip * rock, o.tz - hz, o.ty - sy).applyQuaternion(qPi); // the ankle as the pelvis sees it
    legIK(l, v1.x, v1.z, v1.y + HIPZ, o.tp);
    l.foot.rotation.y = l.side * 0.22 * (1 - k) - 0.85 * tw; // standing: toes turned out a little; walking: the boots keep pointing ahead while the hips twist
  }

  // ---- chest and head ----
  const TH = M === 'throw' ? throwState(d, t, rc) : null;
  const dgb = dg >= 0 ? 0.14 + 0.14 * Math.cos(6.2832 * (dg - 0.25)) : 0, dgy = dg >= 0 ? -0.5 * bump(clamp((dg - 0.45) / 0.45, 0, 1), 0.4) : 0; // digging: bends over for the stroke, turns to the side to throw the earth
  const P = M && M !== 'gang' ? MODE[M] : null, lean0 = d.lean || 0, glance = eLook * dir * (g ? 0.95 : 0.8);
  const cYaw = (P ? P.c.chest + (P.a.chest - P.c.chest) * ak : g ? 0.45 * ak : 0) - Y.ctr * tw + hl * (g ? 0.42 : 0.3) + 0.2 * glance + 0.02 * n2 * (1 - ak) + (TH ? 1.0 * TH.sk : 0) + dgy + ROCK.yaw * rock;
  const cLean = -0.03 - 0.09 * gg * km - (0.02 + 0.22 * rf * rf) * k - (G.lean + Y.lean + 0.03 * eLong + 0.03 * eTrot + 0.16 * eTrip) * k - (M === 'rifle' ? 0.1 * ak : 0) - 0.2 * cr + 0.07 * kick - (TH ? 0.22 * TH.sk + 0.08 * ak : 0)
    + (g ? 0.04 * k * (1 - rf) : 0) - lean0 - 0.5 * cwk - dgb - 0.1 * sta - 0.14 * tac - 0.04 * kn - 0.02 * k * Math.cos(wp) * (1 - 0.5 * rf) + 0.012 * n1 * (1 - ak) + ROCK.lean * rock; // he nods forward a little as each foot lands
  const cRoll = -0.7 * pRoll + 0.02 * sw + 0.014 * n2 * (1 - ak) + 0.03 * glance;
  d.up.rotation.set(cRoll, cYaw - (pYaw - tw) * 0.5, cLean);
  vO.set(-0.25 * kick - (ROCK.back + ROCK.hip) * rock, (1 - k) * 0.05 * Math.sin(t / 430 + s1 * 6) + 0.1 * eShift, 0); // a shot pushes the chest back; breathing at rest; a shrug when he shifts his weapon
  d.up.position.set(vO.x * S, (WAISTZ + vO.y) * S, 0);
  qCi.copy(d.up.quaternion).invert().multiply(qPi); // body -> chest
  const toChest = (o) => o.sub(HIPC).applyQuaternion(qPi).add(HIPC).sub(WAIST).sub(vO).applyQuaternion(q1.copy(d.up.quaternion).invert()).add(WAIST);
  if (d.hd) { // the head: on its own, level against the body, facing ahead whatever the shoulders do, a nod for every step, turned to look
    const tw2 = g && looking ? 0.05 * Math.sin(t / 55 + s1 * 9) : 0;
    d.hd.rotation.set(-(pRoll + cRoll) * 0.8 + 0.05 * hl * (g ? 1.5 : 1) + (M === 'rifle' ? 0.13 : M === 'tube' ? -0.1 : 0) * ak + 0.06 * glance,
      hl - (pYaw + d.up.rotation.y) * 0.92 + tw2 + glance + 0.07 * n2 * quiet,
      -cLean * 0.75 + 0.04 * Math.sin(ph * 2 + 0.4) * k + (0.1 * Math.abs(hl) - 0.04) * looking * (g ? 1.4 : 1) - (M === 'rifle' ? 0.1 * ak : 0) + 0.035 * n1 * quiet - 0.12 * eTrip * k + (0.55 * ROCK.lean + ROCK.head * Math.max(0, rock)) * rock);
  }

  // ---- arms and weapon ----
  if (d.ag) d.ag.rotation.set(0, 0, 0);
  if (d.la) d.la.rotation.set(0, 0, 0);
  const aR = d.arms[0], aL = d.arms[1];
  const swing = (a, amt, up = 0) => { // a free arm: swings against the leg of its side, the elbow bends more the faster he runs (up: he lifts the forearm)
    const th = -a.side * amt * (1 - 0.5 * Math.min(1, cwk)) * sw * (0.45 + 0.5 * rf) * G.arm * V.arm * (1 + 0.25 * eLong) + 0.1 * up, el = 0.22 + 0.5 * cwk + 1.15 * rf + 0.3 * Math.max(0, th) * k + 0.25 * k + 0.6 * up * (1 - 0.6 * rf);
    vE.set(a.sho.x + LA * Math.sin(th), a.sho.y - LA * Math.cos(th), a.sho.z + a.side * (0.42 + 0.5 * eTrip * k));
    vH.set(vE.x + LF * Math.sin(th + el), vE.y - LF * Math.cos(th + el), vE.z - a.side * 0.3 * Math.sin(el));
    setArm(a, vE, vH); return th + el;
  };
  if (d.grip) { // hands on a grip outside the model (the gun of an emplacement)
    armIK(aR, toChest(vG.set(d.grip[0][0], d.grip[0][2], d.grip[0][1])), -0.3, -1, 0.6);
    armIK(aL, toChest(vG.set(d.grip[1][0], d.grip[1][2], d.grip[1][1])), -0.3, -1, -0.6);
  } else if (!d.wg) { swing(aR, 1); swing(aL, 1); // no weapon: both arms swing
  } else if (TH) { molArms(d, TH, ak, k, ph, t, swing, aR, aL);
  } else if (g) { // the Hoodlum: SMG in the right hand, the arm swings; to fire he stretches it out at shoulder height, the gun on its side
    swing(aL, 1.25); const fe = swing(aR, 1.25, eShift); // now and then he lifts the gun and has a look at it
    qW.setFromEuler(eu.set(-0.3, 0, clamp(fe - 1.15, -1, 0.15) + 0.1 * kick)); // carried: the muzzle points down and ahead
    vG.set(6.35 - 0.5 * kick, 0.35 + 0.35 * kick, 0.25).applyQuaternion(qCi).add(aR.sho); // firing: straight ahead of the shoulder, whatever the chest does
    qA.setFromEuler(eu.set(-1.0, 0, 0.14 * kick)).premultiply(qCi);
    vH.lerp(vG, ak); qW.slerp(qA, ak);
    armIK(aR, vH, 0, -1, 0.5);
    d.wg.position.copy(v3).multiplyScalar(S); d.wg.quaternion.copy(qW);
  } else { // both hands on the weapon: it has a carrying and an aiming pose, the arms follow it
    const c = P.c, a = P.a, run = M === 'rifle' ? 1 : 0.35, tube = M === 'tube' ? 1 : 0;
    // carried, the weapon has weight: it dips after every landing; shifting it, he lifts the rifle across his chest or hitches the tube up on his shoulder
    vG.set(c.p[0] - 0.25 * eShift * (1 - tube), c.p[2] + (0.14 * run + 0.1 * tube) * Math.sin(ph * 2 + 1) * k - 0.3 * cr + (tube ? 0.32 : 0.75) * eShift, c.p[1] + 0.25 * sw * rf * run)
      .lerp(v1.set(a.p[0], a.p[2], a.p[1]), ak);
    qW.setFromEuler(eu.set(c.roll + 0.1 * tube * eShift, c.yaw + (0.28 * hl + (0.05 + 0.1 * rf) * sw) * run + 0.22 * eShift * (1 - tube),
      c.pitch + (0.05 * run + 0.035 * tube) * Math.sin(ph * 2) * k + (tube ? 0.07 : 0.4) * eShift));
    qW.slerp(qA.setFromEuler(eu.set(a.roll, a.yaw + 0.01 * n2, a.pitch + 0.06 * kick + 0.01 * n1)), ak); // aiming, the muzzle is never quite still
    const down = d.anim === 'jav' ? bump(clamp((since - 0.9) / 4.6, 0, 1), 0.2) : d.anim === 'rpg' ? 0.6 * bump(clamp((since - 2.2) / 2.4, 0, 1), 0.25) : 0; // a new round: the empty tube comes off the shoulder
    if (down) { vG.y -= 2.3 * down; vG.x += 0.5 * down; qW.multiply(qA.setFromEuler(eu.set(0, 0, -0.55 * down))); }
    vG.addScaledVector(v1.set(1, 0, 0).applyQuaternion(qW), -0.5 * kick); // the weapon kicks back along its barrel
    if (rock) { // the rifle stays in the shoulder: it goes with the chest, and its muzzle climbs a little more
      qA.setFromEuler(eu.set(0, 0, ROCK.lean * rock)); vG.sub(WAIST).applyQuaternion(qA).add(WAIST); vG.x -= (ROCK.back + ROCK.hip) * rock;
      qW.premultiply(qA.setFromEuler(eu.set(0, 0, (ROCK.lean + ROCK.gun) * rock)));
    }
    toChest(vG); qW.premultiply(qCi);
    armIK(aR, vG, -0.35, -1, 0.75);
    d.wg.position.copy(v3).multiplyScalar(S); d.wg.quaternion.copy(qW); // the weapon sits in the right hand (also when the hand had to be pulled in)
    vL.copy(d.lrel).applyQuaternion(qW).add(v3);
    const fetch = d.anim === 'jav' ? bump(clamp((since - 1.6) / 2.6, 0, 1), 0.3) : d.anim === 'rpg' ? bump(clamp((since - 2.6) / 1.8, 0, 1), 0.35) : 0; // the left hand reaches back to the rucksack
    if (fetch) vL.lerp(toChest(vG.set(-2.6, 11.4, -3.0)), fetch);
    armIK(aL, vL, -0.2, -1, -0.7);
    const bolt = d.anim === 'bolt' ? bump(clamp((since - 0.4) / 1.0, 0, 1), 0.25) : 0; // the sniper works the bolt: the right hand leaves the grip
    if (bolt) {
      const pull = bump(clamp((since - 0.65) / 0.5, 0, 1), 0.5);
      vB.set(8.0 - 2.4 * pull - d.grb[0], 6.4 - d.grb[2], 2.9 - d.grb[1]).multiplyScalar(d.ws).applyQuaternion(qW);
      vH.copy(d.wg.position).divideScalar(S); vB.add(vH); vH.lerp(vB, bolt); armIK(aR, vH, -0.35, -1, 0.75);
    }
    if (d.drum && d.anim === 'rpg') d.drum.visible = since > 4.2; // fired: the tube is empty until the reload (4.8 s) is nearly over and the new one is in
    else if (d.drum) { d.drumA = ease(d.drumA || 0, (d.shots || 0) * 1.0472, 9); d.drum.rotation.x = d.drumA; }
  }
  if (d.sp) { // the digger: spade out of the straps into both hands (digPose), the machine pistol is holstered
    if (dg >= 0) { digPose(d, dg, toChest, aR, aL); if (d.wg) d.wg.visible = false; }
    else { d.sp.position.set(0, 0, 0); d.sp.quaternion.identity(); if (d.wg) d.wg.visible = true; }
  }
}

// The digging stroke: where the blade tip is (body coordinates: x ahead, y up, z to the right) at phase s = 0..1: raised, stabbed into the ground, levered, lifted to the side, thrown.
const DG_K = [[0, 6.5, 3.8, 0.3], [0.25, 8.6, 0.3, 0.3], [0.42, 7.6, 0.2, 0.3], [0.62, 5.2, 4.2, 5.0], [0.78, 3.6, 3.2, 8.0], [1, 6.5, 3.8, 0.3]];
const SPADE_L = 11.4, SPADE_E = [-2.7, 12.3, 4.0]; // length of the spade; its top end in the carried part's own frame (three's order)
const dE = new THREE.Vector3(), dT = new THREE.Vector3(), dA = new THREE.Vector3(), dC0 = new THREE.Vector3(), dC1 = new THREE.Vector3(), dX = new THREE.Vector3(), dY = new THREE.Vector3(), dZ = new THREE.Vector3(), dR = new THREE.Vector3(), dM = new THREE.Matrix4(), dQ = new THREE.Quaternion();
const dB = new THREE.Vector3(), dP = new THREE.Vector3(), dRef = new THREE.Vector3(0, 0.6, 1);
/** Puts the spade into both hands and moves it through the stroke; toChest turns a point of the body frame into the chest's frame (it changes its argument). */
function digPose(d, s, toChest, aR, aL) {
  let i = 0; while (i < DG_K.length - 2 && s >= DG_K[i + 1][0]) i++;
  const a = DG_K[i], b = DG_K[i + 1], w = clamp((s - a[0]) / (b[0] - a[0]), 0, 1), e = w * w * (3 - 2 * w);
  dT.set(a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e, a[3] + (b[3] - a[3]) * e);
  dE.set(3.0, 7.0 + 1.2 * clamp(dT.y / 4, 0, 1), 0.4);
  dB.subVectors(dT, dE).normalize(); // the shaft in body coordinates, from his hands to the blade
  dC0.copy(dE); toChest(dC0);
  dC1.copy(dE).add(dB); toChest(dC1); dA.subVectors(dC1, dC0).normalize(); // the same in chest coordinates
  dR.copy(dE).add(dRef); toChest(dR); dR.sub(dC0); // the blade's broad side faces roughly sideways
  dZ.copy(dA).negate(); dY.copy(dR).addScaledVector(dA, -dR.dot(dA)).normalize(); dX.crossVectors(dY, dZ);
  dM.makeBasis(dX, dY, dZ); dQ.setFromRotationMatrix(dM);
  d.sp.quaternion.copy(dQ);
  v1.set(SPADE_E[0], SPADE_E[1], SPADE_E[2]).applyQuaternion(dQ); // its top end after the turn
  d.sp.position.copy(dC0).sub(v1).multiplyScalar(d.S);
  dP.copy(dE).addScaledVector(dB, 1.2); toChest(dP); armIK(aR, dP, -0.3, -1, 0.6); // both hands lie on the shaft
  dP.copy(dE).addScaledVector(dB, 5.0); toChest(dP); armIK(aL, dP, -0.3, -1, -0.6);
}

/** A man who is posed once (the gunner at a grip, a sentry in a nest) still moves his head: a slow drift, and now and then a look to one side.
 *  sd = his own random number, busy = he is firing (then he looks along his gun). Drawing only. */
export function poseGunner(d, t, sd = 0, busy = false) {
  if (!d.hd) return;
  if (!d.h0) d.h0 = d.hd.rotation.clone();
  const dt = d.gt ? Math.min(0.1, (t - d.gt) / 1000) : 0; d.gt = t;
  d.gq = (d.gq ?? 1) + ((busy ? 0 : 1) - (d.gq ?? 1)) * Math.min(1, dt * 6);
  const V = d.V && d.V.sd === sd ? d.V : (d.V = own(sd)), ts = t / 1000 / V.T + V.o, n = Math.floor(ts), u = ts - n, s = t / 1000;
  const look = hsh(n, sd) < 0.45 ? bump(clamp((u - 0.2) / 0.45, 0, 1), 0.28) * (hsh(n + 0.5, sd) < 0.5 ? -1 : 1) * (0.35 + 0.5 * hsh(n + 0.3, sd)) : 0;
  d.hd.rotation.set(d.h0.x + 0.04 * look * d.gq, d.h0.y + (look + 0.06 * V.wob * Math.sin(s * V.f2 + sd)) * d.gq, d.h0.z + 0.03 * V.wob * Math.sin(s * V.f1 + sd * 1.7) * d.gq);
}

/** Assault rifle (also the fallback): receiver, handguard, barrel with flash hider, curved magazine, stock, optic. */
function rifle(c) {
  c.box(5.6, 1.3, 7, 1.5, 6.2, 1.9, BLACK); // receiver
  limb2(c, [-0.2, 1.3, 6.0], [4.6, 1.3, 6.5], 1.1, 1.0, 1.8, 1.3, DARK); // stock, tapering to the shoulder
  c.box(-1.8, 1.3, 0.8, 1.3, 5.9, 2.4, STEEL); // butt plate
  limb2(c, [9.2, 1.3, 6.3], [14.6, 1.3, 6.3], 1.6, 1.4, 1.4, 1.3, DARK); // handguard
  c.tube(14, 19.5, 1.3, 7, 0.38, BLACK); // barrel
  c.tube(19.5, 21.2, 1.3, 7, 0.6, STEEL); // flash hider
  c.prism([[6.3, 6.2], [8.4, 6.2], [9.4, 3.8], [7.7, 3.8]], 0.7, 1.9, DARK); // curved magazine
  c.box(3.6, 1.3, 1.4, 1.2, 4.4, 2, BLACK); // pistol grip
  c.box(6.2, 1.3, 3.4, 1.1, 8.1, 0.9, BLACK); // optic
  c.box(6.2, 1.3, 1, 0.9, 9, 0.7, GLASS);
  c.box(13, 1.3, 0.6, 0.6, 6.9, 1.7, BLACK); // front sight: a post standing on the handguard (it used to float 0.7 above it)
}

/** Submachine gun (Hoodlum): short boxy body, short barrel, straight magazine, wire stock. */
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
  c.box(2.8, 1.3, 1.4, 1.1, 4.4, 1.8, BLACK); c.box(5.6, 1.3, 2.2, 1.1, 4.8, 1.4, DARK); // grip (behind the action, in reach of the shoulder), magazine
}

/** Bullpup sniper rifle (Krasny Vektor): short heavy dark-wood body with the magazine behind the grip, stubby barrel with a big slotted brake, slim long scope on a high mount. */
function sniperK(c) {
  loft(c, 3.0, 1.3, [[5.0, 1.4, 12.0], [6.2, 1.7, 12.0], [7.0, 1.4, 11.0]], WOOD); // one long wooden body from the shoulder to the handguard
  c.box(-3.3, 1.3, 0.8, 1.5, 5.8, 2.9, BLACK); // butt pad, with the cheek riser above
  c.box(-1.2, 1.3, 4.5, 1.4, 7.6, 0.9, WOOD);
  c.box(9.6, 1.3, 4.2, 1.6, 6.0, 1.7, DARK); // handguard cap
  c.tube(11.5, 17.5, 1.3, 6.2, 0.5, BLACK); // short stubby barrel
  c.tube(17.5, 20.8, 1.3, 6.2, 0.95, STEEL); // fat muzzle brake
  for (const x of [18.2, 19.3]) c.box(x, 1.3, 0.35, 2.0, 6.2, 2.0, BLACK); // its slots
  c.box(0.2, 1.3, 5.5, 1.3, 4.4, 2.8, DARK); // magazine behind the grip (bullpup)
  c.box(3.0, 1.3, 1.4, 1.1, 4.4, 1.8, BLACK); // grip
  c.box(4.4, 1.3, 2.5, 1.2, 7.3, 1.1, BLACK); // scope mount rail, high
  c.tube(2.0, 8.6, 1.3, 8.4, 0.5, BLACK); // slim PSO scope, set far back
  c.box(8.9, 1.3, 1.0, 1.4, 8.4, 1.4, DARK); // its sunshade hood
  c.box(1.6, 1.3, 0.7, 1.0, 8.4, 1.0, GLASS); // eyepiece
  c.prism([[12.8, 6.2], [13.4, 6.2], [14.8, 3.2], [14.2, 3.2]], 0.4, 0.8, STEEL); c.prism([[12.8, 6.2], [13.4, 6.2], [14.8, 3.2], [14.2, 3.2]], 1.8, 2.2, STEEL); // folded bipod legs
  for (const [x, z, k] of [[2.0, 6.3, 0], [4.6, 6.6, 1], [7.4, 6.4, 2], [10.2, 6.1, 3]]) c.box(x, 1.3, 1.9, 1.0, z, 0.55, ['#47543f', '#5c6a4a', '#39452f', '#6e7a58'][k]); // cloth strips wrapped round the rifle
}

/** Stinger (Luftabwehr): shoulder tube with a seeker head, grip stock and sight. */
function stinger(c) {
  c.tube(-4, 12, 2.5, 8.7, 1.25, OLIVE); // launch tube on the shoulder
  c.tube(-4.6, -4, 2.5, 8.7, 1.45, DARK); // rear cap
  c.tube(12, 13.5, 2.5, 8.7, 1.4, DARK); // front ring
  c.tube(13.5, 16.8, 2.5, 8.7, 0.85, STEEL); // seeker head
  c.box(15.8, 2.5, 1.2, 1.2, 8.1, 1.2, BLACK);
  c.box(4.4, 2.5, 2.4, 1.6, 6.2, 2.1, DARK); // grip stock
  c.box(2.8, 2.5, 1.2, 1.1, 4.8, 1.6, BLACK); // pistol grip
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
  c.box(2.2, 2.4, 1.4, 1.1, 4.6, 1.8, BLACK); // grip
  c.box(-2.4, 2.4, 3.4, 1.2, 10.4, 0.6, STEEL); // carry strap
}

/** Flamethrower: the gun with a nozzle and the pilot flame, and the hose that runs back to the tanks. */
function flame(c) {
  c.box(5.8, 1.3, 6.5, 1.5, 6.2, 1.8, DARK); // gun body
  c.tube(9, 16, 1.3, 7.1, 0.55, STEEL); // barrel
  c.tube(16, 17.4, 1.3, 7.1, 0.8, BLACK); // nozzle
  c.box(18, 1.3, 1.8, 1.8, 6.4, 1.8, ORANGE); // pilot flame
  c.box(18.8, 1.3, 1, 1.1, 6.8, 1, '#ffd36b');
  c.box(3.6, 1.3, 1.4, 1.1, 4.4, 1.8, BLACK); // grip
  c.limb([2.9, 1.3, 6.9], [0.4, 2.3, 5.4], 0.6, BLACK); c.limb([0.4, 2.3, 5.4], [-2.6, 1.6, 7.4], 0.6, BLACK); // hose, sagging back to the tanks
}

/** The Scorcher's armour (Bene 18.12.2026): a heavy fireproof cuirass in dark grey steel with an orange hazard band, big shoulder pauldrons, a groin apron, a neck collar,
 *  and a closed helmet with a dark visor and a glowing orange slit. Drawn over the plain uniform (chest group c, head group hc). */
function scorcherArmor(c, hc) {
  const PL = '#5b6065', PD = '#35393d', HZ = '#c8641e';
  loft(c, 0.16, 0, [[9.6, 5.0, 4.0], [11.6, 6.1, 4.7], [13.6, 6.2, 4.5], [14.5, 4.4, 3.1]], PL); // cuirass: broader and deeper than the plain vest
  c.box(3.2, 0, 0.7, 5.6, 9.8, 4.3, PD); // front plate
  c.box(3.65, 0, 0.45, 5.0, 11.7, 0.8, HZ); // orange hazard band across the plate
  for (const s of [-1, 1]) {
    loft(c, 0.1, s * 5.5, [[11.5, 1.7, 2.5], [13.6, 1.9, 2.6], [14.5, 1.3, 1.8]], PL); // pauldrons
    c.box(0.2, s * 5.6, 1.3, 1.1, 13.9, 0.8, PD); // rim on the pauldron
  }
  c.box(2.6, 0, 0.8, 4.2, 6.9, 3.0, PD); // groin apron
  c.box(-0.5, 0, 1.7, 4.8, 14.1, 0.9, PD); // collar
  loft(c, -1.7, 0, [[10.2, 3.3, 1.1], [13.6, 3.5, 1.2]], PL); // back plate (the tanks sit on it)
  loft(hc, 0.25, 0, [[15.1, 2.45, 2.7], [16.2, 2.8, 3.0], [17.5, 2.7, 2.9], [18.3, 1.7, 1.9]], PL); // closed helmet over the whole head
  hc.box(2.55, 0, 0.7, 4.0, 15.7, 1.7, '#14171a'); // dark visor
  hc.box(2.95, 0, 0.2, 3.2, 16.25, 0.45, '#ff9b3d'); // glowing slit
  hc.box(2.4, 0, 0.9, 2.4, 15.0, 0.9, PD); // respirator
}

/** The flamethrower's two fuel tanks, worn on the back (drawn with the chest). */
function flameTanks(c) {
  for (const s of [-1, 1]) {
    c.post(-2.55, s * 0.95, 0.9, 10.7, 3.6, '#8a3a22'); // tank
    c.post(-2.55, s * 0.95, 1.0, 11.0, 0.35, STEEL); c.post(-2.55, s * 0.95, 1.0, 13.6, 0.35, STEEL); // bands
  }
  c.box(-2.55, 0, 0.8, 1.4, 14.3, 0.5, STEEL); // valve block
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

/** Panzerfaust of the rebel rocket man (card rkt): a long thin sand coloured tube on the shoulder, a fat conical warhead that sticks out far past the muzzle, flip-up sight and a firing bar. */
function panzerfaust(c) {
  const SAND = '#a08a5c', SANDD = '#87724a', Y = 2.4, Z = 8.7;
  const cone = (x, r) => Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) * Math.PI / 4; return [x, Y + Math.cos(a) * r, Z + Math.sin(a) * r]; });
  c.tube(-6, 12, Y, Z, 0.85, SAND); // the long thin launch tube
  c.tube(-6.4, -5.6, Y, Z, 1.0, SANDD); // rear lip
  c.tube(11.4, 12.6, Y, Z, 1.05, SANDD); // joint to the warhead
  c.hull([...cone(12.6, 1.2), ...cone(13.6, 2.3), ...cone(15.0, 2.55)], SAND); // the warhead swells to its rim
  c.hull([...cone(14.6, 2.7), ...cone(16.0, 2.7)], SANDD); // fat rim ring
  c.hull([...cone(16.0, 2.2), ...cone(18.2, 1.5), ...cone(19.6, 0.9)], SAND); // blunt cone with a flat tip
  c.box(8.2, Y, 2.8, 1.5, Z + 0.9, 0.5, SANDD); // flip-up sight, base
  c.box(8.9, Y, 0.5, 1.2, Z + 1.6, 1.4, SANDD); // its leaf with the notch
  c.box(10.6, Y, 0.5, 0.6, Z + 1.2, 1.0, SANDD); // front post
  c.box(2.6, Y, 1.6, 1.0, 6.7, 2.4, DARK); // firing mechanism under the tube
  c.box(2.2, Y, 1.3, 1.0, 5.2, 2.0, BLACK); // grip
  c.box(5.8, Y, 1.0, 1.0, 7.4, 1.8, SANDD); // front hand hold
  c.box(-1.6, Y, 1.6, 1.0, Z + 0.9, 0.5, STEEL); // safety bar
}
/** RPG-7 of the rocket soldier of Krasny Vektor (card rpg): olive tube with a wooden heat guard, flared rear nozzle, the fat warhead in front. */
function rpg7(c) {
  const OL = '#4d5436', WOOD = '#8a5a32', Y = 2.4, Z = 8.7;
  const ring = (x, r) => Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) * Math.PI / 4; return [x, Y + Math.cos(a) * r, Z + Math.sin(a) * r]; });
  c.tube(-5.4, 11, Y, Z, 0.8, OL); // the tube
  c.hull([...ring(-8.2, 1.7), ...ring(-5.4, 0.85)], OL); // the flared nozzle
  c.tube(-1.2, 4.4, Y, Z, 1.12, WOOD); // wooden heat guard
  c.tube(11, 13, Y, Z, 0.55, DARK); // neck of the rocket
  c.hull([...ring(13, 0.7), ...ring(15.4, 1.9)], OL);
  c.hull([...ring(15.4, 1.9), ...ring(19.6, 0.35)], OL); // the pointed warhead
  c.box(5.6, Y, 0.5, 0.8, Z + 1.3, 1.6, DARK); // sight
  c.box(1.8, Y, 1.3, 1.0, 6.2, 2.6, BLACK); // grip
  c.box(5.4, Y, 1.1, 1.0, 6.9, 1.8, WOOD); // front grip
}
/** The Molotov cocktail of the rebel thrower (card mol): a green glass bottle with its liquid showing as a band, a rag stuffed in the neck. The flame is a mesh of its own (buildSoldier, flickers in poseSoldier). */
const MG_GLASS = '#3d6b3f', MG_LIQ = '#c9a23c', MG_CLOTH = '#d6cdb0', MG_CLOTH2 = '#b8ad88', MG_CHAR = '#2b1d14';
function molotov(c) {
  loft(c, 3, 1.3, [[3.6, 2.3, 2.3], [4.0, 2.55, 2.55], [6.5, 2.55, 2.55], [6.9, 2.3, 2.3]], MG_GLASS); // the bottle
  loft(c, 3, 1.3, [[4.1, 2.64, 2.64], [6.0, 2.64, 2.64]], MG_LIQ); // the liquid, seen through the glass
  loft(c, 3, 1.3, [[6.8, 2.4, 2.4], [7.6, 1.9, 1.9], [8.3, 1.1, 1.1]], MG_GLASS); // shoulder
  loft(c, 3, 1.3, [[8.2, 1.1, 1.1], [9.9, 1.0, 1.0]], MG_GLASS); // neck
  loft(c, 3, 1.3, [[9.6, 1.45, 1.45], [10.1, 1.45, 1.45]], '#2f4f31'); // lip
  c.box(3.9, 1.3, 0.35, 0.5, 4.4, 2.0, '#9fd0a0'); // glint on the glass
  c.limb([3.0, 1.3, 9.4], [3.15, 1.3, 11.3], 0.95, MG_CLOTH); // the rag in the neck
  c.limb([3.1, 1.3, 10.9], [3.2, 1.3, 11.6], 1.05, MG_CHAR); // scorched end
  c.limb([3.4, 1.9, 10.3], [4.6, 2.7, 7.9], 0.6, MG_CLOTH2); // a loose end hanging down
}
/** His flame: its own little mesh at the top of the bottle (own group, drawn unlit), so that it can be scaled and swayed every frame. */
function molFlame(c) {
  loft(c, 3.2, 1.3, [[11.3, 1.7, 1.7], [12.2, 3.0, 3.0], [13.4, 2.5, 2.5], [14.6, 1.3, 1.3], [15.7, 0.1, 0.1]], '#ff7a1a');
  loft(c, 3.2, 1.3, [[11.5, 1.1, 1.1], [12.3, 1.8, 1.8], [13.2, 1.2, 1.2], [14.2, 0.1, 0.1]], '#ffd23f');
}
let FLAME_MAT = null;
/** What he carries besides the bottle in his hand: a second bottle at the right hip with a rag in its neck, and a rag tucked into the belt. */
function molGear(c) {
  c.post(-1.0, 3.25, 0.85, 7.9, 2.3, MG_GLASS);
  c.post(-1.0, 3.25, 0.88, 8.4, 1.0, MG_LIQ);
  c.post(-1.0, 3.25, 0.4, 10.2, 1.0, MG_GLASS);
  c.limb([-1.0, 3.25, 10.7], [-0.9, 3.3, 12.0], 0.6, MG_CLOTH);
  c.limb([-0.6, 3.5, 10.5], [0.3, 3.7, 8.6], 0.5, MG_CLOTH2);
  c.limb([1.0, -2.3, 9.8], [1.3, -2.6, 7.7], 0.75, MG_CLOTH); // a rag hanging from the belt
}
const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
/** The throw, from the recoil value (rc jumps to 1 with every shot and decays in 0.2 s, too short for a gesture: the moment it rises starts his own clock d.tt). */
function throwState(d, t, rc) {
  if (!t) { d.tt = undefined; d.rp = 0; return { T: 9, sk: 0 }; }
  if (rc > (d.rp || 0) + 0.05) d.tt = t;
  d.rp = rc;
  const T = d.tt === undefined ? 9 : (t - d.tt) / 1000;
  return { T, sk: T < 0.1 ? smooth(T / 0.1) : T < 0.45 ? 1 - smooth((T - 0.1) / 0.35) : 0 }; // sk: how far the body has turned into the throw
}
// hand keyframes in chest coordinates (x ahead, y up, z right) and the tilt of the bottle (+ = neck back)
const MKF = { C: [3.0, 11.2, 2.0, -0.3], W: [-2.8, 16.6, 3.9, 0.95], R: [4.6, 13.4, 1.7, -0.7], F: [4.4, 8.8, 0.6, -1.7], G: [-0.6, 9.4, 3.1, 0.2] };
const mix4 = (a, b, e) => a.map((v, i) => v + (b[i] - v) * e);
/** Arms of the thrower: carries the burning bottle in front of him while walking; aiming, he winds up behind the shoulder; at the shot the arm swings
 *  forward, the bottle is gone from his hand, the hand goes to the hip bottle and brings out a new one (T = seconds since the throw). */
function molArms(d, TH, ak, k, ph, t, swing, aR, aL) {
  const T = TH.T, S = d.S;
  let base = mix4(MKF.C, MKF.W, ak); base[1] += 0.15 * Math.sin(ph * 2 + 1) * k;
  let h = base, aw = ak;
  if (T < 0.1) { h = mix4(base, MKF.R, smooth(T / 0.1)); aw = 1; }
  else if (T < 0.3) { h = mix4(MKF.R, MKF.F, smooth((T - 0.1) / 0.2)); aw = 1 - smooth((T - 0.1) / 0.2); }
  else if (T < 0.55) { h = mix4(MKF.F, MKF.G, smooth((T - 0.3) / 0.25)); aw = 0; }
  else if (T < 0.8) { h = MKF.G.slice(); h[1] += 0.25 * Math.sin((T - 0.55) * 30); aw = 0; }
  else if (T < 1.1) { const e = smooth((T - 0.8) / 0.3); h = mix4(MKF.G, base, e); aw = e * ak; }
  vH.set(h[0], h[1], h[2]);
  armIK(aR, vH, -0.2 * aw, -1 + 1.2 * aw, 0.6 + 0.4 * aw);
  d.wg.visible = T < 0.07 || T >= 0.8;
  d.wg.scale.setScalar(Math.max(0.001, d.ws * (T >= 0.8 && T < 1.0 ? smooth((T - 0.8) / 0.2) : 1)));
  d.wg.position.copy(v3).multiplyScalar(S);
  d.wg.quaternion.setFromEuler(eu.set(0, 0, h[3]));
  if (d.fl) { // the flame: never still
    const f1 = Math.sin(t / 41), f2 = Math.sin(t / 23 + 1.7), f3 = Math.sin(t / 67 + 0.6), stretch = T < 0.07 ? 1.3 : 1;
    d.fl.scale.set(0.92 + 0.12 * f2, (1 + 0.22 * f1 + 0.1 * f2) * stretch, 0.92 + 0.12 * f3);
    d.fl.rotation.set(0.14 * f3, 0, 0.14 * f2 - 0.2 * k);
  }
  swing(aL, 0.9); vL.copy(vH);
  const out = vH.set(3.2 - 4.7 * TH.sk, 12.3 - 0.8 * TH.sk, -2.2 - 1.2 * TH.sk); // the free hand reaches forward for balance, and is pulled back in the throw
  vL.lerp(out, ak); armIK(aL, vL, -0.2, -1, -0.7);
}
const GUNS = { pil: pistol, bos: pistol, smu: pistol, erp: pistol, agt: machinePistol, ama: rifle, fco: sniper, rsn: sniper, ak: rifle, sic: rifle, eli: eliRifle, uzi: smg, snp: sniper, snk: sniperK, gue: carbine, gur: carbine, rkt: panzerfaust, rpg: rpg7, grb: machinePistol, pzf: stinger, gl: launcher, mol: molotov, jav: javelin, flame, sg: shotgun };

// Which of Terra Firma's men have dark skin (about one in five, drawing only). seed = the unit he belongs to (render3d.js sets it before
// building, so a man keeps his look when he is rebuilt or falls); n counts the men of one unit (a gun crew); force = this man, yes.
export const SKIN_ROLL = { seed: null, n: 0, force: false };
const darkRoll = () => { if (SKIN_ROLL.force) return true; if (SKIN_ROLL.seed === null || SKIN_ROLL.seed === undefined) return false; const v = Math.sin(SKIN_ROLL.seed * 127.1 + SKIN_ROLL.n++ * 311.7 + 17.3) * 43758.5453; return v - Math.floor(v) < 0.2; };

// The Hoodlum has ten looks (Bene 23.12.2026), rolled like the skin from his unit, so he keeps it when he is rebuilt or falls. No unit, no roll: the first.
const hoodRoll = () => { if (SKIN_ROLL.seed === null || SKIN_ROLL.seed === undefined) return 0; const v = Math.sin(SKIN_ROLL.seed * 93.17 + SKIN_ROLL.n++ * 57.31 + 2.9) * 43758.5453; return Math.floor((v - Math.floor(v)) * 10); };

/** Builds one soldier into group g. weapon = key of WEAPONS ('' = no weapon in the hands: arms hang relaxed and swing). */
/** The standard man of each faction, the crew of its fortifications: '' = the plain soldier. */
export const CREW = { aegis: 'tf', cartel: 'uzi', aurora: 'agt', krasny: 'ama', freedom: 'gue' };
/** The build of a man against the old, stocky one (all chosen by the AI): head, upper body, feet, and the growth that gives him his height back. */
export const BUILD = { head: 0.84, upper: 0.88, wide: 0.9, foot: 0.88, all: 1.055, gun: 0.86 }; // wide: the shoulders once more; gun: a rifle was 1.45 m long
export function buildSoldier({ g, mat, S, sh, armed, weapon, grip, general }) { // grip: [right hand, left hand] to hold something that is not his own weapon
  const fit = /#([a-z.]+)/.exec(weapon || '')?.[1] ?? ''; if (fit) weapon = weapon.replace(/#[a-z.]+/, ''); // '#long.heavy': the modules of the workshop (fits.js, model-fit.js)
  const lv = +(/~(\d)/.exec(weapon || '')?.[1] ?? 1); if (lv > 1) weapon = weapon.replace(/~\d/, ''); // '~2', '~3': a unit of level II or III (model-level.js)
  const rk = weapon && weapon.startsWith('rek') ? (+weapon.slice(3) || 0) % REKS.length : -1, rek = general || (rk >= 0 ? REKS[rk] : null); // 'rek0'..'rek3': a recruit of Krasny Vektor, the Hoodlum's weapon in another outfit
  const key = rek ? (general ? 'uzi' : 'ak') : VIP_W.has(weapon) ? 'bos' /* every VIP moves and holds his pistol like the Cartel boss, dressed by his own role */ : weapon && weapon !== 'tf' ? Object.keys(GUNS).find((k) => weapon.startsWith(k)) || 'ak' : '';
  const tf = weapon === 'tf' ? 'crew' : rk >= 0 ? `rek${rk}` : weapon === 'uzi' && !general ? `uzi${hoodRoll()}` : !general && key && hasRole(weapon) ? weapon : !general && key && hasRole(key) ? key : null; // weapon itself first: a picture may dress its own variant ('sic19') // the detailed soldiers have their own parts (model-tf.js and the faction files), on the same joints
  const ride = key === 'gur', che = key === 'gue' || key === 'rsn' || key === 'rkt' || key === 'mol' || ride, dig = key === 'grb', eli = key === 'eli', smu = key === 'smu' ? 'smu' : key === 'erp' ? 'erp' : key === 'bos' ? 'bos' : key === 'sic' ? 'sic' : false, smuC = smu === 'sic' ? SIC_JACKET : smu === 'erp' ? ERP_JACKET : smu === 'bos' ? BOSS_SUIT : SMU_COAT, smuP = smu === 'sic' ? SIC_PANTS : smu === 'erp' ? ERP_PANTS : smu === 'bos' ? BOSS_PANTS : SMU_PANTS, agt = key === 'agt', ama = key === 'ama', gang = key === 'uzi' || dig || agt || smu, gun = armed && key ? GUNS[key] : null, H = gun ? (tf ? TF_HOLD[tf] : HOLD[key]) : null;
  const rig = new THREE.Group(); g.add(rig); // the whole jointed body in one group, so that it can be swapped for one baked mesh far from the camera
  const pel = pivotGroup(rig, [0, 0, HIPZ], [0, 0, HIPZ], S), pc = collector(S); // the pelvis carries the legs and the chest
  const dark = !!(tf && roleOf(tf)?.tf) && darkRoll();
  const part = (parent, name, draw) => tfMesh(parent, mat, S, `${tf}|${name}|${sh.C}${lv > 1 ? '~' + lv : ''}${fitTag(fit, name, H?.mode)}`, fitPart(fit, name, lv > 1 ? levelPart(tf, lv, name, draw, sh, H?.mode) : draw, sh, H?.mode, H?.R?.[0]), dark);
  if (tf) part(pel.I, 'pelvis', (b) => tfPelvis(b, tf, sh));
  else pelvis(pc, rek ? rek.trousers : smu ? smuP : eli ? ELI_PANTS : che ? CHE_TROUSERS : dig ? DIG_TROUSERS : agt ? AG_SUIT : sh.T, gang && !dig || agt); pc.flush(pel.I, mat);
  const horse = ride ? buildHorse({ parent: rig, mat, S, lv, sh }) : null; // the mounted Guerrillero: his horse stands in the same rig (it is posed with him)
  const legs = tf ? [-1, 1].map((side) => { // the same joints as legRig
    const y = side * HIPY, hip = [0, y, HIPZ], knee = [0, y, KNEEZ], ank = [0, y, ANK];
    const h = pivotGroup(pel.I, hip, hip, S), k = pivotGroup(h.I, knee, knee, S), f = pivotGroup(k.I, ank, ank, S);
    part(h.I, `thigh${side}`, (b) => tfThigh(b, tf, side)); part(k.I, `shin${side}`, (b) => tfShin(b, tf, side)); part(f.I, `foot${side}`, (b) => tfFoot(b, tf, side));
    return { side, hip: h.G, knee: k.G, foot: f.G };
  }) : legRig(pel.I, mat, S, rek ? rek.trousers : smu ? smuP : eli ? ELI_PANTS : che ? CHE_TROUSERS : dig ? DIG_TROUSERS : agt ? AG_SUIT : sh.T, gang && !dig || agt);
  const up = pivotGroup(pel.I, [0, 0, WAISTZ], [0, 0, WAISTZ], S); up.G.rotation.order = 'YZX'; // the chest turns, leans and rolls at the waist
  const tc = collector(S), hc = collector(S);
  if (tf) part(up.I, 'chest', (b) => tfChest(b, tf, sh));
  else torso(tc, rek ? rek.shirt : smu ? smuC : eli ? ELI_CAM : che ? CHE_SHIRT : dig ? DIG_JACKET : agt ? AG_SHIRT : sh.T, sh.C, sh.D, gang, hc, key !== 'flame', rek, key === 'snk', che, dig, agt, ama, eli, smu); // the Scorcher carries his tanks instead of the backpack; the pioneer a yellow hard hat
  if (key === 'mol' && !tf) molGear(tc);
  if (key === 'flame' && gun && !tf) { flameTanks(tc); scorcherArmor(tc, hc); }
  tc.flush(up.I, mat);
  let sp = null; // the digger's spade: a part of its own on the chest, carried on his back, in his hands while he digs
  if (dig) { const SP = pivotGroup(up.I, [0, 0, 0], [0, 0, 0], S); if (tf) part(SP.I, 'spade', TF_BACK[tf]); else { const spc = collector(S); diggerSpade(spc); spc.flush(SP.I, mat); } sp = SP.G; }
  const HG = pivotGroup(up.I, NECKP, NECKP, S); hc.flush(HG.I, mat); HG.G.rotation.order = 'YZX'; // the head turns on the neck
  if (tf) part(HG.I, 'head', (b) => tfHead(b, tf, sh));
  // arms: with a weapon in both hands they share one group with it (hinged between the shoulders); otherwise each arm has its own
  const two = !!gun && !gang && key !== 'mol', shR = [0, SHY, SHZ], shL = [0, -SHY, SHZ], mid = [0, 0, SHZ];
  const A = pivotGroup(up.I, two ? mid : shR, two ? mid : shR, S), LAg = two ? null : pivotGroup(up.I, shL, shL, S);
  const hand = eli ? ELI_GLOVE : dig ? DIG_GLOVE : gang || agt ? SKIN : BLACK;
  const cap = rek ? rek.jacket : smu ? smuC : eli ? ELI_CAM : che ? CHE_JACKET : dig ? DIG_JACKET : agt ? AG_SUIT : sh.C;
  const sleeve = rek ? rek.jacket : smu ? smuC : eli ? ELI_CAM : che ? CHE_JACKET : dig ? DIG_JACKET : agt ? AG_SUIT : gang ? sh.C : sh.T, band = rek ? sh.C : key === 'snk' ? KRED : che || dig ? sh.C : null;
  const tfArm = (parent, side) => { // the same joints as armRig
    const y = side * SHY, sho = [0, y, SHZ], elb = [0, y, SHZ - LA];
    const s = pivotGroup(parent, sho, sho, S), e = pivotGroup(s.I, elb, elb, S);
    part(s.I, `upper${side}`, (b) => tfUpperArm(b, tf, side, sh)); part(e.I, `fore${side}`, (b) => tfForearm(b, tf, side));
    return { side, s: s.G, e: e.G, sho: new THREE.Vector3(0, SHZ, y) };
  };
  const arms = tf ? [tfArm(A.I, 1), tfArm((LAg || A).I, -1)] : [armRig(A.I, 1, mat, S, sleeve, cap, hand, !gang && !agt, band), armRig((LAg || A).I, -1, mat, S, sleeve, cap, hand, !gang && !agt, band)];
  let wg = null, lrel = null, fl = null, drum = null;
  if (gun) {
    const wc = collector(S);
    const W = pivotGroup(A.I, H.R, H.R, S); // hinged at the grip; poseSoldier puts it into the right hand
    if (tf) {
      part(W.I, 'gun', TF_GUNS[tf]);
      const X = TF_EXTRA[tf]; if (X) { const D = pivotGroup(W.I, X.at, X.at, S); part(D.I, 'extra', X.draw); drum = D.G; if (roleOf(tf).anim === 'rpg') solo(D.G); } // the drum of the launcher; the grenade of the RPG and of the Panzerfaust is hidden after the shot, so it must not be part of the skinned body (it hung in the air, Bene 01.01.2027)
    } else { gun(wc); wc.flush(W.I, mat); }
    wg = W.G; wg.scale.setScalar(H.ws * BUILD.gun);
    if (key === 'mol') { // the flame on the bottle: its own group, drawn unlit
      const F = pivotGroup(W.I, [3.2, 1.3, 11.3], [3.2, 1.3, 11.3], S), fc = collector(S); molFlame(fc);
      FLAME_MAT = FLAME_MAT || new THREE.MeshBasicMaterial({ vertexColors: true });
      fc.flush(F.I, () => FLAME_MAT); F.I.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = false; }); fl = F.G;
    }
    if (H.L) lrel = new THREE.Vector3((H.L[0] - H.R[0]) * H.ws * BUILD.gun, (H.L[2] - H.R[2]) * H.ws * BUILD.gun, (H.L[1] - H.R[1]) * H.ws * BUILD.gun);
  }
  if (wg && (key === 'mol' || key === 'grb')) solo(wg); // the thrown bottle and the digger's pistol are hidden at times
  const d = { tf, drum, kneels: !!(tf && roleOf(tf).kneels), anim: (tf && roleOf(tf).anim) || '', grb: H ? H.R : null, kn: 0, st: 0, tc: 0, sp, legs, pel: pel.G, up: up.G, hd: HG.G, arms, wg, lrel, fl, ws: H ? H.ws * BUILD.gun : 1, S, ag: A.G, la: LAg ? LAg.G : null, gang, horse, mode: H ? H.mode : '', grip: gun ? null : grip || null, kick: gun ? KICK[key] ?? 1 : 0, sty: STYLE[gun ? key : 'none'] || STYLE.none };
  d.rig = rig; d.host = g;
  if (!d.grip && !ride) { // a man on his own feet can be drawn as one baked mesh (not the rider: his horse has its own stride) when he is small on the screen
    let m0 = null; rig.traverse((o) => { if (!m0 && o.isMesh) m0 = o; });
    if (m0) { d.fmat = m0.material; d.fshadow = m0.castShadow; d.fkey = [key, tf, rk, armed ? 1 : 0, dark ? 1 : 0, S, sh.T, sh.C, sh.D, m0.material.uuid, lv, fit].join('|'); }
  }
  if (d.grip) { // lean towards a grip that the arms could not reach from upright
    for (d.lean = 0; d.lean < 0.6; d.lean += 0.06) {
      const c = Math.cos(d.lean), s = Math.sin(d.lean), sx = (SHZ - WAISTZ) * s, sz = WAISTZ + (SHZ - WAISTZ) * c;
      if (d.grip.every((p, i) => Math.hypot(p[0] - sx, p[1] - (i ? -SHY : SHY), p[2] - sz) < LA + LF - 0.25)) break;
    }
  }
  // Real proportions (Bene 01.01.2027: "proper proportions", not toys): measured before, the head with its helmet was 21 % of the height, the shoulders 39 %.
  // The joints stay where every pose expects them; the groups shrink around their own pivots instead: the head on the neck, the upper body
  // (chest, arms, weapon) at the waist, the feet shorter and slimmer, and the whole man grows back to his old height. A man at a fixed grip keeps
  // his upper body (his hands must reach it), a rider keeps the size of his horse.
  HG.G.scale.setScalar(BUILD.head);
  if (!d.grip) { up.G.scale.set(BUILD.upper, BUILD.upper, BUILD.upper * BUILD.wide); for (const l of legs) l.foot.scale.set(BUILD.foot, 1, BUILD.foot); if (!ride) rig.scale.setScalar(BUILD.all); }
  poseSoldier(d, 0, 0, 0, 0, 0.3, 0.5, false); // a sane pose for models that are never animated (ghosts, the fallen)
  return d;
}

// model-weapons.js - the weapons mounted on vehicles and in emplacements, in real proportions (Bene 01.01.2027: "keine Lego- oder Spielzeug-Optik mehr,
// militärisch, mit Details"). Every gun is drawn along +x from its rear end x0 to its muzzle x1; its size follows from that length alone
// (k = model units per 10 cm of the real weapon), so a gun can never again be too fat for its length. Widths are 15 % over the real ones, no more:
// at the game's zoom a true 12.7 mm barrel would be a hair.
// b is a builder from model-parts.js (box, bev, tube, hull). Only looks: muzzle positions stay where the models had them.
const GUN = '#2a2c2e', GUN_L = '#3d4043', PARK = '#4b4e4a', BLK = '#131415', WORN = '#6a6e70', WOOD = '#5a3d24', BRASS = '#b58a3c', LENS = '#1b2a33';
const FAT = 1.15;

/** Dark holes through a tube between xa and xb: short black pins across it, which read as the perforation of a barrel jacket. */
function holes(b, xa, xb, y, z, r, step, k) {
  let i = 0;
  for (let x = xa; x <= xb; x += step, i++) {
    const a = i % 2 ? Math.PI / 4 : 0, c = Math.cos(a) * r * 1.03, s = Math.sin(a) * r * 1.03;
    b.tube([x, y - c, z - s], [x, y + c, z + s], 0.1 * k, 0.1 * k, BLK, 5);
    b.tube([x, y + s, z - c], [x, y - s, z + c], 0.1 * k, 0.1 * k, BLK, 5);
  }
}

/** Spade grips with their frame and the butterfly trigger, behind the back plate at x. */
function spades(b, x, y, z, k, wood) {
  for (const s of [-1, 1]) {
    for (const d of [-0.62, 0.62]) b.tube([x, y + s * 0.42 * k, z + d * k], [x - 1.25 * k, y + s * 0.62 * k, z + d * k], 0.1 * k, 0.1 * k, GUN_L, 5);
    b.tube([x - 1.25 * k, y + s * 0.62 * k, z - 0.68 * k], [x - 1.25 * k, y + s * 0.62 * k, z + 0.68 * k], 0.2 * k, 0.2 * k, wood ? WOOD : BLK, 7);
  }
  b.box(x - 0.55 * k, y, 0.5 * k, 0.55 * k, z - 0.12 * k, 0.24 * k, WORN); // butterfly trigger
}

/**
 * A heavy machine gun. style 'm2': Browning with its perforated barrel support; 'dshk': finned barrel and the flat wide muzzle brake;
 * 'kord': smooth heavy barrel with a long slotted brake; 'pk': a light general-purpose gun with a gas tube under the barrel.
 * o.grips false leaves the spade grips away (remote stations, coaxial guns), o.col paints the receiver.
 */
export function heavyMG(b, x0, x1, y, z, o = {}) {
  const style = o.style || 'm2', L = x1 - x0, k = (L / ({ m2: 16.5, dshk: 16.2, kord: 16.8, pk: 11.6 })[style]) * (o.k || 1), col = o.col || GUN;
  const rl = (style === 'pk' ? 3.4 : 5.5) * k, w = (style === 'pk' ? 0.85 : 1.15) * k * FAT, h = (style === 'pk' ? 1.1 : 1.5) * k * FAT, zb = z - h * 0.56, xf = x0 + rl;
  // ---- receiver: body, top cover with latch and rear sight, back plate and buffer, side plates with their rivets ----
  b.bev(x0 + rl / 2, y, rl, w, zb, h, col, 0.14 * k);
  b.box(x0 + rl * 0.56, y, rl * 0.66, w * 0.9, zb + h - 0.02 * k, 0.2 * k, GUN_L);
  b.box(x0 + rl * 0.9, y, 0.45 * k, w * 0.46, zb + h + 0.16 * k, 0.24 * k, BLK);
  b.box(x0 + rl * 0.17, y, 0.5 * k, 0.8 * k, zb + h, 0.16 * k, BLK); b.box(x0 + rl * 0.17, y, 0.14 * k, 0.5 * k, zb + h + 0.14 * k, 0.9 * k, BLK); // rear sight base and leaf
  b.box(x0 - 0.1 * k, y, 0.24 * k, w * 1.06, zb + 0.06 * k, h * 0.96, BLK);
  b.tube([x0 - 0.2 * k, y, z + 0.1 * k], [x0 - 0.95 * k, y, z + 0.1 * k], 0.36 * k, 0.3 * k, GUN_L, 8);
  for (const s of [-1, 1]) {
    b.box(x0 + rl * 0.5, y + s * (w / 2 + 0.03 * k), rl * 0.86, 0.05 * k, zb + h * 0.2, h * 0.5, GUN_L);
    for (let i = 0; i < 6; i++) for (const d of [0.16, 0.78]) b.box(x0 + rl * (0.1 + i * 0.16), y + s * (w / 2 + 0.07 * k), 0.13 * k, 0.05 * k, zb + h * d, 0.13 * k, WORN);
  }
  b.box(x0 + rl * 0.6, y - w / 2 - 0.12 * k, rl * 0.42, 0.14 * k, z - 0.36 * k, 0.2 * k, GUN_L); // the slide of the charging handle
  b.tube([x0 + rl * 0.44, y - w / 2, z - 0.26 * k], [x0 + rl * 0.44, y - w / 2 - 0.75 * k, z - 0.26 * k], 0.11 * k, 0.15 * k, BLK, 6);
  b.box(x0 + rl * 0.8, y + w / 2 + 0.32 * k, 0.95 * k, 0.64 * k, z + 0.2 * k, 0.2 * k, GUN_L); // feed tray
  if (o.grips !== false) spades(b, x0 - 0.2 * k, y, z, k, style === 'dshk');
  // ---- trunnion block and barrel ----
  b.tube([xf, y, z], [xf + 0.8 * k, y, z], 0.56 * k * FAT, 0.5 * k * FAT, col, 10);
  const xb = xf + 0.8 * k, rb = 0.24 * k * FAT;
  if (style === 'm2') {
    const xj = xb + 3.3 * k;
    b.tube([xb, y, z], [xj, y, z], 0.42 * k * FAT, 0.42 * k * FAT, PARK, 12); holes(b, xb + 0.4 * k, xj - 0.3 * k, y, z, 0.42 * k * FAT, 0.5 * k, k);
    b.tube([xj, y, z], [xj + 0.25 * k, y, z], 0.48 * k * FAT, 0.34 * k * FAT, GUN_L, 12);
    b.tube([xj, y, z], [x1 - 0.5 * k, y, z], rb * 1.1, rb * 0.92, GUN, 9);
    b.tube([xj + 1.2 * k, y, z + rb], [xj + 1.2 * k, y + 0.9 * k, z + rb + 0.5 * k], 0.09 * k, 0.09 * k, BLK, 5); b.tube([xj + 1.2 * k, y + 0.9 * k, z + rb + 0.5 * k], [xj + 2.1 * k, y + 0.9 * k, z + rb + 0.5 * k], 0.14 * k, 0.14 * k, WOOD, 6); // carrying handle
    b.tube([x1 - 0.5 * k, y, z], [x1, y, z], rb * 1.25, rb * 1.12, GUN_L, 9);
  } else if (style === 'dshk') {
    const xe = xb + (x1 - xb) * 0.62;
    b.tube([xb, y, z], [x1 - 1.3 * k, y, z], rb * 1.1, rb * 0.95, GUN, 9);
    for (let x = xb + 0.3 * k; x < xe; x += 0.3 * k) b.tube([x, y, z], [x + 0.09 * k, y, z], 0.42 * k * FAT, 0.42 * k * FAT, GUN_L, 10); // the cooling fins, thin and close
    b.tube([x1 - 1.5 * k, y, z], [x1 - 1.25 * k, y, z], rb * 1.5, rb * 1.5, GUN_L, 8);
    b.bev(x1 - 0.62 * k, y, 1.25 * k, 1.7 * k, z - 0.36 * k, 0.72 * k, GUN_L, 0.16 * k); // the flat brake
    for (const s of [-1, 1]) b.box(x1 - 0.62 * k, y + s * 0.5 * k, 0.8 * k, 0.26 * k, z - 0.38 * k, 0.76 * k, BLK);
  } else if (style === 'kord') {
    b.tube([xb, y, z], [xb + 2.2 * k, y, z], rb * 1.5, rb * 1.3, GUN_L, 10);
    b.tube([xb + 2.2 * k, y, z], [x1 - 1.6 * k, y, z], rb * 1.2, rb, GUN, 9);
    for (let i = 0; i < 5; i++) b.tube([xb + (2.6 + i * 0.5) * k, y, z], [xb + (2.72 + i * 0.5) * k, y, z], rb * 1.45, rb * 1.45, GUN_L, 8);
    b.tube([x1 - 1.6 * k, y, z], [x1, y, z], rb * 1.7, rb * 1.55, GUN_L, 10); // long brake with its slots
    for (let i = 0; i < 3; i++) b.box(x1 - (1.3 - i * 0.45) * k, y, 0.22 * k, rb * 3.6, z - rb * 0.5, rb, BLK);
  } else {
    b.tube([xb, y, z], [x1 - 0.7 * k, y, z], rb, rb * 0.85, GUN, 8);
    b.tube([xb, y, z - 0.42 * k], [xb + (x1 - xb) * 0.55, y, z - 0.42 * k], 0.15 * k, 0.15 * k, GUN_L, 6); // gas tube
    b.box(xb + (x1 - xb) * 0.55, y, 0.3 * k, 0.3 * k, z - 0.5 * k, 0.5 * k, GUN_L);
    b.tube([x1 - 0.7 * k, y, z], [x1, y, z], rb * 1.1, rb * 1.5, GUN_L, 8); // flash hider
  }
  b.tube([x1 - 0.03 * k, y, z], [x1 + 0.03 * k, y, z], rb * 0.55, rb * 0.55, BLK, 6); // the bore
  const xs = style === 'dshk' ? x1 - 1.9 * k : x1 - 1.1 * k; // front sight on its band
  b.tube([xs, y, z], [xs + 0.22 * k, y, z], rb * 1.45, rb * 1.45, GUN_L, 8); b.box(xs + 0.11 * k, y, 0.14 * k, 0.14 * k, z + rb, 0.85 * k, BLK);
  return k;
}

/** The belt from an ammunition box up into the feed: links of brass from p0 to p1, sagging by sag. */
export function belt(b, p0, p1, sag, k, n = 9) {
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, s = Math.sin(t * Math.PI) * sag, x = p0[0] + (p1[0] - p0[0]) * t, y = p0[1] + (p1[1] - p0[1]) * t, z = p0[2] + (p1[2] - p0[2]) * t + s;
    b.tube([x - 0.45 * k, y, z], [x + 0.28 * k, y, z], 0.1 * k, 0.1 * k, BRASS, 5); b.tube([x + 0.28 * k, y, z], [x + 0.5 * k, y, z], 0.1 * k, 0.03 * k, '#8a5a2a', 5);
  }
}

/**
 * An automatic cannon (20 to 30 mm): slender barrel with a thicker reinforce, fluted middle and a multi-chamber muzzle brake.
 * r = the radius of the barrel at its root in model units; o.sleeve adds the perforated support sleeve of a 2A72.
 */
export function autocannon(b, x0, x1, y, z, r, o = {}) {
  const L = x1 - x0, col = o.col || GUN;
  b.tube([x0, y, z], [x0 + L * 0.16, y, z], r * 1.7, r * 1.5, col, 12); // reinforce at the mantlet
  b.tube([x0 + L * 0.16, y, z], [x1 - r * 5, y, z], r, r * 0.82, GUN, 10);
  if (o.sleeve) { const xa = x0 + L * 0.16, xe = x0 + L * 0.62; b.tube([xa, y, z], [xe, y, z], r * 1.32, r * 1.32, PARK, 12); holes(b, xa + r, xe - r, y, z, r * 1.32, r * 1.9, r * 2.4); b.tube([xe, y, z], [xe + r * 0.8, y, z], r * 1.45, r * 1.1, GUN_L, 12); }
  else for (let i = 0; i < 3; i++) b.tube([x0 + L * (0.3 + i * 0.14), y, z], [x0 + L * (0.3 + i * 0.14) + r * 0.5, y, z], r * 1.28, r * 1.28, GUN_L, 10);
  for (let i = 0; i < 3; i++) { const x = x1 - r * (5 - i * 1.7); b.tube([x, y, z], [x + r * 1.1, y, z], r * 1.55, r * 1.55, GUN_L, 10); b.box(x + r * 1.4, y, r * 0.5, r * 3.3, z - r * 0.5, r, BLK); } // brake: three chambers
  b.tube([x1 - 0.02, y, z], [x1 + 0.02, y, z], r * 0.5, r * 0.5, BLK, 6);
}

/**
 * A tank or artillery barrel: thermal sleeve in sections with its straps, bore evacuator, muzzle reference sensor or brake.
 * r = radius at the root. o.evac (0..1 along the barrel, 0 = none), o.brake ('none' | 'single' | 'double' | 'pepper'), o.col paints it.
 */
export function bigBarrel(b, x0, x1, y, z, r, o = {}) {
  const L = x1 - x0, col = o.col || PARK, dark = o.dark || GUN_L, n = 12, taper = o.taper ?? 0.8, at = (t) => r * (1 - (1 - taper) * t);
  const ev = o.evac ?? 0.45, cut = [0, 0.2, ev ? ev - 0.07 : 0.5, ev ? ev + 0.07 : 0.5, 0.78, 1].filter((t, i, a) => i === 0 || t > a[i - 1]);
  for (let i = 0; i + 1 < cut.length; i++) {
    const a = cut[i], c = cut[i + 1], fat = ev && Math.abs((a + c) / 2 - ev) < 0.01;
    if (fat) { b.tube([x0 + L * a, y, z], [x0 + L * (a + 0.015), y, z], at(a), at(a) * 1.42, col, n); b.tube([x0 + L * (a + 0.015), y, z], [x0 + L * (c - 0.015), y, z], at(a) * 1.42, at(c) * 1.42, col, n); b.tube([x0 + L * (c - 0.015), y, z], [x0 + L * c, y, z], at(c) * 1.42, at(c), col, n); } // bore evacuator
    else { b.tube([x0 + L * a, y, z], [x0 + L * c, y, z], at(a) * 1.08, at(c) * 1.08, col, n); b.tube([x0 + L * c - r * 0.12, y, z], [x0 + L * c + r * 0.12, y, z], at(c) * 1.16, at(c) * 1.16, dark, n); } // sleeve section and its strap
  }
  b.tube([x0, y, z], [x0 + r * 1.2, y, z], r * 1.5, r * 1.25, dark, n); // collar at the mantlet
  const br = o.brake || 'none', re = at(1);
  if (br === 'none') { b.tube([x1 - re * 1.6, y, z], [x1, y, z], re * 1.18, re * 1.12, dark, n); b.box(x1 - re * 0.9, y, re * 1.1, re * 0.9, z + re * 1.05, re * 0.7, dark); } // muzzle ring and reference sensor
  else if (br === 'pepper') { b.tube([x1 - re * 5, y, z], [x1, y, z], re * 1.3, re * 1.3, dark, n); holes(b, x1 - re * 4.4, x1 - re * 0.6, y, z, re * 1.3, re * 0.95, re * 3); }
  else for (let i = 0; i < (br === 'double' ? 2 : 1); i++) { const x = x1 - re * (2.6 + i * 3.2); b.bev(x + re * 1.3, y, re * 2.6, re * 4.2, z - re * 1.25, re * 2.5, dark, re * 0.4); b.box(x + re * 1.3, y, re * 1.5, re * 4.3, z - re * 0.8, re * 1.6, BLK); b.tube([x, y, z], [x + re * 2.6, y, z], re * 1.05, re * 1.05, dark, n); }
  b.tube([x1 - 0.03, y, z], [x1 + 0.03, y, z], re * 0.72, re * 0.72, BLK, 8); // the bore
}

/** A remote sight head: armoured box with two lenses, for weapon stations. */
export function sightHead(b, x, y, z, k, col = GUN_L) {
  b.bev(x, y, 2.2 * k, 2.6 * k, z, 2.4 * k, col, 0.3 * k);
  b.tube([x + 1.1 * k, y - 0.55 * k, z + 1.4 * k], [x + 1.22 * k, y - 0.55 * k, z + 1.4 * k], 0.62 * k, 0.62 * k, BLK, 10); b.tube([x + 1.2 * k, y - 0.55 * k, z + 1.4 * k], [x + 1.26 * k, y - 0.55 * k, z + 1.4 * k], 0.5 * k, 0.5 * k, LENS, 10);
  b.tube([x + 1.1 * k, y + 0.7 * k, z + 1.2 * k], [x + 1.22 * k, y + 0.7 * k, z + 1.2 * k], 0.36 * k, 0.36 * k, BLK, 8); b.tube([x + 1.2 * k, y + 0.7 * k, z + 1.2 * k], [x + 1.26 * k, y + 0.7 * k, z + 1.2 * k], 0.27 * k, 0.27 * k, LENS, 8);
}

export { GUN, GUN_L, PARK, BLK, WORN, BRASS };

/** A builder from model-tank.js (collector) dressed as one from model-parts.js, so that the same guns fit both kinds of model. */
export const asParts = (m) => ({ box: (...a) => m.box(...a), bev: (x, y, L, W, z, h, col) => m.box(x, y, L, W, z, h, col), tube: (p0, p1, r0, r1, col, n) => m.rod(p0, p1, r0, r1, col, n), hull: (pts, col) => m.hull(pts, col) });

// desert-barracks.js - the barracks of the desert skin (skin.js): a lived-in army camp in the style of a forward base in Iraq.
// No two sections look alike: each is its own little compound and each sits a bit further forward or back.
// SCALE: the units are the yardstick. A soldier is SOL = 35 kit units tall (about 1.8 m, so M = 19 units per metre), a tank 115 x 50 x 38.
// Doors are 42 high, a storey is 58, a sandbag wall 23, a crate 14, a barrel 17, a truck 95 long - everything is measured against that.
// k = kit of models3d.js (box, cyl, prism, pyr), w deep (x, towards the field = +) and d long (y), h height in kit units,
// A = team colour, gap = free space in front, fx = { flag, rotor, blink, steam } for the moving parts (made after baking).
const DK = '#3b2f24', SD = '#cdb086', SD2 = '#bf9f74', SD3 = '#d9c096', SD4 = '#b39668', POLE = '#4a4a44';
const CV = ['#a39a6c', '#7d7a52', '#c8b98c', '#8f8a62', '#b2a57a'], BAG = '#b9a679', BAG2 = '#a8956a', EARTH = ['#b89a6c', '#a98c60', '#c2a676', '#9c8157', '#b3996d'];
const OLV = '#6f6c4a', RUST = '#8a5a3a', GRN = '#4d5a3a', STEEL = '#6b6f72';
const DOOR = 42, FLOOR = 58;
const SEAM = '#5d6046', INK = '#2a2620', PALE = '#d8d2c0', CLAY = '#a8643c', TYRE = '#26241f', LAMP = '#e8d9a0', RIB = '#3a3a34', RED = '#c0392b';

function rng(seed) { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
const pick = (r, a) => a[Math.floor(r() * a.length)];

// ---------- small parts (all in the unit scale above)
// a sandbag wall, 23 high: single bags in two courses, the upper one shifted by half a bag (colours only from the palette above, so no extra draw call)
const bags = (k, x, y, L, W, z = 2) => {
  const along = W >= L, len = along ? W : L, n = Math.max(1, Math.round(len / 15)), step = len / n;
  const put = k.bag || k.box;
  for (let c = 0; c < 3; c++) for (let i = 0; i < n - (c % 2); i++) { // three courses of filled bags in a bond, each a little turned and shifted
    const o = -len / 2 + step * (i + 0.5 + (c % 2) * 0.5), bl = step + 1.6, bw = (along ? L : W) - c * 1.2 + 1, col = (i + c) % 2 ? BAG : BAG2, w = Math.sin(i * 12.9 + c * 4.1 + x + y), da = w * 0.07, sh = w * 0.7;
    along ? put(x + sh, y + o, bw, bl, z + c * 6.9, 8.6, col, da) : put(x + o, y + sh, bl, bw, z + c * 6.9, 8.6, col, da);
  }
};
const crate = (k, x, y, s, z, col) => { k.box(x, y, s, s * 1.1, z, s, col); k.box(x, y, s + 0.8, s * 1.1 + 0.8, z + s - 2.2, 2.2, SD4); for (const d of [-0.3, 0.3]) k.box(x, y + d * s * 1.1, s + 0.7, 1.4, z, s - 2.2, DK); }; // s about 14: a lid and two battens
const barrel = (k, x, y, z, col) => { k.cyl(x, y, 5.5, z, 17, col); for (const h of [3.5, 8, 12.5]) k.cyl(x, y, 5.8, z + h, 1.1, '#2a2620'); k.cyl(x, y, 4.6, z + 17, 0.5, '#2a2620'); k.cyl(x + 2.4, y + 1.2, 0.9, z + 17.4, 0.9, POLE); }; // three hoops, a sunk lid, a bung
const pole = (k, x, y, z, hh, r = 1.4) => k.cyl(x, y, r, z, hh, POLE);
// Every door and window reports where it sits (test/barracks-openings.test.ts checks: on a wall, inside its edges, not over a neighbour).
// kind, wall face x (or y for 'winY'), from..to along the wall without and with frame/shutters, z from..to. Only filled while a test listens.
const note = (o) => { globalThis.__campOpenings?.push({ ...o, m: globalThis.__campModule }); };
const door = (k, x, y, wd = 24, hh = DOOR, z = 2) => { // a plank door in a frame, with a lintel, a step and a handle
  note({ kind: 'door', x, y, a0: y - wd / 2, a1: y + wd / 2, f0: y - wd / 2 - 3.2, f1: y + wd / 2 + 3.2, z0: z, z1: z + hh + 4 });
  k.box(x, y, 1.6, wd, z, hh, DK); k.box(x + 0.4, y, 1.8, wd + 6, z + hh, 4, SD4);
  for (const s of [-1, 1]) k.box(x + 0.5, y + s * (wd / 2 + 1.6), 2, 3.2, z, hh, SD4);
  for (const d of [-0.25, 0, 0.25]) k.box(x + 0.9, y + d * wd, 0.5, 0.9, z + 1, hh - 2, '#2a2620');
  for (const h of [0.2, 0.72]) k.box(x + 1.1, y, 0.5, wd - 2, z + hh * h, 2.2, '#2a2620');
  k.box(x + 1.6, y + wd * 0.33, 1.2, 1.6, z + hh * 0.46, 1.6, POLE); k.box(x + 4, y, 8, wd + 10, z - 1.5, 2.6, SD4);
};
// a window: dark opening, sill, lintel, a cross bar. da turns it with its wall (round tower). Shutters come as a pair, each leaf half the window wide,
// so they really close it: both open flat on the wall (three in four windows), or one leaf shut over its half of the opening.
const win = (k, x, y, z, wd = 13, hh = 22, da = 0, shut = true) => {
  const ca = Math.cos(da), sa = Math.sin(da), b = (dx, dy, L, W, zz, h, col) => k.box(x + dx * ca - dy * sa, y + dx * sa + dy * ca, L, W, zz, h, col, da);
  b(0, 0, 1.4, wd, z, hh, '#2a2620'); b(0.5, 0, 2.4, wd + 5, z - 2.5, 2.5, SD4); b(0.4, 0, 1.8, wd + 3, z + hh, 2.2, SD4);
  b(0.9, 0, 0.5, 0.9, z, hh, POLE); b(0.9, 0, 0.5, wd, z + hh * 0.55, 0.9, POLE);
  const pick4 = Math.abs(Math.round(x * 3 + y * 7 + z)) % 4, leaves = shut && pick4 !== 3, ext = leaves ? wd + 1.7 : wd / 2 + 2.5;
  note({ kind: 'win', x, y, da, a0: y - wd / 2, a1: y + wd / 2, f0: y - ext, f1: y + ext, z0: z - 2.5, z1: z + hh + 2.2 });
  if (!leaves) return;
  const col = pick4 === 1 ? RUST : GRN, lw = wd / 2;
  for (const s of [-1, 1]) {
    const closed = pick4 === 2 && s > 0, cy = closed ? s * lw / 2 : s * (wd / 2 + lw / 2 + 1.7), dx = closed ? 1.5 : 1.2;
    b(dx, cy, 0.9, lw - 0.3, z, hh, col); for (const h of [0.12, 0.3, 0.48, 0.66, 0.84]) b(dx + 0.5, cy, 0.4, lw - 1.6, z + hh * h, 0.8, DK); // the leaf and its slats
    for (const h of [0.2, 0.75]) b(dx + 0.5, cy - (closed ? -1 : 1) * s * (lw / 2 - 0.5), 0.5, 1, z + hh * h, 2, '#2a2620'); // hinges on the window side
  }
};
// ---------- deco in the scale of the town houses (all of it scenery: no obstacle, no hit box)
const parapet = (k, x, y, L, W, z, col = SD2, hh = 7, t = 3) => { // a low wall round a flat roof, two wooden water spouts to the front
  for (const s of [-1, 1]) { k.box(x + s * (L / 2 - t / 2), y, t, W, z, hh, col); k.box(x, y + s * (W / 2 - t / 2), L - 2 * t, t, z, hh, col); }
  for (const s of [-0.28, 0.28]) k.box(x + L / 2 + 3, y + s * W, 7, 1.6, z - 2.5, 1.4, DK);
};
const ac = (k, x, y, z) => { k.box(x + 3, y, 6, 13, z, 9, PALE); k.box(x + 6.2, y, 0.5, 10, z + 1.5, 6, INK); k.box(x + 3, y, 5, 11, z - 1.5, 1.5, POLE); }; // air conditioner on a wall facing the field (x = wall face)
const pot = (k, x, y, z = 2, s = 1) => { k.cyl(x, y, 3.2 * s, z, 5 * s, CLAY); k.cyl(x, y, 3.8 * s, z + 5 * s, 1.2 * s, CLAY); k.cyl(x, y, 2.6 * s, z + 6.2 * s, 0.3, INK); };
const jerry = (k, x, y, z = 2, col = GRN) => { k.box(x, y, 4, 7.5, z, 10, col); k.box(x, y, 1.2, 4, z + 10, 1.6, col); k.box(x, y + 2.8, 1.6, 1.6, z + 10, 2.2, INK); };
const tyres = (k, x, y, n = 3, z = 2) => { for (let i = 0; i < n; i++) { k.cyl(x + (i % 2) * 0.9, y, 8, z + i * 5.2, 5, TYRE); k.cyl(x + (i % 2) * 0.9, y, 4, z + i * 5.2 + 4.8, 0.4, STEEL); } };
const bench = (k, x, y, len = 26, along = true, z = 2) => { k.box(x, y, along ? 5 : len, along ? len : 5, z + 7, 1.6, SD4); for (const s of [-1, 1]) along ? k.box(x, y + s * (len / 2 - 2), 4, 1.6, z, 7, DK) : k.box(x + s * (len / 2 - 2), y, 1.6, 4, z, 7, DK); };
const table = (k, x, y, L = 22, W = 14, z = 2) => { k.box(x, y, L, W, z + 13, 1.6, SD4); for (const sx of [-1, 1]) for (const sy of [-1, 1]) k.box(x + sx * (L / 2 - 1.5), y + sy * (W / 2 - 1.5), 1.4, 1.4, z, 13, DK); };
const ladder = (k, x, y, z, hh) => { for (const s of [-1, 1]) k.box(x, y + s * 4, 1, 1, z, hh, POLE); for (let h = 5; h < hh; h += 7) k.box(x, y, 0.8, 8, z + h, 0.9, POLE); }; // flat on a wall facing the field
const ammo = (k, x, y, z = 2, n = 2) => { for (let i = 0; i < n; i++) { k.box(x, y, 9, 18, z + i * 6.4, 6, OLV); k.box(x + 4.6, y, 0.4, 6, z + i * 6.4 + 2, 2, '#c9a548'); for (const s of [-1, 1]) k.box(x, y + s * 9.3, 3, 0.6, z + i * 6.4 + 3, 1.4, INK); } };
const fire = (k, x, y) => { for (let i = 0; i < 7; i++) { const a = i * 0.9; k.box(x + Math.cos(a) * 7, y + Math.sin(a) * 7, 3.4, 3, 2, 2.6, i % 2 ? STEEL : SD4, a); } k.box(x, y, 11, 2, 2, 2, DK, 0.5); k.box(x, y, 11, 2, 3, 2, DK, 2.1); k.cyl(x, y, 4.5, 2, 0.6, INK); }; // fire ring: stones, two charred logs, ash
const sign = (k, x, y, A, wd = 22) => { for (const s of [-1, 1]) k.box(x, y + s * (wd / 2 - 1.5), 1.4, 1.4, 2, 30, POLE); k.box(x, y, 1.2, wd, 18, 13, '#efe8d6'); k.box(x + 0.7, y, 0.4, wd - 4, 26, 2.5, A); for (const h of [20, 23]) k.box(x + 0.7, y, 0.4, wd - 6, h, 0.9, INK); };
const lantern = (k, x, y, z) => { k.box(x + 2, y, 4, 1, z + 5, 1, POLE); k.box(x + 4, y, 2.6, 2.6, z, 4.5, LAMP); k.box(x + 4, y, 3.4, 3.4, z + 4.5, 1, POLE); }; // wall lantern (x = wall face)
const whip = (k, x, y, z, hh = 40) => { k.cyl(x, y, 1.4, z, 3, POLE); k.cyl(x, y, 0.45, z + 3, hh, POLE); };
const dish = (k, x, y, z, r = 8) => { k.cyl(x, y, 1, z, 7, POLE); k.cyl(x, y, r, z + 7, 1.6, PALE); k.cyl(x, y, r * 0.55, z + 8.6, 1, '#c8c2b0'); k.cyl(x, y, 0.6, z + 9, 6, POLE); };
const line = (k, x, y, len, z, A) => { for (const s of [-1, 1]) pole(k, x, y + s * len / 2, z, 22, 0.8); k.box(x, y, 0.6, len, z + 21, 0.6, INK); [PALE, A, CV[3], '#cfc7b0', CV[0]].forEach((cc, i) => { if (i * 9 + 9 < len) k.box(x, y - len / 2 + 6 + i * 9, 0.8, 6.5, z + 21 - 9 - (i % 2) * 3, 9 + (i % 2) * 3, cc); }); }; // washing on a line
const ribs = (k, x, y, L, W, z, hh) => { // corrugated steel box: ribs on all four sides and corner posts
  for (let o = -W / 2 + 6; o < W / 2 - 4; o += 9.4) for (const s of [-1, 1]) k.box(x + s * (L / 2 + 0.2), y + o, 0.4, 0.8, z + 3, hh - 6, RIB);
  for (let o = -L / 2 + 6; o < L / 2 - 4; o += 9.4) for (const s of [-1, 1]) k.box(x + o, y + s * (W / 2 + 0.2), 0.8, 0.4, z + 3, hh - 6, RIB);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) k.box(x + sx * (L / 2 - 1), y + sy * (W / 2 - 1), 2.8, 2.8, z, hh, RIB);
};
const winY = (k, x, y, z, wd, hh, out) => { // a window in a wall that runs along x; out = +1 / -1: the side the wall looks to
  note({ kind: 'winY', x, y, out, a0: x - wd / 2, a1: x + wd / 2, f0: x - wd / 2 - 2.5, f1: x + wd / 2 + 2.5, z0: z - 2.5, z1: z + hh + 2.2 });
  k.box(x, y, wd, 1.4, z, hh, INK); k.box(x, y + out * 0.5, wd + 5, 2.4, z - 2.5, 2.5, SD4); k.box(x, y + out * 0.4, wd + 3, 1.8, z + hh, 2.2, SD4);
  k.box(x, y + out * 0.9, 0.9, 0.5, z, hh, POLE); k.box(x, y + out * 0.9, wd, 0.5, z + hh * 0.55, 0.9, POLE);
};
function stairs(k, x, y, n, wd, rise = 7.5) { for (let i = 0; i < n; i++) k.box(x + (n - i) * 6, y, 6, wd, 2, 4 + i * rise, SD4); }
function camoNet(k, x, y, L, W, z, r) { // a net on poles: patches in three colours
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) pole(k, x + sx * (L / 2 - 2), y + sy * (W / 2 - 2), 2, z - 2);
  for (let i = 0; i < 5; i++) k.box(x + (r() - 0.5) * L * 0.3, y + (r() - 0.5) * W * 0.3, L * (0.5 + r() * 0.5), W * (0.5 + r() * 0.5), z + i * 0.6, 0.7, ['#7a7752', '#a39a6c', '#5d6046'][i % 3]);
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { // the edges hang down in scallops between the poles
    const o = (i - 2.5) / 6, dz = 4 + (i % 3) * 3, cc = ['#7a7752', '#5d6046', '#a39a6c'][i % 3];
    k.box(x + o * L, y + s * (W / 2 - 1), L / 6.4, 1, z - dz, dz, cc); k.box(x + s * (L / 2 - 1), y + o * W, 1, W / 6.4, z - dz + 1, dz - 1, cc);
  }
}
// a tent: low walls and a gable roof (ridge along y, or along x with ridgeX). Seams, a ridge pole, mesh windows, pegs and a stove pipe.
// With the ridge along x the door sits in the front gable; otherwise the eave faces the front and the door gets a small porch of its own.
function tent(k, x, y, L, Wd, h, col, ridgeX = false, trim = null) {
  const wh = h * 0.42, rz = 2 + wh, rh = h - wh, fx = x + L / 2, dw = Math.min(24, Wd * 0.4), dh = Math.min(DOOR - 4, h - 6), HOLE = '#2d2519';
  k.box(x, y, L, Wd, 2, wh, col);
  if (ridgeX) k.prism(x, y, Wd + 3, L + 3, rz, rh, col, Math.PI / 2); else k.prism(x, y, L + 3, Wd + 3, rz, rh, col);
  if (trim) k.box(x, y, L + 0.8, Wd + 0.8, rz - 2, 2, trim);
  k.box(x, y, L + 1.4, Wd + 1.4, 2, 2.2, SEAM); // sod cloth along the ground
  for (const o of [-0.32, 0, 0.32]) ridgeX ? k.prism(x + o * L, y, Wd + 3.5, 1.1, rz, rh + 0.25, SEAM, Math.PI / 2) : k.prism(x, y + o * Wd, L + 3.5, 1.1, rz, rh + 0.25, SEAM); // seams over the roof
  ridgeX ? k.box(x, y, L + 10, 1.5, h - 0.2, 1.5, POLE) : k.box(x, y, 1.5, Wd + 10, h - 0.2, 1.5, POLE); // ridge pole
  if (ridgeX) {
    k.box(fx, y, 1.2, dw, 2, dh, HOLE); for (const s of [-1, 1]) k.box(fx + 0.5, y + s * (dw / 2 + 1.6), 1.4, 3.4, 2, dh, SEAM); // flaps tied back
  } else {
    k.box(fx + 6, y, 12, dw + 8, 2, dh + 1, col); k.prism(fx + 6, y, dw + 11, 13, dh + 3, 8, col, Math.PI / 2); k.box(fx + 6, y, 13.5, 1.1, dh + 10.4, 1.1, POLE);
    k.box(fx + 12, y, 1.2, dw, 2, dh - 2, HOLE); for (const s of [-1, 1]) k.box(fx + 12.5, y + s * (dw / 2 + 1.4), 1.4, 3, 2, dh - 2, SEAM);
  }
  for (const s of [-1, 1]) for (const o of [-0.3, 0.3]) { // mesh windows in the eave walls, pegs outside them
    if (ridgeX) { k.box(x + o * L, y + s * (Wd / 2 + 0.3), 11, 0.7, 2 + wh * 0.38, wh * 0.4, HOLE); k.box(x + o * L * 1.3, y + s * (Wd / 2 + 8), 1.3, 1.3, 2, 4, POLE); }
    else { k.box(x + s * (L / 2 + 0.3), y + o * Wd * 1.15, 0.7, 11, 2 + wh * 0.38, wh * 0.4, HOLE); k.box(x + s * (L / 2 + 8), y + o * Wd * 1.3, 1.3, 1.3, 2, 4, POLE); }
  }
  for (const sy of [-1, 1]) pole(k, x + L / 2 + 4, y + sy * (Wd / 2 + 4), 2, 8, 0.7);
  if (h >= 50) { const px = x - L * 0.22, py = y + Wd * 0.2; k.cyl(px, py, 1.5, rz, rh + 6, POLE); k.cyl(px, py, 2.5, rz + rh + 6, 1.2, POLE); } // stove pipe with a cap
}
// the game's tank is 115 x 50 x 38; v = lying across (along y)
function tank(k, x, y, A, v = false) {
  const m = (dx, dy, L, W) => (v ? [x + dy, y + dx, W, L] : [x + dx, y + dy, L, W]);
  k.box(...m(0, -20, 108, 11), 2, 14, '#4a4636'); k.box(...m(0, 20, 108, 11), 2, 14, '#4a4636');
  k.box(...m(-2, 0, 100, 32), 8, 10, OLV); k.box(...m(-8, 0, 54, 32), 18, 11, '#7a7752');
  k.box(...m(46, 0, 74, 4.5), 24, 4.5, '#3a3a34'); k.box(...m(-2, 0, 8, 18), 29, 3, A);
  for (const s of [-1, 1]) { // road wheels, fenders, headlights
    for (let i = -3; i <= 3; i++) k.box(...m(i * 15, s * 25.8, 9, 0.8), 3.5, 9, INK);
    k.box(...m(0, s * 20, 112, 13), 16, 1.6, OLV); k.box(...m(49, s * 11, 2, 3.5), 14, 3.5, LAMP); k.box(...m(-55, s * 9, 3, 4), 12, 3, INK);
    k.box(...m(-10, s * 17.5, 26, 3), 20, 5, '#4a4636'); // stowage bins on the turret sides
  }
  k.box(...m(50, 0, 5, 30), 9, 7, '#7a7752'); k.box(...m(-52, 0, 4, 28), 10, 7, '#4a4636'); // glacis plate, engine grille
  k.box(...m(21, 0, 6, 14), 20, 8, '#4a4636'); k.box(...m(84, 0, 7, 6.4), 23, 6.4, INK); k.box(...m(-38, 0, 7, 26), 19, 8, '#4a4636'); // mantlet, muzzle brake, turret basket
  const h1 = m(-14, 7, 0, 0), h2 = m(-2, -8, 0, 0), an = m(-30, -12, 0, 0);
  k.cyl(h1[0], h1[1], 5.5, 29, 2.2, '#4a4636'); k.cyl(h2[0], h2[1], 4.2, 29, 1.6, '#4a4636'); k.cyl(an[0], an[1], 0.45, 29, 30, POLE);
  k.box(...m(-12, 0, 110, 1), 2, 0.5, INK); // shadow line under the hull
}
// a truck: 95 long, cab and bed under a tarp
function truck(k, x, y, col, v = false, tarp = '#8f8a62') {
  const m = (dx, dy, L, W) => (v ? [x + dy, y + dx, W, L] : [x + dx, y + dy, L, W]);
  k.box(...m(30, 0, 32, 40), 8, 30, col); k.box(...m(40, 0, 6, 34), 24, 12, '#2a3a40');
  k.box(...m(-16, 0, 66, 40), 8, 6, '#4a4636'); k.prism(...m(-16, 0, 66, 40), 14, 26, tarp);
  for (const dx of [-38, -10, 30]) for (const dy of [-21, 21]) { k.box(...m(dx, dy, 18, 7), 2, 16, TYRE); k.box(...m(dx, dy * 1.18, 7, 0.8), 6.5, 7, STEEL); k.box(...m(dx, dy, 22, 8.4), 18.6, 1.4, col); }
  const bow = tarp === '#d8d0b8' ? '#bfb59a' : SEAM;
  for (const dx of [-46, -31, -16, -1, 14]) k.prism(...m(dx, 0, 1.3, 41), 14, 26.3, bow); // tarp bows
  k.box(...m(-16, 0, 67, 41), 13, 2, bow); k.box(...m(-49.6, 0, 1.2, 40), 8, 12, col); // side boards, tailgate
  k.box(...m(47.5, 0, 3, 42), 7, 5, '#3a3a34'); k.box(...m(46.3, 0, 1, 18), 13, 8, TYRE); // bumper, grille
  for (const dy of [-15, 15]) { k.box(...m(46.4, dy, 1, 5), 14, 4.5, LAMP); k.box(...m(34, dy * 1.345, 12, 0.6), 25, 9, '#2a3a40'); k.box(...m(43, dy * 1.5, 1.4, 3), 27, 5, TYRE); } // headlights, side windows, mirrors
  k.box(...m(40.2, 0, 6.2, 1.4), 24, 12, col); k.box(...m(30, 0, 33, 41), 37.5, 1.6, col); // windscreen post, roof rim
  k.box(...m(6, 21, 13, 5), 5, 7, '#3a3a34'); k.box(...m(8, -21, 3, 8), 10, 16, TYRE); // fuel tank, spare wheel
}
function dome(k, x, y, r, z, col) { // nine thin discs along a quarter circle, a drum under it and a brass finial
  k.cyl(x, y, r * 1.04, z, 3, SD4);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 1.5708, a1 = ((i + 1) / 9) * 1.5708; k.cyl(x, y, r * Math.cos(a), z + 3 + r * 0.92 * Math.sin(a), r * 0.92 * (Math.sin(a1) - Math.sin(a)) + 0.2, col); }
  k.cyl(x, y, 1.6, z + 3 + r * 0.92, 2.5, '#c9a548'); k.cyl(x, y, 0.6, z + 5.5 + r * 0.92, 6, '#c9a548');
}
function lamp(k, fx, x, y, z, ph) { k.cyl(x, y, 2.4, z, 2, SD4); k.cyl(x, y, 1.2, z, 30, POLE); k.box(x, y, 5, 5, z + 28, 1.2, POLE); fx.blink(x, y, z + 31, '#ffd070', ph); }

// ---------- the compounds: c = { B back, w, h, A, fx, f front line of this compound }
const COMPOUNDS = [
  function roundTower(k, c, y) { // corner: a round sandstone tower, a sandbag nest and two small tents
    const th = 170, tx = c.f - 52;
    k.cyl(tx, y, 36, 2, th, SD); k.cyl(tx, y, 41, th + 2, 7, SD2);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; k.box(tx + Math.cos(a) * 39, y + Math.sin(a) * 39, 8, 8, th + 9, 14, SD3); }
    door(k, tx + 35, y, 22); for (const a of [0.8, 2.4, 4.1]) win(k, tx + Math.cos(a) * 36, y + Math.sin(a) * 36, 100, 11, 22, a, false); // turned with the round wall, no shutters (a flat leaf would stand off it)
    win(k, tx + 35, y, 100, 11, 22, 0, false); k.box(tx + 36, y, 1.5, 32, 60, 3, c.A);
    pole(k, tx, y, th + 9, 56, 1.8); c.fx.flag(tx, y, th + 60, 52, 30, -Math.PI / 2, 2); c.fx.blink(tx, y, th + 68, '#ff4a2a', 1);
    bags(k, c.f - 4, y - 56, 12, 40); bags(k, c.f - 4, y + 52, 12, 40);
    tent(k, c.B + 44, y - 66, 80, 60, 50, CV[0]); tent(k, c.B + 42, y + 64, 74, 54, 46, CV[1]);
    crate(k, c.f - 20, y - 88, 14, 2, RUST); crate(k, c.f - 20, y + 86, 13, 2, GRN);
  },
  function tentRow(k, c, y, L, r) { // three tents of different size and colour, gear between them
    tent(k, c.f - 52, y - L * 0.33, 96, 58, 54, CV[2], false, c.A);
    tent(k, c.f - 70, y + 2, 88, 54, 58, CV[1], true);
    tent(k, c.f - 46, y + L * 0.34, 80, 46, 48, CV[3], false);
    for (let i = 0; i < 3; i++) crate(k, c.f - 6, y - 24 + i * 22 + r() * 4, 13 + r() * 4, 2, pick(r, [RUST, GRN, '#7a6a48']));
    barrel(k, c.B + 10, y - L * 0.4, 2, RUST); barrel(k, c.B + 10, y - L * 0.4 + 14, 2, GRN); barrel(k, c.B + 24, y - L * 0.4 + 6, 2, STEEL);
    pole(k, c.f - 10, y - L * 0.16, 2, 36); pole(k, c.f - 10, y + L * 0.1, 2, 36); k.box(c.f - 10, y - L * 0.03, 1.5, L * 0.26, 36, 1, '#2a2620'); // clothes line with washing
    for (let i = 0; i < 4; i++) k.box(c.f - 10, y - L * 0.14 + i * 11, 1.5, 7, 22, 14, ['#dcd5c0', c.A, '#8f8a62', '#cfc7b0'][i]);
  },
  function sandHouse(k, c, y, L) { // two storeys, an outside stair, a roof terrace with a water tank and a dish
    const hw = c.f - c.B - 36, hx = c.B + hw / 2 + 4, W = L * 0.78;
    k.box(hx, y, hw, W, 2, FLOOR, SD); k.box(hx, y, hw + 4, W + 4, FLOOR + 2, 4, SD2);
    k.box(hx - 16, y - W * 0.1, hw * 0.55, W * 0.55, FLOOR + 6, FLOOR - 4, SD3); k.box(hx - 16, y - W * 0.1, hw * 0.55 + 4, W * 0.55 + 4, 2 * FLOOR + 2, 4, SD2);
    door(k, hx + hw / 2, y + W * 0.392, 22); for (const dy of [-0.309, 0, 0.2]) win(k, hx + hw / 2, y + W * dy, 24); // the air conditioner (below) hangs between the first two windows
    for (const dy of [-0.28, -0.106]) win(k, hx - 16 + hw * 0.275, y + W * dy, FLOOR + 22, 11, 22); // the upper wall is only 0.55 W wide: the terrace door takes the rest
    stairs(k, hx + hw / 2 + 2, y - W * 0.46, 8, 14);
    k.cyl(hx + 14, y + W * 0.3, 11, FLOOR + 6, 26, STEEL);
    k.cyl(hx - 16, y + W * 0.34, 8, 2 * FLOOR + 6, 2, '#c8c2b0'); k.box(hx - 16, y + W * 0.34, 12, 2, 2 * FLOOR + 8, 12, '#c8c2b0'); // dish
    for (const sy of [-1, 1]) pole(k, c.f - 8, y + W * 0.05 + sy * 26, 2, 38); k.box(c.f - 8, y + W * 0.05, 38, 60, 40, 2.5, CV[2]); // awning
    barrel(k, c.f - 22, y - W * 0.42, 2, GRN);
  },
  function vehicleYard(k, c, y, L, r) { // a yard with sandbag walls, a tank under a camo net and a truck
    bags(k, c.B + 14, y, 10, L * 0.86); bags(k, c.f - 56, y - L * 0.46, 108, 10); bags(k, c.f - 56, y + L * 0.46, 108, 10);
    tank(k, c.f - 66, y - L * 0.24, c.A); camoNet(k, c.f - 66, y - L * 0.24, 128, 66, 52, r);
    truck(k, c.f - 60, y + L * 0.26, '#6f6c4a', true, '#7d7a52');
    for (let i = 0; i < 3; i++) crate(k, c.B + 30, y - 18 + i * 18, 14, 2, i === 1 ? GRN : RUST);
  },
  function hangar(k, c, y, L) { // a half-round tarp hangar, open at the front, a tank inside
    const hx = c.f - 86, hw = 150, W = L * 0.84;
    for (const sy of [-1, 1]) k.box(hx, y + sy * (W / 2 - 5), hw, 10, 2, 76, '#8f8a62');
    k.box(hx - hw * 0.46, y, hw * 0.08, W, 2, 76, '#7a7752');
    [[1, 78, 10], [0.88, 88, 10], [0.68, 98, 10], [0.4, 108, 6]].forEach(([f, z, hh], i) => k.box(hx, y, hw, W * f, z, hh, i % 2 ? '#a39a6c' : '#8f8a62'));
    tank(k, hx + 4, y, c.A); k.box(hx - 8, y, 22, 22, 115, 0.8, c.A);
    bags(k, c.f - 6, y - L * 0.44, 12, 22); barrel(k, c.f - 14, y + L * 0.44, 2, RUST); barrel(k, c.f - 14, y + L * 0.44 - 13, 2, GRN);
  },
  function command(k, c, y, L) { // the big stone block with a dome, antennas and the flag mast
    const hx = c.B + 70, W = L * 0.6;
    k.box(hx, y, 130, W, 2, FLOOR + 6, SD); k.box(hx, y, 134, W + 4, FLOOR + 8, 4, SD2);
    k.box(hx + 14, y, 96, W * 0.66, FLOOR + 12, 50, SD3); k.box(hx + 14, y, 100, W * 0.66 + 4, FLOOR + 62, 4, SD2);
    dome(k, hx - 36, y - W * 0.22, 26, FLOOR + 12, SD3); dome(k, hx - 36, y + W * 0.22, 18, FLOOR + 12, SD2);
    door(k, hx + 65, y, 30, 46); k.box(hx + 66, y, 3, 44, 50, 5, c.A);
    for (const s of [-1, 1]) { for (const o of [0.205, 0.385]) win(k, hx + 65, y + s * W * o, 22, 12, 24); for (const o of [0.083, 0.245]) win(k, hx + 62, y + s * W * o, FLOOR + 22, 11, 22); } // beside the door, and in the upper wall: each with room for its shutters
    for (const sy of [-1, 1]) { pole(k, c.f - 14, y + sy * 52, 2, 96, 2.2); c.fx.rotor(c.f - 14, y + sy * 52, 100, 24, 2.2, 'arm'); }
    pole(k, hx + 20, y + W * 0.4, FLOOR + 62, 120, 2.4); c.fx.flag(hx + 20, y + W * 0.4, FLOOR + 62 + 112, 84, 48, -Math.PI / 2, 1.3); k.cyl(hx + 20, y + W * 0.4, 5.5, FLOOR + 62 + 120, 5.5, '#c9a548');
    k.box(c.f - 12, y - W * 0.46, 34, 22, 2, 24, STEEL); barrel(k, c.f - 14, y - W * 0.46 + 24, 2, RUST); // generator
    bags(k, c.f - 4, y + W * 0.52, 12, 40);
  },
  function gate(k, c, y, L) { // the base gate: pillars, a barrier, a guard house, wings of hesco
    const gx = c.f - 12, hw = L * 0.22;
    k.box(c.f - 50, y, 100, hw * 2 + 30, 2, 1, '#9c8157'); // road
    for (const sy of [-1, 1]) { k.box(gx, y + sy * hw, 24, 22, 2, 104, SD); k.box(gx, y + sy * hw, 28, 26, 106, 6, SD2); k.box(gx + 13, y + sy * hw, 2, 16, 50, 14, c.A); }
    k.box(gx, y, 24, hw * 2 + 22, 112, 10, SD3); k.box(gx + 2, y, 3, hw * 1.4, 122, 8, c.A); // arch beam with team sign
    k.box(gx + 6, y - hw * 0.4, 4, hw * 0.8, 24, 4, '#efe8d6'); k.box(gx + 6, y - hw * 0.4 + 8, 4.2, 10, 24, 4, '#c0392b'); // barrier arm
    k.box(c.f - 62, y - L * 0.38, 44, 34, 2, 62, SD); k.box(c.f - 62, y - L * 0.38, 48, 38, 64, 5, SD2); door(k, c.f - 40, y - L * 0.38, 16, 42); for (const s of [-1, 1]) winY(k, c.f - 62, y - L * 0.38 + s * 17, 28, 16, 22, s); // the door in the front, a window in each side wall (the front is only 34 wide)
    for (const sy of [-1, 1]) for (let i = 0; i < 4; i++) k.box(c.B + 22 + i * 26, y + sy * (L * 0.44), 22, 11, 2, 23, i % 2 ? SD4 : '#c9b27f'); // hesco wings
    lamp(k, c.fx, c.f - 4, y - L * 0.26, 2, 0); lamp(k, c.fx, c.f - 4, y + L * 0.3, 2, 2);
  },
  function longBarracks(k, c, y, L) { // a long adobe block with a row of windows, an arcade and tarps on the roof
    const hx = c.f - 58, W = L * 0.88;
    k.box(hx, y, 100, W, 2, FLOOR + 4, SD); k.box(hx, y, 104, W + 4, FLOOR + 6, 5, SD2);
    for (const o of [-0.409, -0.083, 0.083, 0.409]) win(k, hx + 50, y + W * o, 26, 13, 22);
    door(k, hx + 50, y - W * 0.246, 22); // four windows and two doors (the other one in DETAIL), each with its frame and shutters, side by side
    for (const o of [-0.46, -0.327, -0.167, 0, 0.167, 0.327, 0.46]) k.box(hx + 56, y + W * o, 5, 6, 2, 52, SD3); // arcade pillars (higher than the door lintels), one on each pier between the openings
    k.box(hx + 58, y, 18, W * 0.96, 54, 3, CV[2]); // arcade roof
    k.prism(hx - 10, y - W * 0.22, 44, 58, FLOOR + 11, 18, CV[0]); k.prism(hx + 8, y + W * 0.26, 36, 62, FLOOR + 11, 16, CV[1]);
    for (let i = 0; i < 3; i++) k.box(hx - 38, y - W * 0.3 + i * 52, 14, 22, FLOOR + 11, 14, '#d8d2c0'); // roof units
    c.fx.blink(hx - 38, y, FLOOR + 30, '#ff6a2a', 1);
    crate(k, c.f - 4, y + L * 0.42, 14, 2, GRN); barrel(k, c.f - 6, y - L * 0.44, 2, STEEL);
  },
  function courtyardHouse(k, c, y, L) { // a sandstone courtyard house: three wings round an open yard with a well and a shade roof
    const x0 = c.B + 6, x1 = c.f - 14, W = L * 0.9, T = 34, hgt = FLOOR + 6;
    const xm = (x0 + x1) / 2, depth = x1 - x0;
    k.box(x0 + T / 2, y, T, W, 2, hgt, SD); k.box(x0 + T / 2, y, T + 4, W + 4, hgt + 2, 4, SD2); // back wing
    for (const sy of [-1, 1]) { k.box(xm, y + sy * (W / 2 - T / 2), depth, T, 2, hgt - 8, SD3); k.box(xm, y + sy * (W / 2 - T / 2), depth + 4, T + 4, hgt - 6, 4, SD2); } // side wings
    for (let i = -2; i <= 2; i++) { win(k, x0 + T + 0.6, y + i * (W * 0.17), 22, 14, 24); k.box(x0 + T - 2, y + i * (W * 0.17), 2, 14, 2 + hgt * 0.7, 3, SD4); } // windows on the yard side
    for (const sy of [-1, 1]) for (let i = 0; i < 3; i++) winY(k, xm - depth * 0.3 + i * depth * 0.28, y + sy * (W / 2 - T - 0.6), 22, 14, 24, -sy); // inner faces of the side wings
    k.box(x1 - 4, y - W * 0.3, 8, W * 0.22, 2, 36, SD); k.box(x1 - 4, y + W * 0.3, 8, W * 0.22, 2, 36, SD); k.box(x1 - 4, y, 10, W * 0.4, 36, 8, SD2); // a low front wall with a gate arch
    k.cyl(xm + 20, y - 24, 11, 2, 15, SD4); k.cyl(xm + 20, y - 24, 8, 17, 0.6, '#2a3a40'); for (const s of [-1, 1]) pole(k, xm + 20, y - 24 + s * 11, 17, 30, 1.1); k.box(xm + 20, y - 24, 3, 26, 46, 2, POLE); // the well with a beam
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) pole(k, xm - 26 + sx * 28, y + 28 + sy * 22, 2, 52, 1.8);
    k.box(xm - 26, y + 28, 70, 56, 54, 2.5, CV[4]); k.box(xm - 26, y + 28, 24, 12, 2, 12, '#8a7650'); k.box(xm - 26, y + 28 - 18, 24, 5, 2, 8, '#6b5a3a'); // shade roof and a bench
    c.fx.flag(x0 + T / 2, y + W * 0.4, hgt + 4 + 40, 36, 20, -Math.PI / 2, 3); pole(k, x0 + T / 2, y + W * 0.4, hgt + 4, 42, 1.3);
  },
  function containerBlock(k, c, y, L, r) { // stacked shipping containers as quarters: two high, a walkway with rails and stairs
    const cl = 94, cw = 44, ch = 49, cols = ['#a9946a', '#8f8a62', '#9b6a4a', '#5f6f78', '#7d7a52', '#b0a078'];
    const bx = c.f - 70;
    for (let i = 0; i < 2; i++) for (let lv = 0; lv < 2; lv++) {
      const yy = y - cl / 2 - 2 + i * (cl + 4) - (L * 0.06), col = pick(r, cols);
      k.box(bx, yy, cw, cl, 2 + lv * ch, ch, col); k.box(bx, yy, cw + 1, cl + 1, 2 + lv * ch, 3, '#3a3a34'); k.box(bx, yy, cw + 1, cl + 1, 2 + (lv + 1) * ch - 3, 3, '#3a3a34'); // frame rails
      k.box(bx + cw / 2, yy + 22, 1.4, 20, 2 + lv * ch + 2, DOOR, DK); k.box(bx + cw / 2, yy - 20, 1.4, 14, 2 + lv * ch + 16, 18, '#2a2620'); // a door and a small window
      if (lv === 0 && i === 0) k.box(bx + cw / 2 + 0.5, yy + 22, 1.6, 20, 2 + DOOR - 6, 4, c.A);
    }
    const wy = y - L * 0.06;
    k.box(bx + cw / 2 + 11, wy, 20, 2 * cl + 8, 2 + ch, 3, '#3a3a34'); for (let i = 0; i <= 8; i++) pole(k, bx + cw / 2 + 20, wy - cl - 4 + i * (cl / 4 + 1), 2 + ch + 3, 22, 0.9); // walkway and rail posts
    k.box(bx + cw / 2 + 20, wy, 1, 2 * cl + 8, 2 + ch + 24, 1.2, POLE);
    stairs(k, bx + cw / 2 + 14, wy + cl + 14, 6, 14, 8.2);
    for (const dy of [-0.3, 0.3]) k.box(bx - cw / 2 - 6, y + L * dy, 12, 22, 12, 14, '#d8d2c0'); // air conditioners on the back
    k.box(bx, y - L * 0.06, cw - 4, 2 * cl, 2 + 2 * ch, 3, '#7a7752'); camoNet(k, bx, y - L * 0.06, 40, 120, 2 + 2 * ch + 14, r);
    bags(k, c.f - 4, y - L * 0.4, 12, 46); bags(k, c.f - 4, y + L * 0.38, 12, 40); barrel(k, c.B + 12, y + L * 0.38, 2, STEEL);
  },
  function fieldHospital(k, c, y, L) { // a pale tent with a red cross and an ambulance
    tent(k, c.f - 76, y - L * 0.14, 110, 72, 66, '#d8d0b8', false, '#c0392b');
    for (const s of [-1, 1]) { k.box(c.f - 76 + 55.6, y - L * 0.14 + s * 27, 1.2, 5, 8, 17, '#c0392b'); k.box(c.f - 76 + 55.7, y - L * 0.14 + s * 27, 1.2, 17, 14, 5, '#c0392b'); } // a red cross on the wall on both sides of the porch
    truck(k, c.f - 52, y + L * 0.36, '#e8e2d0', true, '#d8d0b8'); bags(k, c.f - 4, y - L * 0.42, 12, 36);
    k.box(c.B + 22, y - L * 0.14, 36, 44, 2, 44, '#bfb59a'); crate(k, c.B + 18, y + L * 0.2, 14, 2, '#cfc7b0');
  },
  function radioPost(k, c, y, L) { // masts with turning dishes and lights, containers and a shed
    for (const [dy, hh] of [[-0.34, 190], [0, 230], [0.34, 150]]) { pole(k, c.f - 76, y + L * dy, 2, hh, 2.2); k.box(c.f - 76, y + L * dy, 22, 2.5, hh - 20, 2.5, POLE); c.fx.blink(c.f - 76, y + L * dy, hh + 4, '#ff3b2a', dy * 5); }
    c.fx.rotor(c.f - 76, y, 150, 32, 1.8, 'arm');
    for (const dy of [-0.3, 0.3]) for (const dz of [0, 1]) k.box(c.f - 28, y + L * dy, 70, 30, 2 + dz * 42, 40, dz ? '#4a5d6a' : '#8a7a58');
    k.box(c.B + 34, y, 52, 58, 2, FLOOR, SD); k.box(c.B + 34, y, 56, 62, FLOOR + 2, 4, SD2); door(k, c.B + 60, y - 15.5, 20); win(k, c.B + 60, y + 15, 24, 12, 22); // the hut wall is 58 wide: door and window side by side
  },
  function padHouse(k, c, y, L) { // a building with a helipad on the roof (empty), stairs and a wind sock
    const hx = c.f - 66, W = L * 0.8, top = 2 * FLOOR + 6;
    k.box(hx, y, 120, W, 2, 2 * FLOOR, SD); k.box(hx, y, 124, W + 4, 2 * FLOOR + 2, 5, SD2);
    k.box(hx, y, 104, W * 0.8, top + 2, 1.5, '#9a9282'); k.box(hx - 2, y, 10, 50, top + 4, 0.8, '#efe8d6'); k.box(hx - 2, y - 24, 10, 8, top + 4, 0.8, '#efe8d6'); k.box(hx - 2, y + 24, 10, 8, top + 4, 0.8, '#efe8d6');
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) k.box(hx + sx * 46, y + sy * W * 0.36, 10, 10, top + 3, 1, c.A);
    for (const dy of [-45, 17]) { win(k, hx + 60, y + dy, 26); win(k, hx + 60, y + dy, FLOOR + 26); } // the middle bay is for the air conditioners, the stair is on the left, the door on the right
    door(k, hx + 60, y + W * 0.36, 24); stairs(k, hx + 62, y - W * 0.46, 8, 14, 14);
    pole(k, hx + 44, y + W * 0.42, top + 2, 30, 1.2); c.fx.flag(hx + 44, y + W * 0.42, top + 32, 24, 11, -Math.PI / 2, 4);
    truck(k, c.B + 34, y - L * 0.34, '#7d7a52', true, '#7d7a52'); barrel(k, c.B + 12, y + L * 0.42, 2, RUST);
  },
  function squareTower(k, c, y) { // the other corner: a square tower with a guard house, a searchlight and a flag
    const tx = c.f - 56, th = 150;
    k.box(tx, y, 76, 76, 2, th, SD); k.box(tx, y, 86, 86, th + 2, 6, SD2);
    for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) { k.box(tx + s * 40, y + i * 17, 7, 9, th + 8, 13, SD3); k.box(tx + i * 17, y + s * 40, 9, 7, th + 8, 13, SD3); }
    door(k, tx + 38, y, 24); for (let i = 0; i < 3; i++) { win(k, tx + 38, y + (i - 1) * 22, 70, 12, 22); win(k, tx + 38, y + (i - 1) * 22, 110, 12, 22); }
    k.box(tx, y, 44, 44, th + 8, 38, SD); k.box(tx, y, 50, 50, th + 46, 4, SD2); win(k, tx + 22, y, th + 20, 20, 16); // guard house on top
    pole(k, tx, y, th + 50, 56, 1.8); c.fx.flag(tx, y, th + 102, 52, 30, -Math.PI / 2, 5); c.fx.blink(tx + 24, y - 24, th + 12, '#fff2b0', 1);
    bags(k, c.f - 6, y - 56, 12, 40); bags(k, c.f - 6, y + 58, 12, 34);
    tent(k, c.B + 38, y - 56, 62, 48, 44, CV[3]); crate(k, c.B + 34, y + 58, 14, 2, RUST);
  },
];
// ---------- the finer layer: what makes each compound look lived in, in the detail of the town houses. One function per compound,
// same order as COMPOUNDS, same arguments. Everything here is added on top; the buildings above keep their place and size.
const DETAIL = [
  function roundTower(k, c, y) {
    const th = 170, tx = c.f - 52;
    k.cyl(tx, y, 38.5, 2, 7, SD4); for (const z of [62, 122]) k.cyl(tx, y, 37.2, z, 3, SD2); // foot and two string courses
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283 + 0.26; k.box(tx + Math.cos(a) * 38.5, y + Math.sin(a) * 38.5, 5, 4, th - 6, 8, SD4, a); } // corbels under the parapet
    for (const [a, z] of [[1.6, 40], [3.2, 78], [4.8, 40], [5.6, 138], [1.2, 138]]) k.box(tx + Math.cos(a) * 36.2, y + Math.sin(a) * 36.2, 1.4, 3, z, 16, INK, a); // arrow slits
    k.box(tx + 42, y, 14, 36, 48, 2, SD4); for (const s of [-1, 1]) pole(k, tx + 47, y + s * 16, 2, 46, 0.9); lantern(k, tx + 35.6, y + 21, 30); // door canopy
    k.cyl(tx + 16, y - 16, 1.6, th + 2, 15, POLE); k.box(tx + 16, y - 16, 9, 8, th + 17, 7, STEEL); k.box(tx + 20.7, y - 16, 0.5, 6, th + 18, 5, LAMP); // searchlight
    k.box(tx - 14, y + 12, 16, 16, th + 2, 2, SD4); whip(k, tx - 18, y - 14, th + 2, 46);
    ammo(k, c.f - 18, y - 56, 2, 2); ammo(k, c.f - 18, y + 52, 2, 1);
    fire(k, c.B + 46, y); bench(k, c.B + 46, y - 15, 24, false); bench(k, c.B + 46, y + 15, 24, false);
    jerry(k, c.B + 70, y - 8); jerry(k, c.B + 70, y + 1, 2, RUST); tyres(k, c.B + 14, y + 8, 3); pot(k, c.B + 72, y + 16);
  },
  function tentRow(k, c, y, L) {
    const bx = c.B + 34;
    fire(k, bx, y + L * 0.12); bench(k, bx - 16, y + L * 0.12, 24); bench(k, bx, y + L * 0.12 + 17, 24, false);
    table(k, bx, y - L * 0.14, 16, 30); bench(k, bx - 13, y - L * 0.14, 28); bench(k, bx + 13, y - L * 0.14, 28);
    k.cyl(bx, y - L * 0.14 - 8, 1.6, 16.6, 3, STEEL); k.box(bx + 2, y - L * 0.14 + 6, 5, 7, 16.6, 1.2, PALE); // a pot and a map on the table
    for (let i = 0; i < 3; i++) { const a = i * 2.094; k.box(bx + 30 + Math.cos(a) * 3, y + L * 0.3 + Math.sin(a) * 3, 0.9, 0.9, 2, 24, POLE); } k.box(bx + 30, y + L * 0.3, 2.4, 2.4, 22, 3, INK); // rifles stacked as a tripod
    for (let i = 0; i < 4; i++) jerry(k, c.B + 12, y + L * 0.2 + i * 9, 2, i % 2 ? RUST : GRN);
    for (const s of [-1, 1]) for (const t of [-1, 1]) k.box(c.B + 24 + s * 7, y + L * 0.42 + t * 7, 2, 2, 2, 18, POLE); k.cyl(c.B + 24, y + L * 0.42, 10, 20, 16, PALE); k.cyl(c.B + 24, y + L * 0.42, 3, 36, 1.5, POLE); // water tank on a stand
    ammo(k, c.f - 22, y + L * 0.1, 2, 2); sign(k, c.f - 2, y - L * 0.47, c.A, 18);
  },
  function sandHouse(k, c, y, L) {
    const hw = c.f - c.B - 36, hx = c.B + hw / 2 + 4, W = L * 0.78, T = FLOOR + 6, fx = hx + hw / 2, ux = hx - 16 + hw * 0.275;
    parapet(k, hx, y, hw + 4, W + 4, T); parapet(k, hx - 16, y - W * 0.1, hw * 0.55 + 4, W * 0.55 + 4, 2 * FLOOR + 6);
    ac(k, fx, y - W * 0.16, 30); lantern(k, fx, y + W * 0.392, 50); k.box(fx + 1.6, y - W * 0.06, 0.8, 18, T - 12, 16, c.A); // a rug in the colour of the side over the wall
    k.box(ux, y + W * 0.08, 1.6, 18, T, 40, DK); k.box(ux + 0.4, y + W * 0.08, 1.8, 24, T + 40, 4, SD4); // door onto the terrace
    table(k, fx - 22, y - W * 0.36, 22, 14, T); bench(k, fx - 22, y - W * 0.36 - 12, 22, false, T); for (const d of [0.44, 0.36, 0.28]) pot(k, fx - 6, y + W * d, T, d > 0.4 ? 1.3 : 1);
    for (const h of [8, 20]) k.cyl(hx + 14, y + W * 0.3, 11.5, T + h, 1.2, POLE); k.cyl(hx + 14, y + W * 0.3, 3, T + 26, 1.5, POLE); k.cyl(hx + 26, y + W * 0.3, 0.9, 2, T + 8, POLE); // hoops, lid and down pipe of the water tank
    line(k, fx - 10, y + W * 0.02, W * 0.3, T, c.A); whip(k, hx - 30, y - W * 0.3, 2 * FLOOR + 6, 44);
    table(k, c.f - 8, y + W * 0.05, 14, 26); bench(k, c.f - 20, y + W * 0.05, 26); pot(k, fx + 5, y + W * 0.3 - 20, 2, 1.3); pot(k, fx + 5, y - W * 0.08);
    jerry(k, c.f - 22, y - W * 0.42 + 12); k.box(fx + 28, y - W * 0.46 + 8.5, 50, 1.2, 2, 34, SD4); // closed side of the stair
  },
  function vehicleYard(k, c, y, L) {
    const bx = c.B + 44;
    table(k, bx, y - L * 0.22, 16, 40); k.box(bx, y - L * 0.22 - 10, 8, 10, 16.6, 7, RUST); k.box(bx, y - L * 0.22 + 10, 5, 12, 16.6, 2, STEEL); // work bench with a tool chest and a vice
    tyres(k, bx - 14, y - L * 0.4, 4); tyres(k, bx + 4, y - L * 0.4, 2); for (let i = 0; i < 5; i++) jerry(k, c.B + 28, y + 30 + i * 9, 2, i === 2 ? RUST : GRN);
    for (const s of [-1, 1]) pole(k, bx + 34, y + L * 0.04 + s * 20, 2, 60, 1.6); k.box(bx + 34, y + L * 0.04, 3, 44, 62, 3, POLE); k.box(bx + 34, y + L * 0.04, 0.8, 0.8, 40, 22, INK); k.box(bx + 34, y + L * 0.04, 9, 11, 30, 10, STEEL); // hoist with an engine block on the chain
    for (const [dx, dy, a, b] of [[c.f - 60, L * 0.02, 34, 24], [c.f - 30, L * 0.3, 20, 30], [bx + 30, -L * 0.3, 18, 14]]) k.box(dx, y + dy, a, b, 2.75, 0.3, '#7d6a48'); // oil stains
    for (let i = 0; i < 3; i++) barrel(k, c.B + 28 + i * 13, y + L * 0.4, 2, i === 1 ? STEEL : RUST); k.box(c.B + 41, y + L * 0.4, 30, 3, 19.5, 1.5, POLE); k.cyl(c.B + 54, y + L * 0.4, 1, 19, 12, POLE); // fuel drums with a hand pump
    for (let i = 0; i < 6; i++) k.box(bx + 6, y + L * 0.2 + i * 4.4, 14, 3.6, 2, 3, i % 2 ? INK : '#4a4636'); // spare track links
    k.cyl(c.B + 22, y - L * 0.42, 1.4, 2, 62, POLE); k.box(c.B + 26, y - L * 0.42, 10, 2, 62, 2, POLE); k.box(c.B + 30, y - L * 0.42, 6, 5, 58, 4, LAMP); // yard lamp
    sign(k, c.f - 2, y, c.A, 20);
  },
  function hangar(k, c, y, L) {
    const hx = c.f - 86, hw = 150, W = L * 0.84, FR = '#5d6046';
    for (const x of [hx + hw / 2 - 1, hx + hw * 0.17, hx - hw * 0.17, hx - hw / 2 + 8]) { // the frames the tarp is stretched over
      for (const sy of [-1, 1]) k.box(x, y + sy * (W / 2 - 5), 4, 12, 2, 77, FR);
      [[1, 78, 10], [0.88, 88, 10], [0.68, 98, 10], [0.4, 108, 6]].forEach(([f, z, hh]) => k.box(x, y, 4, W * f + 2.4, z, hh + 1.2, FR));
    }
    for (const sy of [-1, 1]) { k.box(hx + hw / 2 + 1, y + sy * W * 0.26, 3, 6, 100, 4, LAMP); for (let i = 0; i < 5; i++) k.box(hx - hw * 0.4 + i * hw * 0.2, y + sy * (W / 2 + 4), 5, 8, 2, 5, STEEL); } // floodlights, anchor blocks
    k.box(hx + hw / 2 + 7, y, 2.4, W * 0.78, 2.75, 0.3, '#c9a548'); for (const x of [hx - 30, hx + 30]) { k.cyl(x, y, 4, 113, 8, STEEL); k.cyl(x, y, 5.5, 121, 1.5, STEEL); } // line on the apron, roof vents
    table(k, hx - 50, y + W * 0.3, 14, 30); k.box(hx - 50, y + W * 0.3, 8, 10, 16.6, 7, RUST); tyres(k, hx + 60, y - W * 0.38, 3); // inside: bench, tool chest, tyres
    jerry(k, c.f - 8, y + L * 0.44 + 12 - 34); ammo(k, c.f - 10, y - L * 0.44 + 26, 2, 2); k.box(hx + hw / 2 + 1.5, y - W * 0.44, 1.5, 6, 14, 10, RED); // fire extinguisher on the frame
  },
  function command(k, c, y, L) {
    const hx = c.B + 70, W = L * 0.6, fx = hx + 65, T = FLOOR + 12;
    parapet(k, hx, y, 134, W + 4, T); parapet(k, hx + 14, y, 100, W * 0.66 + 4, FLOOR + 66);
    k.box(fx + 11, y, 22, 60, 2, 1.2, SD4); for (const s of [-1, 1]) { k.cyl(fx + 16, y + s * 24, 3, 3.2, 49, SD3); k.cyl(fx + 16, y + s * 24, 4, 3.2, 4, SD4); k.cyl(fx + 16, y + s * 24, 4, 48, 4, SD4); lantern(k, fx, y + s * 21.5, 34); } // portico: plinth, two columns, lanterns
    k.box(fx + 10, y, 22, 60, 52, 4, SD2); k.box(fx + 10, y, 24, 62, 56, 2, SD4);
    for (const s of [-1, 1]) { ac(k, hx + 62, y + s * W * 0.27, FLOOR + 49); whip(k, hx + 40, y + s * W * 0.26, FLOOR + 66, 52); pot(k, fx + 24, y + s * 34, 2, 1.4); }
    dish(k, hx - 10, y - W * 0.2, FLOOR + 66, 11); k.box(hx + 20, y + W * 0.4, 12, 12, FLOOR + 62, 5, SD4); // dish, foot of the flag mast
    for (const s of [-1, 1]) k.box(hx + 30, y + s * W * 0.42, 14, 22, T, 14, PALE); // roof units
    const gx = c.f - 12, gy = y - W * 0.46; k.box(gx, gy, 38, 26, 2, 2, DK); k.cyl(gx - 10, gy - 6, 1.6, 26, 12, POLE); k.box(gx + 17.3, gy, 0.5, 14, 10, 10, INK); k.box(gx + 17.5, gy + 3, 0.5, 3, 15, 3, LAMP); // generator: skid, exhaust, panel
    jerry(k, gx - 22, gy); jerry(k, gx - 22, gy + 9, 2, RUST); k.box(gx - 30, gy + 30, 60, 1.2, 2.75, 0.8, INK); // fuel cans and the cable to the house
    sign(k, c.f - 4, y - W * 0.2, c.A, 24); bench(k, fx + 5, y + W * 0.33, 28);
  },
  function gate(k, c, y, L) {
    const gx = c.f - 12, hw = L * 0.22, hx = c.f - 62, hy = y - L * 0.38;
    parapet(k, hx, hy, 48, 38, 69, SD2, 5, 2.5); ac(k, hx + 22, hy, 53); lantern(k, hx + 22, hy + 13.5, 36); whip(k, hx - 12, hy, 69, 36);
    k.box(gx + 6, y - hw * 0.86, 5, 5, 2, 26, STEEL); k.box(gx + 6, y - hw * 0.93, 5.4, 9, 21, 8, INK); k.box(gx + 6, y - hw * 0.4 - 12, 4.2, 10, 24, 4, RED); k.box(gx + 6, y + 2, 4, 4, 2, 24, STEEL); // barrier: post, counterweight, second stripe, rest
    for (const s of [-1, 1]) { k.box(gx, y + s * hw, 8, 8, 112, 5, STEEL); k.box(gx + 4.2, y + s * hw, 0.5, 6, 113, 3, LAMP); lantern(k, gx + 12, y + s * hw, 74); k.box(gx, y + s * hw, 26, 24, 2, 8, SD4); } // floodlights, lanterns, pillar feet
    k.box(c.f - 44, y - hw * 0.5, 8, hw * 0.8, 2, 12, '#c8c2b0'); k.box(c.f - 84, y + hw * 0.5, 8, hw * 0.8, 2, 12, '#c8c2b0'); // concrete blocks: a chicane behind the gate
    for (const [x, yy] of [[c.f - 44, y - hw * 0.5], [c.f - 84, y + hw * 0.5]]) for (const d of [-0.3, 0.1]) k.box(x, yy + d * hw * 0.8 + 4, 8.4, 5, 5, 5, RED);
    k.cyl(c.f - 2, y + hw + 18, 0.9, 2, 34, POLE); k.box(c.f - 1.2, y + hw + 18, 1, 11, 28, 11, RED); k.box(c.f - 0.6, y + hw + 18, 0.4, 8, 32.5, 2, '#efe8d6'); // stop sign
    for (const sy of [-1, 1]) for (let i = 0; i < 4; i++) { const x = c.B + 22 + i * 26, yy = y + sy * (L * 0.44); k.box(x, yy, 20, 9, 25, 1.2, '#a98c60'); for (const d of [-7.3, 0, 7.3]) k.box(x + d, yy, 0.6, 11.6, 2, 23.4, STEEL); k.box(x, yy, 22.4, 11.6, 13, 0.6, STEEL); } // hesco: earth fill and wire mesh
    tyres(k, hx + 30, hy + 26, 2); bags(k, hx + 34, hy - 4, 10, 30); sign(k, c.f - 2, y - hw - 20, c.A, 18);
  },
  function longBarracks(k, c, y, L) {
    const hx = c.f - 58, W = L * 0.88, fx = hx + 50, R = FLOOR + 11;
    parapet(k, hx, y, 104, W + 4, R); door(k, fx, y + W * 0.246, 22);
    for (const d of [-0.083, 0.083]) { k.box(hx + 58, y + W * d, 2, 2, 47, 5, LAMP); k.box(hx + 58, y + W * d, 0.6, 0.6, 52, 2, POLE); bench(k, hx + 66, y + W * (d * 2.3 + 0.02), 28); } // lamps under the arcade, benches in front of it
    for (const o of [-0.4, -0.25, 0.25, 0.4]) pot(k, hx + 63, y + W * o, 2, 1.2);
    for (let i = 0; i < 3; i++) { const yy = y - W * 0.3 + i * 52; k.box(hx - 30.8, yy, 0.5, 18, R + 3, 8, INK); k.box(hx - 38, yy, 16, 24, R - 1, 1.2, POLE); } // grilles and feet of the roof units
    line(k, hx + 32, y + W * 0.02, W * 0.26, R, c.A); dish(k, hx + 30, y - W * 0.4, R, 9); whip(k, hx - 40, y + W * 0.44, R, 40);
    k.box(hx - 20, y, 0.8, W * 0.9, R + 0.2, 0.8, INK); // cable along the roof
    jerry(k, c.f - 6, y - L * 0.44 + 12); pot(k, c.f - 16, y + L * 0.42, 2, 1.4); sign(k, c.f + 4, y + W * 0.09, c.A, 20);
  },
  function courtyardHouse(k, c, y, L) {
    const x0 = c.B + 6, x1 = c.f - 14, W = L * 0.9, T = 34, hgt = FLOOR + 6, xm = (x0 + x1) / 2, depth = x1 - x0;
    parapet(k, x0 + T / 2, y, T + 4, W + 4, hgt + 6); for (const sy of [-1, 1]) parapet(k, xm + T / 2 + 2, y + sy * (W / 2 - T / 2), depth - T, T + 4, hgt - 2, SD2, 6);
    for (const sy of [-1, 1]) { const fy = y + sy * (W / 2 - T - 0.6); k.box(xm + depth * 0.36, fy, 20, 1.6, 2, DOOR, DK); k.box(xm + depth * 0.36, fy - sy * 0.4, 26, 1.8, 2 + DOOR, 4, SD4); pot(k, xm + depth * 0.36 + 17, fy - sy * 7, 2, 1.2); } // doors of the side wings
    stairs(k, x0 + T, y + W * 0.255, 8, 12); k.box(x1 + 1.3, y, 0.8, 30, 37, 6, c.A); lantern(k, x1, y + W * 0.24, 22); lantern(k, x1, y - W * 0.24, 22);
    k.cyl(xm + 20, y - 24, 2.4, 30, 4, STEEL); k.box(xm + 20, y - 24, 0.5, 0.5, 34, 12, INK); k.cyl(xm + 20, y - 24, 12.5, 2, 3, SD2); // bucket on the rope, kerb of the well
    table(k, xm - 26, y + 34, 20, 14); for (const d of [-9, 9]) k.box(xm - 26 + d * 1.8, y + 34, 5, 5, 2, 7, SD4); k.box(xm - 26, y + 28, 60, 44, 2.75, 0.5, RUST); // table and stools on a rug
    for (const [dx, dy] of [[-40, -30], [30, 30], [44, -40]]) pot(k, xm + dx, y + dy, 2, 1.4);
    line(k, xm - 44, y - 26, 34, 2, c.A); whip(k, x0 + T / 2, y - W * 0.4, hgt + 6, 40);
  },
  function containerBlock(k, c, y, L) {
    const cl = 94, cw = 44, ch = 49, bx = c.f - 70, wy = y - L * 0.06, fx = bx + cw / 2;
    for (let i = 0; i < 2; i++) for (let lv = 0; lv < 2; lv++) {
      const yy = y - cl / 2 - 2 + i * (cl + 4) - L * 0.06, z = 2 + lv * ch;
      ribs(k, bx, yy, cw, cl, z, ch); ac(k, fx, yy - 38, z + 30); k.box(fx + 0.9, yy + 41, 0.4, 8, z + 36, 6, PALE); // number plate
      k.box(fx + 2.6, yy + 22, 4, 4, z + DOOR + 4, 3, LAMP); k.box(fx + 0.9, yy + 29, 0.6, 1.4, z + 20, 2.4, STEEL); // door lamp, handle
    }
    k.box(fx + 20, wy, 1, 2 * cl + 8, 2 + ch + 13, 1, POLE); for (const s of [-1, 0, 1]) pole(k, fx + 19, wy + s * cl, 2, ch, 1.2); // second rail, posts under the walkway
    k.box(fx + 14, wy - 30, 5, 5, 2 + ch + 3, 7, SD4); k.box(fx + 14, wy + 60, 5, 5, 2 + ch + 3, 7, SD4); line(k, fx + 16, wy + 20, 30, 2 + ch + 3, c.A); // stools and washing on the walkway
    dish(k, bx - 6, wy - 60, 2 + 2 * ch + 3, 9); whip(k, bx + 10, wy + 70, 2 + 2 * ch + 3, 44); k.box(fx + 0.6, wy, 0.6, 2 * cl, 2 + ch - 5, 0.8, INK); // cable under the walkway
    table(k, c.f - 14, y + L * 0.02, 14, 24); bench(k, c.f - 26, y + L * 0.02, 24); jerry(k, c.f - 8, y - L * 0.2); tyres(k, c.B + 16, y - L * 0.3, 3); pot(k, c.f - 10, y + L * 0.2, 2, 1.3);
  },
  function fieldHospital(k, c, y, L) {
    const bx = c.B + 22, by = y - L * 0.14, ty = y + L * 0.36, tx = c.f - 52;
    ribs(k, bx, by, 36, 44, 2, 44); k.box(bx + 18.5, by, 0.5, 4.5, 20, 15, RED); k.box(bx + 18.5, by, 0.5, 15, 25.2, 4.5, RED); ac(k, bx + 18, by - 14, 30); // the supply container
    k.box(tx + 20.4, ty + 30, 0.5, 3.4, 13, 11, RED); k.box(tx + 20.4, ty + 30, 0.5, 11, 16.8, 3.4, RED); k.box(tx, ty + 30, 10, 6, 39, 3, RED); // cross on the cab door, beacon bar
    const sx = c.f - 14, sy0 = y + L * 0.08; k.box(sx, sy0, 11, 38, 7, 1, PALE); for (const s of [-1, 1]) { k.box(sx + s * 5.5, sy0, 1, 44, 7.6, 1, POLE); k.box(sx, sy0 + s * 14, 9, 1.2, 2, 5.4, POLE); } // a stretcher on trestles
    for (let i = 0; i < 3; i++) { k.cyl(c.f - 30 + i * 5.5, by - 44, 2.1, 2, 17, '#5f6f78'); k.cyl(c.f - 30 + i * 5.5, by - 44, 0.9, 19, 3, STEEL); } // oxygen bottles
    for (const s of [-1, 1]) for (const t of [-1, 1]) k.box(c.B + 26 + s * 7, y + L * 0.38 + t * 7, 2, 2, 2, 14, POLE); k.cyl(c.B + 26, y + L * 0.38, 10, 16, 15, PALE); // water tank
    bench(k, c.f - 30, y + L * 0.1, 30); sign(k, c.f - 2, y + L * 0.22, RED, 20); crate(k, c.B + 34, y + L * 0.2, 12, 2, PALE); jerry(k, c.B + 14, y + L * 0.2 - 14, 2, PALE);
  },
  function radioPost(k, c, y, L) {
    const mx = c.f - 76, sx = c.B + 34;
    for (const [dy, hh] of [[-0.34, 190], [0, 230], [0.34, 150]]) { const yy = y + L * dy;
      k.box(mx, yy, 13, 13, 2, 4, SD4); for (let z = 12; z < hh - 26; z += 9) k.box(mx + 2.3, yy, 0.6, 5, z, 0.8, POLE); // foot and climbing rungs
      for (const f of [0.33, 0.66]) k.cyl(mx, yy, 3.2, hh * f, 2.4, STEEL); for (const s of [-1, 1]) k.box(mx + s * 3.6, yy, 2, 4.4, hh - 42, 15, PALE); // collars and panel antennas
    }
    for (const dy of [-0.3, 0.3]) for (const dz of [0, 1]) { const yy = y + L * dy, z = 2 + dz * 42; ribs(k, c.f - 28, yy, 70, 30, z, 40); for (const s of [-1, 1]) k.box(c.f + 7.4, yy + s * 5, 0.5, 0.9, z + 4, 32, STEEL); k.box(c.f + 7.5, yy, 0.5, 9, z + 18, 1, STEEL); if (dz) ac(k, c.f + 7, yy + 10, z + 26); } // steel boxes: ribs, door bars
    k.box((mx + sx + 26) / 2, y, mx - sx - 26, 2, 50, 1.2, INK); pole(k, (mx + sx + 26) / 2, y, 2, 48, 0.8); // cable from the masts to the hut
    parapet(k, sx, y, 56, 62, FLOOR + 6); dish(k, sx - 8, y + 12, FLOOR + 6, 10); lantern(k, sx + 26, y - 15.5, 49); ac(k, sx + 26, y + 14, 50);
    const gy = y + L * 0.4; k.box(sx - 6, gy, 28, 16, 2, 16, GRN); k.box(sx - 6, gy, 30, 18, 2, 2, DK); k.cyl(sx - 14, gy, 1.4, 18, 10, POLE); jerry(k, sx + 14, gy); barrel(k, sx + 26, gy, 2, RUST); // generator
    sign(k, c.f + 4, y, c.A, 20);
  },
  function padHouse(k, c, y, L) {
    const hx = c.f - 66, W = L * 0.8, top = 2 * FLOOR + 6, fx = hx + 60;
    for (const s of [-1, 1]) { k.box(hx + s * 61, y, 1, W + 2, top + 11, 1, POLE); k.box(hx, y + s * (W / 2 + 1), 122, 1, top + 11, 1, POLE); k.box(hx + s * 61, y, 1, W + 2, top + 6, 0.8, POLE); k.box(hx, y + s * (W / 2 + 1), 122, 1, top + 6, 0.8, POLE); } // railing round the pad
    for (let i = -3; i <= 3; i++) for (const s of [-1, 1]) { pole(k, hx + s * 61, y + (i * W) / 6, top + 1, 10, 0.7); pole(k, hx + i * 20, y + s * (W / 2 + 1), top + 1, 10, 0.7); }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; k.box(hx + Math.cos(a) * 44, y + Math.sin(a) * W * 0.34, 3, 3, top + 3.5, 1.6, LAMP); } // pad lights
    k.box(fx + 7, y + W * 0.36, 14, 36, 48, 2, CV[2]); for (const s of [-1, 1]) pole(k, fx + 12, y + W * 0.36 + s * 16, 2, 46, 0.9); lantern(k, fx, y + W * 0.36 - 19, 32);
    ac(k, fx, y - 14, 30); ac(k, fx, y - 14, FLOOR + 30); k.box(fx + 0.9, y - 14, 1.6, 6, 14, 10, RED); k.box(fx + 34, y - W * 0.46 + 8.5, 56, 1.2, 2, 50, SD4); // fire extinguisher, closed side of the stair
    whip(k, hx - 50, y - W * 0.4, top + 2, 46); k.box(hx - 46, y + W * 0.38, 12, 12, top + 2, 12, SD4); k.box(hx - 39.8, y + W * 0.38, 0.6, 8, top + 2, 10, DK); // roof exit
    for (let i = 0; i < 3; i++) barrel(k, c.B + 26 + i * 12, y + L * 0.42, 2, i ? RUST : STEEL); jerry(k, c.B + 12, y + L * 0.42 - 12); tyres(k, c.B + 14, y - L * 0.1, 2); sign(k, c.f + 2, y, c.A, 20);
  },
  function squareTower(k, c, y) {
    const tx = c.f - 56, th = 150;
    k.box(tx, y, 79, 79, 2, 8, SD4); for (const z of [56, 104]) k.box(tx, y, 78.4, 78.4, z, 3, SD2); // foot, string courses
    for (let z = 12; z < th - 10; z += 14) for (const sx of [-1, 1]) for (const sy of [-1, 1]) k.box(tx + sx * 36.6, y + sy * 36.6, 6, 6, z, 7, (z / 14) % 2 < 1 ? SD3 : SD2); // corner stones
    for (let i = -3; i <= 3; i++) for (const s of [-1, 1]) { k.box(tx + s * 40.5, y + i * 11, 5, 4, th - 7, 8, SD4); k.box(tx + i * 11, y + s * 40.5, 4, 5, th - 7, 8, SD4); } // corbels
    for (const s of [-1, 1]) for (const z of [36, 92]) k.box(tx - 8, y + s * 38.2, 3, 1.4, z, 16, INK); // slits in the side walls
    k.box(tx + 45, y, 14, 36, 48, 2, SD4); for (const s of [-1, 1]) pole(k, tx + 50, y + s * 16, 2, 46, 0.9); lantern(k, tx + 38, y + 21, 30);
    ladder(k, tx + 38.8, y - 30, 2, th + 4); parapet(k, tx, y, 50, 50, th + 50, SD2, 4, 2.5); whip(k, tx - 14, y + 14, th + 50, 40);
    k.cyl(tx + 24, y - 24, 1.4, th + 8, 3, POLE); k.box(tx + 20, y - 24, 6, 7, th + 9, 6, STEEL); // searchlight housing behind the light
    ammo(k, c.f - 18, y - 56, 2, 2); fire(k, c.B + 44, y + 6); bench(k, c.B + 44, y + 22, 24, false); jerry(k, c.B + 66, y - 10); tyres(k, c.B + 16, y + 20, 3); pot(k, c.B + 70, y + 40, 2, 1.3);
  },
];
const WEIGHTS = [0.07, 0.08, 0.075, 0.08, 0.075, 0.1, 0.07, 0.085, 0.08, 0.08, 0.065, 0.06, 0.075, 0.055];
const FRONT = [4, 12, -6, 16, 6, 0, 18, -4, 8, -8, 14, 2, 8, 6]; // how far each compound sits forward or back of the base line

/** build(k, w, d, h, A, gap, fx) */
// Every plain wall block of the camp gets the marks of a plastered mud house: a darker foot, beam ends under the roof, patches of newer
// plaster and a crack. The compounds stay as they are; this only adds to the big sand-coloured boxes they draw. Own random stream, palette colours only.
function dressWalls(k) {
  const q = rng(4177), box = k.box;
  return { ...k, box(lx, ly, L, Wd, z, hh, col, da = 0) {
    const m = box(lx, ly, L, Wd, z, hh, col, da);
    if (da || (col !== SD && col !== SD3) || hh < 40 || L < 30 || Wd < 30) return m;
    const fxp = lx + L / 2, other = col === SD ? SD3 : SD;
    if (z <= 6) box(lx, ly, L + 1.4, Wd + 1.4, z, 5 + q() * 3, SD4); // the foot, darkened by splashing rain and sand
    for (let i = 0, n = Math.max(2, Math.floor(Wd / 17)); i < n; i++) box(fxp + 1, ly - Wd / 2 + (Wd / n) * (i + 0.5), 2.2, 2.4, z + hh - 9, 2.4, DK); // beam ends on the front
    for (let i = 0, n = Math.max(2, Math.floor(L / 17)); i < n; i++) for (const sd of [-1, 1]) box(lx - L / 2 + (L / n) * (i + 0.5), ly + sd * (Wd / 2 + 1), 2.4, 2.2, z + hh - 9, 2.4, DK); // and on both sides
    for (let i = 0, n = 2 + Math.floor(q() * 3); i < n; i++) { const pw = 10 + q() * 22, ph = 7 + q() * 16; box(fxp + 0.2, ly + (q() - 0.5) * (Wd - pw - 4), 0.5, pw, z + 7 + q() * Math.max(1, hh - ph - 18), ph, q() < 0.6 ? other : SD2); } // plaster patches
    for (const sd of [-1, 1]) { const pw = 10 + q() * 20, ph = 8 + q() * 14; box(lx + (q() - 0.5) * (L - pw - 4), ly + sd * (Wd / 2 + 0.2), pw, 0.5, z + 8 + q() * Math.max(1, hh - ph - 18), ph, other); }
    if (q() < 0.6) { let cy = ly + (q() - 0.5) * Wd * 0.7, cz = z + hh - 10; for (let i = 0; i < 4; i++) { const len = 5 + q() * 6; cz -= len; box(fxp + 0.3, cy, 0.5, 0.7, cz, len + 0.6, DK); cy += (q() - 0.5) * 5; } } // a crack running down from the roof
    return m;
  } };
}
/** `slot`: [y0, y1, draw(k, c)] - a stretch the row leaves free and what stands there (the checkpoint of the Comandante, vip.js); without it the row is whole. */
export function desertBarracks(k0, w, d, h, A, gap, fx, slot = null) {
  const k = /[?&]oldworld=1/.test(typeof location !== 'undefined' ? location.search : '') ? k0 : dressWalls(k0); // ?oldworld=1 (development): the camp as it was
  const r = rng(77);
  k.box(0, 0, w + 44, d + 40, 0, 2, '#b89a6c'); // packed earth under everything
  k.box(w / 2 + 8 + gap / 2, 0, gap + 24, 34, 0, 2.4, '#a98c60'); // the track to the field
  k.box(w / 2 + 26, 0, 3, d + 40, 2, 0.8, A); // thin team stripe
  // one compound per 205 kit units of width: the two towers stay at the corners, the ones between repeat (a wider field gets more of them, each differently arranged by the random stream)
  const n = Math.max(COMPOUNDS.length, Math.round(d / 205)), order = [0, ...Array.from({ length: n - 2 }, (_, j) => 1 + (j % (COMPOUNDS.length - 2))), COMPOUNDS.length - 1];
  const tot = order.reduce((a, i) => a + WEIGHTS[i], 0), free = d - (slot ? slot[1] - slot[0] : 0);
  let y = -d / 2, cut = -1, sum = 0;
  if (slot) { cut = 0; while (cut < order.length && sum + WEIGHTS[order[cut]] / 2 < ((slot[0] + d / 2) / free) * tot) sum += WEIGHTS[order[cut++]]; } // the row is cut where it fits the two stretches best
  order.forEach((ci, i0) => {
    const fn = COMPOUNDS[ci], i = ci + (i0 >= COMPOUNDS.length ? 3 : 0);
    if (i0 === cut) y = slot[1];
    const L = !slot ? (WEIGHTS[ci] / tot) * d : i0 < cut ? (WEIGHTS[ci] / sum) * (slot[0] + d / 2) : (WEIGHTS[ci] / (tot - sum)) * (d / 2 - slot[1]), yc = y + L / 2;
    const f = w / 2 + FRONT[ci], tone = EARTH[i % EARTH.length];
    k.box(FRONT[ci] * 0.5, yc, w + 6 + Math.abs(FRONT[ci]), L - 6, 2, 0.7, tone); // a ground patch of its own tone, shifted with the compound
    k.box(f - 10, yc + (r() - 0.5) * L * 0.2, 26 + r() * 20, 30 + r() * 30, 2.7, 0.4, '#9c8157'); // worn spot
    if (globalThis.__campOpenings) globalThis.__campModule = fn.name; // only while a test listens
    fn(k, { B: -w / 2 - 6, w, h, A, fx, f }, yc, L - 8, r);
    if (k !== k0) DETAIL[ci]?.(k0, { B: -w / 2 - 6, w, h, A, fx, f }, yc, L - 8); // the finer layer (not with ?oldworld=1)
    y += L;
  });
  slot?.[2](k, { B: -w / 2 - 6, w, h, A, fx, f: w / 2 + 4 });
}

// base-works-detail.js - the small things on the weapons factories and airfields (Bene 23.12.2026: more detail in the whole base, every faction).
// Looks only, left out in performance mode. Units: kit units of the site (x towards the barracks, y sideways, z up; a soldier is 35 tall).
// P is the parts() collector of the site, A the colour of the side.
const C = { STEEL: '#868f94', STEEL_D: '#4a5257', DARK: '#2b3033', TIRE: '#26292b', YEL: '#d0a548', RED: '#a8362a', OLIVE: '#6c7248', OLIVE_D: '#535938',
  WOOD: '#8a6a3c', WOOD_D: '#6d5230', TIN: '#9aa09b', TANK: '#c9c2ab', PAINT: '#e6e2d3', GLASS: '#3f6676', RUST: '#8d5a3a', TARP: '#6f7a4c',
  BAG: '#a8966c', BAG_L: '#bcaa80', BLUE: '#3f5f7a', OIL: '#3a362e', CREAM: '#dcd0b0', CONC: '#a59d8a', LAMP: '#fff1b8', ORANGE: '#d9702a', GREEN: '#4d6a34' };

/** A wheel standing on the ground, its axle along y. */
export const wheel = (P, x, y, r = 8, w = 6) => { P.tube([x, y - w / 2, r], [x, y + w / 2, r], r, r, C.TIRE, 10); P.tube([x, y - w / 2 - 0.6, r], [x, y + w / 2 + 0.6, r], r * 0.42, r * 0.42, C.STEEL, 8); };
const drum = (P, x, y, col, z = 3) => { P.disc(x, y, z, 17, 6, col, 10); for (const h of [5, 11]) P.disc(x, y, z + h, 1, 6.5, C.STEEL_D, 10); P.disc(x, y, z + 17, 0.8, 5.2, C.STEEL, 10); };
const pallet = (P, x, y, n = 1, col = C.OLIVE) => { P.box(x, y, 24, 24, 3, 3, C.WOOD_D); for (let i = 0; i < n; i++) { P.bev(x, y, 20, 20, 6 + i * 11, 10.5, i % 2 ? C.WOOD : col, 1); P.box(x, y, 20.6, 3, 9 + i * 11, 3, C.STEEL_D); } };
const bollard = (P, x, y) => { P.disc(x, y, 3, 14, 2.4, C.YEL, 8); P.disc(x, y, 10, 3, 2.6, C.DARK, 8); };
const cone = (P, x, y) => { P.box(x, y, 8, 8, 3, 1, C.DARK); P.disc(x, y, 4, 9, 3, C.ORANGE, 8, 0.8); P.disc(x, y, 8, 2, 2.1, C.PAINT, 8, 1.7); };
const extinguisher = (P, x, y) => { P.box(x, y, 3, 3, 3, 20, C.STEEL_D); P.disc(x + 3, y, 6, 11, 2.6, C.RED, 8); P.box(x + 3, y, 2, 4, 17, 2, C.DARK); };
const bench = (P, x, y) => { P.box(x, y, 22, 54, 17, 3, C.WOOD); for (const s of [-1, 1]) for (const t of [-1, 1]) P.box(x + s * 9, y + t * 24, 2.4, 2.4, 3, 14, C.STEEL_D); P.box(x, y - 14, 9, 8, 20, 6, C.BLUE); P.box(x - 3, y + 6, 3, 18, 20, 2, C.STEEL); P.box(x + 3, y + 18, 8, 7, 20, 4, C.RED); };
const cart = (P, x, y) => { P.bev(x, y, 20, 14, 7, 20, C.RED, 1.5); for (let i = 0; i < 3; i++) P.box(x + 10.3, y, 0.8, 11, 10 + i * 6, 1, C.STEEL); for (const s of [-1, 1]) for (const t of [-1, 1]) wheel(P, x + s * 7, y + t * 6, 3.4, 3); };
const bottles = (P, x, y) => { P.box(x, y, 9, 18, 3, 2, C.STEEL_D); for (const [t, col] of [[-4, C.BLUE], [4, C.RED]]) { P.disc(x, y + t, 5, 26, 3.4, col, 8); P.disc(x, y + t, 31, 3, 2, C.STEEL, 8); P.tube([x, y + t, 33], [x + 14, y + t * 2.4, 4], 0.7, 0.7, C.DARK, 4); } };
const forklift = (P, x, y, load = true) => { P.bev(x, y, 34, 22, 8, 13, C.YEL, 3); P.box(x - 13, y, 9, 22, 10, 17, C.STEEL_D); for (const s of [-1, 1]) { P.box(x - 7, y + s * 9, 2, 2, 21, 20, C.DARK); P.box(x + 7, y + s * 9, 2, 2, 21, 20, C.DARK); P.box(x + 19, y + s * 7, 2.6, 2.6, 4, 36, C.STEEL_D); P.box(x + 28, y + s * 7, 16, 3, load ? 12 : 4, 2, C.STEEL); wheel(P, x + 10, y + s * 13, 7, 6); wheel(P, x - 11, y + s * 12, 5.4, 5); } P.box(x, y, 19, 21, 41, 2, C.DARK); if (load) P.bev(x + 29, y, 16, 19, 14, 13, C.WOOD, 1); };
const sandbags = (P, x0, y0, x1, y1, z = 3, rows = 3) => { const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(L / 14)), along = Math.abs(x1 - x0) > Math.abs(y1 - y0); for (let r = 0; r < rows; r++) for (let i = 0; i < n - (r % 2); i++) { const t = (i + 0.5 + (r % 2) / 2) / n; P.bev(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, along ? 13.4 : 10, along ? 10 : 13.4, z + r * 5, 5, (i + r) % 2 ? C.BAG : C.BAG_L, 2); } };
const bombs = (P, x, y, n = 3) => { P.box(x, y, 34, n * 9 + 4, 9, 3, C.STEEL_D); for (const s of [-1, 1]) for (const t of [-1, 1]) wheel(P, x + s * 13, y + t * (n * 4.5 + 3), 4, 3); P.tube([x + 17, y, 9], [x + 34, y, 6], 1.2, 1.2, C.STEEL, 4); for (let i = 0; i < n; i++) { const by = y - (n - 1) * 4.5 + i * 9; P.tube([x - 13, by, 16], [x + 9, by, 16], 3.6, 3.6, C.OLIVE_D, 8); P.tube([x + 9, by, 16], [x + 17, by, 16], 3.6, 0.8, C.OLIVE_D, 8); P.box(x + 4, by, 2.4, 7.6, 12.4, 7.4, C.YEL); P.box(x - 15, by, 5, 8, 15.4, 1.2, C.STEEL_D); P.box(x - 15, by, 5, 1.2, 12, 8, C.STEEL_D); } };
const fence = (P, x0, y0, x1, y1, h = 30) => { const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(L / 44)); for (let i = 0; i <= n; i++) P.box(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, 2.4, 2.4, 2, h, C.STEEL_D); for (const z of [h * 0.35, h * 0.65, h * 0.95]) P.tube([x0, y0, z], [x1, y1, z], 0.6, 0.6, C.STEEL, 4); };
const floodlight = (P, fx, x, y, h = 110) => { P.disc(x, y, 2, 4, 6, C.CONC, 8); P.disc(x, y, 6, h, 2, C.STEEL_D, 6); P.box(x, y, 5, 26, h + 6, 3, C.STEEL_D); for (const t of [-8, 0, 8]) P.bev(x + 3, y + t, 4, 7, h + 2, 7, C.DARK, 1); for (const t of [-8, 0, 8]) P.box(x + 5.3, y + t, 0.8, 5, h + 3, 5, C.LAMP); fx?.blink(x + 6, y, h + 6, C.LAMP, x / 50); };
const antenna = (P, x, y, z, h) => { P.disc(x, y, z, h, 1, C.STEEL_D, 5); for (let i = 1; i < 4; i++) P.box(x, y, 0.8, 12 - i * 2.4, z + (h * i) / 4, 0.8, C.STEEL); };
const dish = (P, x, y, z, r) => { P.disc(x, y, z, r * 0.6, 1.4, C.STEEL_D, 6); P.tube([x, y, z + r * 0.6], [x + r * 0.5, y, z + r * 1.05], r * 0.25, r, C.PAINT, 12); P.tube([x + r * 0.5, y, z + r * 1.05], [x + r * 0.95, y, z + r * 1.4], 0.7, 0.7, C.DARK, 4); };

/** The concrete weapons factory (base-military.js). */
export function factoryDetail(P, A, fx) {
  // on the two halls: vents on the roof, gutters and downpipes, a side door, ladders, the duct to the boiler house
  for (const y of [-170, 60]) {
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) { const x = -140 + i * 58; P.box(x, y + s * 45, 14, 14, 110, 12, C.TIN); P.box(x, y + s * 45, 18, 18, 122, 2.4, C.STEEL_D); }
      P.tube([-177, y + s * 101, 95], [73, y + s * 101, 95], 2, 2, C.STEEL_D, 6); // gutter
      for (const x of [-170, -52, 66]) P.tube([x, y + s * 102, 95], [x, y + s * 102, 5], 1.6, 1.6, C.STEEL_D, 5);
    }
    P.box(74.6, y, 2, 70, 84, 9, C.DARK); for (let i = -2; i <= 2; i++) P.box(75.8, y + i * 12, 0.8, 7, 85.5, 6, C.PAINT); // the lettering over the gate
    for (const s of [-1, 1]) { P.box(77, y + s * 66, 3, 9, 78, 3, C.STEEL_D); P.box(79, y + s * 66, 4, 7, 74, 4, C.LAMP); extinguisher(P, 84, y + s * 88); }
  }
  P.box(-30, -272, 22, 3, 5, 34, C.STEEL_D); P.box(-30, -273.8, 24, 1, 39, 3, C.YEL); P.box(-24, -273.8, 2, 2, 20, 4, C.PAINT); // side door
  for (const s of [-1, 1]) P.box(-150, -273 + s * 0, 2, 2, 5, 108, C.STEEL); for (const s of [-6, 6]) P.box(-150 + s, -272, 2, 2, 5, 108, C.STEEL); for (let z = 12; z < 110; z += 10) P.box(-150, -272, 14, 1.4, z, 1.4, C.STEEL); // ladder
  P.tube([-135, 200, 76], [-135, 165, 76], 9, 9, C.TIN, 8); P.tube([-135, 200, 56], [-190, 110, 56], 4, 4, C.RUST, 8); P.tube([-190, 110, 56], [-190, -200, 56], 4, 4, C.RUST, 8);
  for (const y of [-180, -80, 20, 100]) { P.box(-190, y, 4, 4, 3, 53, C.STEEL_D); P.disc(-190, y, 58, 4, 6, C.RED, 8); }
  for (const x of [-165, -112]) { for (const z of [110, 140, 170]) P.disc(x, 260, z, 3, 14.2, C.STEEL_D, 10); for (let z = 76; z < 176; z += 9) P.box(x + 14, 260, 2, 9, z, 1.4, C.STEEL); }
  // the office: window frames, a canopy over the door, air conditioning, antenna and dish on the roof
  for (const z of [16, 40]) for (let i = -2; i <= 2; i++) { P.box(71.6, 252 + i * 15, 1, 11, z - 2, 2, C.PAINT); P.box(71.6, 252 + i * 15, 0.6, 1, z, 12, C.DARK); }
  P.box(76, 214, 16, 22, 32, 2.4, A); P.box(70.8, 214, 1.4, 14, 3, 27, C.DARK);
  for (const [x, y] of [[0, 228], [0, 250]]) { P.bev(x, y, 22, 16, 66, 11, C.TIN, 1.5); P.disc(x, y, 77, 0.8, 6, C.DARK, 10); }
  antenna(P, 40, 280, 66, 46); dish(P, 34, 236, 66, 13);
  // the yard: painted lanes, oil, bollards along the front
  for (const y of [-286, -52, 176]) P.box(146, y, 120, 4, 3, 0.4, C.YEL);
  for (let x = 92; x <= 200; x += 24) P.box(x, -52, 12, 4, 3.5, 0.3, C.DARK);
  for (const [x, y, r] of [[150, -120, 16], [128, 16, 11], [176, 122, 14], [132, -214, 9]]) P.disc(x, y, 3, 0.25, r, C.OIL, 12);
  for (let y = -310; y <= 310; y += 62) if (Math.abs(y + 52) > 40) bollard(P, 208, y);
  // tools and stores
  bench(P, 96, -282); bench(P, 96, 180); cart(P, 122, -112); cart(P, 90, 150); bottles(P, 92, -90); forklift(P, 150, 150, true); forklift(P, 116, -300, false);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) drum(P, 186 + j * 13, -316 + i * 13, (i + j) % 3 ? C.OLIVE_D : C.RED);
  pallet(P, 190, -210, 3); pallet(P, 190, -182, 2, C.WOOD); pallet(P, 164, -214, 1); pallet(P, 196, 140, 2);
  for (let i = 0; i < 4; i++) P.tube([172, -140 + i * 9, 6], [208, -140 + i * 9, 6], 3.2, 3.2, C.STEEL_D, 8); P.box(180, -126, 4, 40, 3, 3, C.WOOD_D); P.box(200, -126, 4, 40, 3, 3, C.WOOD_D); // spare barrels
  for (let i = 0; i < 16; i++) P.box(206 - (i % 2) * 2, 6 + i * 5, 14, 4, 3, 3, i % 2 ? C.DARK : C.STEEL_D); // a track laid out
  for (const y of [90, 112]) for (let k = 0; k < 3; k++) P.disc(196, y, 3 + k * 6.4, 6, 9, C.TIRE, 12);
  P.box(150, -92, 34, 24, 3, 12, C.STEEL_D); P.bev(150, -92, 28, 18, 15, 13, C.DARK, 4); for (const t of [-5, 5]) P.tube([138, -92 + t, 30], [162, -92 + t, 30], 2, 2, C.STEEL, 6); // an engine on its stand
  // the fence behind and floodlights
  fence(P, -212, -328, -212, 326); fence(P, -212, -328, 80, -328); floodlight(P, fx, -198, 130); floodlight(P, fx, 206, -322);
}

/** The airfield (base-military.js). */
export function airfieldDetail(P, A, fx) {
  // hangars: ribs round the arch, a lamp over the opening, the doors pushed aside, a workshop corner inside
  for (const y of [-430, -260]) {
    for (const x of [24, 82, 146]) for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI, b = ((i + 1) / 8) * Math.PI; P.tube([x, y + Math.cos(a) * 71.5, Math.sin(a) * 60.5 + 2], [x, y + Math.cos(b) * 71.5, Math.sin(b) * 60.5 + 2], 2, 2, C.STEEL_D, 4); }
    P.box(152, y, 3, 14, 57, 3, C.STEEL_D); P.box(154, y, 3, 8, 53, 4, C.LAMP);
    for (const s of [-1, 1]) P.box(154, y + s * 80, 5, 16, 2, 40, C.STEEL);
    bench(P, 40, y - 30); cart(P, 46, y + 36); extinguisher(P, 156, y + 62);
  }
  // round the machines: ladders, chocks, a ground power unit with its cable, cones
  for (const [x, y] of [[130, -430], [130, -260], [70, 90]]) {
    for (const t of [-6, 6]) P.tube([x + 16 + t, y + 40, 2], [x + 14 + t * 0.6, y + 12, 30], 1, 1, C.YEL, 4); for (let k = 1; k < 5; k++) P.box(x + 16 - k * 0.4, y + 40 - k * 5.6, 13, 1.4, 2 + k * 5.6, 1, C.YEL);
    for (const t of [-1, 1]) P.box(x - 20, y + t * 24, 9, 5, 2, 4, C.ORANGE);
    P.bev(x + 30, y - 40, 24, 15, 7, 13, C.OLIVE, 2); wheel(P, x + 22, y - 48, 4, 3); wheel(P, x + 38, y - 48, 4, 3); wheel(P, x + 22, y - 32, 4, 3); wheel(P, x + 38, y - 32, 4, 3); P.tube([x + 24, y - 34, 14], [x + 6, y - 8, 4], 1, 1, C.DARK, 4);
    cone(P, x + 50, y - 50); cone(P, x + 50, y + 50); cone(P, x - 34, y + 50);
  }
  bombs(P, 24, 130, 3); bombs(P, 24, 175, 2); bombs(P, 176, -350, 3);
  // the fuel bowser beside the parked machine, its hose on the ground
  P.bev(150, 40, 24, 30, 12, 20, C.OLIVE_D, 4); P.box(162.6, 40, 1, 22, 24, 6, C.GLASS); P.tube([96, 40, 24], [136, 40, 24], 12, 12, C.TANK, 12); P.box(122, 40, 66, 24, 8, 5, C.STEEL_D); for (const x of [98, 114, 154]) for (const t of [-14, 14]) wheel(P, x, 40 + t, 7, 6); P.tube([100, 52, 8], [80, 90, 4], 1.2, 1.2, C.DARK, 4);
  // control tower: the outside stair, the railing round the gallery, antennas and a dish
  for (let i = 0; i < 24; i++) { const z = 2 + i * 5.4, side = Math.floor(i / 8) % 2, k = i % 8; P.box(50, 300 + (side ? 24 - k * 6.6 : -24 + k * 6.6), 9, 7, z, 1.6, C.STEEL); if (k % 3 === 0) P.box(46, 300 + (side ? 24 - k * 6.6 : -24 + k * 6.6), 1.2, 1.2, z, 13, C.STEEL_D); }
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, b = ((i + 1) / 16) * Math.PI * 2; P.box(80 + Math.cos(a) * 49, 300 + Math.sin(a) * 49, 1.4, 1.4, 139, 12, C.STEEL_D); P.tube([80 + Math.cos(a) * 49, 300 + Math.sin(a) * 49, 151], [80 + Math.cos(b) * 49, 300 + Math.sin(b) * 49, 151], 0.8, 0.8, C.STEEL, 4); }
  antenna(P, 62, 284, 178, 34); antenna(P, 98, 316, 178, 24); dish(P, 96, 280, 178, 12);
  // the runway: touchdown bars, the approach lights, the lights along the pad
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) for (const t of [-1, 1]) P.box(-120 + t * 24, s * (430 - i * 44), 10, 26, 3.5, 0.4, C.PAINT);
  for (let i = 0; i < 4; i++) { P.box(-200, -470 + i * 14, 8, 10, 2, 5, C.STEEL_D); fx.blink(-200, -470 + i * 14, 9, i < 2 ? '#ff4a2a' : '#ffffff', i); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; P.disc(70 + Math.cos(a) * 68, 450 + Math.sin(a) * 68, 4, 3, 2.4, C.YEL, 8); fx.blink(70 + Math.cos(a) * 68, 450 + Math.sin(a) * 68, 9, '#7affa0', i); }
  sandbags(P, 0, 528, 140, 528); sandbags(P, -10, 376, -10, 500); extinguisher(P, 140, 382); cone(P, 150, 500);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) drum(P, 150 + i * 13, 270 + j * 13, j ? C.BLUE : C.OLIVE_D, 2);
  pallet(P, 196, -130, 3); pallet(P, 196, -102, 2, C.WOOD); forklift(P, 150, -110, true);
  // fence behind the runway, floodlights at the corners of the apron
  fence(P, -212, -586, -212, 586, 24); floodlight(P, fx, 208, -570, 130); floodlight(P, fx, 208, 570, 130);
}

/** A landing place of the bombers. */
export function padDetail(P, A, fx, i) {
  sandbags(P, -126, 70, -126, 126, 2.4); sandbags(P, -120, 126, -60, 126, 2.4); sandbags(P, 126, -126, 126, -70, 2.4); sandbags(P, 66, -126, 120, -126, 2.4);
  bombs(P, -66, 92, 3); if (i % 2 === 0) bombs(P, 84, -84, 2);
  P.disc(-84, -96, 2.4, 9, 9, C.RED, 10); P.tube([-84, -96, 11], [-40, -60, 4], 1.4, 1.4, C.DARK, 5); // the hose reel
  for (const [x, y] of [[72, 72], [-72, -72], [96, 20]]) cone(P, x, y);
  for (const t of [-1, 1]) P.box(-10, t * 46, 10, 6, 3.8, 4, C.ORANGE);
  extinguisher(P, -86, -70); pallet(P, 100, 104, 1 + (i % 2)); drum(P, 76, 112, C.OLIVE_D, 2.4); drum(P, 62, 112, C.BLUE, 2.4);
}

/** The scrap workshop of the Rebels (base-works-alt.js). */
export function rebelFactoryDetail(P, A, fx) {
  bench(P, 176, -120); cart(P, 40, -140); bottles(P, 44, -70); bottles(P, 120, 70);
  for (let i = 0; i < 6; i++) { P.bev(196, -20 + i * 8, 5, 6.4, 2, 14, i % 2 ? C.OLIVE_D : C.RED, 1); P.box(196, -20 + i * 8, 2, 4, 16, 2.4, C.STEEL_D); } // jerry cans
  for (let i = 0; i < 5; i++) { P.tube([-58.5, -250 + i * 27, 22], [-55, -250 + i * 27, 22], 9, 9, C.TIRE, 10); P.tube([-55.4, -250 + i * 27, 22], [-54, -250 + i * 27, 22], 4, 4, C.STEEL, 8); } // spare wheels on the wall
  P.box(30, -250, 26, 44, 14, 3, C.WOOD); for (const s of [-1, 1]) P.box(30, -250 + s * 18, 20, 3, 2, 12, C.WOOD_D); P.disc(30, -250, 17, 2, 9, C.STEEL, 14); // the saw bench
  P.box(36, 140, 16, 9, 2, 10, C.WOOD_D); P.box(36, 140, 24, 7, 12, 6, C.STEEL_D); P.tube([48, 140, 15], [58, 140, 15], 3, 0.6, C.STEEL_D, 6); // anvil
  for (const [x, y] of [[20, -130], [20, 120], [190, 120]]) { P.box(x, y, 2.4, 2.4, 2, 50, C.WOOD_D); P.box(x + 4, y, 8, 1.4, 50, 1.4, C.WOOD_D); P.box(x + 7, y, 5, 5, 42, 7, '#e8a84a'); fx.blink(x + 7, y, 46, '#ffcf6a', y / 40); }
  for (let i = 0; i < 9; i++) P.box(150 + (i % 3) * 14, -300 + i * 7, 22 - (i % 4) * 4, 3, 2 + (i % 2) * 2, 3, i % 2 ? C.RUST : C.TIN); // offcuts
  fence(P, -212, -328, -212, 326, 22); sandbags(P, 206, -320, 206, -230, 2); sandbags(P, 206, 200, 206, 320, 2);
}

/** The sand airstrip of the Rebels. */
export function rebelStripDetail(P, A, fx) {
  for (const y of [-170, 30]) { for (const t of [-1, 1]) P.box(84, y + t * 36, 9, 5, 1.5, 4, C.WOOD); cart(P, 20, y - 50); }
  bombs(P, 20, 100, 2); bench(P, 160, -360);
  for (let i = 0; i < 5; i++) pallet(P, 170 + (i % 2) * 26, -200 + i * 30, 1 + (i % 2), i % 2 ? C.TARP : C.WOOD);
  // a camp for the pilots: hammock, fire pit, radio table
  for (const t of [-1, 1]) P.box(170, 100 + t * 34, 3, 3, 1.5, 28, C.WOOD_D); for (let k = 0; k <= 8; k++) { const u = k / 8; P.box(170, 66 + 68 * u, 15, 9, 22 - 11 * Math.sin(u * Math.PI), 1.4, C.TARP); }
  for (let i = 0; i < 8; i++) P.disc(140 + Math.cos(i * 0.785) * 10, 150 + Math.sin(i * 0.785) * 10, 1.5, 4, 3, C.CONC, 6); P.box(140, 150, 14, 3, 2, 3, C.WOOD_D); P.box(140, 150, 3, 14, 3, 3, C.WOOD_D); fx.blink(140, 150, 8, '#ff9b3d', 2);
  P.box(182, 40, 18, 30, 14, 2, C.WOOD); for (const s of [-1, 1]) P.box(182, 40 + s * 12, 14, 2, 1.5, 13, C.WOOD_D); P.box(180, 34, 9, 14, 16, 9, C.OLIVE_D); antenna(P, 180, 34, 25, 26);
  for (let y = -520; y <= 520; y += 130) { P.box(-192, y, 2.4, 2.4, 1.5, 22, C.WOOD_D); P.box(-192, y, 1, 14, 17, 6, y % 260 ? C.RED : C.PAINT); }
}

/** The disguised plant of the Cartel. */
export function cartelFactoryDetail(P, A, fx) {
  forklift(P, 60, -300, true); forklift(P, 0, 110, false);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const x = 150 + j * 26, y = -250 + i * 28; pallet(P, x, y, 1 + ((i + j) % 3), j ? C.WOOD : C.OLIVE); if ((i + j) % 3 === 0) for (let n = 0; n < 6; n++) P.disc(x - 6 + (n % 3) * 6, y - 4 + Math.floor(n / 3) * 8, 17, 5, 3.4, n % 2 ? C.ORANGE : '#e8c23a', 8); }
  for (let i = 0; i < 5; i++) drum(P, -20, -300 + i * 13, i % 2 ? C.BLUE : C.RED);
  bench(P, 30, 130); cart(P, 70, 140); bottles(P, 20, 100);
  for (const y of [-200, -100, 10]) { P.box(-30, y - 34, 3, 3, 3, 56, C.STEEL_D); P.box(-27, y - 34, 6, 8, 56, 3, C.STEEL_D); P.box(-25, y - 34, 4, 6, 53, 3, C.LAMP); }
  P.box(176, 250, 26, 30, 3, 24, '#c9a070'); P.hull([[161, 233, 27], [191, 233, 27], [161, 267, 27], [191, 267, 27], [176, 233, 40], [176, 267, 40]], '#a8462a'); P.box(189.5, 250, 1, 12, 3, 16, C.DARK); // the guard dog's house
  P.box(100, -290, 30, 30, 3, 18, C.TARP); P.box(100, -290, 34, 34, 21, 2, C.GREEN); // something under a tarpaulin
  floodlight(P, fx, 204, -200, 100); floodlight(P, fx, 204, 200, 100); fence(P, 212, -328, 212, -180, 26); fence(P, 212, -100, 212, 326, 26);
}

/** The hidden helicopter pad of the Cartel. */
export function cartelPadDetail(P, A, fx) {
  // a lounge for the passengers: parasol, table with bottles, two chairs
  P.disc(170, 110, 2, 46, 1.6, C.CREAM, 8); P.disc(170, 110, 48, 9, 30, '#d8477a', 10, 2); P.disc(170, 110, 2, 18, 9, C.CREAM, 10); for (let i = 0; i < 3; i++) P.disc(166 + i * 4, 108 + i * 3, 20, 9, 1.6, i % 2 ? C.GREEN : C.ORANGE, 6);
  for (const t of [-1, 1]) { P.box(170, 110 + t * 24, 15, 14, 12, 3, C.CREAM); P.box(170, 110 + t * 31, 15, 3, 15, 14, C.CREAM); for (const s of [-6, 6]) P.box(170 + s, 110 + t * 24, 2, 2, 2, 10, C.WOOD_D); }
  // ground power, fire cart, suitcases of the boss, crates
  cart(P, 100, 170); P.bev(110, -190, 30, 18, 7, 16, C.YEL, 3); wheel(P, 100, -202, 5, 4); wheel(P, 120, -202, 5, 4); P.tube([96, -188, 16], [40, -140, 4], 1.2, 1.2, C.DARK, 4);
  for (let i = 0; i < 4; i++) { P.bev(128 + i * 9, 50, 6, 18, 2, 12 + (i % 2) * 4, i % 2 ? C.DARK : '#6b4a2a', 1); P.box(128 + i * 9, 50, 3, 7, 14 + (i % 2) * 4, 2.4, C.STEEL); }
  extinguisher(P, 80, -170); extinguisher(P, -170, 190); for (const [x, y] of [[96, 180], [-180, -150], [-200, 70]]) cone(P, x, y);
  floodlight(P, fx, -206, -140, 90); floodlight(P, fx, 196, -150, 90);
}

// base-works-alt.js - the weapons factories and airfields of the two factions that do not build them in concrete (Bene 18.12.2026):
// the Rebels (scrap workshop, sand airstrip) and the Cartel (disguised plant, big camouflaged helipad). Scenery like base-military.js.
// Units: kit units of the site (x towards the barracks, y sideways, z up); the ground is at 0. Factory 430 x 660, airfield 440 x 1180.
import { PERF } from './perf.js';
import { wheel, rebelFactoryDetail, rebelStripDetail, cartelFactoryDetail, cartelPadDetail } from './base-works-detail.js';
const K = {
  SAND: '#cdb98a', SAND_D: '#b9a173', DIRT: '#9c8461', RUST: '#8d5a3a', RUST_D: '#6e4630', TIN: '#9aa09b', TIN_D: '#7d847f', TARP: '#6f7a4c', TARP_D: '#5a653d',
  WOOD: '#8a6a3c', WOOD_D: '#6d5230', STEEL: '#868f94', STEEL_D: '#4a5257', DARK: '#2b3033', TIRE: '#26292b', DRUM_R: '#9a4630', DRUM_B: '#3f5f7a', DRUM_G: '#5f6f3c',
  CAMO: '#5f6b3e', CAMO_D: '#48512f', CAMO_S: '#7a7f4c', CONC: '#a59d8a', CONC_D: '#8d8574', WHITE: '#ece6d6', CREAM: '#dcd0b0', RED: '#a8362a', YEL: '#d0a548',
  GLASS: '#3f6676', ASPHALT: '#4b4f52', PAINT: '#e6e2d3', SKIN: '#c89b78', SUIT: '#e8e4d8', OLIVE: '#6c7248', OLIVE_D: '#535938', PALM: '#4d6a34', BARK: '#7a5d3a',
};

/** A standing man (about 30 high): legs, body in `col`, head. */
function man(P, x, y, col, head = K.SKIN, fx = null) {
  if (fx?.unit && !PERF.on) { // a real soldier of the faction (base-units.js): the Cartel's goons in suits, the rebels' fighters
    const cartel = head === 'cartel', list = cartel ? ['sic', 'uzi', 'sic'] : ['gue', 'rsn', 'gue'], n = Math.abs(Math.round(x * 3 + y));
    fx.unit('man:' + list[n % 3], x, y, ((n % 7) - 3) * 0.4, 2); return;
  }
  P.box(x, y, 5, 8, 0, 13, K.DARK); P.box(x, y, 7, 11, 13, 13, col); P.disc(x, y, 26, 6, 7, head === 'cartel' || !head ? K.SKIN : head, 8);
}

/** A palm: a bent trunk and a crown of fronds. */
function palm(P, x, y, h = 90) {
  P.tube([x, y, 0], [x + 4, y + 3, h], 6, 4, K.BARK, 6);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; P.tube([x + 4, y + 3, h], [x + 4 + Math.cos(a) * 30, y + 3 + Math.sin(a) * 30, h - 14], 3, 1, K.PALM, 4); }
}

/** A barrel or a drum. */
const drum = (P, x, y, c = K.DRUM_R, h = 17) => { P.disc(x, y, 0, h, 6, c, 10); for (const z of [h * 0.3, h * 0.65]) P.disc(x, y, z, 1, 6.5, K.STEEL_D, 10); P.disc(x, y, h, 1, 5.4, K.STEEL_D, 10); };

/** A stack of tyres. */
const tyres = (P, x, y, n = 4) => { for (let i = 0; i < n; i++) { P.disc(x + (i % 2) * 1.5, y, i * 6.4, 6, 10, K.TIRE, 12); P.disc(x + (i % 2) * 1.5, y, i * 6.4 + 6, 0.4, 4.4, K.DARK, 8); } };

/** A tarp or a net: a low pitched sheet over the rectangle w x l at height h (ridge a little higher). */
function sheet(P, x, y, w, l, h, rise, col) {
  P.hull([[x - w / 2, y - l / 2, h], [x + w / 2, y - l / 2, h], [x - w / 2, y + l / 2, h], [x + w / 2, y + l / 2, h], [x, y - l / 2, h + rise], [x, y + l / 2, h + rise]], col);
}

/** Corrugated shed with a pitched tin roof (long side along y). */
function shed(P, x, y, L, W, h, wall, roof) {
  P.box(x, y, W, L, 0, h, wall);
  for (let i = -Math.floor(L / 24); i <= Math.floor(L / 24); i++) P.box(x + W / 2 + 0.6, y + i * 12, 1.2, 2, 2, h - 4, K.TIN_D); // ribs of the sheet metal
  sheet(P, x, y, W + 10, L + 10, h, 14, roof);
}

/** A cheap prop aeroplane (crop duster) with its nose towards +x; `tarp` puts a patch over the wing. */
function duster(P, x, y, body, tarp = false) {
  P.tube([x - 38, y, 20], [x + 22, y, 20], 9, 7, body, 8); // fuselage
  P.tube([x + 22, y, 20], [x + 30, y, 20], 8, 2, K.STEEL_D, 8); // the engine cowl
  P.disc(x + 31, y, 8, 25, 2, K.WOOD_D, 6); // propeller blade
  P.box(x + 2, y, 14, 130, 30, 2.4, body === K.CREAM ? K.RUST : K.CREAM); // high wing
  if (tarp) P.box(x + 2, y + 34, 15, 38, 32.4, 1.4, K.TARP);
  for (const s of [-1, 1]) P.tube([x + 2, y + s * 7, 22], [x + 2, y + s * 38, 30], 1.6, 1.6, K.STEEL_D, 4); // wing struts
  P.box(x - 38, y, 8, 44, 22, 2, K.CREAM); P.box(x - 38, y, 2, 2, 22, 22, body); // tail plane and fin
  for (const s of [-1, 1]) { P.tube([x + 10, y + s * 6, 14], [x + 10, y + s * 8, 4], 1.6, 1.6, K.STEEL_D, 4); wheel(P, x + 10, y + s * 8, 5, 3); } // wheels
  P.bev(x - 3, y, 14, 9, 25, 7, K.GLASS, 2);
}

/** A helicopter standing on its skids, nose towards +x. */
function heli(P, A, x, y, body = K.OLIVE, fx, ph = 0) {
  P.bev(x, y, 78, 20, 10, 20, body, 6); P.tube([x - 34, y, 22], [x - 76, y, 24], 8, 3, body, 8); // cabin and tail boom
  P.bev(x + 22, y, 22, 16, 18, 10, K.GLASS, 3); P.box(x - 76, y, 2, 2, 22, 18, A); P.box(x - 76, y, 2, 14, 38, 2, body);
  for (const s of [-1, 1]) { P.tube([x - 26, y + s * 12, 4], [x + 28, y + s * 12, 4], 2.4, 2.4, K.DARK, 4); for (const px of [-14, 18]) P.tube([x + px, y + s * 9, 10], [x + px, y + s * 12, 4], 1.6, 1.6, K.DARK, 4); }
  P.disc(x - 6, y, 30, 6, 5, K.STEEL_D, 6); // mast
  if (fx) fx.rotor(x - 6, y, 36, 60, 2.2 + ph * 0.1, 'arm');
}

// ---------------------------------------------------------------------------------------------------------------------------------------
/** REBELS: the scrap workshop. Rusty tin sheds, a truck boom with a hanging engine, half-welded fighting vehicles, tyres, drums, a stove with smoke, sparks. */
export function buildRebelFactory({ P, g, A, tm, mat, fx }) {
  P.bev(0, 0, 430, 660, 0, 2, K.SAND_D);
  // the yard: churned dirt, oil stains
  for (const [x, y, d] of [[110, -150, 120], [60, 120, 90], [150, 250, 70]]) P.disc(x, y, 2, 0.4, d, K.DIRT, 14);
  for (const [x, y, d] of [[130, -60, 44], [90, 30, 36], [170, 180, 30]]) P.disc(x, y, 2.4, 0.3, d, K.DARK, 12);
  // two long tin workshops of mixed sheets, one with a lean-to
  shed(P, -110, -190, 250, 96, 52, K.RUST, K.TIN);
  shed(P, -110, 60, 230, 90, 46, K.TIN_D, K.RUST_D);
  shed(P, -40, 250, 130, 70, 34, K.WOOD, K.TARP);
  for (const s of [-1, 1]) P.box(-110 + 50, -190 + s * 60, 4, 4, 0, 40, K.WOOD_D); // props of the lean-to
  sheet(P, -60, -190, 40, 200, 44, 8, K.TARP_D);
  P.box(-62, 60, 80, 6, 46, 14, K.RUST); // a patch of other tin on the roof
  // a welded-together fighting vehicle on blocks (a technical being armoured), another one half built
  const real = PERF.on ? null : fx.unit;
  if (real) { real('tec', 80, -190, 0.04, 3); real('plz', 90, 40, -0.05, 3); }
  else P.at(0, 0, 0, 0, () => {
    for (const [x, y, a] of [[80, -190, 1], [90, 40, 0]]) {
      P.box(x, y, 64, 34, 8, 10, a ? K.OLIVE_D : K.RUST_D); P.box(x - 10, y, 30, 30, 18, 12, K.TIN); // chassis and cab
      for (const sx of [-22, 22]) for (const sy of [-17, 17]) wheel(P, x + sx, y + sy, 8, 6);
      if (a) { P.tube([x + 4, y, 36], [x + 44, y, 36], 2.4, 2.2, K.STEEL_D); P.box(x - 14, y, 14, 14, 30, 8, K.STEEL); } // a machine gun on a post, a gun shield
      else P.box(x + 8, y, 36, 28, 18, 4, K.TIN_D); // a plate waiting to be bolted on
    }
  });
  // crane: telephone poles in an A, a chain with an engine block hanging from it
  for (const s of [-1, 1]) P.tube([150, 60 + s * 30, 0], [150, 60, 118], 7, 5, K.WOOD, 6);
  P.tube([150, 60, 118], [150, -70, 124], 6, 5, K.WOOD_D, 6); P.box(150, -70, 3, 3, 56, 66, K.STEEL_D); P.box(150, -70, 22, 16, 40, 16, K.DARK);
  // a fork of scrap: heaps of sheets, pipes, axles
  for (let i = 0; i < 7; i++) P.slab([170 + i * 2, 205 + i * 2, 120 - i * 5, 150 - i * 5, 0], [172 + i * 2, 200 + i * 2, 124 - i * 5, 146 - i * 5, 8 + (i % 3) * 5], i % 2 ? K.RUST : K.TIN_D);
  for (let i = 0; i < 5; i++) P.tube([-30 + i * 6, 118, 4 + i * 2], [-30 + i * 6, 158, 6 + i * 2], 5, 5, K.STEEL_D, 6);
  // tyres, drums, a stove drum with a pipe and smoke, a workbench with a vice
  tyres(P, 190, -250, 5); tyres(P, 190, -222, 3); tyres(P, 176, 300, 4);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) drum(P, 20 + i * 13, -310 + j * 13, [K.DRUM_R, K.DRUM_B, K.DRUM_G][(i + j) % 3]);
  P.disc(-190, -60, 0, 30, 20, K.RUST_D, 8); P.tube([-190, -60, 30], [-190, -60, 84], 4, 4, K.STEEL_D, 6); fx.steam(-190, -60, 90, tm);
  P.box(60, 190, 70, 20, 0, 26, K.WOOD); P.box(60, 190, 70, 20, 26, 3, K.WOOD_D); P.box(36, 190, 10, 8, 29, 10, K.STEEL_D);
  // welding sparks and a work lamp
  fx.blink(80, -190, 22, '#9fd6ff', tm); fx.blink(92, 40, 24, '#9fd6ff', tm + 1.3); fx.blink(-110, -190, 56, '#ffcf6a', tm + 2.1);
  // the crew: six men, one in team colour
  man(P, 120, -140, A, undefined, fx); man(P, 104, -150, K.OLIVE, undefined, fx); man(P, 100, 70, K.RUST, undefined, fx); man(P, 126, 20, K.OLIVE_D, undefined, fx); man(P, 70, 200, K.TARP, undefined, fx); man(P, 40, -296, K.RUST_D, undefined, fx);
  // flag on a pole of two pipes
  P.tube([-200, -300, 0], [-200, -300, 118], 3, 3, K.STEEL_D, 4); fx.flag(-200, -300, 108, 44, 26, 0, tm);
  if (!PERF.on) rebelFactoryDetail(P, A, fx);
  P.flush(g, mat);
}

/** REBELS: the airstrip. A strip of beaten sand marked with drums, a tarp hangar, three cheap propeller planes with tarp patches, a cannibalised wreck, fuel drums, a watch platform, a windsock. */
export function buildRebelAirstrip({ P, g, A, tm, mat, fx }) {
  P.bev(0, 0, 440, 1180, 0, 1.5, K.SAND);
  // the runway: a strip of rolled sand with darker wheel tracks, drums along the edges
  P.box(-120, 0, 78, 1140, 1.5, 0.8, K.SAND_D);
  for (const s of [-1, 1]) P.box(-120 + s * 20, 0, 6, 1100, 2.3, 0.4, K.DIRT);
  for (let y = -540; y <= 540; y += 90) for (const s of [-1, 1]) drum(P, -120 + s * 44, y, y % 180 ? K.DRUM_R : K.WHITE, 11);
  for (let y = -460; y <= 460; y += 92) P.box(-120, y, 5, 34, 2.4, 0.4, K.PAINT); // lime centre dashes
  // taxi track to the front
  for (const y of [-330, -170, 20]) P.box(-30, y, 150, 48, 1.5, 0.6, K.SAND_D);
  // a tarp hangar on poles, open to the field, with a plane inside
  for (const sx of [10, 120]) for (const sy of [-420, -300]) P.tube([sx, sy, 0], [sx, sy, 56], 5, 4, K.WOOD, 6);
  sheet(P, 65, -360, 130, 130, 56, 18, K.TARP); sheet(P, 65, -360, 126, 126, 58, 20, K.TARP_D);
  duster(P, 70, -360, K.CREAM, true);
  // two more planes out on the apron: one patched, one with a wing from another colour
  duster(P, 60, -170, K.RUST_D, true); duster(P, 56, 30, K.OLIVE);
  // a cannibalised wreck: fuselage on blocks, no wing, wheels gone
  P.tube([70, 190, 12], [124, 190, 16], 9, 7, K.RUST, 8); for (const s of [-1, 1]) P.box(88, 190 + s * 10, 6, 6, 0, 8, K.WOOD_D); P.box(96, 190, 10, 40, 26, 2, K.RUST_D);
  // fuel: stacked drums, a hand pump, a tank on a stand
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) drum(P, 150 + (i % 3) * 13, 236 + j * 13 + (i > 2 ? 40 : 0), [K.DRUM_R, K.DRUM_B, K.DRUM_G][(i + j) % 3]);
  P.tube([160, 330, 30], [160, 330, 30], 14, 14, K.TIN_D, 8); P.disc(160, 330, 24, 24, 26, K.TIN_D, 10); for (const s of [-1, 1]) P.box(160 + s * 10, 330, 4, 4, 0, 24, K.WOOD_D);
  // the watch platform: four poles, sandbags, a radio mast, a rag windsock
  for (const [x, y] of [[100, 420], [128, 420], [100, 448], [128, 448]]) P.tube([x, y, 0], [x, y, 70], 3, 3, K.WOOD, 4);
  P.box(114, 434, 40, 40, 70, 3, K.WOOD_D); for (const s of [-1, 1]) { P.box(114 + s * 18, 434, 3, 40, 73, 9, K.SAND_D); P.box(114, 434 + s * 18, 40, 3, 73, 9, K.SAND_D); }
  P.tube([114, 434, 70], [114, 434, 130], 2.4, 1.6, K.STEEL_D, 4); fx.blink(114, 434, 132, '#ff3b2a', tm);
  man(P, 114, 434, A, undefined, fx); P.at(0, 0, 0, 73, () => {});
  P.tube([-30, 560, 0], [-30, 560, 80], 2.4, 2.4, K.STEEL_D, 4); fx.flag(-30, 560, 74, 36, 12, 0, tm + 1.2);
  // the ground crew: seven men and a pickup that tows
  man(P, 90, -330, K.RUST, undefined, fx); man(P, 94, -140, K.OLIVE_D, undefined, fx); man(P, 80, 0, A, undefined, fx); man(P, 36, -190, K.TARP, undefined, fx); man(P, 150, 210, K.RUST_D, undefined, fx); man(P, 20, 70, K.OLIVE, undefined, fx); man(P, 176, 300, K.CAMO, undefined, fx);
  if (fx.unit && !PERF.on) fx.unit('tec', -10, 150, 0.1, 2.4);
  else { P.box(-10, 150, 50, 24, 4, 10, K.RUST_D); P.box(-10, 148, 26, 24, 14, 10, K.TIN); for (const sx of [-24, 6]) for (const sy of [-14, 12]) P.disc(sx - 4, 150 + sy, 0, 7, 14, K.TIRE, 8); }
  // sandbag ring and a mounted gun against air raids
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; if (i % 4 !== 1) P.box(180 + Math.cos(a) * 20, -420 + Math.sin(a) * 20, 12, 8, 0, 9, K.SAND_D); }
  P.tube([180, -420, 14], [210, -420, 30], 2.4, 2, K.STEEL_D, 6);
  if (!PERF.on) rebelStripDetail(P, A, fx);
  P.flush(g, mat);
}

// ---------------------------------------------------------------------------------------------------------------------------------------
/** CARTEL: the "packing plant". A big plain warehouse under a fruit sign, containers stacked into walls, armoured pickups in line, camouflage nets, palms, goons in suits. */
export function buildCartelFactory({ P, g, A, tm, mat, fx }) {
  P.bev(0, 0, 430, 660, 0, 3, K.CONC);
  for (const s of [-1, 1]) P.box(s * 214, 0, 4, 664, 3, 1.5, K.CONC_D);
  // the warehouse: cream walls, a flat roof with vents, a sign that says nothing about weapons
  P.bev(-110, -90, 150, 380, 3, 70, K.CREAM, 2); P.box(-110, -90, 154, 384, 73, 5, K.CONC_D);
  for (let i = -3; i <= 3; i++) P.disc(-110 + (i % 2) * 30, -90 + i * 48, 78, 8, 14, K.STEEL, 8); // roof vents
  for (const y of [-200, -100, 10]) { P.box(-34.5, y, 1.5, 56, 3, 46, K.DARK); P.box(-34, y, 1.5, 60, 49, 5, K.YEL); } // three roller doors
  for (let i = -6; i <= 6; i++) P.box(-34.5, -90 + i * 26, 1.5, 12, 56, 10, K.GLASS); // a row of windows high up
  P.box(-30, -90, 5, 150, 88, 20, K.WHITE); for (let i = -3; i <= 3; i++) P.box(-27, -90 + i * 20, 1.5, 12, 93, 10, i % 2 ? K.RED : K.PALM); // the sign "FRUTAS DEL SOL"
  // second building: the "office" with a pool-green roof and a satellite dish
  P.bev(-100, 190, 120, 110, 3, 56, K.WHITE, 1.5); P.box(-100, 190, 124, 114, 59, 5, K.CAMO_S);
  for (let i = -2; i <= 2; i++) P.box(-39.5, 190 + i * 22, 1.5, 12, 30, 16, K.GLASS);
  P.disc(-100, 230, 64, 4, 26, K.WHITE, 12); P.tube([-100, 230, 66], [-92, 230, 80], 2, 2, K.STEEL_D, 4);
  // shipping containers stacked into a wall around the back, in mixed colours, with cargo markings
  const cc = [K.RED, K.DRUM_B, K.OLIVE, K.CREAM, K.RUST];
  for (let i = 0; i < 6; i++) for (const z of [3, 25]) P.box(-190, -300 + i * 52, 22, 48, z, 22, cc[(i + (z > 3 ? 2 : 0)) % 5]);
  for (let i = 0; i < 3; i++) P.box(150 + i * 26, 296, 22, 48, 3, 22, cc[(i + 1) % 5]);
  // the line of armoured pickups: trucks with welded plates and roof guns, the thing they actually build here
  const real = PERF.on ? null : fx.unit;
  if (real) for (let i = 0; i < 5; i++) real('nar', 40, -250 + i * 62, 0.03 * (i - 2), 2.6);
  else P.at(0, 0, 0, 3, () => {
    for (let i = 0; i < 5; i++) {
      const y = -250 + i * 62, x = 40;
      P.bev(x, y, 62, 28, 6, 14, i % 2 ? K.CREAM : K.CAMO, 4); P.bev(x - 10, y, 28, 26, 20, 12, i % 2 ? K.CAMO : K.CREAM, 3);
      P.box(x + 4, y, 36, 26, 20, 3, K.STEEL); // a plate over the bed
      for (const sx of [-20, 20]) for (const sy of [-16, 16]) wheel(P, x + sx, y + sy, 8, 6);
      if (i % 2 === 0) { P.tube([x + 4, y, 34], [x + 34, y, 36], 2.4, 2, K.STEEL_D, 6); P.box(x - 4, y, 10, 10, 30, 6, K.DARK); } // roof gun
    }
  });
  // camouflage net over half the yard: poles, pitched net, a broken pattern of patches
  for (const [x, y] of [[100, 40], [190, 40], [100, 160], [190, 160]]) P.tube([x, y, 3], [x, y, 70], 3, 3, K.WOOD, 4);
  sheet(P, 145, 100, 100, 150, 66, 14, K.CAMO); sheet(P, 145, 100, 96, 146, 70, 10, K.CAMO_D);
  for (const [x, y] of [[125, 70], [165, 130], [140, 110]]) P.box(x, y, 28, 36, 84, 1.2, K.CAMO_S);
  if (real) real('nar', 145, 100, 0.2, 2.6);
  else P.at(0, 0, 0, 3, () => { P.bev(145, 100, 64, 28, 6, 16, K.CAMO_D, 4); P.bev(135, 100, 26, 24, 22, 10, K.CAMO, 3); }); // an unfinished vehicle under it
  // palms, a guarded gate, goons in white suits
  for (const [x, y] of [[-200, -330], [200, -320], [-200, 330], [200, 330], [10, -320], [10, 320]]) palm(P, x, y, 80 + ((x + y) % 24));
  P.box(190, -150, 6, 6, 3, 30, K.STEEL_D); P.box(190, -150 + 46, 6, 6, 3, 30, K.STEEL_D); P.box(190, -128, 4, 46, 28, 3, K.RED);
  man(P, 180, -170, K.SUIT, 'cartel', fx); man(P, 180, -104, K.SUIT, 'cartel', fx); man(P, 60, 5, K.SUIT, 'cartel', fx); man(P, 120, -40, A, 'cartel', fx); man(P, 20, 270, K.SUIT, 'cartel', fx);
  // smoke: the vents are never quite cold, a small flag of the family on the sign pole
  fx.steam(-110, -170, 90, tm); P.tube([-200, 0, 3], [-200, 0, 120], 3, 3, K.STEEL_D, 4); fx.flag(-200, 0, 110, 44, 26, 0, tm);
  if (!PERF.on) cartelFactoryDetail(P, A, fx);
  P.flush(g, mat);
}

/** CARTEL: the helipad. A big round pad with its H and ring of lights, hidden under camouflage nets and fake scrub, with helicopters, a fuel truck, a guard post and goons. */
export function buildCartelHelipad({ P, g, A, tm, mat, fx }) {
  P.bev(0, 0, 440, 1180, 0, 2, K.SAND_D);
  // the pad: wide concrete disc, ring and H, lights on the rim
  P.disc(-40, 20, 2, 2.4, 330, K.CONC, 32); P.disc(-40, 20, 4.4, 0.4, 300, K.CONC_D, 32); P.disc(-40, 20, 4.8, 0.4, 286, K.CONC, 32);
  P.disc(-40, 20, 5.2, 0.4, 256, K.WHITE, 32); P.disc(-40, 20, 5.6, 0.4, 244, K.CONC, 32);
  for (const s of [-1, 1]) P.box(-40, 20 + s * 40, 100, 18, 6, 0.4, K.WHITE); P.box(-40, 20, 28, 100, 6, 0.4, K.WHITE);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; fx.blink(-40 + Math.cos(a) * 150, 20 + Math.sin(a) * 150, 8, i % 2 ? '#ffd75a' : '#ff7a3a', i * 0.4); }
  // two helicopters on the pad, one under a net held up on poles
  const real = PERF.on ? null : fx.unit;
  if (real) { real('hal', -40, 20, -0.15, 3.4); real('hal', 70, -120, 0.35, 3.4); }
  else { heli(P, A, -40, 20, K.CAMO, fx, 1); heli(P, A, 70, -120, K.CREAM, fx, 2); }
  // the surrounding camouflage: big nets on poles around the rim, with scrub and palms to break the outline
  for (const [cx, cy, w, l] of [[-40, 260, 230, 150], [-40, -230, 230, 130], [160, 20, 100, 200]]) {
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) P.tube([cx + sx * (w / 2 - 6), cy + sy * (l / 2 - 6), 2], [cx + sx * (w / 2 - 6), cy + sy * (l / 2 - 6), 58], 3, 3, K.WOOD, 4);
    sheet(P, cx, cy, w, l, 56, 12, K.CAMO); sheet(P, cx, cy, w - 6, l - 6, 60, 10, K.CAMO_D);
    for (let i = 0; i < 3; i++) P.box(cx - w / 4 + i * (w / 4), cy + ((i % 2) ? 20 : -20), 40, 46, 70, 1.2, K.CAMO_S);
  }
  if (real) real('hal', -40, 260, Math.PI / 2, 3.4);
  else P.at(0, 0, 0, 3, () => { heli(P, A, -40, 260, K.OLIVE_D, null); }); // a third machine under the net, not turning
  for (const [x, y] of [[-190, -90], [-200, 170], [120, 330], [150, -330], [-190, 420], [180, 420], [-20, 520], [-170, -380]]) palm(P, x, y, 76 + ((x * y) % 28 + 28) % 28);
  // fuel truck, a hut for the guards, ammunition crates and drums
  P.bev(150, 230, 70, 26, 6, 12, K.CREAM, 3); P.tube([140, 230, 22], [176, 230, 22], 18, 18, K.TANK, 10); P.bev(184, 230, 20, 24, 10, 16, K.RED, 3);
  for (const sx of [150, 176]) for (const sy of [-14, 14]) wheel(P, sx, 230 + sy, 7.5, 6);
  P.bev(140, -250, 60, 50, 2, 34, K.WHITE, 2); P.box(140, -250, 66, 56, 36, 4, K.CAMO_S); P.box(171, -250, 2, 14, 2, 22, K.DARK);
  for (let i = 0; i < 4; i++) drum(P, 90 + i * 13, -330, K.DRUM_G); for (let i = 0; i < 3; i++) P.box(180, -330 + i * 14, 12, 10, 2, 8 + (i % 2) * 4, K.WOOD);
  // goons in white suits, one with a rifle; a lookout with binoculars on the guard hut roof; the family flag
  man(P, 60, 60, K.SUIT, 'cartel', fx); man(P, 30, -60, K.SUIT, 'cartel', fx); man(P, 120, -40, A, 'cartel', fx); man(P, 140, -250, K.SUIT, 'cartel', fx); man(P, 100, 250, K.SUIT, 'cartel', fx);
  P.tube([62, 62, 22], [62, 74, 34], 1.4, 1.4, K.DARK, 4);
  P.tube([-30, 520, 0], [-30, 520, 100], 3, 3, K.STEEL_D, 4); fx.flag(-30, 520, 90, 44, 26, 0, tm + 1.2);
  if (!PERF.on) cartelPadDetail(P, A, fx);
  P.flush(g, mat);
}

export const ALT_FACTORY = { freedom: buildRebelFactory, cartel: buildCartelFactory };
export const ALT_AIRFIELD = { freedom: buildRebelAirstrip, cartel: buildCartelHelipad };

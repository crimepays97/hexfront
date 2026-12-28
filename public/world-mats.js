// world-mats.js - what the faces of the buildings are made of. Only the high-quality mode uses it (hq-tex.js, docs/packages/hq-texturen.md):
// there a real surface (colour detail, bumps, gloss) is laid over the vertex colour of a face. The colour of a face itself is never changed
// by this table: palette, team colours and the darkening of flattened things stay where they are.
//   TEX   the pictures (public/textures/hq/<name>_c.webp and <name>_n.jpg), one layer of the texture array each
//   M     the materials a face can be tagged with (world-kit.js mt(M.wood)); 0 = none (lamps, dark openings, anything that glows)
//   VARS  per material that a house varies (world-kit.js mv): the picture of each of the four variants; the others wear one picture
//   WALL  materials that weather like a wall (dirt at the foot, runs, bleached tops);  GREY  cloths: the picture gives weave and dirt only,
//   EVEN  the strength of light and dark a material shows, whatever picture a variant wears (MATS[i].details, one per variant)
//         never a colour, so the cloth takes any colour it is given (team colours, awnings, washing)
//   MATS  per material: picture, size of one repeat in kit units (a storey is 58, a door 42), strength of the bumps, how much of the
//         colour detail shows (0..1), gloss (0 = dull, 1 = bare metal), roughness added to the picture's own
// Sources and licences of the pictures: docs/lizenzen-texturen.md (all CC0).
export const TEX = ['clay_plaster', 'rough_plaster_broken', 'cracked_concrete', 'white_sandstone_bricks_03', 'sandstone_blocks_05', 'sandstone_cracks', 'dirty_concrete',
  'concrete_floor_worn_001', 'weathered_planks', 'weathered_brown_planks', 'raw_plank_wall', 'wood_peeling_paint_weathered', 'rough_linen', 'hessian_380', 'dirty_carpet',
  'green_metal_rust', 'rusty_metal_02', 'corrugated_iron_02', 'rusty_metal_sheet', 'dry_ground_01', 'clay_roof_tiles_02', 'gravelly_sand', 'cobblestone_floor_08',
  'brown_leather', 'thatch_roof_angled', 'rubberized_track', 'palm_tree_bark',
  'worn_cracked_plaster', 'patterned_clay_wall', 'damaged_plaster', 'yellow_plaster', 'beige_wall_001', 'plastered_wall_04', 'large_sandstone_blocks', 'brick_wall_10', 'mixed_brick_wall', 'rough_plaster_brick_04', 'concrete_wall_008', 'brown_planks_05', 'old_planks_02', 'wooden_gate', 'wood_shutter'];

//            key            picture                          tile  bump  detail gloss rough
const TABLE = [
  ['none', null, 1, 0, 0, 0, 0],
  ['plaster', 'clay_plaster', 70, 1.0, 0.85, 0.0, 0.0], // mud or lime plaster of a house wall in good repair
  ['plasterOld', 'rough_plaster_broken', 90, 1.0, 0.9, 0.0, 0.0], // plaster that flakes off: patches, plinths, old walls
  ['plasterCrack', 'cracked_concrete', 55, 1.0, 0.65, 0.0, 0.05], // cracked render: parapets, stair walls, ruins
  ['mudbrick', 'white_sandstone_bricks_03', 50, 1.0, 0.9, 0.0, 0.0], // sun-dried bricks: garden walls, bare patches, wall stumps
  ['sandstone', 'sandstone_blocks_05', 60, 1.0, 0.85, 0.0, 0.0], // dressed stone: trims, sills, steps, wells
  ['rock', 'sandstone_cracks', 60, 1.0, 0.9, 0.0, 0.0], // rocks, boulders, lumps of rubble
  ['concrete', 'dirty_concrete', 100, 0.8, 0.8, 0.02, 0.0], // walls of the base
  ['concreteFloor', 'concrete_floor_worn_001', 110, 0.7, 0.8, 0.03, 0.0], // slabs, pads, roads of the base
  ['woodOld', 'weathered_planks', 46, 1.0, 0.9, 0.0, 0.0], // grey boards: doors, beams, carts, fences
  ['woodPlank', 'weathered_brown_planks', 40, 1.0, 0.9, 0.0, 0.0], // brown boards: crates, stalls, benches
  ['woodNew', 'raw_plank_wall', 52, 0.9, 0.85, 0.02, 0.0], // fresh timber: pallets, ammunition boxes, scaffolds
  ['woodPaint', 'wood_peeling_paint_weathered', 44, 1.0, 0.9, 0.03, 0.0], // painted wood that peels: shutters, painted doors
  ['cloth', 'rough_linen', 14, 0.8, 0.7, 0.0, 0.1], // woven cloth: awnings, washing, curtains, flags
  ['canvas', 'hessian_380', 16, 1.0, 0.8, 0.0, 0.1], // coarse cloth: tents, tarpaulins, sacks, sandbags
  ['rug', 'dirty_carpet', 22, 1.0, 0.75, 0.0, 0.15], // rugs and cushions
  ['metalPaint', 'green_metal_rust', 60, 0.8, 0.8, 0.35, 0.0], // painted sheet metal: cooling units, tanks, lamp posts, hall walls
  ['rust', 'rusty_metal_02', 50, 1.0, 0.95, 0.3, 0.0], // rusted iron: hoops, wrecks, drums
  ['corrugated', 'corrugated_iron_02', 34, 1.0, 0.85, 0.45, 0.0], // corrugated sheet: roofs of sheds and halls
  ['steel', 'rusty_metal_sheet', 70, 0.7, 0.8, 0.6, -0.05], // bare or galvanised steel: plates, girders, pipes, dishes
  ['roofFlat', 'dry_ground_01', 70, 1.0, 0.85, 0.0, 0.0], // the flat mud roofs
  ['rooftile', 'clay_roof_tiles_02', 44, 1.0, 0.85, 0.03, 0.0], // fired clay tiles
  ['clay', 'clay_plaster', 30, 0.6, 0.6, 0.16, -0.25], // fired clay: pots, jars, ovens
  ['sand', 'gravelly_sand', 70, 1.0, 0.8, 0.0, 0.0], // sand drifts, packed earth, heaps
  ['paving', 'cobblestone_floor_08', 60, 1.0, 0.85, 0.0, 0.0], // stone paving, well rims, fire rings
  ['leather', 'brown_leather', 24, 0.8, 0.7, 0.12, 0.0], // leather: saddles, straps, seats
  ['straw', 'thatch_roof_angled', 30, 1.0, 0.9, 0.0, 0.0], // straw, reed, wicker, rope, nets
  ['rubber', 'rubberized_track', 26, 0.8, 0.7, 0.12, -0.15], // tyres, hoses
  ['bark', 'palm_tree_bark', 28, 1.0, 0.9, 0.0, 0.0], // trunks
  ['leaf', 'thatch_roof_angled', 20, 0.4, 0.35, 0.05, 0.0], // leaves and fronds: only a hint of fibre
  ['glass', null, 1, 0, 0, 1, 0], // panes: no picture, only gloss and a reflection of the sky
  ['ash', 'dry_ground_01', 60, 0.8, 0.8, 0.0, 0.0], // burnt ground and soot
  ['wallBase', 'concrete_wall_008', 120, 0.8, 0.8, 0.0, 0.0], // the smooth sand-coloured walls of the base buildings
  ['smooth', null, 1, 0, 0, 0.1, 0], // the style 2050: clean painted surfaces without a picture, with a soft shine
  ['leaf2', null, 1, 0, 0, 0.05, 0], // the style 2050: leaves without a picture
];
// The four variants of the materials a house is made of. Role before material: a wall, a roof, a plinth and the ground never share a picture.
const VARS = {
  plaster: ['clay_plaster', 'yellow_plaster', 'patterned_clay_wall', 'plastered_wall_04'],
  wallBase: ['concrete_wall_008', 'beige_wall_001', 'concrete_wall_008', 'concrete_wall_008'],
  plasterOld: ['rough_plaster_broken', 'damaged_plaster', 'worn_cracked_plaster', 'rough_plaster_brick_04'],
  plasterCrack: ['cracked_concrete', 'worn_cracked_plaster', 'rough_plaster_broken', 'damaged_plaster'],
  mudbrick: ['white_sandstone_bricks_03', 'mixed_brick_wall', 'brick_wall_10', 'rough_plaster_brick_04'],
  sandstone: ['sandstone_blocks_05', 'large_sandstone_blocks', 'patterned_clay_wall', 'white_sandstone_bricks_03'],
  roofFlat: ['dry_ground_01', 'gravelly_sand', 'clay_plaster', 'sandstone_cracks'],
  woodOld: ['weathered_planks', 'old_planks_02', 'brown_planks_05', 'wooden_gate'],
  woodPlank: ['weathered_brown_planks', 'raw_plank_wall', 'brown_planks_05', 'old_planks_02'],
  woodPaint: ['wood_peeling_paint_weathered', 'wood_shutter', 'wood_peeling_paint_weathered', 'wooden_gate'],
  cloth: ['rough_linen', 'hessian_380', 'rough_linen', 'hessian_380'],
  canvas: ['hessian_380', 'rough_linen', 'hessian_380', 'hessian_380'],
};
// How strong the light and dark of each picture is (standard deviation of its brightness over its mean, measured 18.12.2026 on the files in
// public/textures/hq). A smooth plaster has 0.04, a brick wall 0.58: laid on as they are, the wall of a house stays flat and its patches jump
// out. EVEN gives the strength a material shall show whatever picture it wears; `detail` of a variant is scaled to reach it (at most 2.8 times).
const CONTRAST = { clay_plaster: 0.04, rough_plaster_broken: 0.262, cracked_concrete: 0.179, white_sandstone_bricks_03: 0.304, sandstone_blocks_05: 0.346, sandstone_cracks: 0.129, dirty_concrete: 0.217,
  concrete_floor_worn_001: 0.04, weathered_planks: 0.215, weathered_brown_planks: 0.314, raw_plank_wall: 0.273, wood_peeling_paint_weathered: 0.433, rough_linen: 0.022, hessian_380: 0.05, dirty_carpet: 0.349,
  green_metal_rust: 0.116, rusty_metal_02: 0.269, corrugated_iron_02: 0.117, rusty_metal_sheet: 0.1, dry_ground_01: 0.222, clay_roof_tiles_02: 0.484, gravelly_sand: 0.112, cobblestone_floor_08: 0.379,
  brown_leather: 0.096, thatch_roof_angled: 0.286, rubberized_track: 0.053, palm_tree_bark: 0.257, worn_cracked_plaster: 0.342, patterned_clay_wall: 0.107, damaged_plaster: 0.323, yellow_plaster: 0.097,
  beige_wall_001: 0.006, plastered_wall_04: 0.069, large_sandstone_blocks: 0.462, brick_wall_10: 0.482, mixed_brick_wall: 0.585, rough_plaster_brick_04: 0.313, concrete_wall_008: 0.041, brown_planks_05: 0.27,
  old_planks_02: 0.206, wooden_gate: 0.367, wood_shutter: 0.231 };
const EVEN = { plaster: 0.12, plasterOld: 0.15, plasterCrack: 0.14, mudbrick: 0.19, sandstone: 0.17, wallBase: 0.1, concrete: 0.14, concreteFloor: 0.1, roofFlat: 0.17, rooftile: 0.28, paving: 0.24, sand: 0.13,
  clay: 0.11, leaf: 0.16, woodOld: 0.21, woodPlank: 0.22, woodNew: 0.2, woodPaint: 0.24, cloth: 0.07, canvas: 0.1, rug: 0.24 };
const WALL = new Set(['plaster', 'plasterOld', 'plasterCrack', 'mudbrick', 'sandstone', 'concrete', 'wallBase']);
const GREY = new Set(['cloth', 'canvas', 'rug']);
/** key -> number, as mt() takes it (at most 63: the two top bits of aMat are the variant). */
export const M = Object.fromEntries(TABLE.map((t, i) => [t[0], i]));
/** number -> { key, layers (four, -1: none), tile, bump, detail, gloss, rough, wall, grey }. */
const even = (key, detail, n) => (EVEN[key] && CONTRAST[n] ? Math.round(100 * detail * Math.min(2.8, EVEN[key] / (CONTRAST[n] * detail))) / 100 : detail);
export const MATS = TABLE.map((t) => ({ key: t[0], details: (VARS[t[0]] || [t[1], t[1], t[1], t[1]]).map((n) => even(t[0], t[4], n)), layers: (VARS[t[0]] || [t[1], t[1], t[1], t[1]]).map((n) => (n ? TEX.indexOf(n) : -1)), tile: t[2], bump: t[3], detail: t[4], gloss: t[5], rough: t[6], wall: WALL.has(t[0]) ? 1 : 0, grey: GREY.has(t[0]) ? 1 : 0 }));
for (const m of MATS) if (m.layers.some((l, i) => l < 0 && TABLE[MATS.indexOf(m)][1] !== null)) throw new Error('world-mats: unknown picture in ' + m.key);
export const GLASS = M.glass;

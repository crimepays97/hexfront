// world-mats.js - what the faces of the buildings are made of. Only the high-quality mode uses it (hq-tex.js, docs/packages/hq-texturen.md):
// there a real surface (colour detail, bumps, gloss) is laid over the vertex colour of a face. The colour of a face itself is never changed
// by this table: palette, team colours and the darkening of flattened things stay where they are.
//   TEX   the pictures (public/textures/hq/<name>_c.webp and <name>_n.jpg), one layer of the texture array each
//   M     the materials a face can be tagged with (world-kit.js mt(M.wood)); 0 = none (lamps, dark openings, anything that glows)
//   VARS  per material that a house varies (world-kit.js mv): the picture of each of the four variants; the others wear one picture
//   WALL  materials that weather like a wall (dirt at the foot, runs, bleached tops);  GREY  cloths: the picture gives weave and dirt only,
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
  ['rust', 'rusty_metal_02', 50, 1.0, 0.95, 0.2, 0.1], // rusted iron: hoops, wrecks, drums
  ['corrugated', 'corrugated_iron_02', 34, 1.0, 0.85, 0.45, 0.0], // corrugated sheet: roofs of sheds and halls
  ['steel', 'rusty_metal_sheet', 70, 0.7, 0.8, 0.6, -0.05], // bare or galvanised steel: plates, girders, pipes, dishes
  ['roofFlat', 'dry_ground_01', 70, 1.0, 0.85, 0.0, 0.0], // the flat mud roofs
  ['rooftile', 'clay_roof_tiles_02', 44, 1.0, 0.85, 0.03, 0.0], // fired clay tiles
  ['clay', 'clay_plaster', 30, 0.6, 0.6, 0.06, -0.1], // fired clay: pots, jars, ovens
  ['sand', 'gravelly_sand', 70, 1.0, 0.8, 0.0, 0.0], // sand drifts, packed earth, heaps
  ['paving', 'cobblestone_floor_08', 60, 1.0, 0.85, 0.0, 0.0], // stone paving, well rims, fire rings
  ['leather', 'brown_leather', 24, 0.8, 0.7, 0.12, 0.0], // leather: saddles, straps, seats
  ['straw', 'thatch_roof_angled', 30, 1.0, 0.9, 0.0, 0.0], // straw, reed, wicker, rope, nets
  ['rubber', 'rubberized_track', 26, 0.8, 0.7, 0.05, 0.0], // tyres, hoses
  ['bark', 'palm_tree_bark', 28, 1.0, 0.9, 0.0, 0.0], // trunks
  ['leaf', 'thatch_roof_angled', 20, 0.4, 0.35, 0.05, 0.0], // leaves and fronds: only a hint of fibre
  ['glass', null, 1, 0, 0, 1, 0], // panes: no picture, only gloss and a reflection of the sky
  ['ash', 'dry_ground_01', 60, 0.8, 0.8, 0.0, 0.0], // burnt ground and soot
  ['wallBase', 'concrete_wall_008', 120, 0.8, 0.8, 0.0, 0.0], // the smooth sand-coloured walls of the base buildings
];
// The four variants of the materials a house is made of. Role before material: a wall, a roof, a plinth and the ground never share a picture.
const VARS = {
  plaster: ['clay_plaster', 'yellow_plaster', 'beige_wall_001', 'plastered_wall_04'],
  plasterOld: ['rough_plaster_broken', 'damaged_plaster', 'worn_cracked_plaster', 'rough_plaster_brick_04'],
  plasterCrack: ['cracked_concrete', 'worn_cracked_plaster', 'rough_plaster_broken', 'damaged_plaster'],
  mudbrick: ['white_sandstone_bricks_03', 'mixed_brick_wall', 'brick_wall_10', 'rough_plaster_brick_04'],
  sandstone: ['sandstone_blocks_05', 'large_sandstone_blocks', 'patterned_clay_wall', 'white_sandstone_bricks_03'],
  roofFlat: ['dry_ground_01', 'gravelly_sand', 'dry_ground_01', 'sandstone_cracks'],
  woodOld: ['weathered_planks', 'old_planks_02', 'brown_planks_05', 'wooden_gate'],
  woodPlank: ['weathered_brown_planks', 'raw_plank_wall', 'brown_planks_05', 'old_planks_02'],
  woodPaint: ['wood_peeling_paint_weathered', 'wood_shutter', 'wood_peeling_paint_weathered', 'wooden_gate'],
  cloth: ['rough_linen', 'hessian_380', 'rough_linen', 'hessian_380'],
  canvas: ['hessian_380', 'rough_linen', 'hessian_380', 'hessian_380'],
};
const WALL = new Set(['plaster', 'plasterOld', 'plasterCrack', 'mudbrick', 'sandstone', 'concrete', 'wallBase']);
const GREY = new Set(['cloth', 'canvas', 'rug']);
/** key -> number, as mt() takes it (at most 63: the two top bits of aMat are the variant). */
export const M = Object.fromEntries(TABLE.map((t, i) => [t[0], i]));
/** number -> { key, layers (four, -1: none), tile, bump, detail, gloss, rough, wall, grey }. */
export const MATS = TABLE.map((t) => ({ key: t[0], layers: (VARS[t[0]] || [t[1], t[1], t[1], t[1]]).map((n) => (n ? TEX.indexOf(n) : -1)), tile: t[2], bump: t[3], detail: t[4], gloss: t[5], rough: t[6], wall: WALL.has(t[0]) ? 1 : 0, grey: GREY.has(t[0]) ? 1 : 0 }));
for (const m of MATS) if (m.layers.some((l, i) => l < 0 && TABLE[MATS.indexOf(m)][1] !== null)) throw new Error('world-mats: unknown picture in ' + m.key);
export const GLASS = M.glass;

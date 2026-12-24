// map-assets.js - the table of everything the map editor can place (docs/features/map-editor.md). Pure data: the simulation, the page and the tests read it.
// A new asset = one row here plus its drawing in map-models.js (the test map-editor.test.ts finds a row without a drawing).
//   g: group of the palette   de / en: names   w, h: footprint in field units (unturned)   snap: true = lies on the grid of 100, turned in quarters
//   col: what it is for the simulation
//     'house'  a real house (houses.js: can be taken, shot down)      'block'  a building that stands for good, stops shots and units
//     'wall'   the same, drawn as one piece (map-models.js DRAW) instead of a base building
//     'low'    a low thing with HP: units go round it, shots pass     a kind of deco.js KINDS  scenery: driven round or flattened      null  looks only
//   boxes: [[x, y, w, h], …] for 'low' and 'wall': only these parts are in the way, the rest is open ground
//   model: a house drawn by big-houses.js / public-houses.js; fl: its storeys (floors, minFl: the storeys can be chosen between minFl and floors); top: [x, y, half w, half h] of the roof that carries the flag
import { KINDS } from './deco.js';

export const GROUPS = [
  { id: 'ground', de: 'Gelände', en: 'Ground' }, { id: 'house', de: 'Häuser', en: 'Houses' }, { id: 'base', de: 'Basis', en: 'Base' },
  { id: 'public', de: 'Öffentlich', en: 'Public' }, { id: 'plaza', de: 'Plätze', en: 'Squares' },
  { id: 'plant', de: 'Pflanzen', en: 'Plants' }, { id: 'village', de: 'Dorf', en: 'Village' }, { id: 'war', de: 'Militär', en: 'Military' }, { id: 'city', de: 'Stadt', en: 'City' },
];
/** What is painted cell by cell: layer -> its kinds. */
export const LAYERS = {
  water: { water: ['Wasser', 'Water'] },
  bridge: { wood: ['Holzbrücke', 'Wooden bridge'], stone: ['Steinbrücke', 'Stone bridge'], steel: ['Stahlbrücke', 'Steel bridge'] },
  road: { aegis: ['Asphalt', 'Asphalt'], krasny: ['Betonplatten', 'Concrete slabs'], cartel: ['Terrakotta', 'Terracotta'], dirt: ['Feldweg', 'Dirt track'], freedom: ['Bohlenweg', 'Plank road'] },
  plaza: { sand: ['Sandstein', 'Sandstone'], cobble: ['Kopfstein', 'Cobbles'], brick: ['Klinker', 'Brick'], checker: ['Schachbrett', 'Checkered'], mosaic: ['Mosaik', 'Mosaic'], lawn: ['Rasen', 'Lawn'] },
};
/** In which group of the palette a layer is, and the layers that cannot share a cell with it (painting one takes the others away). */
export const LAYER_AT = { water: 'ground', bridge: 'ground', road: 'ground', plaza: 'plaza' };
export const LAYER_NOT = { water: ['road', 'plaza'], road: ['plaza'], plaza: ['road'], bridge: [] };
export const FACS = ['aegis', 'krasny', 'cartel', 'freedom'];

const A = {}, add = (g, col, rows, more = {}) => { for (const [id, de, en, w, h = w, o = {}] of rows) A[id] = { id, g, col, de, en, w, h, ...more, ...o }; };
const houses = (id, style, de, en) => add('house', 'house', [[1, 1], [2, 1], [2, 2], [3, 2]].map(([w, h]) => [`${id}${w}${h}`, `${de} ${w}×${h}`, `${en} ${w}×${h}`, w * 100, h * 100]), { style, snap: true, floors: 3 });
houses('house', 'desert', 'Lehmhaus', 'Mud house');
houses('modern', 'modern', 'Stadthaus', 'Town house');
const model = (g, rows) => { for (const [id, de, en, w, h, fl, top, o] of rows) add(g, 'house', [[id, de, en, w, h, { model: id, fl, top, ...o }]], { style: 'model', snap: true }); };
model('house', [
  ['riad', 'Hofhaus', 'Courtyard house', 300, 300, 2, [0, 111, 100, 24], { floors: 3, minFl: 1 }], ['rowClay', 'Häuserzeile', 'Row of houses', 500, 200, 3, [-62, 35, 40, 30], { floors: 4, minFl: 2 }],
  ['terraces', 'Terrassenhaus', 'Terraced block', 400, 300, 3, [0, -95, 90, 25], { floors: 4, minFl: 2 }], ['kasbah', 'Kasbah', 'Kasbah', 400, 400, 4, [0, 0, 70, 70], { floors: 5, minFl: 3 }],
  ['clayTower', 'Lehmturmhaus', 'Clay tower house', 200, 200, 5, [35, 35, 20, 20], { floors: 6, minFl: 3 }], ['slab', 'Wohnriegel', 'Apartment block', 600, 200, 4, [-75, -40, 30, 20], { floors: 6, minFl: 3 }],
  ['courtBlock', 'Blockrand', 'City block', 500, 400, 4, [0, 157, 150, 28], { floors: 5, minFl: 3 }], ['tower', 'Wohnturm', 'Apartment tower', 200, 200, 6, [25, 40, 35, 20], { floors: 6, minFl: 4 }],
]);
model('public', [
  ['bazaar', 'Basarhalle', 'Bazaar', 500, 200, 2, [185, 0, 20, 20]], ['caravanserai', 'Karawanserei', 'Caravanserai', 400, 400, 2, [90, 150, 30, 15]], ['hammam', 'Badehaus', 'Bath house', 300, 300, 1, [80, 95, 25, 15]],
  ['library', 'Bibliothek', 'Library', 400, 300, 2, [110, -60, 25, 25]], ['townhall', 'Rathaus', 'Town hall', 400, 200, 3, [0, -30, 30, 20]], ['clockTower', 'Uhrturm', 'Clock tower', 100, 100, 5, [24, 24, 4, 4]],
  ['school', 'Schule', 'School', 400, 200, 2, [45, -15, 8, 20]], ['hospital', 'Krankenhaus', 'Hospital', 400, 300, 4, [20, -60, 20, 20]], ['police', 'Polizei', 'Police', 300, 200, 2, [20, 55, 60, 15]],
  ['fireStation', 'Feuerwache', 'Fire station', 300, 200, 2, [40, 60, 60, 15]], ['cinema', 'Kino', 'Cinema', 300, 200, 2, [100, 45, 15, 8]], ['waterTower', 'Wasserturm', 'Water tower', 100, 100, 4, [0, 0, 10, 10]],
]);
add('public', 'low', [['market', 'Marktplatz', 'Market square', 500, 400, { hp: 600, boxes: [[-145, -130, 176, 60], [145, -130, 176, 60], [-145, 130, 176, 60], [145, 130, 176, 60], [0, 0, 56, 56]] }]], { snap: true });
add('public', 'wall', [
  ['fuelStation', 'Tankstelle', 'Filling station', 300, 200, { boxes: [[-97, 30, 30, 78], [0, 30, 30, 78], [94, -39, 98, 102]] }],
  ['cityGate', 'Stadttor', 'City gate', 300, 100, { boxes: [[-108, 0, 84, 76], [108, 0, 84, 76]] }], ['cityWall', 'Stadtmauer', 'City wall', 300, 100, { boxes: [[0, 0, 300, 56]] }], ['wallTower', 'Mauerturm', 'Wall tower', 100, 100],
], { snap: true });
add('plaza', null, [['starMosaic', 'Sternmosaik', 'Star mosaic', 300, 300], ['pergola', 'Pergola', 'Pergola', 200, 100], ['sunSail', 'Sonnensegel', 'Sun sail', 200, 200]], { snap: true });
add('plaza', 'low', [
  ['bigFountain', 'Großer Brunnen', 'Large fountain', 200, 200, { hp: 900 }], ['pool', 'Wasserbecken', 'Pool', 300, 100, { hp: 700 }], ['obelisk', 'Obelisk', 'Obelisk', 100, 100, { hp: 700 }], ['statue', 'Denkmal', 'Monument', 100, 100, { hp: 700 }],
  ['colonnade', 'Säulengang', 'Colonnade', 300, 100, { hp: 1200 }], ['palmBed', 'Palmenbeet', 'Palm bed', 100, 100, { hp: 400 }], ['flowerBed', 'Blumenbeet', 'Flower bed', 200, 50, { hp: 300 }], ['podium', 'Podest', 'Podium', 200, 200, { hp: 900 }],
], { snap: true });
add('plaza', 'wall', [['archway', 'Torbogen', 'Archway', 200, 100, { boxes: [[-71, 0, 50, 60], [71, 0, 50, 60]] }]], { snap: true });
add('base', 'block', [
  ['hq', 'Hauptquartier', 'Headquarters', 500], ['front', 'Kaserne', 'Barracks', 300, 800], ['fact', 'Waffenfabrik', 'Weapons factory', 500], ['air', 'Flugplatz', 'Airfield', 700],
  ['oil', 'Ölförderung', 'Oil rig', 400], ['chip', 'Chipfabrik', 'Chip factory', 400], ['lab', 'Forschungszentrum', 'Research center', 400], ['sat', 'Satellitenstation', 'Satellite station', 400],
  ['meth', 'Drogenlabor', 'Drug lab', 400],
], { snap: true, fac: true });
// the scenery of the field: [id, de, en, width, depth, { col: kind of deco.js }]
const deco = (g, rows) => { for (const [id, de, en, kind, rad] of rows) add(g, kind, [[id, de, en, 2 * (rad ?? KINDS[kind]?.[1] ?? 20), undefined, rad ? { rad } : {}]]); }; // rad: its own radius where it differs from its kind
deco('plant', [
  ['palm', 'Palme', 'Palm', 'palm'], ['datePalm', 'Dattelpalme', 'Date palm', 'datePalm'], ['grove', 'Palmenhain', 'Palm grove', 'grove'], ['tree', 'Olivenbaum', 'Olive tree', 'tree'], ['bush', 'Busch', 'Bush', 'bush'],
  ['dryShrub', 'Dürrer Strauch', 'Dry shrub', 'plant'], ['agave', 'Agave', 'Agave', 'plant'], ['opuntia', 'Kaktus', 'Cactus', 'plant'], ['grass', 'Gras', 'Grass', null], ['rocks', 'Steine', 'Rocks', 'stones'],
  ['leafTree', 'Laubbaum', 'Leaf tree', 'tree'], ['fir', 'Tanne', 'Fir', 'tree'], ['woods', 'Wäldchen', 'Small wood', 'grove'], ['shrub', 'Strauch', 'Shrub', 'bush'], ['flowers', 'Blumen', 'Flowers', 'plant'], ['boulders', 'Felsen', 'Boulders', 'stones'],
  ['acacia', 'Akazie', 'Acacia', 'tree'], ['cypress', 'Zypresse', 'Cypress', 'tree', 12], ['bigTree', 'Alter Ölbaum', 'Old olive tree', 'tree', 24], ['deadTree', 'Kahler Baum', 'Bare tree', 'tree', 10],
  ['bushes', 'Buschgruppe', 'Bushes', 'bush', 36], ['hedgeRow', 'Buschreihe', 'Row of bushes', 'bush', 40], ['potPlants', 'Topfpflanzen', 'Potted plants', 'jar', 16],
]);
deco('village', [
  ['well', 'Brunnen', 'Well', 'well'], ['camp', 'Nomadenzelt', 'Nomad tent', 'camp'], ['tarpShelter', 'Unterstand', 'Shelter', 'tarpShelter'], ['mudWall', 'Lehmmauer', 'Mud wall', 'mudWall'], ['cart', 'Karren', 'Cart', 'cart'],
  ['jars', 'Krüge', 'Jars', 'jar'], ['sacks', 'Säcke', 'Sacks', 'sacks'], ['baskets', 'Körbe', 'Baskets', 'baskets'], ['crate', 'Kiste', 'Crate', 'crate'], ['barrel', 'Fass', 'Barrel', 'barrel'], ['lantern', 'Laterne', 'Lantern', 'lantern'],
  ['clayOven', 'Lehmofen', 'Clay oven', 'clayOven'], ['firePit', 'Feuerstelle', 'Fire pit', 'firePit'], ['clothesLine', 'Wäscheleine', 'Clothes line', 'clothesLine'], ['rugStand', 'Teppichstand', 'Rug stand', 'rugStand'],
  ['coop', 'Hühnerstall', 'Coop', 'coop'], ['trough', 'Trog', 'Trough', 'trough'], ['hayStack', 'Heuhaufen', 'Hay stack', 'hayStack'], ['signPost', 'Wegweiser', 'Sign post', 'signPost'],
  ['crateStack', 'Kistenstapel', 'Stack of crates', 'crate', 28], ['crateRow', 'Kistenreihe', 'Row of crates', 'crate', 38], ['barrels', 'Fässergruppe', 'Barrels', 'barrel', 26], ['woodFence', 'Holzzaun', 'Wooden fence', 'sandbags', 40],
]);
add('village', 'low', [['stall', 'Marktstand', 'Market stall', 60, 24]], { hp: 220 });
deco('war', [
  ['sandbags', 'Sandsäcke', 'Sandbags', 'sandbags'], ['hedgehog', 'Panzersperre', 'Tank trap', 'hedgehog'], ['carWreck', 'Autowrack', 'Car wreck', 'carWreck'], ['tyrePile', 'Reifenstapel', 'Tyre pile', 'tyrePile'],
  ['oilDrums', 'Ölfässer', 'Oil drums', 'barrel'], ['palletStack', 'Palettenstapel', 'Pallets', 'crate'], ['ammoBoxes', 'Munitionskisten', 'Ammo boxes', 'crate'], ['jerrycans', 'Kanister', 'Jerrycans', 'barrel'],
  ['floodlight', 'Flutlicht', 'Floodlight', 'lantern'], ['campTable', 'Lagetisch', 'Map table', 'trough'],
  ['bagWall', 'Sandsackwall', 'Sandbag wall', 'sandbags', 48], ['bagCorner', 'Sandsackecke', 'Sandbag corner', 'sandbags', 38], ['bagNest', 'Sandsacknest', 'Sandbag nest', 'sandbags', 50],
  ['cargo', 'Frachtkiste', 'Cargo crate', 'hedgehog', 30], ['barrelRow', 'Fassstapel', 'Barrel stack', 'barrel', 34], ['debris', 'Trümmer', 'Debris', 'stones', 36], ['fence', 'Drahtzaun', 'Wire fence', 'sandbags', 40],
]);
add('war', 'low', [['hesco', 'Schanzkörbe', 'Hesco wall', 200, 40], ['container', 'Container', 'Container', 200, 80, { hp: 1500 }], ['concreteWall', 'Betonwand', 'Concrete wall', 100, 28, { hp: 1200 }]], { hp: 900 });
deco('city', [
  ['car', 'Auto', 'Car', 'carWreck'], ['fountain', 'Springbrunnen', 'Fountain', 'well'], ['playground', 'Spielplatz', 'Playground', 'camp'], ['pavilion', 'Pavillon', 'Pavilion', 'tarpShelter'], ['hedge', 'Hecke', 'Hedge', 'mudWall'],
  ['bench', 'Bank', 'Bench', 'trough'], ['bikes', 'Fahrradständer', 'Bike rack', 'cart'], ['bin', 'Mülltonne', 'Bin', 'barrel'], ['planter', 'Pflanzkübel', 'Planter', 'jar'], ['flowerBox', 'Blumenkasten', 'Flower box', 'baskets'],
  ['trash', 'Müllsäcke', 'Trash bags', 'sacks'], ['barrier', 'Betonsperre', 'Barrier', 'sandbags'], ['grill', 'Grill', 'Grill', 'clayOven'], ['sign', 'Schild', 'Sign', 'signPost'], ['roundBale', 'Heuballen', 'Round bale', 'hayStack'],
  ['lampModern', 'Straßenlampe', 'Street lamp', 'lantern'], ['lampAegis', 'Mastleuchte', 'Mast light', 'lantern'], ['lampKrasny', 'Betonleuchte', 'Concrete lamp', 'lantern'], ['lampCartel', 'Schwarze Laterne', 'Black lantern', 'lantern'], ['lampFreedom', 'Holzlaterne', 'Wooden lantern', 'lantern'],
]);
deco('city', [['powerPole', 'Strommast', 'Power pole', 'lantern', 6], ['billboard', 'Plakatwand', 'Billboard', 'signPost', 40], ['cafe', 'Café-Tische', 'Café tables', 'trough', 40]]);
add('plaza', 'low', [['balustrade', 'Balustrade', 'Balustrade', 100, 14, { hp: 300 }]]);
add('city', 'low', [['kiosk', 'Kiosk', 'Kiosk', 60, 24]], { hp: 220 });

export const ASSETS = A;
/** Turn in degrees -> the footprint as it lies on the field: [half width, half height]. */
export function footOf(a, deg = 0) { const t = Math.round(deg / 90) & 1; return t ? [a.h / 2, a.w / 2] : [a.w / 2, a.h / 2]; }

// map-assets.js - the table of everything the map editor can place (docs/features/map-editor.md). Pure data: the simulation, the page and the tests read it.
// A new asset = one row here plus its drawing in map-models.js (the test map-editor.test.ts finds a row without a drawing).
//   g: group of the palette   de / en: names   w, h: footprint in field units (unturned)   snap: true = lies on the grid of 100, turned in quarters
//   col: what it is for the simulation
//     'house'  a real house (houses.js: can be taken, shot down)      'block'  a building that stands for good, stops shots and units
//     'wall'   the same, drawn as one piece (map-models.js DRAW) instead of a base building
//     'low'    a low thing with HP: units go round it, shots pass     a kind of deco.js KINDS  scenery: driven round or flattened      null  looks only
//   boxes: [[x, y, w, h], …] for 'low' and 'wall': only these parts are in the way, the rest is open ground
//   open: 1  a lattice: nobody walks through it, but everybody looks and shoots through it (Bene 01.01.2027)
//   model: a house drawn by big-houses.js / public-houses.js / work-houses.js; fl: its storeys (floors, minFl: the storeys can be chosen between minFl and floors); top: [x, y, half w, half h] of the roof that carries the flag
//   body: [x, y, w, h] the house takes up only this part of its place; the rest is its yard (work-houses.js YARDS): open ground that stays when the house falls
//   with: [[asset, x, y, degrees, share], …] scenery that comes with the item (cars, lamps, hedges) and counts in the rules like scenery placed by hand. share: how often it is there (the seed decides)
import { CLAY } from './maps/classic.js';
import { CLAY_ALT } from './maps/classic-alt.js';
import { CLAY_BIG } from './maps/big-city.js';
import { KINDS } from './deco.js';
import { sizeOf, PARTS, ROOF, STOREYS } from './ost/plan.js';

export const GROUPS = [
  { id: 'ground', de: 'Gelände', en: 'Ground' }, { id: 'paint', de: 'Texturen', en: 'Textures' }, { id: 'house', de: 'Häuser', en: 'Houses' }, { id: 'base', de: 'Basis', en: 'Base' },
  { id: 'public', de: 'Öffentlich', en: 'Public' }, { id: 'work', de: 'Gewerbe', en: 'Business' }, { id: 'plaza', de: 'Plätze', en: 'Squares' },
  { id: 'plant', de: 'Pflanzen', en: 'Plants' }, { id: 'village', de: 'Dorf', en: 'Village' }, { id: 'war', de: 'Militär', en: 'Military' }, { id: 'city', de: 'Stadt', en: 'City' }, { id: 'east', de: 'Vostokgorod', en: 'Vostokgorod' },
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
// the eastern town (orient-houses.js): public buildings and offices, then shops. The flag stands behind the middle of the roof
const orient = (g, rows) => model(g, rows.map(([id, de, en, w, h, fl, o]) => [id, de, en, w, h, fl, w === 100 ? [0, 0, 8, 8] : [0, -Math.round(h * 0.2), 20, 14], o]));
orient('public', [
  ['courthouse', 'Gericht', 'Courthouse', 400, 300, 2], ['postOffice', 'Postamt', 'Post office', 300, 200, 2],
  ['ministry', 'Bürgeramt', 'Registry office', 400, 200, 3, { floors: 4, minFl: 2 }], ['embassy', 'Botschaft', 'Embassy', 400, 300, 2], ['customs', 'Zollamt', 'Customs post', 300, 200, 1], ['clinic', 'Poliklinik', 'Clinic', 300, 200, 2],
  ['museum', 'Museum', 'Museum', 400, 300, 2], ['radioStation', 'Rundfunkhaus', 'Broadcasting house', 300, 200, 3],
]);
orient('work', [
  ['shishaBar', 'Shishabar', 'Shisha bar', 200, 200, 2], ['teaHouse', 'Teehaus', 'Tea house', 200, 200, 2], ['grillHouse', 'Grillrestaurant', 'Grill restaurant', 300, 200, 2], ['bakery', 'Bäckerei', 'Bakery', 200, 200, 2],
  ['spiceShop', 'Gewürzladen', 'Spice shop', 200, 200, 2], ['carpetShop', 'Teppichhändler', 'Carpet dealer', 200, 200, 2], ['goldsmith', 'Goldschmiede', 'Goldsmith', 200, 100, 2], ['pharmacy', 'Apotheke', 'Pharmacy', 200, 100, 2],
  ['barber', 'Barbier', 'Barber', 200, 100, 2], ['phoneShop', 'Handyladen', 'Phone shop', 200, 100, 2], ['shopRow', 'Ladenzeile', 'Row of shops', 400, 100, 2], ['bank', 'Bank', 'Bank', 300, 200, 2],
  ['garage', 'Autowerkstatt', 'Car workshop', 300, 200, 1], ['hotel', 'Hotel', 'Hotel', 300, 200, 4, { floors: 5, minFl: 3 }],
]);
/** A parking bay: wide and deep, in field units (the lines: work-houses.js). A row of n bays from x0 on; deg: where the noses point. */
export const BAY = { w: 40, d: 76 };
const cars = (x0, n, y, deg, share) => Array.from({ length: n }, (_, i) => ['car', x0 + BAY.w * (i + 0.5), y, deg, share]);
model('house', [ // small homes. The flag of a pitched roof stands on its ridge
  ['cottage', 'Einfamilienhaus', 'Family home', 100, 100, 2, [0, 0, 20, 2], { floors: 3, minFl: 2 }], ['bungalow', 'Bungalow', 'Bungalow', 200, 100, 1, [-40, 8, 30, 14]], ['semi', 'Doppelhaus', 'Semi-detached house', 200, 100, 2, [0, -2, 40, 2], { floors: 3, minFl: 2 }],
  ['rowHomes', 'Reihenhäuser', 'Terraced houses', 300, 100, 2, [36, -2, 16, 2], { floors: 3, minFl: 2 }],
  ['gardenHome', 'Haus mit Garten', 'House with garden', 200, 200, 2, [-24, -2, 40, 2], { floors: 3, minFl: 2, body: [0, -50, 200, 100], with: [['tree', -72, 62, 0], ['flowers', 34, 72, 0], ['hedge', 94, 34, 90], ['hedge', 94, 78, 90], ['hedge', -94, 34, 90], ['hedge', -94, 78, 90], ['hedge', 66, 95, 0], ['hedge', -86, 95, 0]] }],
]);
model('work', [
  ['supermarket', 'Supermarkt mit Parkplatz', 'Supermarket with car park', 500, 600, 1, [-150, 60, 40, 20], { body: [0, -150, 500, 300], with: [...cars(-240, 4, 78, 270, 0.7), ['trolleys', -60, 78, 90], ...cars(40, 5, 78, 270, 0.7), ...cars(-240, 4, 246, 90, 0.55), ...cars(80, 4, 246, 90, 0.55), ['lampModern', -158, 293, 0], ['lampModern', 158, 293, 0], ['leafTree', -240, 293, 0], ['leafTree', 240, 293, 0]] }],
  ['sawHall', 'Backstein-Fabrik', 'Brick factory', 400, 300, 2, [-165, 96, 20, 20]], ['factory', 'Fabrikhalle', 'Factory hall', 500, 300, 2, [-196, 90, 24, 24]], ['foundry', 'Gießerei', 'Foundry', 400, 400, 3, [-24, -24, 18, 90]],
  ['logistics', 'Logistikhalle', 'Logistics hall', 500, 400, 2, [120, 40, 40, 20], { body: [0, -50, 500, 300], with: [['palletStack', 214, 128, 10], ['palletStack', 186, 122, 100], ['oilDrums', 226, 168, 0], ['lampModern', 170, 190, 0]] }],
  ['store', 'Altes Lagerhaus', 'Old warehouse', 300, 200, 4, [80, -10, 24, 24], { floors: 5, minFl: 2 }], ['tinStore', 'Wellblech-Lager', 'Tin warehouse', 200, 200, 1, [-50, -4, 4, 50]],
]);
add('work', null, [['parking', 'Parkplatz', 'Car park', 300, 300, { with: [...cars(-140, 7, -102, 270, 0.6), ...cars(-140, 7, 102, 90, 0.6)] }]], { snap: true });
add('public', 'low', [['market', 'Marktplatz', 'Market square', 500, 400, { hp: 600, boxes: [[-145, -130, 176, 60], [145, -130, 176, 60], [-145, 130, 176, 60], [145, 130, 176, 60], [0, 0, 56, 56]] }]], { snap: true });
add('public', 'wall', [
  ['fuelStation', 'Tankstelle', 'Filling station', 300, 200, { boxes: [[-97, 30, 30, 78], [0, 30, 30, 78], [94, -39, 98, 102]] }],
  ['radioMast', 'Funkmast', 'Radio mast', 100, 100, { boxes: [[0, 0, 70, 70]], open: 1 }],
  ['cityGate', 'Stadttor', 'City gate', 300, 100, { boxes: [[-108, 0, 84, 76], [108, 0, 84, 76]] }], ['cityWall', 'Stadtmauer', 'City wall', 300, 100, { boxes: [[0, 0, 300, 56]] }], ['wallTower', 'Mauerturm', 'Wall tower', 100, 100],
], { snap: true });
// the great radio tower (docs/features/grosser-funkturm.md): one a map at the most (`one`); in a match whoever holds it sees a great circle round it, four fifths of the field (`tower`, outpost.js towerSight)
add('public', 'wall', [['bigMast', 'Großer Funkturm', 'Great radio tower', 300, 300, { boxes: [[0, 0, 210, 210]], one: 1, tower: 1, open: 1 }]], { snap: true });
add('plant', null, [['cropField', 'Acker', 'Field', 400, 300]], { snap: true });
// ways up a slope for men (map-height.js STEP, docs/features/gelaende-hoehen.md): where one lies, a cliff lets infantry through; `step`: which pace
add('ground', null, [['stairs', 'Treppe', 'Stairs', 100, 200, { step: 'stairs' }], ['ladder', 'Leiter', 'Ladder', 100, 100, { step: 'ladder' }]]);
add('plaza', null, [['starMosaic', 'Sternmosaik', 'Star mosaic', 300, 300], ['pergola', 'Pergola', 'Pergola', 200, 100], ['sunSail', 'Sonnensegel', 'Sun sail', 200, 200]], { snap: true });
add('plaza', 'low', [
  ['bigFountain', 'Großer Brunnen', 'Large fountain', 200, 200, { hp: 900 }], ['pool', 'Wasserbecken', 'Pool', 300, 100, { hp: 700 }], ['obelisk', 'Obelisk', 'Obelisk', 100, 100, { hp: 700 }], ['statue', 'Denkmal', 'Monument', 100, 100, { hp: 700 }],
  ['colonnade', 'Säulengang', 'Colonnade', 300, 100, { hp: 1200 }], ['palmBed', 'Palmenbeet', 'Palm bed', 100, 100, { hp: 400 }], ['flowerBed', 'Blumenbeet', 'Flower bed', 200, 50, { hp: 300 }], ['podium', 'Podest', 'Podium', 200, 200, { hp: 900 }],
], { snap: true });
add('plaza', 'wall', [['archway', 'Torbogen', 'Archway', 200, 100, { boxes: [[-71, 0, 50, 60], [71, 0, 50, 60]] }], ['sabreGate', 'Säbeltor', 'Gate of sabres', 600, 100, { boxes: [[-250, 0, 96, 92], [250, 0, 96, 92]] }]], { snap: true });
// the citadel and its statues (monument-models.js): all rulers are invented
model('public', [['paloma', 'Café La Paloma', 'Café La Paloma', 500, 300, 1, [-60, -40, 60, 30]]]); A.paloma.boon = 'cafe'; // whoever holds it earns (boons.js, Bene 02.01.2027)
model('public', [['citadel', 'Große Zitadelle', 'Great citadel', 1200, 1000, 6, [250, 276, 60, 30]]]); A.citadel.boon = 'citadel'; // whoever holds it: boons.js
add('plaza', 'low', [
  ['statueMarshal', 'Statue: Marschall', 'Statue: marshal', 200, 200, { hp: 2400 }], ['statueRebel', 'Statue: Revolutionär', 'Statue: revolutionary', 200, 200, { hp: 2400 }], ['statueEmir', 'Statue: Emir', 'Statue: emir', 200, 200, { hp: 2400 }],
  ['statueLeader', 'Statue: Präsident', 'Statue: president', 200, 200, { hp: 2400 }], ['statueRider', 'Reiterstandbild', 'Equestrian statue', 300, 200, { hp: 3000 }],
], { snap: true });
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
  ['cargo', 'Frachtkiste', 'Cargo crate', 'hedgehog', 30], ['barrelRow', 'Fassstapel', 'Barrel stack', 'barrel', 34], ['debris', 'Trümmer', 'Debris', 'stones', 36],
]);
add('war', 'low', [['fence', 'Drahtzaun', 'Wire fence', 100, 20]], { snap: true, hp: 600 }); // nobody walks through it, shots pass (Bene 26.12.2026)
add('war', 'low', [['hesco', 'Schanzkörbe', 'Hesco wall', 200, 40], ['container', 'Container', 'Container', 200, 80, { hp: 1500 }], ['concreteWall', 'Betonwand', 'Concrete wall', 100, 28, { hp: 1200 }]], { hp: 900 });
deco('city', [
  ['car', 'Auto', 'Car', 'carWreck'], ['fountain', 'Springbrunnen', 'Fountain', 'well'], ['playground', 'Spielplatz', 'Playground', 'camp'], ['pavilion', 'Pavillon', 'Pavilion', 'tarpShelter'], ['hedge', 'Hecke', 'Hedge', 'mudWall'],
  ['bench', 'Bank', 'Bench', 'trough'], ['bikes', 'Fahrradständer', 'Bike rack', 'cart'], ['bin', 'Mülltonne', 'Bin', 'barrel'], ['planter', 'Pflanzkübel', 'Planter', 'jar'], ['flowerBox', 'Blumenkasten', 'Flower box', 'baskets'],
  ['trash', 'Müllsäcke', 'Trash bags', 'sacks'], ['barrier', 'Betonsperre', 'Barrier', 'sandbags'], ['grill', 'Grill', 'Grill', 'clayOven'], ['sign', 'Schild', 'Sign', 'signPost'], ['roundBale', 'Heuballen', 'Round bale', 'hayStack'],
  ['lampModern', 'Straßenlampe', 'Street lamp', 'lantern'], ['lampAegis', 'Mastleuchte', 'Mast light', 'lantern'], ['lampKrasny', 'Betonleuchte', 'Concrete lamp', 'lantern'], ['lampCartel', 'Schwarze Laterne', 'Black lantern', 'lantern'], ['lampFreedom', 'Holzlaterne', 'Wooden lantern', 'lantern'],
]);
deco('work', [['trolleys', 'Einkaufswagen', 'Shopping trolleys', 'cart', 30]]);
deco('city', [['powerPole', 'Strommast', 'Power pole', 'lantern', 6], ['billboard', 'Plakatwand', 'Billboard', 'signPost', 40], ['cafe', 'Café-Tische', 'Café tables', 'trough', 40]]);
add('plant', null, [['waterfall', 'Wasserfall', 'Waterfall', 200, 200]], { fall: 1, old: 1 }); // `fall`: built from the slope it stands on (waterfall.js), nobody bumps into it; not in the palette: it needs a slope that ends in water
add('plaza', 'low', [['balustrade', 'Balustrade', 'Balustrade', 100, 14, { hp: 300 }]]);
add('city', 'low', [['kiosk', 'Kiosk', 'Kiosk', 60, 24]], { hp: 220 });

// the houses of the town of Classic (maps/classic.js), each in its own size. `old`: not in the palette, they only come with that map. 8 = twice HOUSE_GAP (map-data.js)
for (const [id, w, h] of [...CLAY, ...CLAY_ALT, ...CLAY_BIG]) add('house', 'house', [[id, 'Lehmhaus', 'Mud house', w + 8, h + 8]], { style: 'desert', snap: true, floors: 3, old: 1 });
// ---- the town of the map Vostokgorod (ost/plan.js, ost/build.js; docs/features/map-editor.md "Vostokgorod"): its houses, the buildings one takes there, its cars, trees and street
// furniture, in their real size (EAST_M field units a metre, as on that map). `east`: what the picture builds (east-assets.js). A building: { kind, o: the options of its drawing,
// parts: its rectangles on the ground [x, y, w, h] in field units round the middle of the item, the first is the house itself }.
export const EAST_M = 34;
const eastHouse = (rows) => { for (const [id, de, en, kind, o = {}, more = {}] of rows) {
  const [L, D] = sizeOf({ kind, o }), raw = (PARTS[kind] ?? [[0, 0, L, D]]).map((p) => p.map((v) => v * EAST_M));
  const x0 = Math.min(...raw.map(([x, , w]) => x - w / 2)), x1 = Math.max(...raw.map(([x, , w]) => x + w / 2)), y0 = Math.min(...raw.map(([, y, , h]) => y - h / 2)), y1 = Math.max(...raw.map(([, y, , h]) => y + h / 2));
  const up = (v) => Math.ceil((v + 8) / 100) * 100, cx = Math.round((x0 + x1) / 2), cy = Math.round((y0 + y1) / 2); // 8: a lane stays between two of them, as round every house (HOUSE_GAP)
  A[id] = { id, g: 'east', col: 'house', de, en, w: up(x1 - x0), h: up(y1 - y0), style: 'east', snap: true, fl: STOREYS[kind], roofZ: Math.round(ROOF[kind] * EAST_M), east: { kind, o, parts: raw.map(([x, y, w, h]) => [Math.round(x - cx), Math.round(y - cy), Math.round(w), Math.round(h)]) }, ...more };
} };
eastHouse([ // homes: taken like every house
  ['eastK5', 'Plattenbau, 5 Etagen', 'Panel block, 5 storeys', 'k5', { sections: 4, look: 'panel' }, { home: 1 }], ['eastK5s', 'Plattenbau, 5 Etagen, kurz', 'Panel block, 5 storeys, short', 'k5', { sections: 2, look: 'panel' }, { home: 1 }],
  ['eastK5brick', 'Ziegelblock, 5 Etagen', 'Brick block, 5 storeys', 'k5', { sections: 3, look: 'brick', roof: 'pitch' }, { home: 1 }], ['eastK5mural', 'Ziegelblock mit Wandbild', 'Brick block with mural', 'k5', { sections: 4, look: 'brick', mural: true }, { home: 1 }],
  ['eastK5plaster', 'Putzbau, 5 Etagen', 'Plaster block, 5 storeys', 'k5', { sections: 3, look: 'plaster' }, { home: 1 }],
  ['eastP9', 'Plattenbau, 9 Etagen', 'Panel slab, 9 storeys', 'p9', { sections: 5 }, { home: 1 }], ['eastP9s', 'Plattenbau, 9 Etagen, kurz', 'Panel slab, 9 storeys, short', 'p9', { sections: 3 }, { home: 1 }],
  ['eastTower', 'Wohnhochhaus, 16 Etagen', 'Tower block, 16 storeys', 'tower', {}, { home: 1 }],
  ['eastOld', 'Altbau, 2 Etagen', 'Old house, 2 storeys', 'old', { len: 28 }, { home: 1 }], ['eastOldL', 'Altbau, 2 Etagen, lang', 'Old house, 2 storeys, long', 'old', { len: 35 }, { home: 1 }],
]);
eastHouse([ // what gives its holder something there (boons.js) gives it here too; zone: its worth in points (houses.js houseValue)
  ['eastHospital', 'Krankenhaus', 'Hospital', 'hospital', {}, { boon: 'hospital' }], ['eastSchool', 'Schule', 'School', 'school', {}, { boon: 'school' }], ['eastShop', 'Kaufhaus', 'Department store', 'shop', {}, { boon: 'shop' }],
  ['eastFactory', 'Fabrik', 'Factory', 'factory', {}, { boon: 'factory', zone: 'industry' }], ['eastBoiler', 'Kesselhaus', 'Boiler house', 'boiler', {}, { boon: 'boiler', zone: 'industry' }],
  ['eastGarages', 'Garagenreihe', 'Row of garages', 'garage', { n: 12 }, { boon: 'garage' }], ['eastSub', 'Trafohaus', 'Transformer house', 'sub', {}, { boon: 'sub' }],
]);
eastHouse([ // `old`: not in the palette, the lengths and fronts only the copy of that map needs (tools/map-vostokgorod.mjs)
  ['eastK5brick4', 'Ziegelblock, 5 Etagen', 'Brick block, 5 storeys', 'k5', { sections: 4, look: 'brick', roof: 'pitch' }, { home: 1, old: 1 }], ['eastK5plaster4', 'Putzbau, 5 Etagen', 'Plaster block, 5 storeys', 'k5', { sections: 4, look: 'plaster' }, { home: 1, old: 1 }],
  ['eastK5p3', 'Plattenbau, 5 Etagen', 'Panel block, 5 storeys', 'k5', { sections: 3, look: 'panel' }, { home: 1, old: 1 }], ['eastP9m', 'Plattenbau, 9 Etagen', 'Panel slab, 9 storeys', 'p9', { sections: 4 }, { home: 1, old: 1 }],
  ['eastP9l', 'Plattenbau, 9 Etagen, lang', 'Panel slab, 9 storeys, long', 'p9', { sections: 6 }, { home: 1, old: 1 }], ['eastOldS', 'Altbau, 2 Etagen, kurz', 'Old house, 2 storeys, short', 'old', { len: 24.5 }, { home: 1, old: 1 }],
  ['eastGarages16', 'Garagenreihe', 'Row of garages', 'garage', { n: 16 }, { boon: 'garage', old: 1 }], ['eastGarages14', 'Garagenreihe', 'Row of garages', 'garage', { n: 14 }, { boon: 'garage', old: 1 }], ['eastGarages9', 'Garagenreihe', 'Row of garages', 'garage', { n: 9 }, { boon: 'garage', old: 1 }],
]);
// vehicles: nobody walks or drives through one, shots pass (as a container); [id, de, en, length, width, type of ost/cars.js, state]
for (const [id, de, en, w, h, type, state = 'ok'] of [
  ['eastSedan', 'Limousine', 'Saloon', 140, 56, 'sedan'], ['eastWagon', 'Kombi', 'Estate car', 140, 56, 'wagon'], ['eastMini', 'Kleinwagen', 'Small car', 122, 52, 'mini'], ['eastHatch', 'Schrägheck', 'Hatchback', 160, 58, 'hatch'],
  ['eastVan', 'Kleinbus', 'Minibus', 148, 66, 'van'], ['eastTruck', 'Pritschenlaster', 'Flatbed lorry', 228, 84, 'truck'],
  ['eastCarFlat', 'Auto mit Plattfuß', 'Car with flat tyres', 140, 56, 'sedan', 'flat'], ['eastCarBlocks', 'Aufgebocktes Auto', 'Car on blocks', 140, 56, 'sedan', 'blocks'], ['eastCarBurnt', 'Ausgebranntes Auto', 'Burnt-out car', 140, 56, 'sedan', 'burnt'],
  ['eastTruckBurnt', 'Ausgebrannter Laster', 'Burnt-out lorry', 228, 84, 'truck', 'burnt'],
]) A[id] = { id, g: 'east', col: 'low', de, en, w, h, hp: type === 'truck' ? 1500 : 600, east: { car: type, state } };
// trees and street furniture: [id, de, en, kind of deco.js, radius, what east-assets.js draws]
for (const [id, de, en, col, rad, draw] of [
  ['eastPoplar', 'Pappel', 'Poplar', 'tree', 14, 'poplar'], ['eastBirch', 'Birke', 'Birch', 'tree', 10, 'birch'], ['eastLinden', 'Linde', 'Linden', 'tree', 14, 'linden'], ['eastSapling', 'Jungbaum', 'Sapling', 'bush', 8, 'sapling'],
  ['eastDeadTree', 'Toter Baum', 'Dead tree', 'tree', 14, 'dead'], ['eastBush', 'Gebüsch', 'Bushes', 'bush', 30, 'bush'],
  ['eastLamp', 'Peitschenlampe', 'Street lamp', 'lantern', 8, 'lamp'], ['eastBench', 'Parkbank', 'Park bench', 'trough', 26, 'bench'], ['eastKiosk', 'Kiosk', 'Kiosk', 'well', 50, 'kiosk'],
  ['eastBusStop', 'Bushaltestelle', 'Bus stop', 'tarpShelter', 60, 'busStop'], ['eastBins', 'Müllplatz', 'Bin shelter', 'crate', 50, 'bins'], ['eastPlayground', 'Spielplatz', 'Playground', 'camp', 90, 'playground'],
  ['eastColumn', 'Litfaßsäule', 'Advertising column', 'well', 28, 'column'], ['eastHydrant', 'Hydrant', 'Hydrant', 'lantern', 6, 'hydrant'], ['eastContainer', 'Seecontainer', 'Shipping container', 'hedgehog', 60, 'container'],
  ['eastDrums', 'Fässer', 'Drums', 'barrel', 40, 'drums'], ['eastCrates', 'Kisten', 'Crates', 'crate', 40, 'crates'], ['eastBlocks', 'Betonblöcke', 'Concrete blocks', 'sandbags', 44, 'blocks'], ['eastRubble', 'Schutt', 'Rubble', 'stones', 40, 'rubble'],
]) A[id] = { id, g: 'east', col, de, en, w: 2 * rad, h: 2 * rad, rad, east: { draw } };
export const ASSETS = A;
/** Turn in degrees -> the footprint as it lies on the field: [half width, half height]. */
export function footOf(a, deg = 0) {
  if (deg % 90 === 0) { const t = Math.round(deg / 90) & 1; return t ? [a.h / 2, a.w / 2] : [a.w / 2, a.h / 2]; }
  const r = (deg * Math.PI) / 180, c = Math.abs(Math.cos(r)), s = Math.abs(Math.sin(r)); // turned freely: the box along the axes round it
  return [(a.w * c + a.h * s) / 2, (a.w * s + a.h * c) / 2];
}
/** A turn in degrees -> [the quarter the thing is drawn in (0, 90, 180, 270), the rest it is turned on from there (-45 .. 45)]. */
export function quarterOf(deg) { const q = Math.round(deg / 90); return [(((q % 4) + 4) % 4) * 90, deg - q * 90]; }

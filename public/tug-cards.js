// tug-cards.js - numbers and card lists of the mode "Tauziehen" (docs/packages/tauziehen.md, tauziehen/preise.md). Pure data, no imports.
export const TUG = {
  w: 4000, ch: 1400, // the lane: wide enough for several waves side by side
  hqX: 120, hqHp: 36_000, // the head quarters: distance from the own end, hit points
  // every 0.5 s a row of cards leaves the house, one per lane across the width; a big order goes in at most `rows` rows, further cards of a row stand `deep` behind (AI's choice)
  door: { x: 90, y: [0, -130, 130, -260, 260, -390, 390, -520, 520], ticks: 30, rows: 12, deep: 40 },
  pair: [[0, 0], [-30, 26]], // where the two men of a card stand (x forward, y sideways)
  men: { rek: 2, snp: 2, snk: 2, rsn: 2, fco: 2 },
  start: 72, income: 2, workerIncome: 0.5, payTicks: 12, // a worker of level n brings workerIncome * 2^(n-1) per second
  workerPrice: 36, maxWorkers: 6,
  workerUp: [0, 0, 70, 180, 420], // price to bring one worker to level 2, 3, 4; the highest level is the unlocked tier
  alive: { med: 2, bik: 4 }, // at most so many of a side alive: these cannot hurt a house and would pile up (AI's choice)
  stop: 150, // who never crosses the last line (the medical truck, the biker) waits so far before the enemy house
  price: [0, 24, 80, 220, 700], // by tier; nothing else limits the order or the field
  refund: 0.3,
  tierPrice: [0, 0, 120, 350, 900], fortPrice: 60, takt: 1200, // tierPrice: by the tier that is unlocked
  overtime: 12 * 60 * 60, drain: 0.01, // from 12:00 both houses lose 1 % of their hit points per second
  roofZ: 71, // the roof of the head quarters (tug-scene.js): u.rz of the emplacements, only drawn
  levelPay: { easy: 0.7, medium: 1, hard: 1.3 }, // what the computer earns against the player
  // the fire trench: one per side in its own half, a tank behind the lane feeds it; ignited by its owner, it burns the enemy's ground units in the strip
  trench: { x: [1300, 2700], half: 240, y0: 150, y1: 1250, tankY: 40, first: 60 * 60, cool: 75 * 60, burn: 4 * 60, every: 30, damage: 45 }, // x: side 0, side 1 (mirrored)
  forts: { mg: { x: 10, y: -34 }, pak: { x: 22, y: 0 }, mor: { x: -12, y: 34 } }, // their places on the house, x towards the enemy (AI's choice)
  // the fortifications on the house (tug-keep.js, only b.tug.v2); by stage 1..4; tierNeed: the unit tier it asks for
  keep: {
    price: [0, 80, 200, 450, 1100], tierNeed: [0, 1, 1, 2, 3], build: 8 * 60, dmg: 1.2,
    hp: { base: 3000, wall: [0, 0, 6000, 9000, 15000], guns: [0, 0, 0, 2200, 3000], spark: [0, 0, 0, 3000, 4500] }, // added to the house (36,000)
    repair: { quiet: 5 * 60, rate: [0, 0, 30, 75, 75] }, // wall: per second, after so long without a hit
    towers: { n: 2, dps: 40, range: 700 }, seal: { ticks: 8 * 60, cool: 90 * 60 },
    guns: { dmg: [0, 1.2, 1.6, 2.2, 2.2], range: 1100 },
    salvo: { every: 12 * 60, delay: 60, range: 1400, radius: 150, spread: 90, damage: 250 },
    mast: { range: 900, factor: 0.75 }, pay: 1.5, // spark from stage 3: money per second on top (before the pay of the match)
    arc: { every: 6 * 60, damage: 100, n: 5, range: 850 },
    coil: { every: 8 * 60, damage: 220, n: 12, range: 1100, hold: 90 },
  },
  // the wall breaker: from stage `need` of the enemy house; it drives up to `range` and shoots only at the house
  breaker: { price: 260, need: 2, range: 1200, every: 5 * 60, damage: 1000, stun: 2 * 60, immune: 3 * 60, alive: 2, again: 30 * 60 },
  // test system only (b.tug.v2), read through tugRules: a lane twice as long (the fire trenches move with it), a delivery every 15 s and a third more money
  // per second (base and workers), so that several waves are on the field at once
  v2: { w: 8000, takt: 15 * 60, pay: 4 / 3, trenchX: [2600, 5400] },
};
/** The numbers of a match: the old rules (live, tutorial) or the new ones (b.tug.v2). */
export const tugRules = (v2) => (v2 ? { ...TUG, ...TUG.v2, trench: { ...TUG.trench, x: TUG.v2.trenchX } } : TUG);
const tiers = [
  'uzi ak gue rek gl flame rpg mol bik',
  'snp snk rsn fco eli jav rkt tgr hmr gur tec nar sic med',
  'kol zar shm plz apc bab dro hal dhe btr pkr mini vos',
  'mas lob vol dar',
];
/** Every unit that can be chosen -> its tier. */
export const TUG_TIER = Object.fromEntries(tiers.flatMap((list, i) => list.split(' ').map((k) => [k, i + 1])));
export const TUG_SLOTS = [0, 5, 3, 2, 1]; // cards per tier in a loadout
export const TUG_LOADOUT = ['uzi', 'ak', 'gl', 'rpg', 'flame', 'snp', 'rkt', 'tgr', 'kol', 'dro', 'mas'];
/** What a card is good against (at most two words on the card; AI's choice). Cards without an entry are all-rounders or helpers. */
export const TUG_TAGS = Object.fromEntries(Object.entries({
  armor: 'rpg jav rkt kol zar shm plz mas vol dar',
  air: 'jav rkt tgr hmr apc mini dar mg',
  group: 'uzi gl flame mol bik tgr hmr apc mini dro hal dhe lob vol mg mor',
}).flatMap(([tag, list]) => list.split(' ').map((k) => [k, tag])).reduce((m, [k, tag]) => m.set(k, [...(m.get(k) ?? []), tag]), new Map()));
TUG_TAGS.pak = ['armor'];
/** Exactly 11 different units, 5/3/2/1 over the four tiers. */
export const loadoutOk = (list) => Array.isArray(list) && list.length === 11 && new Set(list).size === 11 && list.every((k) => Object.hasOwn(TUG_TIER, k))
  && [1, 2, 3, 4].every((t) => list.filter((k) => TUG_TIER[k] === t).length === TUG_SLOTS[t]);

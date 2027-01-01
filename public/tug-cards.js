// tug-cards.js - numbers and card lists of the mode "Tauziehen" (docs/packages/tauziehen.md, tauziehen/preise.md). Pure data, no imports.
export const TUG_CH = 1400; // the width of the old lane; the rules read it from here or from b.ch
export const TUG = {
  w: 4000, ch: TUG_CH, // the lane: wide enough for several waves side by side
  hqX: 120, hqHp: 100_000, // the head quarters: distance from the own end, hit points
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
    hp: { base: 8300, wall: [0, 0, 16700, 25000, 41700], guns: [0, 0, 0, 6100, 8300], spark: [0, 0, 0, 8300, 12500] }, // added to the house (TUG.hqHp)
    repair: { quiet: 5 * 60, rate: [0, 0, 83, 208, 208] }, // wall: per second, after so long without a hit
    towers: { n: 2, dps: 40, range: 700 }, seal: { ticks: 8 * 60, cool: 90 * 60 },
    guns: { dmg: [0, 1.2, 1.6, 2.2, 2.2], range: 1100 },
    salvo: { every: 12 * 60, delay: 60, range: 1400, radius: 150, spread: 90, damage: 250 },
    mast: { range: 900, factor: 0.75 }, pay: 1.5, // spark from stage 3: money per second on top (before the pay of the match)
    arc: { every: 6 * 60, damage: 100, n: 5, range: 850 },
    coil: { every: 8 * 60, damage: 220, n: 12, range: 1100, hold: 90 },
  },
  // the wall breaker: from stage `need` of the enemy house; it drives up to `range` and shoots only at the house
  breaker: { price: 260, need: 2, range: 1200, every: 5 * 60, damage: 2800, stun: 2 * 60, immune: 3 * 60, alive: 2, again: 30 * 60 },
  // test system only (b.tug.v2), read through tugRules: a lane twice as long (the fire trenches move with it), a delivery every 15 s and a third more money
  // per second (base and workers), so that several waves are on the field at once
  v2: {
    rules: 2, // the state of these rules, stored with saved matches: raise it when an order log would play differently
    // the crate in the middle: held by ground units of one side alone for `take` ticks within `radius`; gone after `life` without a winner,
    // shown for `stay` after one, the next one `again` after it is gone; `y`: share of the width it can land in; `money`: when nothing is ordered
    crate: { first: 2 * 60 * 60, again: 90 * 60, radius: 400, take: 6 * 60, life: 30 * 60, stay: 3 * 60, money: 150, y: [0.2, 0.8] },
    hold: { max: 2 }, // saved deliveries; the next one goes out together with them
    // the assault: `weight` by the tier of a destroyed unit (a card of two men counts half per man); the bar asks for `full` points and `full` more
    // after every assault of that side, as the fight grows during a match (about 2 to 3 minutes of fighting per assault)
    rush: { ticks: 8 * 60, factor: 1.5, full: 75, weight: [0, 1, 3, 7, 18] },
    // the price of each card: a little dearer or cheaper than its tier, by what it can (cards not named keep the price of the tier)
    cardPrice: {
      uzi: 24, ak: 26, gue: 28, rek: 22, gl: 32, flame: 27, rpg: 34, mol: 23, bik: 30, spr: 20, bku: 29, nin: 36,
      snp: 95, snk: 105, rsn: 70, fco: 100, eli: 88, jav: 110, rkt: 100, tgr: 72, hmr: 76, gur: 66, tec: 74, nar: 68, sic: 62, med: 82,
      kol: 230, zar: 260, shm: 215, plz: 270, apc: 190, bab: 250, dro: 185, hal: 200, dhe: 170, btr: 235, pkr: 245, mini: 195, vos: 265,
      mas: 760, lob: 560, vol: 820, dar: 690,
    },
    workerPrice: 120, workerUp: [0, 0, 220, 550, 1200], tierPrice: [0, 0, 280, 380, 1200],
    w: 10400, ch: 2280, takt: 15 * 60, first: 5 * 60, start: 120, pay: 2.5, trenchX: [2600, 7800],
    // the income runs up: a factor on all of it, from `from` at the start evenly to 1 after `ticks`
    ramp: { from: 0.45, ticks: 4 * 60 * 60 },
    // a bought unit leaves the field after `factor` times its way over the whole lane, at least `min` ticks; houses, fortifications and workers stay
    life: { factor: 1.2, min: 40 * 60 },
    // two lighter lines between minefield and middle, measured from the own end: barbed wire slows ground units of both sides while it is up (`half` to both sides of `at`,
    // `factor` of the step), behind it sandbag posts with a weak MG (`y`: share of the width; can be destroyed)
    wire: { at: 4500, half: 100, factor: 0.5, cool: 30 * 60 }, nest: { at: 3900, y: [0.3, 0.7], hp: 250, dmg: 0.2, range: 550 },
    // the two other traps of a side, measured from its end of the lane: a minefield near the middle that goes off by itself and is laid again,
    // and a dam in front of the house that its owner breaks once a match; the wave throws the enemy's ground units back
    mineField: { at: 3300, half: 185, damage: 150, reload: 40 * 60 }, damBreak: { at: 1100, back: 280, damage: 400, push: 350 } },
};
/** The points of the new rules (shown only). A kill is worth `per` points per $ of one unit of the card (a simple foot soldier: about 100), times a factor of the
 *  place where it fell, seen from the shooter: 1 up to the middle of the lane, then evenly up to `top` at the last line before the enemy house (TUG.stop); both rounded. A run of kills multiplies on top (1 + its combo stage). */
export const TUG_SCORE = { per: 4, top: 3, round: 10 };
/** The numbers of a match: the old rules (live, tutorial) or the new ones (b.tug.v2). */
export const tugRules = (v2) => (v2 ? { ...TUG, ...TUG.v2, trench: { ...TUG.trench, x: TUG.v2.trenchX, y1: TUG.v2.ch - TUG.trench.y0 } } : TUG);
const tiers = [
  'uzi ak gue rek gl flame rpg mol bik spr bku nin',
  'snp snk rsn fco eli jav rkt tgr hmr gur tec nar sic med',
  'kol zar shm plz apc bab dro hal dhe btr pkr mini vos',
  'mas lob vol dar',
];
/** Every unit that can be chosen -> its tier. */
export const TUG_TIER = Object.fromEntries(tiers.flatMap((list, i) => list.split(' ').map((k) => [k, i + 1])));
export const TUG_SLOTS = [0, 5, 3, 2, 1]; // cards per tier in a loadout
export const TUG_LOADOUT = ['uzi', 'ak', 'gl', 'rpg', 'flame', 'snp', 'rkt', 'tgr', 'kol', 'dro', 'mas'];
/** Cards that exist only on the test system (draft): never in the old choice of eleven. */
export const TUG_NEW = ['spr', 'bku', 'nin'];
/** Levels of a card in a match (test system): price of stage 2 and 3 as a factor on the card price of its tier, and what one stage adds to health and damage. */
export const TUG_LVL = { max: 3, price: [3, 6], boost: 0.25 };
export const lvlFactor = (lv) => 1 + TUG_LVL.boost * ((lv ?? 1) - 1);
/** The price of stage `lv` (2 or 3) of a card. */
/** What a card costs (the draft and the bar show it). */
export const tugCardPrice = (v2, key) => (v2 ? TUG.v2.cardPrice[key] : undefined) ?? (key === 'brk' ? TUG.breaker.price : TUG.price[TUG_TIER[key]]);
export const lvlPrice = (key, lv) => TUG.price[TUG_TIER[key]] * TUG_LVL.price[lv - 2];
/** What a card is good against (at most two words on the card; AI's choice). Cards without an entry are all-rounders or helpers. */
export const TUG_TAGS = Object.fromEntries(Object.entries({
  armor: 'rpg jav rkt kol zar shm plz mas vol dar',
  air: 'jav rkt tgr hmr apc mini dar mg',
  group: 'uzi gl flame mol bik spr bku tgr hmr apc mini dro hal dhe lob vol mg mor',
}).flatMap(([tag, list]) => list.split(' ').map((k) => [k, tag])).reduce((m, [k, tag]) => m.set(k, [...(m.get(k) ?? []), tag]), new Map()));
TUG_TAGS.pak = ['armor'];
/** Exactly 11 different units, 5/3/2/1 over the four tiers. */
export const loadoutOk = (list) => deckShape(list, TUG_SLOTS) && !list.some((k) => TUG_NEW.includes(k));
/** A drafted deck (test system): 6/4/4/2 different units. */
export const DRAFT_SLOTS = [0, 6, 4, 4, 2];
export const draftDeckOk = (list) => deckShape(list, DRAFT_SLOTS);
function deckShape(list, slots) {
  const n = slots.reduce((a, c) => a + c, 0);
  return Array.isArray(list) && list.length === n && new Set(list).size === n && list.every((k) => Object.hasOwn(TUG_TIER, k))
    && [1, 2, 3, 4].every((t) => list.filter((k) => TUG_TIER[k] === t).length === slots[t]);
}

/** The tactical strikes of a drafted match (test system): two per side, all of them from the game. `price` in $, `cool` s until it may be called again,
 *  `delay` s of warning until it lands, `r` radius, `dmg` per hit (`shots` hits, 0.5 s apart), `house` what a head quarters takes of one hit. Aircraft are out of reach.
 *  salvo: the barrage of the fortress; airstrike: the air strike; emp: the EMP (everybody inside, also own units); fire: the burning ground of the Molotov. */
export const TUG_STRIKES = {
  salvo: { price: 200, cool: 25, delay: 1.5, r: 200, dmg: 90, shots: 3, house: 25 },
  airstrike: { price: 300, cool: 30, delay: 5.5, r: 230, dmg: 300, shots: 1, house: 100 },
  emp: { price: 150, cool: 25, delay: 3, r: 345, dmg: 0, shots: 0, house: 0 },
  fire: { price: 160, cool: 25, delay: 1.5, r: 160, dmg: 15, shots: 16, house: 0 },
};
/** Every `every` ticks each side draws one of these by itself (new rules); name: what the windows show. */
export const TUG_BONUS = {
  every: 5 * 60 * 60,
  pool: {
    crate: { de: 'Geldkiste', en: 'Cash crate', money: 200 },
    double: { de: 'Doppelte Lieferung', en: 'Double delivery' }, // the next one that carries cards
    strike: { de: 'Extra-Schlag', en: 'Extra strike' }, // one call of an own strike without price and wait; only in matches with strikes
    rage: { de: 'Mehr Schaden', en: 'More damage', ticks: 30 * 60, factor: 1.2 },
  },
};
/** The picture of a strike (/img/card/<name>.webp). */
export const STRIKE_PIC = { salvo: 'dar', airstrike: 'strike', emp: 'emp', fire: 'mol' };
export const strikesOk = (list) => Array.isArray(list) && list.length === 2 && list[0] !== list[1] && list.every((k) => Object.hasOwn(TUG_STRIKES, k));

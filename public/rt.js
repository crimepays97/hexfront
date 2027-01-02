// Real-time match (plan docs/packages/echtzeit-umbau-plan.md). Shared by the server (authority) and the browsers (replay):
// deterministic, driven only by the sim of sim.js plus a log of player actions stamped with the tick they happened at.
import { koBonus, koStep } from "./ko.js";
import { gaps } from "./tilt.js";
import { TUG_NEW } from "./tug-cards.js";
import { createBattle, DT, EMP, EXT, BOSS, FORT_KINDS, FORT_LV, fuelOf, GUNSHIP, gunShells, NUKE, H, HB, REPAIRABLE, simUnit, stepBattle, strikeBombs, UNITS, WEAPONS, STRIKE } from "./sim.js";
import { facMods } from "./factions.js";
import { stratOk, tacAlt, tacFits, tacMode, tacOf, tacOk, TAC } from "./tactics.js";
import { cityBox, cityFreeNear, makeCity, oneShape } from "./city.js";
import { HOUSE, goalOf, bossCarStep, bossGain, bossIn, bossMoveOk, extortPay, extortRate, houseStep, houseTarget, makeHouses, houseKnow, houseSecs, halfOf } from "./houses.js";
import { bonusHouses, boonCash, boonOil, makePlaza, plazaStep } from "./plaza.js";
import { mapCity, areaAt, coarse } from "./map-town.js";
import { CLASSIC_V3 } from "./maps/classic-v3.js";
import { ASSETS } from "./map-assets.js";
import { postAreas, makePosts, postOil, postStep } from "./outpost.js";
import { depotOf, houseUpBook, houseUpCheck, houseUpStep, isRoofKey, UP } from "./house-up.js";
import { conquerStep, goalId, targetOf } from "./conquer.js";
import { dropStep, pointsMult, PROBE } from "./probe.js";
import { foot } from "./sit-look.js"; import { levelUp, sitApply, lendApply, sitDoor, sitDry, sitHold, sitNow, sitOil, sitSquare, sitTax, sitLife, sitPlaces, sitPost, sitStart, sitStep } from "./situation.js";
import { nowApply, nowWave, vetStep } from "./probe-army.js";
import { gain, hasLevels, levelBuy, starBuy, tierBuy, toLevel, takeGain } from "./type-levels.js";
import { STAR_KEYS, starVal } from "./research-star.js";
import { XP } from "./xp.js";
import { TAC_NEW, isTacNew, tacNewStep, tacPlace } from "./tac-new.js";
import { FIT, fitFx, matchFits } from "./fits.js";
import { payIn, spentOf } from "./ledger.js";
import { segDist, wireEnds, WIRE } from "./wire.js";
import { tugApply, tugSetup, tugStep } from "./tug.js";
import { noteSum, SUM_TICKS } from "./tug-sum.js";
import { noteRecap, RECAP_TICKS } from "./tug-recap.js";
import { WALL, isWall, gridAt, canMan, leaveWall, wallIndex, postPairs } from "./wall.js";
import { TUN, tunLen, tunPrice } from "./tunnel.js";
import { hasVip, vipOf } from "./vip.js";
import { DUO, HQ_AT, estatePts, laneSide, mark, own, playersOf, sideOf } from "./estate.js";
import { buildBlock, CHEAP_WORKS, MAX_STUDY, orderKeys, studyCount, researchBlock, researchCost, researchTime, RESEARCH_BASE } from "./research-tree.js";
import { ALT_CARDS, cardPrice, priceIn, chipPrice, needsJunta, FORT_CARDS, fortCards, fortOpen, placesOf, researchOpen, REK, TAC_KEYS, tacOpen, TIER, TIER_ALT, tierShut, UNIT_CARDS, unitOpen, unitChips, unitPrice, unitScrap } from "./rt-cards.js";
import { ORDER, SQUAD, squadLine, squadSpots } from "./squad.js";
import { cleanBases, homeMid, spansOf } from "./base-place.js";
import { recDoor, recStep } from "./recruit-house.js";
import { SPW, truckApply, truckLock, truckOf, truckOpen, truckSplit, truckStep, truckUse } from "./spawn-truck.js";

export const RT = {
  wAlt: 20400, // the new Classic: 22800 until V703, then 1200 less at both ends (Bene 27.12.2026: the way from the base to the town 15 % shorter)
  nestAlt: 4560, // its MG nests: as far from the town as before (5760 on the longer field)
  hAlt: 6100, // Classic Alternativ: the field 20 % wider than RT.h, the town with it (Bene 26.12.2026)
  altTown: 1.32, // Classic Alternativ: the town 20 % and then 10 % longer again, measured against the field (Bene 25.12.2026)
  w: 11400, // field length (10368 + 10 % since 15.12.2026; earlier 20 % longer than 8640: the GNSS licence is worth more)
  h: H, // across; the width of a running match is b.ch
  hDuo: 6330, // two against two: a quarter wider (Bene 22.12.2026, V587), with as many more houses

  demolishBack: 0.5, // tearing down an own emplacement returns this share of its price
  zone: 240, // the enemy's end strip: the first ground unit to enter it wins
  airGap: 40, // aircraft patrol this far in front of that strip
  inset: 120, // distance of a barracks from its end of the field
  tickSecs: 20,
  ticks: Math.round(20 / DT),
  income: 1_500, // money per second, +bonus while holding the middle
  bonus: 0.1,
  start: 250_000,
  altStart: 100_000, // the new "Classic" (Bene 26.12.2026, before 50.000)
  altIncome: 1000, // the new "Classic": base income in $/s, the same for every faction (Bene 02.01.2027; La Familia and the rebels had 500), in place of income + its own
  altOilRate: { krasny: [0, 2, 5, 10, 18, 30, 45, 60] }, altOilSell: { krasny: 4 }, altOilCost: { krasny: [50_000, 60_000, 100_000, 180_000, 320_000, 500_000, 600_000], all: [100_000, 160_000, 240_000, 320_000, 600_000, 1_000_000, 1_500_000] /* every other faction: only building it is cheaper than in oilCost (Bene 29.12.2026) */ }, // Classic: oil per second by tower level and the factor on the oil price, in place of oilRate and oilSell (100 $ per oil since 26.12.2026, before 250); with them its altIncome counts although it has `noIncome` (Bene 26.12.2026)
  altWorkerCost: 20_000, // the first worker in the new "Classic", every faction (Bene 26.12.2026); the other modes keep workerCost
  altWorkerPay: { aegis: 200, freedom: 200 }, // the new "Classic": what a worker brings here instead of workerPay (Bene 26.12.2026)
  city: true, // a town in the middle: houses block the way and the line of fire, shells and tanks bring them down
  nestRows: [0.25, 0.75], // the two start nests of a side stand at these fractions of the field width
  nestX: 2880, // each side starts with a fortified MG nest (mgx, cannot be bought) this far from its own end (rear edge of the front third of its half), in the middle
  maxForts: 10, // Ben 17.12.2026 (before 5)
  maxQueue: 30, // deployment points of a player's standing order (what appears at each tick), a unit takes 1, 3, 5 or 7 by its tier (TIER_PLACES); it does not limit what stands on the field
  maxQueueDuo: 20, // two against two: places of each player's standing order (Bene 22.12.2026, V586)
  maxPerFort: 3, // of each kind of emplacement, roof guns included (Ben 17.12.2026, before 2, then 4)
  wreckTicks: 60 * 60, // wrecks of vehicles stay 60 s (the Rebels take scrap out of them meanwhile)
  corpseTicks: 30 * 60, // the dead, wrecks and their fires are cleared away after 30 s (saves work in long matches)
  lifeCycles: 7, // every spawned unit leaves after this many ticks (emplacements stay); 7 = 140 s since V537 (Bene 22.12.2026, was 8)
  spawnHalf: 260, // half the width of a wave: the arrow keeps this distance to the sides, so nobody is pushed off the field
  rowSize: 7, // soldiers and machines leave the barracks in rows of this many
  timeLimit: 30 * 60 * 60, // ticks (30 minutes, Bene 19.12.2026, before 20): then the foremost unit decides (see rtStep)
  fortMargin: 200, // fixed emplacements keep this far away from the middle line and from the ends
  // oil: motorized units burn UNITS[t].fuel per second from spawn until they are destroyed
  holdFuel: 0.5, // a vehicle with the strategy "hold" burns half the oil (Bene 29.12.2026)
  oilStart: 200,
  oilRate: [0, 2, 5, 10, 18, 30, 50, 80], // (level 7: Krasny Vektor only, `oilMax` in factions.js) oil per second by level of the oil tower (0 = none built)
  oilCost: [250_000, 160_000, 240_000, 320_000, 600_000, 1_000_000, 1_500_000], // build, then the upgrades; the last one is Krasny Vektor's
  sampleTicks: 300, // the statistics graphs: one sample every 5 s
  chipStart: 0,
  chipRate: [0, 0.75, 1.5, 2.625, 4.5], // microchips per second by level of the chip factory (0 = none built); 75 % of the first proposal (Ben 16.12.2026)
  chipCost: [150_000, 100_000, 200_000, 400_000], // build, then the three upgrades
  factCost: [0, 500_000, 1_000_000], factMax: 3, // weapons factory: level 2 and 3 (Bene 18.12.2026; level 1 is the building, 400,000)
  airCost: 150_000, airMax: 2, // airfield: three levels (Bene 19.12.2026): every level adds one landing place for the bombers and makes air units 5 % cheaper
  oilPrice: 25, // money for one oil sold: 2.500 for a lot of 100
  chipPrice: 100, // money for one microchip sold: 10.000 for a lot of 100 (Ben 17.12.2026)
  // buildings without a function yet (it comes later): chip factory, research center, satellite station
  buildCost: { chip: 150_000, lab: 200_000, sat: 500_000, meth: 10_000, fact: 250_000, air: 250_000 }, buildCostCheap: 150_000, altBuildCost: { sat: 200_000 }, // altBuildCost: new "Classic" only (Bene 29.12.2026)
  // meth: the drug lab, only the Cartel (Bene 18.12.2026)
  methUpkeep: [0, 500, 1500, 5000], // $/s the drug lab costs to run on level 1, 2, 3 (Bene 19.12.2026, replaces the 15,000 $/s income)
  methCost: [0, 500_000, 1_200_000], methMax: 3, // upgrade to level 2 and 3
  shardTicks: [0, 300, 150, 75], // one diamond shard every 5 s on level 1, twice as fast on 2 and again on 3
  shardValue: 10_000, shardCarry: 10, // a shard pays 10,000 $ once the smuggler has carried it to the warehouse and walked back; one smuggler takes up to 10 along
  smugLine: 180, smugReach: 60, // where he loads and is paid (this far from the own end), and how close to the warehouse he has to come
  strikeCool: 60 * 60,
  tacGrow: 1.5, // gunship: every use makes the next one of this side 50 % dearer (tacPrice)
  gunCool: 90 * 60, // ticks between two gunships of a team
  empCool: 60 * 60,
  // research center: every research is bought once per team, takes researchTicks and then works, also on units already in the field
  researchTicks: 20 * 60,
  research: RESEARCH_BASE, // every key and its base price (research-tree.js: the price can differ per faction, researchCost)
  buildTicks: 5 * 60, // emplacements and yard buildings take 5 s to go up
  /** Money is booked every this many ticks (0.2 s). */
  gazprom: 800, // research "Gazprom-Aktien" of Krasny Vektor: money per second for every level of the own oil tower (a trait from 19.12. to V674)
  payTicks: 12, // ticks: after an air strike the next one of that team waits 30 s
  relief: true, // heights of a map of the editor (map-height.js, docs/features/gelaende-hoehen.md): hills hide, steep slopes stop vehicles, high ground reaches farther. false: every map is flat again, in rules and picture, and the editor shows no height tools
  fog: true, // the fog of war, with the satellite station and the radio masts (back since Bene 31.12.2026; it was out from V745). false takes all three out again: both sides then see everything (b.clear)
  gnssLock: 60 * 60, // ticks after ordering or cancelling the licence before it can be switched again
  gnssCost: 2_500, // money per second for the GNSS satellite licence (satellite station): it lifts the fog over the enemy half
  sellLot: 100,
  // workers in the yard: paid once, each one adds to the income; every further one costs 10 % more
  workerCost: 40_000, // Bene 24.12.2026, V673 (before 20.000)
  workerStep: 1.025, // every further bought worker 2,5 % dearer, for every faction (Bene 24.12.2026; before 7,5 %, Terra Magnum and Rebels 5 %)
  workerPay: 400, // money per second
  maxWorkers: 50,
  workerBack: 0.7, // selling a worker gives back this share of the price of that worker; price step and income go back one step with it
};

/** The fixed building sites in the yard behind the barracks: `back` behind the own end line, `side` seen from the own end. */
export const YARD = { oil: { back: 600, side: -1500 }, chip: { back: 600, side: -330 }, lab: { back: 600, side: 820 }, sat: { back: 600, side: 1420 }, meth: { back: 600, side: 240 } }; // spaced so that no two buildings touch (base-roads.js)
/** The buildings of the yard are drawn this much larger than their kit sizes (looks only). */
export const YARD_SCALE = 1.5;
export { DUO, HQ_AT, own, playersOf, sideOf }; // the head quarters of the faction (base-hq.js), between the yard and the weapons factory
/** The two works at the back of every yard (base-military.js): scenery, they cannot be bought, hit or used. */
export const WORKS = { factory: { back: 1920, side: -1500 }, airfield: { back: 1930, side: 700 } };
/** In a shared base (two against two) the works stand closer to the middle of their half and are drawn smaller. */
export const WORKS_DUO = { factory: { back: 1920, side: -900 }, airfield: { back: 1930, side: 760 } };
/** Width of the field: two against two plays on a wider one. */
const WIDEST = { w: RT.wAlt, h: RT.hDuo }; // where an order may point without another map
let siteH = null; // the width of the field as it is drawn, for sitePos and worksPos on a map of another size (field-view.js; the rules never ask for these places)
export const setSiteHeight = (h) => { siteH = h; };
let siteFit = null; // a map that draws its bases larger and further out (field-view.js FBASE): { s: how many times larger, out: field units beyond the end, dy: to the side }
export const setSiteFit = (f) => { siteFit = f; };
let siteHomes = null; // the bases of a map that places them itself (base-place.js), for the picture
export const setSiteHomes = (q) => { siteHomes = q; };
export const fieldH = (duo, alt) => (duo ? RT.hDuo : alt ? RT.hAlt : RT.h);
const behind = (player, at, duo, w) => { const s = siteFit?.s ?? 1, back = (siteFit?.out ?? 0) + s * at.back; return { x: sideOf(player) === 0 ? -back : w + back, y: (siteHomes?.[sideOf(player)].y ?? (siteH ?? fieldH(duo, w === RT.wAlt)) / 2) + (siteFit?.dy ?? 0) + (sideOf(player) === 0 ? 1 : -1) * s * laneSide(player, at.side, duo) }; };
/** Field position of a building site of a player (`duo`: the base is shared by two partners, each has his half). */
export const sitePos = (player, key, duo, w = RT.w) => key === "fact" || key === "air" ? worksPos(player, key === "fact" ? "factory" : "airfield", duo, w) : behind(player, YARD[key], duo, w);
/** Field position of one of the two works at the back. */
export const worksPos = (player, key, duo, w = RT.w) => behind(player, (duo ? WORKS_DUO : WORKS)[key] ?? HQ_AT, duo, w);
/** Where a wave can be centred (the whole row stays on the field). */
export const clampSpawnY = (y, player = 0, duo = false, h = RT.h, pad = 0) => { const [lo, hi] = spawnRange(player, duo, h, pad); return Math.max(lo + RT.spawnHalf, Math.min(hi - RT.spawnHalf, y)); };
/** The part of the width where this player's units may appear: the whole field, two against two only the player's own half, at most up to the middle (Bene 22.12.2026). */
export const spawnRange = (player, duo, h = RT.h, pad = 0) => (!duo ? Array.isArray(pad) ? pad[sideOf(player)] : [pad, h - pad] : (player < 2) === (sideOf(player) === 0) ? [0, RT.hDuo / 2] : [RT.hDuo / 2, RT.hDuo]);

/** Price of the next worker. */
export const workerPrice = (n, fac, alt = false) => {
  let p = alt ? RT.altWorkerCost : RT.workerCost;
  const step = facMods(fac).workerStep || RT.workerStep; // a faction may set its own step (none does since V673), else the base step
  for (let i = 0; i < n; i++) p *= step; // no Math.pow: it may differ between engines
  return Math.round(p);
};
/** The factor on the oil output: the research OPEC (+50 %); where the faction has `workerOil` (Krasny Vektor) every worker adds that share and all shares are ADDED (50 workers = +100 %, with OPEC +150 %). */
export const oilMul = (b, team) => {
  const f = b.fac?.[team], opec = b.research?.[team]?.opec ? 0.5 : 0;
  return f?.workerOil ? 1 + Math.min(b.workers[team], RT.maxWorkers) * f.workerOil + opec : 1 + opec;
};
/** Oil per second by tower level, and the factor on the oil price: of a faction, in the new "Classic" (alt) or elsewhere. */
export const oilRatesOf = (faction, alt) => (alt ? RT.altOilRate[faction] : undefined) ?? RT.oilRate;
export const oilCostOf = (faction, alt) => (alt ? RT.altOilCost[faction] ?? RT.altOilCost.all : RT.oilCost);
export const oilSellOf = (faction, alt) => (alt ? RT.altOilSell[faction] : undefined) ?? facMods(faction).oilSell;
export const oilRate = (b, team) => sitOil(b, team, (p) => oilRatesOf(b.factions?.[p], b.alt)[b.oilLv[p]] * oilMul(b, p) + postOil(b, p & 1) + boonOil(b, p & 1)); // sitOil: the situation card "Pipeline-Klau"
/** Money for one oil sold by this team (Krasny Vektor: 20 times, in the new "Classic" 10 times). */
export const oilPriceOf = (b, team) => RT.oilPrice * ((b.alt ? RT.altOilSell[b.factions?.[team]] : undefined) ?? b.fac?.[team]?.oilSell ?? 1);
export const workerPay = (b, team) => (b.alt ? RT.altWorkerPay[b.factions?.[team]] : undefined) ?? RT.workerPay;
/** What one more worker brings per second in money: normally the worker pay; for a faction without money income the extra oil, sold at the oil price. */
export const workerYield = (b, team) => {
  const f = b.fac?.[team];
  if (f?.workerOil) return oilRatesOf(b.factions?.[team], b.alt)[b.oilLv[team]] * f.workerOil * oilPriceOf(b, team);
  return workerPay(b, team) * (b.research?.[team]?.stim ? 1.25 : 1);
};
export const VEHICLE = { dar: 1, bab: 1, btr: 1, mas: 1, tgr: 1, hmr: 1, apc: 1, vos: 1, hal: 1, vol: 1, lob: 1, kol: 1, zar: 1, shm: 1, mini: 1, tec: 1, dro: 1, dhe: 1, bmb: 1 }; // the units active armor hardens
/** The key of a unit in the research rules: its card, or its weapon (soldier) or type. */
const ukey = (u) => u.card ?? (u.t === "sol" ? u.w : u.t);
const HP_BY = { // research -> unit keys and the health factor (concept 18.12.2026)
  stahl: [["mas", 1.25], ["kol", 1.15]], luftkampf: [["mini", 1.15], ["dro", 1.15]], westen: [["uzi", 1.3], ["smu", 1.3], ["erp", 1.3], ["bik", 1.3]], kuh: [["nar", 1.35], ["bik", 1.25]],
  walze: [["zar", 1.2], ["btr", 1.2], ["lob", 1.2], ["bab", 1.2]], volk: [["gue", 1.25], ["mol", 1.25], ["rkt", 1.25], ["rsn", 1.25]], koenige: [["pkr", 1.2], ["plz", 1.2], ["dhe", 1.2]], kav: [["gur", 1.2]], stuetz: [["tun", 4]],
};
/** Health factor of a unit from the research of its team: Kevlar (infantry) +20 %, plus the ones of HP_BY, together at most +75 %. */
export function hpFactor(r, u) {
  if (!r) return 1;
  let f = u.t === "sol" && r.kevlar ? 1.2 : 1;
  const k = ukey(u);
  for (const key in HP_BY) if (r[key]) for (const [c, v] of HP_BY[key]) if (c === k) f *= v;
  if (r.st?.hp && !UNITS[u.t]?.immobile && !UNITS[u.t]?.bld) f *= 1 + starVal(r, "hp"); // research star of the new "Classic": units only
  return Math.min(u.t === "tun" ? 4 : 1.75, f); // the tunnel entrance (stuetz) is the one exception
}
/** Health from research, once per step: a unit grows by the ratio of the new to the old factor (u.rf), so a later research also lifts the units already in the field. Done here, not in the order, so the preview never touches units. */
function harden(b) {
  for (const u of b.units) {
    if (u.dead) continue;
    const f = hpFactor(b.research[own(u)], u), cur = u.rf ?? 1;
    if (f === cur) continue;
    u.rf = f; u.boost = true;
    u.mh *= f / cur;
    u.hp *= f / cur;
  }
}
/** The workshop (fits.js): a unit with a first-aid kit or a tool kit mends itself while nobody has hit it for FIT.calm seconds. Only matches with fits ever look (b.fitOn). */
function mendFits(b) {
  if (!b.fitOn || b.tick % FIT.every) return;
  const calm = FIT.calm / DT;
  for (const u of b.units) {
    if (!u.ft || u.dead || u.home || !(u.hp > 0) || u.hp >= u.mh || b.tick - (u.ht ?? -1e9) < calm) continue;
    const g = fitFx(u.ft).regen; if (g) u.hp = Math.min(u.mh, u.hp + u.mh * g * FIT.every * DT);
  }
}
/** Upgrading ONE emplacement (mortar, MG nest, anti-tank) costs money, no research any more (Bene 19.12.2026): level 2 half the card price, level 3 the whole price.
 *  Level 2 of the MG nest and the anti-tank gun has a set price instead (Bene 23.12.2026). */
export const FORT_UP_SHARE = [0, 0, 0.5, 1];
export const FORT_UP_PRICE = { mg: 200_000, pak: 200_000, flak: 200_000 };
/* level 2 = 50 % of the card (MG nest and anti-tank: FORT_UP_PRICE), level 3 = 100 % of the card. `paid` grows with each upgrade, so the card's own price is taken back out of it. */
// New "Classic": the upgrades to level 2 and 3, scaled down with the level 1 price (Bene 26.12.2026)
export const FORT_UP_ALT = { mg: [45_000, 50_000], pak: [37_000, 50_000], flak: [40_000, 55_000], mor: [38_000, 75_000] };
export const fortUpCost = (u, alt) => {
  const lv = u.lv ?? 1, set = FORT_UP_PRICE[u.t], paid = u.paid ?? cardPrice(u.t);
  if (lv >= 3) return null;
  if (alt && FORT_UP_ALT[u.t]) return FORT_UP_ALT[u.t][lv - 1];
  if (lv === 1) return set ?? Math.round(paid * FORT_UP_SHARE[2]);
  return Math.round((set ? paid - set : paid / (1 + FORT_UP_SHARE[2])) * FORT_UP_SHARE[3]);
};
/** Oil per second the living motorized units of a team burn. */
const WALZE = new Set(["zar", "btr", "lob", "bab"]);
/** Oil use of a vehicle with the research: Sparsame Motoren −20 %, Ölwalze +25 % for its four vehicles. */
const fuelMul = (r, u) => (r?.walze && WALZE.has(u.t) ? 1.25 : 1);
/** All the oil of one unit per second. */
const fuelNow = (b, team, u) => (fuelOf(u.t, b.factions?.[team], b.research?.[team]) * fuelMul(b.research?.[team], u) * (u.ft ? fitFx(u.ft).fuel : 1) + (u.lit > b.tick ? (WEAPONS[u.w] ?? UNITS[u.t]).burn : 0)) * (1 - starVal(b.research?.[team], "oil")) * (u.tac === TAC.HOLD && UNITS[u.t].fuel ? RT.holdFuel : 1);
export const oilDemand = (b, team) => b.units.reduce((a, u) => a + (own(u) === team && !u.dead && !u.home && !u.empty && !u.loan /* lent: brings its own oil */ ? fuelNow(b, team, u) : 0), 0); // lit: a flamethrower that is shooting // home: gone (reached the enemy base, a revived wreck whose time is up)
/** Price of the next level of the oil tower, or null at the highest one. */
export const oilNext = (b, team) => (b.oilLv[team] < facMods(b.factions?.[team]).oilMax ? oilCostOf(b.factions?.[team], b.alt)[b.oilLv[team]] ?? null : null);
export const chipRate = (b, team) => RT.chipRate[b.chipLv[team]] * facMods(b.factions?.[team]).chipMul * (b.research?.[team]?.fabrik ? 1.3 : 1); // fabrik (Fertigungsautomatisierung): +30 %
export const chipNext = (b, team) => RT.chipCost[b.chipLv[team]] ?? null;

/** What a unit card spawns. */
export const spawnOf = (key) => (key === "rek" ? { t: "sol", w: "ak", hpMax: REK.hp } : WEAPONS[key] ? { t: "sol", w: key } : { t: key });

/** Counters of the match (what the statistics page shows). Orders change them by building NEW objects (rtPreview runs orders on a shallow copy);
 *  the step of the match, which only runs on the real match, may count in place. */
const newStats = (players) => {
  const st = {}, n = [...new Array(players)];
  for (const k of ["bought", "spawned", "placed", "byCard"]) st[k] = n.map(() => ({}));
  for (const k of ["hired", "smug", "smugPay", "extorted", "income", "oilSales", "oilSold", "oilMade", "oilUsed", "given", "gnssPaid", "chipSales", "extra"]) st[k] = n.map(() => 0);
  return st;
};
/** The tactical strikes (the last four: tac-new.js); each side takes two of them into the match (`opts.tactics`, chosen after the faction). */
export const TACTICS = TAC_KEYS;
/** Why this side cannot launch the atom bomb: "used" (one per match), "" = ready. It needs no building (Bene 23.12.2026, V658). */
export const nukeBlock = (b, team) => (b.nukeAt[team] >= 0 ? "used" : "");
/** What the next gunship costs this side: the card price, times RT.tacGrow for every one it has already called in. */
export const tacPrice = (b, team, key) => Math.max(0, Math.round(priceIn(key, b?.alt) * (key === 'gunship' ? RT.tacGrow ** (b?.st?.placed?.[team]?.[key] ?? 0) : 1)) - (b?.vouch?.[team] ?? 0)); // vouch: the voucher from a supply crate (probe.js)
/** A strike is paid; the voucher, if there was one, is used up. */
const payStrike = (b, team, key) => { b.money[team] -= tacPrice(b, team, key); if (b.vouch?.[team]) b.vouch = b.vouch.map((v, i) => (i === team ? 0 : v)); };
const bumpKey = (arr, team, key, n = 1) => arr.map((o, i) => (i === team ? { ...o, [key]: (o[key] ?? 0) + n } : o));
const bumpNum = (arr, team, n) => arr.map((v, i) => (i === team ? v + n : v));
/** Adds what a unit that leaves the match did (damage, kills, lost) to the totals of its card. */
function foldUnit(st, u, lost) {
  if (!u.card) return;
  const c = ((st.byCard[own(u)] ??= {})[u.card] ??= { dmg: 0, kills: 0, lost: 0 });
  c.lost += lost ? 1 : 0;
}

/** Damage and kills of a unit that leaves the match go into the totals of its card. */
function foldStat(b, u) {
  if (!u.card) return;
  const s = b.stat[u.id], w = u.wv === undefined ? null : b.waves?.[own(u)]?.find((x) => x.t === u.wv); // its wave keeps the numbers, too (wave-info.js)
  if (w && u.home && !u.dead) (w.h ??= {})[u.card] = (w.h[u.card] ?? 0) + 1;
  if (w && s) { w.k = (w.k ?? 0) + s.kills; w.d = (w.d ?? 0) + s.dmg; }
  if (!s) return;
  const c = ((b.st.byCard[own(u)] ??= {})[u.card] ??= { dmg: 0, kills: 0, lost: 0 });
  c.dmg += s.dmg;
  c.kills += s.kills;
}

/** Only the houses round the middle make the town: those before the bases are houses to take, but the roads, the posts and the marching speed there stay as on open ground. */
const TOWN_HALF = 4500;
function classicTown() {
  const city = mapCity(CLASSIC_V3), mid = city.filter((c) => !c.stall && !c.water && Math.abs(c.x - CLASSIC_V3.w / 2) <= TOWN_HALF);
  city.$town = { x0: Math.min(...mid.map((c) => c.x - c.hw)), x1: Math.max(...mid.map((c) => c.x + c.hw)) };
  city.$nav = { ...city.$town };
  return city;
}
/** Another map than the Classic's, as a match uses it: an official one (it may bring its own town, `town()`) or one of the map editor (MAP_V 1, map-data.js; also an export from a stranger). The map itself is left alone. */
/** The great radio tower of a map of the editor as a post of the match (outpost.js): the first one, [] boxes because the tower itself is a wall of the town. */
const towerPost = (items) => { const i = items.find((q) => ASSETS[q.a].tower), area = i && areaAt(i); return i ? [{ kind: 'tower', home: -1, x: i.x, y: i.y, boxes: [], ...(area ? { area } : {}) }] : undefined; }; // area: the map shapes where it is taken (take-area.js)
const DRAWN = new WeakMap(); // map as loaded -> what its pictures are drawn from: one object for every match on it, so that the field built behind the loading screen is the one of the match (map-view3d.js)
function otherMap(m) {
  const size = (v, d, max) => Math.max(1000, Math.min(max, Math.round(+v / 100) * 100 || d));
  const w = size(m.w, RT.wAlt, 64000), h = size(m.h, RT.hAlt, 24000), layers = { water: {}, bridge: {}, road: {}, plaza: {}, ...m.layers };
  const items = (Array.isArray(m.items) ? m.items : []).filter((i) => ASSETS[i?.a] && Number.isFinite(i.x) && Number.isFinite(i.y)).map((i) => ({ r: 0, s: 0, ...i }));
  const town = () => {
    const city = m.town ? m.town() : mapCity(DRAWN.get(m) ?? DRAWN.set(m, { ...m, town: undefined, w, h, layers, items }).get(m), { relief: RT.relief });
    return coarse(city, h);
  };
  const bases = cleanBases(m.bases, h); // where the bases stand and how wide they spawn (base-place.js)
  return { id: m.id ?? 'custom', w, h, nestX: m.nestX, pad: bases ? spansOf(bases) : m.spawnPad, edge: m.edge, spawnY: m.spawnY, goal: m.goal > 0 ? Math.round(m.goal) : undefined, posts: Array.isArray(m.posts) && m.town ? m.posts : towerPost(items), town }; // goal: a map may set the points that win (maps/vostokgorod.js)
}
/** The money a match starts with. */
export const startOf = (b) => (b.alt ? RT.altStart : RT.start);
/** How far from the own end the nests stand: the same share of the way on a longer field. */
export const nestXOf = (w) => (w === RT.wAlt ? RT.nestAlt : (RT.nestX * w) / RT.w);
export function createRt(seed, opts = {}) { // opts.alt: "Classic Alternativ" (squad.js), only together with probe
  const b = createBattle([[], []], {}, seed);
  b.rt = true;
  if (!RT.fog) b.clear = true; // both sides see everything (sim.js seesAll)
  const duo = opts.players === 4 || opts.factions?.length === 4, pl = duo ? [0, 1, 2, 3] : [0, 1], per = (v) => pl.map(() => v), perObj = () => pl.map(() => ({})); // one entry per player; what belongs to a side (town, holder, bonusOf, houses) keeps two
  if (duo) b.duo = true;
  else if (opts.probe) { b.probe = true; b.drop = null; b.vouch = per(0); b.sit = sitStart(); b.now = [[], []]; if (opts.alt) { b.alt = true; b.now = null; b.calls = []; b.waveN = [0, 0]; b.cxp = [0, 0]; b.clv = [1, 1]; } } // the mode "Classic" (probe.js), one against one only
  b.over = false; // createBattle ended an empty old-style battle at once
  b.w = b.alt ? RT.wAlt : RT.w;
  const drawn = b.alt && !duo && !opts.wide; // Classic Alternativ is played on a map of the editor (maps/classic-v3.js), not on a town that is generated
  const map = drawn && opts.map ? otherMap(opts.map) : null; // another map than the Classic's: an official one or one of the editor (only in the mode Classic)
  if (map) { b.mapId = map.id; b.w = map.w; if (map.pad) b.pad = map.pad; if (map.edge) b.edge = map.edge; }
  b.city = !opts.tug && (opts.city ?? RT.city) ? (map ? map.town() : drawn ? classicTown() : makeCity(b.w, fieldH(duo || opts.wide, b.alt), nestXOf(b.w), b.alt ? RT.altTown : 1)) : []; // the town in the middle of the field (docs/packages/stadt-haeuserkampf.md)
  if (b.city.length) oneShape(b.city); // (speed, city.js)
  b.ch = map?.h ?? fieldH(duo || opts.wide, b.alt); // (`wide`: the show field behind the loading screen of a match for four)
  b.cityVer = 0;
  b.airLine = RT.zone + RT.airGap; // aircraft stay this far away from the enemy end
  b.nid = 1;
  b.strikes = [];
  b.money = per(startOf(b));
  b.queue = perObj();
  b.bonusOf = [false, false];
  b.town = [0, 0]; // points collected so far (houses and breakthroughs; the first to HOUSE.target wins)
  b.airLv = per(0); // airfield upgrades (landing places beyond the first)
  b.hup = []; // upgrades of houses ordered and not yet built (house-up.js)
  b.hcamp = []; // buildings with a garrison
  b.hz = makeHouses(opts.houses === false ? [] : b.city, pl.length); // who holds which house (houses.js; `houses: false` only for tests of other rules)
  houseSecs(b.hz, b.city); // a map may give its buildings their own time to take
  if (b.hz.ids.length) b.goal = map?.goal ?? houseTarget(b.hz); // the values of all houses times 40 (houses.js)
  if (b.city.$plaza && b.alt) { b.plaza = makePlaza(b.city.$plaza); b.boon = [{}, {}]; }
  const std = drawn && !map; // the standard map: its filling stations, radio masts and bonus houses count whether it has a big square or not (Sand Canyon of 31.12.2026 has none)
  if (std) { b.posts = [...makePosts(b.w, b.clear), ...makePosts(b.w, b.clear, towerPost(CLASSIC_V3.items) ?? [])]; postAreas(b); } // the posts of the Classic first: its roads lead to them (outpost.js onClassic); then the great radio tower of the map
  if (b.alt && map?.posts) { b.posts = makePosts(b.w, b.clear, map.posts); postAreas(b); } // a map with posts of its own
  if (b.alt && (b.plaza || std || b.city.some((c) => c.boon))) bonusHouses(b); // the posts stand on the ground of the Classic only (maps/classic-front.js)
  b.dc = {}; // decoration the vehicles have flattened: id -> tick + 1 (deco.js, sim.js decoStep)
  b.townAlone = null; // the side that is alone in the town (only that side collects town points, Ben 17.12.2026: no stacking at the edge)
  b.townContest = false; // units of both sides are in the town: nobody collects
  b.holder = null;
  b.oil = per(RT.oilStart);
  b.tactics = pl.map((p) => opts.tactics?.[p] ?? null); // the two strikes each side may use (null: all four)
  b.factions = pl.map((p) => opts.factions?.[p] ?? null); // what each side chose before the match (factions.js)
  b.fac = b.factions.map(facMods);
  b.oilLv = b.fac.map((f) => f.oil);
  b.chip = per(false);
  b.chips = per(RT.chipStart); // microchips in the storage
  b.chipLv = per(0); // level of the chip factory
  b.scrap = per(0); // scrap, the Rebels' own resource (instead of microchips): taken out of wrecks, see SCRAP in sim.js
  b.events = []; // marks for the statistics page: { t, team, k, key }
  b.series = []; // one sample every RT.sampleTicks ticks for the graphs of the statistics page (sample())
  b.lab = per(false);
  b.sat = per(false);
  b.meth = per(false); // the drug lab of the Cartel
  b.methLv = per(0); b.shards = per(0); // its level and the diamond shards in store (exclusive to the Cartel)
  b.factLv = per(0); // level of the weapons factory, 0 = not built
  b.air = per(false); // the airfield: 250,000, for the Cartel and the Rebels 150,000 (their own improvised models)
  b.fact = per(false); // the weapons factory (400,000): the armour research needs it (Bene 18.12.2026)
  b.gnss = per(false);
  b.gnssAt = per(-1e9); // tick of the last order or cancellation (RT.gnssLock)
  b.works = perObj(); // yard buildings going up: key -> ticks left
  b.strikeAt = per(-1e9); // tick of the last air strike per team (cooldown RT.strikeCool)
  b.gunAt = per(-1e9);
  b.nukeAt = per(-1e9);
  b.fallout = []; // ground a nuclear warhead of the K2-Volga has contaminated: { id, team, x, y, r, tick } (sim.js falloutStep)
  b.nukes = []; // falling or with the ground still contaminated: { id, team, x, y, tick }
  b.gunships = []; // over the map right now: { id, team, tick, until, next: [light, heavy] (tick from which that gun may fire again) } // GNSS licence running (costs gnssPrice(b, team) per second)
  b.research = b.alt ? pl.map(() => ({ spot: SQUAD.price })) : perObj();
  if (b.alt && opts.fits) pl.forEach((p) => { const fac = b.factions[p], f = matchFits(opts.fits[p]?.[fac], UNIT_CARDS.filter((k) => unitOpen(k, fac))); if (Object.keys(f).length) { b.research[p].fit = f; b.fitOn = true; } }); // the workshop (fits.js): each player's fits for the faction he plays, at most TECH_SLOTS tech modules
  b.study = perObj(); // research under way: key -> ticks left
  b.emps = [];
  b.empAt = per(-1e9);
  b.free = b.factions.map((f) => facMods(f).startWorkers); // workers a faction owns from the start: they count to the 50, but the price steps count only the bought ones
  b.workers = [...b.free];
  b.dry = per(false);
  b.spawnY = pl.map((p) => { const [lo, hi] = spawnRange(p, duo, b.ch, b.pad); return map?.spawnY > lo && map.spawnY < hi ? map.spawnY : (lo + hi) / 2; }); // (a map may say where its road comes in)
  b.exitSel = per(null); // id of the large tunnel exit each side chose as its spawn point (null: the first finished one, -1: the base)
  b.winner = null;
  b.raze = []; // ids of own emplacements ordered to be torn down (done at the start of the next step)
  b.fup = []; // emplacement upgrades ordered this tick: { id, cost } (applied at the start of the next step)
  b.st = newStats(pl.length);
  b.log = [];
  b.li = 0;
  // the starting MG nests: too far apart to reach each other
  // two per side, evenly spread over the width (at 1/4 and 3/4): with range 1350 their circles overlap, so together they cover the whole width in front of them
  for (const team of [0, 1]) for (const f of RT.nestRows) {
    const nest = simUnit(b, { id: b.nid++, t: "mgx", ...mark(b, duo && f > 0.5 ? team + 2 : team) /* each partner has the nest of his half */, x: team ? b.w - (map?.nestX ?? nestXOf(b.w)) : (map?.nestX ?? nestXOf(b.w)), y: Array.isArray(b.pad) ? b.pad[team][0] + (b.pad[team][1] - b.pad[team][0]) * (team ? 1 - f : f) : b.ch * (team ? 1 - f : f) }, b.rng() * 0.5);
    nest.card = "mgx";
    b.units.push(nest);
  }
  if (b.hz.ids.length) for (const team of pl) if (hasVip(b, team)) startBoss(b, team);
  if (opts.tug) tugSetup(b, opts.tug, seed); // the mode "Tauziehen" (tug.js): its own field, units, orders and steps
  return b;
}

/** The Cartel boss is no card any more (Bene 21.12.2026): he stands in his hacienda from the start of the match in front of his parked SUV, his five Elite Sicarios round him,
 *  and waits for the player's order to a house (`bossmove`, houses.js). He is the only unit the player commands. Once dead he never comes back. Neither he nor his gang ever run out.
 *  In the new "Classic" every faction has such a VIP (vip.js): the same rules, another man, other guards; `vfac` on his car (and on his hideout, enterBoss) only says whose look it has. */
function startBoss(b, team) {
  const st = estatePts(team, b.w, b.ch, b.duo, homeMid(b, team), b.factions[team])[0], vip = vipOf(b.factions[team]), side = sideOf(team), fwd = side === 0 ? 1 : -1;
  const car = simUnit(b, { id: b.nid++, t: "bsv", ...mark(b, team), x: st.x, y: st.y, a: side === 0 ? 0 : Math.PI }, 0);
  const boss = simUnit(b, { id: b.nid++, ...spawnOf(vip.w), ...mark(b, team), x: st.x + fwd * 170, y: st.y }, 0);
  boss.card = "bos"; boss.wait = 1; boss.haz = 1; // haz: stands in the hacienda behind the end line, the field edge does not push him in
  if (vip.w !== "bos") car.vfac = b.factions[team];
  car.empty = true; car.bid = boss.id; car.left = 0; car.haz = 1;
  b.units.push(car, boss);
  for (let i = 0; i < BOSS.guards; i++) {
    const g = simUnit(b, { id: b.nid++, ...spawnOf(vip.guard), ...mark(b, team), x: boss.x + 55 * Math.cos((i * 2 * Math.PI) / 5), y: boss.y + 55 * Math.sin((i * 2 * Math.PI) / 5) }, b.rng() * 0.5); // Elite Sicarios (Bene 19.12.2026): a Sicario like any other, but never run out, bound to the boss, gone with him; they stand on their five places round him from the first tick (guardSpot)
    g.card = vip.guard; g.esc = boss.id; g.esi = i; g.haz = 1;
    b.units.push(g);
  }
}

/** Units that never cross the last line (aircraft and the biker): they patrol in front of it. */
const noEnd = (u) => UNITS[u.t].noEnd || WEAPONS[u.w]?.noEnd; // (the Cartel boss never leaves for the enemy end) // aircraft cross the last line like ground units (used up, tier points); only the bomber, biker and support trucks never do
const mobile = (u) => !u.dead && !u.home && !u.empty && !UNITS[u.t].bld && !UNITS[u.t].immobile;
/** Roof emplacements that are booked but not yet standing (house-up.js). */
const roofPending = (b, team, key) => (b.hup ?? []).filter((o) => own(o) === team && isRoofKey(o.key) && (!key || o.key === key)).length;
/** Emplacements of a side: on the field AND on the roofs of houses (Ben 17.12.2026: the roof guns count to the limit). */
/** The artillery of a base: price, how many, where (a little in front of the own end line, at these fractions of the width of the field). */
export const BASE_GUN = { cost: 50000, max: 3, in: 90, rows: [0.14, 0.86, 0.32] };
export const baseGuns = (b, team) => b.units.filter((u) => u.ib && own(u) === team && !u.dead);
const fortCount = (b, team) => b.units.filter((u) => own(u) === team && !u.dead && UNITS[u.t].bld && !UNITS[u.t].block && u.t !== "mgx" && !u.ib).length + roofPending(b, team); // the start nests are not placed, they do not use up the limit
const kindCount = (b, team, key) => b.units.filter((u) => own(u) === team && !u.dead && u.t === key).length + roofPending(b, team, key);

const wallCount = (b, team) => b.units.filter((u) => own(u) === team && !u.dead && UNITS[u.t].block).length;
/** "Classic Alternativ": every emplacement but the tunnel stands in the middle of a grid cell (wall.js). */
export const onGrid = (b, a) => (b.alt && a.key !== "tun" ? { ...a, x: gridAt(a.x), y: gridAt(a.y) } : a);

/** Would this emplacement be accepted? Error code or null (the client uses it to refuse a click before sending). */
export function fortCheck(b, team, a) {
  if (needsJunta(a.key, b.factions?.[team], b.research?.[team])) return "junta"; // Cartel artillery: only with Narco-Junta (Bene 19.12.2026)
  if (isWall(a.key)) { if (wallCount(b, team) >= WALL.max) return "walls"; } else {
    if (fortCount(b, team) >= RT.maxForts) return "forts";
    if (kindCount(b, team, a.key) >= RT.maxPerFort) return "kind";
  }
  if (b.alt && a.key !== "tun") { // on the grid: one emplacement per cell
    a = onGrid(b, a);
    if (b.units.some((o) => UNITS[o.t].bld && !o.dead && !o.home && o.roof === undefined && Math.abs(o.x - a.x) < 60 && Math.abs(o.y - a.y) < 60)) return "taken";
  }
  // up to RT.maxPerFort (3) large exits per side, one of them chosen as the spawn point (Ben 18.12.2026)
  const zone = fortZoneFor(b, team, a.key);
  if (a.key === "tun" ? a.x < 200 || a.x > b.w - 200 || a.y < 40 || a.y > b.ch - 40 : !zone || a.x < zone[0] || a.x > zone[1] || a.y < 40 || a.y > b.ch - 40) return "half"; // the tunnel entrance may also lie ahead of the own units (Ben 17.12.2026)
  if (b.city?.some((c) => !c.dead && Math.abs(a.x - c.x) < c.hw + (HB[a.key] ?? 30) + 10 && Math.abs(a.y - c.y) < c.hh + (HB[a.key] ?? 30) + 10)) return "half"; // not inside a house
  if (a.key === "tex" && b.duo) { const [lo, hi] = spawnRange(team, true); if (a.y < lo || a.y > hi) return "lane"; } // the large exit is a spawn point: only in the player's own half (Bene 22.12.2026)
  if (a.key === "wire") { // barbed wire: at least WIRE.gap between two barricades (and not across a house)
    const [e0, e1] = wireEnds(a.x, a.y, a.r);
    if (e0[1] < 40 || e1[1] < 40 || e0[1] > b.ch - 40 || e1[1] > b.ch - 40 || e0[0] < zone[0] - 150 || e1[0] > zone[1] + 150) return "half";
    for (const w of b.units) if (w.t === "wire" && !w.dead && !w.home) { const [f0, f1] = wireEnds(w.x, w.y, w.wa); if (segDist(e0, e1, f0, f1) < WIRE.gap) return "gap"; }
    if (b.city?.some((c) => !c.dead && segDist(e0, e1, [c.x - c.hw, c.y - c.hh], [c.x + c.hw, c.y + c.hh]) < Math.min(c.hw, c.hh) * 0.5 + 12)) return "half";
  }
  if (a.key === "tun") { // the Rebels' tunnel: the exit anywhere on the field (not in a house), 200 to 3000 away from the entrance
    if (!Number.isFinite(a.x2) || !Number.isFinite(a.y2)) return "bad";
    const len = tunLen(a.x, a.y, a.x2, a.y2);
    if (len > TUN.maxLen + 0.5) return "long";
    if (len < TUN.minLen - 0.5) return "short";
    if (a.x2 < 200 || a.x2 > b.w - 200 || a.y2 < 40 || a.y2 > b.ch - 40) return "half";
    if (b.city?.some((c) => !c.dead && Math.abs(a.x2 - c.x) < c.hw + 40 && Math.abs(a.y2 - c.y) < c.hh + 40)) return "half";
  }
  if (!fortOpen(a.key, b.factions?.[team])) return "faction";
  if (b.money[team] < fortPrice(a, b.alt)) return "money";
  return null;
}
/** What an emplacement costs; the tunnel by its length (tunnel.js). */
export const fortPrice = (a, alt) => (a.key === "tun" ? tunPrice(tunLen(a.x, a.y, a.x2, a.y2)) : priceIn(a.key, alt));

/** The places a standing order takes: every unit as many as its tier. */
export const queueTotal = (q, alt) => Object.entries(q || {}).reduce((a, [key, v]) => a + (v > 0 ? v * placesOf(key, alt) : 0), 0);

/** Tenths of the price (money, chips, scrap) that come back when a card leaves the order, sold by the player or removed by the game. */
export const SELL_BACK = 3; // 30 % (Bene 23.12.2026; 70 % before)
/** The money for taking a unit out of the order. */
export const refund = (key, fac, res) => (unitPrice(key, fac, res) * SELL_BACK) / 10;

/** The order of the standing order as it was bought (oldest first), as a list of card keys; reconciled with the counters, so a card that left the order (the boss) or came in some other way is handled. */
function qlogOf(b, team) {
  const q = b.queue[team], seen = {}, kept = [];
  b.qlog ??= b.queue.map(() => []);
  for (const k of b.qlog[team]) { seen[k] = (seen[k] ?? 0) + 1; if (seen[k] <= (q[k] ?? 0)) kept.push(k); }
  for (const k of Object.keys(q)) for (let n = Math.min(seen[k] ?? 0, q[k]); n < q[k]; n++) kept.push(k);
  return (b.qlog[team] = kept);
}
/** Takes one card of the order back: 30 % of money, chips and scrap come back (`share` in tenths). */
function takeBack(b, team, key, share = SELL_BACK) {
  b.queue[team][key]--;
  b.st = { ...b.st, bought: bumpKey(b.st.bought, team, key, -1) };
  b.money[team] += (unitPrice(key, b.factions?.[team], b.research?.[team]) * share) / 10;
  b.chips[team] += (unitChips(key, b.factions?.[team], b.research?.[team]) * share) / 10;
  b.scrap[team] += (unitScrap(key, b.factions?.[team], b.research?.[team]) * share) / 10;
  qlogOf(b, team);
}
/** A bonus on the places (boss, research) that is gone: the most recently ordered cards are taken back (refund as usual) until the order fits again (Bene 19.12.2026). */
function trimQueue(b, team) {
  const max = maxQueueOf(b, team);
  while (queueTotal(b.queue[team]) > max) {
    const log = qlogOf(b, team), key = log[log.length - 1];
    if (key === undefined) break;
    takeBack(b, team, key);
  }
}

/** Men of one card: the recruits come in twos, with the draft decree in threes. */
const menOf = (b, team, key) => (key === "rek" ? (b.research[team].wehr ? REK.offWehr : REK.off).length : 1);
/** Deployment points a card takes on the field of the new "Classic": those of its tier for every man of it (the recruits come in twos or threes). */
export const fieldPoints = (b, team, key) => placesOf(key, true) * menOf(b, team, key);
/** Deployment points of the living units a player has bought, with those that appear in the next step (Bene 29.12.2026; before: their number). */
export const fieldCount = (b, team) => b.units.reduce((n, u) => n + (u.born !== undefined && own(u) === team && !u.dead && !u.home ? placesOf(u.card ?? (u.t === "sol" ? u.w : u.t), true) : 0), 0)
  + (b.calls ?? []).reduce((n, c) => n + (c.team === team ? Object.entries(c.units).reduce((m, [k, v]) => m + v * fieldPoints(b, team, k), 0) : 0), 0);
/** What the cards { key: n } cost together: { m: money, c: microchips, s: scrap }. */
export const deployCost = (b, team, units) => Object.entries(units).reduce((a, [k, n]) => { const f = b.factions?.[team], r = b.research?.[team]; return { m: a.m + n * unitPrice(k, f, r), c: a.c + n * unitChips(k, f, r), s: a.s + n * unitScrap(k, f, r) }; }, { m: 0, c: 0, s: 0 });
/** Why these cards cannot be deployed now (error code), or null. A squad holds as many deployment points as the standing order of Classic. */
export function deployCheck(b, team, units) {
  if (!b.alt) return "bad";
  let pts = 0;
  for (const [k, n] of Object.entries(units)) {
    if (k === "bos" || !unitOpen(k, b.factions?.[team])) return "faction";
    if (needsJunta(k, b.factions?.[team], b.research?.[team])) return "junta";
    if (tierShut(k, b.research?.[team])) return "tier";
    pts += n * fieldPoints(b, team, k);
  }
  if (!pts) return "bad";
  if (units.spw) { // one spawn truck per player, and a wait after a loss
    if (units.spw > 1 || truckOf(b, team) || (b.calls ?? []).some((c) => c.team === team && c.units.spw)) return "spwone";
    if (truckLock(b, team)) return "spwlock";
  }
  if (queueTotal(units, true) > SQUAD.queue) return "squadfull";
  if (fieldCount(b, team) + pts > SQUAD.cap) return "fieldfull";
  const c = deployCost(b, team, units);
  return b.money[team] < c.m ? "money" : b.chips[team] < c.c ? "chips" : b.scrap[team] < c.s ? "scrap" : null;
}
/** The order { type: "deploy", units: { key: n }, y1, y2 }: the units appear in the same step (squadsOut), centred on the spawn line from y1 to y2; without a line on b.spawnY. */
function deploy(b, team, a) {
  const err = deployCheck(b, team, a.units);
  if (err) return err;
  const c = deployCost(b, team, a.units);
  b.money[team] -= c.m; b.chips[team] -= c.c; b.scrap[team] -= c.s;
  b.calls = [...b.calls, { team, units: a.units, line: a.y1 === undefined ? null : squadLine(a.y1, a.y2, spawnRange(team, b.duo, b.ch, b.pad)) }]; // a new array: rtPreview works on a shallow copy
  b.st = { ...b.st, bought: Object.entries(a.units).reduce((m, [k, n]) => bumpKey(m, team, k, n), b.st.bought) };
  return null;
}
/** The ordered units appear: centred on the spawn line, or at the tunnel exit the side has chosen. Whatever is ordered together is a wave of its own (u.wv, b.waves), a single unit as well (Bene 01.01.2027). */
function squadsOut(b, ev) {
  for (const { team, units: asked, line, gift } of b.calls) {
    let all = asked, door = null, down = {}; // situation card "Katakomben": the first foot soldiers come out at an own house
    if (b.sit?.on[team]?.tunnel > 0 && !gift) {
      door = sitDoor(b, sideOf(team), line ? (line[0] + line[1]) / 2 : b.spawnY[team]);
      if (door) { all = { ...all }; for (const k of ORDER) while (all[k] > 0 && foot(spawnOf(k)) && b.sit.on[team].tunnel > 0) { all[k]--; down[k] = (down[k] ?? 0) + 1; b.sit.on[team].tunnel--; } }
    }
    const side = sideOf(team), fwd = side === 0 ? 1 : -1, at0 = spawnExit(b, team), house = at0 && UNITS[at0.t].shelter ? recDoor(b, at0) : null /* the recruiting house: everything comes out at its door, not along the line */, ex = house ? null : at0, [l0, l1] = line ?? squadLine(b.spawnY[team], b.spawnY[team], spawnRange(team, b.duo, b.ch, b.pad)), half = (l1 - l0) / 2, mid = ex ? ex.y : (l0 + l1) / 2;
    const truck = gift || house ? null : truckOpen(b, team), { front, base: units, used } = house ? { front: all, base: {}, used: 0 } : truck ? truckSplit(b, truck, all, ORDER) : { front: {}, base: all, used: 0 }; // the spawn truck takes what fits, the rest comes from the base
    const wv = ++b.waveN[team], sum = { n: 0, p: 0, u: {} }; // u: men per card, for the window of the wave (wave-info.js); q in the record: the cards as ordered, to order them again (waveOrder)
    for (const s of squadSpots(units, mid - half, mid + half)) {
      const x = (ex ? ex.x : side === 0 ? RT.inset : b.w - RT.inset) - fwd * s.row * SQUAD.row;
      putCard(b, team, s.key, x, Math.max(SQUAD.edge, Math.min(b.ch - SQUAD.edge, s.y)), ev, sum, wv);
    }
    if (used || house) {
      const from = house ?? { x: truck.x - fwd * SPW.behind, y: truck.y };
      if (used) truckUse(b, truck, used);
      const [f0, f1] = squadLine(from.y, from.y, spawnRange(team, b.duo, b.ch, b.pad));
      for (const s of squadSpots(front, f0, f1)) {
        const at = cityFreeNear(b, UNITS[spawnOf(s.key).t].armor ? 1 : 0, from.x - fwd * s.row * SQUAD.row, s.y); // not inside a house
        putCard(b, team, s.key, at.x, at.y, ev, sum, wv);
      }
    }
    if (door) { const [d0, d1] = squadLine(door.y, door.y, spawnRange(team, b.duo, b.ch, b.pad)); for (const s of squadSpots(down, d0, d1)) { const at = cityFreeNear(b, 0, door.x - fwd * s.row * SQUAD.row, door.y + (s.y - door.y) / 2); putCard(b, team, s.key, at.x, at.y, ev, sum, wv); } }
    {
      const live = new Set(b.units.map((u) => (own(u) === team && !u.dead && !u.home ? u.wv : undefined)));
      b.waves = b.money.map((_, i) => (i === team ? [...(b.waves?.[i] ?? []).filter((w) => live.has(w.t)), { t: wv, ...sum, q: asked }] : b.waves?.[i] ?? []));
    }
  }
  b.calls = [];
}

/** Applies one player action now; returns an error code or null. Actions: { type: "queue", key, d } | { type: "fort", key, x, y }. */
export function rtApply(b, team, a) { // team: the player (one against one the same number as the side)
  if (!(team >= 0 && team < b.money.length)) return "bad";
  const err = applyOne(b, team, a);
  const k = err === null && a ? EVENT_KIND[a.type] : null;
  if (k && !(a.type === "gnss" && !a.on) && a.key !== "air" && a.key !== "fact" && a.key !== "meth") b.events = [...b.events, { t: b.tick, ...mark(b, team), k: a.type === "upgrade" && a.key !== "chip" ? "oil" : k, key: a.key }]; // a NEW array: rtPreview runs orders on a shallow copy
  return err;
}
/** Orders that show up as marks on the time axis of the statistics page. */
const EVENT_KIND = { strike: "strike", nuke: "nuke", gunship: "gunship", emp: "emp", para: "para", recon: "recon", drive: "drive", mines: "mines", research: "research", build: "build", upgrade: "upgrade", gnss: "gnss", star: "star" };
function applyOne(b, team, a) {
  if (b.over) return "over";
  if (b.tug) return tugApply(b, team, a);
  if (a?.type === "workerup") return "bad";
  if (a?.y > b.ch && a.type !== 'fort') return 'bad'; // beyond this field (rtValid only knows the widest one)
  if (b.edge && a?.x >= 0 && a.x <= b.w && Math.abs(a.y - b.ch / 2) > b.edge[Math.min(b.edge.length - 1, Math.floor(a.x / (b.w / b.edge.length)))]) return 'bad'; // outside the outline of the map
  if (a?.type === "speed") { if (!b.alt) return "bad"; b.spd = a.v; return null; } // noted by the server, so that the cards wait real seconds at any speed
  if (a?.type === "sit" || a?.type === "sitnew") return sitApply(b, team, a); // situation cards and the instant order: only in Classic
  if (a?.type === "now") return nowApply(b, team, a);
  if (a?.type === "lend") return b.alt ? lendApply(b, team, a) : "bad";
  if (a?.type === "deploy") return deploy(b, team, a);
  if (a?.type === "lvup") return levelBuy(b, team, a.key);
  if (a?.type === "tierup") return tierBuy(b, team);
  if (a?.type === "queue" && b.alt) return "bad"; // no standing order
  if (a?.type === "queue" && a.n > 1) {
    // one message for several clicks: applied one by one, stops at the first one that is refused
    let err = "bad";
    for (let i = 0; i < a.n; i++) {
      const e = rtApply(b, team, { type: "queue", key: a.key, d: a.d });
      if (e) return i === 0 ? e : null;
      err = null;
    }
    return err;
  }
  if (a?.type === "queue") {
    if (!UNIT_CARDS.includes(a.key) || (a.d !== 1 && a.d !== -1)) return "bad";
    // a special unit: only its faction can order it. The Hoodlum is the cartel's too, but without any faction (tutorial, tests) everyone has him.
    if (!unitOpen(a.key, b.factions?.[team]) || (ALT_CARDS.has(a.key) && !b.alt)) return "faction"; // a card of another faction
    if (a.d === 1 && needsJunta(a.key, b.factions?.[team], b.research?.[team])) return "junta"; // Cartel tier III vehicles: only with Narco-Junta
    const q = b.queue[team];
    if (a.d === -1) {
      if (!(q[a.key] > 0)) return "bad";
      takeBack(b, team, a.key);
      return null;
    }
    if (a.key === "bos") return "faction"; // the Cartel boss cannot be bought any more (Bene 21.12.2026): he stands in the hacienda from the start and lives once
    if (queueTotal(q) + placesOf(a.key) > maxQueueOf(b, team)) return "queue";
    const fac = b.factions?.[team], price = unitPrice(a.key, fac, b.research?.[team]), chips = unitChips(a.key, fac, b.research?.[team]), scrap = unitScrap(a.key, fac, b.research?.[team]);
    if (b.money[team] < price) return "money";
    if (b.chips[team] < chips) return "chips";
    if (b.scrap[team] < scrap) return "scrap";
    b.money[team] -= price;
    b.chips[team] -= chips;
    b.scrap[team] -= scrap;
    q[a.key] = (q[a.key] ?? 0) + 1;
    qlogOf(b, team); // the new card is the last one in the order
    b.st = { ...b.st, bought: bumpKey(b.st.bought, team, a.key, 1) };
    return null;
  }
  if (a?.type === "basegun") { // artillery for the own base: never hurt, never counted as an emplacement (Bene 02.01.2027, docs/features/basis-artillerie-844.md)
    if (!b.alt) return "bad";
    const n = baseGuns(b, team).length;
    if (n >= BASE_GUN.max) return "kind";
    if (b.money[team] < BASE_GUN.cost) return "money";
    b.money[team] -= BASE_GUN.cost;
    const side = sideOf(team), gun = simUnit(b, { id: b.nid++, t: "mor", ...mark(b, team), x: side ? b.w - BASE_GUN.in : BASE_GUN.in, y: Math.round(b.ch * BASE_GUN.rows[n]) }, b.rng() * 0.5);
    gun.card = "mor"; gun.ib = 1; gun.paid = BASE_GUN.cost; gun.cons = RT.buildTicks;
    b.units.push(gun);
    return null;
  }
  if (a?.type === "fort") {
    if (!fortCards(b.alt).includes(a.key) || !Number.isFinite(a.x) || !Number.isFinite(a.y)) return "bad";
    a = onGrid(b, a);
    if (a.key === "wire") a = { ...a, r: (a.r | 0) & 3 };
    const err = fortCheck(b, team, a);
    if (err) return err;
    b.money[team] -= fortPrice(a, b.alt);
    const fort = simUnit(b, { id: b.nid++, t: a.key, ...mark(b, team), x: a.x, y: a.y }, b.rng() * 0.5);
    fort.card = a.key;
    if (b.alt) fort.paid = fortPrice(a, true); // the refund, the XP worth and the upgrades count from what was paid
    if (a.key === "tun") { // the exit is a second, camouflaged unit; the entrance carries the numbers (length, dug so far, price)
      const exit = simUnit(b, { id: b.nid++, t: "tux", ...mark(b, team), x: a.x2, y: a.y2 }, 0);
      exit.pair = fort.id;
      exit.ghost = true; fort.ghost = true; // both ends are only a ghost (own side sees it, nobody can hit it) until a digger is in (entrance) and the tunnel is through (exit)
      b.units.push(exit);
      Object.assign(fort, { len: tunLen(a.x, a.y, a.x2, a.y2), ex: a.x2, ey: a.y2, dug: 0, paid: fortPrice(a), pair: exit.id });
    }
    if (a.key === "wire") { fort.wa = (a.r | 0) & 3; const d = WIRE.dirs[fort.wa]; fort.ang = Math.atan2(d[1], d[0]); }
    if (a.key !== "tun") fort.cons = RT.buildTicks; // ticks of construction left: it neither shoots nor turns until then (the tunnel is built by its digger, not by time)
    b.units.push(fort);
    b.st = { ...b.st, placed: bumpKey(b.st.placed, team, a.key, 1) };
    return null;
  }
  if (TACTICS.includes(a?.type) && !tacOpen(a.type, b.factions?.[team])) return "faction";
  if (TACTICS.includes(a?.type) && b.tactics?.[team] && !b.tactics[team].includes(a.type)) return "tactic"; // not one of the two chosen strikes
  if (a?.type === "strike") {
    if (!Number.isFinite(a.x) || !Number.isFinite(a.y)) return "bad";
    // the new Classic: two marks for one price and one cooldown, a jet for each, the second STRIKE.second later (Bene 31.12.2026). Without a second mark it is the old strike (bots, older clients).
    const two = !!b.alt && a.x2 !== undefined;
    if (two && (!Number.isFinite(a.x2) || !Number.isFinite(a.y2) || a.x2 < 0 || a.x2 > b.w || a.y2 < 0 || a.y2 > b.ch || (b.edge && Math.abs(a.y2 - b.ch / 2) > b.edge[Math.min(b.edge.length - 1, Math.floor(a.x2 / (b.w / b.edge.length)))]))) return "bad";
    if (b.tick - b.strikeAt[team] < coolOf(b, team, RT.strikeCool)) return "cool";
    if (b.money[team] < tacPrice(b, team, "strike")) return "money";
    b.strikeAt = b.strikeAt.map((v, i) => (i === team ? b.tick : v)); // new array: rtPreview works on a shallow copy
    payStrike(b, team, "strike");
    b.st = { ...b.st, placed: bumpKey(b.st.placed, team, "strike", 1) };
    // new arrays, never changed in place: rtPreview runs orders on a shallow copy
    const made = (two ? [[a.x, a.y, 0], [a.x2, a.y2, Math.round(STRIKE.second / DT)]] : [[a.x, a.y, 0]]).map(([x, y, off]) => ({ id: b.nid++, ...mark(b, team), x, y, tick: b.tick + off, bombs: strikeBombs({ team: sideOf(team), x, y }), ...(off ? { nd: 1 } : {}) })); // nd: the second run of one order (its tick lies ahead: the jet event and the bomb follow from it)
    b.bombs = [...b.bombs.slice(b.bomb), ...made.flatMap((s) => s.bombs.map((o) => ({ ...o, tick: o.tick + s.tick })))].sort((p, q) => p.tick - q.tick);
    b.bomb = 0;
    b.strikes = [...b.strikes.filter((s) => b.tick - s.tick < 900), ...made];
    return null;
  }
  if (isTacNew(a?.type)) { // the strikes of tac-new.js: one rule for all of them
    const key = a.type;
    if (!Number.isFinite(a.x) || !Number.isFinite(a.y) || a.x < 0 || a.x > b.w || a.y < 0) return "bad";
    if (tacNewWait(b, team, key) > 0) return "cool";
    if (b.money[team] < tacPrice(b, team, key)) return "money";
    b.tacAt = { ...b.tacAt, [key]: b.money.map((_, i) => (i === team ? b.tick : b.tacAt?.[key]?.[i] ?? -1e9)) }; // new objects: rtPreview works on a shallow copy
    payStrike(b, team, key);
    b.st = { ...b.st, placed: bumpKey(b.st.placed, team, key, 1) };
    b.tacs = [...(b.tacs ?? []), { id: b.nid++, key, ...mark(b, team), x: tacPlace(key, sideOf(team), a.x, b.w), y: a.y, tick: b.tick }];
    return null;
  }
  if (a?.type === "gunship") {
    if (b.tick - b.gunAt[team] < coolOf(b, team, RT.gunCool)) return "cool";
    if (b.money[team] < tacPrice(b, team, "gunship")) return "money";
    b.gunAt = b.gunAt.map((v, i) => (i === team ? b.tick : v)); // new arrays: rtPreview works on a shallow copy
    payStrike(b, team, "gunship");
    b.st = { ...b.st, placed: bumpKey(b.st.placed, team, "gunship", 1) };
    b.gunships = [...b.gunships.filter((g) => b.tick < g.until), { id: b.nid++, ...mark(b, team), tick: b.tick, until: b.tick + GUNSHIP.secs * 60, next: [0, 0] }];
    return null;
  }
  if (a?.type === "nuke") {
    if (!Number.isFinite(a.x) || !Number.isFinite(a.y)) return "bad";
    if (nukeBlock(b, team)) return nukeBlock(b, team);
    if (b.money[team] < tacPrice(b, team, "nuke")) return "money";
    b.nukeAt = b.nukeAt.map((v, i) => (i === team ? b.tick : v)); // new arrays: rtPreview works on a shallow copy
    payStrike(b, team, "nuke");
    b.st = { ...b.st, placed: bumpKey(b.st.placed, team, "nuke", 1) };
    b.nukes = [...b.nukes.filter((n) => (b.tick - n.tick) * DT <= NUKE.delay + NUKE.secs), { id: b.nid++, ...mark(b, team), x: a.x, y: a.y, tick: b.tick }];
    return null;
  }
  if (a?.type === "shot") {
    const gun = GUNSHIP.guns[a.gun], g = b.gunships.find((s) => own(s) === team && b.tick >= s.tick && b.tick < s.until);
    if (!gun || !g || !Number.isFinite(a.x) || !Number.isFinite(a.y)) return "bad";
    if (b.tick < g.next[a.gun] - 12) return "cool"; // some slack: the server stamps two clicks a little closer than they were made
    const next = g.next.map((v, i) => (i === a.gun ? Math.max(b.tick, v) + gun.every : v));
    b.gunships = b.gunships.map((s) => (s === g ? { ...g, next } : s));
    b.bombs = [...b.bombs.slice(b.bomb), ...gunShells(sideOf(team), a.gun, a.x, a.y, b.tick)].sort((p, q) => p.tick - q.tick);
    b.bomb = 0;
    return null;
  }
  if (a?.type === "emp") {
    if (!Number.isFinite(a.x) || !Number.isFinite(a.y)) return "bad";
    if (b.tick - b.empAt[team] < coolOf(b, team, RT.empCool)) return "cool";
    if (b.money[team] < tacPrice(b, team, "emp")) return "money";
    b.empAt = b.empAt.map((v, i) => (i === team ? b.tick : v)); // new arrays: rtPreview works on a shallow copy
    payStrike(b, team, "emp");
    b.st = { ...b.st, placed: bumpKey(b.st.placed, team, "emp", 1) };
    b.emps = [...b.emps.filter((e) => (b.tick - e.tick) * DT < EMP.delay + EMP.secs), { id: b.nid++, ...mark(b, team), x: a.x, y: a.y, tick: b.tick }];
    return null;
  }
  if (a?.type === "star") return starBuy(b, team, a.key); // the research star, new "Classic" only (research-star.js)
  if (a?.type === "research") {
    if (b.alt) return "bad"; // the new "Classic" has the research star instead
    if (!Object.hasOwn(RT.research, a.key)) return "bad"; // since 18.12.2026 no research building: the head quarters orders it
    if (!researchOpen(a.key, b.factions?.[team])) return "faction"; // a research for other factions' units
    const fac = b.factions?.[team];
    const keys = orderKeys(a.key, fac).filter((k) => !b.research[team][k] && !b.study[team][k]); // a package is ordered as a whole
    if (!keys.length) return "built";
    if (studyCount(b.study[team], fac) >= MAX_STUDY) return "busy"; // two at a time (Bene 23.12.2026)
    const why = researchBlock(a.key, fac, b.research[team], b.study[team]); // a precondition is missing, or the other top of the fork was chosen
    if (why) return why;
    const bb = buildBlock(a.key, fac, { fact: b.factLv?.[team] ?? 0, air: b.air?.[team] ? 1 + (b.airLv?.[team] ?? 0) : 0, meth: b.meth?.[team] ? 1 : 0, sat: b.sat?.[team] ? 1 : 0 }); // the weapons factory, the airfield or (radio) the satellite station must stand
    if (bb) return bb;
    const cost = researchCost(a.key, fac);
    if (b.money[team] < cost) return "money";
    b.money[team] -= cost;
    b.study = b.study.map((s, i) => (i === team ? { ...s, ...Object.fromEntries(keys.map((k) => [k, researchTime(k, fac)])) } : s)); // new objects: rtPreview works on a shallow copy
    return null;
  }
  if (a?.type === "build") {
    if (a.key === "sat" && b.clear) return "bad"; // it only sells the licence against the fog
    if (a.key === "lab") return "bad"; // the research center is gone (Bene 18.12.2026)
    if (!Object.hasOwn(YARD, a.key) && a.key !== "fact" && a.key !== "air") return "bad";
    if (a.key === "meth" && b.factions?.[team] !== "cartel") return "faction"; // the drug lab is exclusive to the Cartel
    if (a.key === "chip" && (b.factions?.[team] === "freedom" || b.factions?.[team] === "cartel" || b.factions?.[team] === "krasny")) return "faction"; // the Rebels collect scrap, the Cartel and Krasny Vektor have no microchips at all (Bene 19.12.2026)
    if (b.works[team][a.key] || (a.key === "oil" ? b.oilLv[team] > 0 : b[a.key][team])) return "built";
    const price = a.key === "oil" ? oilCostOf(b.factions?.[team], b.alt)[0] : buildPrice(b, team, a.key);
    if (b.money[team] < price) return "money";
    b.money[team] -= price;
    b.works = b.works.map((w, i) => (i === team ? { ...w, [a.key]: RT.buildTicks } : w)); // new objects: rtPreview works on a shallow copy
    b.st = { ...b.st, placed: bumpKey(b.st.placed, team, a.key, 1) };
    return null;
  }
  if (a?.type === "give") {
    if ((a.res !== "money" && a.res !== "oil" && a.res !== "chips" && a.res !== "scrap") || !Number.isInteger(a.amount) || a.amount === 0 || (a.res !== "money" && a.amount < 0) || !Number.isInteger(a.to) || a.to < 0 || a.to >= b.money.length) return "bad";
    if (a.res === "money") {
      const n = Math.max(a.amount, -Math.max(0, b.money[a.to])); // taking money away stops at an empty account
      b.money[a.to] += n; b.st = { ...b.st, given: bumpNum(b.st.given, a.to, n) };
    }
    else if (a.res === "chips") b.chips[a.to] += a.amount;
    else if (a.res === "scrap") b.scrap[a.to] += a.amount;
    else b.oil[a.to] += a.amount;
    return null;
  }
  if (a?.type === "worker" && a.d === -1) {
    if (b.workers[team] <= b.free[team]) return "bad"; // the free ones cannot be sold
    b.workers[team]--;
    b.money[team] += Math.round(workerPrice(b.workers[team] - b.free[team], b.factions?.[team], !!b.alt) * RT.workerBack);
    return null;
  }
  if (a?.type === "worker") {
    if (b.fac?.[team]?.noWorkers) return "faction"; // the Cartel hires no workers (it has more base income instead)
    if (b.workers[team] >= RT.maxWorkers) return "workers";
    const price = workerPrice(b.workers[team] - b.free[team], b.factions?.[team], !!b.alt);
    if (b.money[team] < price) return "money";
    b.money[team] -= price;
    b.workers[team]++;
    b.st = { ...b.st, hired: bumpNum(b.st.hired, team, 1) };
    return null;
  }
  if (a?.type === "upgrade" && a.key === "fact") {
    const lv = b.factLv[team];
    if (!lv || lv >= RT.factMax) return "bad";
    if (b.money[team] < RT.factCost[lv]) return "money";
    b.money[team] -= RT.factCost[lv];
    b.factLv = b.factLv.map((v, i) => (i === team ? v + 1 : v)); // a new array: rtPreview works on a shallow copy
    b.research = b.research.map((r, i) => (i === team ? { ...r, fd: lv + 1 } : r)); // ground vehicle cards 5 % cheaper per level
    return null;
  }
  if (a?.type === "upgrade" && a.key === "meth") {
    const lv = b.methLv[team];
    if (!b.meth[team] || lv < 1 || lv >= RT.methMax) return "bad";
    if (b.money[team] < RT.methCost[lv]) return "money";
    b.money[team] -= RT.methCost[lv];
    b.methLv = b.methLv.map((v, i) => (i === team ? v + 1 : v)); // a new array: rtPreview works on a shallow copy
    return null;
  }
  if (a?.type === "upgrade" && a.key === "air") {
    if (!b.air[team] || b.airLv[team] >= RT.airMax) return "bad";
    if (b.money[team] < RT.airCost) return "money";
    b.money[team] -= RT.airCost;
    b.airLv = b.airLv.map((v, i) => (i === team ? v + 1 : v)); // a new array: rtPreview works on a shallow copy
    b.research = b.research.map((r, i) => (i === team ? { ...r, ad: b.airLv[team] + 1 } : r)); // air units 5 % cheaper per level
    return null;
  }
  if (a?.type === "upgrade" && a.key === "chip") {
    if (!b.chipLv[team]) return "bad";
    const price = chipNext(b, team);
    if (price === null) return "built";
    if (b.money[team] < price) return "money";
    b.money[team] -= price;
    b.chipLv[team]++;
    return null;
  }
  if (a?.type === "upgrade") {
    if (!b.oilLv[team]) return "bad";
    const price = oilNext(b, team);
    if (price === null) return "built";
    if (b.money[team] < price) return "money";
    b.money[team] -= price;
    b.oilLv[team]++;
    return null;
  }
  if (a?.type === "sell" && a.res === "chips") {
    const n = Math.min(Math.floor(b.chips[team]), a.n);
    if (!(n >= 1)) return "chips";
    b.chips = b.chips.map((v, i) => (i === team ? v - n : v)); // a new array: rtPreview works on a shallow copy
    payIn(b, team, n * RT.chipPrice, "chipSales");
    return null;
  }
  if (a?.type === "sell") {
    const n = Math.min(Math.floor(b.oil[team]), a.n);
    if (!(n >= 1)) return "oil";
    b.oil[team] -= n;
    b.money[team] += n * oilPriceOf(b, team);
    b.st = { ...b.st, oilSold: bumpNum(b.st.oilSold, team, n), oilSales: bumpNum(b.st.oilSales, team, n * oilPriceOf(b, team)) };
    return null;
  }
  if (a?.type === "gnss") {
    if (a.on !== true && a.on !== false) return "bad";
    if (a.on && !b.sat[team]) return "bad";
    if (a.on && b.money[team] < gnssPrice(b, team)) return "money";
    if (a.on === b.gnss[team]) return null;
    if (b.tick - b.gnssAt[team] < gnssLockOf(b, team)) return "gnsslock";
    b.gnssAt = b.gnssAt.map((v, i) => (i === team ? b.tick : v));
    b.gnss = b.gnss.map((v, i) => (i === team ? a.on : v)); // new array: rtPreview works on a shallow copy
    return null;
  }
  if (a?.type === "exitsel") { // choose which finished large tunnel exit is the spawn point; id -1 = spawn at the base again (Ben 19.12.2026)
    if (a.id === -1) { b.exitSel = b.money.map((_, i) => (i === team ? -1 : b.exitSel?.[i] ?? null)); return null; }
    const u = b.units.find((q) => q.id === a.id);
    if (!u || own(u) !== team || (!UNITS[u.t].exit && !(u.t === "spw" && u.stn === 2)) || u.dead || u.home || u.cons > 0) return "bad";
    b.exitSel = b.money.map((_, i) => (i === team ? u.id : b.exitSel?.[i] ?? null)); // a new array: rtPreview works on a shallow copy
    return null;
  }
  if (a?.type === "truck") return truckApply(b, team, a); // the spawn truck: set up here, pack up
  if (a?.type === "demolish") { // tear down an own emplacement: gone with the next step, the team gets RT.demolishBack of its price
    let u = b.units.find((q) => q.id === a.id);
    if (u?.t === "tux") u = b.units.find((q) => q.id === u.pair); // either end tears the whole tunnel down
    if (!u || own(u) !== team || u.dead || u.home || !UNITS[u.t].bld || u.t === "mgx" || u.ib || !fortCards(true).includes(u.t) || u.roof !== undefined) return "bad";
    if ((b.raze ?? []).includes(u.id)) return "bad";
    b.raze = [...(b.raze ?? []), u.id]; // a new array: rtPreview works on a shallow copy and must not touch the real state
    return null;
  }
  if (a?.type === "kill") { // Delete key (Bene 26.12.2026, new "Classic"): own units die with the next step, nothing is paid back
    if (!b.alt || !Array.isArray(a.ids)) return "bad";
    const ids = new Set(a.ids), hit = b.units.filter((u) => ids.has(u.id) && own(u) === team && killable(u) && !(b.kill ?? []).includes(u.id));
    if (!hit.length) return "bad";
    b.kill = [...(b.kill ?? []), ...hit.map((u) => u.id)]; // a new array: rtPreview works on a shallow copy
    return null;
  }
  if (a?.type === "fortup") { // upgrade one own emplacement by one level against money (Bene 19.12.2026)
    const u = b.units.find((q) => q.id === a.id);
    if (!u || own(u) !== team || u.dead || u.home || !FORT_KINDS.has(u.t) || !UNITS[u.t].bld || u.roof !== undefined) return "bad";
    const cost = fortUpCost(u, b.alt);
    if (cost === null || (b.fup ?? []).some((f) => f.id === u.id)) return "bad";
    if (b.money[team] < cost) return "money";
    b.money[team] -= cost;
    b.fup = [...(b.fup ?? []), { id: u.id, cost }]; // a new array: rtPreview shares the unit objects, so the level is applied at the start of the next step
    return null;
  }
  if (a?.type === "houseup") { // an upgrade of a held house: roof emplacement, garrison or bunker plates (house-up.js)
    const err = houseUpCheck(b, team, a);
    if (err) return err;
    if (needsJunta(a.key, b.factions?.[team], b.research?.[team])) return "junta";
    if (isRoofKey(a.key)) { // a roof emplacement counts to the limits of the fortifications
      if (fortCount(b, team) >= RT.maxForts) return "forts";
      if (kindCount(b, team, a.key) >= RT.maxPerFort) return "kind";
    }
    houseUpBook(b, team, a);
    return null;
  }
  if (a?.type === "bossmove") { // the Cartel boss is to move to another house of this side (houses.js bossMove, done in the next house step)
    if (!bossMoveOk(b, team, a.k)) return "bad";
    b.bmove = b.money.map((_, i) => i).map((i) => (i === team ? a.k : b.bmove?.[i] ?? null));
    return null;
  }
  if (a?.type === "man") { // an own soldier takes position behind a free block of sandbags or HESCO (wall.js)
    const u = b.units.find((q) => q.id === a.id), w = b.units.find((q) => q.id === a.w);
    if (!u || own(u) !== team || !canMan(u) || !w || w.team !== u.team || !isWall(w.t) || w.dead || w.home) return "bad";
    const man = wallIndex(b.units).men.get(w.id);
    if (man) return man === u ? null : "manned";
    if (b.pv) return null; // rtPreview shares the unit objects with the real match
    manBlock(u, w);
    return null;
  }
  if (a?.type === "unman") { // and leaves it again
    const u = b.units.find((q) => q.id === a.id);
    if (!u || own(u) !== team || u.cov === undefined || u.dead) return "bad";
    if (!b.pv) leaveWall(u);
    return null;
  }
  if (a?.type === "tac") { // tactic mode of own units (tactics.js): ids that do not fit (dead, foreign, no mode possible) are skipped, an error only if none fits
    if (!stratOk(b, a.mode) || !Array.isArray(a.ids)) return "bad";
    if (a.mode === TAC.TAKE && !toTake(b, team, a.to)) return "goalno";
    const ids = new Set(a.ids); let hit = b.units.filter((u) => ids.has(u.id) && own(u) === team && tacOk(u));
    if (!hit.length) return "bad";
    if (b.alt) { hit = hit.filter((u) => tacFits(a.mode, u)); if (!hit.length) return "modeno"; } // the others keep the strategy they have
    if (a.mode === TAC.POST) { // behind the nearest free blocks of sandbags or HESCO; who finds none goes on as before
      const pairs = postPairs(b.units, hit);
      if (!pairs.length) return hit.some((u) => u.cov !== undefined) ? null : "nopost";
      if (!b.pv) for (const [u, w] of pairs) manBlock(u, w);
      return null;
    }
    if (b.pv) return null; // rtPreview shares the unit objects with the real match: writing u.tac here would change the real simulation
    for (const u of hit) {
      if (u.cov !== undefined) leaveWall(u); // any other strategy takes him out of his position
      if (tacOf(u) === a.mode && u.to === a.to) continue; // to: the goal of "conquer", nothing with the others
      if (a.mode === TAC.HOLD) u.hat = b.tick; // only a hit after the order ends it
      if (u.tq !== undefined) u.tq = undefined;
      if (u.qg !== undefined) u.qg = undefined; // conquer: the house of the block and the patrol start afresh
      if (u.qp !== undefined) u.qp = undefined;
      if (u.gd !== undefined) u.gd = undefined;
      if (a.to !== undefined || u.to !== undefined) { u.to = a.to; u.at = false; }
      u.tac = a.mode; // 0 is written as 0 (no delete: the shape of the unit stays)
      if (u.tg !== undefined) u.tg = null;
      if (u.hg !== undefined) u.hg = null;
      if (u.hgx !== undefined) u.hgx = undefined;
      if (u.pat !== undefined) u.pat = undefined;
      if (u.cp !== undefined) { u.cs = 0; u.cp = undefined; u.sk = undefined; u.sx = undefined; u.sy = undefined; u.ar = 0; u.rtn = 0; u.cw = undefined; u.sd = 0; } // = campLeave in sim.js
    }
    return null;
  }
  if (a?.type === "tacnext") { // mode of the next waves of this side (b.tacNext[team], missing = 0): every new unit that can have a mode gets it when it spawns
    if (!stratOk(b, a.mode)) return "bad";
    if (a.mode === TAC.TAKE && !toTake(b, team, a.to)) return "goalno";
    if (a.mode === TAC.FLEE) return "noretreat"; // new units stand at the base already
    if (a.to || b.tacTo) b.tacTo = b.money.map((_, i) => (i === team ? a.to ?? null : b.tacTo?.[i] ?? null)); // the goal of "conquer" for new units, until it is taken (conquerStep)
    b.tacNext = b.money.map((_, i) => i).map((i) => (i === team ? a.mode : b.tacNext?.[i] ?? 0)); // a new array: rtPreview works on a shallow copy
    return null;
  }
  if (a?.type === "spawn") {
    if (!Number.isFinite(a.y)) return "bad";
    b.spawnY[team] = clampSpawnY(a.y, team, b.duo, b.ch, b.pad);
    return null;
  }
  return "bad";
}

/** Burns oil for one tick. Motorized units only move with at least 1 oil in the storage, whatever the towers produce (b.dry).
 *  Aircraft crash when the storage is empty and they burn more than is produced. */
function burnOil(b, team) {
  const need = oilDemand(b, team);
  b.st.oilMade[team] += oilRate(b, team) * DT;
  b.st.oilUsed[team] += need * DT;
  const have = b.oil[team] + (oilRate(b, team) - need) * DT;
  b.oil[team] = Math.max(0, have);
  b.dry[team] = need > 0 && have < 1;
  if (have <= 0 && need > oilRate(b, team)) for (const u of b.units) if (own(u) === team && !u.dead && UNITS[u.t].air && UNITS[u.t].fuel) u.hp = 0;
}

/** Units whose time is up are beamed away (no corpse, no wreck), before the next wave comes out. */
/** The Elite Sicarios go with their boss (Bene 19.12.2026): once he is dead they are beamed away. Checked a few times a second. */
function guardsGo(b, ev) {
  if (!b.units.some((u) => u.esc !== undefined && !u.dead)) return;
  const bosses = new Set(b.units.filter((o) => !o.dead && o.hp > 0 && WEAPONS[o.w]?.boss).map((o) => o.id)); // the living Cartel bosses in the field, in a car, in the hideout
  for (const o of b.units) for (const c of o.cargo ?? []) bosses.add(c.id);
  for (const t of playersOf(b)) { const ins = b.hz?.inside?.[t]; if (ins) bosses.add(ins.u.id); }
  b.units = b.units.filter((u) => {
    if (u.esc === undefined || u.dead || u.home || bosses.has(u.esc)) return true;
    beamAway(b, ev, u);
    return false;
  });
}
/** The Smuggler's round (Bene 23.12.2026, V665): with a warehouse of his player he loads up to 10 diamond shards at the own line, carries them to the warehouse, drops them, walks
 *  back and is paid at the line for what he carried, then loads again. The warehouse gone on the way there: back to the line, the shards go back into the store. Without a
 *  warehouse and with nothing to bring home he is an ordinary man on foot. */
function smuggleStep(b, ev) {
  const dep = [];
  let box = null;
  for (const u of b.units) {
    if (!WEAPONS[u.w]?.smug || u.dead || u.home) continue;
    const p = own(u), i = (dep[p] ??= depotOf(b, p)), dir = u.team === 0 ? 1 : -1;
    if (i < 0 && !u.sh && !u.dl) { u.sm = undefined; continue; }
    const line = u.team === 0 ? RT.smugLine : b.w - RT.smugLine;
    u.ly ??= Math.max(60, Math.min((b.ch ?? RT.h) - 60, u.y)); // the lane he loads in
    if (u.sh > 0 && i >= 0) {
      const c = b.city[i], [gx, gy] = gaps(c, u.x, u.y);
      if (gx * gx + gy * gy <= RT.smugReach * RT.smugReach) { u.dl = u.sh; u.sh = 0; } // dropped: now back for the money
    } else if ((u.x - line) * dir <= 40) {
      if (u.sh > 0) { b.shards = b.shards.map((v, k) => (k === p ? v + u.sh : v)); u.sh = 0; } // no warehouse to take them to any more
      if (u.dl > 0) {
        const pay = u.dl * RT.shardValue * (b.research?.[p]?.fracht ? 1.5 : 1); // "Double freight": 50 % more
        b.money[p] += pay; b.st.income[p] += pay; b.st.smug[p]++; b.st.smugPay[p] += pay; gain(b, p, pay * XP.cash);
        ev.push({ k: "bounty", team: u.team, own: u.own, id: u.id, x: u.x, y: u.y, air: 0, amount: pay });
        u.dl = 0;
        if (u.lt !== undefined) u.tt = b.tick - u.lt; // how long his round took
      }
      // no new load for a man whose time would be up on the way (his last round tells him): delivered shards with nobody left to collect would be lost
      const stays = u.born === undefined || u.tt === undefined || sitLife(b, p, RT.lifeCycles) * RT.ticks - (b.tick - u.born) >= u.tt;
      if (i >= 0 && !u.sh && stays && b.shards[p] >= 1) { u.sh = Math.min(RT.shardCarry, Math.floor(b.shards[p])); u.lt = b.tick; b.shards = b.shards.map((v, k) => (k === p ? v - u.sh : v)); }
    }
    if (u.sh > 0 && i >= 0) { const c = b.city[i]; u.sm = { x: c.x - dir * (c.hw + 30), y: c.y }; continue; } // to the gate, which faces the own base
    box ??= cityBox(b.city);
    const edge = u.team === 0 ? box.x0 - 100 : box.x1 + 100; // still in the town: first out of it on the own side (the paths are searched inside the town only)
    u.sm = (u.x - edge) * dir > 20 ? { x: edge, y: u.ly } : { x: line, y: u.ly };
  }
}

function expire(b, ev) {
  b.units = b.units.filter((u) => {
    if (u.born === undefined || u.vet || b.tick - u.born < sitLife(b, own(u), RT.lifeCycles) * RT.ticks) return true; // vet: a veteran stays (probe-army.js)
    if (u.dead && !u.home && REPAIRABLE.has(u.t) && u.deadAt !== undefined && b.tick - u.deadAt < RT.wreckTicks) return true; // a wreck lies its 60 s whatever the age of the unit
    if (u.sh > 0 && !u.dead) b.shards = b.shards.map((v, k) => (k === own(u) ? v + u.sh : v)); // a smuggler whose time is up: what he still carries stays in the store
    beamAway(b, ev, u);
    return false;
  });
}
/** Takes a unit off the field like one whose time is up: counted into the statistics, `expire` event, `dead` so that whoever aims at it lets go (the caller removes it from b.units). */
function beamAway(b, ev, u) {
  if (!u.dead && !u.home) ev.push({ k: "expire", u });
  foldUnit(b.st, u, u.dead && !u.home);
  foldStat(b, u);
  u.dead = true;
}

/** "Conquer" names a goal, no other strategy does. */
const toFits = (a) => (a.mode === TAC.TAKE ? goalId(a.to) : a.to === undefined);
/** Can this player send units to it now? */
const toTake = (b, team, id) => { const g = targetOf(b, id); return !!g && g.own !== sideOf(team) && !(g.kind === "house" && b.alt); }; // ordinary houses are ordered by the block (b<n>)
/** One card appears at (x, y); counts its units and tier points into `sum`. wv: the number of the squad it belongs to (squad.js). */
function putCard(b, team, key, x, y, ev, sum, wv) {
  const fwd = sideOf(team) === 0 ? 1 : -1;
  for (const [ox, oy] of key === "rek" ? (b.research[team].wehr ? REK.offWehr : REK.off) : [[0, 0]]) { // wehr (Wehrpflicht-Dekret): three men on a card instead of two // the squad of Krasny Vektor: two men round the place of one
    const at = b.alt && (ox || oy) ? cityFreeNear(b, 0, x + fwd * ox, y + oy) : { x: x + fwd * ox, y: y + oy }; // the men beside the place: not inside a house either
    const u = simUnit(b, { id: b.nid++, ...spawnOf(key), ...mark(b, team), ...at }, b.rng() * 0.5);
    u.born = b.tick;
    if (wv !== undefined) { u.wv = wv; sum.u[key] = (sum.u[key] ?? 0) + 1; }
    u.card = key;
    { const ft = b.research[team].fit?.[key], f = ft && fitFx(ft); if (f) { u.ft = ft; if (f.hp !== 1) { u.mh = Math.round(u.mh * f.hp); u.hp = u.mh; } /* whole health, as the card window shows it */ } } // the workshop (fits.js): what this player bolted onto the type
    if (b.alt && TIER_ALT[key]) u.tier = TIER_ALT[key]; // its points go by the tier of this mode
    if (b.tacNext?.[team] && b.tacNext[team] !== TAC.POST && tacFits(b.tacNext[team], u)) { u.tac = b.tacNext[team]; if (b.tacTo?.[team]) u.to = b.tacTo[team]; } // 0 is never written: old replays stay the same
    b.st.spawned[team][key] = (b.st.spawned[team][key] ?? 0) + 1;
    if (b.cxp) toLevel(b, u, true); // it appears on the level of its type
    b.units.push(u);
    if (b.tacNext?.[team] === TAC.POST) for (const [q, w] of postPairs(b.units, [u])) manBlock(q, w); // straight to a free position, if there is one
    sum.n++; sum.p += tierPoints(u) || 1;
    ev.push({ k: "spawn", u });
  }
}

/** Spawns what is ordered at the barracks of a team (order of the cards, so it is the same everywhere). The order stands: the counters stay, every tick brings the same units again, and the spawn costs nothing (paid once when clicked). */
function spawnQueue(b, team, ev, order = b.queue[team]) {
  const side = sideOf(team);
  const sum = { n: 0, p: 0 }; let j = 0; // sum: units and tier points of the wave that appears now (b.waves, the wave symbols of the unit menu)
  const total = UNIT_CARDS.reduce((n, key) => n + (order[key] ?? 0), 0), post = sitPost(b, team);
  for (const key of UNIT_CARDS) {
    for (let n = order[key] ?? 0; n > 0; n--, j++) {
      const row = Math.floor(j / RT.rowSize);
      const col = j % RT.rowSize;
      const fwd = side === 0 ? 1 : -1;
      const ex = post ?? spawnExit(b, team); // an outpost (situation card) or a finished large tunnel exit is the new spawn point
      const x = ex ? Math.max(60, Math.min(b.w - 60, ex.x - fwd * row * 80)) : (side === 0 ? RT.inset : b.w - RT.inset) - fwd * row * 80;
      // each row is centred on the arrow, also a row that is not full
      const inRow = Math.min(RT.rowSize, total - row * RT.rowSize);
      const y = ex ? Math.max(60, Math.min(b.ch - 60, ex.y + (col - (inRow - 1) / 2) * 84)) : b.spawnY[team] + (col - (inRow - 1) / 2) * 84;
      putCard(b, team, key, x, y, ev, sum);
    }
  }
  if (sum.n) { const rec = { t: b.tick, ...sum }; b.waves = b.money.map((_, i) => i).map((i) => (i === team ? [...(b.waves?.[i] ?? []), rec].slice(-10) : b.waves?.[i] ?? [])); } // a new array: rtPreview works on a shallow copy
}

/** Books the content of a supply crate for the side that took it (probe.js; one against one: the side is the player). */
function giveLoot(b, team, key, ev) {
  const L = PROBE.loot[key], tank = PROBE.loot.tank[b.factions[team]];
  if (key === "money" || (key === "tank" && !tank)) payIn(b, team, PROBE.loot.money.n); // no tank for a match without factions
  else if (key === "points") b.town[team] += L.n * pointsMult(b);
  else if (key === "strike") b.vouch = b.vouch.map((v, i) => (i === team ? L.n : v));
  else if (key === "supply") { b.oil[team] += L.oil; if (b.factions[team] === "freedom") b.scrap[team] += L.scrap; else b.chips[team] += L.chips; }
  else {
    const u = simUnit(b, { id: b.nid++, ...spawnOf(tank), ...mark(b, team), x: team ? b.w - RT.inset : RT.inset, y: b.spawnY[team] }, b.rng() * 0.5);
    u.born = b.tick; u.card = tank;
    b.st.spawned[team][tank] = (b.st.spawned[team][tank] ?? 0) + 1;
    b.units.push(u);
    ev.push({ k: "spawn", u });
  }
}

/** Who holds the middle: more own units on the enemy half than the enemy has on ours (by count). */
export function townValue(b) {
  const v = [0, 0];
  if (!b.city?.length) return v;
  const t = cityBox(b.city);
  for (const u of b.units) if (u.x > t.x0 && u.x < t.x1) v[u.team] += tierPoints(u); // all that move, aircraft too; the town is a band across the whole width
  return v;
}
/** How many units of each side are in the town (the same kind of units as townValue counts). */
export function townCount(b) {
  const n = [0, 0];
  if (!b.city?.length) return n;
  const t = cityBox(b.city);
  for (const u of b.units) if (u.x > t.x0 && u.x < t.x1 && tierPoints(u) > 0) n[u.team]++;
  return n;
}
/** Who holds the town: the side with more tier value inside it; null when level (or without a town). */
export function townHolder(b) {
  const v = townValue(b);
  return v[0] > v[1] ? 0 : v[1] > v[0] ? 1 : null;
}

/** Kills, losses and damage of one team so far (what already left the match plus what is still in it) and the money it spent. */
function totals(b, team) {
  let kills = 0, lost = 0, dmg = 0;
  for (const c of Object.values(b.st.byCard[team] ?? {})) { kills += c.kills; lost += c.lost; dmg += c.dmg; }
  for (const u of b.units) {
    if (own(u) !== team || !u.card) continue;
    const s = b.stat[u.id];
    if (s) { kills += s.kills; dmg += s.dmg; }
    if (u.dead && !u.home) lost += 1;
  }
  const spent = spentOf(b, team, startOf(b));
  return { kills, lost, dmg: Math.round(dmg), spent: Math.round(spent) };
}

/** One point of the history (what the graphs of the statistics page show), per team: living mobile units by tier [I, II, III, IV] on the field and
 *  inside the town band, combat strength, town points, money, income per second, oil, chips, workers. Pure reading of the state. */
export function sample(b) {
  const field = [[0, 0, 0, 0], [0, 0, 0, 0]], town = [[0, 0, 0, 0], [0, 0, 0, 0]];
  const box = b.city?.length ? cityBox(b.city) : null;
  for (const u of b.units) {
    const p = tierPoints(u);
    if (!p) continue;
    field[u.team][p - 1]++;
    if (box && u.x > box.x0 && u.x < box.x1) town[u.team][p - 1]++;
  }
  const power = strength(b).total;
  if (b.duo) { // the statistics page compares the two sides: the partners together
    const sum = (i, f) => Math.round(f(i) + f(i + 2));
    return { t: b.tick, holder: b.holder, teams: [0, 1].map((i) => { const p = totals(b, i), q = totals(b, i + 2); return { field: field[i], town: town[i], power: Math.round(power[i]), kills: p.kills + q.kills, lost: p.lost + q.lost, dmg: p.dmg + q.dmg, spent: p.spent + q.spent,
      queue: sum(i, (k) => queueTotal(b.queue[k])), townPts: Math.round(b.town[i]), money: sum(i, (k) => b.money[k]), inc: sum(i, (k) => rate(b, k)), oil: sum(i, (k) => b.oil[k]), chips: sum(i, (k) => b.chips[k]), workers: sum(i, (k) => b.workers[k]) }; }) };
  }
  return { t: b.tick, holder: b.holder, teams: [0, 1].map((i) => ({ field: field[i], town: town[i], power: Math.round(power[i]), ...totals(b, i), queue: queueTotal(b.queue[i]), townPts: Math.round(b.town[i]), money: Math.round(b.money[i]), inc: Math.round(rate(b, i)), oil: Math.round(b.oil[i]), chips: Math.round(b.chips[i]), workers: b.workers[i] })), ...(b.probe && b.hz ? { houses: [...b.hz.n] } : {}) }; // houses: for the sentence about the turning point (probe-ui.js)
}

/** Factors of the score at the end: by the third of the field a unit has reached (seen from its own end), and for the breakthrough. */
export const SCORE = { thirds: [1, 1.5, 2], through: 10, bonus: 10 }; // bonus: added once for a win by breakthrough
/** How far a unit has advanced from its own end of the field. */
export const advance = (b, u) => (u.team === 0 ? u.x : b.w - u.x);
/** Points of a unit: its tier; 0 for whatever does not count (emplacements, the dead, empty vehicles). */
export const tierPoints = (u) => (mobile(u) ? u.tier ?? TIER[WEAPONS[u.w]?.boss ? "bos" : u.w || u.t] ?? (u.t === "sol" ? 1 : 0) : 0);
/** The balance of forces during the match: tier points of the living units per team. */
export function points(b) {
  const p = [0, 0];
  for (const u of b.units) p[u.team] += tierPoints(u);
  return p;
}
/** The foremost ground unit of each team, as distance from its own end (0 without one). It decides at the time limit. */
export function front(b) {
  const f = [0, 0];
  for (const u of b.units) if (mobile(u) && !noEnd(u)) f[u.team] = Math.max(f[u.team], advance(b, u));
  return f;
}
/** The combat strength at the end of a match: tier points times the factor of where each unit stands, plus the winner's bonus for a breakthrough. */
export function strength(b) {
  const total = [0, 0], units = [[], []];
  for (const u of b.units) {
    const pts = tierPoints(u);
    if (!pts) continue;
    const d = advance(b, u), through = !noEnd(u) && d > b.w - RT.zone;
    const f = through ? SCORE.through : SCORE.thirds[d >= (b.w * 2) / 3 ? 2 : d >= b.w / 3 ? 1 : 0];
    units[u.team].push({ x: u.x, y: u.y, air: !!UNITS[u.t].air, key: u.w || u.t, d, pts, f, val: pts * f, through });
    total[u.team] += pts * f;
  }
  const bonus = [0, 1].map((t) => (b.winner === t && units[t].some((u) => u.through) ? SCORE.bonus : 0) + koBonus(b, t));
  const town = [b.town?.[0] ?? 0, b.town?.[1] ?? 0];
  return { total: [total[0] + bonus[0] + town[0], total[1] + bonus[1] + town[1]], units, bonus, town };
}

/** Where a team may build emplacements: from its own end up to its foremost ground unit, as [lo, hi]; null without one. */
export function fortZone(b, player) { const team = sideOf(player); // the front of the side, the partner's units included
  // up to the foremost own ground unit, the biker included (he never crosses the last line, `noEnd`, but he is ahead)
  let front = null;
  for (const u of b.units) if (u.team === team && mobile(u) && !UNITS[u.t].air && (front === null || (team === 0 ? u.x > front : u.x < front))) front = u.x;
  if (front === null) return null;
  const [lo, hi] = team === 0 ? [RT.fortMargin, front] : [front, b.w - RT.fortMargin];
  return lo <= hi ? [lo, hi] : null;
}

/** The zone for one kind of emplacement: the large tunnel exit may go no further than the own edge of the town (Ben 17.12.2026). */
export function fortZoneFor(b, team, key) {
  const z = fortZone(b, team), side = sideOf(team);
  if (!z || key !== "tex" || !b.city?.length) return z;
  const box = cityBox(b.city);
  const [lo, hi] = side === 0 ? [z[0], Math.min(z[1], box.x0)] : [Math.max(z[0], box.x1), z[1]];
  return lo <= hi ? [lo, hi] : null;
}
/** Where the own units appear: the finished large tunnel exit, else null (the barracks). */
export const spawnExit = (b, team) => {
  const mine = b.units.filter((u) => own(u) === team && UNITS[u.t].exit && !u.dead && !u.home && !(u.cons > 0));
  const sel = b.exitSel?.[team];
  if (sel === -1) return null; // the side chose the base
  return mine.find((u) => u.id === sel) ?? mine[0] ?? null; // the chosen exit, else the first finished one
};

/** What a yard building costs this team (a faction can make it cheaper). */
export const buildPrice = (b, team, key) => ((key === "fact" || key === "air") && CHEAP_WORKS.includes(b.factions?.[team] ?? "") ? RT.buildCostCheap : (b.alt ? RT.altBuildCost[key] : undefined) ?? RT.buildCost[key]) * (key === "sat" ? (b.fac?.[team]?.sat ?? 1) : 1);
/** Money per second of the GNSS licence for this team. */
export const gnssPrice = (b, team) => RT.gnssCost * (b.fac?.[team]?.gnss ?? 1);
/** Ticks the GNSS licence cannot be switched after an order. */
export const gnssLockOf = (b, team) => RT.gnssLock;
/** Cooldown of a tactic in ticks (the research that shortened it is gone, 19.12.2026). */
export const coolOf = (b, team, base) => base;
/** Seconds until this player may order one of the strikes of tac-new.js again. */
export const tacNewWait = (b, team, key) => Math.max(0, Math.ceil(((b.tacAt?.[key]?.[team] ?? -1e9) + coolOf(b, team, TAC_NEW[key].cool * 60) - b.tick) * DT));

/** Income per second of a team now. */
/** The deployment limit of a team: 30, and 40 while its Cartel boss is moved in (Bene 18.12.2026). */
export const maxQueueOf = (b, team) => baseQueueOf(b) + (bossIn(b, team) ? BOSS.queue : 0) + (b.research?.[team]?.supply ? 4 : 0) + (b.research?.[team]?.pax ? 5 : 0) - sitPlaces(b, team); // Pax Mafiosa: +5 places // supply (Nachschubkette): +4 places
/** The places of a standing order without any bonus: 30, two against two 20 for each player (Bene 22.12.2026). */
export const baseQueueOf = (b) => (b?.duo ? RT.maxQueueDuo : RT.maxQueue);
/** Money per second from research that depends on the state of the game: bribes (per held house), interest on the balance (concept 18.12.2026). */
export function researchIncome(b, team) {
  const r = b.research?.[team];
  if (!r) return 0;
  let m = 0;
  const held = b.hz?.n?.[sideOf(team)] ?? 0;
  if (r.schmier) m += Math.min(3000, held * 60); // Schmiergeld-Netz: 60 per house
  if (r.gazprom) m += (b.oilLv?.[team] ?? 0) * RT.gazprom; // Gazprom shares: per oil tower level
  if (r.konto) m += Math.min(r.pax ? 3000 : 2000, Math.max(0, b.money[team]) * 0.0015); // Schwarzgeld-Konto: 0.15 % of the balance per second
  return m;
}
// Classic Alternativ (research.spot, squad.js) pays 100 instead of 250, its research in the same proportion (140 instead of 350)
export const extortPer = (b, team) => { const r = b.research?.[team]; return Math.round((r?.erpresserring ? 350 : EXT.rate) * (r?.spot ? EXT.alt : 1)); };
export const baseIncome = (b, team) => b.alt ? RT.altIncome : RT.income + (b.fac?.[team]?.income ?? 0);
export const bossIncome = (b, team) => BOSS.income * bossGain(b, team);
/** The share of income a side gets on top: the square, and in the new "Classic" more than half of the houses; both add up. */
export const incomeMore = (b, side) => (b.bonusOf[side] ? sitSquare(b, RT.bonus) : 0) + (halfOf(b, side) ? RT.bonus : 0);
export const rate = (b, team) => (b.alt && sitDry(b, team) ? 0 : ((b.fac?.[team]?.noIncome ? (b.alt ? baseIncome(b, team) : 0) : baseIncome(b, team) + b.workers[team] * workerPay(b, team) * (b.research?.[team]?.stim ? 1.25 : 1)) + researchIncome(b, team)) * (1 + incomeMore(b, sideOf(team))) * (bossIn(b, team) ? 1 + bossIncome(b, team) : 1) + extortRate(b, team, extortPer(b, team)) - (b.meth?.[team] ? RT.methUpkeep[b.methLv[team] || 1] : 0) + sitTax(b, team) + boonCash(b, sideOf(team)) + starVal(b.research?.[team], "inc")); // the racketeers' take is part of the income (no bonus on it); the drug lab only costs its upkeep (it makes diamond shards)

/** One tick of construction: emplacements become ready, finished yard buildings start to work. */
function construct(b, ev) {
  for (const u of b.units) if (u.cons > 0 && !u.dead && --u.cons === 0) ev.push({ k: "built", u });
  for (const team of playersOf(b)) for (const key of Object.keys(b.study[team])) {
    if (--b.study[team][key] > 0) continue;
    delete b.study[team][key];
    b.research = b.research.map((r, i) => (i === team ? { ...r, [key]: true } : r));
    if (!orderKeys(key, b.factions?.[team]).some((k) => b.study[team][k] !== undefined)) ev.push({ k: "researched", ...mark(b, team), key }); // one message for a package
  }
  for (const team of playersOf(b)) for (const key of Object.keys(b.works[team])) {
    if (--b.works[team][key] > 0) continue;
    delete b.works[team][key];
    if (key === "oil") b.oilLv[team] = 1;
    else { b[key][team] = true; if (key === "meth") b.methLv[team] = 1; if (key === "chip") b.chipLv[team] = 1; if (key === "fact") { b.factLv[team] = 1; b.research = b.research.map((r, i) => (i === team ? { ...r, fd: 1 } : r)); } if (key === "air") b.research = b.research.map((r, i) => (i === team ? { ...r, ad: 1 } : r)); }
    ev.push({ k: "built", ...mark(b, team), key });
  }
}

/** One simulation tick (1/60 s): the sim, income, the 20-second spawn, the middle bonus and the win check. */
/** Ordered emplacement upgrades are applied: one level more, health grows by the ratio of the levels (the price paid counts for the refund). */
function fortUps(b) {
  if (!b.fup?.length) return;
  for (const { id, cost } of b.fup) {
    const u = b.units.find((q) => q.id === id);
    if (!u || u.dead || (u.lv ?? 1) >= 3) continue;
    levelUp(u, cost);
  }
  b.fup = [];
}
/** What the Delete key may destroy: everything of one's own but the Cartel boss and his car (he never comes back). */
export const killable = (u) => !u.dead && !u.home && !UNITS[u.t].keep && !WEAPONS[u.w]?.boss;
/** Units their owner destroys (Delete key): no refund, and the wreck holds no scrap (`sd`), else Nunca Voltar would get a part of the price back that way. */
function killStep(b) {
  if (!b.kill?.length) return;
  for (const id of b.kill) {
    const u = b.units.find((q) => q.id === id);
    if (!u || !killable(u)) continue;
    if (UNITS[u.t].tunnel && u.pair !== undefined) { // both ends go at once; the men inside come up
      const o = b.units.find((q) => q.id === u.pair);
      for (const q of [u, o]) if (q) { q.home = true; q.torn = true; }
      continue;
    }
    u.sd = 1; u.hp = 0; u.killer = undefined;
  }
  b.kill = [];
}
/** Emplacements ordered torn down die now (no one gets a bounty for it); the team gets part of the price back. */
function tearDown(b) {
  if (!b.raze?.length) return;
  for (const id of b.raze) {
    const u = b.units.find((q) => q.id === id);
    if (!u || u.dead) continue;
    b.money[own(u)] += (u.paid ?? cardPrice(u.t)) * RT.demolishBack;
    if (u.t === "tun") { // gone at once, both ends; the men inside come up (tunnelStep)
      u.home = true; u.torn = true;
      const exit = b.units.find((q) => q.id === u.pair);
      if (exit) exit.home = true;
      continue;
    }
    u.hp = 0;
  }
  b.raze = [];
}

export function rtStep(b, ev = []) {
  if (b.over) return;
  if (b.tug) return tugStep(b, ev);
  if (b.hold) { sitHold(b, ev); return; } // the new "Classic": both choose a situation card, nothing else moves
  fortUps(b);
  for (const team of playersOf(b)) trimQueue(b, team);
  tearDown(b);
  killStep(b);
  houseUpStep(b);
  if (b.hz?.ids.length) smuggleStep(b, ev);
  construct(b, ev);
  for (const team of playersOf(b)) burnOil(b, team);
  for (const s of b.strikes) {
    if (s.tick === b.tick) ev.push({ k: "jet", x: s.x, y: s.y, team: s.team, ...(s.nd ? { nd: 1 } : {}) });
    else if (b.tick === s.tick + Math.round((STRIKE.from - STRIKE.fall) / DT)) { // the bomb leaves the jet (view only): from where the jet of strike-fx.js is
      const dir = s.team === 0 ? 1 : -1, v = Math.max(STRIKE.cruise, ((dir > 0 ? s.x : b.w - s.x) + STRIKE.edge) / (STRIKE.pre + STRIKE.past));
      ev.push({ k: "bmbdrop", x: s.x - dir * v * (STRIKE.fall + STRIKE.past), y: s.y, x1: s.x, y1: s.y, z0: STRIKE.height, T: STRIKE.fall, team: s.team, strike: 1 });
    }
  }
  for (const n of b.nukes) if (n.tick === b.tick) ev.push({ k: "nuke", x: n.x, y: n.y, team: n.team });
  for (const g of b.gunships) if (g.tick === b.tick) ev.push({ k: "gunship", team: g.team });
  for (let i = b.bomb; i < b.bombs.length; i++) if (b.bombs[i].from === b.tick) ev.push({ k: "gunfire", x: b.bombs[i].x, y: b.bombs[i].y, gun: b.bombs[i].gun, team: b.bombs[i].team });
  for (const e of b.emps) {
    if (e.tick === b.tick) ev.push({ k: "empset", x: e.x, y: e.y, team: e.team });
    if (b.tick - e.tick === Math.round(EMP.delay / DT)) ev.push({ k: "emphit", x: e.x, y: e.y, team: e.team });
  }
  tacNewStep(b, ev, (team, key, x, y) => putCard(b, team, key, x, y, ev, { n: 0, p: 0, u: {} }), (u) => { foldUnit(b.st, u, false); foldStat(b, u); });
  harden(b);
  mendFits(b);
  stepBattle(b, ev);
  if (b.tick % 60 === 0) {
    for (const u of b.units) if (u.dead && u.deadAt === undefined) u.deadAt = b.tick;
    b.units = b.units.filter((u) => {
      if (!u.dead || b.tick - u.deadAt < (REPAIRABLE.has(u.t) ? RT.wreckTicks : RT.corpseTicks)) return true;
      foldUnit(b.st, u, true);
      foldStat(b, u);
      return false;
    });
  }
  for (const team of playersOf(b)) if (b.meth[team] && b.tick % RT.shardTicks[b.methLv[team] || 1] === 0) b.shards[team]++; // the drug lab: a diamond shard every 5 / 2.5 / 1.25 s
  if (b.tick % RT.payTicks === 0) { // money is booked in steps of 0.2 s: income in, the GNSS licence out
    const dt = RT.payTicks * DT;
    for (const team of playersOf(b)) b.chips[team] += chipRate(b, team) * dt; // microchips from the chip factory
    extortPay(b, dt, (t) => extortPer(b, t), ev); // the Cartel's racketeers at their houses
    for (const team of playersOf(b)) { b.money[team] += rate(b, team) * dt; b.st.income[team] += rate(b, team) * dt; b.st.extorted[team] += extortRate(b, team, extortPer(b, team)) * dt; gain(b, team, extortRate(b, team, extortPer(b, team)) * dt * XP.cash); /* statistics: money extorted */ }
    for (const team of playersOf(b)) if (b.gnss[team]) { // the licence lapses when the money runs out
      if (b.money[team] >= gnssPrice(b, team) * dt) { b.money[team] -= gnssPrice(b, team) * dt; b.st.gnssPaid[team] += gnssPrice(b, team) * dt; }
      else { b.gnss[team] = false; ev.push({ k: "gnssOff", ...mark(b, team) }); }
    }
  }
  if (bossCarStep(b, ev)) b.units = b.units.filter((u) => !u.gone || (beamAway(b, ev, u), false)); // the boss and his guards get out of the SUV at their house; the empty car stays until he dies
  const seen = ev.length; // `ev` may hold earlier ticks
  houseStep(b, ev); // taking houses, points per second, the share of houses decides the income bonus (b.holder, b.bonusOf)
  plazaStep(b, ev); // Classic Alternativ: the big square and the two bonus houses
  if (b.cxp) takeGain(b, ev.slice(seen));
  postStep(b, ev); // the filling stations and radio masts in front of the town
  dropStep(b, ev, (team, key) => giveLoot(b, team, key, ev)); // the supply crate (only in Classic)
  conquerStep(b); // the strategy "conquer" ends where its goal is taken or gone
  if (b.tick % 6 === 0) guardsGo(b, ev);
  houseKnow(b); // what each side knows of the owners of houses (the fog hides who took a house)
  if (b.tick % RT.sampleTicks === 0) b.series.push(sample(b));
  if (b.tick % RT.ticks === 0) {
    expire(b, ev);
    for (const team of playersOf(b)) spawnQueue(b, team, ev, nowWave(b, team));
    if (b.sit) for (const o of b.sit.on) if (o.post > 0) o.post--;
  }
  if (b.alt) { truckStep(b, ev); recStep(b, ev); }
  if (b.calls?.length) squadsOut(b, ev);
  if (b.probe) { vetStep(b, ev); sitStep(b, ev, { rearm: (t) => { for (const key of Object.keys(b.queue[t])) while (b.queue[t][key] > 0) takeBack(b, t, key, 10); }, wave: (t, order) => spawnQueue(b, t, ev, order),
    // the new "Classic": units a card brings (free, from the base), vehicles on loan, their leaving, shells
    bring: (t, all) => { let room = SQUAD.cap - fieldCount(b, t); const units = {}; for (const [k, n] of Object.entries(all)) { const each = fieldPoints(b, t, k), m = Math.min(n, Math.floor(room / each)); if (m > 0) { units[k] = m; room -= m * each; } } if (Object.keys(units).length) b.calls = [...(b.calls ?? []), { team: t, units, line: null, gift: 1 }]; },
    loan: (t, units, until, at) => { const [l0, l1] = squadLine(b.spawnY[t], b.spawnY[t], spawnRange(t, b.duo, b.ch, b.pad)), from = b.nid, spots = squadSpots(units, l0, l1), mid = spots.reduce((a, s) => a + s.y, 0) / (spots.length || 1); // at: where the parachutes come down
      for (const s of spots) { const p = at ? cityFreeNear(b, UNITS[s.key].huge ? 2 : 1, at.x, Math.max(60, Math.min(b.ch - 60, at.y + s.y - mid))) : { x: t ? b.w - RT.inset : RT.inset, y: s.y }; putCard(b, t, s.key, p.x, p.y, ev, { n: 0, p: 0 }); } for (const u of b.units) if (u.id >= from) { u.loan = until; u.xpd = 1; u.sitSeen = 1; u.sd = 1; } }, // no XP, no bounty, no salvage, no scrap for what was never paid
    away: (u) => { beamAway(b, ev, u); b.units = b.units.filter((q) => q !== u); },
    shells: (l) => { b.bombs = [...b.bombs.slice(b.bomb), ...l].sort((p, q) => p.tick - q.tick); b.bomb = 0; },
  }); }
  // a ground unit that gets into the enemy end strip is used up and scores points by its tier (no longer ends the match)
  if (!b.sand) for (const u of b.units) { // (a map of the editor has no end strips)
    if (!mobile(u) || noEnd(u) || u.cons > 0) continue;
    if ((u.team === 0 ? u.x - (b.w - RT.zone) : RT.zone - u.x) <= 0) continue;
    const p = (u.card === "rek" ? REK.through : HOUSE.through[tierPoints(u)] ?? 0) * pointsMult(b); // a recruit is worth less than his tier: three of them come on one card
    b.town[u.team] += p;
    u.home = true; u.through = true;
    ev.push({ k: "home", u }, { k: "through", team: u.team, pts: p, x: u.x, y: u.y });
  }
  if (koStep(b, ev)) return; // every house for 90 s: win by K.O. (ko.js)
  // the first side to goalOf(b) points wins (both in the same tick: the higher); at the time limit (not in the new "Classic") the higher score wins; level: whose foremost ground unit is closer to the enemy end; level again: the higher combat strength, then team 0
  if (b.town[0] >= goalOf(b) || b.town[1] >= goalOf(b)) {
    b.winner = b.town[0] >= b.town[1] ? 0 : 1;
    b.over = true;
    ev.push({ k: "win", team: b.winner });
    return;
  }
  if (b.tick >= RT.timeLimit && !b.sand && !b.alt) { // the new "Classic" has no time limit (Bene 01.01.2027): points or K.O. end it
    if (b.town[0] !== b.town[1]) b.winner = b.town[0] > b.town[1] ? 0 : 1; // Bene 19.12.2026: the points (houses) alone crown the winner; strength is only looked at on a tie (and is calculated as before)
    else { const f = front(b), s = strength(b).total; b.winner = f[0] !== f[1] ? (f[0] > f[1] ? 0 : 1) : s[0] >= s[1] ? 0 : 1; }
    b.over = true;
    ev.push({ k: "win", team: b.winner, time: true });
    return;
  }
}

/** Runs the match up to `tick`, applying the logged actions (b.log: [{ tick, team, a }] sorted by tick) before the step of their tick. */
/** How the match of a team will look once its orders are through: those logged for a later tick and those still on their way to
 *  the server (`pending`). Runs them through the real rules on a copy, so the bars show at once what was clicked and refuse
 *  what the rules would refuse. The match itself is not touched. */
export function rtPreview(b, team, pending = []) {
  const p = {
    ...b, rng: () => 0.5, money: [...b.money], oil: [...b.oil], oilLv: [...b.oilLv], airLv: [...b.airLv], air: [...b.air], methLv: [...b.methLv], shards: [...b.shards], factLv: [...b.factLv], chip: [...b.chip], chips: [...b.chips], scrap: [...b.scrap], chipLv: [...b.chipLv], lab: [...b.lab], sat: [...b.sat], meth: [...b.meth], fact: [...b.fact], gnss: [...b.gnss], gnssAt: [...b.gnssAt], strikeAt: [...b.strikeAt], gunAt: [...b.gunAt], gunships: [...b.gunships], nukeAt: [...b.nukeAt], nukes: [...b.nukes], empAt: [...b.empAt], emps: [...b.emps], research: [...b.research], study: b.study.map((s) => ({ ...s })), works: b.works.map((w) => ({ ...w })),
    workers: [...b.workers], spawnY: [...b.spawnY], exitSel: b.money.map((_, i) => b.exitSel?.[i] ?? null), bombs: [...b.bombs], strikes: [...b.strikes], units: [...b.units], queue: b.queue.map((q) => ({ ...q })), qlog: b.queue.map((_, i) => [...(b.qlog?.[i] ?? [])]),
  };
  p.pv = true; // preview: orders that would write into shared unit objects (tac) only check
  for (let i = b.li; i < b.log.length; i++) if (b.log[i].team === team) rtApply(p, team, b.log[i].a);
  for (const a of pending) rtApply(p, team, a);
  return p;
}

export function rtAdvance(b, tick, ev = []) {
  while (sitNow(b) < tick && !b.over) { // (equal to b.tick wherever the match never stands still)
    while (b.li < b.log.length && b.log[b.li].tick <= sitNow(b)) {
      const e = b.log[b.li++];
      rtApply(b, e.team, e.a);
    }
    rtStep(b, ev);
    if (b.tug && b.tick % SUM_TICKS === 0) noteSum(b); // "Tauziehen" online: both browsers compare these (tug-sum.js)
    if (b.tug?.v2 && b.tick % RECAP_TICKS === 0) noteRecap(b); // the course of the match for the end screen (display only)
  }
}

/** Seconds until the next spawn tick. */
export const tickIn = (b) => (RT.ticks - (b.tick % RT.ticks)) * DT;

/** Actions are scheduled this many ticks ahead (0.5 s; tests and the default), so that every browser can apply them at the same tick without going back. */
export const LEAD = 30;
/** What the server really adds (Bene 27.12.2026: orders felt late): 0.15 s between people, 0.05 s when only one person plays, the same time at every speed. An order that arrives later than that
 *  is still right, the browser plays the last moment again (rt-session.js, push) and then stays a little further behind. */
export const leadOf = (solo, speed = 1) => (solo ? 3 : 9) * (speed || 1);
/** Speeds of the match (the clock runs this many times as fast). */
export const SPEEDS = [1, 2, 3];
/** Tick of the match at server time t: from startAt at 60 per second, or, after a change of speed, from the tick and time of that change
 *  at `speed` times 60 per second. Server and browsers use this one function, so both count the same ticks. */
export function clockTick(c, t) {
  if (!c.speedAt) return ((t - c.startAt) / 1000) * 60;
  return c.speedTick + ((t - c.speedAt) / 1000) * 60 * (c.speed || 1);
}

const isUnits = (o) => { const l = o && typeof o === "object" && !Array.isArray(o) ? Object.entries(o) : []; return l.length >= 1 && l.every(([k, n]) => UNIT_CARDS.includes(k) && Number.isInteger(n) && n >= 1 && n <= SQUAD.cap); };
/** Cheap shape check of an action (the rules check the rest when it is applied). */
export function rtValid(a, max = WIDEST) {
  if (a?.type === "queue") return (UNIT_CARDS.includes(a.key) || TUG_NEW.includes(a.key)) && /* TUG_NEW: the units that exist in "Tauziehen" only; rtApply refuses them elsewhere */ (a.d === 1 || a.d === -1) && (a.n === undefined || (Number.isInteger(a.n) && a.n >= 1 && a.n <= 1000));
  if (a?.type === "deploy") return isUnits(a.units) && (a.y1 === undefined ? a.y2 === undefined : [a.y1, a.y2].every((y) => Number.isFinite(y) && y >= 0 && y <= max.h));
  if (a?.type === "man") return [a.id, a.w].every((i) => Number.isInteger(i) && i >= 0);
  if (a?.type === "basegun") return true;
  if (a?.type === "unman") return Number.isInteger(a.id) && a.id >= 0;
  if (a?.type === "fort") return fortCards(true).includes(a.key) && Number.isFinite(a.x) && Number.isFinite(a.y) && (a.key !== "tun" || (Number.isFinite(a.x2) && Number.isFinite(a.y2)));
  if (a?.type === "build") return a.key !== "lab" && (Object.hasOwn(YARD, a.key) || a.key === "fact" || a.key === "air");
  if (a?.type === "strike") return Number.isFinite(a.x) && a.x >= 0 && a.x <= max.w && Number.isFinite(a.y) && a.y >= 0 && a.y <= max.h && (a.x2 === undefined || (Number.isFinite(a.x2) && a.x2 >= 0 && a.x2 <= max.w && Number.isFinite(a.y2) && a.y2 >= 0 && a.y2 <= max.h));
  if (a?.type === "emp" || a?.type === "lend" || isTacNew(a?.type)) return Number.isFinite(a.x) && a.x >= 0 && a.x <= max.w && Number.isFinite(a.y) && a.y >= 0 && a.y <= max.h;
  if (a?.type === "research") return Object.hasOwn(RT.research, a.key);
  if (a?.type === "star") return STAR_KEYS.includes(a.key);
  if (a?.type === "gunship") return true;
  if (a?.type === "nuke") return Number.isFinite(a.x) && a.x >= 0 && a.x <= max.w && Number.isFinite(a.y) && a.y >= 0 && a.y <= max.h;
  if (a?.type === "shot") return (a.gun === 0 || a.gun === 1) && Number.isFinite(a.x) && a.x >= 0 && a.x <= max.w && Number.isFinite(a.y) && a.y >= 0 && a.y <= max.h;
  if (a?.type === "upgrade") return a.key === undefined || a.key === "chip" || a.key === "air" || a.key === "fact" || a.key === "meth";
  if (a?.type === "bossmove") return Number.isInteger(a.k) && a.k >= 0 && a.k < 1000;
  if (a?.type === "worker" || a?.type === "sitnew") return true;
  if (a?.type === "ignite" || a?.type === "flood") return true; // "Tauziehen" only: rtApply refuses it elsewhere
  if (a?.type === "fence") return true; // "Tauziehen": the own barbed wire up or down
  if (a?.type === "breaker" || a?.type === "seal") return true; // "Tauziehen" (fortifications), as above
  if (a?.type === "keep") return a.dir === undefined || a.dir === "wall" || a.dir === "guns" || a.dir === "spark";
  if (a?.type === "speed") return SPEEDS.includes(a.v);
  if (a?.type === "sit") return a.i === 0 || a.i === 1 || a.i === 2;
  if (a?.type === "now") return UNIT_CARDS.includes(a.key) && (a.d === 1 || a.d === -1);
  if (a?.type === "gnss") return a.on === true || a.on === false;
  if (a?.type === "sell") return Number.isInteger(a.n) && a.n >= 1 && a.n <= 1_000_000;
  if (a?.type === "give") return (a.res === "money" || a.res === "oil" || a.res === "chips" || a.res === "scrap") && Number.isInteger(a.amount) && a.amount !== 0 && (a.res === "money" || a.amount > 0) && Math.abs(a.amount) <= 1_000_000_000 && Number.isInteger(a.to) && a.to >= 0 && a.to <= 3;
  if (a?.type === "spawn") return Number.isFinite(a.y) && a.y >= 0 && a.y <= max.h;
  if (a?.type === "demolish" || a?.type === "fortup") return Number.isInteger(a.id);
  if (a?.type === "exitsel") return Number.isInteger(a.id);
  if (a?.type === "truck") return Number.isInteger(a.id) && a.id >= 0 && (a.on === true || a.on === false);
  if (a?.type === "kill") return Array.isArray(a.ids) && a.ids.length >= 1 && a.ids.length <= 300 && a.ids.every((i) => Number.isInteger(i) && i >= 0);
  if (a?.type === "tac") return (tacMode(a.mode) || tacAlt(a.mode)) && Array.isArray(a.ids) && a.ids.length >= 1 && a.ids.length <= 300 && a.ids.every((i) => Number.isInteger(i) && i >= 0) && toFits(a);
  if (a?.type === "lvup") return hasLevels(a.key);
  if (a?.type === "hold") return a.on === true || a.on === false; // "Tauziehen": saving the deliveries
  if (a?.type === "rush") return true; // "Tauziehen": the assault
  if (a?.type === "tierup" || a?.type === "workerup") return true; // workerup: "Tauziehen" only
  if (a?.type === "lvl") return typeof a.key === "string" && a.key.length <= 8; // "Tauziehen": the level of a card, tugCheck judges it
  if (a?.type === "blast") return typeof a.key === "string" && a.key.length <= 10 && Number.isFinite(a.x) && Number.isFinite(a.y); // "Tauziehen": a tactical strike
  if (a?.type === "tacnext") return (tacMode(a.mode) || tacAlt(a.mode)) && toFits(a); // rtApply takes these in the new "Classic" only
  if (a?.type === "houseup") return Number.isInteger(a.i) && a.i >= 0 && UP.keys.includes(a.key);
  return false;
}

/** A log entry for an action, to be applied at `tick` (the server stamps it with its clock + LEAD); null if the action is malformed. */
export function rtEntry(tick, team, a, max) { // max: {w, h} of a match on another map, else the widest field of the Classic
  if (!rtValid(a, max) || !Number.isInteger(team) || team < 0 || team > 3) return null;
  const clean = {
    fort: () => ({ type: "fort", key: a.key, x: Math.round(a.x), y: Math.round(a.y), ...(a.key === "wire" ? { r: (a.r | 0) & 3 } : {}), ...(a.key === "tun" ? { x2: Math.round(a.x2), y2: Math.round(a.y2) } : {}) }),
    queue: () => ({ type: "queue", key: a.key, d: a.d, ...(a.n > 1 ? { n: a.n } : {}) }),
    man: () => ({ type: "man", id: a.id, w: a.w }), unman: () => ({ type: "unman", id: a.id }),
    basegun: () => ({ type: "basegun" }),
    lend: () => ({ type: "lend", x: Math.round(a.x), y: Math.round(a.y) }),
    sit: () => ({ type: "sit", i: a.i }), sitnew: () => ({ type: "sitnew" }), speed: () => ({ type: "speed", v: a.v }), now: () => ({ type: "now", key: a.key, d: a.d }),
    deploy: () => ({ type: "deploy", units: { ...a.units }, ...(a.y1 === undefined ? {} : { y1: Math.round(a.y1), y2: Math.round(a.y2) }) }),
    keep: () => ({ type: "keep", ...(a.dir ? { dir: a.dir } : {}) }), breaker: () => ({ type: "breaker" }), seal: () => ({ type: "seal" }),
    hold: () => ({ type: "hold", on: a.on }), rush: () => ({ type: "rush" }),
    ignite: () => ({ type: "ignite" }), fence: () => ({ type: "fence" }), flood: () => ({ type: "flood" }), lvup: () => ({ type: "lvup", key: a.key }), tierup: () => ({ type: "tierup" }), lvl: () => ({ type: "lvl", key: a.key }), blast: () => ({ type: "blast", key: a.key, x: a.x, y: a.y }), workerup: () => ({ type: "workerup" }),
    build: () => ({ type: "build", key: a.key }),
    upgrade: () => ({ type: "upgrade", ...(a.key === "chip" || a.key === "air" || a.key === "fact" || a.key === "meth" ? { key: a.key } : {}) }),
    gnss: () => ({ type: "gnss", on: a.on }),
    worker: () => ({ type: "worker", ...(a.d === -1 ? { d: -1 } : {}) }),
    sell: () => ({ type: "sell", n: a.n, ...(a.res === "chips" ? { res: "chips" } : {}) }),
    spawn: () => ({ type: "spawn", y: Math.round(a.y) }),
    demolish: () => ({ type: "demolish", id: a.id }),
    fortup: () => ({ type: "fortup", id: a.id }),
    exitsel: () => ({ type: "exitsel", id: a.id }), truck: () => ({ type: "truck", id: a.id, on: a.on }),
    tacnext: () => ({ type: "tacnext", mode: a.mode, ...(a.to ? { to: a.to } : {}) }),
    kill: () => ({ type: "kill", ids: [...new Set(a.ids)].sort((x, y) => x - y) }),
    tac: () => ({ type: "tac", ids: [...new Set(a.ids)].sort((x, y) => x - y), mode: a.mode, ...(a.to ? { to: a.to } : {}) }),
    houseup: () => ({ type: "houseup", i: a.i, key: a.key }),
    bossmove: () => ({ type: "bossmove", k: a.k }),
    give: () => ({ type: "give", res: a.res, amount: a.amount, to: a.to }),
    emp: () => ({ type: "emp", x: Math.round(a.x), y: Math.round(a.y) }),
    ...(isTacNew(a.type) ? { [a.type]: () => ({ type: a.type, x: Math.round(a.x), y: Math.round(a.y) }) } : {}),
    research: () => ({ type: "research", key: a.key }),
    star: () => ({ type: "star", key: a.key }),
    strike: () => ({ type: "strike", x: Math.round(a.x), y: Math.round(a.y), ...(a.x2 !== undefined ? { x2: Math.round(a.x2), y2: Math.round(a.y2) } : {}) }),
    gunship: () => ({ type: "gunship" }),
    nuke: () => ({ type: "nuke", x: Math.round(a.x), y: Math.round(a.y) }),
    shot: () => ({ type: "shot", gun: a.gun, x: Math.round(a.x), y: Math.round(a.y) }),
  }[a.type];
  return { tick, team, a: clean() };
}

/** Logs an action for tick + lead on this match (used by the browser that plays the bot and by tests). */
export function rtSchedule(b, team, a, lead = LEAD) {
  if (b.over) return null;
  const e = rtEntry(b.tick + lead, team, a, b.mapId ? { w: b.w, h: b.ch } : undefined);
  if (e) b.log.push(e);
  return e;
}

/** A soldier is told to go behind a block (action "man", strategy POST). */
function manBlock(u, w) {
  leaveWall(u);
  u.cov = w.id;
  if (u.tac) u.tac = 0;
  if (u.cp !== undefined) { u.cp = undefined; u.sk = undefined; u.sx = undefined; u.sy = undefined; u.ar = 0; u.rtn = 0; u.cw = undefined; u.sd = 0; } // = campLeave in sim.js
}

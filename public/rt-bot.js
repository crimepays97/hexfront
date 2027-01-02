// The computer opponent of the real-time match (docs/packages/bot-stufen.md). It runs in the browser of the human player (the server only
// relays) and plays through the same orders as a human: a few seconds before each spawn tick `botPlan` orders cards, builds up the
// economy and sets the spawn arrow; every few seconds `botReact` places emplacements and drops air strikes (medium and up).
// It only looks at what a human sees: units on the field, money, oil, its own orders. Never at the orders of the enemy.
// Levels: easy | medium | hard | veryhard. What it knows about the game (measured in test/bot-arena.mjs):
//  - an order stands: a card bought once spawns every 20 s, so money turns into army early, and workers (+500/s for 20,000 and rising)
//    pay for themselves within a few waves;
//  - cheap infantry is the most cost-efficient army; assault rifle beats submachine gun, submachine gun beats sniper, sniper beats rifle;
//  - the Javelin only hurts machines and aircraft, anti-aircraft only aircraft: buy them against what the enemy actually has;
//  - waves that leave the barracks at random places arrive one by one: one lane, one mass.
import { researchCost } from "./research-tree.js";
import { oilPriceOf, clampSpawnY, own, sideOf, spawnRange, maxQueueOf, chipNext, deployCheck, fortCheck, fortZone, oilDemand, oilNext, oilRate, queueTotal, RT, rtSchedule, workerPrice, workerYield } from "./rt.js";
import { fuelOf, STRIKE, UNITS } from "./sim.js";
import { botCard } from "./situation.js";
import { botNow } from "./probe-army.js";
import { bossWaits } from "./houses.js";
import { depotOf, houseUpCheck, UP } from "./house-up.js";
import { REC } from "./recruit-house.js";
import { cardPrice, priceIn, chipPrice, needsJunta, placesOf, UNIT_CARDS, TIER, tierShut, unitChips, unitOpen, unitPrice, unitScrap } from "./rt-cards.js";
import { hasLevels, starInfo, tierInfo, typeInfo } from "./type-levels.js";

/** The strands of the research star the bot takes (new "Classic"), in this order at equal stage. */
const BOT_STARS = ["dmg", "hp", "inc", "arm"];
/** Ticks before the spawn tick from which the bot orders. */
export const BOT_LEAD_TICKS = 4 * 60;
export const BOT_LEVELS = ["easy", "medium", "hard", "veryhard"];

/** The knobs of each level (the arena changes them to compare variants: test/bot-arena.mjs, env BOT_TUNE). */
export const BOT_TUNE = {
  easy: {
    // a dummy to learn on (Bene 18.12.2026): it spends little, keeps a small standing order (`cap` places, a unit takes 1, 3 or 5 by its tier), hires hardly any workers and fields only cheap infantry
    spend: 0.3, cap: 8,
    hire: 1, hireShare: 0.3, workers: 2, payback: 110, // workers hired per wave, the largest share of the money one hire may cost, how many in all, longest payback (s)
    counter: 0.3, // how strongly the mix follows the enemy army
    lane: false, // all waves from one lane
    forts: 0, strike: false, strikeF: 1, danger: 1800, exact: false, spread: true, // random spawn arrow like before
    base: { ak: 6, uzi: 3, gl: 2, flame: 1, snp: 1, jav: 1 },
  },
  medium: {
    spend: 0.95, hire: 2, hireShare: 0.6, workers: 14, payback: 180, counter: 0.7, lane: true, forts: 2, strike: false, strikeF: 1, danger: 1800, exact: false, spread: false,
    base: { ak: 5, uzi: 4, snp: 1.5, gl: 1, flame: 1, jav: 0.8, tec: 0.8 },
  },
  hard: {
    // von Hand eingestellt (docs/papers/data/hard-by-hand.json)
    spend: 1, hire: 3, hireShare: 0.6, workers: 40, payback: 260, counter: 1, lane: true, forts: 5, strike: true, strikeF: 1, danger: 1800, exact: true, spread: false,
    base: { ak: 5, uzi: 4, snp: 2, tec: 1 },
  },
  veryhard: {
    // Ergebnis des Trainings (docs/papers/, 6 Generationen): schlug die handgeschriebene Stufe in der Messung 10:0
    spend: 0.97, hire: 3, hireShare: 0.7, workers: 44, payback: 146, counter: 1.39, lane: true, forts: 5, strike: true, strikeF: 1.14, danger: 1833, exact: true, spread: false,
    base: { ak: 5.45, uzi: 3.69, snp: 1.31, gl: 0.46, flame: 0.14, jav: 1.6, tec: 0.8, kol: 1.66, mini: 0.56, dro: 0.59, mas: 0.2 },
  },
};

/** True from BOT_LEAD_TICKS before the spawn tick on; order once per botPeriod. */
export const botDue = (b) => b.tick % RT.ticks >= RT.ticks - BOT_LEAD_TICKS;
export const botPeriod = (b) => Math.floor(b.tick / RT.ticks);

const alive = (u) => !u.dead && !u.home && u.hp > 0;
const mobile = (u) => alive(u) && !u.empty && !UNITS[u.t].bld && !UNITS[u.t].immobile;
const kindOf = (u) => (u.t === "sol" ? u.w || "none" : u.t);

/** What the bot can see: both armies by kind, where the fronts are, where the enemy mass stands. */
export function scout(b, player) {
  const team = sideOf(player); // two against two: the partner's army counts as the own one
  const I = { en: {}, me: {}, enN: 0, meN: 0, enArmor: 0, enAir: 0, enFront: null, meFront: null, enY: [], enFortY: [], clusters: [] };
  for (const u of b.units) {
    if (!mobile(u)) continue;
    const mine = u.team === team, k = kindOf(u), side = mine ? I.me : I.en;
    side[k] = (side[k] ?? 0) + 1;
    if (mine) I.meN++; else I.enN++;
    if (!mine) {
      if (UNITS[u.t].armor) I.enArmor++;
      if (UNITS[u.t].air) I.enAir++;
      if (!UNITS[u.t].air) I.enY.push(u.y);
    }
    if (!UNITS[u.t].air) {
      // front = the unit furthest towards the enemy end (for the bot) / towards the bot end (for the enemy)
      const ahead = team === 0 ? (mine ? u.x : -u.x) : (mine ? -u.x : u.x);
      if (mine) { if (I.meFront === null || ahead > I.meFront.a) I.meFront = { a: ahead, x: u.x, y: u.y }; }
      else if (I.enFront === null || ahead < I.enFront.a) I.enFront = { a: ahead, x: u.x, y: u.y };
    }
  }
  I.enY.sort((p, q) => p - q);
  return I;
}
const medianY = (ys, d) => (ys.length ? ys[Math.floor(ys.length / 2)] : d);

/** Weights of the cards: the level's base mix, bent towards what beats the enemy army. */
function weights(L, I, faction) {
  const w = { ...L.base }, n = Math.max(1, I.enN), c = L.counter;
  const sh = (k) => (I.en[k] ?? 0) / n, shSnp = ((I.en.snp ?? 0) + (I.en.snk ?? 0) + (I.en.rsn ?? 0) + (I.en.fco ?? 0)) / n; // all snipers count
  const add = (k, v) => { if (v > 0) w[k] = (w[k] ?? 0) + v * c; };
  add("ak", 9 * sh("uzi")); // assault rifle beats submachine gun
  add("uzi", 9 * shSnp); // submachine gun beats sniper
  add("snp", 9 * (sh("ak") + sh("gue"))); // sniper beats assault rifle
  if (I.enArmor >= 2) add("jav", 40 * (I.enArmor / n));
  if (I.enAir >= 2) { add("jav", 15 * (I.enAir / n)); add("ak", 4 * (I.enAir / n)); }
  if (faction === "freedom" && w.ak) { w.gue = (w.gue ?? 0) + w.ak; delete w.ak; } // the Rebels field the Guerillero instead of the assault trooper
  if (faction === "freedom" && w.snp) { w.rsn = (w.rsn ?? 0) + w.snp; delete w.snp; } // the Rebels field their own sniper
  if (faction === "cartel" && w.snp) { w.fco = (w.fco ?? 0) + w.snp; delete w.snp; } // La Familia fields the Francotirador
  if (faction === "krasny" && w.snp) { w.snk = (w.snk ?? 0) + w.snp; delete w.snp; } // Krasny Vektor fields the Ochotnik instead of the sniper
  if (faction) for (const k of Object.keys(w)) if (!unitOpen(k, faction)) delete w[k]; // every card belongs to one faction
  delete w.bos; // the Cartel boss is no card any more (Bene 21.12.2026)
  return Object.entries(w).filter(([, v]) => v > 0);
}

/** New "Classic": the tables above know few cards of most factions; with Tier I alone Krasny Vektor's bot had nothing to buy (Bene 27.12.2026). Every fighting card that is open gets at least a small weight. */
const NO_FILL = new Set(["bos", "smu", "erp", "grb", "med", "rad", "spw", "bmb"]), FILL = [0, 1, 0.5, 0.4, 0.2];
function fillWeights(ws, faction, res) {
  const have = new Set(ws.map(([k]) => k));
  return [...ws, ...UNIT_CARDS.filter((k) => !have.has(k) && !NO_FILL.has(k) && unitOpen(k, faction) && !needsJunta(k, faction, res)).map((k) => [k, FILL[TIER[k] ?? 1]])];
}

/** Returns the actions the bot orders now; `rnd` gives 0..1; `memo` is the bot's own notebook (not part of the match). */
export function botPlan(b, team, rnd, level = "easy", memo = {}) {
  const L = BOT_TUNE[level] ?? BOT_TUNE.easy, side = sideOf(team), [y0, y1] = spawnRange(team, b.duo, b.ch, b.pad); // team: the player this bot is; y0, y1: where its units may appear
  const I = scout(b, team);
  // what stands for the order: the counters of the standing order, or ("Classic Alternativ", squad.js) the living units, which stay
  const force = b.alt ? b.units.reduce((n, u) => { if (own(u) === team && u.card && u.born !== undefined && alive(u)) n[u.card] = (n[u.card] ?? 0) + 1; return n; }, {}) : b.queue[team];
  const res = b.alt ? b.research[team] : undefined, priceOf = (k) => (res ? unitPrice(k, b.factions?.[team], res) : cardPrice(k)), chipsOf = (k) => (res ? unitChips(k, b.factions?.[team], res) : chipPrice(k));
  const out = [];
  let budget = b.money[team], sold = 0;
  if (bossWaits(b, team)) { const k = b.hz.own.findIndex((o, i) => o === side && !b.hz.inside.some((s) => s?.k === i)); if (k >= 0) out.push({ type: "bossmove", k }); } // the Cartel boss in his hacienda goes to the first house this side holds
  const period = botPeriod(b);
  // the enemy stands close to the barracks: the army first, no economy now
  const danger = I.enFront !== null && (side === 0 ? I.enFront.x < L.danger : I.enFront.x > b.w - L.danger);
  // Krasny Vektor lives on its oil: sell what the army does not burn soon, then the economy in this order: derrick to level 3, the Gazprom shares, derrick to level 5.
  // Without danger, and once a small army stands in the order, the bot puts half of its free money aside for the next of these.
  if (b.factions?.[team] === "krasny") {
    const queued = b.alt ? 0 : Object.entries(b.queue[team]).reduce((a, [k, n]) => a + (UNITS[k]?.fuel ?? 0) * n, 0);
    const n = Math.floor(b.oil[team] - Math.max(0, oilDemand(b, team) + queued - oilRate(b, team)) * 60 - 20);
    if (n >= 1) {
      out.push({ type: "sell", n });
      sold = n * oilPriceOf(b, team);
      budget += sold;
    }
    const tower = b.works?.[team]?.oil ? null : oilNext(b, team), shares = !b.alt && !b.research?.[team]?.gazprom && b.study?.[team]?.gazprom === undefined; // new "Classic": no research
    const goal = tower !== null && b.oilLv[team] < 3 ? "tower" : shares ? "shares" : tower !== null && b.oilLv[team] < 5 ? "tower" : null;
    const cost = goal === "tower" ? tower : goal === "shares" ? researchCost("gazprom", b.factions?.[team]) : 0, had = Math.min(memo.save ?? 0, budget);
    memo.save = !goal || danger || queueTotal(force) < 3 ? 0 : Math.min(cost, had + (budget - had) / 2);
    if (goal && !danger && budget >= cost && (!b.alt || queueTotal(force) >= 3)) { // new "Classic": a tower costs little there, so a few units come first
      out.push(goal === "shares" ? { type: "research", key: "gazprom" } : b.oilLv[team] ? { type: "upgrade" } : { type: "build", key: "oil" });
      budget -= cost;
      memo.save = 0;
      if (goal === "tower") memo.towered = b.tick;
    } else budget -= memo.save;
  }
  // economy: a few workers per wave while they pay back quickly and do not eat the army's money
  const start = budget;
  for (let g = 0; g < Math.round(L.hire) && !danger && !b.fac?.[team]?.noWorkers; g++) { // the Cartel hires none
    const have = b.workers[team] + g;
    const hire = workerPrice(have - (b.free?.[team] ?? 0), b.factions?.[team], !!b.alt);
    if (have >= L.workers || hire > start * L.hireShare || hire > budget || hire / Math.max(1e-9, workerYield(b, team)) > L.payback) break;
    out.push({ type: "worker" });
    budget -= hire;
  }
  // the oil tower comes with the first machines; upgrades when the machines burn more than it delivers
  const price = oilNext(b, team);
  const queuedFuel = b.alt ? 0 : Object.entries(b.queue[team]).reduce((a, [k, n]) => a + (UNITS[k]?.fuel ?? 0) * n, 0);
  if (price !== null && price <= budget && !b.works?.[team]?.oil && memo.towered !== b.tick && (b.oilLv[team] ? oilDemand(b, team) + queuedFuel > oilRate(b, team) : queuedFuel > 0 || (L.spread && period > 0))) {
    out.push(b.oilLv[team] ? { type: "upgrade" } : { type: "build", key: "oil" });
    budget -= price;
  }
  // the chip factory: tier II and III cards cost microchips; built once the money allows it, upgraded while the chips are what holds the army back
  const chipPriceNow = b.chipLv[team] ? chipNext(b, team) : RT.chipCost[0];
  if (b.factions?.[team] !== "freedom" && b.factions?.[team] !== "cartel" && b.factions?.[team] !== "krasny" && chipPriceNow !== null && !b.works?.[team]?.chip && !danger && budget >= chipPriceNow + 150_000 && (b.chipLv[team] ? b.chips[team] < 125 && b.chipLv[team] < 3 + (level === "hard" ? 1 : 0) : b.money[team] >= 300_000)) {
    out.push(b.chipLv[team] ? { type: "upgrade", key: "chip" } : { type: "build", key: "chip" });
    budget -= chipPriceNow;
  }
  // the drug lab (Cartel only): is cheap now (10.000 $), so it is built as soon as the money is there and it is not in danger
  if (b.factions?.[team] === "cartel" && !b.meth?.[team] && !b.works?.[team]?.meth && !danger && budget >= RT.buildCost.meth + 100_000) {
    out.push({ type: "build", key: "meth" });
    budget -= RT.buildCost.meth;
  }
  // the smugglers' warehouse (La Familia): with a lab, on the held house nearest the own end; then one courier stays in the standing order (a new one every wave)
  let courier = false, keep = 0; // keep: a place of the standing order held free for the courier, the army would fill them all
  if (b.factions?.[team] === "cartel" && b.meth?.[team] && b.hz) {
    const has = depotOf(b, team) >= 0;
    if (!has && !danger && budget >= UP.depotPrice + 100_000) {
      const near = b.hz.ids.map((_, k) => k).filter((k) => b.hz.own[k] === side).sort((x, y) => (side === 0 ? b.hz.bb[x][0] - b.hz.bb[y][0] : b.hz.bb[y][1] - b.hz.bb[x][1]));
      const i = near.length ? b.hz.mem[near[0]].find((m) => !b.city[m].dead && !b.city[m].stall) : undefined;
      if (i !== undefined) { out.push({ type: "houseup", i, key: "depot" }); budget -= UP.depotPrice; }
    }
    if (has && !force.smu && budget >= priceOf("smu") && (b.alt || queueTotal(force) < maxQueueOf(b, team))) { courier = true; budget -= priceOf("smu"); }
    if (!courier && !force.smu) keep = 1;
  }
  // the recruiting house (La Familia, new "Classic"): on the held house nearest the enemy that is free for it
  if (b.alt && b.factions?.[team] === "cartel" && b.hz && !b.rec?.[team] && !danger && budget >= REC.price + 300_000) {
    const front = b.hz.ids.map((_, k) => k).filter((k) => b.hz.own[k] === side && !b.hz.cm?.[k]).sort((x, y) => (side === 0 ? b.hz.bb[y][1] - b.hz.bb[x][1] : b.hz.bb[x][0] - b.hz.bb[y][0]));
    const i = front.map((k) => b.hz.mem[k].find((m) => !b.city[m].dead && !b.city[m].stall)).find((m) => m !== undefined && !houseUpCheck(b, team, { i: m, key: "wrb" }));
    if (i !== undefined) { out.push({ type: "houseup", i, key: "wrb" }); budget -= REC.price; }
  }
  if (b.factions?.[team] !== "krasny" && b.oil[team] > 500) out.push({ type: "sell", n: Math.floor(b.oil[team]) - 300 });
  // the spawn arrow: one lane towards the enemy mass (hard, medium), or anywhere (easy)
  if (b.drop && b.tick < b.drop.at + 600) out.push({ type: "spawn", y: Math.round(clampSpawnY(b.drop.y, team, b.duo, b.ch, b.pad)) }); // a supply crate is coming (probe.js): the next waves march towards it
  else if (L.spread) out.push({ type: "spawn", y: Math.round(y0 + 200 + rnd() * (y1 - y0 - 400)) });
  else {
    memo.lane ??= (y0 + y1) / 2;
    const target = I.enY.length >= 3 ? medianY(I.enY, b.ch / 2) : (y0 + y1) / 2;
    memo.lane += (target - memo.lane) * 0.5;
    out.push({ type: "spawn", y: Math.round(clampSpawnY(memo.lane, team, b.duo, b.ch, b.pad)) });
  }
  budget = Math.min(budget, b.money[team] + sold - (memo.save ?? 0)) * L.spend;
  const ti = b.alt ? tierInfo(b, team) : null, tierWant = !!ti?.next, tierUp = tierWant && !danger && budget >= ti.cost; // the next tier comes first, a level of a type while he saves for it
  if (tierUp) { out.push({ type: "tierup" }); budget -= ti.cost; } else if (tierWant && !danger) budget *= 0.5; // what is missing is put aside by half
  const shut = (k) => !!ti && tierShut(k, tierUp ? { ...b.research[team], tr: ti.next } : b.research[team]);
  if (b.alt) { // commander points: the research star (a point, no money) and the levels of the unit types (the ready one of which the most is in the field; what is missing for it is put aside by half) take turns
    const up = !danger && !tierUp ? Object.keys(force).filter((k) => hasLevels(k)).map((k) => ({ k, n: force[k] * priceOf(k), i: typeInfo(b, team, k) })).filter((o) => o.i.ready && force[o.k] > 1).sort((x, y) => y.n - x.n || (x.k < y.k ? -1 : 1))[0] : undefined;
    const star = starInfo(b, team).strands.filter((s) => s.ready && BOT_STARS.includes(s.key)).sort((x, y) => x.stage - y.stage || BOT_STARS.indexOf(x.key) - BOT_STARS.indexOf(y.key))[0];
    const sum = (o) => Object.values(o ?? {}).reduce((n, l) => n + l, 0), ul = b.research[team].ul ?? {};
    if (star && (!up || budget < up.i.cost || sum(b.research[team].st) <= sum(ul) - Object.keys(ul).length)) out.push({ type: "star", key: star.key });
    else if (up && budget >= up.i.cost) { out.push({ type: "lvup", key: up.k }); budget -= up.i.cost; } else if (up && !tierWant) budget *= 0.5;
  }
  // cards: weighted random (easy, medium) or by the largest gap (hard), only as many machines as the oil lasts for
  let fuel = oilRate(b, team) + b.oil[team] / 60 - oilDemand(b, team) - queuedFuel;
  const ws0 = weights(L, I, b.factions?.[team]), ws = b.alt ? fillWeights(ws0, b.factions?.[team], b.research[team]) : ws0;
  const count = courier ? { smu: 1 } : {};
  let chips = b.chips[team]; // microchips left for this wave
  let scrap = b.scrap?.[team] ?? 0; // the Rebels' scrap left for this wave
  const room = Math.min(maxQueueOf(b, team), L.cap ?? 1e9) - (b.alt ? 0 : queueTotal(force)) - keep - (courier ? 1 : 0); // the standing order holds at most RT.maxQueue units
  for (let guard = 0; guard < 400; guard++) {
    const left = room - queueTotal(count, b.alt); // places still free: a unit takes 1, 3 or 5 by its tier
    const affordable = ws.filter(([k]) => !shut(k) && priceOf(k) <= budget && chipsOf(k) <= chips && unitScrap(k, b.factions?.[team], res) <= scrap && placesOf(k, b.alt) <= left && fuelOf(k, b.factions?.[team], b.research?.[team]) <= Math.max(0, fuel));
    if (!affordable.length) break;
    let pick;
    if (L.exact) {
      // the card whose share of the order is furthest below its weight
      let best = -1;
      const tot = affordable.reduce((a, [, v]) => a + v, 0);
      const have = Object.values(count).reduce((a, v) => a + v, 0) + 1;
      for (const [k, v] of affordable) {
        const gap = v / tot - (count[k] ?? 0) / have;
        if (gap > best) { best = gap; pick = k; }
      }
    } else {
      let r = rnd() * affordable.reduce((a, [, v]) => a + v, 0);
      pick = affordable[0][0];
      for (const [k, v] of affordable) if ((r -= v) < 0) { pick = k; break; }
    }
    count[pick] = (count[pick] ?? 0) + 1;
    budget -= priceOf(pick);
    chips -= chipsOf(pick);
    scrap -= unitScrap(pick, b.factions?.[team], res);
    fuel -= fuelOf(pick, b.factions?.[team], b.research?.[team]);
  }
  if (b.alt) { // one squad per turn, where the arrow would stand; what does not fit on the field any more stays away
    const y = out.findLast((a) => a.type === "spawn").y;
    while (Object.keys(count).length && ["fieldfull", "squadfull"].includes(deployCheck(tierUp ? { ...b, research: b.research.map((r, i) => (i === team ? { ...r, tr: ti.next } : r)) } : b, team, count))) { const k = Object.keys(count).at(-1); if (--count[k] < 1) delete count[k]; }
    return Object.keys(count).length ? [...out, { type: "deploy", units: count, y1: y, y2: y }] : out;
  }
  out.push(...botNow(b, team, budget, rnd)); // the instant order of Classic: what is left over
  // one action per card type (one message each), not one per unit
  return [...out, ...Object.entries(count).map(([key, n]) => ({ type: "queue", key, d: 1, n }))];
}

/** What the bot does between the waves (every few seconds): emplacements at its front, air strikes at dense groups (hard). */
export function botReact(b, team, rnd, level = "easy", memo = {}) {
  const L = BOT_TUNE[level] ?? BOT_TUNE.easy, side = sideOf(team);
  const out = [];
  if (b.sit?.open && !b.over) { const a = botCard(b, team, rnd); if (a) out.push(a); } // the situation cards of Classic
  if (b.over || (!L.forts && !L.strike)) return out;
  const I = scout(b, team);
  const money = b.money[team];
  if (L.strike && money >= priceIn("strike", b.alt) + 300_000 && b.tick - (memo.strikeAt ?? -1e9) > 20 * 60) {
    // the densest group of enemy ground units within the blast radius of a strike
    let best = null; const groups = [];
    for (const u of b.units) {
      if (!mobile(u) || u.team === side) continue;
      let value = 0;
      for (const e of b.units) if (mobile(e) && e.team !== side && Math.hypot(e.x - u.x, e.y - u.y) < 110) value += cardPrice(kindOf(e));
      if (best === null || value > best.value) best = { value, x: u.x, y: u.y };
      if (b.alt) groups.push({ value, x: u.x, y: u.y });
    }
    if (best && best.value >= priceIn("strike", b.alt) * 0.9 * L.strikeF) {
      memo.strikeAt = b.tick;
      // the new Classic: the second mark goes on the best group beside the first circle, without one on the same place
      const next = groups.filter((g) => Math.hypot(g.x - best.x, g.y - best.y) > STRIKE.r).reduce((m, g) => (!m || g.value > m.value ? g : m), null) ?? best;
      out.push({ type: "strike", x: Math.round(best.x), y: Math.round(best.y), ...(b.alt ? { x2: Math.round(next.x), y2: Math.round(next.y) } : {}) });
      return out;
    }
  }
  if (L.forts) {
    const have = b.units.filter((u) => own(u) === team && alive(u) && UNITS[u.t].bld && !UNITS[u.t].block && u.t !== "mgx").length;
    const zone = fortZone(b, team);
    if (have < L.forts && zone && I.enN >= 4) {
      // armour or aircraft in front: the anti-tank gun (hits aircraft too); otherwise the machine-gun nest, later artillery
      const flown = I.enAir >= 2 && !b.units.some((u) => own(u) === team && alive(u) && u.t === "flak"); // one air defense system once aircraft show up
      const key = I.enArmor + I.enAir >= 3 ? "pak" : "mg";
      const order = flown ? ["flak", "pak", "mg"] : key === "pak" ? ["pak", "mg", "mor"] : ["mg", "pak", "mor"];
      const x = side === 0 ? zone[1] - 120 : zone[0] + 120;
      const y = Math.max(60, Math.min(b.ch - 60, medianY(I.enY, b.ch / 2) + (rnd() - 0.5) * 300));
      for (const k of order) {
        if (money < cardPrice(k) + 100_000 || fortCheck(b, team, { key: k, x, y })) continue;
        out.push({ type: "fort", key: k, x: Math.round(x), y: Math.round(y) });
        break;
      }
    }
  }
  return out;
}
export { rtSchedule };

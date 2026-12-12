// price.js - Gesamtpreis- und Kaufplan-Logik des Tablets (Konzept 3.4). REINE Funktionen: kein DOM, kein Zugriff auf Spielzustand ausser dem Argument.
// Preis auf der Karte == Abbuchung des Servers (src/game/rules.ts). Quellen: UNITS/WEAPONS/MODS/statsOf aus sim.js (wie base.js), die Konstanten
// unten spiegeln rules.ts und base.js (WORKER, FACTORY) - test/price.test.ts vergleicht sie mit rules.ts.
import { statsOf, UNITS, WEAPONS } from './sim.js';

export const SOLDIER_COST = UNITS.sol.c;
export const WORKER = { cost: 100_000, pay: 50_000, max: 50 };
export const FACTORY = { cost: 1_500_000, upgrade: 750_000, max: 3, capacity: (level) => 30 * level, upkeep: 25_000 };
export const ECO_COST = 500_000;
export const STRIKE_COST = 1_500_000;
export const MAX_SOLDIERS = 60;
export const MAX_VEHICLES = 20;
export const MAX_LEVEL = 3;
/** Server limit for one recruit/weapons/hire action. */
export const MAX_BATCH = 10;
export const upgradeCost = (level) => 500_000 * level;
/** Each research level adds this share of damage and HP (sim.js: mul). */
export const LEVEL_BONUS = 0.35;

/*
 * state = { base: Unit[] (own yard/motor pool/crews, like view().base), field?: Unit[] (own deployed units), stock: {kit: n},
 *           lv: {kind: level}, workers: n, factory?: {level, made}|null, eco?: obj|null, strike?: obj|null }
 * card  = { kind: 'soldier' } | { kind: 'kit', w } | { kind: 'weapon', w } | { kind: 'worker' } | { kind: 'vehicle', t }
 *       | { kind: 'building', b: 'factory'|'eco' } | { kind: 'research', t } | { kind: 'strike' }
 * Result of totalPrice: { total, soldiers (soldiers bought with it), weapons (guns bought), blocked: null | reason }.
 * Reasons: 'qty', 'soldierLimit', 'vehicleLimit', 'workerLimit', 'max', 'owned'.
 */

const inYard = (state) => (state.base || []).filter((u) => u.t === 'sol' && u.at === 'base');
export const freeMen = (state) => inYard(state).filter((u) => !u.w).length;
export const soldierCount = (state) => [...(state.base || []), ...(state.field || [])].filter((u) => u.t === 'sol').length;
export const vehicleCount = (state) => [...(state.base || []), ...(state.field || [])].filter((u) => u.t !== 'sol').length;
export const stockOf = (state, w) => (state.stock && state.stock[w]) || 0;

const validQty = (n) => Number.isInteger(n) && n >= 1 && n <= MAX_BATCH;

/** Total price of one click on a card, including everything the click also buys. */
export function totalPrice(card, qty, state) {
  const n = qty ?? 1;
  const r = (total, soldiers = 0, weapons = 0, blocked = null) => ({ total, soldiers, weapons, blocked });
  switch (card.kind) {
    case 'soldier':
      return r(n * SOLDIER_COST, n, 0, !validQty(n) ? 'qty' : soldierCount(state) + n > MAX_SOLDIERS ? 'soldierLimit' : null);
    case 'weapon':
      return r(n * WEAPONS[card.w].c, 0, n, validQty(n) ? null : 'qty');
    case 'kit': {
      // Free recruits in the yard are used first; only the missing soldiers are bought (M15). Upgrade variants (stock only) cannot be bought.
      const soldiers = Math.max(0, n - freeMen(state));
      const buy = Math.max(0, n - stockOf(state, card.w));
      const gun = WEAPONS[card.w];
      return r(soldiers * SOLDIER_COST + (gun ? buy * gun.c : 0), soldiers, buy, !validQty(n) ? 'qty' : soldierCount(state) + soldiers > MAX_SOLDIERS ? 'soldierLimit' : !gun && buy > 0 ? 'noStock' : null);
    }
    case 'worker':
      return r(n * WORKER.cost, 0, 0, !validQty(n) ? 'qty' : (state.workers || 0) + n > WORKER.max ? 'workerLimit' : null);
    case 'vehicle': {
      const miss = Math.max(0, UNITS[card.t].crew - freeMen(state));
      const blocked = vehicleCount(state) >= MAX_VEHICLES ? 'vehicleLimit' : soldierCount(state) + miss > MAX_SOLDIERS ? 'soldierLimit' : null;
      return r(UNITS[card.t].c + miss * SOLDIER_COST, miss, 0, blocked);
    }
    case 'building': {
      if (card.b === 'eco') return r(ECO_COST, 0, 0, state.eco ? 'owned' : null);
      const f = state.factory;
      if (!f) return r(FACTORY.cost);
      return r(FACTORY.upgrade, 0, 0, f.level >= FACTORY.max ? 'max' : null);
    }
    case 'research': {
      const lv = (state.lv && state.lv[card.t]) || 1;
      return r(lv >= MAX_LEVEL ? 0 : upgradeCost(lv), 0, 0, lv >= MAX_LEVEL ? 'max' : null);
    }
    case 'strike':
      return r(STRIKE_COST, 0, 0, state.strike ? 'owned' : null);
    default:
      throw new Error(`unknown card kind: ${card.kind}`);
  }
}

/** Can the player pay `total`? missing = how much is short (0 when ok). */
export function affordability(total, money) {
  const missing = Math.max(0, total - (money ?? 0));
  return { ok: missing === 0, missing };
}

/** Card state per Konzept 3.3 (order: max/gesperrt, zu teuer, leistbar); 'selected' is set by the caller. */
export function cardState(price, money) {
  if (price.blocked === 'max' || price.blocked === 'owned') return 'max';
  if (price.blocked) return 'locked';
  return affordability(price.total, money).ok ? 'affordable' : 'short';
}

/** Server actions for "n soldiers with weapon w": recruit n, weapons w k (only if k > 0), arm w n. Checks limits and money before. */
export function kitPlan(w, qty, state, money = state.sup) {
  const price = totalPrice({ kind: 'kit', w }, qty, state);
  if (price.blocked) return { ok: false, reason: price.blocked, total: price.total, actions: [] };
  if (!affordability(price.total, money).ok) return { ok: false, reason: 'money', total: price.total, actions: [] };
  const actions = [];
  if (price.soldiers > 0) actions.push({ type: 'recruit', n: price.soldiers });
  if (price.weapons > 0) actions.push({ type: 'weapons', w, n: price.weapons });
  actions.push({ type: 'arm', w, n: qty });
  return { ok: true, reason: null, total: price.total, actions };
}

/** Server actions for a vehicle: recruit the missing crew (if any), then buy. */
export function vehiclePlan(t, state, money = state.sup) {
  const price = totalPrice({ kind: 'vehicle', t }, 1, state);
  if (price.blocked) return { ok: false, reason: price.blocked, total: price.total, actions: [] };
  if (!affordability(price.total, money).ok) return { ok: false, reason: 'money', total: price.total, actions: [] };
  const actions = [];
  if (price.soldiers > 0) actions.push({ type: 'recruit', n: price.soldiers });
  actions.push({ type: 'buy', t });
  return { ok: true, reason: null, total: price.total, actions };
}

// ---- Werte-Balken (Konzept 3.6): 5 Segmente auf gemeinsamer Skala ----
export const BAR_MAX = { dmg: 117, hp: 700, range: 1000, speed: 110 };
const seg = (v, max) => Math.max(1, Math.min(5, Math.round(5 * Math.sqrt(v / max))));

/** Segments (0..5) for damage/s, HP, range, speed of a unit (t, optional weapon kit w). speed null = stands still ("fest"). */
export function statSegments(t, w) {
  const s = statsOf(t, w);
  const dps = s.cd ? s.d / s.cd : 0;
  return {
    dmg: dps > 0 ? seg(dps, BAR_MAX.dmg) : 0,
    hp: seg(s.hp, BAR_MAX.hp),
    range: s.r > 0 ? seg(s.r, BAR_MAX.range) : 0,
    speed: s.s > 0 ? seg(s.s, BAR_MAX.speed) : null,
    needsWeapon: t === 'sol' && !w,
  };
}

/** The real numbers of a unit for the cards (no scale): dmg per shot, shots per second, hp, range, speed (null = stands still).
 *  A soldier without a weapon shows only hp and speed; with a weapon the weapon's dmg/range, and hp/speed only where the weapon changes them. */
export function statFacts(t, w) {
  const s = statsOf(t, w);
  const rate = s.cd ? Math.round(10 / s.cd) / 10 : 0;
  if (t === 'sol') {
    if (!w) return { hp: s.hp, speed: s.s };
    const f = { dmg: s.d, rate, range: s.r };
    if (s.hp !== UNITS.sol.hp) f.hp = s.hp;
    if (s.s !== UNITS.sol.s) f.speed = s.s;
    return f;
  }
  return { dmg: s.d, rate, hp: s.hp, range: s.r, speed: s.s > 0 ? s.s : null };
}

/** Gain of one research level, e.g. 35 (percent). */
export const levelBonusPercent = () => Math.round(LEVEL_BONUS * 100);

/** Real values of research level `lv` and the next one (sim.js mul = 1 + 0.35 * (level - 1)): { hp: [now, next], dmg: [now, next] }.
 *  next is null at the top level. A soldier's damage depends on the weapon, so for 'sol' dmg is null (cards show "+35 %"). */
export function levelFacts(t, lv) {
  const u = UNITS[t];
  const at = (base, l) => Math.round(base * (1 + LEVEL_BONUS * (l - 1)));
  const pair = (base) => [at(base, lv), lv >= MAX_LEVEL ? null : at(base, lv + 1)];
  return { hp: pair(u.hp), dmg: t === 'sol' ? null : pair(u.d) };
}

/** Payback of a worker in rounds. */
export const workerPayback = () => Math.ceil(WORKER.cost / WORKER.pay);

/** Money text for cards, never rounded: 110.000 / 1,05 Mio / 1,475 Mio / 1 Mio (no $; the card adds the coin).
 *  From 1 Mio on as many decimals as needed (max 3); amounts that are no multiple of 1000 stay in full digits. */
export function shortMoney(v, lang = 'de') {
  const a = Math.abs(v);
  const loc = lang === 'de' ? 'de' : 'en';
  if (a >= 1_000_000 && a % 1000 === 0) {
    const t = (a / 1_000_000).toLocaleString(loc, { maximumFractionDigits: 3 });
    return `${v < 0 ? '-' : ''}${t}${lang === 'de' ? ' Mio' : 'M'}`;
  }
  return v.toLocaleString(loc);
}

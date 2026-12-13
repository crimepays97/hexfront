// Real-time match (plan docs/packages/echtzeit-umbau-plan.md). Shared by the server (authority) and the browsers (replay):
// deterministic, driven only by the sim of sim.js plus a log of player actions stamped with the tick they happened at.
import { createBattle, DT, H, simUnit, stepBattle, UNITS } from "./sim.js";
import { cardPrice, FORT_CARDS, UNIT_CARDS } from "./rt-cards.js";

export const RT = {
  w: 7200, // three times the old length (2400), same width
  h: H,
  zone: 240, // the enemy's end strip: the first unit to enter it wins
  inset: 120, // distance of a barracks from its end of the field
  tickSecs: 20,
  ticks: Math.round(20 / DT),
  income: 1_500, // money per second, +bonus while holding the middle
  bonus: 0.1,
  start: 400_000,
  maxForts: 5,
  maxUnits: 80, // alive mobile units plus queued ones per team (keeps the simulation within its CPU budget)
  rowSize: 7, // soldiers and machines leave the barracks in rows of this many
  timeLimit: 12 * 60 * 60, // ticks (12 minutes): a stand-off is decided on points (see rtStep)
  fortMargin: 200, // fixed emplacements keep this far away from the middle line and from the ends
};

/** What a unit card spawns. */
export const spawnOf = (key) => (key === "ak" || key === "pzf" || key === "sg" ? { t: "sol", w: key } : { t: key });

export function createRt(seed) {
  const b = createBattle([[], []], {}, seed);
  b.rt = true;
  b.over = false; // createBattle ended an empty old-style battle at once
  b.w = RT.w;
  b.nid = 1;
  b.money = [RT.start, RT.start];
  b.queue = [{}, {}];
  b.bonusOf = [false, false];
  b.winner = null;
  b.log = [];
  b.li = 0;
  return b;
}

const mobile = (u) => !u.dead && !u.empty && !UNITS[u.t].bld && !UNITS[u.t].immobile;
const aliveMobile = (b, team) => b.units.filter((u) => u.team === team && mobile(u)).length;
const queuedCount = (b, team) => Object.values(b.queue[team]).reduce((a, n) => a + n, 0);
const fortCount = (b, team) => b.units.filter((u) => u.team === team && !u.dead && UNITS[u.t].bld).length;

/** Would this emplacement be accepted? Error code or null (the client uses it to refuse a click before sending). */
export function fortCheck(b, team, a) {
  if (fortCount(b, team) >= RT.maxForts) return "forts";
  // own half only, away from the middle line and the end strip
  const lo = team === 0 ? RT.fortMargin : RT.w / 2 + RT.fortMargin;
  const hi = team === 0 ? RT.w / 2 - RT.fortMargin : RT.w - RT.fortMargin;
  if (a.x < lo || a.x > hi || a.y < 40 || a.y > RT.h - 40) return "half";
  if (b.money[team] < cardPrice(a.key)) return "money";
  return null;
}

/** Applies one player action now; returns an error code or null. Actions: { type: "queue", key, d } | { type: "fort", key, x, y }. */
export function rtApply(b, team, a) {
  if (b.over) return "over";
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
    const q = b.queue[team];
    if (a.d === -1) {
      if (!(q[a.key] > 0)) return "bad";
      q[a.key]--;
      b.money[team] += cardPrice(a.key);
      return null;
    }
    if (aliveMobile(b, team) + queuedCount(b, team) >= RT.maxUnits) return "limit";
    if (b.money[team] < cardPrice(a.key)) return "money";
    b.money[team] -= cardPrice(a.key);
    q[a.key] = (q[a.key] ?? 0) + 1;
    return null;
  }
  if (a?.type === "fort") {
    if (!FORT_CARDS.includes(a.key) || !Number.isFinite(a.x) || !Number.isFinite(a.y)) return "bad";
    const err = fortCheck(b, team, a);
    if (err) return err;
    b.money[team] -= cardPrice(a.key);
    b.units.push(simUnit(b, { id: b.nid++, t: a.key, team, x: a.x, y: a.y }, b.rng() * 0.5));
    return null;
  }
  return "bad";
}

/** Spawns what is ordered at the barracks of a team (order of the cards, so it is the same everywhere). The order stands: the counters stay, every tick brings the same units again, and the spawn costs nothing (paid once when clicked). */
function spawnQueue(b, team, ev) {
  let j = 0;
  for (const key of UNIT_CARDS) {
    for (let n = b.queue[team][key] ?? 0; n > 0; n--, j++) {
      const row = Math.floor(j / RT.rowSize);
      const col = j % RT.rowSize;
      const fwd = team === 0 ? 1 : -1;
      const x = (team === 0 ? RT.inset : RT.w - RT.inset) - fwd * row * 26;
      const y = RT.h / 2 + (col - (RT.rowSize - 1) / 2) * 30;
      if (aliveMobile(b, team) >= RT.maxUnits) return;
      const u = simUnit(b, { id: b.nid++, ...spawnOf(key), team, x, y }, b.rng() * 0.5);
      b.units.push(u);
      ev.push({ k: "spawn", u });
    }
  }
}

/** Who holds the middle: more own units on the enemy half than the enemy has on ours (by count). */
export function middleHolder(b) {
  const c = [0, 0];
  for (const u of b.units) if (mobile(u) && (u.team === 0 ? u.x > RT.w / 2 : u.x < RT.w / 2)) c[u.team]++;
  return c[0] > c[1] ? 0 : c[1] > c[0] ? 1 : null;
}

/** Income per second of a team now. */
export const rate = (b, team) => RT.income * (b.bonusOf[team] ? 1 + RT.bonus : 1);

/** One simulation tick (1/60 s): the sim, income, the 20-second spawn, the middle bonus and the win check. */
export function rtStep(b, ev = []) {
  if (b.over) return;
  stepBattle(b, ev);
  for (const team of [0, 1]) b.money[team] += rate(b, team) * DT;
  if (b.tick % 15 === 0) {
    const h = middleHolder(b);
    b.bonusOf = [h === 0, h === 1];
  }
  if (b.tick % RT.ticks === 0) for (const team of [0, 1]) spawnQueue(b, team, ev);
  // the first unit inside the enemy end strip wins; with both in the same tick the deeper one
  const depth = [0, 0];
  for (const u of b.units) {
    if (!mobile(u)) continue;
    const d = u.team === 0 ? u.x - (RT.w - RT.zone) : RT.zone - u.x;
    if (d > depth[u.team]) depth[u.team] = d;
  }
  // time limit: more units on the enemy half wins, then more units alive, then team 0
  if (depth[0] <= 0 && depth[1] <= 0 && b.tick >= RT.timeLimit) {
    const on = [0, 0], all = [0, 0];
    for (const u of b.units) if (mobile(u)) { all[u.team]++; if (u.team === 0 ? u.x > RT.w / 2 : u.x < RT.w / 2) on[u.team]++; }
    b.winner = on[0] !== on[1] ? (on[0] > on[1] ? 0 : 1) : all[0] >= all[1] ? 0 : 1;
    b.over = true;
    ev.push({ k: "win", team: b.winner, time: true });
    return;
  }
  if (depth[0] > 0 || depth[1] > 0) {
    b.winner = depth[0] >= depth[1] ? 0 : 1;
    b.over = true;
    ev.push({ k: "win", team: b.winner });
  }
}

/** Runs the match up to `tick`, applying the logged actions (b.log: [{ tick, team, a }] sorted by tick) before the step of their tick. */
export function rtAdvance(b, tick, ev = []) {
  while (b.tick < tick && !b.over) {
    while (b.li < b.log.length && b.log[b.li].tick <= b.tick) {
      const e = b.log[b.li++];
      rtApply(b, e.team, e.a);
    }
    rtStep(b, ev);
  }
}

/** Seconds until the next spawn tick. */
export const tickIn = (b) => (RT.ticks - (b.tick % RT.ticks)) * DT;

/** Actions are scheduled this many ticks ahead (0.5 s), so that every browser can apply them at the same tick without going back. */
export const LEAD = 30;

/** Cheap shape check of an action (the rules check the rest when it is applied). */
export function rtValid(a) {
  if (a?.type === "queue") return UNIT_CARDS.includes(a.key) && (a.d === 1 || a.d === -1) && (a.n === undefined || (Number.isInteger(a.n) && a.n >= 1 && a.n <= RT.maxUnits));
  if (a?.type === "fort") return FORT_CARDS.includes(a.key) && Number.isFinite(a.x) && Number.isFinite(a.y);
  return false;
}

/** A log entry for an action, to be applied at `tick` (the server stamps it with its clock + LEAD); null if the action is malformed. */
export function rtEntry(tick, team, a) {
  if (!rtValid(a) || (team !== 0 && team !== 1)) return null;
  return { tick, team, a: a.type === "fort" ? { type: "fort", key: a.key, x: Math.round(a.x), y: Math.round(a.y) } : { type: "queue", key: a.key, d: a.d, ...(a.n > 1 ? { n: a.n } : {}) } };
}

/** Logs an action for tick + lead on this match (used by the browser that plays the bot and by tests). */
export function rtSchedule(b, team, a, lead = LEAD) {
  if (b.over) return null;
  const e = rtEntry(b.tick + lead, team, a);
  if (e) b.log.push(e);
  return e;
}

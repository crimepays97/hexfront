// Computer opponent "easy". A pure function of what a human on the same seat sees:
// it gets `view(game, seat)` (the enemy's new units are hidden) and returns ordinary
// `Action`s. It never touches the Game object and never calls the rules (applyAction, view);
// the server runs its actions through the same applyAction as a human's (see bot-run.ts).
import type { Action, Kind, Team, view } from "./game/rules";
import { crewSize, H, MAX_LEVEL, MAX_SOLDIERS, MAX_VEHICLES, MAX_WORKERS, MIN_GAP, price, upgradeCost, W, WORKER_COST } from "./game/rules";
import { WEAPONS, NO_GO } from "../public/sim.js";

export type View = ReturnType<typeof view>;
export type Rng = () => number;

/** Deterministic random numbers (Mulberry32) so tests can fix a seed. */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Bot's own notes within one run; nothing in here is read from the game. */
export interface BotMemo {
  /** Round whose plan was drawn up (-1 = none yet). */
  planRnd: number;
  /** Money that stays unspent this round. */
  floor: number;
  /** Weapon kit of the soldiers recruited in the current batch. */
  w: string;
  /** Vehicle whose crew is being recruited right now. */
  veh: Kind | null;
  vehLeft: number;
  hireLeft: number;
  researchLeft: number;
  doneRnd: number;
  steps: number;
  noRecruit: boolean;
  noArm: boolean;
  noPlace: boolean;
  noReady: boolean;
  placeFails: number;
  /** Rejected actions in a row (the runner stops a bot that only gets refusals). */
  errors: number;
}

export const newMemo = (): BotMemo => ({
  planRnd: -1, floor: 0, w: "ak", veh: null, vehLeft: 0, hireLeft: 0, researchLeft: 0, doneRnd: -1, steps: 0,
  noRecruit: false, noArm: false, noPlace: false, noReady: false, placeFails: 0, errors: 0,
});

/** Share of the money it spends per round: between these two. */
export const SPEND_MIN = 0.65;
export const SPEND_MAX = 0.9;
/** More actions than this in one round means something is wrong. */
const MAX_STEPS = 300;

const VEHICLES: Kind[] = ["kol", "mor", "dro", "flak", "mini", "mg", "pak"];

function pickWeapon(rng: Rng): string {
  const r = rng();
  return r < 0.6 ? "ak" : r < 0.8 ? "pzf" : "sg";
}

/** Called by the runner when an action was refused: stop repeating that kind of thing. */
export function onRejected(m: BotMemo, a: Action): void {
  m.errors++;
  switch (a.type) {
    case "recruit": m.noRecruit = true; break;
    case "weapons": m.noRecruit = true; m.noArm = true; break;
    case "buy": m.veh = null; break;
    case "hire": m.hireLeft = 0; break;
    case "upgrade": m.researchLeft = 0; break;
    case "armAll": m.noArm = true; break;
    case "place": if (++m.placeFails > 8) m.noPlace = true; break;
    case "ready": m.noReady = true; break;
  }
}

/** A free spot in the own half, not too close to a deployed unit; null if none was found. */
function spot(seat: Team, taken: { x: number; y: number }[], rng: Rng): { x: number; y: number } | null {
  const x0 = seat === 0 ? 40 : W / 2 + NO_GO + 10;
  const x1 = seat === 0 ? W / 2 - NO_GO - 10 : W - 40;
  for (let i = 0; i < 40; i++) {
    const x = Math.round(x0 + rng() * (x1 - x0));
    const y = Math.round(40 + rng() * (H - 80));
    if (taken.every((u) => Math.hypot(u.x - x, u.y - y) >= MIN_GAP + 4)) return { x, y };
  }
  return null;
}

/**
 * The next action of the bot on `seat`, or null when it has nothing (more) to do.
 * `v` must be what `view(game, seat)` gives a human on that seat.
 */
export function nextBotAction(v: View, seat: Team, rng: Rng, m: BotMemo): Action | null {
  if (v.phase === "bat") {
    // It gives no orders; it only reports the battle as watched, so that the round can end.
    if (m.doneRnd === v.rnd) return null;
    m.doneRnd = v.rnd;
    return { type: "done", rnd: v.rnd };
  }
  if (v.phase !== "dep" || v.ready[seat] || v.sup === null) return null;
  if (++m.steps > MAX_STEPS) return null;

  if (m.planRnd !== v.rnd) {
    // New round: decide how much to spend and what to go for.
    Object.assign(m, newMemo(), { planRnd: v.rnd, doneRnd: m.doneRnd, errors: m.errors, steps: 1 });
    const frac = SPEND_MIN + (SPEND_MAX - SPEND_MIN) * rng();
    m.floor = Math.floor(v.sup * (1 - frac));
    m.vehLeft = v.rnd >= 2 && rng() < 0.6 ? 1 + (rng() < 0.3 ? 1 : 0) : 0;
    m.hireLeft = rng() < 0.25 ? 1 + Math.floor(rng() * 3) : 0;
    m.researchLeft = rng() < 0.15 ? 1 : 0;
  }

  const money = v.sup;
  const budget = money - m.floor;
  const mine = v.ros[seat] ?? [];
  const yard = v.base.filter((u) => u.t === "sol" && u.at === "base");
  const unarmed = yard.filter((u) => !u.w);
  const armed = yard.filter((u) => u.w);
  const stock = Object.values(v.stock).reduce((a, b) => a + b, 0);
  const soldiers = v.base.filter((u) => u.t === "sol").length + mine.filter((u) => u.t === "sol").length;
  const vehicles = v.base.filter((u) => u.t !== "sol" && u.at === "base").length + mine.filter((u) => u.t !== "sol").length;

  // 1. Deploy what is ready: soldiers with weapons, then vehicles with a full crew.
  if (!m.noPlace) {
    const crewed = v.base.find((u) => u.t !== "sol" && u.at === "base" && v.base.filter((c) => c.at === "crew" && c.veh === u.id).length >= crewSize(u.t));
    const next = armed[0] ?? crewed;
    if (next) {
      const p = spot(seat, mine, rng);
      if (p) return { type: "place", x: p.x, y: p.y, id: next.id };
      m.noPlace = true;
    }
  }

  // 2. Recruits in the yard: crew for the planned vehicle, or weapons for the soldiers.
  if (unarmed.length) {
    if (m.veh) {
      if (unarmed.length >= crewSize(m.veh)) {
        const t = m.veh;
        m.veh = null;
        return { type: "buy", t };
      }
    } else if (!m.noArm) {
      if (stock > 0) return { type: "armAll" };
      return { type: "weapons", w: m.w, n: Math.min(10, unarmed.length) };
    }
  }

  // 3. Spend the rest of this round's budget.
  if (m.vehLeft > 0 && !m.noRecruit) {
    m.vehLeft--;
    const fits = VEHICLES.filter((t) => price(t) + crewSize(t) * price("sol") <= budget && soldiers + crewSize(t) <= MAX_SOLDIERS);
    if (fits.length && vehicles < MAX_VEHICLES) {
      const t = fits[Math.floor(rng() * fits.length)];
      m.veh = t;
      return { type: "recruit", n: crewSize(t) };
    }
  }
  if (m.hireLeft > 0 && budget >= WORKER_COST && v.workers[seat] < MAX_WORKERS) {
    m.hireLeft--;
    return { type: "hire", n: 1 };
  }
  if (m.researchLeft > 0) {
    m.researchLeft = 0;
    const lv = v.lv[seat];
    if (lv && lv.sol < MAX_LEVEL && budget >= upgradeCost(lv.sol)) return { type: "upgrade", t: "sol" };
  }
  if (!m.noRecruit) {
    m.w = pickWeapon(rng);
    const each = price("sol") + WEAPONS[m.w].c;
    const n = Math.min(10, Math.floor(budget / each), MAX_SOLDIERS - soldiers);
    if (n >= 1) return { type: "recruit", n };
  }

  // 4. Done: report ready once something stands on the field.
  if (!m.noReady && mine.some((u) => !u.empty)) return { type: "ready", on: true };
  return null;
}

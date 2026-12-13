// Authoritative game rules for "Hexfront". Pure functions, no Cloudflare APIs.
// The server owns money, armies, upgrades, rounds and base HP and computes every
// battle itself (public/sim.js); the browsers replay the same simulation.

import { createBattle, H, makeCost, MAX_LEVEL, MAX_SECONDS, NO_GO, outcome, parseKit, REPAIR, runBattle, STRIKE, UNITS, W, WEAPONS } from "../../public/sim.js";
import { emptyStats, recordBattle, SPEND, type BattleStat, type MatchStats } from "./stats";
import type { Command, SimInput, Strike, Survivor } from "../../public/sim.js";

export { H, W };

export const KINDS = ["sol", "kol", "mor", "dro", "flak", "mg", "mini", "pak"] as const;
export type Kind = (typeof KINDS)[number];
/** A weapon with its upgrades, see parseKit in sim.js. */
export type Weapon = string;
export const price = (t: Kind): number => UNITS[t].c;
export const crewSize = (t: Kind): number => UNITS[t].crew ?? 0;

export const START_MONEY = 1_000_000;
/** Income after round rnd: it grows every round. */
export const income = (rnd: number) => 750_000 + 250_000 * (rnd - 1);
/** Workers earn money every round. */
export const WORKER_COST = 100_000;
export const WORKER_PAY = 50_000;
export const MAX_WORKERS = 50;
/** Economy building (skill trees) and the air strike power-up. */
export const ECO_COST = 500_000;
export const STRIKE_COST = 1_500_000;
/** The winner of a round gets this share of the value of everything the enemy lost in it. */
/** High-value targets: whoever destroys an enemy unit above level I gets this share of its value per level above I. */
export const BOUNTY = 0.15;
export const bounty = (value: number, lv = 1) => Math.round(BOUNTY * (Math.min(MAX_LEVEL, lv) - 1) * value);
/** At most this many fixed emplacements (artillery, MG nest, PaK) stand on the field at once. */
export const MAX_STRUCTURES = 5;
export const START_HP = 100;
/** Base damage grows with the round: early rounds are for probing, late ones decide. Round 1: 0.5, round 5: 1.1, round 10: 1.85. */
export const stakes = (rnd: number) => 0.5 + 0.15 * (rnd - 1);
/** Manpower of a unit: a soldier counts 1, a machine its crew (a tank 3). */
export const manpower = (t: Kind): number => (t === "sol" ? 1 : crewSize(t) || 1);
/** Base damage of a lost round: the manpower the winner has left times the stakes of the round, at least 1. */
export const baseDamage = (rnd: number, mp: number) => Math.max(1, Math.round(mp * stakes(rnd)));
/** After a timeout the side with more value left on the field wins if it is ahead by this share; fixed emplacements count half. */
export const TIMEOUT_LEAD = 0.1;
/** Unit limits; they also keep the server-side battle simulation within its CPU budget. */
export const MAX_SOLDIERS = 60;
export const MAX_VEHICLES = 20;
/** Retreat thresholds a player can choose (share of HP, 0 = never). */
export const RETREAT = [0, 0.25, 0.5, 0.75];
/** Veteran levels: a unit gains one for every battle it survives, up to V (see sim.js). They cannot be bought. */
export { MAX_LEVEL };
/** Longest call sign of a unit. */
export const NAME_LENGTH = 16;

/** Weapons factory: price, price of each further level, and weapons it can build per round. */
export const FACTORY_COST = 1_500_000;
export const FACTORY_UPGRADE = 750_000;
/** Running costs of a factory per round. */
export const FACTORY_UPKEEP = 25_000;
export const FACTORY_MAX = 3;
export const capacity = (level: number) => 30 * level;

export interface Factory {
  level: number;
  /** Weapons built this round. */
  made: number;
  /** Round in which it was bought (hidden from the enemy until that round's battle). */
  since: number;
}
export interface Building {
  /** Round in which it was bought. */
  since: number;
}
/** A bought air strike; x and y once a target has been chosen. */
export interface Target {
  x?: number;
  y?: number;
}
/** Weapons lying in the armoury, per kit. */
export type Stock = Record<string, number>;

export type Team = 0 | 1;
export type Phase = "lobby" | "dep" | "bat" | "over";
export type Levels = Record<Kind, number>;

export interface Unit {
  id: number;
  t: Kind;
  team: Team;
  /** base = in the yard or motor pool, field = deployed, crew = soldier aboard a vehicle. */
  at: "base" | "field" | "crew";
  /** An evacuated machine left on the field. */
  empty?: boolean;
  x: number;
  y: number;
  /** Share of full HP (damage stays until repaired). */
  hp: number;
  w?: Weapon;
  /** Retreat to the base when HP falls to this share. */
  ret: number;
  /** Round in which the unit was deployed (new units stay hidden from the enemy until the battle). */
  r: number;
  /** Call sign given by the player (only they see it). */
  name?: string;
  /** Vehicle a crew soldier belongs to. */
  veh?: number;
  /** Veteran level I..V (absent = I): one more for every battle survived. */
  lv?: number;
}

export interface Player {
  name: string;
  token: string;
  /** Set for a computer opponent: its difficulty (the server plays its seat, see src/bot.ts). */
  bot?: "easy";
}

export interface LastResult {
  rnd: number;
  win: Team | null;
  n: number;
  /** Net income of each team. */
  inc: [number, number];
  /** The items of `inc`, per team (only shown, never used for the calculation). Absent in games saved before it existed. */
  parts?: [IncomeParts, IncomeParts];
  /** Bounty per team for destroyed enemy units above level I, and how many those were (view: only the own). */
  bonus: [Bounty, Bounty];
  /** Manpower the winner had left and the stakes of the round: n = round(mp x f). Absent in older games. */
  mp?: number;
  f?: number;
}
export interface Bounty {
  money: number;
  lost: number;
}

/** What a team's income of one round is made of: base + workers x wage - factory upkeep = total. */
export interface IncomeParts {
  base: number;
  workers: { n: number; pay: number };
  upkeep: number;
  total: number;
}

/** Everything a browser needs to animate a battle. */
export interface BattleSetup {
  rnd: number;
  seed: number;
  ros: [SimInput[], SimInput[]];
  lv: [Levels, Levels];
  /** The players' orders during the battle. */
  cmds: Command[];
  /** Air strikes of this battle. */
  strikes: Strike[];
}

/** One player's part of the game before a change, for undo and redo. */
export interface Snapshot {
  spent: Record<string, number>;
  sup: number;
  lv: Levels;
  army: Unit[];
  factory: Factory | null;
  stock: Stock;
  workers: number;
  eco: Building | null;
  strike: Target | null;
}

export interface History {
  undo: Snapshot[];
  redo: Snapshot[];
}

const MAX_HISTORY = 40;
const noHistory = (): [History, History] => [{ undo: [], redo: [] }, { undo: [], redo: [] }];

/** Version of the stored game; games of older versions start over. */
export const VERSION = 8;
/** An order takes effect this many ticks after it arrives, so that both browsers get it in time. */
export const COMMAND_DELAY = 30;
/** Lead-in before the battle clock starts (ms): camera can focus, units stand still on their start positions. `startAt = now + BATTLE_LEAD_MS`; battleSecs counts from startAt. */
export const BATTLE_LEAD_MS = 2000;
const TICKS = 60;

export interface Game {
  v: number;
  hist: [History, History];
  players: (Player | null)[];
  phase: Phase;
  rnd: number;
  hp: [number, number];
  sup: [number, number];
  lv: [Levels, Levels];
  army: [Unit[], Unit[]];
  factory: [Factory | null, Factory | null];
  stock: [Stock, Stock];
  workers: [number, number];
  eco: [Building | null, Building | null];
  strike: [Target | null, Target | null];
  ready: [boolean, boolean];
  seed: number | null;
  nextId: number;
  winner: Team | null;
  last: LastResult | null;
  /** Result of the running battle, applied once a player has watched it. */
  pending: [Survivor[], Survivor[]] | null;
  /** Damage per attacker in the running battle, booked into `stats` when it ends. */
  battleStat: BattleStat;
  stats: MatchStats;
  /** Length of the running battle in simulated seconds. */
  battleSecs: number;
  /** When the running battle started (epoch ms). */
  startAt: number;
  /** Who has finished watching the running battle. */
  seen: [boolean, boolean];
  /** Who voted for double battle speed (this battle only; not undoable). */
  speed: [boolean, boolean];
  replay: BattleSetup | null;
  /** End of the deployment or battle time limit (epoch ms), set by the GameRoom. */
  deadline: number | null;
}

export type Action =
  | { type: "recruit"; n: number }
  /** Buys n plain weapons into the stock. */
  | { type: "weapons"; w: Weapon; n: number }
  /** Arms n unarmed soldiers in the yard, or the soldier `id`, from the stock. Crews stay unarmed. */
  | { type: "arm"; w: Weapon; n?: number; id?: number }
  /** The soldier `id` hands their weapon back to the stock. */
  | { type: "disarm"; id: number }
  | { type: "name"; id: number; name: string }
  /** Gives the weapons in the stock to unarmed soldiers, best first. */
  | { type: "armAll" }
  | { type: "hire"; n: number }
  | { type: "eco" }
  /** Buys an air strike, and chooses where it hits. */
  | { type: "strike" }
  | { type: "target"; x: number; y: number }
  /** Builds the weapons factory, or raises its level. */
  | { type: "factory" }
  /** Builds n weapons into the stock. */
  | { type: "produce"; w: Weapon; n: number }
  /** Order to a unit while the battle runs. */
  /** An order in battle, for one unit (`id`) or for several at once (`ids`). */
  | { type: "command"; id?: number; ids?: number[]; c: "retreat" | "evac" }
  /** Buys a vehicle; its crew is taken from the free recruits (nothing is bought along). */
  | { type: "buy"; t: Kind }
  /** Not used by the UI any more (Rekruten-Modell): n armed soldiers of kit w in one go, buying what is missing. */
  | { type: "kit"; w: Weapon; n: number }
  | { type: "man"; id: number }
  /** Deploys the vehicle `id`, or up to n soldiers carrying `w` from the yard. */
  | { type: "place"; x: number; y: number; id?: number; w?: Weapon; n?: number }
  | { type: "recall"; id: number }
  | { type: "sell"; id: number }
  | { type: "repair"; id: number | null }
  | { type: "retreat"; id: number | null; at: number }
  | { type: "undo" }
  | { type: "redo" }
  | { type: "ready"; on: boolean }
  /** The player has watched (or skipped) the battle of this round. */
  | { type: "done"; rnd: number }
  /** Vote for double speed of the running battle; it runs at 2x once both seats voted. */
  | { type: "speed" }
  | { type: "restart" };

/** Error with a short code the client translates (see public/base.js and public/game.js). */
export class RuleError extends Error {
  constructor(public code: string) {
    super(code);
  }
}

const baseLevels = (): Levels => ({ sol: 1, kol: 1, mor: 1, dro: 1, flak: 1, mg: 1, mini: 1, pak: 1 });

export function createGame(): Game {
  return {
    players: [null, null],
    phase: "lobby",
    ...freshMatch(),
  };
}

function freshMatch(): Omit<Game, "players" | "phase"> {
  return {
    v: VERSION,
    rnd: 1,
    hp: [START_HP, START_HP],
    sup: [START_MONEY, START_MONEY],
    lv: [baseLevels(), baseLevels()],
    army: [[], []],
    factory: [null, null],
    stock: [{}, {}],
    workers: [0, 0],
    eco: [null, null],
    strike: [null, null],
    ready: [false, false],
    seed: null,
    nextId: 1,
    winner: null,
    last: null,
    pending: null,
    battleStat: {},
    stats: emptyStats(),
    battleSecs: 0,
    startAt: 0,
    seen: [false, false],
    speed: [false, false],
    replay: null,
    deadline: null,
    hist: noHistory(),
  };
}

/** Called after a player took a seat: starts the match once both seats are filled. */
export function startIfFull(g: Game): void {
  if (g.phase === "lobby" && g.players.every((p) => p !== null)) g.phase = "dep";
}

export function cleanName(name: unknown): string {
  if (typeof name !== "string") return "";
  return name.replace(/[\u0000-\u001f\u007f-\u009f‪-‮⁦-⁩]/g, "").trim().slice(0, 24);
}

function isKind(t: unknown): t is Kind {
  return typeof t === "string" && (KINDS as readonly string[]).includes(t);
}

function isNum(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

const isWeapon = (w: unknown): w is Weapon => parseKit(w) !== null;

/** Deployed and able to fight. */
const fights = (u: Unit) => u.at === "field" && !u.empty;

const crewOf = (army: Unit[], id: number) => army.filter((u) => u.at === "crew" && u.veh === id);

/** Why (x, y) is not a legal placement for the team, or null. */
function placementError(team: Team, x: number, y: number): string | null {
  if (team === 0) {
    if (x > W / 2 - 20) return "half";
    if (x > W / 2 - NO_GO) return "zone";
    if (x < 28) return "near";
  } else {
    if (x < W / 2 + 20) return "half";
    if (x < W / 2 + NO_GO) return "zone";
    if (x > W - 28) return "near";
  }
  return y < 8 || y > H - 8 ? "field" : null;
}

/** Price of repairing one unit (without its crew). */
const repairCost = (u: Unit) => Math.round((1 - u.hp) * price(u.t) * REPAIR);

/** Deployed units keep at least this distance, centre to centre. */
export const MIN_GAP = 50;
/** Where the soldiers of a squad stand, relative to the clicked point. */
const SQUAD = [[0, 0], [0, MIN_GAP], [0, -MIN_GAP], [-MIN_GAP, 0], [MIN_GAP, 0]];

/** Applies an action of the player in `seat` and returns the new game. Input is not mutated. */
export function applyAction(prev: Game, seat: Team, a: Action, now = Date.now()): Game {
  const g: Game = structuredClone(prev);
  const deploying = () => {
    if (g.phase !== "dep") throw new RuleError("phase");
    if (g.ready[seat]) throw new RuleError("isReady");
  };

  switch (a?.type) {
    case "undo":
    case "redo": {
      deploying();
      const h = g.hist[seat];
      const [from, to] = a.type === "undo" ? [h.undo, h.redo] : [h.redo, h.undo];
      const snap = from.pop();
      if (!snap) return prev;
      to.push(snapshot(g, seat));
      g.sup[seat] = snap.sup;
      g.lv[seat] = snap.lv;
      g.army[seat] = snap.army;
      g.factory[seat] = snap.factory;
      g.stock[seat] = snap.stock;
      g.workers[seat] = snap.workers;
      g.eco[seat] = snap.eco;
      g.strike[seat] = snap.strike;
      g.stats.spent[seat] = snap.spent ?? {};
      break;
    }
    case "ready": {
      if (g.phase !== "dep") throw new RuleError("phase");
      if (a.on && !g.army[seat].some(fights)) throw new RuleError("noUnits");
      g.ready[seat] = !!a.on;
      if (g.ready[0] && g.ready[1]) startBattle(g, now);
      break;
    }
    case "done": {
      // The round ends when both have finished watching (or skipped), or when one has and the
      // battle is over by the clock. Stale reports are ignored.
      if (g.phase !== "bat" || a.rnd !== g.rnd || g.seen[seat]) return prev;
      g.seen[seat] = true;
      if ((g.seen[0] && g.seen[1]) || now - g.startAt >= (g.battleSecs - 1) * 1000) endBattle(g);
      break;
    }
    case "speed": {
      if (seat !== 0 && seat !== 1) throw new RuleError("spect");
      if (g.phase !== "bat") throw new RuleError("phase");
      const votes = g.speed ?? [false, false];
      if (votes[seat]) return prev; // a second vote counts once
      votes[seat] = true;
      // A bot always agrees to double speed, so a single human vote speeds the battle up.
      for (const t of [0, 1] as const) if (g.players[t]?.bot) votes[t] = true;
      g.speed = votes;
      break;
    }
    case "command": {
      command(g, seat, a.ids ?? [a.id!], a.c, now);
      break;
    }
    case "restart": {
      if (g.phase !== "over") throw new RuleError("phase");
      Object.assign(g, freshMatch(), { phase: "dep" });
      break;
    }
    default: {
      deploying();
      const before = snapshot(g, seat);
      change(g, seat, a);
      const h = g.hist[seat];
      h.undo.push(before);
      if (h.undo.length > MAX_HISTORY) h.undo.shift();
      h.redo = [];
    }
  }
  return g;
}

function snapshot(g: Game, seat: Team): Snapshot {
  return structuredClone({ sup: g.sup[seat], lv: g.lv[seat], army: g.army[seat], factory: g.factory[seat], stock: g.stock[seat], workers: g.workers[seat], eco: g.eco[seat], strike: g.strike[seat], spent: g.stats.spent[seat] });
}

/** Adds an order to the running battle and computes its result anew. */
const immobile = (t: string) => !!UNITS[t].immobile;

function command(g: Game, seat: Team, ids: number[], c: "retreat" | "evac", now: number): void {
  if (g.phase !== "bat" || !g.replay) throw new RuleError("phase");
  if ((c !== "retreat" && c !== "evac") || !Array.isArray(ids)) throw new RuleError("bad");
  const { ros, cmds } = g.replay;
  // An order for several units (selection frame) skips those that cannot follow it.
  const able = [...new Set(ids)].filter((id) => {
    const u = ros[seat].find((o) => o.id === id);
    const known = !!u || (c === "retreat" && ros[seat].some((o) => o.crew?.some((s) => s.id === id)));
    if (!known || (c === "retreat" && u && immobile(u.t)) || (c === "evac" && ids.length > 1 && u?.t === "sol")) return false;
    return !cmds.some((o) => o.id === id && o.c === c);
  });
  if (!able.length) throw new RuleError("bad");
  // During the lead-in (now < startAt) the clock still stands at tick 0, so never negative.
  const tick = Math.max(0, Math.floor(((now - g.startAt) / 1000) * TICKS)) + COMMAND_DELAY;
  if (tick >= g.battleSecs * TICKS) throw new RuleError("late");
  g.replay.cmds.push(...able.map((id) => ({ tick, team: seat, id, c })));
  g.seen[seat] = false;
  simulate(g);
}

/** The undoable changes of the deployment. Mutates g; on a RuleError the caller drops g. */
function change(g: Game, seat: Team, a: Action): void {
  const army = g.army[seat];
  const pay = (cost: number) => {
    if (g.sup[seat] < cost) throw new RuleError("money");
    g.sup[seat] -= cost;
    const spent = g.stats.spent[seat];
    const cat = SPEND[a.type] ?? a.type;
    spent[cat] = (spent[cat] ?? 0) + cost;
  };
  const own = (id: unknown) => {
    const u = army.find((o) => o.id === id);
    if (!u) throw new RuleError("bad");
    return u;
  };
  const vehicle = (id: unknown) => {
    const u = own(id);
    if (u.t === "sol") throw new RuleError("bad");
    return u;
  };
  const add = (t: Kind) => army.push({ id: g.nextId++, t, team: seat, at: "base", x: 0, y: 0, hp: 1, ret: 0, r: g.rnd });
  const yard = () => army.filter((u) => u.t === "sol" && u.at === "base");

  switch (a.type) {
    case "recruit": {
      if (!Number.isInteger(a.n) || a.n < 1 || a.n > 10) throw new RuleError("bad");
      if (army.filter((u) => u.t === "sol").length + a.n > MAX_SOLDIERS) throw new RuleError("full");
      pay(a.n * price("sol"));
      for (let i = 0; i < a.n; i++) add("sol");
      break;
    }
    case "weapons": {
      if (!(a.w in WEAPONS)) throw new RuleError("bad");
      if (!Number.isInteger(a.n) || a.n < 1 || a.n > 10) throw new RuleError("bad");
      pay(a.n * WEAPONS[a.w].c);
      g.stock[seat][a.w] = (g.stock[seat][a.w] ?? 0) + a.n;
      break;
    }
    case "arm": {
      if (!isWeapon(a.w)) throw new RuleError("bad");
      let who: Unit[];
      if (a.id !== undefined) {
        const u = own(a.id);
        if (u.t !== "sol" || u.at !== "base" || u.w === a.w) throw new RuleError("bad");
        who = [u];
      } else {
        if (!Number.isInteger(a.n) || a.n! < 1) throw new RuleError("bad");
        who = yard().filter((u) => !u.w).slice(0, a.n);
      }
      if (!who.length) throw new RuleError("noRecruit");
      const have = g.stock[seat][a.w] ?? 0;
      if (have < who.length) throw new RuleError("noStock");
      g.stock[seat][a.w] = have - who.length;
      for (const u of who) {
        if (u.w) g.stock[seat][u.w] = (g.stock[seat][u.w] ?? 0) + 1;
        u.w = a.w;
      }
      break;
    }
    case "armAll": {
      const free = yard().filter((u) => !u.w);
      const kits = Object.keys(g.stock[seat]).filter((w) => g.stock[seat][w] > 0).sort((x, y) => makeCost(y) - makeCost(x));
      if (!free.length) throw new RuleError("noRecruit");
      if (!kits.length) throw new RuleError("noStock");
      for (const w of kits)
        while (g.stock[seat][w] > 0 && free.length) {
          free.shift()!.w = w;
          g.stock[seat][w]--;
        }
      break;
    }
    case "hire": {
      if (!Number.isInteger(a.n) || a.n < 1 || a.n > 10) throw new RuleError("bad");
      if (g.workers[seat] + a.n > MAX_WORKERS) throw new RuleError("full");
      pay(a.n * WORKER_COST);
      g.workers[seat] += a.n;
      break;
    }
    case "eco": {
      if (g.eco[seat]) throw new RuleError("full");
      pay(ECO_COST);
      g.eco[seat] = { since: g.rnd };
      break;
    }
    case "strike": {
      if (g.strike[seat]) throw new RuleError("full");
      pay(STRIKE_COST);
      g.strike[seat] = {};
      break;
    }
    case "target": {
      if (!g.strike[seat] || !isNum(a.x) || !isNum(a.y)) throw new RuleError("bad");
      // The target lies in the enemy's half.
      if ((seat === 0 ? a.x < W / 2 : a.x > W / 2) || a.x < 0 || a.x > W || a.y < 0 || a.y > H) throw new RuleError("enemyHalf");
      g.strike[seat] = { x: a.x, y: a.y };
      break;
    }
    case "disarm": {
      const u = own(a.id);
      if (u.at !== "base" || !u.w) throw new RuleError("bad");
      g.stock[seat][u.w] = (g.stock[seat][u.w] ?? 0) + 1;
      delete u.w;
      break;
    }
    case "name": {
      const u = own(a.id);
      const name = cleanName(a.name).slice(0, NAME_LENGTH).trim();
      if (name) u.name = name;
      else delete u.name;
      break;
    }
    case "factory": {
      const f = g.factory[seat];
      if (!f) {
        pay(FACTORY_COST);
        g.factory[seat] = { level: 1, made: 0, since: g.rnd };
      } else {
        if (f.level >= FACTORY_MAX) throw new RuleError("full");
        pay(FACTORY_UPGRADE);
        f.level++;
      }
      break;
    }
    case "produce": {
      const f = g.factory[seat];
      if (!f || !isWeapon(a.w) || !Number.isInteger(a.n) || a.n < 1) throw new RuleError("bad");
      if (f.made + a.n > capacity(f.level)) throw new RuleError("capacity");
      pay(a.n * makeCost(a.w));
      f.made += a.n;
      g.stock[seat][a.w] = (g.stock[seat][a.w] ?? 0) + a.n;
      break;
    }
    case "kit": {
      // One click, one undo step: free recruits first, missing soldiers and (base) weapons bought on top, then armed.
      if (!isWeapon(a.w)) throw new RuleError("bad");
      if (!Number.isInteger(a.n) || a.n < 1 || a.n > 10) throw new RuleError("bad");
      const freeMen = yard().filter((u) => !u.w).length;
      const missingMen = Math.max(0, a.n - freeMen);
      if (army.filter((u) => u.t === "sol").length + missingMen > MAX_SOLDIERS) throw new RuleError("full");
      const missingGuns = Math.max(0, a.n - (g.stock[seat][a.w] ?? 0));
      if (missingGuns > 0 && !(a.w in WEAPONS)) throw new RuleError("noStock");
      pay(missingMen * price("sol") + (missingGuns > 0 ? missingGuns * WEAPONS[a.w].c : 0));
      for (let i = 0; i < missingMen; i++) add("sol");
      g.stock[seat][a.w] = (g.stock[seat][a.w] ?? 0) + missingGuns;
      const who = yard().filter((u) => !u.w).slice(0, a.n);
      g.stock[seat][a.w] -= who.length;
      for (const u of who) u.w = a.w;
      break;
    }
    case "buy": {
      if (!isKind(a.t) || a.t === "sol") throw new RuleError("bad");
      if (army.filter((u) => u.t !== "sol").length >= MAX_VEHICLES) throw new RuleError("full");
      // A machine is only sold to whoever has the free recruits for it: they board at once. Nothing is bought along.
      const free = yard().filter((u) => !u.w).length;
      if (free < crewSize(a.t)) throw new RuleError("crew");
      pay(price(a.t));
      const men = yard().filter((u) => !u.w).slice(0, crewSize(a.t));
      add(a.t);
      for (const s of men) Object.assign(s, { at: "crew", veh: army[army.length - 1].id });
      break;
    }
    case "man": {
      const v = vehicle(a.id);
      const need = crewSize(v.t) - crewOf(army, v.id).length;
      // Crews carry no weapons: only unarmed soldiers board.
      const free = yard().filter((u) => !u.w);
      if (need <= 0) throw new RuleError("bad");
      if (free.length < need) throw new RuleError("crew");
      for (const s of free.slice(0, need)) Object.assign(s, { at: "crew", veh: v.id });
      // An abandoned machine is ready again where it stands.
      if (v.empty) Object.assign(v, { empty: false, r: g.rnd });
      break;
    }
    case "place": {
      if (!isNum(a.x) || !isNum(a.y)) throw new RuleError("bad");
      const err = placementError(seat, a.x, a.y);
      if (err) throw new RuleError(err);
      const free = (x: number, y: number) => !army.some((u) => u.at === "field" && Math.hypot(u.x - x, u.y - y) < MIN_GAP);
      const deploy = (u: Unit, x: number, y: number) => Object.assign(u, { at: "field", x, y, r: g.rnd });
      if (a.id !== undefined) {
        const u = own(a.id);
        // A unit that already stands on the field may be moved; an abandoned machine may not.
        if (u.at === "crew" || u.empty) throw new RuleError("bad");
        if (u.t === "sol" && !u.w) throw new RuleError("unarmed");
        if (crewOf(army, u.id).length < crewSize(u.t)) throw new RuleError("crew");
        if (army.some((o) => o !== u && o.at === "field" && Math.hypot(o.x - a.x, o.y - a.y) < MIN_GAP)) throw new RuleError("overlap");
        if (UNITS[u.t].bld && u.at !== "field" && army.filter((o) => o.at === "field" && UNITS[o.t].bld).length >= MAX_STRUCTURES) throw new RuleError("structures");
        deploy(u, a.x, a.y);
      } else {
        if (!isWeapon(a.w)) throw new RuleError("bad");
        const n = a.n ?? 1;
        if (!Number.isInteger(n) || n < 1 || n > SQUAD.length) throw new RuleError("bad");
        const squad = yard().filter((u) => u.w === a.w).slice(0, n);
        if (!squad.length) throw new RuleError("noRecruit");
        let placed = 0;
        for (const [dx, dy] of n === 1 ? SQUAD.slice(0, 1) : SQUAD) {
          if (placed >= squad.length) break;
          const x = a.x + dx;
          const y = a.y + dy;
          if (placementError(seat, x, y) || !free(x, y)) continue;
          deploy(squad[placed++], x, y);
        }
        if (!placed) throw new RuleError("overlap");
      }
      break;
    }
    case "recall": {
      const u = own(a.id);
      if (!fights(u)) throw new RuleError("bad"); // without a crew it cannot drive home
      u.at = "base";
      break;
    }
    case "sell": {
      const u = own(a.id);
      if (u.at === "crew" || u.empty) throw new RuleError("bad");
      g.sup[seat] += Math.round(u.hp * price(u.t));
      // The weapon stays: it goes back into the armoury (no money, or factory weapons could be traded).
      if (u.w) g.stock[seat][u.w] = (g.stock[seat][u.w] ?? 0) + 1;
      for (const s of crewOf(army, u.id)) {
        s.at = "base";
        delete s.veh;
      }
      g.army[seat] = g.army[seat].filter((o) => o.id !== u.id);
      break;
    }
    case "repair": {
      let who = army;
      if (a.id !== null) {
        const u = own(a.id);
        who = [u, ...crewOf(army, u.id)];
      }
      const cost = who.reduce((sum, u) => sum + repairCost(u), 0);
      if (!cost) throw new RuleError("bad");
      pay(cost);
      for (const u of who) u.hp = 1;
      break;
    }
    case "retreat": {
      if (!RETREAT.includes(a.at)) throw new RuleError("bad");
      if (a.id !== null && immobile(own(a.id).t)) throw new RuleError("bad");
      for (const u of a.id === null ? army : [own(a.id)]) if (!immobile(u.t)) u.ret = a.at;
      break;
    }
    default:
      throw new RuleError("bad");
  }
}

/** The time limit of the current phase has passed. Input is not mutated. */
export function timeUp(prev: Game, now = Date.now()): Game {
  const g: Game = structuredClone(prev);
  if (g.phase === "bat") endBattle(g);
  else if (g.phase === "dep" && g.army.some((a) => a.some(fights))) startBattle(g, now);
  else return prev;
  return g;
}

/** The deployed units of a team as the simulation takes them. */
function roster(g: Game, t: Team): (SimInput & { r: number })[] {
  return g.army[t]
    .filter((u) => u.at === "field")
    .map(({ id, t: kind, team, x, y, hp, w, ret, r, empty, lv }) => ({
      id, t: kind, team, x, y, hp, w, ret, r, empty, lv: lv ?? 1,
      crew: crewOf(g.army[team], id).map((c) => ({ id: c.id, hp: c.hp, lv: c.lv ?? 1 })),
    }));
}

const strikes = (g: Game): Strike[] =>
  g.strike.flatMap((s, team) => (s?.x === undefined ? [] : [{ team, x: s.x, y: s.y! }]));

/** What a team gets for the round that just ended. */
const earnings = (g: Game, t: Team, rnd: number) => income(rnd) + g.workers[t] * WORKER_PAY - (g.factory[t] ? FACTORY_UPKEEP : 0);

/** The same sum, itemised for the income overview. */
export const incomeParts = (g: Game, t: Team, rnd: number): IncomeParts => ({
  base: income(rnd),
  workers: { n: g.workers[t], pay: WORKER_PAY },
  upkeep: g.factory[t] ? FACTORY_UPKEEP : 0,
  total: earnings(g, t, rnd),
});

function startBattle(g: Game, now: number): void {
  g.phase = "bat";
  // The battle clock starts BATTLE_LEAD_MS after the phase begins (lead-in so nobody misses the start).
  g.startAt = now + BATTLE_LEAD_MS;
  g.seen = [false, false];
  g.speed = [false, false];
  g.hist = noHistory();
  g.ready = [false, false];
  g.deadline = null;
  g.seed = crypto.getRandomValues(new Uint32Array(1))[0];
  g.replay = structuredClone({ rnd: g.rnd, seed: g.seed, ros: [roster(g, 0), roster(g, 1)], lv: g.lv, cmds: [], strikes: strikes(g) });
  // A strike with a target is used up; one without stays for later.
  g.strike = [g.strike[0]?.x === undefined ? g.strike[0] : null, g.strike[1]?.x === undefined ? g.strike[1] : null];
  simulate(g);
}

function simulate(g: Game): void {
  const battle = runBattle(createBattle(g.replay!.ros, g.replay!.lv, g.replay!.seed, g.replay!.cmds, g.replay!.strikes));
  g.pending = outcome(battle);
  g.battleStat = battle.stat;
  g.battleSecs = battle.t;
}

/** Applies the battle result to one army: the dead are gone, the retreated are back in the base; a retreated soldier puts his weapon into the stock and is a free recruit again. */
function settle(army: Unit[], left: Survivor[], stock: Record<string, number>): Unit[] {
  const res = new Map(left.map((s) => [s.id, s]));
  const fought = new Set(army.filter((u) => u.at === "field").map((u) => u.id));
  return army.filter((u) => {
    const s = res.get(u.id);
    if (u.at === "base") return true;
    if (u.at === "crew") {
      const veh = res.get(u.veh!);
      if (!fought.has(u.veh!) || (veh && !veh.empty)) return true; // the vehicle is fine, so is its crew
      if (!s) return false;
      u.at = "base"; // bailed out and survived
      u.hp = s.hp;
      delete u.veh;
      return true;
    }
    if (!s) return false;
    u.hp = s.hp;
    u.empty = s.empty;
    if (!s.field) {
      u.at = "base";
      if (u.t === "sol" && u.w) {
        stock[u.w] = (stock[u.w] ?? 0) + 1;
        delete u.w;
      }
    }
    return true;
  });
}

/** Shop price of the weapon a soldier carried. */
const weaponPrice = (kit?: string) => (kit ? WEAPONS[parseKit(kit)!.base].c : 0);

function endBattle(g: Game): void {
  if (!g.pending) simulate(g);
  const left = g.pending!;
  const a = left[0].filter((s) => s.field && !s.empty).length;
  const b = left[1].filter((s) => s.field && !s.empty).length;
  const before = g.army;
  // Everyone who took part: deployed units and the crews of deployed machines.
  const fought = new Set(before.flatMap((army) => {
    const field = new Set(army.filter((u) => u.at === "field").map((u) => u.id));
    return army.filter((u) => u.at === "field" || (u.at === "crew" && field.has(u.veh!))).map((u) => u.id);
  }));
  g.army = [settle(g.army[0], left[0], g.stock[0]), settle(g.army[1], left[1], g.stock[1])];
  // Whatever is missing after the battle was destroyed in it: soldiers, crews, machines, MG nests.
  const lost = before.map((army, t) => army.filter((u) => !g.army[t].includes(u)));
  let win: Team | null = null;
  let n = 0;
  if (a && !b) win = 0;
  else if (b && !a) win = 1;
  else if (a && b && g.battleSecs > MAX_SECONDS) {
    // Time is up and both sides still stand: the one with clearly more left on the field wins, narrowly (half its survivors count).
    const kept = g.army.map((army) => army.filter((u) => u.at === "field" && !u.empty)
      .reduce((sum, u) => sum + u.hp * (price(u.t) + weaponPrice(u.w)) * (UNITS[u.t].bld ? 0.5 : 1), 0));
    if (kept[0] > kept[1] * (1 + TIMEOUT_LEAD)) win = 0;
    else if (kept[1] > kept[0] * (1 + TIMEOUT_LEAD)) win = 1;
  }
  let mp = 0;
  const f = stakes(g.rnd);
  if (win !== null) {
    // The winner's manpower left on the field: a soldier 1, a machine its crew. After a timeout only half of it counts.
    const ids = new Set(left[win].filter((s) => s.field && !s.empty).map((s) => s.id));
    mp = g.army[win].filter((u) => ids.has(u.id)).reduce((sum, u) => sum + manpower(u.t), 0);
    if (a && b) mp = Math.ceil(mp / 2);
    n = baseDamage(g.rnd, mp);
    g.hp[1 - win] -= n;
  }
  // Survivors become veterans.
  for (const army of g.army) for (const u of army) if (fought.has(u.id)) u.lv = Math.min(MAX_LEVEL, (u.lv ?? 1) + 1);
  const inc: [number, number] = [earnings(g, 0, g.rnd), earnings(g, 1, g.rnd)];
  const unspent: [number, number] = [g.sup[0], g.sup[1]];
  const parts: [IncomeParts, IncomeParts] = [incomeParts(g, 0, g.rnd), incomeParts(g, 1, g.rnd)];
  // No victory bonus any more: each side gets a bounty for the enemy veterans it destroyed.
  const bonus = [0, 1].map((t) => {
    const hvt = lost[1 - t].filter((u) => (u.lv ?? 1) > 1);
    const money = hvt.reduce((sum, u) => sum + bounty(price(u.t) + weaponPrice(u.w), u.lv), 0);
    g.sup[t] += money;
    return { money, lost: hvt.length };
  }) as [Bounty, Bounty];
  g.rnd++;
  for (const f of g.factory) if (f) f.made = 0;
  g.sup[0] += inc[0];
  g.sup[1] += inc[1];
  g.last = { rnd: g.rnd - 1, win, n, inc, parts, bonus, mp, f };
  recordBattle(g.stats, before.flatMap((army) => army.filter((u) => u.at === "field" && !u.empty)), g.battleStat);
  const byType = (units: Unit[]) => units.reduce<Record<string, number>>((m, u) => ((m[u.t] = (m[u.t] ?? 0) + 1), m), {});
  const worth = (units: Unit[]) => units.reduce((sum, u) => sum + price(u.t) + weaponPrice(u.w), 0);
  g.stats.rounds.push({
    rnd: g.rnd - 1, win, secs: Math.round(g.battleSecs), hp: [Math.max(0, g.hp[0]), Math.max(0, g.hp[1])], income: inc,
    bonus: [bonus[0].money, bonus[1].money], unspent,
    lost: [byType(lost[0]), byType(lost[1])], lostValue: [worth(lost[0]), worth(lost[1])],
  });
  g.seed = null;
  g.speed = [false, false];
  g.pending = null;
  g.deadline = null;
  if (g.hp[0] <= 0 || g.hp[1] <= 0) {
    g.phase = "over";
    g.winner = g.hp[1] <= 0 ? 0 : 1;
    g.hp = [Math.max(0, g.hp[0]), Math.max(0, g.hp[1])];
  } else {
    g.phase = "dep";
  }
}

/** What a seat (or a spectator, seat = null) is allowed to see. */
export function view(g: Game, seat: Team | null, now = Date.now()) {
  const hideNew = g.phase === "lobby" || g.phase === "dep";
  const visible = (t: Team) => t === seat || !hideNew;
  return {
    phase: g.phase,
    rnd: g.rnd,
    hp: g.hp,
    sup: seat === null ? null : g.sup[seat],
    lv: [0, 1].map((t) => (visible(t as Team) ? g.lv[t] : null)),
    // Deployed units; the enemy's new ones stay hidden until the battle.
    ros: [0, 1].map((t) => roster(g, t as Team).filter((u) => visible(t as Team) || u.r < g.rnd)),
    // Own yard, motor pool and crews. The enemy's stay secret.
    base: seat === null ? [] : g.army[seat].filter((u) => u.at !== "field"),
    // The sheet of the whole match: only once it is over.
    stats: g.phase === "over" ? g.stats : null,
    // Own factory and armoury; of the enemy only the building shows, from its first battle on.
    factory: seat === null ? null : g.factory[seat],
    callsigns: seat === null ? {} : Object.fromEntries(g.army[seat].filter((u) => u.name).map((u) => [u.id, u.name])),
    stock: seat === null ? {} : g.stock[seat],
    buildings: g.factory.map((f, t) => (f && (t === seat || !hideNew || f.since < g.rnd) ? f.level : 0)),
    ready: g.ready,
    canUndo: seat !== null && g.hist[seat].undo.length > 0,
    canRedo: seat !== null && g.hist[seat].redo.length > 0,
    seed: g.phase === "bat" ? g.seed : null,
    // Orders given so far and how long the battle has been running, to follow it live.
    cmds: g.phase === "bat" ? (g.replay?.cmds ?? []) : [],
    strikes: g.phase === "bat" ? (g.replay?.strikes ?? []) : [],
    // Negative during the lead-in (-ms until the battle clock starts); `lead` is the same as a plain countdown, 0 afterwards.
    elapsed: g.phase === "bat" ? now - g.startAt : 0,
    lead: g.phase === "bat" ? Math.max(0, g.startAt - now) : 0,
    // Votes for double battle speed (0..2); `speed` is 2 only when both seats voted.
    speedVotes: g.phase === "bat" ? (g.speed ?? [false, false]).filter(Boolean).length : 0,
    speed: g.phase === "bat" && (g.speed ?? []).filter(Boolean).length === 2 ? 2 : 1,
    winner: g.winner,
    last: g.last && {
      ...g.last,
      inc: seat === null ? income(g.last.rnd) : g.last.inc[seat],
      // Spectators see only the round's base income; players see their own items.
      parts: seat === null ? { base: income(g.last.rnd), workers: { n: 0, pay: WORKER_PAY }, upkeep: 0, total: income(g.last.rnd) } : g.last.parts?.[seat],
      // each side sees only its own bounty
      bonus: seat === null ? null : (g.last.bonus?.[seat] ?? null),
    },
    // Workers: your own always; the enemy's stay hidden while the placement phase runs and show from the battle on (like new units).
    workers: g.phase === "dep" ? ([0, 1] as const).map((t) => (t === seat ? g.workers[t] : 0)) as [number, number] : g.workers,
    eco: seat === null ? null : g.eco[seat],
    strike: seat === null ? null : g.strike[seat],
    nextIncome: seat === null ? 0 : earnings(g, seat, g.rnd),
    // Running costs of your factory per round (already included in nextIncome); shown apart in the console.
    nextUpkeep: seat === null || !g.factory[seat] ? 0 : FACTORY_UPKEEP,
    ecos: g.eco.map((e, t) => !!e && (t === seat || !hideNew || e.since < g.rnd)),
    names: g.players.map((p) => p?.name ?? null),
    // The last finished battle, for replaying it.
    replay: g.phase === "dep" || g.phase === "over" ? g.replay : null,
  };
}

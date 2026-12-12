// Authoritative game rules for "Hexfront". Pure functions, no Cloudflare APIs.
// The server owns money, rosters, upgrades, rounds and base HP and computes every
// battle itself (public/sim.js); the browsers replay the same simulation.

import { createBattle, H, runBattle, survivors, W } from "../../public/sim.js";

export { H, W };

export const KINDS = ["sol", "kol", "mor", "dro", "flak"] as const;
export type Kind = (typeof KINDS)[number];
export const COST: Record<Kind, number> = { sol: 100, kol: 250, mor: 300, dro: 150, flak: 180 };
/** Keeps the server-side battle simulation within its CPU budget. */
export const MAX_UNITS = 100;

export type Team = 0 | 1;
export type Phase = "lobby" | "dep" | "bat" | "over";
export type Levels = Record<Kind, number>;

export interface RosterUnit {
  id: number;
  t: Kind;
  x: number;
  y: number;
  team: Team;
  /** Round in which the unit was placed (new units stay hidden from the enemy until the battle). */
  r: number;
}

export interface Player {
  name: string;
  token: string;
}

export interface LastResult {
  rnd: number;
  win: Team | null;
  n: number;
  inc: number;
}

/** Everything a browser needs to animate a battle. */
export interface BattleSetup {
  rnd: number;
  seed: number;
  ros: [RosterUnit[], RosterUnit[]];
  lv: [Levels, Levels];
}

/** One undoable step of the current deployment. */
export type Op =
  | { k: "place"; unit: RosterUnit }
  | { k: "sell"; unit: RosterUnit; index: number }
  | { k: "upgrade"; t: Kind };

export interface History {
  undo: Op[];
  redo: Op[];
}

const MAX_HISTORY = 200;
const noHistory = (): [History, History] => [{ undo: [], redo: [] }, { undo: [], redo: [] }];

export interface Game {
  hist: [History, History];
  players: (Player | null)[];
  phase: Phase;
  rnd: number;
  hp: [number, number];
  sup: [number, number];
  lv: [Levels, Levels];
  ros: [RosterUnit[], RosterUnit[]];
  ready: [boolean, boolean];
  seed: number | null;
  nextId: number;
  winner: Team | null;
  last: LastResult | null;
  /** Survivors of the running battle, applied once a player has watched it. */
  pending: [number[], number[]] | null;
  /** Length of the running battle in simulated seconds. */
  battleSecs: number;
  replay: BattleSetup | null;
  /** End of the deployment or battle time limit (epoch ms), set by the GameRoom. */
  deadline: number | null;
}

export type Action =
  | { type: "place"; t: Kind; x: number; y: number }
  | { type: "sell"; id: number }
  | { type: "upgrade"; t: Kind }
  | { type: "undo" }
  | { type: "redo" }
  | { type: "ready"; on: boolean }
  /** The player has watched (or skipped) the battle of this round. */
  | { type: "done"; rnd: number }
  | { type: "restart" };

/** Error with a short code the client translates (see I18N in public/game.js). */
export class RuleError extends Error {
  constructor(public code: string) {
    super(code);
  }
}

const START_HP = 20;
const START_SUPPLY = 400;

const baseLevels = (): Levels => ({ sol: 1, kol: 1, mor: 1, dro: 1, flak: 1 });

export const upgradeCost = (level: number) => 120 * level;

export function createGame(): Game {
  return {
    players: [null, null],
    phase: "lobby",
    ...freshMatch(),
  };
}

function freshMatch(): Omit<Game, "players" | "phase"> {
  return {
    rnd: 1,
    hp: [START_HP, START_HP],
    sup: [START_SUPPLY, START_SUPPLY],
    lv: [baseLevels(), baseLevels()],
    ros: [[], []],
    ready: [false, false],
    seed: null,
    nextId: 1,
    winner: null,
    last: null,
    pending: null,
    battleSecs: 0,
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

/** Throws a RuleError if (x, y) is not a legal placement for the team. */
export function checkPlacement(team: Team, x: number, y: number): void {
  if (team === 0) {
    if (x > W / 2 - 20) throw new RuleError("half");
    if (x < 28) throw new RuleError("near");
  } else {
    if (x < W / 2 + 20) throw new RuleError("half");
    if (x > W - 28) throw new RuleError("near");
  }
  if (y < 8 || y > H - 8) throw new RuleError("field");
}

/** Applies an action of the player in `seat` and returns the new game. Input is not mutated. */
export function applyAction(prev: Game, seat: Team, a: Action): Game {
  const g: Game = structuredClone(prev);
  const deploying = () => {
    if (g.phase !== "dep") throw new RuleError("phase");
    if (g.ready[seat]) throw new RuleError("isReady");
  };

  switch (a?.type) {
    case "place": {
      deploying();
      if (!isKind(a.t) || !isNum(a.x) || !isNum(a.y)) throw new RuleError("bad");
      checkPlacement(seat, a.x, a.y);
      if (g.sup[seat] < COST[a.t]) throw new RuleError("money");
      if (g.ros[seat].length >= MAX_UNITS) throw new RuleError("full");
      if (g.ros[seat].some((u) => Math.hypot(u.x - a.x, u.y - a.y) < 18)) throw new RuleError("overlap");
      record(g, seat, { k: "place", unit: { id: g.nextId++, t: a.t, x: a.x, y: a.y, team: seat, r: g.rnd } });
      break;
    }
    case "sell": {
      deploying();
      const i = g.ros[seat].findIndex((u) => u.id === a.id);
      if (i < 0) throw new RuleError("bad");
      record(g, seat, { k: "sell", unit: g.ros[seat][i], index: i });
      break;
    }
    case "upgrade": {
      deploying();
      if (!isKind(a.t)) throw new RuleError("bad");
      const cost = upgradeCost(g.lv[seat][a.t]);
      if (g.sup[seat] < cost) throw new RuleError("money");
      record(g, seat, { k: "upgrade", t: a.t });
      break;
    }
    case "undo": {
      deploying();
      const op = g.hist[seat].undo.pop();
      if (!op) return prev;
      revert(g, seat, op);
      g.hist[seat].redo.push(op);
      break;
    }
    case "redo": {
      deploying();
      const op = g.hist[seat].redo.pop();
      if (!op) return prev;
      perform(g, seat, op);
      g.hist[seat].undo.push(op);
      break;
    }
    case "ready": {
      if (g.phase !== "dep") throw new RuleError("phase");
      if (a.on && !g.ros[seat].length) throw new RuleError("noUnits");
      g.ready[seat] = !!a.on;
      if (g.ready[0] && g.ready[1]) startBattle(g);
      break;
    }
    case "done": {
      // The first player to finish watching advances the round; stale reports are ignored.
      if (g.phase !== "bat" || a.rnd !== g.rnd) return prev;
      endBattle(g);
      break;
    }
    case "restart": {
      if (g.phase !== "over") throw new RuleError("phase");
      Object.assign(g, freshMatch(), { phase: "dep" });
      break;
    }
    default:
      throw new RuleError("bad");
  }
  return g;
}

function record(g: Game, seat: Team, op: Op): void {
  perform(g, seat, op);
  const h = g.hist[seat];
  h.undo.push(op);
  if (h.undo.length > MAX_HISTORY) h.undo.shift();
  h.redo = [];
}

function perform(g: Game, seat: Team, op: Op): void {
  if (op.k === "place") {
    g.sup[seat] -= COST[op.unit.t];
    g.ros[seat].push(op.unit);
  } else if (op.k === "sell") {
    g.sup[seat] += COST[op.unit.t];
    g.ros[seat] = g.ros[seat].filter((u) => u.id !== op.unit.id);
  } else {
    g.sup[seat] -= upgradeCost(g.lv[seat][op.t]);
    g.lv[seat][op.t]++;
  }
}

/** Inverse of perform. Only valid for the most recent step, which the stack guarantees. */
function revert(g: Game, seat: Team, op: Op): void {
  if (op.k === "place") {
    g.sup[seat] += COST[op.unit.t];
    g.ros[seat] = g.ros[seat].filter((u) => u.id !== op.unit.id);
  } else if (op.k === "sell") {
    g.sup[seat] -= COST[op.unit.t];
    g.ros[seat].splice(op.index, 0, op.unit);
  } else {
    g.lv[seat][op.t]--;
    g.sup[seat] += upgradeCost(g.lv[seat][op.t]);
  }
}

/** The time limit of the current phase has passed. Input is not mutated. */
export function timeUp(prev: Game): Game {
  const g: Game = structuredClone(prev);
  if (g.phase === "bat") endBattle(g);
  else if (g.phase === "dep" && (g.ros[0].length || g.ros[1].length)) startBattle(g);
  else return prev;
  return g;
}

function startBattle(g: Game): void {
  g.phase = "bat";
  g.hist = noHistory();
  g.ready = [false, false];
  g.deadline = null;
  g.seed = crypto.getRandomValues(new Uint32Array(1))[0];
  g.replay = structuredClone({ rnd: g.rnd, seed: g.seed, ros: g.ros, lv: g.lv });
  simulate(g);
}

function simulate(g: Game): void {
  const battle = runBattle(createBattle(g.ros, g.lv, g.seed!));
  g.pending = survivors(battle);
  g.battleSecs = battle.t;
}

function endBattle(g: Game): void {
  if (!g.pending) simulate(g); // battle stored by an older version of the server
  const alive = g.pending!.map((ids) => new Set(ids));
  g.ros = [g.ros[0].filter((u) => alive[0].has(u.id)), g.ros[1].filter((u) => alive[1].has(u.id))];
  const a = g.ros[0].length;
  const b = g.ros[1].length;
  let win: Team | null = null;
  let n = 0;
  if (a && !b) {
    g.hp[1] -= 1 + a;
    win = 0;
    n = 1 + a;
  } else if (b && !a) {
    g.hp[0] -= 1 + b;
    win = 1;
    n = 1 + b;
  }
  g.rnd++;
  const inc = 200 * g.rnd + 200;
  g.sup[0] += inc;
  g.sup[1] += inc;
  g.last = { rnd: g.rnd - 1, win, n, inc };
  g.seed = null;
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
export function view(g: Game, seat: Team | null) {
  const hideNew = g.phase === "lobby" || g.phase === "dep";
  const visible = (t: Team) => t === seat || !hideNew;
  return {
    phase: g.phase,
    rnd: g.rnd,
    hp: g.hp,
    sup: seat === null ? null : g.sup[seat],
    lv: [0, 1].map((t) => (visible(t as Team) ? g.lv[t] : null)),
    ros: [0, 1].map((t) => (visible(t as Team) ? g.ros[t] : g.ros[t].filter((u) => u.r < g.rnd))),
    ready: g.ready,
    canUndo: seat !== null && g.hist[seat].undo.length > 0,
    canRedo: seat !== null && g.hist[seat].redo.length > 0,
    seed: g.phase === "bat" ? g.seed : null,
    winner: g.winner,
    last: g.last,
    names: g.players.map((p) => p?.name ?? null),
    // The last finished battle, for replaying it.
    replay: g.phase === "dep" || g.phase === "over" ? g.replay : null,
  };
}

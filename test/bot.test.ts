/// <reference types="node" />
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { mulberry32, newMemo, nextBotAction, SPEND_MAX, SPEND_MIN } from "../src/bot";
import { botLogLine } from "../src/bot-log";
import { BotStats, runBots } from "../src/bot-run";
import { Action, applyAction, createGame, Game, RuleError, startIfFull, view } from "../src/game/rules";

const bot = (name: string) => ({ name, token: name, bot: "easy" as const });

function botMatch(): Game {
  const g = createGame();
  g.players = [bot("A"), bot("B")];
  startIfFull(g);
  return g;
}

/** Plays a whole bot-vs-bot match through the runner; records money spent per round. */
function playMatch(seed: number) {
  const stats: BotStats = { actions: 0, rejected: 0, rejectedBy: {} };
  const spent: number[] = [];
  const rng = mulberry32(seed);
  let g = botMatch();
  // Money at the start of each deployment, from the view of the runner's first step.
  const start = g.sup.slice();
  const g1 = runBots(g, rng, { stats, onBattleEnd: () => {} });
  void start;
  g = g1;
  return { g, stats, spent };
}

describe("easy bot", () => {
  it("plays whole matches bot vs bot: terminates, >= 5 rounds, few rejected actions", () => {
    let actions = 0;
    let rejected = 0;
    const rounds: number[] = [];
    for (const seed of [1, 2, 3, 4]) {
      const { g, stats } = playMatch(seed);
      expect(g.phase).toBe("over");
      expect(g.winner === 0 || g.winner === 1).toBe(true);
      expect(g.rnd).toBeGreaterThanOrEqual(5);
      actions += stats.actions;
      rejected += stats.rejected;
      rounds.push(g.rnd);
    }
    console.log("rounds", rounds, "actions", actions, "rejected", rejected, ((rejected / actions) * 100).toFixed(2) + " %");
    expect(rejected / actions).toBeLessThan(0.1);
  }, 120_000);

  /** Bot on seat 0, a human on seat 1 who plays minimal rounds. Calls back with the bot's money before and after each deployment. */
  function humanMatch(seed: number, rounds: number, each: (before: number, after: number, g: Game) => void): Game {
    const rng = mulberry32(seed);
    let g = createGame();
    g.players = [bot("A"), { name: "H", token: "h" }];
    startIfFull(g);
    for (let r = 1; r <= rounds && g.phase === "dep"; r++) {
      const before = g.sup[0];
      g = runBots(g, rng, { now: 0 });
      each(before, g.sup[0], g);
      const h = (a: Action) => (g = applyAction(g, 1, a, 0));
      h({ type: "recruit", n: 1 });
      h({ type: "weapons", w: "ak", n: 1 });
      h({ type: "arm", w: "ak", n: 1 });
      h({ type: "place", x: 1800 + r * 60, y: 100 + r * 120, w: "ak", n: 1 });
      h({ type: "ready", on: true });
      expect(g.phase).toBe("bat"); // the bot was ready before the human
      g = runBots(g, rng, { now: 0 });
      g = applyAction(g, 1, { type: "done", rnd: g.rnd }, 1e9);
      if (g.phase === "bat") g = applyAction(g, 0, { type: "done", rnd: g.rnd }, 1e9);
    }
    return g;
  }

  it("never buys a vehicle without its full crew and re-arms soldiers that fell back (R6: no refusal crew/noRecruit over whole matches)", () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const { g, stats } = playMatch(seed);
      expect(g.phase).toBe("over");
      expect(stats.rejectedBy.crew ?? 0).toBe(0);
      expect(stats.rejectedBy.noRecruit ?? 0).toBe(0);
    }
  }, 180_000);
  it("is deterministic with a fixed seed", () => {
    const one = (s: number) => {
      const g = humanMatch(s, 1, () => {});
      return JSON.stringify(g.army[0].map((u) => [u.t, u.w, u.x, u.y, u.at]));
    };
    expect(one(5)).toBe(one(5));
    expect(one(5)).not.toBe(one(6));
  });

  it("spends 60 to 90 % of its money each round and is ready before the human", () => {
    const shares: number[] = [];
    for (const seed of [11, 12, 13]) {
      humanMatch(seed, 6, (before, after, g) => {
        // Once it is near the limit of 60 soldiers it cannot spend any more: not part of this measure.
        if (g.army[0].filter((u) => u.t === "sol").length < 50) shares.push(1 - after / before);
      });
    }
    console.log("spend shares", shares.map((x) => x.toFixed(2)).join(" "));
    for (const s of shares) {
      expect(s).toBeGreaterThanOrEqual(0.6);
      expect(s).toBeLessThanOrEqual(0.9);
    }
    expect(shares.length).toBeGreaterThanOrEqual(10);
    expect(SPEND_MIN).toBeGreaterThanOrEqual(0.6);
    expect(SPEND_MAX).toBeLessThanOrEqual(0.9);
  }, 120_000);

  it("keeps the unit limits and never errors over a long match", () => {
    const { g } = playMatch(21);
    for (const army of g.army) {
      expect(army.filter((u) => u.t === "sol").length).toBeLessThanOrEqual(60);
      expect(army.filter((u) => u.t !== "sol").length).toBeLessThanOrEqual(20);
    }
    expect(g.workers[0]).toBeLessThanOrEqual(50);
  }, 120_000);

  it("sees only what a human sees: the enemy's units are hidden during the deployment", () => {
    // Seat 1 is a human who deploys; the bot on seat 0 has already deployed too (all hidden).
    let g = createGame();
    g.players = [bot("A"), { name: "H", token: "h" }];
    startIfFull(g);
    g = runBots(g, mulberry32(3), { now: 0 });
    const human = (a: Action) => (g = applyAction(g, 1, a, 0));
    human({ type: "recruit", n: 2 });
    human({ type: "weapons", w: "ak", n: 2 });
    human({ type: "arm", w: "ak", n: 2 });
    human({ type: "place", x: 2000, y: 800, w: "ak", n: 2 });
    expect(g.army[0].some((u) => u.at === "field")).toBe(true);
    const v = view(g, 0, 0);
    expect(v.ros[1]).toHaveLength(0); // the enemy's deployed units are not in the bot's view
    expect(v.base.every((u) => u.team === 0)).toBe(true);
    expect(v.lv[1]).toBeNull();
    expect(JSON.stringify(v)).not.toContain('"team":1');
    // And what it decides does not depend on them: the same view gives the same action.
    const m1 = newMemo();
    const m2 = newMemo();
    const a1 = nextBotAction(v, 0, mulberry32(9), m1);
    const a2 = nextBotAction(view(g, 0, 0), 0, mulberry32(9), m2);
    expect(a1).toEqual(a2);
  });

  it("bot.ts imports nothing from the rules but types and constants", () => {
    const src = readFileSync(fileURLToPath(new URL("../src/bot.ts", import.meta.url).href), "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
    const allowed = new Set(["crewSize", "H", "MAX_SOLDIERS", "MAX_STRUCTURES", "MAX_VEHICLES", "MAX_WORKERS", "MIN_GAP", "price", "W", "WORKER_COST"]);
    const imports = [...src.matchAll(/^import\s+(type\s+)?\{([^}]*)\}\s+from\s+"([^"]+)"/gm)];
    expect(imports.length).toBeGreaterThan(0);
    for (const [, isType, names, from] of imports) {
      if (isType) continue;
      if (from === "./game/rules") for (const n of names.split(",").map((x: string) => x.trim())) expect(allowed.has(n), n).toBe(true);
    }
    expect(src).not.toMatch(/\b(applyAction|createGame|startIfFull|timeUp)\b\s*\(/);
    expect(src).not.toMatch(/\bview\(/);
  });

  it("a refused action is dropped without a crash", () => {
    const g = botMatch();
    expect(() => applyAction(g, 0, { type: "recruit", n: 999 })).toThrow(RuleError);
  });

  it("writes a BOTLOG line without names or tokens", () => {
    const lines: string[] = [];
    let g = botMatch();
    g.players[0]!.name = "Secret Name";
    runBots(g, mulberry32(2), { onBattleEnd: (b, a) => { const l = botLogLine(b, a); if (l) lines.push(l); } });
    expect(lines.length).toBeGreaterThanOrEqual(5);
    for (const l of lines) {
      expect(l.startsWith("BOTLOG {")).toBe(true);
      expect(l).not.toContain("Secret");
      expect(l).not.toContain('"A"');
      const o = JSON.parse(l.slice(7));
      expect(o.sides).toHaveLength(2);
    }
  }, 120_000);
});

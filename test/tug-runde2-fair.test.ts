// Tauziehen round 2, written from the order (docs/packages/tauziehen-masse.md), not from the builder's code. Part: determinism, fairness, the other modes (own file so it runs next to the others).
import { createHash } from "node:crypto";
import { describe, expect, it, onTestFinished } from "vitest";
// @ts-ignore plain JS modules
import * as rules from "../public/rt.js";
// @ts-ignore
import { SHOT_ALT } from "../public/sim.js";
// @ts-ignore
import { TUG, TUG_LOADOUT, TUG_TIER } from "../public/tug-cards.js";

const { createRt, rtAdvance, rtApply, rtEntry, rtStep, rtValid } = rules as any;
const make = (seed = 1) => createRt(seed, { tug: { loadouts: [TUG_LOADOUT, TUG_LOADOUT] } });
const rich = (b: any, m = 1e7) => { b.money = [m, m]; return b; };
const act = (b: any, team: number, a: any) => rtApply(b, team, a);
const ok = (b: any, team: number, a: any) => expect(act(b, team, a), JSON.stringify(a)).toBe(null);
const allTiers = (b: any, team: number) => { while (b.tug.tier[team] < 4) ok(b, team, { type: "tierup" }); };
const run = (b: any, secs: number, ev: any[] = []) => rtAdvance(b, b.tick + Math.round(secs * 60), ev);
const card = (tier: number) => TUG_LOADOUT.find((k: string) => TUG_TIER[k] === tier) as string;
/** what flows to a side in `secs` seconds (no orders, so nothing is spent) */
const earned = (b: any, team: number, secs = 60) => { const m = b.money[team]; run(b, secs); return b.money[team] - m; };

describe("Runde 2: determinism and fairness", () => {
  const orders: any[] = [{ type: "tierup" }, { type: "worker" }, { type: "workerup" }, { type: "tierup" }, { type: "fort", key: "mg", x: 0, y: 0 },
    { type: "queue", key: "ak", d: 1, n: 12 }, { type: "queue", key: "rpg", d: 1, n: 4 }, { type: "queue", key: "rkt", d: 1, n: 2 }, { type: "queue", key: "kol", d: 1 }];
  const match = (seed: number, first: number, secs: number) => {
    const b = rich(make(seed), 3000);
    for (const a of orders) for (const t of [first, 1 - first]) ok(b, t, a);
    run(b, secs);
    return b;
  };
  const state = (b: any) => JSON.stringify([b.tick, b.money, b.winner, b.tug.lost, b.tug.wl, b.units.map((u: any) => [u.team, u.x, u.y, u.hp]).sort()]);
  it("twice the same match gives the same state", () => {
    expect(state(match(5, 0, 90))).toBe(state(match(5, 0, 90)));
  }, 120_000);
  it("which side's clicks come first makes no difference", () => {
    expect(state(match(5, 1, 90))).toBe(state(match(5, 0, 90)));
  }, 120_000);
  it("mirrored orders: over 8 seeds neither side destroys clearly more, neither wins them all", () => {
    const sum = [0, 0], wins = [0, 0];
    const late = TUG.overtime; TUG.overtime = 7 * 60 * 60; onTestFinished(() => { TUG.overtime = late; }); // short overtime: every seed ends by 8:40
    for (let seed = 1; seed <= 8; seed++) {
      const b = match(seed, 0, 525);
      expect(b.over).toBe(true);
      sum[0] += b.tug.lost[0]; sum[1] += b.tug.lost[1];
      if (b.winner !== null) wins[b.winner]++;
    }
    expect(Math.min(...sum) / Math.max(...sum), `lost ${sum} wins ${wins}`).toBeGreaterThan(0.85);
    expect(Math.abs(wins[0] - wins[1]), `wins ${wins}`).toBeLessThanOrEqual(4);
  }, 600_000);
});

// Reference values made with the code of feature/tauziehen 8dbab6bf: `git archive 8dbab6bf public` into an empty
// folder and this very scenario run there with node; the working tree gave the same three values (29.12.2026).
describe("Runde 2: Endless and Classic compute as on 8dbab6bf", () => {
  const REF: [string, any, string][] = [
    ["endless", {}, "9404aea2e6ea945a890e046c0abff9c50060236d"],
    ["classic", { probe: true }, "9404aea2e6ea945a890e046c0abff9c50060236d"],
    ["classicAlt", { probe: true, alt: true }, "5b60aeb683b856ad49b3a177af3f1d4b664e21c9" /* 02.01.2027: the same base income of 1,000 $/s for every faction (V836; with the old numbers per faction the value before came out again); 01.01.2027: whole km/h for every unit (V828) and the income bonus needs more than half of the houses (before: more than the enemy); before that ranges in metres, sight, the open lattice of the towers; 31.12.2026: the new map "Sand Canyon", radio masts with a small circle in 10 s */],
  ];
  it.each(REF)("%s", (name, opts, want) => {
    (rules as any).RT.fog = true; onTestFinished(() => { (rules as any).RT.fog = true; }); // the old code had fog; it is out of the game for now (nebel-aus.test.ts)
    SHOT_ALT.all = SHOT_ALT.tank = SHOT_ALT.sniper = SHOT_ALT.lob = 1; onTestFinished(() => { SHOT_ALT.tank = 1.5; SHOT_ALT.sniper = 1.25; SHOT_ALT.all = 2.5; SHOT_ALT.lob = 2; }); // nor did its units reach 250 farther (reichweite-alt.test.ts)
    const b = createRt(11, opts);
    delete b.hz.need; delete b.hz.bon; // nor did hospital and bazaar take longer than other houses (bonushaeuser.test.ts)
    b.money = [5e6, 5e6]; b.chips = [1e6, 1e6];
    for (const t of [0, 1]) {
      rtApply(b, t, { type: "worker" });
      for (const key of t ? ["kol", "ak", "ak", "gl"] : ["ak", "uzi", "uzi", "rpg"]) rtApply(b, t, { type: name === "classicAlt" ? "now" : "queue", key, d: 1 });
    }
    if (name === "classicAlt") for (const t of [0, 1]) rtApply(b, t, { type: "deploy", units: t ? { kol: 1, ak: 4 } : { ak: 5, uzi: 4 } });
    const h = createHash("sha1");
    for (let i = 1; i <= 150 * 60; i++) { rtStep(b, []); if (i % 600 === 0) h.update(JSON.stringify([b.money, b.workers, b.units.map((u: any) => [u.id, u.t, u.x, u.y, u.hp, !!u.dead])])); }
    expect(h.digest("hex")).toBe(want);
  }, 120_000);
});

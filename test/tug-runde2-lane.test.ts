// Tauziehen round 2, written from the order (docs/packages/tauziehen-masse.md), not from the builder's code. Part: the delivery over the lane (own file so it runs next to the others).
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

/** Orders `n` of the first card for both sides and runs the delivery, looking at every tick. */
const deliver = (n: number) => {
  const b = rich(make(3));
  for (const h of b.units) h.hp = h.mh = 1e9;
  for (const t of [0, 1]) ok(b, t, { type: "queue", key: "ak", d: 1, n });
  const born: any[] = [];
  const outside: string[] = [];
  const see = (u: any, what: string) => { if (u.x < 0 || u.x > b.w || u.y < 0 || u.y > b.ch) outside.push(`${what} ${u.id} ${Math.round(u.x)}/${Math.round(u.y)}`); };
  while (b.tick < TUG.takt + 8 * 60) {
    const ev: any[] = [];
    rtStep(b, ev);
    for (const e of ev) if (e.k === "spawn") { born.push({ team: e.u.team, x: e.u.x, y: e.u.y }); see(e.u, "spawn"); }
    for (const u of b.units) if (!u.dead) see(u, "walk");
  }
  return { b, born, outside };
};

describe("Runde 2: the delivery spreads over the wider lane", () => {
  it("wider than the 500 of round 1", () => { expect(TUG.ch).toBeGreaterThan(500); });
  it("90 cards a side: all leave, across the width on both halves, both sides alike, nobody outside", () => {
    const { b, born, outside } = deliver(90);
    for (const team of [0, 1]) {
      const ys = born.filter((u) => u.team === team).map((u) => u.y);
      expect(ys.length).toBe(90);
      expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(500); // more than the whole old lane
      expect(ys.filter((y) => y < b.ch / 2).length).toBeGreaterThan(30);
      expect(ys.filter((y) => y > b.ch / 2).length).toBeGreaterThan(30);
    }
    const ys = (t: number) => born.filter((u) => u.team === t).map((u) => u.y).sort((p, q) => p - q);
    expect(ys(0)).toEqual(ys(1));
    expect(outside.slice(0, 3)).toEqual([]);
  }, 120_000);
  it("a very big order (900 cards a side, nothing limits it) still leaves no one outside the field", () => {
    const { born, outside } = deliver(900);
    expect(born.length).toBe(1800);
    expect(outside.slice(0, 3)).toEqual([]);
  }, 300_000);
});

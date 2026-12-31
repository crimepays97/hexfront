import { describe, expect, it } from "vitest";
import { createRt, rtAdvance } from "../public/rt.js";
import { statsFor } from "../public/sim.js";
import { MODULES } from "../public/fits.js";
import { tugLoadout, tugLoadoutFor, tugPrice, tugPriceFor } from "../public/tug.js";
import { COMBO, gearCode, gearPool } from "../public/tug-gear.js";
import { TUG, TUG_TIER } from "../public/tug-cards.js";

const match = (seed: number) => createRt(seed, { tug: { loadouts: [null, null], v2: true, event: null } });
const all = (b: any) => Object.keys(TUG_TIER).map((k) => [tugLoadout(b, k), tugPrice(b, k)]);

describe("tug: drawn gear", () => {
  it("follows the seed, and the price stays within 10 %", () => {
    expect(all(match(7))).toEqual(all(match(7)));
    expect(all(match(7))).not.toEqual(all(match(8)));
    for (const k of Object.keys(TUG_TIER)) {
      const base = (TUG.v2.cardPrice as any)[k] ?? TUG.price[TUG_TIER[k]];
      for (let seed = 1; seed < 30; seed++) expect(Math.abs(tugPriceFor(seed, k, null) - base)).toBeLessThanOrEqual(base * 0.1);
    }
    expect(tugLoadoutFor(7, "med")).toEqual([]);
    expect(tugLoadout(createRt(7, { tug: {} }), "ak")).toEqual([]);
  });
  it("draws a module that is new in the workshop", () => {
    (MODULES as any).probe = { s: "w", c: ["inf"], fx: { dm: 1.5 }, price: 0.5 };
    try {
      expect(gearPool("ak")).toContain("probe");
      expect(Array.from({ length: 200 }, (_, s) => gearCode(s, "ak"))).toContain("probe.~");
    } finally { delete (MODULES as any).probe; }
  });
});

describe("tug: combo", () => {
  it("gives the stages, speeds up and runs out", () => {
    const b: any = match(3), ev: any[] = [];
    const man = (team: number, i: number) => ({ id: b.nid++, t: "sol", w: "ak", team, x: 3000 + 4000 * team, y: 100 + i * 60, hp: 1, mh: 1, born: 0, card: "ak", cd: 9, a: 0, vx: 0, vy: 0 });
    const kill = (n: number) => { const u = Array.from({ length: n }, (_, i) => man(1, i)); b.units.push(...u); for (const o of u) b.tug.hits.push([o.id, 99, "blast0"]); rtAdvance(b, b.tick + 1, ev); };
    const own: any = man(0, 0);
    const slow = statsFor(b, own).s;
    for (const [n, level] of [[5, 1], [5, 2], [10, 3]]) { kill(n); expect(b.tug.combo[0].level).toBe(level); expect(statsFor(b, own).s / slow).toBeCloseTo(COMBO.speed[level]); }
    expect(ev.filter((e) => e.k === "combo").map((e) => e.level)).toEqual([1, 2, 3]);
    rtAdvance(b, b.tick + COMBO.ticks + 1, []);
    expect(b.tug.combo[0]).toMatchObject({ n: 0, level: 0 });
    expect(statsFor(b, own).s).toBeCloseTo(slow);
  });
});

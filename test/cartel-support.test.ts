import { describe, it, expect } from "vitest";
// @ts-ignore
import { createRt, rtApply, rtStep, rate, RT } from "../public/rt.js";
// @ts-ignore
import { simUnit, stepBattle, WEAPONS, EXT } from "../public/sim.js";
// @ts-ignore
import { cardPrice, chipPrice, unitOpen, TIER } from "../public/rt-cards.js";

describe("Smuggler and Protection racketeer (Drug Cartel)", () => {
  it("are Tier I cards of the Cartel with the same pistol, range 1870 (55 m), no chips", () => {
    for (const k of ["smu", "erp"]) {
      expect(WEAPONS[k]).toMatchObject({ d: 10, cd: 0.5, r: 1870 });
      expect([TIER[k], chipPrice(k)]).toEqual([1, 0]);
      expect(unitOpen(k, "cartel") && !unitOpen(k, "aegis")).toBe(true);
    }
    expect([cardPrice("smu"), cardPrice("erp")]).toEqual([40_000, 50_000]);
    const b = createRt(1, { factions: ["cartel", "aegis"] });
    b.money = [1_000_000, 0];
    expect(rtApply(b, 0, { type: "queue", key: "smu", d: 1 })).toBeNull();
    expect(rtApply(b, 0, { type: "queue", key: "erp", d: 1 })).toBeNull();
  });
  it("the racketeer collects at a house his side holds, one man to a house", () => {
    const b: any = createRt(3, { factions: ["cartel", "aegis"] });
    b.units = b.units.filter((u: any) => u.t !== "mgx");
    const k = 0, c = b.city[b.hz.ids[k]];
    b.hz.own[k] = 0; // the house is ours
    const mk = (x: number) => { const u = simUnit(b, { id: b.nid++, t: "sol", w: "erp", team: 0, x, y: c.y + c.hh + 60 }, 0); b.units.push(u); return u; };
    const a = mk(c.x), c2 = mk(c.x + 20);
    const m0 = b.money[0];
    for (let i = 0; i < 60 * 30; i++) { rtStep(b); b.hz.own[k] = 0; }
    expect([a.xk, c2.xk].filter((v) => v === k).length).toBe(1); // only one of them stands at it
    expect(b.money[0] - m0).toBeGreaterThan(EXT.rate * 8);
    const base = rate(b, 0); // the income shown includes his take (and only once: booked with the income)
    const holder = [a, c2].find((u) => u.xk === k)!;
    holder.dead = true;
    expect(base - rate(b, 0)).toBeCloseTo(EXT.rate, 6);
  });
});

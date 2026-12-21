import { describe, it, expect } from "vitest";
// @ts-ignore
import { createRt, rtApply, rtStep, rate, RT } from "../public/rt.js";
// @ts-ignore
import { simUnit, stepBattle, WEAPONS, SMUG, EXT } from "../public/sim.js";
// @ts-ignore
import { cardPrice, chipPrice, unitOpen, TIER } from "../public/rt-cards.js";

describe("Smuggler and Protection racketeer (Drug Cartel)", () => {
  it("are Tier I cards of the Cartel with the same pistol, range 600, no chips", () => {
    for (const k of ["smu", "erp"]) {
      expect(WEAPONS[k]).toMatchObject({ d: 10, cd: 0.5, r: 600 });
      expect([TIER[k], chipPrice(k)]).toEqual([1, 0]);
      expect(unitOpen(k, "cartel") && !unitOpen(k, "aegis")).toBe(true);
    }
    expect([cardPrice("smu"), cardPrice("erp")]).toEqual([40_000, 50_000]);
    const b = createRt(1, { factions: ["cartel", "aegis"] });
    b.money = [1_000_000, 0];
    expect(rtApply(b, 0, { type: "queue", key: "smu", d: 1 })).toBeNull();
    expect(rtApply(b, 0, { type: "queue", key: "erp", d: 1 })).toBeNull();
  });
  it("the Smuggler runs past an enemy without stopping and is paid at the enemy end", () => {
    const b: any = createRt(3, { factions: ["cartel", "aegis"], houses: false, city: false });
    b.units = b.units.filter((u: any) => u.t !== "mgx");
    const s = simUnit(b, { id: b.nid++, t: "sol", w: "smu", team: 0, x: 3000, y: 2500 }, 0);
    const foe = simUnit(b, { id: b.nid++, t: "sol", w: "ak", team: 1, x: 3400, y: 2500 }, 0);
    foe.hp = foe.mh = 1e7; foe.cd = 1e9; foe.s = 0; // never hits, never moves on
    b.units.push(s, foe);
    s.sh = 3; // three diamond shards: the only thing he pays (Bene 19.12.2026)
    const money = b.money[0];
    let passed = false;
    for (let i = 0; i < 60 * 120 && !s.through; i++) { rtStep(b); if (s.x > 3400) passed = true; if (s.dead) break; }
    expect(passed).toBe(true);
    expect(s.through).toBe(true);
    expect(b.money[0] - money).toBeGreaterThanOrEqual(3 * RT.shardValue);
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

describe("Smuggler and houses", () => {
  it("runs on past houses without stopping (Bene 18.12.2026)", async () => {
    // @ts-ignore
    const { createRt, rtStep } = await import("../public/rt.js");
    // @ts-ignore
    const { simUnit } = await import("../public/sim.js");
    const b: any = createRt(5, { factions: ["cartel", "aegis"] });
    b.units = [];
    const c = b.city[b.hz.ids[0]];
    const u = simUnit(b, { id: b.nid++, t: "sol", w: "smu", team: 0, x: c.x - c.hw - 150, y: c.y }, 0);
    b.units.push(u);
    let x = u.x, still = 0;
    for (let i = 0; i < 60 * 20; i++) { rtStep(b); if (Math.abs(u.x - x) < 0.2) still++; x = u.x; }
    expect(still).toBeLessThan(30);
    expect(u.x).toBeGreaterThan(c.x + 500);
  });
});

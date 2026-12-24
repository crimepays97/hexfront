// Krasny Vektor lives on oil only (Ben 19.12.2026): no money per second, every worker adds 2 % oil (added up, 50 workers = +100 %), oil sells for 20 times, and its vehicles burn 50 % more oil on the unit itself.
import { describe, expect, it } from "vitest";
// @ts-ignore
import { createRt, rtApply, RT, rate, oilRate } from "../public/rt.js";
// @ts-ignore
import { facMods } from "../public/factions.js";
// @ts-ignore
import { UNITS } from "../public/sim.js";
// @ts-ignore
import { sellPlan, tradeWindow } from "../public/trade-win.js";

const world = (facs: any) => { const b: any = createRt(3, { factions: facs, houses: false, city: false }); b.money = [9e7, 9e7]; return b; };

describe("Krasny Vektor oil economy", () => {
  it("has no base income and workers pay nothing; the oil tower pays 800 $/s per level only with the Gazprom shares", () => {
    const b = world(["krasny", "aegis"]);
    expect(rate(b, 0)).toBe(0);
    b.workers[0] = 10;
    expect(rate(b, 0)).toBe(0);
    b.research[0] = { ...b.research[0], gazprom: true };
    expect(rate(b, 0)).toBe(800 * b.oilLv[0]);
    expect(rate(b, 1)).toBe(RT.income); // the other side keeps the base income
  });
  it("every worker adds 2 % oil, the shares are added up (50 workers = +100 %)", () => {
    const b = world(["krasny", "aegis"]);
    const base = RT.oilRate[b.oilLv[0]];
    expect(oilRate(b, 0)).toBeCloseTo(base);
    b.workers[0] = 10;
    expect(oilRate(b, 0)).toBeCloseTo(base * 1.2);
    b.workers[0] = 50;
    expect(oilRate(b, 0)).toBeCloseTo(base * 2);
    b.research[0] = { ...b.research[0], opec: true }; // OPEC (+50 %) is added, not multiplied
    expect(oilRate(b, 0)).toBeCloseTo(base * 2.5);
  });
  it("sells oil for 20 times the price; the others keep the normal price", () => {
    const b = world(["krasny", "aegis"]);
    b.oil = [100, 100];
    const m = [b.money[0], b.money[1]];
    expect(rtApply(b, 0, { type: "sell", n: 100 })).toBeNull();
    expect(rtApply(b, 1, { type: "sell", n: 100 })).toBeNull();
    expect(b.money[0] - m[0]).toBe(100 * RT.oilPrice * 20);
    expect(b.money[1] - m[1]).toBe(100 * RT.oilPrice);
  });
  it("has no faction property for fuel or pay any more; the vehicles carry the +50 % themselves", () => {
    const m = facMods("krasny");
    expect(m).not.toHaveProperty("fuel");
    expect(m).not.toHaveProperty("pay");
    expect([UNITS.btr.fuel, UNITS.tgr.fuel, UNITS.zar.fuel, UNITS.bab.fuel, UNITS.vol.fuel, UNITS.vos.fuel, UNITS.lob.fuel]).toEqual([8, 3, 8, 8, 15, 10, 15]);
  });
});

describe("trade window (oil tower and chip factory)", () => {
  const ctx: any = { lang: "de", live: true, money: 5e6, oil: 1000, oilLv: 3, chips: 250, chipLv: 2, demand: 4, faction: "aegis", workers: 0, research: {} };
  it("sells the chosen percent of the store", () => {
    expect(sellPlan({ ...ctx, sellPct: 25 }, "oil")).toMatchObject({ n: 250, gain: 250 * RT.oilPrice });
    expect(sellPlan({ ...ctx, sellPct: 100 }, "oil").n).toBe(1000);
    expect(sellPlan({ ...ctx, sellPct: 50 }, "chip")).toMatchObject({ n: 125, gain: 125 * RT.chipPrice });
    expect(sellPlan({ ...ctx, sellPct: 7 }, "oil").pct).toBe(100); // anything else counts as 100
  });
  it("Krasny's plan uses the 20-fold price", () => {
    expect(sellPlan({ ...ctx, faction: "krasny", sellPct: 50 }, "oil")).toMatchObject({ n: 500, unitPrice: RT.oilPrice * 20 });
  });
  it("shows the same three cards for both buildings, with the chosen percent marked", () => {
    for (const key of ["oil", "chip"]) {
      const h = tradeWindow({ ...ctx, sellPct: 75 }, key);
      expect(h.match(/<section/g)?.length).toBe(3);
      expect(h).toContain('data-act="pct:75"');
      expect(h).toMatch(/class="on"[^>]*data-act="pct:75"|data-act="pct:75"/);
      expect(h).toContain('data-act="sell"');
      expect(h).toContain('data-act="upgrade"');
    }
  });
});

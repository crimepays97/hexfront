import { describe, it, expect } from "vitest";
import { UNITS, FORT_STATS, FORT_LV, statsFor } from "../public/sim.js";
import { fortUpCost, FORT_UP_PRICE } from "../public/rt.js";
import { cardPrice } from "../public/rt-cards.js";

const fort = (t: "mg" | "pak" | "mor", lv: number, extra = {}) => statsFor({}, { t, team: 0, lv, ...extra } as any);

describe("upgrades of the emplacements (Bene 23.12.2026)", () => {
  it("level 2 of the MG nest and the anti-tank gun has set damage and range", () => {
    expect([fort("mg", 2).d, fort("mg", 2).r]).toEqual([20, 1000]);
    expect([fort("pak", 2).d, fort("pak", 2).r]).toEqual([350, 1200]);
    expect([fort("mg", 3).d, fort("mg", 3).r]).toEqual([23, 1075]);
    expect([fort("pak", 3).d, fort("pak", 3).r]).toEqual([420, 1290]);
  });
  it("level 3 is never the weaker one", () => {
    for (const t of ["mg", "pak", "mor"] as const) {
      expect(fort(t, 3).d / fort(t, 3).cd).toBeGreaterThan(fort(t, 2).d / fort(t, 2).cd);
      expect(fort(t, 3).d).toBeGreaterThan(fort(t, 2).d);
      expect(fort(t, 3).r).toBeGreaterThan(fort(t, 2).r);
    }
  });
  it("the howitzer keeps its factors; a roof still adds its range on top", () => {
    expect(fort("mor", 2).d).toBeCloseTo(UNITS.mor.d * FORT_LV[2]!.d);
    expect(fort("mg", 2, { roof: 0 }).r).toBe(FORT_STATS.mg[2].r + 100);
  });
  it("level 2 costs 200.000, level 3 still the price of the card", () => {
    for (const t of ["mg", "pak"] as const) {
      expect(fortUpCost({ t })).toBe(FORT_UP_PRICE[t]);
      expect(fortUpCost({ t })).toBe(200_000);
      expect(fortUpCost({ t, lv: 2, paid: cardPrice(t) + 200_000 })).toBe(cardPrice(t));
      expect(fortUpCost({ t, lv: 3 })).toBe(null);
    }
    expect(fortUpCost({ t: "mor" })).toBe(cardPrice("mor") / 2);
    expect(fortUpCost({ t: "mor", lv: 2, paid: cardPrice("mor") * 1.5 })).toBe(cardPrice("mor"));
  });
});

import { describe, it, expect } from "vitest";
import { simUnit, UNITS, FORT_STATS, FORT_LV, statsFor } from "../public/sim.js";
import { ALT_RES } from "../public/squad.js";
import { cardStats } from "../public/card-tip.js";
import { createRt, rtStep, fortUpCost, FORT_UP_PRICE } from "../public/rt.js";
import { cardPrice } from "../public/rt-cards.js";

const fort = (t: "mg" | "pak" | "mor", lv: number, extra = {}) => statsFor({}, { t, team: 0, lv, ...extra } as any);

describe("upgrades of the emplacements (Bene 23.12.2026)", () => {
  it("level 2 of the MG nest and the anti-tank gun has set damage and range", () => {
    expect([fort("mg", 2).d, fort("mg", 2).r]).toEqual([20, 3060]);
    expect([fort("pak", 2).d, fort("pak", 2).r]).toEqual([350, 3570]);
    expect([fort("mg", 3).d, fort("mg", 3).r]).toEqual([23, 3230]);
    expect([fort("pak", 3).d, fort("pak", 3).r]).toEqual([420, 3910]);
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
    expect(fort("mg", 2, { roof: 0 }).r).toBe(FORT_STATS.mg[2].r + 340);
  });
  it("in the new Classic the shell of the howitzer deals 250 and 500 (Bene 29.12.2026), its rate stays, its range is the same (the 500 of V751 is in the base numbers since 30.12.2026)", () => {
    const alt = (lv: number) => statsFor({ research: [ALT_RES] }, { t: "mor", team: 0, lv } as any);
    expect([1, 2, 3].map((n) => alt(n).d)).toEqual([120, 250, 500]);
    expect([1, 2, 3].map((n) => Math.round(fort("mor", n).d))).toEqual([120, 144, 174]);
    for (const n of [2, 3]) expect([alt(n).r, alt(n).cd]).toEqual([fort("mor", n).r, fort("mor", n).cd]);
    expect([1, 2, 3].map((n) => cardStats("mor", ALT_RES, "aegis", n)!.dmg)).toEqual([120, 250, 500]);
  });
  it("a shell in a real match of the new Classic hits that hard, in the other modes as before", () => {
    const hit = (alt: boolean, lv: number) => {
      const b: any = createRt(5, { factions: ["aegis", "krasny"], probe: true, alt, city: false, houses: false }); b.units = [];
      const put = (u: any) => { const v = simUnit(b, { id: b.nid++, ...u }, 1); b.units.push(v); return v; };
      put({ t: "mor", team: 0, own: 0, x: 3000, y: 1000 }).lv = lv;
      const foe = put({ t: "mor", team: 1, own: 1, x: 6000, y: 1000 }); foe.cd = 1e9; foe.hp = foe.mh = 5000;
      b.rng = () => 0; // no scatter: a direct hit, at the longer distance the artillery needs since 30.12.2026
      for (let i = 0; i < 1500 && foe.hp === 5000; i++) rtStep(b, []);
      return Math.round(5000 - foe.hp);
    };
    expect([hit(true, 1), hit(true, 2), hit(true, 3)]).toEqual([120, 250, 500]);
    expect([hit(false, 2), hit(false, 3)]).toEqual([144, 174]);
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

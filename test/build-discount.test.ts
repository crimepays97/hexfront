// The discount of the weapons factory / airfield (5 % per level) counts for money, chips and scrap alike (Ben 19.12.2026).
import { describe, expect, it } from "vitest";
// @ts-ignore
import { unitPrice, unitChips, unitScrap, chipPrice, scrapPrice, buildDiscount } from "../public/rt-cards.js";

describe("factory and airfield discount", () => {
  it("cuts chips and scrap as well as money", () => {
    const res = { fd: 2, ad: 2 };
    for (const [key, fac] of [["tgr", "freedom"], ["dhe", "freedom"], ["pkr", "freedom"]] as const) {
      expect(buildDiscount(key, res)).toBe(10);
      if (chipPrice(key)) expect(unitChips(key, fac, res)).toBe(Math.round(chipPrice(key) * 0.9));
      if (scrapPrice(key)) expect(unitScrap(key, fac, res)).toBe(Math.round(scrapPrice(key) * 0.9));
      expect(unitPrice(key, fac, res)).toBeLessThan(unitPrice(key, fac, {}));
    }
    expect(unitScrap("pkr", "freedom", { fd: 0 })).toBe(scrapPrice("pkr"));
  });
});

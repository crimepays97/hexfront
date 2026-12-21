import { describe, it, expect } from "vitest";
import { factionFront, FRONT_FACTIONS } from "../public/base-front.js";

describe("faction base fronts", () => {
  for (const fac of FRONT_FACTIONS) {
    it(`${fac} builds a front with a fake kit`, () => {
      let n = 0;
      const k: any = new Proxy({}, { get: (_t, p) => (p === "then" ? undefined : (...a: any[]) => { n++; for (const v of a) if (typeof v === "number") expect(Number.isFinite(v)).toBe(true); }) });
      const fx: any = new Proxy({}, { get: () => () => {} });
      factionFront(fac, k, 174, 4334, 120, {}, 0, fx);
      expect(n).toBeGreaterThan(200);
    });
  }
});

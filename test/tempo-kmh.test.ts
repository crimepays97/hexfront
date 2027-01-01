import { expect, it } from "vitest";
// @ts-ignore
import { statsFor, UNITS, WEAPONS } from "../public/sim.js";
// @ts-ignore
import { cardStats } from "../public/card-tip.js";
// @ts-ignore
import { UNIT_CARDS } from "../public/rt-cards.js";
// @ts-ignore
import { kmh } from "../public/metres.js";

const field = (spot: number, more = {}) => ({ research: [{ spot, ...more }, {}] }) as any;
it("in the new Classic every unit moves at a whole number of km/h, in the field as on its card", () => {
  for (const k of UNIT_CARDS as string[]) {
    const man = !!(WEAPONS as any)[k], u = { t: man || k === "rek" ? "sol" : k, w: k === "rek" ? "ak" : man ? k : undefined, card: k, team: 0 };
    const s = (statsFor as any)(field(1), u).s, card = (cardStats as any)(k, { spot: 1 })?.speed;
    if (!s) continue;
    expect((s * 3.6) / 34, k).toBeCloseTo(Math.round((s * 3.6) / 34), 6);
    expect(card, k).toBeCloseTo(s, 6);
    expect(kmh(card, "de"), k).toMatch(/^\d+ km\/h$/);
  }
});
it("keeps the old speeds in the other modes, never stops a unit, and a research still adds its share", () => {
  const tank = { t: "kol", team: 0 }, ak = { t: "sol", w: "ak", card: "ak", team: 0 };
  expect((statsFor as any)({ research: [{}, {}] }, tank).s).toBe((UNITS as any).kol.s);
  expect(kmh((statsFor as any)(field(1), tank).s, "de")).toBe("7 km/h");
  expect(kmh((statsFor as any)(field(1, { combat: 1 }), ak).s, "de")).toBe("8 km/h");
  const zar = { t: "zar", team: 0 }; expect(kmh((statsFor as any)(field(1, { walze: 1 }), zar).s, "de")).toBe("6,6 km/h");
});

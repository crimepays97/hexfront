import { describe, it, expect } from "vitest";
// @ts-ignore
import { UNITS } from "../public/sim.js";
// @ts-ignore
import { cardPrice, chipPrice, unitOpen } from "../public/rt-cards.js";
// @ts-ignore
import { createRt, rtApply } from "../public/rt.js";

describe("Zar", () => {
  it("is the battle tank with 20 % more damage, a 15 % lower rate of fire, more thirst, fewer chips and speed 60", () => {
    const kol = UNITS.kol, zar = UNITS.zar;
    expect(zar).toMatchObject({ hp: kol.hp, r: kol.r, d: kol.d * 1.2, s: 60, fuel: (kol.fuel + 0.5) * 1.5, noAir: 1, armor: 1, crew: kol.crew });
    expect(kol.cd / zar.cd).toBeCloseTo(0.85, 2);
    expect(cardPrice("zar")).toBe(cardPrice("kol"));
    expect(chipPrice("zar")).toBe(chipPrice("kol") - 20);
  });
  it("belongs to Krasny Vektor only", () => {
    expect(unitOpen("zar", "krasny")).toBe(true);
    for (const f of ["aegis", "cartel", "aurora", "freedom", null]) expect(unitOpen("zar", f)).toBe(false);
    const b = createRt(1, { factions: ["krasny", "aegis"] });
    b.money = [5_000_000, 5_000_000]; b.chips = [500, 500];
    expect(rtApply(b, 0, { type: "queue", key: "zar", d: 1 })).toBeNull();
    expect(rtApply(b, 1, { type: "queue", key: "zar", d: 1 })).toBe("faction");
  });
});

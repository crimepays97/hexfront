import { describe, expect, it } from "vitest";
import { createRt, rtAdvance, rtApply, fortUpCost } from "../public/rt.js";
import { FORT_CARDS, cardName, ALT_PRICE } from "../public/rt-cards.js";
import { FORT_KINDS, UNITS, statsFor } from "../public/sim.js";

// "Luftabwehrsystem" (Bene 31.12.2026): an emplacement in three levels that only fires at aircraft.
const place = () => {
  const b: any = createRt(5, { factions: ["aegis", "krasny"], houses: false, city: false });
  b.units = [];
  const unit = (id: number, t: string, team: number, x: number) => ({ id, t, team, x, y: 800, ang: 0, ta: 0, hp: UNITS[t].hp, mh: UNITS[t].hp, cd: 0, card: t });
  return { b, unit };
};

describe("air defense system", () => {
  it("is an emplacement every faction can build, with three levels", () => {
    expect(FORT_CARDS).toContain("flak");
    expect(FORT_KINDS.has("flak")).toBe(true);
    expect(cardName("flak", "de").replace(/\u00ad/g, "")).toBe("Luftabwehrsystem");
    expect(ALT_PRICE.flak).toBe(60_000);
    expect([fortUpCost({ t: "flak", lv: 1 }, false), fortUpCost({ t: "flak", lv: 1 }, true), fortUpCost({ t: "flak", lv: 2 }, true)]).toEqual([200_000, 40_000, 55_000]);
    const b: any = createRt(5, { factions: ["cartel", "freedom"] });
    const at = (lv: number) => statsFor(b, { t: "flak", team: 0, lv });
    expect([at(1).d, at(2).d, at(3).d]).toEqual([30, 40, 50]);
    expect([at(1).r, at(2).r, at(3).r]).toEqual([1200, 1300, 1400]);
  });
  it("shoots a helicopter down and leaves ground units alone", () => {
    const air = place();
    air.b.units.push(air.unit(900, "flak", 0, 2000), air.unit(901, "dro", 1, 2700));
    rtAdvance(air.b, air.b.tick + 180);
    const heli = air.b.units.find((u: any) => u.id === 901);
    expect(heli === undefined || heli.hp < UNITS.dro.hp).toBe(true);
    const ground = place();
    ground.b.units.push(ground.unit(900, "flak", 0, 2000), ground.unit(901, "kol", 1, 2700));
    rtAdvance(ground.b, ground.b.tick + 180);
    expect(ground.b.units.find((u: any) => u.id === 901).hp).toBe(UNITS.kol.hp);
  });
  it("can be ordered in a match", () => {
    const { b, unit } = place();
    b.units.push(unit(900, "kol", 0, 3000)); // emplacements may stand up to the foremost own unit
    b.money[0] = 1_000_000;
    expect(rtApply(b, 0, { type: "fort", key: "flak", x: 1500, y: 800 })).toBeNull();
    expect(b.money[0]).toBeLessThan(1_000_000);
  });
});

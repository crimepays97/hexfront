import { describe, expect, it } from "vitest";
import { createRt, rtAdvance } from "../public/rt.js";
import { houseGoal, houseTaker, taker } from "../public/houses.js";
import { TAC, tacFits } from "../public/tactics.js";

describe("vehicles take no buildings (new Classic, Bene 31.12.2026)", () => {
  const match = (alt: boolean) => createRt(3, { ...(alt ? { probe: true, alt: true } : {}), factions: ["krasny", "cartel"] });
  const unit = (t: string) => ({ t, team: 0, x: 0, y: 0 }) as any;

  it("no vehicle takes a house or a post there, men do", () => {
    const b: any = match(true);
    for (const t of ["kol", "btr", "apc", "tgr", "bik"]) {
      expect(taker(unit(t))).toBe(true); // the square and the drop crate stay open to it
      expect(houseTaker(b, unit(t))).toBe(false);
      expect(houseGoal(b, unit(t))).toBe(null);
    }
    expect(houseTaker(b, { ...unit("sol"), w: "ak" })).toBe(true);
  });

  it("of the ground vehicles only tanks get the order to conquer (they drive round the goal), a man does", () => {
    for (const [t, want] of [["kol", true], ["btr", true], ["tgr", false], ["bik", false]] as const) {
      expect(tacFits(TAC.TAKE, unit(t)), t).toBe(want);
      expect(tacFits(TAC.ATT, unit(t))).toBe(true);
    }
    expect(tacFits(TAC.TAKE, { ...unit("sol"), w: "ak" })).toBe(true);
  });

  it("the old modes are as before", () => {
    const b: any = match(false);
    expect(houseTaker(b, unit("kol"))).toBe(true);
  });
});

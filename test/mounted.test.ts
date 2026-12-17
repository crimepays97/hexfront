// The Rebels' mounted Guerillero (tier II): 300 HP in all, the horse's 200 are shot first, then the rider fights on as a plain Guerillero.
import { describe, expect, it } from "vitest";
// @ts-ignore
import { createRt, rtAdvance, rtApply } from "../public/rt.js";
// @ts-ignore
import { simUnit, WEAPONS, statsFor, damage } from "../public/sim.js";
// @ts-ignore
import { TIER, cardPrice, placesOf, UNIT_FACTION } from "../public/rt-cards.js";

const world = () => { const b: any = createRt(5, { factions: ["freedom", "aegis"], houses: false, city: false }); b.units = []; b.money = [9e8, 9e8]; b.oil = [9999, 9999]; return b; };
const put = (b: any, w: string, team: number, x: number, y: number) => { const u: any = simUnit(b, { id: b.nid++, t: "sol", w, team, x, y }, 0); u.born = b.tick; u.cd = 999; b.units.push(u); return u; };

describe("mounted Guerillero", () => {
  it("is tier II, the Rebels', rides at 110 and has 300 HP (200 of them the horse's)", () => {
    expect(TIER.gur).toBe(2);
    expect(placesOf("gur")).toBe(3);
    expect(UNIT_FACTION.gur).toBe("freedom");
    expect(cardPrice("gur")).toBeGreaterThan(cardPrice("gue"));
    expect(WEAPONS.gur).toMatchObject({ s: 110, hp: 300, d: WEAPONS.gue.d, r: WEAPONS.gue.r, cd: WEAPONS.gue.cd });
    const b = world(); const u = put(b, "gur", 0, 2000, 2500);
    expect(u.hp).toBe(300);
    expect(statsFor(b, u).s).toBe(110);
  });
  it("when the horse is dead the rider stands up as a plain Guerillero at full 100 HP and speed 65", () => {
    const b = world(); const u = put(b, "gur", 0, 2000, 2500);
    u.hp -= 150; // 150 left: the horse still stands
    rtAdvance(b, b.tick + 2);
    expect(u.w).toBe("gur");
    u.hp = 90; // the horse is down (the last blow went into it)
    rtAdvance(b, b.tick + 2);
    expect(u.w).toBe("gue");
    expect(u.hp).toBeCloseTo(100, 5);
    expect(u.mh).toBeCloseTo(100, 5);
    expect(statsFor(b, u).s).toBe(65);
  });
  it("dies for good when one blow takes everything", () => {
    const b = world(); const u = put(b, "gur", 0, 2000, 2500);
    u.hp = -5;
    rtAdvance(b, b.tick + 2);
    expect(u.w).toBe("gur");
  });
});

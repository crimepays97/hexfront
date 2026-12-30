// The Rebels' Molotov thrower (tier I): the Grenadier's numbers, plus a fire over the blast area (5 s, 2 % max HP/s, no stacking).
import { describe, expect, it } from "vitest";
// @ts-ignore
import { createRt, rtAdvance } from "../public/rt.js";
// @ts-ignore
import { simUnit, WEAPONS, FIRE } from "../public/sim.js";
// @ts-ignore
import { TIER, cardPrice, UNIT_FACTION } from "../public/rt-cards.js";

const world = () => { const b: any = createRt(5, { factions: ["freedom", "aegis"], houses: false, city: false }); b.units = []; b.money = [9e8, 9e8]; b.oil = [9999, 9999]; return b; };
const put = (b: any, w: string, team: number, x: number, y: number, hp = 10000) => { const u: any = simUnit(b, { id: b.nid++, t: "sol", w, team, x, y }, 0); u.born = b.tick; u.cd = 999; u.mh = u.hp = hp; b.units.push(u); return u; };

describe("Molotov thrower", () => {
  it("has the Grenadier's numbers, tier I, the Rebels'", () => {
    for (const k of ["cd", "s", "core", "blast", "edge", "noAir"]) expect(WEAPONS.mol[k]).toBe(WEAPONS.gl[k]);
    expect(WEAPONS.mol.d).toBe(30); // the impact: the Grenadier throws 45
    expect(WEAPONS.mol.r).toBe(1870); // Ben 23.12.2026: the former Rebel bonus in the base number (the Grenadier: 2380); three times as far since 30.12.2026
    expect(WEAPONS.mol.fire).toBe(1);
    expect(TIER.mol).toBe(1);
    expect(UNIT_FACTION.mol).toBe("freedom");
    expect(cardPrice("mol")).toBeGreaterThan(0);
  });
  it("a fire burns 5 s over the blast area: 15 HP per second (flat), own men too, nothing for the Grenadier", () => {
    const b = world();
    const gun = put(b, "mol", 0, 2000, 2500); gun.cd = 0;
    const a = put(b, "ak", 1, 2400, 2500), c = put(b, "ak", 1, 2400, 2600); // c is 100 away: inside blast 150
    const far = put(b, "ak", 1, 2400, 2900); // outside
    rtAdvance(b, b.tick + 90); // thrown and burst
    b.units = b.units.filter((x: any) => x !== gun); // one throw only
    const hp0 = a.hp;
    rtAdvance(b, b.tick + 60);
    expect(hp0 - a.hp).toBeGreaterThan(13);
    expect(hp0 - a.hp).toBeLessThan(15.5);
    expect(far.hp).toBe(10000);
    rtAdvance(b, b.tick + 60 * (FIRE.secs + 2));
    const after = a.hp; rtAdvance(b, b.tick + 60);
    expect(a.hp).toBe(after); // the fire is out
    const g = world(); const gg = put(g, "gl", 0, 2000, 2500); gg.cd = 0; const t = put(g, "ak", 1, 2400, 2500);
    rtAdvance(g, g.tick + 90); const t0 = t.hp; rtAdvance(g, g.tick + 60);
    expect(t.hp).toBe(t0); // no fire from a grenade
  });
  it("fires do not stack", () => {
    const b = world(); const u = put(b, "ak", 1, 2400, 2500);
    b.fires = [{ x: 2400, y: 2500, r: 150, until: b.tick + 600, team: 0, src: 1 }, { x: 2410, y: 2500, r: 150, until: b.tick + 600, team: 0, src: 1 }];
    rtAdvance(b, b.tick + 60);
    expect(10000 - u.hp).toBeLessThan(16);
  });
  it("the impact (30, splash scaled down) also hurts the thrower's own side", () => {
    const b = world(); const gun = put(b, "mol", 0, 2000, 2500); gun.cd = 0;
    const foe = put(b, "ak", 1, 2400, 2500); const mine = put(b, "ak", 0, 2400, 2520);
    rtAdvance(b, b.tick + 90); // thrown and burst
    b.fires = []; // put the fire out: what is left is the impact alone
    const ids = [foe.hp, mine.hp];
    rtAdvance(b, b.tick + 1);
    expect([foe.hp, mine.hp]).toEqual(ids);
    expect(mine.hp).toBeLessThan(mine.mh);
    expect(foe.hp).toBeLessThan(foe.mh);
  });
});

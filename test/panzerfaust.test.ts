// The Rebels' Panzerfaust (tier II, 200K): the Javelin's guided rocket with 300 damage and 900 range.
import { describe, expect, it } from "vitest";
// @ts-ignore
import { createRt, rtAdvance } from "../public/rt.js";
// @ts-ignore
import { simUnit, WEAPONS } from "../public/sim.js";
// @ts-ignore
import { TIER, cardPrice, chipPrice, placesOf, UNIT_FACTION } from "../public/rt-cards.js";

const world = () => { const b: any = createRt(5, { factions: ["freedom", "aegis"], houses: false, city: false }); b.units = []; b.money = [9e8, 9e8]; b.oil = [9999, 9999]; return b; };
const put = (b: any, t: string, w: string | undefined, team: number, x: number, y: number) => { const u: any = simUnit(b, { id: b.nid++, t, w, team, x, y }, 0); u.born = b.tick; b.units.push(u); return u; };

describe("Panzerfaust", () => {
  it("has the agreed numbers: tier II, 200K, 300 damage, range 900, a cheaper Javelin", () => {
    expect(WEAPONS.rkt).toMatchObject({ d: 300, r: 900, jav: 1, armorOnly: 1, antiAir: 1 });
    expect(WEAPONS.rkt.d).toBeLessThan(WEAPONS.jav.d);
    expect(WEAPONS.rkt.r).toBeLessThan(WEAPONS.jav.r);
    expect(cardPrice("rkt")).toBe(200_000);
    expect(cardPrice("rkt")).toBeLessThan(cardPrice("jav"));
    expect(chipPrice("rkt")).toBe(0);
    expect(TIER.rkt).toBe(2);
    expect(placesOf("rkt")).toBe(3);
    expect(UNIT_FACTION.rkt).toBe("freedom");
  });
  it("flies almost straight at its target with a slight arch, unlike the Javelin's climb and dive", () => {
    const flight = (w: string) => {
      const b = world(); const gun = put(b, "sol", w, 0, 2000, 2500); gun.cd = 0;
      const tank = put(b, "kol", undefined, 1, 2850, 2500); tank.cd = 999; tank.hp = tank.mh = 5000;
      let top = 0, seen = 0;
      for (let i = 0; i < 360; i++) { rtAdvance(b, b.tick + 1); for (const m of b.missiles) { top = Math.max(top, m.z); seen++; } }
      return { top, seen };
    };
    const r = flight("rkt"), j = flight("jav");
    expect(r.seen).toBeGreaterThan(5);
    expect(r.top).toBeLessThan(80); // a slight arch
    expect(j.top).toBeGreaterThan(400); // the Javelin climbs
  });
  it("hits a vehicle for 300 from 850 away, and ignores soldiers", () => {
    const b = world(); const gun = put(b, "sol", "rkt", 0, 2000, 2500); gun.cd = 0;
    const tank = put(b, "kol", undefined, 1, 2850, 2500); tank.cd = 999; tank.hp = tank.mh = 5000;
    const sol = put(b, "sol", "ak", 1, 2600, 2500); sol.cd = 999;
    rtAdvance(b, b.tick + 360);
    expect(5000 - tank.hp).toBeGreaterThanOrEqual(290);
    expect(sol.hp).toBe(sol.mh);
  });
});

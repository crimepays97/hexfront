// The Rebels' Panzerfaust (tier II, 200K): the Javelin's guided rocket with 250 damage and 900 range.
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
  it("has the agreed numbers: tier II, 200K, 250 damage, range 3060 (90 m), a cheaper Javelin", () => {
    expect(WEAPONS.rkt).toMatchObject({ d: 250, r: 3060, jav: 1 });
    expect(WEAPONS.rkt.armorOnly).toBeUndefined(); // it shoots at everything
    expect(WEAPONS.rkt).toMatchObject({ core: 17.5, blast: 50 }); // Bene 23.12.2026: halved again (35 / 100 before)
    expect(WEAPONS.rkt.d).toBeLessThan(WEAPONS.jav.d);
    expect(WEAPONS.rkt.r).toBe(WEAPONS.jav.r); // as far as the Javelin (the former Rebel bonus is in the base number)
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
  it("hits a vehicle for 250 from 850 away", () => {
    const b = world(); const gun = put(b, "sol", "rkt", 0, 2000, 2500); gun.cd = 0;
    const tank = put(b, "kol", undefined, 1, 2850, 2500); tank.cd = 999; tank.hp = tank.mh = 5000;
    rtAdvance(b, b.tick + 360);
    expect(5000 - tank.hp).toBeGreaterThanOrEqual(240);
  });
  it("shoots at infantry too, and the burst reaches the closest neighbour of the target at 60 %", () => {
    const b = world(); const gun = put(b, "sol", "rkt", 0, 2000, 2500); gun.cd = 0;
    const man = (team: number, y: number) => { const u = put(b, "sol", "ak", team, 2800, y); u.cd = 999; u.hp = u.mh = 5000; return u; };
    // soldiers never stand closer than 54: the core (17.5) holds only the target, the edge (50, measured to the body) the next man
    const a = man(1, 2500), edge = man(1, 2554), far = man(1, 2900), mine = man(0, 2446);
    // the men are held where they stand: walking, they would leave the small burst while the rocket flies
    const men = [a, edge, far, mine], at = men.map((u: any) => [u.x, u.y]);
    const hold = (ticks: number) => { for (let i = 0; i < ticks; i++) { men.forEach((u: any, k) => { [u.x, u.y] = at[k]; }); rtAdvance(b, b.tick + 1); } };
    hold(90); b.units = b.units.filter((x: any) => x !== gun);
    hold(240);
    expect(5000 - a.hp).toBeGreaterThanOrEqual(240); // the target
    const e = 5000 - edge.hp; expect(e).toBeGreaterThan(125); expect(e).toBeLessThan(170); // edge: 60 %
    expect(far.hp).toBe(5000);
    expect(mine.hp).toBe(5000); // no friendly fire
  });
});

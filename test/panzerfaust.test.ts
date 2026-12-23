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
  it("has the agreed numbers: tier II, 200K, 250 damage, range 900, a cheaper Javelin", () => {
    expect(WEAPONS.rkt).toMatchObject({ d: 250, r: 1000, jav: 1 });
    expect(WEAPONS.rkt.armorOnly).toBeUndefined(); // it shoots at everything
    expect(WEAPONS.rkt).toMatchObject({ core: 35, blast: 100 }); // Ben 17.12.2026: the burst radius halved (70 / 200 before)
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
  it("shoots at infantry too, and the burst hits the men round the target like a grenade (full in the core, 60 % at the edge)", () => {
    const b = world(); const gun = put(b, "sol", "rkt", 0, 2000, 2500); gun.cd = 0;
    const a = put(b, "sol", "ak", 1, 2800, 2500); a.cd = 999; a.hp = a.mh = 5000;
    const near = put(b, "sol", "ak", 1, 2810, 2500); near.cd = 999; near.hp = near.mh = 5000; // 10 away: in the core (35)
    const edge = put(b, "sol", "ak", 1, 2800, 2575); edge.cd = 999; edge.hp = edge.mh = 5000; // 75 away: at the edge
    const far = put(b, "sol", "ak", 1, 2800, 2900); far.cd = 999; far.hp = far.mh = 5000; // outside
    const mine = put(b, "sol", "ak", 0, 2800, 2530); mine.cd = 999; mine.hp = mine.mh = 5000;
    rtAdvance(b, b.tick + 90); b.units = b.units.filter((x: any) => x !== gun);
    rtAdvance(b, b.tick + 240);
    expect(5000 - a.hp).toBeGreaterThanOrEqual(240); // the target
    expect(5000 - near.hp).toBeGreaterThanOrEqual(150); // core or edge: the men drift apart while the rocket flies, the core is only 35 wide
    const e = 5000 - edge.hp; expect(e).toBeGreaterThan(125); expect(e).toBeLessThan(170); // edge: 60 %
    expect(far.hp).toBe(5000);
    expect(mine.hp).toBe(5000); // no friendly fire
  });
});

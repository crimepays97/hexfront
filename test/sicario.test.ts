// Bene 19.12.2026: the Sicario, the Cartel's tier II rifleman: AK-47 bursts and a C4 charge on enemy vehicles.
import { describe, expect, it } from "vitest";
// @ts-ignore
import { createRt, rtApply, rtStep, RT } from "../public/rt.js";
// @ts-ignore
import { simUnit, WEAPONS, UNITS, C4, armorOf } from "../public/sim.js";
// @ts-ignore
import { cardPrice, TIER, unitOpen } from "../public/rt-cards.js";

describe("Sicario", () => {
  it("is a Cartel tier II card for 200.000 $", () => {
    expect(cardPrice("sic")).toBe(200_000);
    expect(TIER.sic).toBe(2);
    expect(unitOpen("sic", "cartel")).toBe(true);
    expect(unitOpen("sic", "aegis")).toBe(false);
    const w = WEAPONS.sic;
    expect([w.hp, w.s, w.d, w.r, w.salvo]).toEqual([180, 85, 20, 2210, 3]);
  });
  it("throws C4 at an enemy vehicle every 6 s; it goes off 1 s after it sticks for 300", () => {
    const b: any = createRt(3, { factions: ["cartel", "aegis"], houses: false, city: false });
    b.units = b.units.filter((u: any) => u.t !== "mgx");
    const s = simUnit(b, { id: b.nid++, t: "sol", w: "sic", team: 0, x: 3000, y: 2500 }, 0);
    const tank = simUnit(b, { id: b.nid++, t: "kol", team: 1, x: 3500, y: 2500 }, 0);
    tank.s = 0; tank.cd = 1e9; // stands still and never shoots
    b.units.push(s, tank);
    const hp0 = tank.hp;
    const t0 = b.tick;
    const hits: number[] = [];
    let last = hp0;
    for (let i = 0; i < 60 * 14; i++) {
      s.hp = s.mh; s.cd = 1e9; // he must live to throw; the rifle stays quiet so that only the charges count
      rtStep(b);
      if (tank.hp < last) { hits.push(Math.round((b.tick - t0) / 60)); expect(last - tank.hp).toBe(C4.dm - armorOf("kol")); last = tank.hp; } // Panzerung 10 (Ben 21.12.2026)
    }
    // thrown at once, goes off about 1.2 s later; the next charge 6 s after the first throw
    expect(hits.length).toBe(3);
    expect(hits[1] - hits[0]).toBe(6);
  });
});

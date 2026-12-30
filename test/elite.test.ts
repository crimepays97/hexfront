import { describe, it, expect } from "vitest";
// @ts-ignore
import { createRt, rtApply } from "../public/rt.js";
// @ts-ignore
import { simUnit, stepBattle, WEAPONS } from "../public/sim.js";
// @ts-ignore
import { cardPrice, chipPrice, unitOpen, TIER } from "../public/rt-cards.js";

describe("Elite soldier (eli)", () => {
  it("is a Tier II card of Krasny Vektor for 200,000 without chips", () => {
    expect(WEAPONS.eli).toMatchObject({ d: 28, r: 2380, s: 70, hp: 180, salvo: 3 });
    expect([TIER.eli, cardPrice("eli"), chipPrice("eli")]).toEqual([2, 250_000, 0]);
    expect(unitOpen("eli", "krasny") && !unitOpen("eli", "aegis")).toBe(true);
    const b = createRt(1, { factions: ["krasny", "aegis"] });
    b.money = [1_000_000, 0];
    expect(rtApply(b, 0, { type: "queue", key: "eli", d: 1 })).toBeNull();
  });
  it("fires bursts of three rounds 0.1 s apart, a burst every 1.5 s, at ground and air", () => {
    for (const foeT of ["kol", "dro"]) {
      const b: any = createRt(1, { factions: ["krasny", "aegis"], houses: false, city: false });
      b.units = [];
      const e = simUnit(b, { id: b.nid++, t: "sol", w: "eli", team: 0, x: 3000, y: 2500 }, 0);
      const foe = simUnit(b, { id: b.nid++, t: foeT, team: 1, x: 3600, y: 2500 }, 0);
      foe.ret = 0; foe.hp = foe.mh = 1e7; foe.cd = 1e9; // it never shoots back
      b.units.push(e, foe);
      const shots: number[] = [];
      for (let i = 0; i < 60 * 6; i++) { const ev: any[] = []; stepBattle(b, ev); for (const x of ev) if (x.k === "fire" && x.u.id === e.id) shots.push(i); }
      expect(shots.length).toBeGreaterThanOrEqual(9);
      const gaps = shots.slice(1).map((v, i) => v - shots[i]);
      expect(gaps.slice(0, 2)).toEqual([6, 6]); // 0.1 s inside a burst
      expect(shots[3] - shots[0]).toBeGreaterThanOrEqual(87); expect(shots[3] - shots[0]).toBeLessThanOrEqual(93); // 1.5 s from burst to burst
      expect(foe.hp).toBeLessThan(foe.mh);
    }
  });
});

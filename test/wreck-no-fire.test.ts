// A destroyed vehicle leaves a wreck that only looks burning: it lights no ground fire and hurts nobody (Ben 19.12.2026).
import { describe, expect, it } from "vitest";
// @ts-ignore
import { createRt, rtAdvance } from "../public/rt.js";
// @ts-ignore
import { simUnit } from "../public/sim.js";

describe("wreck", () => {
  it("does no damage and lights no fire", () => {
    const b: any = createRt(5, { factions: ["freedom", "aegis"], houses: false, city: false }); b.units = [];
    const mk = (t: string, w: string | undefined, team: number, x: number) => { const u: any = simUnit(b, { id: b.nid++, t, w, team, x, y: 2500 }, 0); u.born = b.tick; u.cd = 999; b.units.push(u); return u; };
    const car = mk("btr", undefined, 0, 2000), walker = mk("sol", "ak", 1, 2010);
    const hp0 = walker.hp; car.hp = 0;
    rtAdvance(b, b.tick + 120);
    expect(car.dead).toBe(true);
    expect(b.fires?.length ?? 0).toBe(0);
    expect(walker.hp).toBe(hp0);
  });
});

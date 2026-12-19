// A destroyed vehicle leaves a small ground fire (Ben 19.12.2026): 5 s, radius 30, 10 HP per second, only for ground vehicles, not for soldiers.
import { describe, expect, it } from "vitest";
// @ts-ignore
import { createRt, rtAdvance } from "../public/rt.js";
// @ts-ignore
import { simUnit, WRECK_FIRE, FIRE } from "../public/sim.js";

const world = () => { const b: any = createRt(5, { factions: ["freedom", "aegis"], houses: false, city: false }); b.units = []; b.money = [9e8, 9e8]; b.oil = [9999, 9999]; return b; };
const put = (b: any, t: string, w: string | undefined, team: number, x: number, y: number, hp = 10000) => { const u: any = simUnit(b, { id: b.nid++, t, w, team, x, y }, 0); u.born = b.tick; u.cd = 999; u.mh = u.hp = hp; b.units.push(u); return u; };

describe("burning wreck", () => {
  it("is smaller and weaker than the Molotov fire", () => {
    expect(WRECK_FIRE.r).toBeLessThan(150);
    expect(WRECK_FIRE.dps).toBeLessThan(FIRE.dps);
  });
  it("a vehicle's death lights a small fire that hurts a walker in it for 5 s, not one outside", () => {
    const b = world();
    const tank = put(b, "btr", undefined, 0, 2000, 2500, 1);
    const inn = put(b, "sol", "ak", 1, 2010, 2500), out = put(b, "sol", "ak", 1, 3400, 2500);
    tank.hp = 0; rtAdvance(b, b.tick + 2);
    expect(b.fires?.length).toBe(1);
    const h0 = inn.hp; rtAdvance(b, b.tick + 60);
    expect(h0 - inn.hp).toBeGreaterThan(0); expect(h0 - inn.hp).toBeLessThan(WRECK_FIRE.dps + 0.5); // he walks on, so less than a full second of burning
    expect(out.hp).toBe(10000);
    rtAdvance(b, b.tick + 60 * (FIRE.secs + 1)); const a = inn.hp; rtAdvance(b, b.tick + 60); expect(inn.hp).toBe(a);
  });
  it("a soldier's death lights nothing", () => {
    const b = world(); const s = put(b, "sol", "ak", 0, 2000, 2500, 1); s.hp = 0; rtAdvance(b, b.tick + 2);
    expect(b.fires?.length ?? 0).toBe(0);
  });
});

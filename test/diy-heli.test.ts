// The Rebels' DIY helicopter (tier III, 450K): Cobra's range, speed and oil, Mosquito's damage and rate of fire, 500 HP, ground and air.
import { describe, expect, it } from "vitest";
// @ts-ignore
import { createRt, rtAdvance } from "../public/rt.js";
// @ts-ignore
import { simUnit, UNITS } from "../public/sim.js";
// @ts-ignore
import { TIER, cardPrice, chipPrice, scrapPrice, unitOpen } from "../public/rt-cards.js";

const world = () => { const b: any = createRt(5, { factions: ["freedom", "aegis"], houses: false, city: false }); b.units = []; b.money = [9e8, 9e8]; b.oil = [9999, 9999]; return b; };
const put = (b: any, t: string, w: string | undefined, team: number, x: number, y: number) => { const u: any = simUnit(b, { id: b.nid++, t, w, team, x, y }, 0); u.born = b.tick; b.units.push(u); return u; };

describe("DIY helicopter", () => {
  it("has the agreed numbers", () => {
    const d = UNITS.dhe;
    expect(cardPrice("dhe")).toBe(320_000); // Ben 17.12.2026: 320.000 + 800 scrap (was 450.000)
    expect(scrapPrice("dhe")).toBe(800);
    expect(d).toMatchObject({ hp: 500, air: 1, d: 3.75, cd: 0.05, r: UNITS.dro.r + 200 /* 100 of its own, 100 the former Rebel bonus, now in the base number */, s: UNITS.dro.s, fuel: 1.5 });
    expect(TIER.dhe).toBe(3);
    expect(unitOpen("dhe", "freedom")).toBe(true);
    expect(unitOpen("dhe", "aegis")).toBe(false);
    expect(chipPrice("dhe")).toBe(0);
  });
  it("shoots soldiers and aircraft", () => {
    const b = world(); const h = put(b, "dhe", undefined, 0, 2000, 2500);
    const s = put(b, "sol", "ak", 1, 2500, 2500); s.cd = 999; s.mh = s.hp = 5000;
    const o = put(b, "dro", undefined, 1, 2500, 2400); o.cd = 999; o.mh = o.hp = 5000;
    rtAdvance(b, b.tick + 240);
    expect(5000 - s.hp + (5000 - o.hp)).toBeGreaterThan(50);
    expect(h.hp).toBeGreaterThan(0);
  });
});

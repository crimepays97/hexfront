import { describe, it, expect } from "vitest";
// @ts-ignore
import { createRt, rtApply } from "../public/rt.js";
// @ts-ignore
import { simUnit, stepBattle, UNITS } from "../public/sim.js";
// @ts-ignore
import { cardPrice, chipPrice, unitOpen, TIER } from "../public/rt-cards.js";

describe("Tigr", () => {
  it("is a Tier II card of Krasny Vektor for 220,000 without chips", () => {
    expect(UNITS.tgr).toMatchObject({ s: 90, r: 750, hp: 400, fuel: 1.5, cd: 0.1167, d: 10 });
    expect(UNITS.tgr.noAir).toBeUndefined();
    expect([TIER.tgr, cardPrice("tgr"), chipPrice("tgr")]).toEqual([2, 220_000, 0]);
    expect(unitOpen("tgr", "krasny") && !unitOpen("tgr", "aegis")).toBe(true);
    const b = createRt(1, { factions: ["krasny", "aegis"] });
    b.money = [1_000_000, 0];
    expect(rtApply(b, 0, { type: "queue", key: "tgr", d: 1 })).toBeNull();
  });
  for (const t of ["sol", "dro"]) it("hits " + (t === "dro" ? "a helicopter" : "a soldier") + " with its roof gun", () => {
    const b = createRt(1, { factions: ["krasny", "aegis"], houses: false, city: false });
    b.units = [];
    const tgr = simUnit(b, { id: b.nid++, t: "tgr", team: 0, x: 3000, y: 2500 }, 0), foe = simUnit(b, { id: b.nid++, t, w: t === "sol" ? "ak" : undefined, team: 1, x: 3500, y: 2500 }, 0);
    b.units.push(tgr, foe);
    const hp = foe.hp;
    for (let i = 0; i < 120; i++) stepBattle(b, []);
    expect(foe.hp).toBeLessThan(hp);
  });
});

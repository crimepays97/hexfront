import { describe, it, expect } from "vitest";
// @ts-ignore
import { createRt, rtAdvance, rtApply } from "../public/rt.js";
// @ts-ignore
import { simUnit, UNITS, armorOf } from "../public/sim.js";
// @ts-ignore
import { cardPrice, chipPrice, placesOf, UNIT_FACTION } from "../public/rt-cards.js";

describe("Lobster, the flame tank of Aegis", () => {
  it("has the agreed numbers", () => {
    expect(cardPrice("lob")).toBe(1_000_000);
    expect(chipPrice("lob")).toBe(150);
    expect(placesOf("lob")).toBe(7);
    expect(UNIT_FACTION.lob).toBe("krasny");
    expect(UNITS.lob).toMatchObject({ d: 10, cd: 0.1, r: 2720, flame: 1 });
  });
  it("only Krasny Vektor can order it, and it appears with the next tick", () => {
    const b = createRt(3, { factions: ["krasny", "cartel"], houses: false });
    b.money = [9e8, 9e8]; b.chips = [999, 999];
    expect(rtApply(b, 1, { type: "queue", key: "lob", d: 1 })).toBe("faction");
    expect(rtApply(b, 0, { type: "queue", key: "lob", d: 1 })).toBeNull();
    for (let s = 0; s < 25 * 60; s++) rtAdvance(b, b.tick + 1, []);
    expect(b.units.some((u: any) => u.t === "lob" && u.team === 0)).toBe(true);
  });
  it("burns from 800 away, 10 every 0.1 s, and catches the man beside the target", () => {
    const b = createRt(3, { factions: ["aegis", "cartel"], houses: false, city: false });
    b.units = []; b.oil = [9999, 9999];
    const mk = (spec: any) => { const u = simUnit(b, spec, 0); b.units.push(u); return u; };
    const lob = mk({ t: "lob", team: 0, x: 3000, y: 2500 });
    const foe = mk({ t: "mas", team: 1, x: 3790, y: 2500 }); foe.cd = 999;
    const near = mk({ t: "sol", w: "ak", team: 1, x: 3790, y: 2580 }); near.cd = 999; near.hp = near.mh = 5000;
    b.oil[1] = 0;
    const ev: any[] = [];
    for (let s = 0; s < 60; s++) rtAdvance(b, b.tick + 1, ev);
    const jets = ev.filter((e) => e.k === "flame" && e.id === lob.id);
    expect(jets.length).toBeGreaterThanOrEqual(9);
    expect(jets[0].hot).toBe(true);
    expect((foe.mh - foe.hp) / jets.length).toBeCloseTo(Math.max(1, 10 - armorOf("mas")), 5); // Panzerung (Ben 21.12.2026): 10 - 20, at least 1
    expect(near.hp).toBeLessThan(near.mh);
  });
});

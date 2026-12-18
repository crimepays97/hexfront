import { describe, it, expect } from "vitest";
// @ts-ignore
import { createRt, rtApply, rtStep } from "../public/rt.js";
// @ts-ignore
import { simUnit, UNITS, NAR } from "../public/sim.js";
// @ts-ignore
import { cardPrice, chipPrice, unitOpen, TIER } from "../public/rt-cards.js";

describe("Narco-Pickup (Drug Cartel)", () => {
  it("is a Tier II cartel card: 250.000, 500 HP, speed 110, no chips, Hoodlum weapon, range 650", () => {
    expect(UNITS.nar).toMatchObject({ s: 110, hp: 500, r: 650, d: 4, cd: 0.2 });
    expect([TIER.nar, cardPrice("nar"), chipPrice("nar")]).toEqual([2, 250_000, 0]);
    expect(NAR).toMatchObject({ r: 650, d: 4, cd: 0.2 });
    expect(unitOpen("nar", "cartel") && !unitOpen("nar", "aegis")).toBe(true);
    const b = createRt(1, { factions: ["cartel", "aegis"] });
    b.money = [1_000_000, 0];
    expect(rtApply(b, 0, { type: "queue", key: "nar", d: 1 })).toBeNull();
  });
  const run = (foe: { x: number; y: number }, ticks: number) => {
    const b: any = createRt(3, { factions: ["cartel", "aegis"], houses: false, city: false });
    b.units = b.units.filter((u: any) => u.t !== "mgx");
    const nar = simUnit(b, { id: b.nid++, t: "nar", team: 0, x: 3000, y: 2500 }, 0);
    const f = simUnit(b, { id: b.nid++, t: "sol", w: "ak", team: 1, x: foe.x, y: foe.y }, 0);
    f.hp = f.mh = 1e7; f.cd = 1e9; f.s = 0;
    b.units.push(nar, f);
    const x0 = nar.x;
    for (let i = 0; i < ticks; i++) rtStep(b);
    return { nar, f, b, x0 };
  };
  it("drives like the Technical and the passenger fires bullets at a target ahead", () => {
    const { nar, f, b } = run({ x: 3900, y: 2500 }, 240);
    expect(nar.dead).toBe(false);
    expect(f.hp).toBeLessThan(1e7 - 4 * 10);
    expect(b.bullets.some((p: any) => p.src === nar.id) || f.hp < 1e7).toBe(true);
  });
  it("takes a house like every ground unit", () => {
    const b: any = createRt(5, { factions: ["cartel", "aegis"] });
    b.units = b.units.filter((u: any) => u.t !== "mgx");
    const nar = simUnit(b, { id: b.nid++, t: "nar", team: 0, x: 2200, y: 2500 }, 0);
    b.units.push(nar);
    let took = false;
    for (let i = 0; i < 60 * 40 && !took; i++) { rtStep(b); took = b.hz.own.some((o: number) => o === 0); }
    expect(took).toBe(true);
  });
  it("the bed gunners hit targets at the side and directly behind", () => {
    const side = run({ x: 3000, y: 2900 }, 70).f, behind = run({ x: 2600, y: 2500 }, 40).f;
    expect(1e7 - side.hp).toBeGreaterThan(4 * 5);
    expect(1e7 - behind.hp).toBeGreaterThan(4 * 3);
  });
});

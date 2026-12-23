import { describe, expect, it } from "vitest";
// @ts-expect-error plain JS module without types
import { createRt, rtStep } from "../public/rt.js";
// @ts-expect-error plain JS module without types
import { simUnit, NAR, UNITS, WEAPONS } from "../public/sim.js";

// Bene 23.12.2026: the Hoodlum fires at the rate of his new recording (65 ms a shot), with the same damage a second as before
describe("the Uzi's rate", () => {
  const shoot = (t: string, research?: string) => {
    const b: any = createRt(1, { factions: ["cartel", "aegis"], houses: false, city: false });
    b.units = [];
    if (research) b.research[0][research] = true;
    const u = simUnit(b, { id: b.nid++, t, ...(t === "sol" ? { w: "uzi" } : {}), team: 0, x: 3000, y: 2500 }, 0); u.s = 0; u.hp = u.mh = 1e7;
    const f = simUnit(b, { id: b.nid++, t: "sol", w: "ak", team: 1, x: 3400, y: 2500 }, 0); f.hp = f.mh = 1e7; f.cd = 1e9; f.s = 0;
    b.units.push(u, f);
    for (let i = 0; i < 60; i++) rtStep(b); // aimed and in the rhythm
    const hp = f.hp;
    for (let i = 0; i < 1200; i++) rtStep(b); // 20 s
    return (hp - f.hp) / 20;
  };
  it("is the recording's, and 50 damage a second as before", () => {
    expect(WEAPONS.uzi).toMatchObject({ d: 3.25, cd: 0.065 });
    expect(NAR).toMatchObject({ d: 3.25, cd: 0.065 });
    expect([UNITS.nar.d, UNITS.nar.cd]).toEqual([3.25, 0.065]);
    expect(shoot("sol")).toBeGreaterThan(49); expect(shoot("sol")).toBeLessThan(51);
  });
  it("is met although 65 ms is no whole number of steps: 'diy' still adds a fifth", () => {
    expect(shoot("sol", "diy") / shoot("sol")).toBeCloseTo(1.2, 1);
  });
});

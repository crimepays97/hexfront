// The Cartel's research 'Auf Koks' (Ben 17.12.2026): 300.000, every unit 20 % faster.
import { describe, expect, it } from "vitest";
// @ts-ignore
import { createRt, rtApply, RT } from "../public/rt.js";
// @ts-ignore
import { researchOpen } from "../public/rt-cards.js";
// @ts-ignore
import { KOKS, statsFor, simUnit } from "../public/sim.js";

describe("Auf Koks", () => {
  it("costs 300.000, is the Cartel's alone and makes every unit 20 % faster (on top of the Cartel's 10 %), the bomber excepted", () => {
    expect(RT.research.koks).toBe(300_000);
    expect(researchOpen("koks", "cartel")).toBe(true);
    for (const f of ["aegis", "aurora", "krasny", "freedom"]) expect(researchOpen("koks", f)).toBe(false);
    const b: any = createRt(5, { factions: ["cartel", "aegis"], houses: false });
    const mk = (t: string, w: string | undefined, team: number) => { const u: any = simUnit(b, { id: b.nid++, t, w, team, x: 2000, y: 2000 }, 0); return u; };
    const sol = mk("sol", "uzi", 0), tank = mk("kol", undefined, 0), foe = mk("sol", "ak", 1), bmb = mk("bmb", undefined, 0);
    const s0 = statsFor(b, sol).s, t0 = statsFor(b, tank).s, f0 = statsFor(b, foe).s, b0 = statsFor(b, bmb).s;
    b.research[0].koks = true;
    expect(statsFor(b, sol).s).toBeCloseTo(s0 * KOKS, 6);
    expect(statsFor(b, tank).s).toBeCloseTo(t0 * KOKS, 6);
    expect(statsFor(b, foe).s).toBe(f0); // only the researching side
    expect(statsFor(b, bmb).s).toBe(b0);
    expect(KOKS).toBe(1.2);
  });
  it("can be researched in the lab for the Cartel only", () => {
    const b: any = createRt(5, { factions: ["cartel", "aegis"], houses: false });
    b.money = [9e7, 9e7]; b.lab = [true, true];
    expect(rtApply(b, 1, { type: "research", key: "koks" })).toBe("faction");
  });
});

import { describe, expect, it } from "vitest";
import { houseReach } from "../public/houses.js";
import { createRt } from "../public/rt.js";
import { farReach, sightOf, simUnit, statsFor, UNITS, WEAPONS } from "../public/sim.js";
import { tugStats } from "../public/tug-stats.js";

const match = (more = {}) => { const b = createRt(5, { factions: ["krasny", "cartel"], ...more } as any) as any; b.units = []; return b; };
const soldier = (b: any) => simUnit(b, { id: 1, t: "sol", w: "ak", team: 0, x: 3000, y: 900 } as any, 0);

describe("every weapon reaches three times as far (Ben 30.12.2026)", () => {
  it("in steps of 5 m, the minimum range too", () => {
    expect([WEAPONS.ak.r, UNITS.kol.r, WEAPONS.snp.r]).toEqual([2210, 3060, 4080]); // 65, 90, 120 m
    expect([UNITS.mor.min, UNITS.vol.min, UNITS.dar.min]).toEqual([2210, 2210, 2210]);
    for (const d of [...Object.values(WEAPONS), ...Object.values(UNITS)] as any[]) if (d.r0) { expect(d.r).toBe(farReach(d.r0)); expect(d.r % 170).toBe(0); }
  });
  it("what is no weapon stays", () => {
    expect([UNITS.med.r, UNITS.rad.r, UNITS.spw.r, UNITS.camp.r]).toEqual([700, 1400, 900, 650]);
  });
  it("the same in every Classic, Tauziehen keeps its own", () => {
    for (const more of [{}, { probe: true, alt: true }]) { const b = match(more); expect(statsFor(b, soldier(b)).r).toBe(2210); }
    expect(tugStats(WEAPONS.ak, "ak").r).toBe(750);
    expect(tugStats(WEAPONS.snp, "snp").r).toBe(1000);
  });
  it("the Machete Biker starts his run three times as far out, a house draws him from as far as before", () => {
    const b = match(), u = simUnit(b, { id: 2, t: "bik", team: 0, x: 3000, y: 900 } as any, 0);
    expect([sightOf(u, statsFor(b, u)), tugStats(UNITS.bik, "bik").see, houseReach(b, u)]).toEqual([2550, 875, 875]);
  });
  it("a house draws a unit from as far as before", () => {
    const b = match(), u = soldier(b);
    expect(houseReach(b, u)).toBe(750 + 400);
  });
});

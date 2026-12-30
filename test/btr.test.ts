// BTR-97 (Krasny Vektor) and the seventh derrick level that only this faction has.
import { describe, expect, it } from "vitest";
// @ts-ignore
import { BTR, simUnit, stepBattle, UNITS } from "../public/sim.js";
// @ts-ignore
import { createRt, oilNext, RT, rtApply } from "../public/rt.js";
// @ts-ignore
import { cardPrice, chipPrice, placesOf, UNIT_FACTION } from "../public/rt-cards.js";

const field = (...list: [string, number, number, number][]) => {
  const b = createRt(3, { factions: ["krasny", "cartel"], houses: false, city: false });
  b.units = []; b.oil = [9999, 9999];
  for (const [t, team, x, y] of list) { const u = simUnit(b, { t, team, x, y }, 0); u.cd = t === "btr" ? 0 : 999; b.units.push(u); }
  return b;
};
const sides = (x: number, y: number) => {
  const b = field(["btr", 0, 3000, 2500], ["sol", 1, x, y]), ev: any[] = [];
  b.units[0].a = 0;
  stepBattle(b, ev);
  return ev.filter((e) => e.k === "muzzle" && e.side).length;
};

describe("BTR-97", () => {
  it("has the stats of the order", () => {
    expect(UNITS.btr).toMatchObject({ hp: 1500, d: 13.3, cd: 0.1333, r: 2720, s: 60, fuel: 8 }); // 7.5 shots a second to the gun recording, the same damage per second (Bene 23.12.2026) // Krasny: oil use 8/s (Ben 20.12.2026) (Ben 19.12.2026)
    expect(BTR.side).toMatchObject({ d: 10, cd: 0.15, r: 2040 });
    expect([cardPrice("btr"), chipPrice("btr"), placesOf("btr"), UNIT_FACTION.btr]).toEqual([450_000, 20, 5, "krasny"]);
  });
  it("only Krasny Vektor can order it", () => {
    const b = createRt(3, { factions: ["krasny", "cartel"], houses: false });
    b.money = [9e8, 9e8]; b.chips = [999, 999];
    expect(rtApply(b, 1, { type: "queue", key: "btr", d: 1 })).toBe("faction");
    expect(rtApply(b, 0, { type: "queue", key: "btr", d: 1 })).toBeNull();
  });
  it("fires the side guns only into the 90 degrees of each side, up to 2040 (60 m)", () => {
    expect(sides(3000, 3000)).toBe(1); // abeam
    expect(sides(3000, 2000)).toBe(1); // the other side
    expect(sides(3500, 2500)).toBe(0); // dead ahead: the turret's business
    expect(sides(3000, 4600)).toBe(0); // 2100 away
  });
  it("aims and drives by the heavy gun: the hull does not swing round to a target in range", () => {
    const b = field(["btr", 0, 3000, 2500], ["kol", 1, 3000, 3000]);
    b.units[0].a = 0;
    for (let i = 0; i < 60; i++) stepBattle(b, []);
    const u = b.units[0];
    expect(Math.abs(u.a)).toBeLessThan(0.2);
    expect(u.ta).toBeGreaterThan(1.3);
  });
});

describe("seventh derrick level", () => {
  it("is open to Krasny Vektor only", () => {
    const b = createRt(3, { factions: ["krasny", "aegis"] });
    b.oilLv = [6, 6];
    expect(oilNext(b, 0)).toBe(RT.oilCost[6]);
    expect(oilNext(b, 1)).toBeNull();
    expect(RT.oilRate[7]).toBeGreaterThan(RT.oilRate[6]);
  });
});

import { describe, it, expect } from "vitest";
// @ts-ignore
import { createRt, rtApply, rtStep, RT } from "../public/rt.js";
// @ts-ignore
import { estatePts, ESTATE_ROAD } from "../public/estate.js";

describe("Cartel boss leaves his hacienda by the country road (Bene 19.12.2026)", () => {
  for (const team of [0, 1]) it(`team ${team}: the SUV starts behind the end line, drives the road onto the field, then the gang gets out and never runs out`, () => {
    const b: any = createRt(3, { factions: team ? ["aegis", "cartel"] : ["cartel", "aegis"] });
    b.units = b.units.filter((u: any) => u.t !== "mgx");
    b.money[team] = 1e7;
    expect(rtApply(b, team, { type: "queue", key: "bos", d: 1 })).toBeNull();
    let car: any;
    for (let i = 0; i < 20 * 60 + 5 && !car; i++) { rtStep(b); car = b.units.find((u: any) => u.t === "bsv" && u.team === team); }
    expect(car).toBeTruthy();
    const out = (x: number) => (team === 0 ? x < 0 : x > RT.w);
    expect(out(car.x)).toBe(true); // in the hacienda, behind the own end line
    expect(car.est).toBeDefined();
    const road = estatePts(team, RT.w, RT.h);
    expect(Math.hypot(car.x - road[0].x, car.y - road[0].y)).toBeLessThan(80);
    let left = false;
    for (let i = 0; i < 60 * 60 && car.est !== undefined; i++) { rtStep(b); if (car.est === undefined) break; }
    expect(car.est).toBeUndefined(); // it has reached the field
    expect(out(car.x)).toBe(false);
    expect(car.x > 0 && car.x < RT.w).toBe(true);
    for (let i = 0; i < 60 * 90 && car.cargo; i++) rtStep(b);
    const gang = b.units.filter((u: any) => u.team === team && u.esc !== undefined);
    expect(gang.length).toBeGreaterThanOrEqual(5);
    expect(gang.every((u: any) => u.born === undefined)).toBe(true); // a VIP: no time limit
    expect(ESTATE_ROAD.length).toBeGreaterThan(4);
  });
});

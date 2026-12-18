import { describe, it, expect } from "vitest";
// @ts-ignore
import { createRt, rtApply, rtStep, rate } from "../public/rt.js";
// @ts-ignore
import { simUnit, WEAPONS, BOSS } from "../public/sim.js";
// @ts-ignore
import { cardPrice, chipPrice, unitOpen, TIER, placesOf } from "../public/rt-cards.js";

const game = () => {
  const b: any = createRt(3, { factions: ["cartel", "aegis"] });
  b.units = b.units.filter((u: any) => u.t !== "mgx");
  b.money = [10_000_000, 10_000_000];
  return b;
};
const boss = (b: any, team = 0) => b.units.find((u: any) => u.team === team && !u.dead && WEAPONS[u.w]?.boss);

describe("Cartel boss", () => {
  it("is a Tier III cartel card for 500.000 with the Smuggler's pistol", () => {
    expect(WEAPONS.bos).toMatchObject({ d: 15, cd: 0.5, r: 600, c: 500_000 });
    expect([TIER.bos, cardPrice("bos"), chipPrice("bos"), placesOf("bos")]).toEqual([3, 500_000, 0, 5]);
    expect(unitOpen("bos", "cartel") && !unitOpen("bos", "aegis")).toBe(true);
  });
  it("rides with five guards in his SUV to a house, all get out there; leaves the order; only one at a time", () => {
    const b = game();
    expect(rtApply(b, 0, { type: "queue", key: "bos", d: 1 })).toBeNull();
    expect(rtApply(b, 0, { type: "queue", key: "bos", d: 1 })).toBe("queue"); // a second one in the order
    for (let i = 0; i < 20 * 60 + 5; i++) rtStep(b);
    const car = b.units.find((u: any) => u.t === "bsv" && u.team === 0);
    expect(car.cargo.length).toBe(1 + BOSS.guards);
    expect(boss(b)).toBeUndefined(); // inside
    expect(rtApply(b, 0, { type: "queue", key: "bos", d: 1 })).toBe("queue"); // he is on his way
    for (let i = 0; i < 60 * 90 && car.cargo; i++) rtStep(b);
    expect(car.cargo).toBeNull();
    expect(car.empty).toBe(true);
    expect(Math.min(...b.hz.ids.map((_: any, k: number) => Math.hypot((b.hz.bb[k][0] + b.hz.bb[k][1]) / 2 - car.x, (b.hz.bb[k][2] + b.hz.bb[k][3]) / 2 - car.y)))).toBeLessThan(600); // at a house
    const bs = boss(b);
    expect(bs).toBeTruthy();
    expect(b.units.filter((u: any) => u.esc === bs.id).length).toBe(BOSS.guards);
    expect(b.queue[0].bos).toBe(0);
    expect(rtApply(b, 0, { type: "queue", key: "bos", d: 1 })).toBe("queue"); // he is alive
    for (let i = 0; i < 60 * 60; i++) rtStep(b); // a minute later the empty car still stands (Bene 18.12.2026: until the boss dies)
    expect(b.units.includes(car)).toBe(true);
    expect(car.dead).toBeFalsy();
    bs.dead = true; bs.hp = 0;
    for (let i = 0; i < 3; i++) rtStep(b);
    expect(b.units.includes(car)).toBe(false); // the boss is dead: the car is gone
    expect(rtApply(b, 0, { type: "queue", key: "bos", d: 1 })).toBeNull(); // dead: available again
  });
  it("moves into a held house in 10 s: +15 % income, +15 % rate of fire; dead: gone", () => {
    const b = game();
    const k = 0, c = b.city[b.hz.ids[k]];
    b.hz.own[k] = 0;
    const bs = simUnit(b, { id: b.nid++, t: "sol", w: "bos", team: 0, x: c.x, y: c.y + c.hh + 60 }, 0);
    b.units.push(bs);
    for (let i = 0; i < 60 * 6; i++) { rtStep(b); b.hz.own[k] = 0; }
    expect(b.hz.boss[0]).toBeNull(); // not yet 10 s
    for (let i = 0; i < 60 * 12; i++) { rtStep(b); b.hz.own[k] = 0; }
    expect(b.hz.boss[0]).toMatchObject({ k });
    const withBoss = rate(b, 0), saved = b.hz.boss[0];
    b.hz.boss[0] = null;
    const without = rate(b, 0);
    b.hz.boss[0] = saved;
    expect(withBoss).toBeCloseTo(without * 1.15, 5);
    bs.dead = true; bs.hp = 0;
    for (let i = 0; i < 12; i++) { rtStep(b); b.hz.own[k] = 0; }
    expect(b.hz.boss[0]).toBeNull();
    expect(rate(b, 0)).toBeCloseTo(without, 5);
  });
});

describe("boss whose SUV was shot up", () => {
  it("walks on to a free house and takes it with his guards", () => {
    const b = game();
    rtApply(b, 0, { type: "queue", key: "bos", d: 1 });
    for (let i = 0; i < 20 * 60 + 5; i++) rtStep(b);
    const car = b.units.find((u: any) => u.t === "bsv" && u.team === 0);
    for (let i = 0; i < 60 * 8; i++) rtStep(b);
    car.hp = 0; // shot up on the way, before any house is held
    let bs: any;
    for (let i = 0; i < 60 * 120 && !b.hz.boss[0]; i++) { rtStep(b); bs = boss(b); }
    expect(car.cargo).toBeNull();
    expect(bs && !bs.dead).toBe(true);
    expect(b.hz.boss[0]).toBeTruthy();
  });
});

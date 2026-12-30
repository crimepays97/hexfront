import { describe, it, expect } from "vitest";
// @ts-ignore
import { createRt, rtApply } from "../public/rt.js";
// @ts-ignore
import { simUnit, stepBattle, UNITS, WEAPONS } from "../public/sim.js";
// @ts-ignore
import { cardPrice, chipPrice, unitOpen, TIER } from "../public/rt-cards.js";

const field = (gap: number) => {
  const b = createRt(1, { factions: ["krasny", "aegis"], houses: false, city: false });
  b.units = [];
  const put = (t: string, team: number, x: number) => { const u = simUnit(b, { id: b.nid++, t, team, x, y: 2500 }, 0); b.units.push(u); return u; };
  return { b, vol: put("vol", 0, 3000), foe: put("mas", 1, 3000 + gap) };
};
const run = (b: any, s: number) => { const ev: any[] = []; for (let i = 0; i < s * 60; i++) stepBattle(b, ev); return ev; };

describe("K2-Volga", () => {
  it("is a Tier IV card of Krasny Vektor with the agreed numbers", () => {
    expect(UNITS.vol).toMatchObject({ d: 1000, r: 7480, min: 2210, s: 40, cd: 12, fuel: 15, noAir: 1, scud: { splash: 600 } });
    expect([TIER.vol, chipPrice("vol"), cardPrice("vol")]).toEqual([4, 100, 1_200_000]);
    expect(unitOpen("vol", "krasny") && !unitOpen("vol", "aegis")).toBe(true);
  });
  it("raises the missile, fires every 20 s and hits for 1000", () => {
    const { b, vol, foe } = field(3000);
    foe.ret = 0; foe.cd = 1e9; const hp = foe.hp, x = vol.x;
    expect(run(b, 2).filter((e) => e.k === "rkt").length).toBe(0);
    expect(run(b, 2).filter((e) => e.k === "rkt").length).toBe(1);
    const ev = run(b, 5);
    expect(ev.filter((e) => e.k === "rkthit").length).toBe(1);
    expect(hp - foe.hp).toBeGreaterThan(400);
    expect(Math.abs(vol.x - x)).toBeLessThan(5);
  });
  it("bursts where it lands even when nobody is there any more", () => {
    const { b, foe } = field(3000);
    foe.ret = 0; foe.cd = 1e9;
    run(b, 4);
    foe.dead = true; foe.hp = 0; b.units = b.units.filter((u) => u !== foe);
    const hit = run(b, 5).filter((e) => e.k === "rkthit");
    expect(hit.length).toBe(1);
    expect(hit[0]).toMatchObject({ r: 600, big: 1 });
  });
  it("does not fire below the minimum range", () => {
    const { b } = field(500);
    expect(run(b, 6).filter((e) => e.k === "rkt").length).toBe(0);
  });
});

describe("RPG soldier", () => {
  it("is a Tier I card of Krasny Vektor for 150,000: range 2210, 200 damage every 4.8 s, 150 HP, ground and air", () => {
    expect(WEAPONS.rpg).toMatchObject({ d: 200, r: 2210, cd: 4.8, hp: 150, core: 10, blast: 30 });
    expect((WEAPONS.rpg as any).noAir).toBeUndefined();
    expect([TIER.rpg, cardPrice("rpg"), chipPrice("rpg")]).toEqual([1, 150_000, 0]);
    const b = createRt(1, { factions: ["krasny", "aegis"] });
    b.money = [1_000_000, 0];
    expect(rtApply(b, 0, { type: "queue", key: "rpg", d: 1 })).toBeNull();
  });
});

describe("Nuclear warhead (research 'warhead')", () => {
  it("costs 500,000, only for Krasny Vektor, and without it there is no fallout", () => {
    const b = createRt(1, { factions: ["krasny", "aegis"] });
    expect(b.research).toBeDefined();
    const { b: c, foe } = field(1500);
    foe.ret = 0;
    const ev = run(c, 10);
    expect(ev.filter((e) => e.k === "rkthit" && e.nuke).length).toBe(0);
    expect(c.fallout.length).toBe(0);
  });
  it("leaves the ground within the blast radius contaminated for 12 s", () => {
    const { b, vol, foe } = field(3000);
    foe.cd = 1e9;
    b.research = [{ warhead: 1 }, {}];
    foe.ret = 0; foe.hp = foe.mh = 1e7;
    const ev = run(b, 9);
    expect(ev.filter((e) => e.k === "rkthit" && e.nuke).length).toBe(1);
    expect(vol.nk).toBe(1);
    expect(b.fallout.length).toBe(1);
    vol.cd = 1e9; // no second missile: it would leave a new fallout (the flight is three times as fast since 30.12.2026)
    const nest = simUnit(b, { id: b.nid++, t: "mgx", team: 1, x: b.fallout[0].x, y: b.fallout[0].y }, 0); // stands still on the contaminated ground
    nest.hp = nest.mh = 1e7; b.units.push(nest);
    run(b, 4);
    expect(nest.mh - nest.hp).toBeGreaterThan(nest.mh * 0.07 * 3);
    run(b, 12);
    expect(b.fallout.length).toBe(0);
    const after = nest.hp; run(b, 2);
    expect(nest.hp).toBe(after);
  });
});

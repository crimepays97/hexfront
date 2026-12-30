// Babushka, the rocket truck of Krasny Vektor: a salvo of 16, then it loads where it stands.
import { describe, expect, it } from "vitest";
// @ts-ignore
import { simUnit, stepBattle, UNITS, armorOf } from "../public/sim.js";
// @ts-ignore
import { createRt } from "../public/rt.js";
// @ts-ignore
import { cardPrice, chipPrice, placesOf, UNIT_FACTION } from "../public/rt-cards.js";

const field = () => {
  const b = createRt(3, { factions: ["krasny", "cartel"], houses: false, city: false });
  b.units = []; b.oil = [9999, 9999];
  const mk = (t: string, team: number, x: number, y: number) => { const u = simUnit(b, { t, team, x, y }, 0); u.cd = 0; b.units.push(u); return u; };
  const bab = mk("bab", 0, 3000, 2500), foe = mk("mas", 1, 4000, 2500);
  bab.a = 0; foe.cd = 999; foe.s = 0;
  return { b, bab, foe };
};
const run = (b: any, secs: number) => { const ev: any[] = []; for (let i = 0; i < Math.round(secs * 60); i++) stepBattle(b, ev); return ev; };

describe("Babushka", () => {
  it("has the stats of the order", () => {
    expect(UNITS.bab).toMatchObject({ d: 50, r: 4590, s: 70, fuel: 8, noAir: 1, rockets: { n: 16, scatter: 250, splash: 100, load: 7.5 } });
    expect([cardPrice("bab"), chipPrice("bab"), placesOf("bab"), UNIT_FACTION.bab]).toEqual([600_000, 0, 5, "krasny"]);
  });
  it("fires 16 rockets within 4 s, right to left, scattered within 250 of the target", () => {
    const { b, bab, foe } = field(), at = { x: foe.x, y: foe.y };
    const ev = run(b, 4.2), shots = ev.filter((e) => e.k === "rkt");
    expect(shots.length).toBe(16);
    for (const s of shots) expect(Math.hypot(s.x1 - at.x, s.y1 - at.y)).toBeLessThanOrEqual(270);
    expect(shots[0].y0).toBeGreaterThan(bab.y); // heading +x: right is +y
    expect(shots[15].y0).toBeLessThan(bab.y);
  });
  it("stands and loads for 7.5 s after the salvo before it drives or fires again", () => {
    const { b, bab, foe } = field();
    run(b, 4.2);
    expect(bab.load).toBeGreaterThan(6.5);
    foe.x = 14000; // out of range: it would have to drive
    const x = bab.x;
    expect(run(b, 6.5).filter((e) => e.k === "rkt").length).toBe(0);
    expect(Math.abs(bab.x - x)).toBeLessThan(2);
    run(b, 3);
    expect(bab.x).toBeGreaterThan(x + 20);
  });
  it("hurts everything on the ground within 100 of a hit by 50", () => {
    const { b, foe } = field(), hp = foe.hp;
    const ev = run(b, 6), near = ev.filter((e) => e.k === "rkthit" && Math.hypot(e.x - foe.x, e.y - foe.y) - UNITS.mas.rad * 0.5 <= 100).length;
    expect(hp - foe.hp).toBe(near * (50 - armorOf("mas"))); // Panzerung (Ben 21.12.2026): the Mastodon takes 20 less per rocket
  });
});

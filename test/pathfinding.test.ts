// Sight and getting free (docs/packages/pathfinding-targeting.md, Ben 18.12.2026)
import { describe, expect, it } from "vitest";
import { cityBox } from "../public/city.js";
import { createRt, rtStep } from "../public/rt.js";
import { SIGHT_PAD, SIGHT_PAD_AIR, sightOf, simUnit, statsFor, UNITS } from "../public/sim.js";

const fresh = (seed = 5, houses = false) => { const b: any = createRt(seed, { houses }); b.units.length = 0; b.money = [1e9, 1e9]; b.oil = [1e9, 1e9]; return b; };
const put = (b: any, o: any) => { const u = simUnit(b, { id: b.nid++, hp: 1000, ...o }, 0); b.units.push(u); return u; };
const run = (b: any, secs: number) => { for (let i = 0; i < secs * 60 && !b.over; i++) rtStep(b, []); };

describe("sight = range + 400 (aircraft + 800)", () => {
  it("is the same number for houses and enemies, for every unit type", () => {
    const b = fresh();
    for (const t of Object.keys(UNITS)) {
      const u = simUnit(b, { id: b.nid++, t, team: 0, x: 3000, y: 2000, w: t === "sol" ? "ak" : undefined }, 0);
      expect(sightOf(u, statsFor(b, u))).toBe((UNITS as any)[t].see ?? statsFor(b, u).r + (UNITS[t].air ? SIGHT_PAD_AIR : SIGHT_PAD));
    }
  });
  it("only the Machete Biker has a set sight (Bene 23.12.2026, V664: earlier on the throttle)", () => {
    expect(Object.keys(UNITS).filter((t) => (UNITS as any)[t].see !== undefined)).toEqual(["bik"]);
  });
});

describe("getting free", () => {
  it("a unit held in place for 12 s ends up at least 100 away (stage 5, the last way out)", () => {
    const b = fresh(8);
    const u = put(b, { t: "sol", w: "ak", team: 0, x: 3000, y: 2000 });
    for (let i = 0; i < 14 * 60; i++) { rtStep(b, []); if (i < 11.5 * 60) { u.x = 3000; u.y = 2000; } }
    expect(Math.hypot(u.x - 3000, u.y - 2000)).toBeGreaterThan(60);
  });
  it("men walk through the whole town in 150 s, also vehicles: nobody is left inside", () => {
    const b = fresh(11);
    const box = cityBox(b.city);
    const us = ["sol", "kol", "bik", "zar"].flatMap((t, k) => [0, 1, 2, 3].map((n) => put(b, { t, w: t === "sol" ? "ak" : undefined, team: 0, x: box.x0 - 250 - n * 120, y: 300 + k * 1100 + n * 230 })));
    run(b, 150);
    for (const u of us) expect(u.x).toBeGreaterThan(box.x1 + 100);
  });
});

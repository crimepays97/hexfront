import { describe, expect, it } from "vitest";
import { createRt, RT, rtApply } from "../public/rt.js";
import { simUnit, stepBattle } from "../public/sim.js";
import { mastEyes, postEyes, POST } from "../public/outpost.js";
import { cityBox } from "../public/city.js";
import { BUILDINGS } from "../public/yard.js";

// The fog of war is back, with the satellite station and the radio masts (Bene 31.12.2026); it was out from V745. One switch: RT.fog.
const alt = () => createRt(41, { probe: true, alt: true, factions: ["aegis", "krasny"] } as any) as any;
const foe = (b: any, x: number, y: number) => simUnit(b, { id: b.nid++, t: "sol", w: "uzi", team: 1, x, y } as any, 0);

describe("fog of war", () => {
  it("is the state of the game, in every mode", () => {
    expect(RT.fog).toBe(true);
    for (const b of [createRt(41) as any, alt()]) expect(b.clear).toBeUndefined();
  });
  it("hides an enemy deep in his half", () => {
    const b = alt(); b.units = [foe(b, b.w - 900, 900)];
    stepBattle(b, []); expect(b.units[0].hid).toBe(true);
  });
  it("the satellite station can be bought and the four posts can be taken", () => {
    const b = alt(); b.money = [9e9, 9e9];
    expect(BUILDINGS).toContain("sat"); expect(rtApply(b, 0, { type: "build", key: "sat" } as any)).toBeNull();
    expect(b.posts.map((z: any) => z.kind).sort()).toEqual(["fuel", "fuel", "mast", "mast"]);
  });
});

describe("a radio mast uncovers about its half of the town (Bene 31.12.2026)", () => {
  const b = alt(), t = cityBox(b.city), mid = (t.x0 + t.x1) / 2, mast = (home: number) => b.posts.find((z: any) => z.kind === "mast" && z.home === home);
  const seen = (eyes: any[], x: number, y: number) => eyes.some((q) => (q.x - x) ** 2 + (q.y - y) ** 2 <= q.r * q.r);
  it("its eyes cover that half from the edge of the town to the middle, and nothing beyond the middle", () => {
    for (const home of [0, 1]) {
      const eyes = mastEyes(b, mast(home)), x0 = home ? mid : t.x0, x1 = home ? t.x1 : mid;
      let inside = 0, all = 0;
      for (let x = x0 + 50; x < x1; x += 100) for (let y = 50; y < b.ch; y += 100) { all++; if (seen(eyes, x, y)) inside++; }
      expect(inside / all).toBeGreaterThan(0.9); // "about": between two circles the edge falls back a little
      for (let y = 0; y <= b.ch; y += 100) expect(seen(eyes, home ? mid - 60 : mid + 60, y)).toBe(false);
      for (let y = 0; y <= b.ch; y += 100) expect(seen(eyes, home ? t.x1 + 60 : t.x0 - 60, y)).toBe(false);
    }
  });
  it("only the side that holds it sees through it, enemies behind houses too", () => {
    const g = alt(), m = g.posts.find((z: any) => z.kind === "mast" && z.home === 1), u = foe(g, mid + (t.x1 - mid) / 2, g.ch / 2); g.units = [u];
    stepBattle(g, []); expect(u.hid).toBe(true);
    m.own = 0; stepBattle(g, []); expect(u.hid).toBe(false);
    m.own = 1; stepBattle(g, []); expect(u.hid).toBe(true);
  });
  it("the situation card that caps the sight caps the mast too, and a field without a town keeps the old circle", () => {
    const g = alt(), m = g.posts.find((z: any) => z.kind === "mast" && z.home === 0); m.own = 0;
    expect(Math.max(...postEyes(g, 0, 500).map((q: any) => q.r))).toBe(500);
    expect(mastEyes({ city: [], ch: 5064 } as any, { x: 100, y: 200, home: 0 })).toEqual([{ x: 100, y: 200, r: POST.sight }]);
  });
});

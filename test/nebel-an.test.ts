import { describe, expect, it } from "vitest";
import { createRt, RT, rtApply } from "../public/rt.js";
import { simUnit, stepBattle } from "../public/sim.js";
import { postEyes, POST } from "../public/outpost.js";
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
  it("the satellite station can be bought and the posts can be taken", () => {
    const b = alt(); b.money = [9e9, 9e9];
    expect(BUILDINGS).toContain("sat"); expect(rtApply(b, 0, { type: "build", key: "sat" } as any)).toBeNull();
    expect(b.posts.map((z: any) => z.kind).sort()).toEqual(["fuel", "fuel", "mast", "mast", "tower"]);
  });
});

describe("a radio mast uncovers a small circle (Bene 31.12.2026)", () => {
  const b = alt(), t = cityBox(b.city), mid = (t.x0 + t.x1) / 2, mast = (s: any, home: number) => s.posts.find((z: any) => z.kind === "mast" && z.home === home);
  it("one circle round the mast, a little larger than the 1800 of before", () => {
    const g = alt(), m = mast(g, 1); m.own = 0;
    expect(postEyes(g, 0)).toEqual([{ x: m.x, y: m.y, r: POST.sight }]); expect(POST.sight).toBe(2100); expect(postEyes(g, 1)).toEqual([]);
  });
  it("is taken in 10 seconds", () => expect(POST.mastSecs).toBe(10));
  it("only the side that holds it sees through it, enemies behind houses too", () => {
    const m0 = mast(b, 1), g = alt(), m = mast(g, 1), u = foe(g, m0.x - 1500, m0.y - 900); g.units = [u];
    expect(u.x).toBeLessThan(t.x1); expect(u.x).toBeGreaterThan(mid);
    stepBattle(g, []); expect(u.hid).toBe(true);
    m.own = 0; stepBattle(g, []); expect(u.hid).toBe(false);
    m.own = 1; g.tick += 100; stepBattle(g, []); expect(u.hid).toBe(true); // (seen on for a second and a half, SEE_ALT.keep)
  });
  it("the situation card that caps the sight caps the mast too", () => {
    const g = alt(); mast(g, 0).own = 0;
    expect(postEyes(g, 0, 500).map((q: any) => q.r)).toEqual([500]);
  });
});

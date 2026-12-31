import { describe, it, expect } from "vitest";
import { createRt, rtStep } from "../public/rt.js";
import { MAP } from "../public/maps/vostokgorod.js";
import { postEyes, postStep, roadPace } from "../public/outpost.js";
import { simUnit } from "../public/sim.js";

const match = () => createRt(3, { probe: true, alt: true, factions: ["aegis", "cartel"], map: MAP } as any) as any;

describe("radio masts on Vostokgorod", () => {
  it("one for each side, mirrored, nobody's at the start; no filling stations and no roads of the Classic", () => {
    const b = match();
    expect(b.posts.map((z: any) => [z.kind, z.home, z.own])).toEqual([["mast", 0, -1], ["mast", 1, -1]]);
    expect(b.posts[0].x + b.posts[1].x).toBe(b.w);
    expect(b.posts[0].y).toBe(b.posts[1].y);
    for (const u of b.units) u.x = 100;
    expect(roadPace(b, { t: "sol", x: 500, y: 1800 } as any)).toBe(1);
  });
  it("taken, it uncovers its own half of the town and not beyond the middle", () => {
    const b = match(), z = b.posts[0], u = simUnit(b, { id: b.nid++, t: "sol", w: "ak", team: 0, x: z.x + 120, y: z.y } as any, 0);
    b.units.push(u);
    for (let i = 0; i < 60 * 70 && z.own !== 0; i++) { b.tick += 1; postStep(b, []); u.x = z.x + 120; u.y = z.y; }
    expect(z.own).toBe(0);
    const eyes = postEyes(b, 0), seen = (x: number, y: number) => eyes.some((e: any) => Math.hypot(x - e.x, y - e.y) <= e.r);
    expect(seen(b.city.$town.x0 + 1000, 3000)).toBe(true);
    expect(seen(b.w / 2 - 2500, b.ch / 2)).toBe(true);
    expect(seen(b.w / 2 + 500, b.ch / 2)).toBe(false);
    expect(postEyes(b, 1)).toEqual([]);
  });
  it("the match runs with them", () => {
    const b = match(), ev: any[] = [];
    for (let i = 0; i < 1200; i++) rtStep(b, ev);
    expect(b.posts).toHaveLength(2);
  });
});

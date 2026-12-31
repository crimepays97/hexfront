// @ts-nocheck
import { describe, expect, it } from "vitest";
import { ALT_STD } from "../public/maps/alt-standard.js";
import { CLASSIC_V2 } from "../public/maps/classic-v2.js";
import { CLASSIC_V3 } from "../public/maps/classic-v3.js";
import { withFront } from "../public/maps/classic-front.js";
import { cleanMap, mapCity } from "../public/map-data.js";
import { createRt, nestXOf, RT } from "../public/rt.js";

describe("CLASSIC V2: the long map with 1200 less at both ends (Bene 27.12.2026)", () => {
  const old = mapCity(ALT_STD), now = mapCity(CLASSIC_V2);
  it("the same town, only nearer to both bases", () => {
    expect(CLASSIC_V2.w).toBe(RT.wAlt); expect(CLASSIC_V2.w).toBe(ALT_STD.w - 2400);
    expect(now.length).toBe(old.length);
    now.forEach((h, i) => { expect(h.x).toBeCloseTo(old[i].x - 1200, 3); expect(h.y).toBe(old[i].y); });
    const left = Math.min(...now.map((h) => h.x - h.hw)), right = CLASSIC_V2.w - Math.max(...now.map((h) => h.x + h.hw));
    expect(Math.abs(left - right)).toBeLessThan(10);
  });
  it("the nests keep their distance to the town", () => { expect(nestXOf(RT.wAlt)).toBe(5760 - 1200); expect(nestXOf(RT.w)).toBe(RT.nestX); });
  it("the editor loads it whole, by its name", () => { const m = cleanMap(structuredClone(CLASSIC_V2)); expect(m.name).toBe("CLASSIC V2"); expect(m.items.length).toBe(CLASSIC_V2.items.length); });
  it("Classic V3 (Sand Canyon) is the map of the match: no big square, the great radio tower in the middle; the editor loses nothing of it", () => {
    const m = cleanMap(structuredClone(CLASSIC_V3)); expect(m.name).toBe("Classic V3"); expect(m.items).toEqual(CLASSIC_V3.items); expect(m.layers).toEqual(CLASSIC_V3.layers);
    expect(Object.keys(CLASSIC_V3.layers.plaza)).toEqual([]); expect(CLASSIC_V3.items.filter((i: any) => i.a === "bigMast").length).toBe(1);
    const b = createRt(5, { probe: true, alt: true, factions: ["krasny", "cartel"] });
    expect(b.city.$map).toBe(CLASSIC_V3); expect(b.plaza).toBeUndefined(); expect(b.posts.map((z: any) => z.kind)).toEqual(["fuel", "mast", "fuel", "mast", "tower"]);
    expect(b.city.filter((c) => !c.stall && (c.x < 6000 || c.x > 14400) && c.roof !== undefined && c.fl > 0).length).toBe(6);
  });
});

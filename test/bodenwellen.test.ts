// Small bumps of the ground must not hold men on foot up (Bene 01.01.2027).
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
// @ts-ignore
import { SLOPE, paceAt, setHeights } from "../public/map-height.js";
// @ts-ignore
import { cityPace } from "../public/city.js";
// @ts-ignore
import { cleanMap } from "../public/map-data.js";
// @ts-ignore
import { createRt } from "../public/rt.js";

const field = (h: (x: number, y: number) => number) => ({ f: setHeights({ w: 4000, h: 3000 }, h), steps: [] });
describe("bumps", () => {
  it("do not slow a man, a real slope still does", () => {
    const bump = field((x) => (x === 1000 ? 40 : 0)), hill = field((x) => Math.max(0, Math.min(400, (x - 1000) * 0.5)));
    expect(paceAt(bump, 1020, 1000)).toBe(1);
    expect(paceAt(hill, 1400, 1000)).toBe(SLOPE.pace);
  });
  it("nobody stops to look round in the open, but still beside a house", () => {
    const b = createRt(1, { probe: true, alt: true, factions: ["aegis", "krasny"], map: cleanMap(JSON.parse(readFileSync("public/maps/citadel.json", "utf8"))) });
    const house = b.city.find((c: any) => !c.low && !c.water && c.x > 6000), stops = (x: number, y: number) => {
      let n = 0;
      for (let id = 1; id < 12; id++) { const u: any = { id, x, y, w: "ak", a: 0 }; for (b.tick = 1; b.tick < 2400; b.tick += 5) if (cityPace(b, u) < 0.5) n++; }
      return n;
    };
    const free = (x: number, y: number) => b.city.every((c: any) => c.low || Math.abs(x - c.x) > c.hw + 200 || Math.abs(y - c.y) > c.hh + 200);
    let open: number[] | null = null; for (let x = 5000; x < 15000 && !open; x += 100) for (let y = 1500; y < 9000; y += 100) if (free(x, y)) { open = [x, y]; break; }
    expect(open).not.toBeNull();
    expect(stops(open![0], open![1])).toBe(0);
    expect(stops(house.x, house.y + house.hh + 20)).toBeGreaterThan(0);
  });
});

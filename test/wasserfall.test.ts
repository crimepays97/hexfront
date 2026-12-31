// The waterfall of Citadel (Bene 01.01.2027): its way down is worked out from the slope; the rules do not know it.
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
// @ts-ignore
import { fallLine } from "../public/waterfall-line.js";
// @ts-ignore
import { heightAt, heightField } from "../public/map-height.js";
// @ts-ignore
import { ASSETS } from "../public/map-assets.js";

const map = JSON.parse(readFileSync("public/maps/citadel.json", "utf8")), f = heightField(map), item = map.items.at(-1);
it("runs from the cliff into the spring lake, never uphill and never under the ground", () => {
  expect(item.a).toBe("waterfall"); const l = fallLine(map, f, item, 0.15); expect(l).not.toBeNull();
  expect(l[0].z).toBeGreaterThan(250); expect(l.at(-1).z).toBeLessThan(10); expect(l.some((q: any) => q.f === 1)).toBe(true);
  for (let i = 1; i < l.length; i++) { expect(l[i].z).toBeLessThanOrEqual(l[i - 1].z); expect(l[i].z).toBeGreaterThan(heightAt(f, l[i].x, l[i].y)); }
});
it("stops nobody, and nothing else grows in it", () => {
  expect(ASSETS.waterfall.col).toBeFalsy(); expect(map.items.filter((i: any) => i !== item && Math.abs(i.x - item.x) < 200 && i.y < 520)).toEqual([]);
});
it("where there is no water or no slope there is none", () => { expect(fallLine(map, f, { ...item, x: 3000, y: 5000 }, 0.15)).toBeNull(); });

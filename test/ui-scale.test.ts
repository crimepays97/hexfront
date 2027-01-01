// The size of the interface (options, gameplay) and what was repaired in the main menu and the command centre on 01.01.2027.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
// @ts-ignore
import { UI_MAX, UI_MIN, clampUi, menuScale } from "../public/ui-scale.js";
// @ts-ignore
import { cuSizes } from "../public/classic-layout.js";

const src = (f: string) => readFileSync("public/" + f, "utf8");
const WINDOWS = [[1280, 720], [1366, 768], [1600, 900], [1920, 1080], [2560, 1300], [3440, 1300]];

describe("size of the interface", () => {
  it("keeps to its limits and survives nonsense in the memory", () => {
    expect([clampUi(9), clampUi(0.1), clampUi("0.85")]).toEqual([UI_MAX, UI_MIN, 0.85]);
    for (const x of [null, "", "x", undefined, NaN, 0, -1]) expect(clampUi(x)).toBe(1);
  });
  it("100 % is exactly the size from before", () => {
    for (const [w, h] of WINDOWS) { const z = cuSizes(w, h); expect(z.cuz).toBeCloseTo(0.8 * Math.min(1.6, w / 1280, h / 472), 6); expect([z.band, z.up]).toEqual([z.cuz, 1]); }
  });
  it("at every size the band fits the width and the strategy bar the height", () => {
    for (const [w, h] of WINDOWS) for (const k of [0.7, 0.85, 1.15, 1.3]) {
      const a = cuSizes(w, h), z = cuSizes(w, h, k);
      expect(z.band, `band ${w}x${h} ${k}`).toBeLessThanOrEqual(Math.max(a.cuz, w / 1600) + 1e-9);
      expect(z.cuz * 498, `strategy ${w}x${h} ${k}`).toBeLessThanOrEqual(Math.max(h, a.cuz * 498));
      if (k < 1) expect(z.cuz).toBeCloseTo(a.cuz * k, 6); else expect(z.cuz).toBeGreaterThanOrEqual(a.cuz);
    }
    for (const vh of [720, 900, 1080]) expect(230 + 560 * menuScale(1.3, vh)).toBeLessThanOrEqual(Math.max(vh + 1, 790));
  });
});
describe("main menu and command centre on a PC", () => {
  it("the music buttons catch the mouse although their bar does not", () => { expect(src("start-pc.css")).toMatch(/\.st-radio>button,#sn\)\{pointer-events:auto/); });
  it("the hover sound knows the entries where they stand on a PC", () => { expect(src("start.js")).toContain(".st-side2 :is(.mb-f, .mb-dc)"); expect(src("start-pc.js")).toContain("st-side2"); });
  it("the numbers of a unit slide in on its card, no window beside it, no X", () => {
    expect(src("units-pc.css")).not.toMatch(/\.um-info\{[^}]*calc\(100%/); expect(src("units-pc.js") + src("units-menu.js")).not.toContain("pc-x");
  });
  it("mouse and open page look different in the list, and neither wipes the other", () => {
    expect(src("units-pc.css")).not.toMatch(/um-land:has\(\.um-row:hover\)/);
    expect(src("units-pc.css")).not.toMatch(/\.um-row:is\(:hover,:focus-visible\)\{[^}]*245,154,18/);
  });
});
describe("window of a map", () => {
  it("gives the size as an area, never as two lengths", async () => {
    // @ts-ignore
    const { km2 } = await import("../public/metres.js");
    expect([km2(20000, 10000, "de"), km2(20000, 10000, "en"), km2(4000, 3000, "de")]).toEqual(["0,17 km²", "0.17 km²", "0,01 km²"]);
    expect(src("map-community.js")).not.toMatch(/metres\((f|map)\.w/);
  });
});

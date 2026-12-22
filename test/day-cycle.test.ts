import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
// @ts-expect-error plain JS module without types
import { hourAt } from "../public/day-hour.js";
// @ts-expect-error plain JS module without types
import { RT } from "../public/rt.js";
// @ts-expect-error plain JS module without types
import { onset } from "../public/nuke-sfx.js";

describe("day and night", () => {
  it("runs from 6:00 at the start to midnight at the time limit and stays there", () => {
    expect(hourAt(0, RT.timeLimit)).toBe(6);
    expect(hourAt(RT.timeLimit / 2, RT.timeLimit)).toBe(15);
    expect(hourAt(RT.timeLimit, RT.timeLimit)).toBe(24);
    expect(hourAt(RT.timeLimit * 2, RT.timeLimit)).toBe(24);
  });
});
describe("sounds of the atomic bomb", () => {
  it("skips the silence before the bang", () => {
    const d = new Float32Array(1000); d[500] = 0.5;
    expect(onset(d, 1000)).toBeCloseTo(0.49);
    expect(onset(new Float32Array(100), 1000)).toBe(0);
  });
  it("plays files that exist", () => { for (const m of readFileSync("public/nuke-sfx.js", "utf8").matchAll(/'(\/audio\/[^']+)'/g)) expect(existsSync("public" + m[1]), m[1]).toBe(true); });
});

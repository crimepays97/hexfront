// Bene 18.12.2026: the white reload bar under the health bar is read from `u.cd`; only units with a reload from 1.5 s get one.
import { describe, expect, it } from "vitest";
// @ts-ignore
import { reloadFill, newReloadMemory } from "../public/reload-bar.js";

describe("reload bar fill", () => {
  it("runs from empty to full while the unit counts down its reload", () => {
    const u: any = { cd: 2 }, m = newReloadMemory(0);
    let t = 0;
    const q0 = reloadFill(m, u, t);
    expect(q0).toBeCloseTo(0, 5);
    const seen: number[] = [];
    for (let i = 0; i < 119; i++) { u.cd -= 1 / 60; t += 1000 / 60; seen.push(reloadFill(m, u, t)); }
    for (let i = 1; i < seen.length; i++) expect(seen[i]).toBeGreaterThanOrEqual(seen[i - 1]);
    expect(seen[59]).toBeCloseTo(0.5, 1);
    expect(seen[seen.length - 1]).toBeGreaterThan(0.97);
  });
  it("no bar while the unit is ready to fire or has a short reload", () => {
    const m = newReloadMemory(0);
    expect(reloadFill(m, { cd: 0 }, 0)).toBe(-1);
    expect(reloadFill(m, { cd: -0.01 }, 10)).toBe(-1);
    const s = newReloadMemory(0), u: any = { cd: 0.35 };
    expect(reloadFill(s, u, 0)).toBe(-1);
    u.cd = 0.3; expect(reloadFill(s, u, 16)).toBe(-1);
    expect(reloadFill(newReloadMemory(0), { cd: 1.4 }, 0)).toBe(-1); // below 1.5 s: no bar
    expect(reloadFill(newReloadMemory(0), { cd: 1.5 }, 0)).toBeGreaterThanOrEqual(0);
  });
  it("a paused game stands still (smoothing at most two ticks)", () => {
    const u: any = { cd: 4 }, m = newReloadMemory(0);
    reloadFill(m, u, 0); u.cd = 3; reloadFill(m, u, 16);
    const a = reloadFill(m, u, 60), b = reloadFill(m, u, 5000);
    expect(b).toBeCloseTo(a, 5);
  });
  it("the next shot starts again from empty", () => {
    const u: any = { cd: 2 }, m = newReloadMemory(0);
    reloadFill(m, u, 0); u.cd = 0.01; reloadFill(m, u, 16); u.cd = 0; expect(reloadFill(m, u, 32)).toBe(-1);
    u.cd = 2; expect(reloadFill(m, u, 48)).toBeCloseTo(0, 5);
  });
});

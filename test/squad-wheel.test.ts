// @ts-nocheck
// The mouse wheel over the spawn area of "Classic" makes the spawn line wider or narrower (docs/packages/spawn-breite.md): the pure rules of public/squad.js.
import { describe, expect, it } from "vitest";
import { createRt, rtApply, RT, rtStep } from "../public/rt.js";
import { abreast, SQUAD, squadWiden, wheelStep, widthEnd } from "../public/squad.js";

const R = [0, 6000], lo = SQUAD.edge, hi = 6000 - SQUAD.edge, mid = ([a, z]) => (a + z) / 2, width = ([a, z]) => z - a;

describe("squadWiden", () => {
  it("one notch is one more place at each end, the middle stays", () => {
    const wide = squadWiden([2000, 2504], 1, R);
    expect(width(wide)).toBe(504 + SQUAD.step); expect(mid(wide)).toBe(2252);
    expect(abreast(wide)).toBe(abreast([2000, 2504]) + 2);
    expect(squadWiden(wide, -1, R)).toEqual([2000, 2504]);
  });
  it("stops at the smallest and the largest width of dragging", () => {
    expect(squadWiden([2000, 2504], -1, R)).toEqual([2000, 2504]);
    expect(squadWiden([2000, 2504], 100, R)).toEqual([lo, hi]);
    expect(squadWiden([lo, hi], 1, R)).toEqual([lo, hi]);
    expect(width(squadWiden([lo, hi], -1, R))).toBe(hi - lo - SQUAD.step);
  });
  it("names the limits for the sign", () => {
    expect(widthEnd([2000, 2504], R)).toBe(-1); expect(widthEnd([lo, hi], R)).toBe(1); expect(widthEnd([2000, 2672], R)).toBe(0);
    expect(abreast([2000, 2504])).toBe(7);
  });
  it("at a side of the field the other end grows", () => {
    expect(squadWiden([lo, lo + 504], 1, R)).toEqual([lo, lo + 672]);
    expect(squadWiden([hi - 504, hi], 1, R)).toEqual([hi - 672, hi]);
  });
  it("keeps inside the half of the field of a side in two against two", () => {
    expect(squadWiden([3100, 3604], 100, [3000, 6000])).toEqual([3000 + SQUAD.edge, hi]);
  });
});

describe("wheelStep", () => {
  it("a notch of a mouse is one step, up is wider", () => {
    expect(wheelStep(0, -100)).toEqual([1, 0]); expect(wheelStep(0, 80)).toEqual([-1, 0]); expect(wheelStep(0, -400)).toEqual([1, 0]);
    expect(wheelStep(0, -3, 1)).toEqual([1, 0]); // Firefox counts lines
  });
  it("collects the small values of a touchpad and forgets them on turning round", () => {
    let acc = 0, steps = 0;
    for (let i = 0; i < 10; i++) { const [s, rest] = wheelStep(acc, -4); steps += s; acc = rest; }
    expect(steps).toBe(1); expect(acc).toBe(0);
    expect(wheelStep(-30, 10)).toEqual([0, 10]);
  });
});

it("the next order appears on the widened line, checked by the rules of both sides", () => {
  const b = createRt(5, { factions: ["aegis", "krasny"], probe: true, alt: true });
  b.money[0] = 1e7;
  const line = squadWiden([2000, 2504], 3, [0, RT.hAlt]);
  expect(rtApply(b, 0, { type: "deploy", units: { ak: 2 }, y1: line[0], y2: line[1] })).toBeFalsy();
  rtStep(b, []);
  const ys = b.units.filter((u) => u.team === 0 && u.born !== undefined).map((u) => u.y).sort((x, y) => x - y);
  expect(ys.length).toBe(2);
  expect(Math.abs(ys[1] - ys[0] - width(line))).toBeLessThan(30);
});

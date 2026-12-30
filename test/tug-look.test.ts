// The pure part of the picture of "Tauziehen" (public/tug-look.js): backdrop, river, scorch marks, fire trench.
import { describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { PAD, RIVER, backdrop, createScorches, laneMarks, riverCells, riverY, trenchPhase } from "../public/tug-look.js";
import { ASSETS } from "../public/map-assets.js";

const CH = 1400, TRENCH = { x: [1300, 2700], half: 240, y0: 150, y1: 1250, tankY: 40, first: 3600, cool: 4500, burn: 240 };

describe("backdrop", () => {
  for (const w of [2700, 4000, 4300]) it(`fits a lane of ${w}`, () => {
    const items = backdrop(w, CH, TRENCH);
    for (const [a, x, y] of items) {
      expect(ASSETS[a], a).toBeTruthy();
      expect(x + PAD.x).toBeGreaterThanOrEqual(0); expect(x + PAD.x).toBeLessThanOrEqual(w + 2 * PAD.x);
      expect(y + PAD.top).toBeGreaterThanOrEqual(0); expect(y + PAD.top).toBeLessThanOrEqual(CH + PAD.top + PAD.bottom);
      expect(x > -100 && x < w + 100 && y > 0 && y < CH, `${a} at ${x},${y} stands in the lane`).toBe(false);
      expect(Math.abs(y - riverY(x)) > RIVER.half, `${a} at ${x},${y} stands in the river`).toBe(true);
    }
    expect(Math.max(...items.filter(([, , y]) => y < -500).map(([, x]) => x))).toBeGreaterThan(w); // it reaches the far end
  });
  it("has water cells inside the map only", () => {
    for (const [c, r] of riverCells(4000)) { expect(c).toBeGreaterThanOrEqual(0); expect(r).toBeGreaterThanOrEqual(0); }
  });
  it("keeps the marks of the lane away from the house ends", () => {
    for (const [x, y] of [...laneMarks(4000, CH).craters, ...laneMarks(4000, CH).pebbles]) { expect(x).toBeGreaterThan(420); expect(x).toBeLessThan(3580); expect(y).toBeGreaterThan(0); expect(y).toBeLessThan(CH); }
  });
});

describe("scorch marks", () => {
  const dead = (id: number, tick: number) => ({ id, x: id, y: 0, dead: true, born: 0, deadAt: tick });
  it("one per fallen unit, houses and the living none, at most 40, the oldest first out", () => {
    const s = createScorches(40, 1000), b = { tick: 100, units: [dead(1, 50), { id: 2, dead: false, born: 0 }, { id: 3, dead: true }] as object[] };
    expect(s.read(b)).toBe(true);
    expect(s.list.length).toBe(1);
    expect(s.read(b)).toBe(false); // the same dead count once
    b.units = Array.from({ length: 50 }, (_, i) => dead(10 + i, 100));
    s.read(b);
    expect(s.list.length).toBe(40);
    expect(s.list[0].x).toBe(20);
  });
  it("fades and goes", () => {
    const s = createScorches(40, 1000), b = { tick: 100, units: [dead(1, 100)] };
    s.read(b);
    expect(s.strength(s.list[0], 100)).toBe(1);
    expect(s.strength(s.list[0], 900)).toBeLessThan(0.5);
    s.read({ tick: 1100, units: [] });
    expect(s.list.length).toBe(0);
  });
});

describe("fire trench", () => {
  it("loads, is ready, burns, loads again", () => {
    expect(trenchPhase({ ready: 3600, until: 0 }, 900, TRENCH)).toEqual({ phase: "load", fill: 0.25 });
    expect(trenchPhase({ ready: 3600, until: 0 }, 3600, TRENCH).phase).toBe("ready");
    expect(trenchPhase({ ready: 8500, until: 4240 }, 4100, TRENCH).phase).toBe("burn");
    expect(trenchPhase({ ready: 8500, until: 4240 }, 4750, TRENCH).fill).toBeCloseTo(1 / 6);
    expect(trenchPhase(undefined, 0, TRENCH).phase).toBe("ready");
  });
});

// The drawing modules need a graphics context and are not imported here: at least they have to parse,
// a comment in the middle of a line once stopped the whole mode from loading.
describe("tug-look: drawing modules", () => {
  for (const f of ["tug-scene.js", "tug-look-fx.js"]) it(`${f} parses`, () => {
    execFileSync(process.execPath, ["--check", `public/${f}`], { stdio: "pipe" });
  });
});

describe("tug-look: performance mode", () => {
  it("keeps the houses and drops most of the rest", () => {
    const full = backdrop(4000, 1400, null), lean = backdrop(4000, 1400, null, true);
    const houses = (l: any[]) => l.filter((i) => i[0].startsWith("house")).length;
    expect(houses(lean)).toBe(houses(full));
    expect(lean.length).toBeLessThan(full.length / 3);
  });
});

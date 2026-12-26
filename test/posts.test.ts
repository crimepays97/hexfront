import { describe, it, expect } from "vitest";
// @ts-ignore plain JS modules
import { postPairs } from "../public/wall.js";

describe("strategy: man a position", () => {
  const man = (id: number, x: number) => ({ id, t: "sol", w: "ak", team: 0, x, y: 500, hp: 100 }), bag = (id: number, x: number, team = 0) => ({ id, t: "bag", team, x, y: 500, hp: 100 });
  it("gives each free own block to the nearest soldier and leaves the rest out", () => {
    const men = [man(1, 100), man(2, 900), man(3, 2000)], units = [...men, bag(10, 850), bag(11, 150), bag(12, 120, 1)];
    expect(postPairs(units, men).map(([u, w]: any) => [u.id, w.id]).sort()).toEqual([[1, 11], [2, 10]]);
  });
  it("leaves a manned block alone", () => {
    const u = man(1, 100), sitting = { ...man(2, 160), cov: 11 };
    expect(postPairs([u, sitting, bag(11, 150)], [u])).toEqual([]);
  });
});

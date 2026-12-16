// The house numbers in the top bar are the truth for both players, fog or not; the flags stay under the fog (houses.js `hz.kn`).
import { describe, expect, it } from "vitest";
// @ts-ignore rt.js has no type file
import { createRt } from "../public/rt.js";
// @ts-ignore
import { houseCounts } from "../public/houses.js";

describe("house counts", () => {
  it("count the real holders for both sides while the fog keeps the single houses unknown", () => {
    const b: any = createRt(7);
    b.hz.own.fill(-1); b.hz.kn[0].fill(-1); b.hz.kn[1].fill(-1);
    b.hz.own[0] = 0; b.hz.own[1] = 0; b.hz.own[2] = 1; // nobody has seen anything
    const n = b.hz.ids.length;
    expect(houseCounts(b, 0)).toEqual([2, 1, n]);
    expect(houseCounts(b, 1)).toEqual([1, 2, n]);
    expect(houseCounts(b, null)).toEqual([2, 1, n]);
    expect(b.hz.kn[0][2]).toBe(-1); // the flag of the enemy house is still unknown to side 0
  });
});

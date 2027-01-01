import { describe, expect, it } from "vitest";
// @ts-ignore
import { nukeLight, NUKE_LIGHT_SECS } from "../public/nuke-light.js";

describe("the light of the atom bomb", () => {
  it("is nothing before the blast and after it is over", () => {
    for (const age of [-1, NUKE_LIGHT_SECS, 60]) expect(nukeLight(age)).toMatchObject({ flash: 0, dusk: 0 });
  });
  it("flashes violet white first, then sinks into orange, then gives the day back", () => {
    const start = nukeLight(0), deep = nukeLight(1.5);
    expect(start.flash).toBe(1); expect(start.col[2]).toBeGreaterThan(start.col[1]);
    expect(deep).toMatchObject({ flash: 0, dusk: 1 }); expect(deep.col[0]).toBeGreaterThan(deep.col[2]);
    expect(nukeLight(4.5).dusk).toBeLessThan(0.3);
  });
});

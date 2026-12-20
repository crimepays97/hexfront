import { describe, it, expect } from "vitest";
import { statsOf } from "../public/sim.js";

// Memory leak (Staging crash 20.12.2026): statsOf built a new soldier object on every call, and the speed cache keyed by that object grew without end.
describe("statsOf", () => {
  it("returns the same object for the same weapon kit", () => {
    expect(statsOf("sol", undefined)).toBe(statsOf("sol", undefined));
    expect(statsOf("sol", "rifle")).toBe(statsOf("sol", "rifle"));
  });
  it("keeps different kits apart", () => {
    expect(statsOf("sol", undefined)).not.toBe(statsOf("sol", "rifle"));
  });
});

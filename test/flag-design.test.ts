import { describe, expect, it } from "vitest";
import { cleanDesign, cleanLayer, newLayer, flagRect, MAX_LAYERS, SHAPE_IDS, SLOTS } from "../public/flag-design.js";

describe("flag designer", () => {
  it("has 5 slots, 20 layers and shapes of many kinds", () => {
    expect(SLOTS).toBe(5);
    expect(MAX_LAYERS).toBe(20);
    expect(SHAPE_IDS.length).toBeGreaterThanOrEqual(20);
  });
  it("cuts a design to 20 layers and drops what is not a shape", () => {
    const l = Array.from({ length: 30 }, () => newLayer("star5"));
    l.splice(3, 0, ["bogus", 0, 0, 1, 1, 0, 0, "#fff", 1] as never);
    const d = cleanDesign({ b: "#112233", l })!;
    expect(d.l.length).toBe(20);
    expect(d.l.every((a: unknown[]) => a[0] === "star5")).toBe(true);
  });
  it("clamps numbers and colours", () => {
    const a = cleanLayer(["rect", 99, -99, 99, 0, 1e9, 1e9, "red", 5])!;
    expect(a).toEqual(["rect", 1.5, -0.5, 3, 0.02, 360, 60, "#ffffff", 1]);
    expect(cleanDesign({ b: "nope", l: [] })!.b).toBe("#2b2f36");
    expect(cleanDesign(null)).toBeNull();
    expect(cleanDesign({ l: "x" })).toBeNull();
  });
  it("is small enough to send (20 layers < 2 KB)", () => {
    const d = cleanDesign({ b: "#000000", l: Array.from({ length: 20 }, () => newLayer("gear")) })!;
    expect(JSON.stringify(d).length).toBeLessThan(2048);
  });
  it("cuts the picture from the middle for other proportions", () => {
    const [u0, u1, v0, v1] = flagRect(0, 31 / 20);
    expect(u0).toBeCloseTo(0.003, 3); expect(u1).toBeCloseTo(0.497, 3); expect(v0).toBeCloseTo(0.003, 3); expect(v1).toBeCloseTo(0.997, 3);
    const w = flagRect(1, 44 / 26); // wider than the canvas: less height
    expect(w[0]).toBeGreaterThan(0.5); expect(w[2]).toBeGreaterThan(0.003);
    const b = flagRect(0, 0.34 / 0.64); // a banner: only the middle part in width
    expect(b[1] - b[0]).toBeLessThan(0.2);
  });
});

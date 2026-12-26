import { describe, it, expect, vi } from "vitest";
vi.stubGlobal("location", { search: "" });
// @ts-ignore plain JS modules
const { linePart } = await import("../public/minimap.js");
// @ts-ignore
const { FH, FW } = await import("../public/field-view.js");

describe("the spawn line on the minimap", () => {
  const ln = { x: 200, l: [FH * 0.25, FH * 0.75] }, x = (200 / FW) * 224 + 4 + 7, y = (f: number) => f * 95 + 4;
  it("ends resize, the middle and the rest of the strip move, away from the own end nothing", () => {
    expect([linePart(x, y(0.25), ln), linePart(x, y(0.5), ln), linePart(x, y(0.75), ln), linePart(x, y(0.95), ln), linePart(x + 40, y(0.5), ln)]).toEqual([1, 3, 2, 3, 0]);
  });
});

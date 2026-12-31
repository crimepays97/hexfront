import { describe, expect, it, vi } from "vitest";
// the page pulls the 3D picture in; the placing of the signs needs none of it
vi.mock("../public/tug-scene.js", () => ({}));
// @ts-ignore
import { placeSigns } from "../public/tug-view.js";

type Sign = { x: number; y: number; w: number; h: number; fixed?: boolean };
const overlap = (a: Sign, b: Sign) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

describe("tug: the signs on the field", () => {
  it("stacks signs that would lie on each other, in the order of their rank", () => {
    const items = [0, 1, 2].map((i) => ({ x: 100 + i * 20, y: 200, w: 120, h: 28 }));
    const at = placeSigns(items, 1600, 900) as [number, number][];
    expect(at[0]).toEqual([100, 200]);
    const boxes = at.map(([x, y], i) => ({ ...items[i], x, y }));
    for (let i = 0; i < 3; i++) for (let j = 0; j < i; j++) expect(overlap(boxes[i], boxes[j])).toBe(false);
  });
  it("shows no sign that the edge of the screen would cut", () => {
    expect(placeSigns([{ x: -1, y: 50, w: 100, h: 28 }, { x: 1550, y: 50, w: 100, h: 28 }, { x: 10, y: 890, w: 100, h: 28 }], 1600, 900)).toEqual([null, null, null]);
  });
  it("keeps off the panels and never moves a fixed sign", () => {
    const panel = { x: 0, y: 600, w: 1600, h: 300 };
    expect(placeSigns([{ x: 10, y: 590, w: 100, h: 28 }], 1600, 900, [panel])).toEqual([[10, 568]]);
    expect(placeSigns([{ x: 10, y: 590, w: 40, h: 28, fixed: true }], 1600, 900, [panel])).toEqual([null]);
  });
});

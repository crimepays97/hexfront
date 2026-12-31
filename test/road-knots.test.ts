// @ts-nocheck
// The curved road of the map editor: two ends, knots to drag, an even line through them, and the points a new road holds on to (public/road-knots.js, map-data.js).
import { describe, expect, it } from "vitest";
import { newKnots, shapeRoad, smoothLine, knotsFor } from "../public/road-knots.js";
import { newMap, cleanMap, keyOf, paint, roadAnchors, anchorAt, LIM } from "../public/map-data.js";

/** The sharpest turn of a line, in degrees, between two neighbouring pieces. */
const sharpest = (p) => Math.max(0, ...p.slice(2).map((c, i) => {
  const a = p[i], b = p[i + 1], d = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]);
  return (Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) * 180) / Math.PI;
}));

describe("curved road with knots", () => {
  it("a new road is straight from A to B, with three to seven knots between them", () => {
    expect([knotsFor(100), knotsFor(2800), knotsFor(20000)]).toEqual([3, 4, 7]);
    const k = newKnots([500, 1000], [3500, 1000]), r = shapeRoad(k.c, k.h);
    expect(r.c.length).toBe(knotsFor(3000) + 2);
    expect(r.p[0]).toEqual([500, 1000]);
    expect(r.p.at(-1)).toEqual([3500, 1000]);
    expect(r.p.every((p) => p[1] === 1000)).toBe(true);
    expect(r.p.length).toBeLessThanOrEqual(LIM.points);
  });

  it("one dragged knot gives one even bow: the line passes through it, the other knots sit on the line", () => {
    const k = newKnots([500, 1000], [4500, 1000]);
    const c = k.c.map((p, i) => (i === 3 ? [p[0], 2000] : p));
    const r = shapeRoad(c, [3]);
    expect(r.h).toEqual([3]);
    expect(r.c[3]).toEqual(c[3].map(Math.round));
    expect(Math.min(...r.p.map((p) => Math.hypot(p[0] - c[3][0], p[1] - c[3][1])))).toBeLessThan(150);
    expect(sharpest(smoothLine([c[0], c[3], c.at(-1)]).line)).toBeLessThan(3);
    // the free knots lie on that bow, not on the old straight line, and in order from A to B
    for (let i = 1; i < r.c.length - 1; i++) { expect(r.c[i][1]).toBeGreaterThan(1000); expect(r.c[i][0]).toBeGreaterThan(r.c[i - 1][0]); }
  });

  it("letting go of the knot gives the straight road back", () => {
    const k = newKnots([500, 1000], [4500, 1000]);
    const bent = shapeRoad(k.c.map((p, i) => (i === 3 ? [p[0], 2000] : p)), [3]);
    expect(shapeRoad(bent.c, []).c.every((p) => p[1] === 1000)).toBe(true);
  });

  it("an end that is attached runs on in the direction of the road it comes from", () => {
    const r = shapeRoad([[0, 0], [2000, 1000]], [], [1, 0], [1, 0]);
    expect(Math.abs(r.p[1][1] / r.p[1][0])).toBeLessThan(0.05);
    const a = r.p.at(-2), b = r.p.at(-1);
    expect(Math.abs((b[1] - a[1]) / (b[0] - a[0]))).toBeLessThan(0.1);
    // a direction the road would have to turn back for is left alone
    expect(shapeRoad([[0, 0], [2000, 0]], [], [-1, 0]).p.every((p) => p[1] === 0 && p[0] >= 0)).toBe(true);
  });

  it("a very long and winding road stays within the points a map holds", () => {
    const c = Array.from({ length: LIM.knots }, (_, i) => [200 + i * 2000, i % 2 ? 8000 : 500]);
    const r = shapeRoad(c, c.map((_, i) => i).slice(1, -1), null, null, [24000, 10000]);
    expect(r.p.length).toBeLessThanOrEqual(LIM.points);
    expect(r.p.at(-1)).toEqual(c.at(-1));
    expect(r.p.every((p) => p[0] >= 0 && p[1] >= 0 && p[0] <= 24000 && p[1] <= 10000)).toBe(true);
  });

  it("a saved map keeps the knots and which of them were dragged", () => {
    const k = newKnots([500, 1000], [4500, 1000]), r = shapeRoad(k.c.map((p, i) => (i === 2 ? [p[0], 1800] : p)), [2]);
    const map = cleanMap({ ...newMap(6000, 4000), roads: [{ k: "aegis", n: 2, ...r }] });
    expect(map.roads[0].c).toEqual(r.c);
    expect(map.roads[0].h).toEqual([2]);
    expect(map.roads[0].p).toEqual(r.p);
    // nonsense is dropped, the road itself stays
    const bad = cleanMap({ ...newMap(6000, 4000), roads: [{ k: "aegis", n: 1, p: r.p, c: [[1, "x"]], h: [0, 99] }] });
    expect(bad.roads[0].c).toBeUndefined();
  });
});

describe("where a new road holds on", () => {
  const map = () => {
    const m = newMap(6000, 4000);
    m.roads = [{ k: "aegis", n: 1, p: [[1000, 1000], [2000, 1000]] }];
    for (let c = 10; c < 20; c++) paint(m, "road", "aegis", keyOf(c, 30));
    return m;
  };

  it("an end of a curved road, with the direction it points in", () => {
    const a = anchorAt(roadAnchors(map()), 2030, 1040, 100);
    expect([a.x, a.y, a.end, a.dx, a.dy]).toEqual([2000, 1000, true, 1, 0]);
  });

  it("the ends and the middle of a straight road made of cells", () => {
    const at = roadAnchors(map());
    const end = anchorAt(at, 1010, 3040, 100);
    expect(end.end).toBe(true);
    expect([end.y, end.dx]).toEqual([3050, -1]);
    const mid = anchorAt(at, 1500, 3080, 100);
    expect([mid.x, mid.y, mid.end]).toEqual([1500, 3050, false]);
  });

  it("nothing far away, and not the road that is being moved", () => {
    expect(anchorAt(roadAnchors(map()), 4000, 2000, 100)).toBeNull();
    expect(anchorAt(roadAnchors(map(), 0), 2000, 1000, 100)).toBeNull();
  });
});

import { describe, it, expect } from "vitest";
import { createRt, rtStep, RT, sample } from "../public/rt.js";
import { CHARTS, points, niceMax, chartSvg, initialState, historyHtml } from "../public/stats-charts.js";

describe("statistics history", () => {
  it("records one sample every sampleTicks and a rebuilt state has the same series", () => {
    const b = createRt(7);
    for (let i = 0; i < RT.sampleTicks * 2 + 6; i++) rtStep(b);
    expect(b.series.map((s: any) => s.t)).toEqual([RT.sampleTicks, RT.sampleTicks * 2]);
    const c = createRt(7);
    for (let i = 0; i < RT.sampleTicks * 2 + 6; i++) rtStep(c);
    expect(c.series).toEqual(b.series);
    expect(structuredClone(b.series)).toEqual(b.series);
  });
  it("a sample has both teams with tiers, money, oil, chips and workers", () => {
    const b = createRt(7);
    const s = sample(b);
    expect(s.teams).toHaveLength(2);
    expect(s.teams[0].money).toBe(RT.start);
    expect(s.teams[0].field).toEqual([0, 0, 0]);
    expect(Object.keys(s.teams[0]).sort()).toEqual(["chips", "field", "inc", "money", "oil", "power", "townPts", "workers", "town"].sort());
  });
  it("filters by range and tier and renders svg per chart", () => {
    const series = [0, 1, 2, 3].map((i) => ({ t: i * 300, teams: [0, 1].map((k) => ({ field: [i, k, 1], town: [0, 0, 0], power: i, townPts: 0, money: 100 * i, inc: 1500, oil: 5, chips: 0, workers: i })) }));
    const field = CHARTS.find((c) => c.key === "field")!;
    expect(points(series, 0, field, [true, true, true], 0, 20).map((p) => p[1])).toEqual([1, 2, 3, 4]);
    expect(points(series, 0, field, [true, false, false], 5, 10).map((p) => p[1])).toEqual([1, 2]);
    expect(niceMax(430)).toBe(480);
    expect(niceMax(50)).toBe(60);
    expect(niceMax(8)).toBe(8);
    const st = initialState(series);
    const o = { lang: "de", seat: 0, meName: "A", foeName: "B" };
    for (const c of CHARTS) expect(chartSvg(series, c, o, st)).toContain("<path");
    const html = historyHtml(series, o, st);
    expect(html.match(/class="sc-card"/g)).toHaveLength(CHARTS.length);
    expect(historyHtml(series, o, { ...st, groups: { army: true, econ: false, res: false } }).match(/class="sc-card"/g)).toHaveLength(4);
  });
});

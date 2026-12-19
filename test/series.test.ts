import { describe, it, expect } from "vitest";
import { createRt, rtStep, rtApply, rtPreview, RT, sample } from "../public/rt.js";
import { CHARTS, swings, points, niceMax, chartSvg, initialState, historyHtml } from "../public/stats-charts.js";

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
    expect(s.teams[0].field).toEqual([0, 0, 0, 0]);
    expect(Object.keys(s.teams[0]).sort()).toEqual(["chips", "dmg", "field", "inc", "kills", "lost", "money", "oil", "power", "queue", "spent", "town", "townPts", "workers"]);
  });
  it("filters by range and tier and renders svg per chart", () => {
    const series = [0, 1, 2, 3].map((i) => ({ t: i * 300, holder: i % 2 ? 0 : null, teams: [0, 1].map((k) => ({ field: [i + 1, k, 1], town: [i, 0, 0], power: i * (k ? 1 : 2), townPts: i, kills: i, lost: 0, dmg: 100 * i, spent: 1000 * i, queue: 6, money: 100 * i, inc: 1500, oil: 5, chips: 0, workers: i })) }));
    const field = CHARTS.find((c) => c.key === "field")!;
    expect(points(series, 0, field, [true, true, true], 0, 20).map((p) => p[1])).toEqual([2, 3, 4, 5]);
    const dmg = CHARTS.find((c) => c.key === "dmgMin")!;
    expect(points(series, 0, dmg, [true, true, true], 0, 20).map((p) => p[1])).toEqual([0, 1200, 1200, 1200]);
    expect(points(series, 0, field, [true, false, false], 5, 10).map((p) => p[1])).toEqual([2, 3]);
    expect(niceMax(430)).toBe(480);
    expect(niceMax(50)).toBe(60);
    expect(niceMax(8)).toBe(8);
    const st = initialState(series);
    const o = { lang: "de", seat: 0, meName: "A", foeName: "B", events: [{ t: 450, team: 0, k: "strike" }, { t: 600, team: 1, k: "nuke" }] };
    for (const c of CHARTS) expect(chartSvg(series, c, o, st)).toContain("<path");
    expect(historyHtml(series, o, st).match(/class="sc-card"/g)).toHaveLength(6); // folded: the six key curves (and the big picture "sc-card sc-hero")
    expect(historyHtml(series, o, st)).toContain("sc-hero");
    const html = historyHtml(series, o, { ...st, more: true });
    expect(html.match(/class="sc-card"/g)).toHaveLength(CHARTS.length + 3); // + timeline + a unit mix per side
    expect(html).toContain("sc-evl");
    expect(html).toContain("sc-ev ");
    expect(historyHtml(series, o, { ...st, more: true, groups: { army: true, econ: false, res: false, events: false } }).match(/class="sc-card"/g)).toHaveLength(CHARTS.filter((c) => c.group === "army").length + 4); // 6 key curves + the army ones that are not key + 2 mixes
    expect(swings(series, 0)).toEqual([]);
    const flip = [{ t: 0, teams: [{ power: 5 }, { power: 1 }] }, { t: 300, teams: [{ power: 1 }, { power: 5 }] }];
    expect(swings(flip, 0)).toEqual([{ sec: 5, lead: 1 }]);
  });
  it("marks orders as events; a preview does not touch the real list", () => {
    const b = createRt(7);
    b.money[0] = 5e6;
    const pv = rtPreview(b, 0, []);
    expect(rtApply(pv, 0, { type: "build", key: "chip" })).toBeNull();
    expect(b.events).toEqual([]);
    expect(rtApply(b, 0, { type: "build", key: "chip" })).toBeNull();
    expect(rtApply(b, 0, { type: "queue", key: "uzi", d: 1 })).toBeNull();
    expect(rtApply(b, 0, { type: "build", key: "chip" })).not.toBeNull();
    expect(b.events).toEqual([{ t: 0, team: 0, k: "build", key: "chip" }]);
  });
});

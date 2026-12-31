import { describe, expect, it } from "vitest";
// @ts-ignore plain JS module
import { bonusStep, comboView, gearHtml, strikeView } from "../public/tug-reel.js";
// @ts-ignore
import { createRt } from "../public/rt.js";

describe("tug-reel: combo, bonus, marks", () => {
  it("shows the run while a kill can follow, and the bonus while it holds", () => {
    expect(comboView(undefined, 0)).toBeNull();
    expect(comboView({ n: 3, level: 0, until: 0, last: 10 }, 100)).toEqual({ n: 3, level: 0, pct: 0, left: 0.5 });
    expect(comboView({ n: 6, level: 1, until: 400, last: 10 }, 100)).toEqual({ n: 6, level: 1, pct: 5, left: 0.5 });
    expect(comboView({ n: 0, level: 2, until: 250, last: 0 }, 100)).toEqual({ n: 0, level: 2, pct: 10, left: 0.5 });
    expect(comboView({ n: 6, level: 1, until: 100, last: 0 }, 400)).toBeNull();
  });
  it("opens every strike while the side holds a drawn free one, without money and during the wait", () => {
    const b: any = createRt(3, { tug: { loadouts: [null, null], v2: true, event: null, strikes: [["salvo", "emp"], ["salvo", "emp"]] } });
    b.money[0] = 0; b.tug.blastAt = [{ salvo: b.tick + 600 }, {}];
    expect(strikeView(b, 0, "salvo")).toEqual({ why: "cool", free: false, wait: 10 });
    expect(strikeView(b, 0, "emp").why).toBe("money");
    b.tug.boon = [{ double: false, free: 1, rage: 0 }, b.tug.boon[1]];
    for (const k of ["salvo", "emp"]) expect(strikeView(b, 0, k)).toEqual({ why: null, free: true, wait: 0 });
  });
  it("counts down, draws once, and never draws on loading", () => {
    const memo = {}, last = ["cash", "double"];
    expect(bonusStep(memo, undefined, 0)).toEqual({ count: 0, drawn: null });
    expect(bonusStep(memo, { nextAt: 36000, last }, 20000)).toEqual({ count: 0, drawn: null });
    expect(bonusStep(memo, { nextAt: 36000, last }, 35401).count).toBe(10);
    expect(bonusStep(memo, { nextAt: 54000, last }, 36000).drawn).toEqual(last);
    expect(bonusStep(memo, { nextAt: 54000, last }, 36001).drawn).toBeNull();
    expect(bonusStep({}, { nextAt: 54000, last }, 36000).drawn).toBeNull();
  });
  it("leaves a card without marks as it was", () => {
    expect(gearHtml([], "x")).toBe("");
    expect(gearHtml(undefined, "x")).toBe("");
    const html = gearHtml([{ icon: "hp", label: { de: "Leben", en: "Health" }, plus: false }], "x", false, "en");
    expect(html).toContain("tg-minus");
    expect(html).toContain("<svg");
    expect(html).toContain("Health");
  });
});

// @ts-nocheck
import { describe, it, expect } from "vitest";
import { starMarkup, starTheme, valueParts } from "../public/research-star-view.js";
import { STAR } from "../public/research-star.js";
import { cardStats } from "../public/card-tip.js";

const info = (stages: Record<string, number>, points: number) => {
  const used = Object.keys(stages).length;
  return {
    points, used, max: STAR.strands,
    strands: STAR.list.map((s) => {
      const stage = stages[s.key] ?? 0, open = stage > 0 || used < STAR.strands, top = stage >= 3;
      return { ...s, stage, value: 0, next: null, top, open, ready: !top && open && points > 0, why: "" };
    }),
  };
};
const state = (html: string, n: string) => new RegExp(`data-n="${n}" data-state="(\\w+)"`).exec(html)?.[1];

describe("research star window", () => {
  it("shows bought, next and later points", () => {
    const h = starMarkup(info({ arm: 2 }, 1), ["arm"], null, "de");
    expect([state(h, "arm0"), state(h, "arm2"), state(h, "pen1")]).toEqual(["done", "next", "later"]);
  });
  it("locks the other strands once four are taken", () => {
    const h = starMarkup(info({ arm: 1, dmg: 1, pen: 1, inc: 1 }, 1), ["arm", "dmg", "pen", "inc"], ["oil", 0], "de");
    expect([state(h, "oil0"), state(h, "arm1")]).toEqual(["locked", "next"]);
    expect(h).toContain('data-buy="oil0" data-can="0"');
  });
  it("writes the value of a point with its unit", () => {
    const by = Object.fromEntries(STAR.list.map((s) => [s.key, s]));
    expect(valueParts(by.oil, 0, "de")).toEqual(["−15 %", ""]);
    expect(valueParts(by.inc, 2, "de")).toEqual(["+1.500", "$/s"]);
    expect(starTheme(true).col("dmg")).not.toBe(starTheme(false).col("dmg"));
  });
});

describe("card window", () => {
  it("shows the bonuses of the star", () => {
    const base = cardStats("ak", {}, "aegis")!, up = cardStats("ak", { st: { arm: 2, dmg: 1 } }, "aegis")!;
    expect([up.armorVal - base.armorVal, Math.round((up.dmg / base.dmg) * 100)]).toEqual([4, 108]);
  });
});

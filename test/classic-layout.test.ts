import { expect, it } from "vitest";
// @ts-ignore
import { BOX, layoutSizes } from "../public/classic-layout.js";
// @ts-ignore
import { linesFor, selectionGroups, unitBoosts } from "../public/unit-boosts.js";

it("the panels of the new Classic fit into every usual window", () => {
  for (const [w, h] of [[1280, 720], [1366, 640], [1600, 900], [1920, 1080], [2560, 1300], [2860, 1410], [3440, 1300]]) {
    const { lay, box } = layoutSizes(w, h), money = 128 * ((BOX.w * box) / 232);
    expect(BOX.h * box + money + 24, `left ${w}x${h}`).toBeLessThan(h - 45);
    expect(200 + (158 + 73) * lay + 30, `right ${w}x${h}`).toBeLessThan(h - 45);
    expect(BOX.w * box, `order bar ${w}x${h}`).toBeLessThan(w * 0.3);
  }
});
it("the unit window lists only what works on this unit", () => {
  const of = (o: object) => unitBoosts({ faction: "aegis", lang: "de", ...o }).map((b: { name: string }) => b.name);
  expect(of({ u: { t: "sol", w: "ak" }, research: { combat: true, stahl: true } })).toEqual(["Taktisches Training"]);
  expect(of({ u: { t: "kol", xl: 3 }, research: { combat: true, stahl: true } })).toEqual(["Stufe III", "Schwerer Stahl"]);
  expect(unitBoosts({ u: { t: "sol", w: "ak" }, study: { combat: 600 }, faction: "aegis", lang: "en" })[0].left).toBe(10);
  expect(of({ u: { t: "mg" }, lv: 2 })).toEqual(["Ausbau Stufe 2"]);
  expect(linesFor("Mastodon +25 % Leben\nKampfpanzer +15 % Leben", "kol", "de")).toEqual(["Kampfpanzer +15 % Leben"]);
});
it("several chosen units are counted per type", () => {
  const u = (card: string, hp: number) => ({ card, t: "sol", hp, mh: 100 });
  expect(selectionGroups([u("gl", 100), u("ak", 50), u("ak", 100)])).toEqual([{ key: "ak", n: 2, hp: 150, mh: 200 }, { key: "gl", n: 1, hp: 100, mh: 100 }]);
});

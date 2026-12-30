// Ranges are shown in metres (Bene 30.12.2026): 10 units = 1 m, on every card and in both languages.
import { expect, it } from "vitest";
// @ts-ignore plain JS modules
import { metres } from "../public/metres.js";
// @ts-ignore
import { cardTip, cardStats } from "../public/card-tip.js";
// @ts-ignore
import { UNIT_CARDS, FORT_CARDS } from "../public/rt-cards.js";

it("ten units are one metre, one decimal at most", () => {
  expect([metres(1250, "de"), metres(2625, "de"), metres(2625, "en"), metres(11400, "de"), metres(750, "de", true)]).toEqual(["125 m", "262,5 m", "262.5 m", "1.140 m", "75"]);
});
it("every card names its range in metres, never the raw units", () => {
  let seen = 0;
  for (const k of [...UNIT_CARDS, ...FORT_CARDS]) for (const l of ["de", "en"]) for (const res of [{}, { spot: 1 }]) {
    const html = cardTip(k, l, res), row = html.match(/data-s="range">.*?<b[^>]*>([^<]*)/)?.[1];
    if (row === undefined) continue;
    expect(row.trim(), k + l).toBe(metres((cardStats(k, res) as any).range, l)); seen++;
  }
  expect(seen).toBeGreaterThan(100);
});

// Ranges are shown in metres (Bene 30.12.2026): 34 units = 1 m, on every card and in both languages.
import { expect, it } from "vitest";
// @ts-ignore plain JS modules
import { metres } from "../public/metres.js";
// @ts-ignore
import { cardTip, cardStats } from "../public/card-tip.js";
// @ts-ignore
import { UNIT_CARDS, FORT_CARDS } from "../public/rt-cards.js";

it("34 units are one metre (a man is 2 m), one decimal at most", () => {
  expect([metres(68, "de"), metres(2625, "de"), metres(2625, "en"), metres(34000, "de"), metres(750, "de", true)]).toEqual(["2 m", "77,2 m", "77.2 m", "1.000 m", "22,1"]);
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

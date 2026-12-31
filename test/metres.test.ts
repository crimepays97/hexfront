// Ranges are shown in metres (Bene 30.12.2026): 34 units = 1 m, on every card and in both languages.
import { expect, it } from "vitest";
// @ts-ignore plain JS modules
import { kmh, metres } from "../public/metres.js";
// @ts-ignore
import { nodesOf } from "../public/research-tree.js";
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
it("every card names its speed in km/h, never the raw units", () => {
  expect([kmh(34, "de"), kmh(65, "de"), kmh(65, "en"), kmh(350, "de"), kmh(10, "de")]).toEqual(["3,6 km/h", "6,9 km/h", "6.9 km/h", "37,1 km/h", "1,1 km/h"]);
  let seen = 0;
  for (const k of UNIT_CARDS) for (const l of ["de", "en"]) for (const res of [{}, { spot: 1 }]) {
    const row = cardTip(k, l, res).match(/data-s="speed">.*?<b[^>]*>([^<]*)/)?.[1];
    if (row === undefined) continue;
    expect(row.trim(), k + l).toBe(kmh((cardStats(k, res) as any).speed, l)); seen++;
  }
  expect(seen).toBeGreaterThan(100);
  expect(cardTip("gur", "de")).toMatch(/Tempo [\d,]+ km\/h/);
});
it("no research text names a speed without its unit", () => {
  for (const f of ["aegis", "cartel", "krasny", "freedom"]) for (const n of nodesOf(f)) for (const s of n.wh) expect(s, n.k).not.toMatch(/\+[\d.,]+ (Tempo|speed)/);
});

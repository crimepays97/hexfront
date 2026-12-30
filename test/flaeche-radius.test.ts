// @ts-nocheck
// Info window and wiki name only the radius of an area, not the damage in it (Bene 27.12.2026).
import { describe, expect, it } from "vitest";
import { cardSplash, cardTip } from "../public/card-tip.js";
import { FORT_CARDS, WIKI_CARDS } from "../public/rt-cards.js";
import { metres } from "../public/metres.js";
import { STRIKE } from "../public/sim.js";

const rowOf = (html) => /data-i="splash".*?<b[^>]*>(.*?)<\/b>/.exec(html)?.[1];
describe("area: only the radius", () => {
  for (const l of ["de", "en"]) it(l, () => {
    let n = 0;
    for (const k of [...WIKI_CARDS, ...FORT_CARDS, "strike"]) {
      const v = rowOf(cardTip(k, l, {}, undefined, true)), r = cardSplash(k); if (r) expect(v, k).toBeDefined(); if (!v) continue;
      n++; expect(v, k).toMatch(/^[\d.,]+ m$/); if (r) expect(v, k).toBe(metres(Math.max(...r.map(([, x]) => x)), l));
    }
    expect(n).toBeGreaterThan(8);
    expect(cardTip("strike", l, {}, undefined, true)).toContain(STRIKE.dmg.toLocaleString(l)); // the only place its damage stands
  });
});

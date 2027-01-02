// Café La Paloma on Citadel (Bene 02.01.2027, docs/features/cafe-la-paloma.md): one building beside the radio tower, whoever holds it earns 500 $/s more.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
// @ts-ignore
import { createRt, rtStep } from "../public/rt.js";
// @ts-ignore
import { cleanMap } from "../public/map-data.js";
// @ts-ignore
import { ASSETS } from "../public/map-assets.js";
// @ts-ignore
import { BOONS, boonLine } from "../public/boons.js";
// @ts-ignore
import { BOON, boonCash } from "../public/plaza.js";

const MAP = cleanMap(JSON.parse(readFileSync("public/maps/citadel.json", "utf8")));
const match = () => createRt(5, { probe: true, alt: true, factions: ["aegis", "krasny"], map: MAP }) as any;
const house = (b: any) => b.hz.bon.indexOf("cafe");

describe("Café La Paloma", () => {
  it("stands once on Citadel, as far from one base as from the other", () => {
    const all = MAP.items.filter((i: any) => i.a === "paloma");
    expect(all.length).toBe(1); expect(Math.abs(all[0].x - MAP.w / 2)).toBeLessThanOrEqual(400);
    expect(ASSETS.paloma.boon).toBe("cafe");
  });
  it("is taken like the other bonus buildings and pays only its holder", () => {
    const b = match(), k = house(b); expect(k).toBeGreaterThanOrEqual(0); expect(b.hz.need[k]).toBe(BOON.secs);
    for (let i = 0; i < 12; i++) rtStep(b, []); expect([boonCash(b, 0), boonCash(b, 1)]).toEqual([0, 0]);
    b.hz.own[k] = 0; for (let i = 0; i < 12; i++) rtStep(b, []); expect([boonCash(b, 0), boonCash(b, 1)]).toEqual([BOONS.cafe.cash, 0]);
  });
  it("the income moves with the building and ends when nobody holds it", () => {
    const b = match(), k = house(b);
    b.hz.own[k] = 1; for (let i = 0; i < 12; i++) rtStep(b, []); expect([boonCash(b, 0), boonCash(b, 1)]).toEqual([0, 500]);
    b.hz.own[k] = -1; for (let i = 0; i < 12; i++) rtStep(b, []); expect([boonCash(b, 0), boonCash(b, 1)]).toEqual([0, 0]);
  });
  it("says what it gives in both languages", () => {
    for (const l of ["de", "en"]) { expect(boonLine("cafe", l)).toContain("500"); expect(boonLine("cafe", l)).not.toMatch(/undefined|NaN/); }
  });
});

// The map editor chooses what a building gives its holder (Bene 01.01.2027): every building that is taken, but no home; maps without a choice stay as they were.
import { describe, expect, it } from "vitest";
// @ts-ignore
import { createRt, rtStep } from "../public/rt.js";
// @ts-ignore
import { cleanMap, newMap } from "../public/map-data.js";
// @ts-ignore
import { ASSETS } from "../public/map-assets.js";
// @ts-ignore
import { pickable } from "../public/map-town.js";
// @ts-ignore
import { BOONS, MAX_OFF, NO_BOON, PICKS, boonPic, boonRow, boonSum } from "../public/boons.js";

const item = (a: string, n: number, more = {}) => ({ a, x: 2500 + (n % 3) * 3000, y: 1300 + Math.floor(n / 3) * 2400 /* apart: buildings that touch count as one */, r: 0, s: n + 1, ...(ASSETS[a].floors ? { fl: ASSETS[a].fl ?? 2 } : {}), ...more });
const mapOf = (items: any[]) => cleanMap({ ...newMap(), w: 11400, h: 5000, items });
const match = (items: any[]) => createRt(5, { probe: true, alt: true, factions: ["aegis", "krasny"], map: mapOf(items) }) as any;
const bonOf = (b: any, n: number) => b.hz.bon?.[b.hz.mem.findIndex((m: number[]) => b.city[m[0]].item === n)] ?? null;

describe("the bonus of a building, chosen in the map editor", () => {
  it("buildings that are taken may choose, homes and the great radio tower may not", () => {
    for (const a of ["library", "police", "bank", "factory", "hospital", "eastSchool"]) expect(pickable(ASSETS[a]), a).toBe(true);
    for (const a of ["house22", "eastK5", "eastTower", "bigMast", "palm"]) expect(!!pickable(ASSETS[a]), a).toBe(false);
  });
  it("only known choices survive loading, and never on a home", () => {
    const m = mapOf([item("library", 0, { boon: "gOil" }), item("bank", 1, { boon: "hospital" }), item("house22", 2, { boon: "gOil" }), item("hospital", 3, { boon: NO_BOON }), item("police", 4, { boon: { x: 1 } })]);
    expect(m.items.map((i: any) => i.boon)).toEqual(["gOil", undefined, undefined, NO_BOON, undefined]);
    expect(cleanMap(JSON.parse(JSON.stringify(m))).items).toEqual(m.items);
  });
  it("without a choice everything stays: the hospital heals, a library gives nothing", () => {
    const b = match([item("hospital", 0), item("library", 1), item("eastSchool", 2)]);
    expect([bonOf(b, 0), bonOf(b, 1), bonOf(b, 2)]).toEqual(["hospital", null, "school"]);
  });
  it("the choice replaces the usual bonus, 'none' takes it away, and the holder really gets it", () => {
    const b = match([item("hospital", 0, { boon: "gOil" }), item("library", 1, { boon: "gHeal" }), item("eastSchool", 2, { boon: NO_BOON }), item("bank", 3, { boon: "gCheap" })]);
    expect([0, 1, 2, 3].map((n) => bonOf(b, n))).toEqual(["gOil", "gHeal", null, "gCheap"]);
    const spot = b.research[0].spot; b.hz.own.fill(0); for (let i = 0; i < 12; i++) rtStep(b, []);
    expect(b.boon[0]).toMatchObject({ oil: 2, heal: 1, cheap: 0.1, xp: 0 }); expect(b.boon[1]).toMatchObject({ oil: 0, heal: 0, cheap: 0 });
    expect(b.research[0].spot).toBeCloseTo(spot * 0.9, 6);
  });
  it("many cheap places never make units free, and the row says the same", () => {
    expect(boonSum(Array(12).fill("gCheap")).cheap).toBe(MAX_OFF); expect(boonSum(Array(12).fill("gVeh")).veh).toBe(MAX_OFF);
    expect(boonRow("gCheap", "de", 12)[1]).toBe("−50 %");
  });
  it("every choice has its words and no picture of another building", () => {
    for (const k of PICKS) { expect(boonPic(k, true)).toBeNull(); for (const l of ["de", "en"]) expect(boonRow(k, l).join(" ")).not.toMatch(/undefined|NaN/); expect(BOONS[k].de && BOONS[k].en && BOONS[k].n).toBeTruthy(); }
  });
});

// @ts-nocheck
import { describe, expect, it } from "vitest";
import { cleanBases, homeMid, PLACE } from "../public/base-place.js";
import { cleanMap, newMap } from "../public/map-data.js";
import { clampSpawnY, createRt, rtApply, rtStep, spawnRange } from "../public/rt.js";
import { airPlace, AIRFIELD } from "../public/sim.js";
import { rtBot } from "../public/rt-bot.js";

// A map of the editor may say where the two bases stand and how wide they spawn (Bene 31.12.2026).
const map = (bases) => cleanMap({ ...newMap(12000, 10000), name: "t", bases, items: [{ a: "bungalow", x: 6000, y: 5000, r: 0, s: 1 }] }); // (the boss only comes where there are houses)
const match = (m, factions = ["aegis", "krasny"]) => { const b = createRt(5, { probe: true, alt: true, factions, map: m }); rtStep(b, []); b.money = [1e7, 1e7]; return b; };

describe("bases of a map", () => {
  it("cleaning: rubbish becomes the usual base, all stays on the field, a shrunken map takes them along", () => {
    expect(cleanBases(undefined, 4000)).toBe(null); expect(cleanBases([{ y: 5, w: 4000 }, null], 4000)).toBe(null);
    const [a, c] = cleanBases([{ y: -500, w: 10 }, { y: "x", w: NaN }], 10000);
    expect(a).toEqual({ y: PLACE.yard, w: PLACE.min }); expect(c).toEqual({ y: 5000, w: 10000 });
    const small = cleanMap({ ...map([{ y: 8000, w: 3000 }, { y: 2000, w: 2000 }]), h: 3000 }); for (const q of small.bases) { expect(q.y - q.w / 2).toBeGreaterThanOrEqual(0); expect(q.y + q.w / 2).toBeLessThanOrEqual(3000); }
    expect(map([{ y: 3000, w: 2000 }, { y: 7000, w: 4000 }]).bases).toEqual([{ y: 3000, w: 2000 }, { y: 7000, w: 4000 }]); expect("bases" in map(undefined)).toBe(false);
  });
  it("each side spawns only in its own area; arrow, nests, airfield and hacienda go with it", () => {
    const b = match(map([{ y: 3000, w: 2000 }, { y: 7000, w: 4000 }]), ["cartel", "krasny"]);
    expect(spawnRange(0, false, b.ch, b.pad)).toEqual([2000, 4000]); expect(spawnRange(1, false, b.ch, b.pad)).toEqual([5000, 9000]); expect(b.spawnY).toEqual([3000, 7000]);
    expect(clampSpawnY(9999, 0, false, b.ch, b.pad)).toBeLessThan(4000);
    for (const u of b.units.filter((q) => q.card === "mgx")) { const [lo, hi] = b.pad[u.team]; expect(u.y).toBeGreaterThan(lo); expect(u.y).toBeLessThan(hi); }
    expect(homeMid(b, 1)).toBe(7000); expect(airPlace(b, 0, AIRFIELD.pads[0]).y).toBe(3000 + AIRFIELD.pads[0].side); expect(Math.abs(b.units.find((u) => u.card === "bos").y - 3000)).toBeLessThan(1500);
    for (const team of [0, 1]) { rtApply(b, team, { type: "deploy", units: { [team ? "rek" : "uzi"]: 5 }, y1: 0, y2: 10000 }); }
    const old = new Set(b.units.map((u) => u.id)); rtStep(b, []); for (const u of b.units) if (!old.has(u.id) && !u.esc) { const [lo, hi] = b.pad[u.team]; expect(u.y).toBeGreaterThanOrEqual(lo); expect(u.y).toBeLessThanOrEqual(hi); }
  });
  it("a map without them plays as before", () => {
    const b = match(map(undefined)); expect(b.pad).toBe(undefined); expect(b.spawnY).toEqual([5000, 5000]); expect(airPlace(b, 1, AIRFIELD.pads[0]).y).toBe(5000 - AIRFIELD.pads[0].side);
  });
});

// "Citadel", the template of the map editor (tools/map-citadel.mjs): the file is a clean map, small enough to be published, and says where both bases are.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BUILT_IN, MAP_BODY_MAX } from "../src/maps";
// @ts-ignore
import { MAPS, VOSTOK, loadMap, mapOf, mapTop } from "../public/maps/list.js";
// @ts-ignore
import { MAP as VOSTOKGOROD } from "../public/maps/vostokgorod.js";
// @ts-ignore
import { ASSETS } from "../public/map-assets.js";
// @ts-ignore
import { cleanMap } from "../public/map-data.js";

describe("Citadel", () => {
  it("loads without loss, fits the limit for publishing and has two bases and one great radio tower", () => {
    const text = readFileSync("public/maps/citadel.json", "utf8"), m = JSON.parse(text);
    expect(m.name).toBe("Citadel"); expect(text.length).toBeLessThan(MAP_BODY_MAX);
    expect(cleanMap(structuredClone(m))).toEqual(m);
    expect(m.bases.length).toBe(2); expect(m.items.filter((i: any) => i.a === "bigMast").length).toBe(1);
  });
});

describe("Vostokgorod as a map of the community and a template of the editor (tools/map-vostokgorod.mjs)", () => {
  const text = readFileSync("public/maps/vostokgorod.json", "utf8"), m = JSON.parse(text);
  it("the copy loads without loss, fits the limit and has all 37 houses, both bases and the size of the map itself", () => {
    expect(text.length).toBeLessThan(MAP_BODY_MAX); expect(cleanMap(structuredClone(m))).toEqual(m);
    expect(m.items.filter((i: any) => ASSETS[i.a]?.col === "house").length).toBe(37);
    expect(m.bases.length).toBe(2); expect([m.w, m.h]).toEqual([VOSTOKGOROD.w, VOSTOKGOROD.h]);
  });
  it("a match on the community map plays the map itself, with its own world and its own picture", async () => {
    expect(VOSTOK).toBe("c:" + BUILT_IN.id); expect(BUILT_IN.id).toMatch(/^[a-z0-9]{10}$/); expect(BUILT_IN.by.length).toBeLessThanOrEqual(16);
    expect(await loadMap(VOSTOK)).toBe(VOSTOKGOROD); expect(mapOf(VOSTOK)).toBe(VOSTOKGOROD); expect(mapTop(VOSTOK)).toBe("/img/map/top/vostokgorod.webp");
    expect(MAPS.find((x: any) => x.id === "vostokgorod").off).toBe(true);
  });
});

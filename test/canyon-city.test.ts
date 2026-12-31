// "Canyon City", the template of the map editor (tools/map-canyon-city.mjs): the file is a clean map, small enough to be published, and says where both bases are.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MAP_BODY_MAX } from "../src/maps";
// @ts-ignore
import { cleanMap } from "../public/map-data.js";

describe("Canyon City", () => {
  it("loads without loss, fits the limit for publishing and has two bases and one great radio tower", () => {
    const text = readFileSync("public/templates/canyon-city.json", "utf8"), m = JSON.parse(text);
    expect(m.name).toBe("Canyon City"); expect(text.length).toBeLessThan(MAP_BODY_MAX);
    expect(cleanMap(structuredClone(m))).toEqual(m);
    expect(m.bases.length).toBe(2); expect(m.items.filter((i: any) => i.a === "bigMast").length).toBe(1);
  });
});

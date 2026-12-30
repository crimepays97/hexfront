// @ts-nocheck
// Painted water of a map in a match: the match has its own closed ground at height 0, so the water has to lie above it to be seen.
// The picture itself needs three.js (from the CDN, not in node), so the height and its use are checked here.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { waterLevel } from "../public/map-data.js";

describe("painted water of a map", () => {
  it("lies just above the ground of a match and below the bridge decks, and in its bed in the editor", () => {
    expect(waterLevel(true)).toBeGreaterThan(0);
    expect(waterLevel(true)).toBeLessThan(0.3); // lowest top of a bridge deck (map-models.js bridgeCell)
    expect(waterLevel(false)).toBeLessThan(0);
  });
  it("the map scene places its water by that height", () => {
    const view = readFileSync(new URL("../public/map-view3d.js", import.meta.url), "utf8");
    expect(view).toContain("add(s.water, wMat, (waterLevel(bare) - LEVEL) * WS)");
  });
});

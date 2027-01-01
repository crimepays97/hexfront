// The camouflage of the soldiers comes as a picture (public/textures/camo.webp). Whoever changes a pattern or the painting makes it anew:
// npx wrangler dev --port 8797 --var STAGING:1, then node tools/camo-bake.mjs
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
// @ts-ignore plain node module
import { camoSource } from "../tools/camo-source.mjs";

describe("baked camouflage", () => {
  it("was made from the patterns as they are now", () => {
    const baked = readFileSync(new URL("../public/camo-baked.js", import.meta.url), "utf8");
    expect(baked).toContain("// source: " + camoSource());
    expect(existsSync(new URL("../public/textures/camo.webp", import.meta.url))).toBe(true);
  });
});

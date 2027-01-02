import { expect, it } from "vitest";
import { readFileSync } from "node:fs";
// @ts-expect-error plain JS module without types
import { earns } from "../public/post-mark.js";

it("the analysis view colours a house by its real holder, never by what the side has seen (Bene 27.12.2026)", () => {
  const s = readFileSync("public/city3d.js", "utf8"), at = s.indexOf("    owned(free) {"), body = s.slice(at, s.indexOf("return out;\n", at + 120) + 1 || at + 900);
  expect(at).toBeGreaterThan(0);
  expect(body.slice(0, 700)).toContain("hz.own[k]");
  expect(body.slice(0, 700)).not.toContain("hz.kn");
});

it("a $ stands on the places that bring money, also as oil that is sold, and only there (Bene 02.01.2027)", () => {
  expect(["fuel", "garage", "sub", "boiler", "gCash", "gOil"].every(earns)).toBe(true);
  expect(["mast", "tower", "hospital", "bazaar", "school", "factory", "citadel"].some(earns)).toBe(false);
  expect(readFileSync("public/render3d.js", "utf8")).toContain("houses: () => takenHouses(true)"); // nobody's houses that can be taken stand out too
});

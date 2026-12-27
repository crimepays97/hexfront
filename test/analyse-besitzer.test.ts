import { expect, it } from "vitest";
import { readFileSync } from "node:fs";

it("the analysis view colours a house by its real holder, never by what the side has seen (Bene 27.12.2026)", () => {
  const s = readFileSync("public/city3d.js", "utf8"), at = s.indexOf("    owned() {"), body = s.slice(at, s.indexOf("return out;\n", at + 120) + 1 || at + 900);
  expect(at).toBeGreaterThan(0);
  expect(body.slice(0, 700)).toContain("hz.own[k]");
  expect(body.slice(0, 700)).not.toContain("hz.kn");
});

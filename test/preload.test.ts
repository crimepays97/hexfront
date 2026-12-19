import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
// @ts-ignore plain node script
import { apply } from "../tools/gen-preload.mjs";

describe("modulepreload list in index.html", () => {
  it("is up to date (run: node tools/gen-preload.mjs)", () => {
    const html = readFileSync("public/index.html", "utf8");
    expect(apply(html)).toBe(html);
  });
});

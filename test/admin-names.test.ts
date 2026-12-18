// Every unit and emplacement card must have a name on the admin page (otherwise the stats table shows the raw key).
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
// @ts-ignore
import { UNIT_CARDS, FORT_CARDS } from "../public/rt-cards.js";

describe("admin page names", () => {
  const html = readFileSync("public/admin-page.html", "utf8");
  const line = html.split("\n").find((l) => l.startsWith("const CARD = ")) ?? "";
  const have = new Set([...line.matchAll(/(\w+): '/g)].map((m) => m[1]));
  it("knows every unit and emplacement card", () => {
    const missing = [...UNIT_CARDS, ...FORT_CARDS].filter((k: string) => !have.has(k));
    expect(missing).toEqual([]);
  });
});

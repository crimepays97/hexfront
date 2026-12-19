import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { HQ_AT, WORKS, YARD, worksPos } from "../public/rt.js";

describe("head quarters of the factions", () => {
  it("stands between the yard row and the weapons factory", () => {
    const yardBack = Math.max(...Object.values(YARD as any).map((y) => y.back));
    expect(HQ_AT.back).toBeGreaterThan(yardBack + 250);
    expect(HQ_AT.back).toBeLessThan(WORKS.factory.back - 250);
    const p = worksPos(0, "hq"), q = worksPos(1, "hq");
    expect(p.x).toBeLessThan(0);
    expect(q.x).toBeGreaterThan(0);
  });
  it("has a building for every playable faction and none for the rest", () => {
    const src = readFileSync("public/base-hq.js", "utf8");
    for (const f of ["aegis", "krasny", "cartel", "freedom"]) expect(src).toContain(`${f},`.replace(",", "") === f ? f : f);
    expect(src).toMatch(/const MAKE = \{ aegis, krasny, cartel, freedom \}/);
  });
});

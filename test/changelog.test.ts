// The changelog in the main menu (public/changelog.json): short player-facing lines in both languages, newest first, and the live system shows only the big pushes.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
// @ts-ignore
import { visibleReleases } from "../public/changelog-menu.js";

const data = JSON.parse(readFileSync("public/changelog.json", "utf8"));
const version = Number(/export const VERSION = (\d+)/.exec(readFileSync("src/game-room.ts", "utf8"))?.[1]);

describe("changelog", () => {
  it("has entries with a version, a date and short texts in German and English", () => {
    expect(data.releases.length).toBeGreaterThan(0);
    for (const r of data.releases) {
      expect(Number.isInteger(r.v) && r.v > 0, `v ${r.v}`).toBe(true);
      expect(/^\d{4}-\d{2}-\d{2}$/.test(r.date), `date of v${r.v}`).toBe(true);
      expect(typeof r.live).toBe("boolean");
      expect(r.items.length, `items of v${r.v}`).toBeGreaterThan(0);
      for (const it of r.items) {
        expect(["new", "chg", "fix"]).toContain(it.k);
        for (const l of ["de", "en"]) {
          expect(typeof it[l] === "string" && it[l].length > 3, `${l} of v${r.v}`).toBe(true);
          expect(it[l].length, `${l} of v${r.v} is too long: ${it[l]}`).toBeLessThanOrEqual(110);
        }
      }
    }
  });
  it("lists each version once and none newer than the game", () => {
    const vs = data.releases.map((r: { v: number }) => r.v);
    expect(new Set(vs).size).toBe(vs.length);
    for (const v of vs) expect(v).toBeLessThanOrEqual(version);
  });
  it("shows only the big pushes on live and everything on the test system, newest first", () => {
    const live = visibleReleases(data, false), all = visibleReleases(data, true);
    expect(live.every((r: { live: boolean }) => r.live)).toBe(true);
    expect(all.length).toBe(data.releases.length);
    expect(all.map((r: { v: number }) => r.v)).toEqual([...all.map((r: { v: number }) => r.v)].sort((a, b) => b - a));
  });
});

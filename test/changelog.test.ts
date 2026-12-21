// The changelog in the main menu (public/changelog.json): short player-facing lines in both languages, newest first, and the live system shows only the big pushes.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
// @ts-ignore
import { visibleReleases, summaryOf, realReleases } from "../public/changelog-menu.js";

const data = JSON.parse(readFileSync("public/changelog.json", "utf8"));
const CATS = ["gfx", "sound", "units", "fac", "fight", "ui", "tech"];
const version = Number(/export const VERSION = (\d+)/.exec(readFileSync("src/game-room.ts", "utf8"))?.[1]);

describe("changelog", () => {
  it("has entries with a version, a date and short texts in German and English", () => {
    expect(data.releases.length).toBeGreaterThan(0);
    for (const r of data.releases) {
      expect(Number.isInteger(r.v) && r.v > 0, `v ${r.v}`).toBe(true);
      expect(/^\d{4}-\d{2}-\d{2}$/.test(r.date), `date of v${r.v}`).toBe(true);
      expect(typeof r.live).toBe("boolean");
      expect(r.items.length, `items of v${r.v}`).toBeGreaterThan(0);
      if (r.sum !== undefined) for (const l of ["de", "en"]) {
        expect(typeof r.sum[l] === "string" && r.sum[l].length > 10, `sum ${l} of v${r.v}`).toBe(true);
        expect(r.sum[l].length, `sum ${l} of v${r.v} is too long`).toBeLessThanOrEqual(160);
      }
      for (const it of r.items) {
        expect(["new", "chg", "fix"]).toContain(it.k);
        if (it.cat !== undefined) expect(CATS, `cat of v${r.v}`).toContain(it.cat);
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
    for (const r of data.releases) if (!r.draft) expect(r.v).toBeLessThanOrEqual(version);
  });
  it("allows the placeholder v999 only as a draft with a summary, never live", () => {
    for (const r of data.releases) {
      if (r.v > version) expect(r.draft, `v${r.v} needs draft:true`).toBe(true);
      if (r.draft) { expect(r.live).toBe(false); expect(r.sum, "a draft needs sum").toBeTruthy(); expect(r.items.every((it: { cat?: string }) => !!it.cat)).toBe(true); }
    }
  });
  it("keeps drafts out of live and out of the NEW marker; preview shows the draft as live", () => {
    // The file may hold no draft right now (v526 is real), so test with a synthetic one.
    const withDraft = { ...data, releases: [{ v: 999, date: "2026-12-21", live: false, draft: true, sum: { de: "Entwurf", en: "Draft" }, items: [{ k: "new", cat: "ui", de: "Test", en: "Test" }] }, ...data.releases] };
    expect(visibleReleases(withDraft, false).some((r: { draft?: boolean }) => r.draft)).toBe(false);
    expect(visibleReleases(withDraft, true).some((r: { draft?: boolean }) => r.draft)).toBe(true);
    const pv = visibleReleases(withDraft, false, true);
    expect(pv.every((r: { live: boolean; draft?: boolean }) => r.live || r.draft)).toBe(true);
    expect(pv.some((r: { draft?: boolean }) => r.draft)).toBe(true);
    expect(realReleases(visibleReleases(withDraft, true)).some((r: { draft?: boolean }) => r.draft)).toBe(false);
  });
  it("shows a short view: own sum, else the first two points", () => {
    expect(summaryOf({ sum: { de: "Kurz", en: "Short" }, items: [] }, "de")).toBe("Kurz");
    expect(summaryOf({ items: [{ de: "A", en: "a" }, { de: "B", en: "b" }, { de: "C", en: "c" }] }, "en")).toBe("a · b");
  });
  it("shows only the big pushes on live and everything on the test system, newest first", () => {
    const live = visibleReleases(data, false), all = visibleReleases(data, true);
    expect(live.every((r: { live: boolean }) => r.live)).toBe(true);
    expect(all.length).toBe(data.releases.length);
    expect(all.map((r: { v: number }) => r.v)).toEqual([...all.map((r: { v: number }) => r.v)].sort((a, b) => b - a));
  });
});

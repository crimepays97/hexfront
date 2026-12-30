// The balance view of the admin page: every key has a German name, data is escaped, too few matches never look like a verdict.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
// @ts-ignore
import { BUILD, POWER, esc, nameOf, queryOf, viewHtml, sortItems } from "../public/admin-balance.js";
// @ts-ignore
import { UNIT_CARDS, fortCards } from "../public/rt-cards.js";
// @ts-ignore
import { RESEARCH_KEYS } from "../public/research-tree.js";
// @ts-ignore
import { RT, TACTICS, YARD } from "../public/rt.js";
// @ts-ignore
import { PLAYABLE_IDS } from "../public/factions.js";

const html = readFileSync("public/admin-page.html", "utf8");
const table = (name: string): Record<string, string> => {
  const line = html.split("\n").find((l) => l.startsWith(`const ${name} = `))!.trim();
  return new Function(line + ` return ${name};`)();
};
const names = { card: table("CARD"), fac: table("FAC") };

const row = (over: object) => ({ key: "ak", faction: "aegis", eligible: 90, used: 40, useRate: 0.44, both: 0, n: 80, wins: 60, rate: 0.75, lo: 0.645, hi: 0.83, enough: true, avgCount: 4, medianSec: 100, verdict: "strong", ...over });
const answer = (over: object = {}) => ({
  demo: false, minN: 50, matches: 100, versions: [{ ver: 753, matches: 100 }], truncated: false, unfinished: 0,
  excluded: { aborted: 0, unrated: 0, disputed: 0, short: 0, unconfirmed: 0 }, window: 5000, filters: { all: false }, endings: { normal: 100, forfeit: 0 }, checked: { both: 100, single: 0, mismatch: 0 }, duration: { medianSec: 600, buckets: [] },
  factions: [], matchups: [], units: [row({})], research: [], buildings: [], powers: [], loadouts: [],
  summary: { tooStrong: [], tooWeak: [], unused: [] }, ...over,
});
const ui = { tab: "unit", fac: "", sort: "auto", open: {}, verFrom: 0 };

describe("admin balance view", () => {
  it("has a German name for every key the records can carry", () => {
    const missing = [
      ...[...UNIT_CARDS, ...fortCards(true)].filter((k: string) => !names.card[k]),
      ...PLAYABLE_IDS.filter((k: string) => !names.fac[k]),
      ...RESEARCH_KEYS.filter((k: string) => nameOf("research", k, names) === k),
      // buildings: the yard sites, the works and the oil upgrade (EVENT_KIND in rt.js)
      ...[...Object.keys(YARD), ...Object.keys(RT.buildCost), "oil"].filter((k) => !BUILD[k as keyof typeof BUILD]),
      ...TACTICS.filter((k: string) => !POWER[k as keyof typeof POWER]),
    ];
    expect(missing).toEqual([]);
  });

  it("escapes keys that come with the data", () => {
    const evil = '<img src=x onerror=alert(1)>"';
    const h = viewHtml(answer({ units: [row({ key: evil, faction: evil })], summary: { tooStrong: [{ type: "unit", key: evil, faction: evil, rate: 0.7, lo: 0.6, hi: 0.8, n: 90 }], tooWeak: [], unused: [] } }), names, ui);
    expect(h).not.toContain("<img");
    expect(h).toContain(esc(evil));
  });

  it("marks a rate from too few matches as not meaningful", () => {
    const h = viewHtml(answer({ units: [row({ n: 12, wins: 9, enough: false, verdict: "unclear" })] }), names, ui);
    expect(h).toContain("noch nicht aussagekräftig");
    expect(h).toContain("bl-iv un");
    expect(h).toContain("Noch kein Urteil möglich");
  });

  it("shows the quota of a faction only with enough matches, and with their number", () => {
    const fac = (over: object) => viewHtml(answer({ factions: [{ key: "aegis", games: 4, pickRate: 0.5, mirrors: 0, n: 4, wins: 1, rate: 0.25, lo: 0.05, hi: 0.7, enough: false, verdict: "unclear", ...over }] }), names, ui);
    expect(fac({})).not.toContain("(25");
    expect(fac({ n: 80, enough: true })).toContain("80 Partien)");
  });

  it("shows Tauziehen against the share the players win anyway, without factions and research", async () => {
    // @ts-ignore
    const { TUG_TIER, TUG } = await import("../public/tug-cards.js");
    const keys = [...Object.keys(TUG_TIER), ...Object.keys(TUG.forts)];
    expect(keys.filter((k) => !names.card[k])).toEqual([]);
    expect(["worker", "workerup", "tier2", "tier3", "tier4"].filter((k) => !BUILD[k as keyof typeof BUILD])).toEqual([]);
    expect(POWER).toHaveProperty("trench");
    const h = viewHtml(answer({ filters: { mode: "tug" }, baseline: 0.62 }), names, ui);
    expect(h).toContain("ganze Spanne über 62 %");
    expect(h).not.toContain("50 %");
    expect(h).not.toContain('data-tab="faction"');
    expect(h).not.toContain('data-tab="research"');
    expect(h).toContain("Brandgraben");
    // most matches won: the scale opens to 100 % and no end label sits under the line
    const high = viewHtml(answer({ filters: { mode: "tug" }, baseline: 1 }), names, ui);
    expect(high).toContain("<span>0 %</span><b>100 %</b><span></span>");
    expect(viewHtml(answer(), names, ui)).toContain("<span>20 %</span><b>50 %</b><span>80 %</span>");
  });

  it("explains the empty state and marks demo data", () => {
    const empty = viewHtml(answer({ matches: 0, versions: [], units: [] }), names, ui);
    expect(empty).toContain("Die Auswertung zählt neu");
    expect(empty).not.toContain("BEISPIELDATEN");
    expect(viewHtml(answer({ demo: true }), names, ui)).toContain("BEISPIELDATEN");
    expect(viewHtml(answer({ matches: 0, units: [] }), names, ui)).toContain("Keine Partie passt");
  });

  it("warns when versions are mixed, not when one version is left", () => {
    const d = answer({ versions: [{ ver: 754, matches: 1 }, { ver: 753, matches: 99 }] });
    expect(viewHtml(d, names, ui)).toContain("V753 bis V754");
    expect(viewHtml(d, names, { ...ui, verFrom: 754 })).not.toContain("Versionen gemischt");
  });

  it("builds the request: all versions by default, a chosen one as verFrom", () => {
    const s = { mode: "alt", verFrom: 0, days: 30, skill: "all", kind: ["ranked", "normal", "link"], minN: 50, demo: false };
    expect(queryOf(s)).toBe("mode=alt&skill=all&minN=50&kind=ranked%2Cnormal%2Clink&days=30");
    expect(queryOf({ ...s, verFrom: 753, days: 0, demo: true })).toContain("verFrom=753&demo=1");
  });

  it("names what was left out and what the window cuts off", () => {
    const h = viewHtml(answer({ truncated: true, excluded: { aborted: 0, unrated: 0, disputed: 0, short: 4, unconfirmed: 2 } }), names, ui);
    expect(h).toContain("4 zu kurz (unter 2 min), 2 unbestätigt");
    expect(h).toContain("neuesten 5.000 Partien je Modus");
    expect(viewHtml(answer({ filters: { all: true } }), names, ui)).toContain("zu kurze und unbestätigte mitgezählt");
    const s = { mode: "alt", verFrom: 0, days: 0, skill: "all", kind: ["link"], minN: 50, all: true, demo: false };
    expect(queryOf(s)).toContain("all=1");
  });

  it("sorts the conspicuous rows first", () => {
    const list = [row({ key: "gl", verdict: "unclear", enough: false }), row({ key: "snp", verdict: "even" }), row({ key: "kol", verdict: "weak", lo: 0.2, hi: 0.3 }), row({ key: "ak" })].map((x) => ({ ...x, type: "unit" }));
    expect(sortItems(list, "auto", names).map((x: { key: string }) => x.key)).toEqual(["kol", "ak", "snp", "gl"]);
  });
});

// The buildings in the wiki, the show room and the info window (Bene 27.12.2026): words and numbers for every faction and level.
import { describe, expect, it } from "vitest";
import { isSite, SITE_KEYS, siteLevels, sitesOf, siteSwitch, siteText, townAsset, TOWN_SITES } from "../public/site-info.js";
import { BOONS } from "../public/boons.js";
import { ASSETS } from "../public/map-assets.js";
import { stageable } from "../public/unit-stage.js";
import { stratInfo } from "../public/tactic-bar.js";
import { oilCostOf, RT } from "../public/rt.js";

describe("the buildings in words", () => {
  it("every building of every faction, every level, both languages: no gap", () => {
    for (const f of ["aegis", "cartel", "krasny", "freedom"]) for (const k of [...sitesOf(f), "bun", "hospital", "bazaar"]) for (let lv = 1; lv <= siteLevels(k, f); lv++) for (const l of ["de", "en"]) {
      const x = siteText(k, f, l, lv); expect(JSON.stringify(x), `${k} ${f} ${lv}`).not.toMatch(/undefined|NaN|null/); expect(x.name.length).toBeGreaterThan(2); expect(x.what.length).toBeGreaterThan(10);
    }
  });
  it("shows the prices of the rules and only the buildings a faction can build", () => {
    expect(siteText("oil", "krasny", "de", 2).price).toBe(oilCostOf("krasny", true)[1]); expect(siteText("fact", "aegis", "de", 1).price).toBe(RT.buildCost.fact); expect(siteText("fact", "cartel", "de", 1).price).toBe(RT.buildCostCheap);
    expect(sitesOf("cartel")).toContain("meth"); expect(sitesOf("aegis")).not.toContain("meth"); expect(sitesOf("aegis")).toContain("chip"); expect(sitesOf("krasny")).not.toContain("chip");
    expect(siteLevels("oil", "krasny")).toBe(7); expect(siteSwitch("hq", "aegis", 1, "de")).toBe("");
  });
  it("opens every building in the show room", () => { for (const k of SITE_KEYS) { expect(isSite(k)).toBe(true); expect(stageable(k)).toBe(true); } expect(isSite("kol")).toBe(false); });
  it("every building that can be taken has its model, its bonus and the time it takes, in both languages; every bonus house is among them", () => {
    for (const k of Object.keys(BOONS)) if (!(BOONS as any)[k].pick) expect(TOWN_SITES, k).toContain(k); // (pick: what the map editor can give to any building)
    for (const k of TOWN_SITES) for (const l of ["de", "en"]) {
      const x = siteText(k, null, l, 1); expect(ASSETS[townAsset(k)], k).toBeTruthy(); expect(JSON.stringify(x), k).not.toMatch(/undefined|NaN/);
      expect(x.rows.length).toBe(2); expect(x.rows[1][1]).toMatch(/^\d+ s$/);
    }
  });
  it("a strategy shows neither its key nor whether it is active", () => { for (let m = 0; m < 4; m++) expect(stratInfo(m, { kind: "sel", n: 2, mode: m }, "de").html).not.toMatch(/Taste|Aktiv/); });
  it("\"Gilt für\" is a bare number: the selection, else the own units in this strategy", () => { const val = (m, s) => /Gilt für<\/span><b>([^<]*)</.exec(stratInfo(m, s, "de").html)?.[1]; expect(val(2, { kind: "sel", n: 7, mode: 2 })).toBe("7"); expect(val(2, { kind: "next", n: 0, mode: 0, field: [4, undefined, 3] })).toBe("3"); expect(val(4, { kind: "next", n: 0, mode: 0, field: [4] })).toBe("0"); expect(val(2, { kind: "disabled", n: 2, mode: null })).toBe("0"); });
});

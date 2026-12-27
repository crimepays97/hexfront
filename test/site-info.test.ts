// The buildings in the wiki, the show room and the info window (Bene 27.12.2026): words and numbers for every faction and level.
import { describe, expect, it } from "vitest";
import { isSite, SITE_KEYS, siteLevels, sitesOf, siteSwitch, siteText } from "../public/site-info.js";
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
  it("a strategy shows neither its key nor whether it is active", () => { for (let m = 0; m < 4; m++) expect(stratInfo(m, { kind: "sel", n: 2, mode: m }, "de").html).not.toMatch(/Taste|Aktiv/); });
});

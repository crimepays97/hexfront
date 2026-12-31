// A click on a research card fills the whole column with its details: text, unit model, values and price (Bene 23.12.2026, V662).
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
// @ts-ignore plain JS modules
import { researchTree, researchClick } from "../public/research-view.js";
// @ts-ignore
import { RESEARCH_SHOWS, changedValues, shownEntry } from "../public/research-detail.js";
// @ts-ignore
import { nodesOf } from "../public/research-tree.js";
// @ts-ignore
import { UNIT_CARDS, FORT_CARDS, unitOpen, fortOpen } from "../public/rt-cards.js";

const FACTIONS = ["aegis", "cartel", "krasny", "freedom"];
const nodes = (f: string) => nodesOf(f).filter((n: any) => !n.hide);
const ctx = (faction: string, extra = {}) => ({ lang: "de", faction, research: {}, study: {}, money: 9e7, live: true, ...extra });

describe("detail view of a research", () => {
  it("knows for every research what it changes, with a picture", () => {
    for (const f of FACTIONS) for (const n of nodes(f)) {
      expect(RESEARCH_SHOWS[n.k]?.length, `${f} ${n.k}`).toBeGreaterThan(0);
      for (const e of RESEARCH_SHOWS[n.k]) {
        if (!e.startsWith("b:")) expect(FORT_CARDS.includes(e) ? fortOpen(e, f) : unitOpen(e, f), `${f} ${n.k} ${e}`).toBe(true);
        expect(existsSync(`public${shownEntry(e, f, "de").pic}`), `${f} ${n.k} ${e}`).toBe(true);
      }
    }
  });
  it("lists every unit whose numbers the research changes", () => {
    for (const f of FACTIONS) for (const n of nodes(f)) {
      const changed = [...UNIT_CARDS.filter((u: string) => unitOpen(u, f)), ...FORT_CARDS.filter((u: string) => fortOpen(u, f))].filter((u: string) => changedValues(n.k, u, f, {}, "de").length);
      for (const u of changed) expect(RESEARCH_SHOWS[n.k], `${f} ${n.k} changes ${u}`).toContain(u);
    }
  });
  it("opens on a click, in the column or over the two cards of the decision", () => {
    expect(researchClick(ctx("freedom"), "open:drill")).toEqual({ type: "open", key: "drill" });
    for (const f of FACTIONS) for (const n of nodes(f)) {
      const html = researchTree(ctx(f, { open: n.k }));
      expect(html, `${f} ${n.k}`).toContain(`data-d="${n.k}"`);
      expect(html.includes("rv-d-fork"), `${f} ${n.k}`).toBe(!!n.fork);
      expect(html).toContain(`data-act="res:${n.k}"`);
    }
  });
  it("shows the values before and after, and cannot research in the wiki", () => {
    const open = ctx("freedom", { open: "schule", unit: "gue" }); // the guerrilla package: sniper school, cavalry, tactical training
    expect(researchTree(open)).toContain("6,9 km/h → 7,6 km/h");
    const wiki = researchTree({ ...open, live: false });
    expect(wiki).toContain("550.000 $");
    expect(wiki).not.toContain("rv-buy");
  });
  it("calls the tiers I and II and gives no hints on operation", () => {
    for (const f of FACTIONS) {
      const html = researchTree(ctx(f));
      expect(html).toContain("Stufe I</b>");
      expect(html).toContain("Stufe II");
      expect(html).not.toContain("Stufe III");
      expect(html).not.toMatch(/Rot umrahmt|Pfeiltasten/);
    }
  });
});

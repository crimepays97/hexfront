import { describe, expect, it } from "vitest";
// @ts-ignore tab modules are plain JS without declarations
import { techTab } from "../public/tab-tech.js";
// @ts-ignore
import { buildTab, selectBuildCat } from "../public/tab-build.js";
// @ts-ignore
import { researchTab } from "../public/tab-research.js";
// @ts-ignore
import { TEXT } from "../public/base.js";

const ctx = (o: Record<string, unknown> = {}) => ({ L: TEXT.de, lang: "de", base: [], field: [], sup: 0, dep: true, sel: null, strike: null, lv: {}, mods: [], stock: {}, factory: null, eco: null, ...o });

describe("menu tabs (M7, M8, M9)", () => {
  it("TECHNIK: short card shows crew extra and shortfall; strike card shows its numbers (M7)", () => {
    const h = techTab(ctx());
    const kol = h.split("<button").find((b: string) => b.includes('data-veh="kol"')) as string;
    expect(kol).toContain("+3 Sold.");
    expect(kol).toContain("fehlt");
    const strike = h.split("<button").find((b: string) => b.includes('data-kit="strike"')) as string;
    expect(strike).toContain("16 × 300");
    expect(strike).toContain("Radius 200");
  });
  it("TECHNIK: parking chip carries the name, open crew says 'besetzen' (M7)", () => {
    const h = techTab(ctx({ base: [{ t: "mg", at: "base", id: 5, hp: 1 }] }));
    expect(h).toContain("tt-pn");
    expect(h).toContain("besetzen");
    expect(h).toContain("Rekruten");
  });
  it("FORSCHUNG: real values and both prices (M8)", () => {
    const h = researchTab(ctx({ sup: 5_000_000, lv: { kol: 1 } }));
    expect(h).toContain("700 → 945");
    expect(h).toContain("60 → 81");
    expect(h).toContain("1 Mio");
  });
  it("GEBAEUDE: economy card stays buyable with the red 'ohne Wirkung' hint (M9, E1)", () => {
    selectBuildCat("fac:eco");
    const h = buildTab(ctx({ sup: 5_000_000, lang: "de" }));
    selectBuildCat("fac:factory");
    const card = h.split("<button").find((b: string) => b.includes('{"type":"eco"}')) as string;
    expect(card).toContain("ohne Wirkung");
    expect(card).toContain("b-nofx");
    expect(card.split(">")[0]).not.toContain("disabled");
  });
  it("GEBAEUDE: factory built: effects from the rules, upgrade text, no old 10 % (M9)", () => {
    const h = buildTab(ctx({ sup: 5_000_000, factory: { level: 1, made: 0 } }));
    expect(h).toContain("Reichweite +25 %");
    expect(h).toContain("+33 %");
    expect(h).toContain("50 % statt 20 %");
    expect(h).toContain("Stufe 2: 60 Waffen/Rd.");
    expect(h).toContain("→ Lager");
    expect(TEXT.de.mod.ap[1]).not.toContain("10 %");
  });
  it("GEBAEUDE: no income block (M3)", () => {
    expect(buildTab(ctx({ nextIncome: 1_475_000 }))).not.toContain("b-inc");
  });
});

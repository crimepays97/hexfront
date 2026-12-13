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

describe("workers in the tab WIRTSCHAFT (U6, K5)", () => {
  it("the worker card is on the overview with its own quantity; no barracks jump any more (K5, E2)", () => {
    selectBuildCat("fac:eco");
    const h = buildTab(ctx({ sup: 5_000_000, lang: "de", workers: 2, qty: 5 }));
    selectBuildCat("fac:factory");
    expect(h).toContain('"type":"hire","n":5');
    expect(h).toContain("1 · ARBEITER");
    expect(h).toContain("2 · FABRIK");
    expect(h).toContain("3 · WIRTSCHAFTSGEBÄUDE");
    expect(h).toContain("2/50");
    expect(h).toContain("500.000"); // 5 x 100.000, the server price
    expect(h).not.toContain("data-goto");
    expect(h).not.toContain("Kaserne");
    expect(h).toContain('data-qty="10"');
    expect(h).not.toContain('data-qty="30"');
  });
});

describe("menu tabs (M7, M8, M9)", () => {
  it("TECHNIK: a vehicle without free recruits is locked and says how many are missing; strike card shows its numbers (R3)", () => {
    const h = techTab(ctx({ sup: 5_000_000 }));
    const kol = h.split("<button").find((b: string) => b.includes('data-veh="kol"')) as string;
    expect(kol).toContain("disabled");
    expect(kol).toContain("3 Rekruten fehlen");
    expect(kol).not.toContain("crew\":true");
    expect(kol).not.toContain("+3 Sold.");
    expect(kol).not.toContain("mitgekauft");
    const crewed = techTab(ctx({ sup: 5_000_000, base: [1, 2, 3].map((i) => ({ t: "sol", at: "base", id: i })) }));
    const ok = crewed.split("<button").find((b: string) => b.includes('data-veh="kol"')) as string;
    expect(ok).not.toContain("disabled");
    expect(ok).toContain("500.000");
    expect(ok).toContain('"type":"buy","t":"kol"');
    const strike = h.split("<button").find((b: string) => b.includes('data-kit="strike"')) as string;
    expect(strike).toContain("12 × 300");
    expect(strike).toContain("Radius 130");
  });
  it("TECHNIK: parking chip carries the name, open crew says 'bemannen' (M7)", () => {
    const h = techTab(ctx({ base: [{ t: "mg", at: "base", id: 5, hp: 1 }] }));
    expect(h).toContain("tt-pn");
    expect(h).toContain("bemannen");
    expect(h).toContain("Rekruten");
  });
  it("FORSCHUNG: real values and both prices (M8)", () => {
    const h = researchTab(ctx({ sup: 5_000_000, lv: { kol: 1 } }));
    expect(h).toContain("700 → 945");
    expect(h).toContain("60 → 81");
    expect(h).toContain("1 Mio");
  });
  it("GEBAEUDE: economy card is visible but locked with 'kommt später' (K5, E3); the server action stays", () => {
    selectBuildCat("fac:eco");
    const h = buildTab(ctx({ sup: 5_000_000, lang: "de" }));
    selectBuildCat("fac:factory");
    const card = h.split("<button").find((b: string) => b.includes('{"type":"eco"}')) as string;
    expect(card).toContain("kommt später");
    expect(card).toContain("ohne Wirkung");
    expect(card.split(">")[0]).toContain("disabled");
  });
  it("GEBAEUDE: factory built: effects from the rules, upgrade text, no old 10 % (M9)", () => {
    const h = buildTab(ctx({ sup: 5_000_000, factory: { level: 1, made: 0 } }));
    expect(h).toContain("Reichweite +25 %");
    expect(h).toContain("+33 %");
    expect(h).toContain("50 % statt 20 %");
    expect(h).toContain("Stufe 2: 60 Waffen/Rd.");
    expect(h).toContain("→ Waffenlager");
    expect(TEXT.de.mod.ap[1]).not.toContain("10 %");
  });
  it("GEBAEUDE: no income block (M3)", () => {
    expect(buildTab(ctx({ nextIncome: 1_475_000 }))).not.toContain("b-inc");
  });
});

describe("hologram and texts (R4, R5)", () => {
  // @ts-ignore
  const load = () => import("../public/base.js");
  it("a yard soldier has no weapon swap buttons, a parked vehicle no man button (one way each)", async () => {
    const { unitInfo } = await load();
    const sol = { id: 1, t: "sol", at: "base", w: "ak", hp: 1 };
    const veh = { id: 2, t: "kol", at: "base", hp: 1, crew: [] };
    const c = ctx({ base: [sol, veh, { id: 3, t: "sol", at: "base", hp: 1 }], stock: { pzf: 2 } });
    const o = { lv: 1, yard: true, name: "" };
    const [, a1] = unitInfo(c, sol, o);
    expect(a1).not.toContain('"type":"arm"');
    expect(a1).toContain('"type":"disarm"');
    const [, a2] = unitInfo(c, veh, o);
    expect(a2).not.toContain('"type":"man"');
    expect(a2).toContain('"type":"sell"');
  });
  it("GEBÄUDE explains where finished weapons go; no old buy-along texts anywhere", () => {
    const h = buildTab(ctx({ sup: 5_000_000, factory: { level: 1, made: 0 } }));
    expect(h).toContain("Ausgeben: SOLDATEN (2)");
    for (const t of [TEXT.de.help, TEXT.en.help, TEXT.de.crew, TEXT.en.crew]) expect(t).not.toMatch(/mitgekauft|bought with it|bought along/);
  });
});

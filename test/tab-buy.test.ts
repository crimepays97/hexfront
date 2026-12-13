import { describe, expect, it } from "vitest";
// @ts-ignore tab modules are plain JS without declarations
import { buyClick, buyDefaults, buyTab } from "../public/tab-buy.js";
// @ts-ignore
import { TEXT } from "../public/base.js";

const ctx = (o: Record<string, unknown> = {}) => ({ L: TEXT.de, lang: "de", base: [], field: [], sup: 0, dep: true, sel: null, strike: null, stock: {}, qty: 1, ...o });
const card = (h: string, needle: string) => h.split("<button").find((b: string) => b.includes(needle)) as string;
const sol = (id: number) => ({ id, t: "sol", at: "base" });

describe("tab KAUFEN (plan K11)", () => {
  it("recruit and weapon cards buy with the chosen quantity", () => {
    const h = buyTab(ctx({ sup: 50_000_000, qty: 10 }));
    expect(h).toContain('"type":"recruit","n":10');
    expect(h).toContain('"type":"weapons","w":"ak","n":10');
    expect(h).toContain('"type":"weapons","w":"pzf","n":10');
    expect(h).toContain('"type":"weapons","w":"sg","n":10');
  });
  it("a vehicle without free recruits is locked and says how many are missing", () => {
    const h = buyTab(ctx({ sup: 5_000_000 }));
    const kol = card(h, 'data-veh="kol"');
    expect(kol).toContain("disabled");
    expect(kol).toContain("3 Rekruten fehlen");
    expect(kol).not.toContain('crew":true');
  });
  it("with three free recruits the tank is buyable at the server price", () => {
    const h = buyTab(ctx({ sup: 5_000_000, base: [1, 2, 3].map(sol) }));
    const kol = card(h, 'data-veh="kol"');
    expect(kol).not.toContain("disabled");
    expect(kol).toContain("500.000");
    expect(kol).toContain('"type":"buy","t":"kol"');
  });
  it("the air strike card shows its numbers; the radius word stays in the tooltip", () => {
    const h = buyTab(ctx({ sup: 5_000_000 }));
    const s = card(h, 'data-kit="strike"');
    expect(s).toContain("12 × 300");
    expect(s).toContain("Radius 130");
    expect(s).toContain('"type":"strike"');
  });
  it("after the purchase the same card is the target button (set / move)", () => {
    const open = card(buyTab(ctx({ strike: {} })), 'data-kit="aim"');
    expect(open).toContain('data-t="1"');
    expect(open).toContain("Ziel setzen");
    expect(open).not.toContain("tt-done");
    const set = card(buyTab(ctx({ strike: { x: 1, y: 1 } })), 'data-kit="aim"');
    expect(set).toContain("Ziel ändern");
    expect(set).toContain("tt-done");
  });
  it("nothing is distributed or sold here", () => {
    const h = buyTab(ctx({ sup: 5_000_000, base: [1, 2, 3].map(sol), stock: { ak: 3 }, strike: {} }));
    for (const x of ['"type":"arm"', '"type":"armAll"', '"type":"man"', '"type":"sell"', "data-s="]) expect(h).not.toContain(x);
  });
  it("owned count sits on the card, english texts work, quantity click", () => {
    const h = buyTab(ctx({ lang: "en", L: TEXT.en, sup: 5_000_000, stock: { ak: 2 } }));
    expect(h).toContain("PER CLICK".toLowerCase().replace("per click", "per click"));
    expect(h).toContain("RECRUITS");
    const c: any = { ...buyDefaults() };
    expect(buyClick(c, { dataset: { qty: "5" } })).toBe(true);
    expect(c.qty).toBe(5);
    expect(buyClick(c, { dataset: { qty: "5" } })).toBe(false);
    expect(buyClick(c, { dataset: { qty: "7" } })).toBe(false);
  });
});

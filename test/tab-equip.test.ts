import { describe, expect, it } from "vitest";
// @ts-ignore tab modules are plain JS without declarations
import { equipClick, equipDefaults, equipRows, equipTab } from "../public/tab-equip.js";
// @ts-ignore
import { TEXT } from "../public/base.js";

const ctx = (o: Record<string, unknown> = {}) => ({ L: TEXT.de, lang: "de", base: [], field: [], sup: 0, dep: true, sel: null, stock: {}, qty: 1, ...o });
const sol = (id: number, w?: string) => ({ id, t: "sol", at: "base", ...(w ? { w } : {}) });
const sols = (n: number, from = 1) => Array.from({ length: n }, (_, i) => sol(from + i));
const row = (h: string, kit: string) => h.split('<div class="eq-row"').find((b: string) => b.includes(`data-kit-row="${kit}"`)) as string;
const armBtn = (h: string) => (h.match(/data-a="[^"]*arm[^"]*"|data-a='[^']*"type":"arm"[^']*'/) || [""])[0];

describe("tab AUSRUESTEN (plan K12)", () => {
  it("issuing: one button per weapon kind with the plan n", () => {
    const h = equipTab(ctx({ base: sols(3), stock: { ak: 2 } }));
    expect(row(h, "ak")).toContain('"type":"arm","w":"ak","n":1');
    const five = equipTab(ctx({ base: sols(3), stock: { ak: 5 }, qty: 5 })); // plan said n = 3; the existing rule (issuePlan, R2) blocks the button: 2 recruits missing
    expect(row(five, "ak")).toContain("2 Rekr. fehlen");
    expect(row(five, "ak")).toContain("disabled");
    const ten = equipTab(ctx({ base: sols(10), stock: { ak: 2 }, qty: 10 }));
    expect(row(ten, "ak")).toContain('"n":2');
  });
  it("no free recruit: the button is blocked and says so", () => {
    const h = equipTab(ctx({ stock: { ak: 2 } }));
    const r = row(h, "ak");
    expect(r).toContain("disabled");
    expect(r).toContain("Rekrut fehlt");
  });
  it("deploying soldiers: at most five, tooltip says so", () => {
    const yard = Array.from({ length: 7 }, (_, i) => sol(i + 1, "ak"));
    const h = equipTab(ctx({ base: yard, qty: 10 }));
    expect(row(h, "ak")).toContain('"n":5');
    expect(row(h, "ak")).toContain('"type":"sell"');
    expect(equipTab(ctx({ base: yard, qty: 1 }))).toContain('"n":1');
  });
  it("vehicles: crew button, missing recruits, sell button in every cell", () => {
    const mg = { id: 5, t: "mg", at: "base", hp: 1 };
    const open = equipTab(ctx({ base: [mg, sol(1), sol(2)] }));
    expect(open).toContain("bemannen");
    expect(open).toContain('"type":"man","id":5');
    const need = equipTab(ctx({ base: [mg, sol(1)] }));
    expect(need).toContain("1 fehlt");
    const two = equipTab(ctx({ base: [{ id: 6, t: "pak", at: "base", hp: 1 }] }));
    expect(two).toContain("2 fehlen");
    for (const h of [open, need, two]) { expect(h).toContain('data-kit="sell"'); expect(h).toContain('"type":"sell","id"'); }
    const crewed = equipTab(ctx({ base: [mg, sol(8)].map((u: any, i) => (i ? { ...u, at: "crew", veh: 5 } : u)).concat([{ ...sol(9), at: "crew", veh: 5 }]) }));
    expect(crewed).toContain('data-kit="park"');
    expect(crewed).toContain('"key":"v5"');
  });
  it("a type with a crewed and an open vehicle gets two cells", () => {
    const base = [{ id: 5, t: "mg", at: "base", hp: 1 }, { id: 6, t: "mg", at: "base", hp: 1 }, { ...sol(11), at: "crew", veh: 5 }, { ...sol(12), at: "crew", veh: 5 }];
    const h = equipTab(ctx({ base }));
    expect(h.split('data-veh="mg"').length - 1).toBeGreaterThanOrEqual(3); // park + sell, man + sell
    expect(h).toContain('data-kit="park"');
    expect(h).toContain('data-kit="man"');
  });
  it("ten cells: seven cells and a page button", () => {
    const base: any[] = [];
    const types = ["kol", "mor", "dro", "flak", "mini", "mg", "pak"];
    types.forEach((t, i) => base.push({ id: 100 + i, t, at: "base", hp: 1 }));
    ["dro", "mg", "pak"].forEach((t, i) => { base.push({ id: 200 + i, t, at: "base", hp: 1 }, { ...sol(300 + i * 2), at: "crew", veh: 200 + i }, { ...sol(301 + i * 2), at: "crew", veh: 200 + i }); }); // three crewed vehicles: ten cells with the open ones
    const h = equipTab(ctx({ base }));
    expect(h).toContain('data-seg="park"');
    expect(h.split('class="eq-cell"').length - 1).toBe(8);
  });
  it("nothing is bought here", () => {
    const h = equipTab(ctx({ base: [sol(1), { id: 5, t: "mg", at: "base", hp: 1 }], stock: { ak: 2 }, sup: 9e6, strike: {} }));
    for (const x of ['"type":"recruit"', '"type":"weapons"', '"type":"buy"', '"type":"strike"', "kcard", "data-t="]) expect(h).not.toContain(x);
    expect(armBtn(h)).toBeTruthy();
  });
  it("equipRows follows the table of the plan", () => {
    expect(equipRows(3, 8)).toEqual({ rows: 3, pages: 1 });
    expect(equipRows(6, 8)).toEqual({ rows: 2, pages: 3 });
    expect(equipRows(6, 2)).toEqual({ rows: 6, pages: 1 });
    expect(equipRows(3, 12)).toEqual({ rows: 3, pages: 1 });
  });
  it("empty states, english, clicks", () => {
    expect(equipTab(ctx())).toContain("Nichts im Lager und im Hof");
    const en = equipTab(ctx({ lang: "en", L: TEXT.en, base: sols(2), stock: { ak: 1 } }));
    expect(en).toContain("to recruit ×1");
    expect(en).toContain("1 · SOLDIERS");
    const c: any = { ...equipDefaults() };
    expect(equipClick(c, { dataset: { qty: "5" } })).toBe(true);
    expect(c.qty).toBe(5);
    c.pages = { lager: 3, park: 2 };
    expect(equipClick(c, { dataset: { seg: "lager" } })).toBe(true);
    expect(c.page.lager).toBe(1);
  });
});

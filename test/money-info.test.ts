// @ts-nocheck
import { describe, expect, it } from "vitest";
import { createRt, gnssPrice, oilDemand, oilRate, rate, RT, rtApply, startOf } from "../public/rt.js";
import { earnedOf, payIn, spentOf } from "../public/ledger.js";
import { fieldInfo, incomeParts, moneyInfo, oilInfo, oilParts } from "../public/money-info.js";

const match = (f) => createRt(3, { factions: [f, "aegis"], probe: true, alt: true });
const sum = (l) => l.reduce((a, x) => a + x.v, 0);
describe("money and oil in the info window (Bene 27.12.2026)", () => {
  for (const f of ["aegis", "krasny", "cartel", "freedom"]) it(`the parts add up to the income in the panel: ${f}`, () => {
    const b = match(f);
    expect(sum(incomeParts(b, 0))).toBeCloseTo(rate(b, 0), 6);
    b.workers[0] = 14; b.bonusOf = [true, false]; b.gnss[0] = true; b.oilLv[0] = 3; b.hz.n = [70, 10]; b.hz.boss = [f === "cartel", false];
    b.research = b.research.map((r, i) => (i ? r : { ...r, stim: true, schmier: true, gazprom: true, konto: true, opec: true }));
    if (f === "cartel") { b.meth[0] = true; b.methLv[0] = 2; }
    expect(sum(incomeParts(b, 0))).toBeCloseTo(rate(b, 0) - gnssPrice(b, 0), 6);
    const o = oilParts(b, 0); expect(o.made + o.post).toBeCloseTo(oilRate(b, 0), 6); expect(sum(o.by)).toBeCloseTo(oilDemand(b, 0), 6);
    for (const l of ["de", "en"]) for (const w of [moneyInfo, oilInfo]) expect(w(b, 0, l).sheet).not.toMatch(/undefined|NaN/);
    expect(moneyInfo(b, 0, "de").sheet).not.toMatch(/Öl |Förderung/); expect(oilInfo(b, 0, "de").sheet).toContain("Stufe 3 / "); expect(oilInfo(b, 0, "de").sheet).not.toMatch(/\$/);
  });
  it("sold microchips and gifts are earned, not a smaller spending", () => {
    const b = match("aegis"); b.chips[0] = 10;
    expect(rtApply(b, 0, { type: "sell", res: "chips", n: 10 })).toBe(null);
    payIn(b, 0, 5000);
    expect(earnedOf(b, 0)).toBe(10 * RT.chipPrice + 5000);
    expect(spentOf(b, 0, startOf(b))).toBe(0);
    b.money[0] -= 700; expect(spentOf(b, 0, startOf(b))).toBe(700);
  });
  it("the minimap window counts own units, both sides' houses and what was spawned", () => {
    const b = match("aegis"); b.hz.n = [70, 12]; b.st.spawned[0] = { ak: 20, kol: 3 };
    for (const [i, c] of ["ak", "ak", "kol"].entries()) b.units.push({ ...b.units[0], id: 900 + i, t: c === "ak" ? "sol" : c, w: c, card: c, team: 0, own: undefined, born: 1, dead: false, home: false });
    b.units.push({ ...b.units[0], id: 950, t: "kol", card: "kol", team: 1, own: undefined, born: 1, dead: false, home: false }); // the enemy's tank is no part of it
    const txt = fieldInfo(b, 0, "de").sheet.replace(/<[^>]+>/g, "|").replace(/\|+/g, "|");
    expect(txt).toContain("Punkte auf dem Feld|7 / 100|Einheiten|3"); expect(txt).toContain("Von dir gehalten|70"); expect(txt).toContain("Vom Gegner gehalten|12"); expect(txt).toContain("Einheiten gespawnt|23");
    expect(txt).toContain(`Frei|${b.hz.ids.length - 82}`);
  });
});

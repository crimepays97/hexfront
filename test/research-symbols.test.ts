// The research cards show the unit and symbols instead of text (Bene 23.12.2026: Nunca Voltar, V659 to V663; every faction since V672).
import { describe, expect, it } from "vitest";
// @ts-ignore plain JS modules
import { researchTree, symbolStats, SYMBOL_CARDS } from "../public/research-view.js";
import { existsSync } from "node:fs";
// @ts-ignore
import { nodesOf } from "../public/research-tree.js";

const FACS = ["aegis", "cartel", "krasny", "freedom"];
const html = (lang: string, faction = "freedom") => researchTree({ lang, faction, research: {}, study: {}, money: 9e6, live: true });

describe("research cards with symbols", () => {
  it("takes its numbers from the values of the game", () => {
    expect(symbolStats("schule", "rsn")).toEqual([["range", "+2,9 m", "35,3 m", "38,2 m"], ["dmg", "+20 %", 50, 60]]);
    expect(symbolStats("kav", "gur")).toEqual([["hp", "+60", 300, 360], ["speed", "+10 %", "12,8 km/h", "14,1 km/h"]]);
    expect(symbolStats("drill", "gue")).toEqual([["speed", "+10 %", "6,9 km/h", "7,6 km/h"], ["rate", "+15 %", 2.5, 2.9]]);
  });
  it("takes the numbers of the researches that change no soldier from the game too", () => {
    const short = (k: string) => symbolStats(k, SYMBOL_CARDS[k]).map((r: any) => [r[0], r[1], r[2], r[3]]);
    expect(short("recruit")).toEqual([["money", "−15 %", "100 %", "85 %"], ["scrap", "−15 %", "100 %", "85 %"]]);
    expect(short("recycling")).toEqual([["scrap", "+0,1/s", "0,1/s", "0,2/s"], ["veh", "+25 %", "100 %", "125 %"]]);
    expect(short("stuetz")).toEqual([["hp", "+300", 100, 400], ["speed", "+50 %", "1,5 m", "2,2 m"]]);
    expect(short("spreng")).toEqual([["dmg", "300", null, 300], ["splash", "2,9 m", null, "2,9 m"]]);
  });
  it("shows the unit and the symbols, the words only in the hover window", () => {
    const de = html("de");
    for (const f of FACS) for (const nd of nodesOf(f).filter((x: any) => !x.fork && !x.hide)) {
      expect(SYMBOL_CARDS[nd.k], `${f} ${nd.k}`).toBeTruthy();
      expect(existsSync(`public/img/card/${SYMBOL_CARDS[nd.k]}.webp`)).toBe(true);
    }
    const card = de.slice(de.indexOf('data-k="schule"'), de.indexOf("</button>", de.indexOf('data-k="schule"')));
    expect(card).not.toContain("rv-what");
    expect(card.slice(0, card.indexOf('class="rv-more"'))).not.toContain(">Reichweite<");
    expect(card.slice(card.indexOf('class="rv-more"'))).toContain("35,3 m → 38,2 m");
    expect(html("en")).toContain("35.3 m → 38.2 m");
  });
  it("leaves the two cards of the decision with their words", () => {
    for (const f of FACS) {
      expect((html("de", f).match(/rv-symc/g) || []).length, f).toBe(nodesOf(f).filter((x: any) => !x.fork && !x.hide).length);
      expect(html("de", f)).toContain("rv-what");
    }
  });
  it("reads the numbers of the other three trees from the game", () => {
    const short = (k: string) => symbolStats(k, SYMBOL_CARDS[k]).map((r: any) => [r[0], r[1]]);
    const want: Record<string, string[][]> = {
      fabrik: [["chips", "+30 %"]], liefer: [["chips", "−15 %"]], lazarett: [["heal", "+10/s"], ["range", "+2,9 m"]], sanis: [["heal", "+3/s"], ["cd", "5 s"]], combat: [["range", "+2,9 m"], ["speed", "+1,1 km/h"]], javblock: [["range", "+4,4 m"], ["dmg", "+25 %"]],
      schmier: [["house", "+60/s"], ["cap", "3.000/s"]], erpresserring: [["money", "+100/s"]], konto: [["money", "+0,15 %"], ["cap", "2.000/s"]], fracht: [["money", "+50 %"], ["speed", "+1,1 km/h"]], killer: [["dmg", "+20 %"], ["range", "+2,9 m"]], diy: [["rate", "+20 %"]], westen: [["hp", "+30 %"]], kuh: [["hp", "+35 %"], ["hp", "+25 %"]],
      opec: [["oil", "+50 %"]], napalm: [["dmg", "+25 %"]], thermo: [["splash", "+0,9 m"]], wehr: [["men", "+1"]], speznas: [["rate", "+33 %"], ["reload", "−1 s"]],
    };
    for (const [k, rows] of Object.entries(want)) expect(short(k), k).toEqual(rows);
  });
  it("gives every faction its own pictures behind the columns and on the two big cards", () => {
    for (const f of FACS) {
      const h = html("de", f), pics = [...h.matchAll(/url\((\/textures\/research\/[^)]+)\)/g)].map((m) => m[1]);
      expect(pics.length, f).toBeGreaterThanOrEqual(5);
      for (const p of pics) expect(existsSync(`public${p}`), p).toBe(true);
    }
  });
});

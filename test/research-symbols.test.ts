// The cards of the rebel research tree show the unit and symbols instead of text (Bene 23.12.2026, two cards as a test in V659, all three columns in V663).
import { describe, expect, it } from "vitest";
// @ts-ignore plain JS modules
import { researchTree, symbolStats, SYMBOL_CARDS } from "../public/research-view.js";

const html = (lang: string) => researchTree({ lang, faction: "freedom", research: {}, study: {}, money: 9e6, live: true });

describe("research cards with symbols", () => {
  it("takes its numbers from the values of the game", () => {
    expect(symbolStats("schule", "rsn")).toEqual([["range", "+100", 1200, 1300], ["dmg", "+20 %", 50, 60]]);
    expect(symbolStats("kav", "gur")).toEqual([["hp", "+60", 300, 360], ["speed", "+10 %", 121, 133]]);
    expect(symbolStats("drill", "gue")).toEqual([["speed", "+10 %", 65, 72], ["rate", "+15 %", 2.5, 2.9]]);
  });
  it("takes the numbers of the researches that change no soldier from the game too", () => {
    const short = (k: string) => symbolStats(k, SYMBOL_CARDS[k]).map((r: any) => [r[0], r[1], r[2], r[3]]);
    expect(short("recruit")).toEqual([["money", "−15 %", "100 %", "85 %"], ["scrap", "−15 %", "100 %", "85 %"]]);
    expect(short("recycling")).toEqual([["scrap", "+0,1/s", "0,1/s", "0,2/s"], ["veh", "+25 %", "100 %", "125 %"]]);
    expect(short("stuetz")).toEqual([["hp", "+300", 100, 400], ["speed", "+50 %", 50, 75]]);
    expect(short("spreng")).toEqual([["dmg", "300", null, 300], ["splash", "100", null, 100]]);
  });
  it("shows the unit and the symbols, the words only in the hover window", () => {
    const de = html("de");
    for (const unit of Object.values(SYMBOL_CARDS)) expect(de).toContain(`/img/card/${unit}.webp`);
    const card = de.slice(de.indexOf('data-k="schule"'), de.indexOf("</button>", de.indexOf('data-k="schule"')));
    expect(card).not.toContain("rv-what");
    expect(card.slice(0, card.indexOf('class="rv-more"'))).not.toContain(">Reichweite<");
    expect(card.slice(card.indexOf('class="rv-more"'))).toContain("1.200 → 1.300");
    expect(html("en")).toContain("1,200 → 1,300");
  });
  it("leaves the two cards of the decision with their words", () => {
    expect((html("de").match(/rv-symc/g) || []).length).toBe(7);
    expect(html("de")).toContain("rv-what");
  });
});

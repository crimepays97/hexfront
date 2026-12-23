// The atom bomb: every faction has it, it needs no building and flies once per match (Bene 23.12.2026, V657/V658).
import { describe, expect, it } from "vitest";
// @ts-ignore plain JS modules
import { createRt, nukeBlock, rtApply, rtEntry, rtPreview, rtStep } from "../public/rt.js";
// @ts-ignore no type file
import { tacOpen } from "../public/rt-cards.js";
// @ts-ignore no type file
import { tacbar, fortbarClick } from "../public/fortbar.js";
// @ts-ignore no type file
import { yardCards } from "../public/yard.js";

const make = (f: (string | null)[], tactics?: (string[] | null)[]) => { const b: any = (createRt as any)(3, { houses: false, factions: f, tactics }); b.money = [9e6, 9e6]; return b; };
const wait = (b: any, n: number) => { for (let i = 0; i < n; i++) rtStep(b, []); };
const NUKE = { type: "nuke", x: 6000, y: 2000 };

describe("atom bomb", () => {
  it("launches without any building, for exactly one time", () => {
    const b = make(["aegis", "krasny"]);
    expect(nukeBlock(b, 0)).toBe("");
    expect(rtApply(b, 0, NUKE)).toBeNull();
    wait(b, 200 * 60); // however long it waits, there is no second one
    b.money[0] = 9e6;
    expect(rtApply(b, 0, NUKE)).toBe("used");
    expect(rtApply(b, 1, NUKE)).toBeNull(); // the other side still has its own
  });
  it("is open to every faction", () => {
    const b = make(["cartel", "freedom"]);
    for (const t of [0, 1]) expect(rtApply(b, t, NUKE)).toBeNull();
    expect(["aegis", "krasny", "cartel", "freedom", null].map((f) => tacOpen("nuke", f))).toEqual([true, true, true, true, true]);
  });
  it("there is no missile silo to build any more", () => {
    const b = make(["aegis", "krasny"]), before = b.money[0];
    expect(rtApply(b, 0, { type: "build", key: "silo" })).toBe("bad");
    expect(b.money[0]).toBe(before);
  });
  it("is refused to a side that chose other strikes", () => {
    const b = make(["aegis", "krasny"], [["strike", "emp"], ["nuke", "emp"]]);
    expect(rtApply(b, 0, NUKE)).toBe("tactic");
    expect(rtApply(b, 1, NUKE)).toBeNull();
  });
  it("two launches in one breath: the preview refuses the second and leaves the match alone", () => {
    const b = make(["aegis", "krasny"]);
    const p = rtPreview(b, 0, [NUKE, NUKE]);
    expect(p.nukes.length).toBe(1); expect(b.nukes.length).toBe(0); expect(nukeBlock(b, 0)).toBe("");
    expect(rtEntry(5, 0, NUKE).a).toEqual(NUKE);
  });
  it("the bars show it", () => {
    const c = (o: object) => ({ lang: "de", live: true, money: 9e6, faction: "aegis", oil: 0, oilLv: 0, ...o }), el = { dataset: { card: "nuke" } };
    expect(fortbarClick(c({ nukeNo: "used" }), el)).toBeNull();
    expect(fortbarClick(c({ nukeNo: "" }), el)).toEqual({ type: "fortSel", key: "nuke" });
    expect(tacbar(c({ faction: "cartel" }))).toContain('data-card="nuke"');
    expect(yardCards(c({}))).not.toContain('data-build="silo"');
  });
});

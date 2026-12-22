// The atom bomb belongs to Terra Firma and Krasny Vektor, needs a missile silo (500,000) and works once per match (Bene 22.12.2026, V585).
import { describe, expect, it } from "vitest";
// @ts-ignore plain JS modules
import { createRt, nukeBlock, RT, rtApply, rtEntry, rtPreview, rtStep } from "../public/rt.js";
// @ts-ignore no type file
import { siloOpen, tacOpen } from "../public/rt-cards.js";
// @ts-ignore no type file
import { tacbar, fortbarClick } from "../public/fortbar.js";
// @ts-ignore no type file
import { yardCards } from "../public/yard.js";

const make = (f: (string | null)[], tactics?: (string[] | null)[]) => { const b: any = (createRt as any)(3, { houses: false, factions: f, tactics }); b.money = [9e6, 9e6]; return b; };
const wait = (b: any, n: number) => { for (let i = 0; i < n; i++) rtStep(b, []); };
const NUKE = { type: "nuke", x: 6000, y: 2000 }, BUILD = { type: "build", key: "silo" };

describe("missile silo", () => {
  it("costs 500,000 and opens the bomb only once it stands, for exactly one launch", () => {
    const b = make(["aegis", "krasny"]);
    expect(rtApply(b, 0, NUKE)).toBe("silo");
    const before = b.money[0];
    expect(rtApply(b, 0, BUILD)).toBeNull();
    expect(before - b.money[0]).toBe(500_000);
    expect(rtApply(b, 0, BUILD)).toBe("built");
    expect(rtApply(b, 0, NUKE)).toBe("silo"); // still going up
    wait(b, RT.buildTicks + 1);
    expect(nukeBlock(b, 0)).toBe("");
    expect(rtApply(b, 1, NUKE)).toBe("silo"); // the silo of the other side does not count
    expect(rtApply(b, 0, NUKE)).toBeNull();
    wait(b, 200 * 60); // however long it waits, there is no second one, and no second silo either
    b.money[0] = 9e6;
    expect(rtApply(b, 0, NUKE)).toBe("used");
    expect(rtApply(b, 0, BUILD)).toBe("built");
  });
  it("is refused to La Familia and Nunca Voltar", () => {
    const b = make(["cartel", "freedom"]);
    for (const t of [0, 1]) { expect(rtApply(b, t, BUILD)).toBe("faction"); expect(rtApply(b, t, NUKE)).toBe("faction"); }
    expect(["aegis", "krasny", "cartel", "freedom", null].map((f) => tacOpen("nuke", f))).toEqual([true, true, false, false, true]);
  });
  it("cannot be bought by a side that chose other strikes: it would be of no use", () => {
    const b = make(["aegis", "krasny"], [["strike", "emp"], ["nuke", "emp"]]);
    expect(rtApply(b, 0, BUILD)).toBe("tactic");
    expect(rtApply(b, 1, BUILD)).toBeNull();
    expect(siloOpen("aegis", ["strike", "emp"])).toBe(false);
  });
  it("two launches in one breath: the preview refuses the second and leaves the match alone", () => {
    const b = make(["aegis", "krasny"]); b.silo = [true, false];
    const p = rtPreview(b, 0, [NUKE, NUKE]);
    expect(p.nukes.length).toBe(1); expect(b.nukes.length).toBe(0); expect(nukeBlock(b, 0)).toBe("");
    expect(rtEntry(5, 0, BUILD).a).toEqual(BUILD);
  });
  it("the bars show it", () => {
    const c = (o: object) => ({ lang: "de", live: true, money: 9e6, faction: "aegis", oil: 0, oilLv: 0, ...o }), el = { dataset: { card: "nuke" } };
    expect(tacbar(c({ nukeNo: "silo" }))).toContain("Silo fehlt");
    expect(fortbarClick(c({ nukeNo: "silo" }), el)).toBeNull();
    expect(fortbarClick(c({ nukeNo: "used" }), el)).toBeNull();
    expect(fortbarClick(c({ nukeNo: "" }), el)).toEqual({ type: "fortSel", key: "nuke" });
    expect(tacbar(c({ faction: "cartel" }))).not.toContain('data-card="nuke"');
    expect(yardCards(c({}))).toContain('data-build="silo"');
    expect(yardCards(c({ faction: "freedom" }))).not.toContain('data-build="silo"');
    expect(yardCards(c({ tactics: ["strike", "emp"] }))).not.toContain('data-build="silo"');
  });
});

import { describe, expect, it } from "vitest";
// @ts-ignore browser module
import { createRt } from "../public/rt.js";
// @ts-ignore browser module
import { simUnit, statsFor } from "../public/sim.js";
// @ts-ignore browser module
import { cardStats, cardTip } from "../public/card-tip.js";
// @ts-ignore browser module
import { ALT_RES } from "../public/squad.js";

const dmg = (alt: boolean, w: string) => {
  const b: any = createRt(3, { factions: ["freedom", "aegis"], probe: true, alt });
  return statsFor(b, simUnit(b, { id: b.nid++, t: "sol", w, team: 0, x: 3000, y: 2500 }, 0)).d;
};
describe("damage of the Guerillero (Bene 27.12.2026)", () => {
  it("is 15 a shot in the new Classic, on foot and mounted, and 20 elsewhere", () => {
    for (const w of ["gue", "gur"]) { expect(dmg(true, w)).toBe(15); expect(dmg(false, w)).toBe(20); }
    expect(dmg(true, "ak")).toBe(dmg(false, "ak"));
  });
  it("shows no old number in brackets, only what research changes (Bene 27.12.2026)", () => {
    const row = (res: any) => cardTip("gue", "de", res, "freedom").match(/Schaden pro Schuss<\/span><b[^>]*>(.*?)<\/b>/)[1];
    expect(row(ALT_RES)).toBe("15"); expect(row({})).toBe("20");
    expect(cardTip("gue", "de", { ...ALT_RES, drill: true }, "freedom")).toContain("ct-base");
  });
  it("stands in the wiki and on the card, and research still works on it", () => {
    expect(cardStats("gue", ALT_RES, "freedom").dmg).toBe(15);
    const a = cardStats("gue", ALT_RES, "freedom"), n = cardStats("gue", { ...ALT_RES, drill: true }, "freedom");
    expect(n.dmg).toBe(15); expect(n.cd).toBeLessThan(a.cd);
  });
});

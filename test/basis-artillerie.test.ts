import { describe, expect, it } from "vitest";
import { BASE_GUN, createRt, rtApply, rtEntry, rtStep } from "../public/rt.js";

const make = () => { const b = createRt(5, { alt: true, probe: true, factions: ["aegis", "cartel"] }); b.money = [1_000_000, 1_000_000]; return b; };
const guns = (b: any, t: number) => b.units.filter((u: any) => u.ib && u.team === t);

describe("artillery for the own base", () => {
  it("costs 50,000, three at most, behind the own end", () => {
    const b = make();
    for (let i = 0; i < BASE_GUN.max; i++) expect(rtApply(b, 0, { type: "basegun" })).toBeNull();
    expect(rtApply(b, 0, { type: "basegun" })).toBe("kind");
    expect(b.money[0]).toBe(1_000_000 - 3 * 50_000);
    expect(guns(b, 0).map((u: any) => u.x)).toEqual([90, 90, 90]);
    expect(rtApply(b, 1, { type: "basegun" })).toBeNull();
    expect(guns(b, 1)[0].x).toBe(b.w - 90);
    expect(rtEntry(1, 0, { type: "basegun" })).not.toBeNull();
  });
  it("cannot be hurt or torn down, and stays", () => {
    const b = make();
    rtApply(b, 0, { type: "basegun" });
    const g = guns(b, 0)[0], hp = g.hp;
    expect(rtApply(b, 0, { type: "demolish", id: g.id })).toBe("bad");
    expect(rtApply(b, 1, { type: "strike", x: g.x, y: g.y })).toBeNull();
    for (let i = 0; i < 60 * 20; i++) rtStep(b);
    expect(guns(b, 0)).toHaveLength(1);
    expect(guns(b, 0)[0].hp).toBe(hp);
  });
  it("only in the new Classic", () => {
    const b = createRt(5, { factions: ["aegis", "cartel"] });
    expect(rtApply(b, 0, { type: "basegun" })).toBe("bad");
  });
});

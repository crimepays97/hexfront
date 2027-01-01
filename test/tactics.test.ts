// Each side plays with two of the four tactical strikes (chosen before the match); the others are refused. Without a choice (tutorial, tests) all four are open.
import { describe, expect, it } from "vitest";
import { createRt, rtApply, TACTICS } from "../public/rt.js";

const rich = (tactics?: (string[] | null)[]) => { const b: any = (createRt as any)(7, { houses: false, tactics }); b.money = [9e9, 9e9]; return b; };
const fire = (b: any, team: number, type: string) => (rtApply as any)(b, team, type === "gunship" ? { type } : { type, x: 3000, y: 800 });

describe("tactical strikes: two of four", () => {
  it("lists all strikes", () => expect([...TACTICS].sort()).toEqual(["drive", "emp", "gunship", "mines", "nuke", "para", "recon", "strike"]));
  it("refuses a strike that was not chosen and allows the two that were", () => {
    const b = rich([["strike", "nuke"], ["emp", "gunship"]]);
    expect(fire(b, 0, "emp")).toBe("tactic");
    expect(fire(b, 0, "gunship")).toBe("tactic");
    expect(fire(b, 0, "strike")).toBeNull();
    expect(fire(b, 0, "nuke")).toBeNull();
    expect(fire(b, 1, "strike")).toBe("tactic");
    expect(fire(b, 1, "emp")).toBeNull();
    expect(fire(b, 1, "gunship")).toBeNull();
  });
  it("keeps every cost and cooldown as before", () => {
    const b = rich([["strike", "emp"], ["strike", "emp"]]);
    expect(fire(b, 0, "strike")).toBeNull();
    expect(fire(b, 0, "strike")).toBe("cool");
  });
  it("opens all of them without a choice", () => {
    for (const t of [undefined, [null, null]]) { const b = rich(t as any); for (const k of TACTICS) expect(fire(b, 0, k)).toBeNull(); }
  });
});

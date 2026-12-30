import { afterEach, describe, expect, it } from "vitest";
import { createRt, RT, rtApply } from "../public/rt.js";
import { simUnit, stepBattle } from "../public/sim.js";
import { frontPosts } from "../public/maps/classic-front.js";
import { postBlocks } from "../public/outpost.js";
import { houseKnow } from "../public/houses.js";
import { BUILDINGS } from "../public/yard.js";
import { newMatch } from "../public/op.js";

// The fog of war is out of the game for now (Bene, 30.12.2026): one switch, RT.fog.
const FOG = RT.fog; afterEach(() => { (RT as any).fog = FOG; });
const alt = () => createRt(41, { probe: true, alt: true, factions: ["aegis", "krasny"] } as any) as any;

describe("no fog of war", () => {
  it("is the state of the game, in every mode", () => {
    expect(RT.fog).toBe(false);
    for (const b of [createRt(41) as any, alt(), (newMatch(["aegis", "krasny"]) as any).b]) expect(b.clear).toBe(true);
  });
  it("hides no enemy, however far away and behind houses", () => {
    const b = alt(); b.units = [simUnit(b, { id: 9001, t: "sol", w: "uzi", team: 1, x: b.w - 900, y: 900 } as any, 0)];
    stepBattle(b, []); expect(b.units[0].hid).toBe(false);
  });
  it("both sides know who holds a house", () => {
    const b = alt(); b.hz.own[0] = 1; b.units = []; b.tick = 15; houseKnow(b);
    expect(b.hz.kn[0][0]).toBe(b.hz.own[0]);
  });
  it("what only lifts fog cannot be bought or taken: satellite station, radio masts; the masts still stand in the way", () => {
    const b = alt(); b.money = [9e9, 9e9];
    expect(rtApply(b, 0, { type: "build", key: "sat" } as any)).toBe("bad"); expect(BUILDINGS).not.toContain("sat");
    expect(b.posts.map((z: any) => z.kind)).toEqual(["fuel", "fuel"]);
    expect(postBlocks(b)).toHaveLength(frontPosts(b.w).flatMap((p: any) => p.boxes).length);
  });
  it("the switch brings everything back", () => {
    (RT as any).fog = true; const b = alt(); b.money = [9e9, 9e9];
    expect(b.clear).toBeUndefined(); expect(b.posts).toHaveLength(4); expect(rtApply(b, 0, { type: "build", key: "sat" } as any)).toBeNull();
  });
});

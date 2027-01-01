import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
// @ts-ignore
import { BOONS, boonLine, boonPic, boonRow, boonSum } from "../public/boons.js";
// @ts-ignore
import { HOUSE, houseStep, takeSecs } from "../public/houses.js";
// @ts-ignore
import { mapFacts } from "../public/map-community.js";
// @ts-ignore
import { cleanMap } from "../public/map-data.js";
// @ts-ignore
import { bonusAlert } from "../public/post-mark.js";
// @ts-ignore
import { plazaStep } from "../public/plaza.js";
// @ts-ignore
import { createRt } from "../public/rt.js";
// @ts-ignore
import { simUnit } from "../public/sim.js";

// The garrison of the citadel (Bene 01.01.2027): while a side holds it, the enemy needs 3 s longer for each of its houses.
const MAP = cleanMap(JSON.parse(readFileSync("public/maps/citadel.json", "utf8")));
function world() {
  const b = createRt(5, { probe: true, alt: true, factions: ["aegis", "krasny"], map: MAP } as any) as any; b.units = [];
  const fort = b.hz.bon.indexOf("citadel"), home = b.hz.bon.findIndex((x: any, k: number) => !x && !b.hz.need[k] && b.hz.mem[k].length === 1);
  const put = (team: number, k: number) => { const q = b.hz.bb[k]; b.units = [simUnit(b, { id: b.nid++, t: "sol", w: "ak", team, x: q[0] - 30, y: (q[2] + q[3]) / 2 } as any, 0)]; };
  const run = (secs: number) => { for (let i = 0; i < Math.round(secs * 60); i++) { b.tick++; houseStep(b, []); plazaStep(b, []); } };
  return { b, fort, home, put, run };
}
describe("garrison of the citadel", () => {
  it("there is one on the map, it takes 20 s and its holder gets the bonus", () => {
    const { b, fort, put, run } = world(); expect(b.hz.bon.filter((x: any) => x === "citadel").length).toBe(1); expect(takeSecs(b, fort)).toBe(20);
    put(0, fort); run(19); expect(b.hz.own[fort]).toBe(-1); run(1.4); expect(b.hz.own[fort]).toBe(0);
    expect(b.boon[0].guard).toBe(BOONS.citadel.guard); expect(b.boon[1].guard).toBe(0); expect(takeSecs(b, fort)).toBe(23);
  });
  it("the enemy needs 3 s longer for a house of the holder; free houses and the holder himself as before", () => {
    const { b, fort, home, put, run } = world(); b.hz.own[fort] = 0; b.hz.own[home] = 0; run(0.2);
    put(1, home); run(HOUSE.secs + 1); expect(b.hz.own[home]).toBe(0); run(2.4); expect(b.hz.own[home]).toBe(1);
    put(0, home); run(HOUSE.secs + 0.3); expect(b.hz.own[home]).toBe(0); // the holder takes it back in the usual time
    b.hz.own[home] = -1; put(1, home); run(HOUSE.secs + 0.3); expect(b.hz.own[home]).toBe(1);
  });
  it("lost in the middle of a taking: the usual time counts at once; won in the middle: the longer one", () => {
    const { b, fort, home, put, run } = world(); b.hz.own[fort] = 0; b.hz.own[home] = 0; run(0.2);
    put(1, home); run(4); expect(b.hz.own[home]).toBe(0); b.hz.own[fort] = -1; run(0.4); expect(b.hz.own[home]).toBe(1);
    b.hz.own[home] = 0; run(2); b.hz.own[fort] = 0; run(2); expect(b.hz.own[home]).toBe(0); run(2.4); expect(b.hz.own[home]).toBe(1);
  });
  it("two citadels do not add up, the words name the number of the rules, the map choice shows it", () => {
    expect(boonSum(["citadel", "citadel"]).guard).toBe(3); expect(boonRow("citadel", "de", 2)[1]).toBe("+3 s");
    expect(boonLine("citadel", "de")).toBe("Wer sie hält: Gegner brauchen je Haus +3 s"); expect(boonLine("citadel", "en")).toBe("Holder: Enemies need per house +3 s");
    expect(mapFacts(MAP).gives.citadel).toBe(1); for (const o of [true, false]) expect(boonPic("citadel", o)).toBe("/img/op/citadel.webp");
    for (const l of ["de", "en"]) for (const what of ["hit", "lost", "foe", "won", "back"]) for (const s of bonusAlert({ kind: "citadel", what, own: true }, l) as string[]) expect(s).not.toMatch(/undefined/);
  });
});

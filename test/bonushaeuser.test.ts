import { describe, expect, it } from "vitest";
import { alertStep, alertText } from "../public/alerts.js";
import { bonusMarks } from "../public/post-mark.js";
import { BOON } from "../public/plaza.js";
import { createRt } from "../public/rt.js";
import { HOUSE, houseStep } from "../public/houses.js";
import { simUnit } from "../public/sim.js";

// Hospital and bazaar in the new Classic: 20 s to take, a wheel over them, alerts (Bene, 30.12.2026).
const KINDS = ["hospital", "bazaar"];
const make = () => createRt(5, { probe: true, alt: true, factions: ["aegis", "krasny"] } as any) as any;
function world(kind: string) {
  const b = make(); b.units = [];
  const k = b.hz.bon.indexOf(kind), bb = b.hz.bb[k], put = (team: number) => { const u = simUnit(b, { id: b.nid++, t: "sol", w: "ak", team, x: bb[0] - 30, y: (bb[2] + bb[3]) / 2 } as any, 0); b.units = [u]; };
  const run = (secs: number) => { for (let i = 0; i < secs * 60; i++) { b.tick++; houseStep(b, []); } };
  return { b, k, put, run };
}
describe("hospital and bazaar", () => {
  it("20 s for these two, every other house as before, the older modes too", () => {
    const b = make(); expect(BOON.secs).toBe(20); expect(b.hz.bon.filter(Boolean).sort()).toEqual([...KINDS].sort());
    b.hz.bon.forEach((m: any, k: number) => expect(b.hz.need[k] ?? HOUSE.secs).toBe(m ? 20 : 3));
    expect((createRt(5, {} as any) as any).hz.need).toBeUndefined();
  });
  for (const kind of KINDS) it(`${kind}: progress, alerts of both sides`, () => {
    const { b, k, put, run } = world(kind), me = {}, foe = {}, look = () => [alertStep(me, b, 0), alertStep(foe, b, 1)].map((l) => l.filter((a: any) => a.kind === kind).map((a: any) => a.what)), mark = () => bonusMarks(b).find((z: any) => z.k === k)!;
    look(); put(0); run(10);
    expect(b.hz.own[k]).toBe(-1); expect(mark().take).toBe(0); expect(mark().p).toBeCloseTo(0.5, 1); expect(look()).toEqual([[], []]);
    run(10.3); expect(b.hz.own[k]).toBe(0); expect(look()).toEqual([["won"], ["foe"]]);
    put(1); run(5); expect(look()).toEqual([["hit"], []]); run(5); expect(look()).toEqual([[], []]);
    run(10.3); expect(b.hz.own[k]).toBe(1); expect(look()).toEqual([["lost"], ["won"]]);
    put(0); run(20.3); expect(look()).toEqual([["back"], ["lost"]]);
    b.units = []; b.tick += 1300; b.city[b.hz.ids[k]].hp -= 50; expect(look()).toEqual([["hit"], []]);
  });
  it("every alert has its words", () => {
    for (const l of ["de", "en"]) for (const kind of KINDS) for (const what of ["hit", "lost", "foe", "won", "back"]) for (const s of alertText({ kind, what, own: true }, l)) expect(s).not.toMatch(/undefined/);
    expect(alertText({ kind: "bazaar", what: "back" }, "de")[0]).toBe("Basarhalle zurückerobert");
  });
});

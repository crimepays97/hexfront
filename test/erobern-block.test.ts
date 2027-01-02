// @ts-nocheck
import { describe, expect, it } from "vitest";
import { createRt, rtApply, rtStep } from "../public/rt.js";
import { simUnit } from "../public/sim.js";
import { blockGoalOf, blocks, houseGoalAt, plainHouse } from "../public/conquer.js";
import { DISTRICT } from "../public/blocks.js";

// "Conquer" goes to a block of houses (new "Classic", Bene 31.12.2026): soldiers and vehicles share out its houses.
const world = () => { const b = createRt(5, { probe: true, alt: true, factions: ["aegis", "krasny"] }); rtStep(b, []); b.units = []; b.oil = [1e7, 1e7]; return b; };
const mk = (b, o) => { const u = simUnit(b, { id: b.nid++, team: 0, x: 1500, y: 1800, ...o }, 0); u.hp = u.mh = 1e6; u.loan = 1e12; b.units.push(u); return u; };
const send = (b, us, to) => rtApply(b, 0, { type: "tac", ids: us.map((u) => u.id), mode: 5, to });
/** The block with most houses in the western half of the town. */
const pick = (b) => blocks(b).list.map((bl, i) => ({ ...bl, i })).filter((bl) => bl.q[0] < b.w / 2).sort((a, c) => c.ks.length - a.ks.length)[0];

describe("conquer: house blocks", () => {
  it("every ordinary house is in exactly one residential area of a sensible size, none reaches across the middle", () => {
    const b = world(), list = blocks(b).list, all = list.flatMap((bl) => bl.ks).sort((a, c) => a - c);
    expect(all).toEqual(b.hz.bb.map((_, k) => k).filter((k) => plainHouse(b, k)));
    expect(Math.max(...list.map((bl) => bl.ks.length))).toBeLessThanOrEqual(DISTRICT.most);
    expect(list.filter((bl) => bl.ks.length === 1).length).toBeLessThanOrEqual(6); // the outlying huts of this map
    for (const bl of list) expect(new Set(bl.ks.map((k) => b.hz.bb[k][0] + b.hz.bb[k][1] < b.w)).size).toBe(1);
    expect(list.filter((bl) => bl.ks.length > 8).length).toBeGreaterThan(6); // larger areas, not the small blocks of before
  });
  it("a house stands for its block; the single house can no longer be ordered", () => {
    const b = world(), bl = pick(b), k = bl.ks[0], q = b.hz.bb[k];
    expect(houseGoalAt(b, 0, (q[0] + q[1]) / 2, (q[2] + q[3]) / 2).id).toBe("b" + bl.i);
    expect(blockGoalOf(b, 0, k).ks).toEqual(bl.ks);
    const u = mk(b, { t: "sol", w: "ak" });
    expect(send(b, [u], "h" + k)).toBe("goalno");
    expect(send(b, [u], "b" + bl.i)).toBeFalsy();
  });
  it("soldiers take every house of the block and then fight as usual", () => {
    const b = world(), bl = pick(b), men = [0, 1, 2, 3].map((i) => mk(b, { t: "sol", w: "ak", x: 1500, y: 1500 + i * 300 }));
    expect(send(b, men, "b" + bl.i)).toBeFalsy();
    let done = false;
    for (let i = 0; i < 60 * 400 && !done; i++) { b.oil = [1e7, 1e7]; rtStep(b, []); done = bl.ks.every((k) => b.hz.own[k] === 0); }
    expect(done).toBe(true);
    rtStep(b, []);
    for (const u of men) { expect(u.tac | 0).toBe(0); expect(u.to).toBe(undefined); }
  });
  it("vehicles get the order too and take the houses, a tank as well as a jeep and a motorbike", () => {
    for (const t of ["kol", "hmr", "bik"]) {
      const b = world(), bl = pick(b), us = [1500, 3000, 4500].map((y) => mk(b, { t, y }));
      expect(send(b, us, "b" + bl.i)).toBeFalsy();
      expect(us.map((u) => u.tac), t).toEqual([5, 5, 5]);
      let done = false;
      for (let i = 0; i < 60 * 400 && !done; i++) { b.oil = [1e7, 1e7]; rtStep(b, []); done = bl.ks.every((k) => b.hz.own[k] === 0); }
      expect(done, t).toBe(true);
    }
  });
});

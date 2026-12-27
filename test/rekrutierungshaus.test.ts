// @ts-nocheck
// The recruiting house of La Familia (Bene 27.12.2026, docs/features/karte-rekrutierungshaus-708.md): a held house becomes the spawn point, 2000 HP, attacked like the boss hideout.
import { describe, expect, it } from "vitest";
import { createRt, rtApply, rtEntry, rtPreview, rtStep, spawnExit } from "../public/rt.js";
import { UNITS } from "../public/sim.js";
import { houseUpCheck } from "../public/house-up.js";
import { REC, recAt, recOf } from "../public/recruit-house.js";
import { unitOpen } from "../public/rt-cards.js";

const match = (facs = ["cartel", "aegis"], p = 0, alt = true) => {
  const b = createRt(3, { factions: facs, probe: true, alt }); b.money = [9e6, 9e6]; b.oil = [9e5, 9e5]; b.chips = [9e4, 9e4];
  const free = b.hz.ids.map((_, k) => k).filter((k) => !b.city[b.hz.mem[k][0]].model && !b.city[b.hz.mem[k][0]].stall).sort((x, y) => (p ? -1 : 1) * (b.hz.bb[x][0] - b.hz.bb[y][0]));
  const [k, k2] = [free[4], free[9]]; b.hz.own[k] = p; b.hz.own[k2] = p;
  return { b, k, k2, i: b.hz.mem[k][0], i2: b.hz.mem[k2][0], p };
};
const steps = (b, n) => { const ev = []; for (let i = 0; i < n; i++) rtStep(b, ev); return ev; };
const build = (m, i = m.i) => { expect(rtApply(m.b, m.p, { type: "houseup", i, key: "wrb" })).toBeNull(); steps(m.b, REC.build + 2); return recOf(m.b, m.p); };
const fresh = (b, t, p = 0) => b.units.filter((u) => u.born > t && u.team === p && u.card);

describe("recruiting house", () => {
  it("costs 500,000 $, has 2000 HP, is for La Familia in the new Classic only, and replaces the spawn truck", () => {
    const m = match(), before = m.b.money[0], u = build(m);
    expect(UNITS.wrb.hp).toBe(2000); expect(u).toMatchObject({ t: "wrb", hp: 2000, team: 0 }); expect(before - m.b.money[0]).toBeGreaterThan(500_000 - 60_000); expect(REC.price).toBe(500_000);
    const other = match(["aegis", "cartel"]); expect(houseUpCheck(other.b, 0, { i: other.i, key: "wrb" })).toBe("faction");
    const old = match(["cartel", "aegis"], 0, false); expect(houseUpCheck(old.b, 0, { i: old.i, key: "wrb" })).toBe("bad");
    expect(unitOpen("spw", "cartel")).toBe(false); expect(rtEntry(9, 0, { type: "houseup", i: 3, key: "wrb" })).toEqual({ tick: 9, team: 0, a: { type: "houseup", i: 3, key: "wrb" } });
  });
  it("needs a held house, the money, and one without roof emplacement, warehouse, boss or town bonus", () => {
    const { b, i, k } = match();
    b.hz.own[k] = -1; expect(houseUpCheck(b, 0, { i, key: "wrb" })).toBe("own"); b.hz.own[k] = 0;
    b.money[0] = 499_999; expect(houseUpCheck(b, 0, { i, key: "wrb" })).toBe("money"); b.money[0] = 9e6;
    b.city[i].up = { mg: 1 }; expect(houseUpCheck(b, 0, { i, key: "wrb" })).toBe("recplace"); b.city[i].up = {};
    b.hz.inside = [{ k, sid: 1 }, null]; expect(houseUpCheck(b, 0, { i, key: "wrb" })).toBe("recplace"); b.hz.inside = undefined;
    const t = b.city.findIndex((c, n) => c.model && b.hz.mem.some((q) => q.includes(n))); if (t >= 0) { b.hz.own[b.hz.mem.findIndex((q) => q.includes(t))] = 0; expect(houseUpCheck(b, 0, { i: t, key: "wrb" })).toBe("recplace"); }
    expect(houseUpCheck(b, 0, { i, key: "wrb" })).toBeNull();
  });
  for (const p of [0, 1]) it(`every unit comes out beside it, not inside a house (side ${p})`, () => {
    const m = match(p ? ["aegis", "cartel"] : ["cartel", "aegis"], p), { b } = m; expect(rtApply(b, p, { type: "houseup", i: m.i, key: "wrb" })).toBeNull(); steps(b, 60);
    expect(spawnExit(b, p)).toBeNull(); steps(b, REC.build); const u = recOf(b, p); expect(spawnExit(b, p)).toBe(u);
    b.research[p].tr = 3; b.research[p].junta = true; const t = b.tick; expect(rtApply(b, p, { type: "deploy", units: { uzi: 10, nar: 1, shm: 1 } })).toBeNull(); steps(b, 1);
    const got = fresh(b, t, p); expect(got.length).toBe(12);
    for (const q of got) { expect(Math.abs(q.x - u.x)).toBeLessThan(900); expect(b.city.some((c) => !c.dead && Math.abs(q.x - c.x) < c.hw && Math.abs(q.y - c.y) < c.hh)).toBe(false); }
    expect(rtApply(b, p, { type: "exitsel", id: -1 })).toBeNull(); const t2 = b.tick; rtApply(b, p, { type: "deploy", units: { uzi: 2 } }); steps(b, 1);
    for (const q of fresh(b, t2, p)) expect(p ? b.w - q.x : q.x).toBeLessThan(700);
    expect(rtApply(b, p, { type: "exitsel", id: u.id })).toBeNull(); expect(spawnExit(b, p)).toBe(u);
  });
  it("destroyed: the spawn point is gone, the house stands, and it can be built again at once, as often as wanted", () => {
    const m = match(), { b } = m;
    for (let n = 0; n < 3; n++) {
      const u = build(m); u.hp = 0; const ev = steps(b, 2);
      expect(ev.some((e) => e.k === "recdown" && e.team === 0)).toBe(true); expect(recOf(b, 0)).toBeNull(); expect(spawnExit(b, 0)).toBeNull(); expect(recAt(b, m.k)).toBe(false); expect(b.city[m.i].dead).toBeFalsy(); b.hz.own[m.k] = 0;
    }
  });
  it("a second one takes the place of the first; the fall of the house takes it along", () => {
    const m = match(), { b } = m, one = build(m), two = build(m, m.i2);
    expect(b.units.includes(one)).toBe(false); expect(b.units.filter((u) => u.t === "wrb")).toEqual([two]); expect(spawnExit(b, 0)).toBe(two); expect(b.rec[0].k).toBe(m.k2);
    b.city[m.i2].dead = 1; steps(b, 2); expect(recOf(b, 0)).toBeNull();
  });
  it("the enemy cannot take the house while it stands, and shoots at it", () => {
    const m = match(), { b } = m, u = build(m), bb = b.hz.bb[m.k]; rtApply(b, 1, { type: "deploy", units: { ak: 5 } }); steps(b, 1);
    const men = fresh(b, 0, 1).filter((q) => q.card === "ak").slice(0, 5); b.units = b.units.filter((q) => q === u || men.includes(q));
    men.forEach((q, n) => { q.x = bb[1] + 60; q.y = (bb[2] + bb[3]) / 2 + n * 20 - 40; });
    steps(b, 60 * 8); expect(b.hz.own[m.k]).toBe(0); expect(u.hp).toBeLessThan(2000);
  });
  it("the preview changes nothing, and two runs are the same", () => {
    const m = match(); rtPreview(m.b, 0, [{ type: "houseup", i: m.i, key: "wrb" }]); expect(m.b.rec).toBeUndefined(); expect(m.b.hup ?? []).toEqual([]);
    const run = () => { const q = match(); build(q); rtApply(q.b, 0, { type: "deploy", units: { uzi: 8 } }); steps(q.b, 600); return JSON.stringify(q.b.units.map((u) => [u.id, u.x, u.y, u.hp])); };
    expect(run()).toBe(run());
  });
});

import { expect, it } from "vitest";
// @ts-ignore
import { createRt, rtApply, rtEntry, rtStep } from "../public/rt.js";
// @ts-ignore
import { simUnit } from "../public/sim.js";

// The Delete key (Bene 26.12.2026, new "Classic"): own units die, nothing is paid back.
const make = (alt = true) => createRt(5, { factions: ["aegis", "krasny"], probe: true, alt }) as any;
const put = (b: any, o: object) => { const u = simUnit(b, { id: b.nid++, x: 2000, y: 2500, ...o }, 0); b.units.push(u); return u; };

it("kills several own units at once, without money, scrap or a kill for anyone", () => {
  const b = make(), man = put(b, { t: "sol", w: "ak", team: 0 }), tank = put(b, { t: "kol", team: 0, x: 2200 }), nest = put(b, { t: "mg", team: 0, x: 2400 });
  const twin = make();
  for (const o of [{ t: "sol", w: "ak" }, { t: "kol", x: 2200 }, { t: "mg", x: 2400 }]) put(twin, { ...o, team: 0 });
  expect(rtApply(b, 0, { type: "kill", ids: [man.id, tank.id, nest.id] })).toBeNull();
  expect(man.dead).toBeFalsy(); // only with the next step
  const ev: any[] = [];
  rtStep(b, ev); rtStep(twin, []);
  expect([man, tank, nest].every((u) => u.dead)).toBe(true);
  expect(ev.filter((e) => e.k === "death").length).toBe(3);
  expect(tank.sc).toBe(0);
  expect(b.money[0]).toBe(twin.money[0]);
  expect(Object.values(b.stat).reduce((n: number, s: any) => n + (s.kills | 0), 0)).toBe(0);
});
it("a rider dies with his horse", () => {
  const b = make(), u = put(b, { t: "sol", w: "gur", team: 0 });
  rtApply(b, 0, { type: "kill", ids: [u.id] }); rtStep(b, []);
  expect(u.dead).toBe(true);
  expect(u.w).toBe("gur");
});
it("does nothing to foreign units, the Cartel boss, twice, or in other modes", () => {
  const b = make(), foe = put(b, { t: "kol", team: 1 }), boss = put(b, { t: "sol", w: "bos", team: 0 }), man = put(b, { t: "sol", w: "ak", team: 0 });
  expect(rtApply(b, 0, { type: "kill", ids: [foe.id] })).toBe("bad");
  expect(rtApply(b, 0, { type: "kill", ids: [boss.id] })).toBe("bad");
  expect(rtApply(b, 0, { type: "kill", ids: [man.id, foe.id] })).toBeNull();
  expect(rtApply(b, 0, { type: "kill", ids: [man.id] })).toBe("bad");
  rtStep(b, []);
  expect([!!man.dead, !!foe.dead, !!boss.dead]).toEqual([true, false, false]);
  const old = make(false), u = put(old, { t: "sol", w: "ak", team: 0 });
  expect(rtApply(old, 0, { type: "kill", ids: [u.id] })).toBe("bad");
});
it("the server only takes well-formed orders", () => {
  expect(rtEntry(5, 0, { type: "kill", ids: [3, 1, 3], x: 1 })?.a).toEqual({ type: "kill", ids: [1, 3] });
  for (const ids of [[], [-1], ["a"], null, Array(301).fill(1)]) expect(rtEntry(5, 0, { type: "kill", ids })).toBeNull();
});

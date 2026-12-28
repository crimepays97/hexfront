// @ts-nocheck
import { describe, expect, it } from "vitest";
import { createRt, rtAdvance, rtApply, rtEntry, rtPreview, rtSchedule, rtValid } from "../public/rt.js";
import { simUnit, UNITS, WEAPONS } from "../public/sim.js";
import { TAC, defenseLine, tacDepth, tacMode, tacOf, tacOk } from "../public/tactics.js";
import { cityBox } from "../public/city.js";

const world = (opts = {}) => {
  const b = createRt(5, { factions: ["aegis", "cartel"], houses: false, ...opts });
  b.units = b.units.filter((u) => !(UNITS[u.t].bld || UNITS[u.t].fixed));
  return b;
};
const mk = (b, o) => { const u = simUnit(b, { id: b.nid++, ...o }, 0); b.units.push(u); return u; };

describe("Tactic modes: action", () => {
  it("rtValid: mode 0/1/2, 1..300 non-negative integer ids", () => {
    expect(rtValid({ type: "tac", ids: [1, 2], mode: 1 })).toBe(true);
    for (const mode of [0, 1, 2]) expect(rtValid({ type: "tac", ids: [0], mode })).toBe(true);
    for (const mode of [8, -1, 1.5, "1", undefined]) expect(rtValid({ type: "tac", ids: [1], mode })).toBe(false);
    expect(rtValid({ type: "tac", ids: [], mode: 1 })).toBe(false);
    expect(rtValid({ type: "tac", ids: Array.from({ length: 301 }, (_, i) => i), mode: 1 })).toBe(false);
    expect(rtValid({ type: "tac", ids: Array.from({ length: 300 }, (_, i) => i), mode: 1 })).toBe(true);
    expect(rtValid({ type: "tac", ids: [-1], mode: 1 })).toBe(false);
    expect(rtValid({ type: "tac", ids: [1.5], mode: 1 })).toBe(false);
    expect(rtValid({ type: "tac", ids: "1", mode: 1 })).toBe(false);
    expect(rtValid({ type: "tac", mode: 1 })).toBe(false);
  });
  it("rtEntry cleans: sorted, no duplicates, nothing else", () => {
    expect(rtEntry(7, 1, { type: "tac", ids: [9, 3, 9, 5], mode: 2, junk: 1 })).toEqual({ tick: 7, team: 1, a: { type: "tac", ids: [3, 5, 9], mode: 2 } });
    expect(rtEntry(7, 0, { type: "tac", ids: [3], mode: 8 })).toBeNull();
  });
  it("sets own living units, skips foreign/dead/home/excluded ones; error only when none fits", () => {
    const b = world();
    const a = mk(b, { t: "sol", w: "ass", team: 0, x: 3000, y: 2000 });
    const c = mk(b, { t: "kol", team: 0, x: 3100, y: 2000 });
    const foe = mk(b, { t: "sol", w: "ass", team: 1, x: 6000, y: 2000 });
    const dead = mk(b, { t: "sol", w: "ass", team: 0, x: 3000, y: 2100 }); dead.dead = true;
    const home = mk(b, { t: "sol", w: "ass", team: 0, x: 3000, y: 2200 }); home.home = true;
    const med = mk(b, { t: "med", team: 0, x: 3000, y: 2300 });
    expect(rtApply(b, 0, { type: "tac", ids: [a.id, c.id, foe.id, dead.id, home.id, med.id, 99999], mode: 1 })).toBeNull();
    expect(a.tac).toBe(1); expect(c.tac).toBe(1);
    for (const u of [foe, dead, home, med]) expect(u.tac).toBeUndefined();
    expect(rtApply(b, 0, { type: "tac", ids: [foe.id, dead.id, med.id], mode: 2 })).toBe("bad");
    expect(rtApply(b, 0, { type: "tac", ids: [a.id], mode: 7 })).toBe("bad");
    expect(rtApply(b, 0, { type: "tac", ids: [a.id], mode: 0 })).toBeNull();
    expect(a.tac).toBe(0); expect(tacOf(a)).toBe(0); // 0 is written, not deleted
    expect(tacOf(foe)).toBe(0);
  });
  it("a mode change resets goals and camp membership", () => {
    const b = world();
    const a = mk(b, { t: "sol", w: "ass", team: 0, x: 3000, y: 2000 });
    a.tg = { id: 1 }; a.hg = { k: 3 }; a.hgx = { k: 3, until: 9 }; a.pat = true; a.cp = 4; a.cs = 2;
    rtApply(b, 0, { type: "tac", ids: [a.id], mode: 2 });
    expect(a.tg).toBeNull(); expect(a.hg).toBeNull(); expect(a.hgx).toBeUndefined(); expect(a.pat).toBeUndefined(); expect(a.cp).toBeUndefined(); expect(a.cs).toBe(0);
  });
  it("the preview does not write u.tac into the shared unit objects, but still checks", () => {
    const b = world();
    const a = mk(b, { t: "sol", w: "ass", team: 0, x: 3000, y: 2000 });
    const p = rtPreview(b, 0, [{ type: "tac", ids: [a.id], mode: 1 }]);
    expect(p.pv).toBe(true); expect(b.pv).toBeUndefined();
    expect(a.tac).toBeUndefined();
    expect(rtApply(p, 0, { type: "tac", ids: [a.id], mode: 2 })).toBeNull();
    expect(rtApply(p, 0, { type: "tac", ids: [424242], mode: 2 })).toBe("bad");
    expect(a.tac).toBeUndefined();
    // a logged (not yet applied) tac is only previewed too
    b.log.push({ tick: b.tick + 30, team: 0, a: { type: "tac", ids: [a.id], mode: 1 } });
    rtPreview(b, 0, []);
    expect(a.tac).toBeUndefined();
  });
  it("is applied by the log at its tick, survives structuredClone, and two replays agree", () => {
    const mkRun = () => {
      const b = world();
      const a = mk(b, { t: "sol", w: "ass", team: 0, x: 3000, y: 2000 });
      const c = mk(b, { t: "tgr", team: 1, x: 7000, y: 2400 });
      rtSchedule(b, 0, { type: "tac", ids: [a.id], mode: 1 });
      rtSchedule(b, 1, { type: "tac", ids: [c.id], mode: 2 }, 45);
      return { b, a, c };
    };
    const r1 = mkRun(), r2 = mkRun();
    rtAdvance(r1.b, 20); expect(r1.a.tac).toBeUndefined();
    rtAdvance(r1.b, 31); expect(r1.a.tac).toBe(1);
    rtAdvance(r1.b, 120); expect(r1.c.tac).toBe(2);
    const copy = structuredClone(r1.b.units.find((u) => u.id === r1.a.id));
    expect(copy.tac).toBe(1);
    rtAdvance(r2.b, 120);
    const h = (b) => JSON.stringify(b.units.map((u) => [u.id, u.x, u.y, u.hp, u.tac]));
    expect(h(r2.b)).toBe(h(r1.b));
  });
  it("tacOk: decided per type from UNITS and WEAPONS", () => {
    const b = world();
    const ok = (t, w) => tacOk({ t, w, team: 0, hp: 1 });
    for (const t of ["tgr", "tec", "nar", "kol", "zar", "mas", "btr", "apc", "vol", "bab", "bik", "mini", "hal"]) if (UNITS[t]) expect(ok(t), t).toBe(true);
    expect(ok("sol", "ass")).toBe(true);
    for (const [t, d] of Object.entries(UNITS)) {
      if (d.bld || d.immobile || d.camp || d.wire || d.tunnel || d.shelter || d.support || d.bomber || t === "bsv") expect(ok(t), t).toBe(false);
    }
    for (const t of ["mg", "mgx", "pak", "mor", "camp", "wire", "tun", "tex", "tux", "bun", "bsv", "med", "rad", "bmb"]) expect(ok(t), t).toBe(false);
    for (const [k, w] of Object.entries(WEAPONS)) {
      if (w.smug || w.extort || w.boss) expect(ok("sol", k), k).toBe(false);
    }
    expect(ok("sol", "grb")).toBe(false);
    expect(tacOk({ t: "sol", w: "ass", team: 0, esc: 3 })).toBe(false);
    for (const f of ["gar", "roof", "est"]) expect(tacOk({ t: "sol", w: "ass", team: 0, [f]: 0 })).toBe(false);
    expect(tacOk({ t: "sol", w: "ass", team: 0, cons: 5 })).toBe(false);
    expect(tacOk({ t: "kol", team: 0, empty: true })).toBe(false);
    expect(tacOk({ t: "sol", w: "ass", team: 0, flee: true })).toBe(true); // flight goes first, the mode stays set
  });
  it("helpers: constants, depth, defence line with and without town", () => {
    expect(TAC).toEqual({ STD: 0, DEF: 1, ATT: 2, POST: 3, HOLD: 4, TAKE: 5, GUARD: 6, FLEE: 7 }); // POST is an order (u.cov), never a kept u.tac
    expect([0, 1, 2].every(tacMode) && !tacMode(3)).toBe(true);
    expect(tacDepth({ t: "sol" })).toBe(0);
    expect(tacDepth({ t: "tgr" })).toBe(150);
    expect(tacDepth({ t: "kol" })).toBe(350);
    expect(tacDepth({ t: "mas" })).toBe(300);
    expect(tacDepth({ t: "bab" })).toBe(-300);
    const bt = createRt(5, { factions: ["aegis", "cartel"] });
    expect(bt.city.length).toBeGreaterThan(0);
    const box = cityBox(bt.city);
    expect(defenseLine(bt, 0)).toBe(box.x1 - 60);
    expect(defenseLine(bt, 1)).toBe(box.x0 + 60);
    const bn = createRt(5, { factions: ["aegis", "cartel"], city: false });
    expect(bn.city.length).toBe(0);
    expect(defenseLine(bn, 0)).toBe(bn.w / 2 - 150);
    expect(defenseLine(bn, 1)).toBe(bn.w / 2 + 150);
  });
  it("tacnext: validated, per team, previewed, and given to every new unit that can have a mode", () => {
    expect(rtValid({ type: "tacnext", mode: 2 })).toBe(true);
    expect(rtValid({ type: "tacnext", mode: 8 })).toBe(false);
    expect(rtValid({ type: "tacnext" })).toBe(false);
    expect(rtEntry(5, 0, { type: "tacnext", mode: 1, x: 1 })).toEqual({ tick: 5, team: 0, a: { type: "tacnext", mode: 1 } });
    const b = world();
    expect(b.tacNext).toBeUndefined();
    expect(rtApply(b, 1, { type: "tacnext", mode: TAC.ATT })).toBeNull();
    expect(b.tacNext).toEqual([0, 2]);
    expect(rtApply(b, 0, { type: "tacnext", mode: 8 })).toBe("bad");
    const p = rtPreview(b, 0, [{ type: "tacnext", mode: 1 }]);
    expect(p.tacNext).toEqual([1, 2]); expect(b.tacNext).toEqual([0, 2]);
    expect(structuredClone(b.tacNext)).toEqual([0, 2]); // plain data
  });
  it("spawn: new units get b.tacNext of their team; excluded types never; 0 is not written", () => {
    const b = world();
    b.money = [9e9, 9e9]; b.oil = [9999, 9999]; b.chips = [999, 999];
    for (const t of [0, 1]) for (const k of Object.keys(b.queue[t])) b.queue[t][k] = 0;
    b.queue[0].ak = 2; b.queue[1].ak = 2; b.queue[0].smu = 1; b.queue[0].tgr = 1;
    rtApply(b, 0, { type: "tacnext", mode: TAC.ATT });
    const before = new Set(b.units.map((u) => u.id));
    rtAdvance(b, 61 * 20); // past the first spawn tick
    const fresh = b.units.filter((u) => !before.has(u.id) && u.card);
    const mine = fresh.filter((u) => u.team === 0), his = fresh.filter((u) => u.team === 1);
    expect(mine.length).toBeGreaterThan(0); expect(his.length).toBeGreaterThan(0);
    expect(mine.some((u) => u.w === "smu")).toBe(true);
    for (const u of mine) if (u.w === "smu") expect("tac" in u).toBe(false); else expect(u.tac).toBe(2);
    for (const u of his) expect("tac" in u).toBe(false);
  });
});

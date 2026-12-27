// @ts-nocheck
// Tactic modes, package B (operation): key logic, bar states incl. mixed selection, rectangle selection, pending marks, head symbols, icons.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { createRt, rtApply, rtPreview } from "../public/rt.js";
import { simUnit, UNITS } from "../public/sim.js";
import { tacOf } from "../public/tactics.js";
import { TAC_PATHS, tacIcon } from "../public/tactic-icons.js";
import { barState, drawTacHeads, modeAction, pruneSel, prunePend, rectSelect, selectAll, shownMode, tacKeyMode } from "../public/tactic-bar.js";

const world = () => {
  const b = createRt(5, { factions: ["aegis", "cartel"], houses: false });
  b.units = b.units.filter((u) => !(UNITS[u.t].bld || UNITS[u.t].fixed));
  return b;
};
const mk = (b, o) => { const u = simUnit(b, { id: b.nid++, ...o }, 0); b.units.push(u); return u; };

describe("Tactic keys", () => {
  it("1 = standard, 2 = defence, 3 = attack; digits and numpad; nothing else", () => {
    expect([1, 2, 3].map((n) => tacKeyMode("Digit" + n))).toEqual([0, 1, 2]);
    expect([1, 2, 3].map((n) => tacKeyMode("Numpad" + n))).toEqual([0, 1, 2]);
    expect(tacKeyMode("Digit4")).toBe(3);
    expect(tacKeyMode("Digit5")).toBe(4); expect(tacKeyMode("Digit6")).toBe(5);
    for (const c of ["Digit7", "Digit0", "KeyA", "Escape", "", undefined, "NumpadAdd"]) expect(tacKeyMode(c)).toBeNull();
  });
  it("the old camera hotkeys 1-4 and the buy hotkeys are gone from game.js / hotbar.js", () => {
    const g = readFileSync("public/game.js", "utf8"), h = readFileSync("public/hotbar.js", "utf8");
    expect(g).not.toMatch(/setCamMode\(m\);return\}/);
    expect(g).not.toMatch(/e\.textContent=m\+' '/);
    expect(h).not.toMatch(/HOTKEY/);
  });
  it("game.js ignores the keys while a text field has the focus", () => {
    const g = readFileSync("public/game.js", "utf8");
    const line = g.split("\n").find((l) => l.includes("tacKeyMode(e.code)")) ?? "";
    expect(line).toContain("INPUT|TEXTAREA|SELECT");
    expect(line).toContain("isContentEditable");
    expect(line.indexOf("INPUT|TEXTAREA|SELECT")).toBeLessThan(line.indexOf("tacKeyMode"));
  });
});

describe("Bar state", () => {
  it("no selection: the mode of the next wave", () => {
    const b = world();
    for (const m of [0, 1, 2]) expect(barState(b.units, new Set(), 0, m, new Map())).toMatchObject({ kind: "next", mode: m });
    expect(barState(b.units, new Set(), 0, undefined, new Map()).mode).toBe(0); // start: standard
    expect(modeAction(barState(b.units, new Set(), 0, 0, new Map()), 2)).toEqual({ type: "tacnext", mode: 2 });
  });
  it("selection of one mode: that mode is marked, no counts", () => {
    const b = world();
    const a = mk(b, { t: "sol", w: "ak", team: 0, x: 3000, y: 2000 }), c = mk(b, { t: "kol", team: 0, x: 3100, y: 2000 });
    rtApply(b, 0, { type: "tac", ids: [a.id, c.id], mode: 2 });
    const s = barState(b.units, new Set([a.id, c.id]), 0, 0, new Map());
    expect(s).toMatchObject({ kind: "sel", mode: 2, n: 2, mixed: false, counts: [0, 0, 2] });
    expect(modeAction(s, 1)).toEqual({ type: "tac", ids: [a.id, c.id], mode: 1 });
  });
  it("mixed selection: every button shows its count, none is the common mode", () => {
    const b = world();
    const us = [0, 1, 2, 3, 4].map((i) => mk(b, { t: "sol", w: "ak", team: 0, x: 3000, y: 2000 + 80 * i }));
    rtApply(b, 0, { type: "tac", ids: [us[0].id, us[1].id], mode: 2 });
    rtApply(b, 0, { type: "tac", ids: [us[2].id], mode: 1 });
    const s = barState(b.units, new Set(us.map((u) => u.id)), 0, 0, new Map());
    expect(s).toMatchObject({ kind: "sel", mode: null, mixed: true, n: 5, counts: [2, 1, 2] });
  });
  it("units that cannot have a mode are not counted; only such units: bar disabled", () => {
    const b = world();
    const sol = mk(b, { t: "sol", w: "ak", team: 0, x: 3000, y: 2000 }), mg = mk(b, { t: "mg", team: 0, x: 3000, y: 2100 }), med = mk(b, { t: "med", team: 0, x: 3000, y: 2200 });
    expect(barState(b.units, new Set([sol.id, mg.id, med.id]), 0, 0, new Map())).toMatchObject({ kind: "sel", n: 1, ids: [sol.id] });
    const dis = barState(b.units, new Set([mg.id, med.id]), 0, 0, new Map());
    expect(dis).toMatchObject({ kind: "disabled", n: 2, ids: [] });
    expect(modeAction(dis, 1)).toBeNull();
  });
  it("foreign units in the selection never count", () => {
    const b = world();
    const mine = mk(b, { t: "sol", w: "ak", team: 0, x: 3000, y: 2000 }), foe = mk(b, { t: "sol", w: "ak", team: 1, x: 6000, y: 2000 });
    expect(barState(b.units, new Set([mine.id, foe.id]), 0, 0, new Map()).ids).toEqual([mine.id]);
    expect(barState(b.units, new Set([foe.id]), 0, 0, new Map()).kind).toBe("disabled");
  });
  it("a pending click shows at once, although the preview does not write the unit; it ends when the match has caught up", () => {
    const b = world();
    const a = mk(b, { t: "sol", w: "ak", team: 0, x: 3000, y: 2000 });
    const act = { type: "tac", ids: [a.id], mode: 1 };
    const p = rtPreview(b, 0, [act]);
    expect(tacOf(a)).toBe(0); // the preview did not change the shared unit
    const pend = new Map([[a.id, { mode: 1, t: 1000 }]]);
    expect(shownMode(a, pend)).toBe(1);
    expect(barState(b.units, new Set([a.id]), 0, 0, pend)).toMatchObject({ mode: 1 });
    prunePend(pend, b.units, 1500); expect(pend.size).toBe(1); // real is still 0, young
    rtApply(b, 0, act);
    prunePend(pend, b.units, 1600); expect(pend.size).toBe(0); // caught up
    const old = new Map([[a.id, { mode: 2, t: 0 }]]);
    prunePend(old, b.units, 3001); expect(old.size).toBe(0); // older than 3 s
  });
  it("the next-wave mode is what the preview of tacnext reports", () => {
    const b = world();
    const p = rtPreview(b, 0, [{ type: "tacnext", mode: 2 }]);
    expect(p.tacNext[0]).toBe(2);
    expect(b.tacNext?.[0] ?? 0).toBe(0);
  });
});

describe("Selection", () => {
  const proj = (x, y) => [x / 10, y / 10];
  it("rectangle: own units whose projected centre is inside; foreign, dead, home, ghosts, wire left out; corners in any order", () => {
    const b = world();
    const a = mk(b, { t: "sol", w: "ak", team: 0, x: 1000, y: 1000 }), c = mk(b, { t: "kol", team: 0, x: 1500, y: 1500 }), out = mk(b, { t: "sol", w: "ak", team: 0, x: 5000, y: 5000 });
    const foe = mk(b, { t: "sol", w: "ak", team: 1, x: 1200, y: 1200 }), dead = mk(b, { t: "sol", w: "ak", team: 0, x: 1100, y: 1100 }); dead.dead = true;
    const home = mk(b, { t: "sol", w: "ak", team: 0, x: 1100, y: 1200 }); home.home = true;
    const gh = mk(b, { t: "sol", w: "ak", team: 0, x: 1300, y: 1100 }); gh.ghost = true;
    const rect = { x0: 160, y0: 160, x1: 90, y1: 90 };
    expect(rectSelect(b.units, rect, proj, 0).sort()).toEqual([a.id, c.id].sort());
    expect(rectSelect(b.units, { x0: 0, y0: 0, x1: 5, y1: 5 }, proj, 0)).toEqual([]);
  });
  it("emplacements can be selected (the bar greys out for them alone)", () => {
    const b = world();
    const mg = mk(b, { t: "mg", team: 0, x: 1000, y: 1000 });
    const ids = rectSelect(b.units, { x0: 0, y0: 0, x1: 500, y1: 500 }, proj => [1, 1], 0);
    expect(ids).toContain(mg.id);
  });
  it("Ctrl+A: all own living units, same set as a rectangle over the whole field; bar shows the counts per mode", () => {
    const b = world();
    const a = mk(b, { t: "sol", w: "ak", team: 0, x: 1000, y: 1000 }), c = mk(b, { t: "kol", team: 0, x: 90000, y: 1000 }), mg = mk(b, { t: "mg", team: 0, x: 1000, y: 1100 });
    const foe = mk(b, { t: "sol", w: "ak", team: 1, x: 1000, y: 1200 }), dead = mk(b, { t: "sol", w: "ak", team: 0, x: 1000, y: 1300 }); dead.dead = true;
    const home = mk(b, { t: "sol", w: "ak", team: 0, x: 1000, y: 1400 }); home.home = true;
    const gh = mk(b, { t: "sol", w: "ak", team: 0, x: 1000, y: 1500 }); gh.ghost = true;
    const all = selectAll(b.units, 0);
    expect(all.sort()).toEqual([a.id, c.id, mg.id].sort());
    expect(all).not.toContain(foe.id);
    rtApply(b, 0, { type: "tac", ids: [a.id], mode: 2 });
    const s = barState(b.units, new Set(all), 0, 0, new Map());
    expect(s).toMatchObject({ kind: "sel", n: 2, mixed: true, counts: [1, 0, 1] });
  });
  it("game.js: Ctrl+A is taken over only with a running match and no text field focus", () => {
    const line = readFileSync("public/game.js", "utf8").split("\n").find((l) => l.includes("selectAll(") && l.includes("KeyA")) ?? "";
    for (const t of ["INPUT|TEXTAREA|SELECT", "isContentEditable", "!live()", "preventDefault"]) expect(line).toContain(t);
    expect(line.indexOf("!live()")).toBeLessThan(line.indexOf("preventDefault"));
  });
  it("pruneSel drops dead and home units and keeps the rest", () => {
    const b = world();
    const a = mk(b, { t: "sol", w: "ak", team: 0, x: 1000, y: 1000 }), c = mk(b, { t: "sol", w: "ak", team: 0, x: 1000, y: 1100 }), d = mk(b, { t: "sol", w: "ak", team: 0, x: 1000, y: 1200 });
    const sel = new Set([a.id, c.id, d.id, 99999]);
    c.dead = true; d.home = true;
    expect(pruneSel(sel, b.units)).toBe(true);
    expect([...sel]).toEqual([a.id]);
    expect(pruneSel(sel, b.units)).toBe(false);
  });
});

describe("Head symbols", () => {
  // a minimal canvas stand-in: sprites are made with document.createElement, so give the test a tiny DOM
  const mkCtx = () => {
    const calls = [];
    return { calls, drawImage: (...a) => calls.push(a) };
  };
  const withDom = (fn) => {
    const g = globalThis, had = g.document, hadP = g.Path2D;
    g.document = { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => {}), set: (t, k, v) => { t[k] = v; return true; } }) }) };
    g.Path2D = class {};
    try { return fn(); } finally { g.document = had; g.Path2D = hadP; }
  };
  const base = { me: 0, z: 2, proj: (x, y, z) => [x / 10, y / 10 - z], far: () => false, pend: new Map(), color: "#2f78ff", air: () => false, w: 1600, h: 900, dpr: 1 };
  it("only own units with a mode other than standard get a symbol", () => {
    const b = world();
    const a = mk(b, { t: "sol", w: "ak", team: 0, x: 3000, y: 2000 }), c = mk(b, { t: "sol", w: "ak", team: 0, x: 3100, y: 2000 }), foe = mk(b, { t: "sol", w: "ak", team: 1, x: 3200, y: 2000 });
    a.tac = 1; foe.tac = 2;
    const ctx = mkCtx();
    expect(withDom(() => drawTacHeads(ctx, b.units, base))).toBe(1);
    expect(ctx.calls.length).toBe(1);
  });
  it("the enemy never sees them: even when watching the foe's units, only team me is drawn", () => {
    const b = world();
    const foe = mk(b, { t: "sol", w: "ak", team: 1, x: 3200, y: 2000 }); foe.tac = 2;
    expect(withDom(() => drawTacHeads(mkCtx(), b.units, base))).toBe(0);
    expect(withDom(() => drawTacHeads(mkCtx(), b.units, { ...base, me: 1 }))).toBe(1);
  });
  it("hidden in the far stage, off screen and for dead units; a pending click already shows", () => {
    const b = world();
    const a = mk(b, { t: "sol", w: "ak", team: 0, x: 3000, y: 2000 }), c = mk(b, { t: "sol", w: "ak", team: 0, x: 30000, y: 2000 }), d = mk(b, { t: "sol", w: "ak", team: 0, x: 3000, y: 2100 });
    a.tac = 2; c.tac = 2; d.tac = 2; d.dead = true;
    expect(withDom(() => drawTacHeads(mkCtx(), b.units, base))).toBe(1); // c is off screen, d dead
    expect(withDom(() => drawTacHeads(mkCtx(), b.units, { ...base, far: () => true }))).toBe(0);
    a.tac = 0; expect(withDom(() => drawTacHeads(mkCtx(), b.units, base))).toBe(0);
    expect(withDom(() => drawTacHeads(mkCtx(), b.units, { ...base, pend: new Map([[a.id, { mode: 1, t: 0 }]]) }))).toBe(1);
  });
});

describe("Symbols", () => {
  it("four different line symbols in the 16 x 16 style, none equal to the armour shield of stat-icons", () => {
    expect(TAC_PATHS.length).toBe(6);
    expect(new Set(TAC_PATHS).size).toBe(6);
    const stat = readFileSync("public/stat-icons.js", "utf8");
    for (const p of TAC_PATHS) expect(stat.includes(p)).toBe(false);
    for (const m of [0, 1, 2]) expect(tacIcon(m, 16)).toMatch(/viewBox="0 0 16 16"[^>]*stroke="currentColor" stroke-width="1.5"/);
    expect(tacIcon(7)).toBe("");
    for (const p of TAC_PATHS) for (const n of p.match(/-?\d+(\.\d+)?/g)) expect(+n).toBeLessThanOrEqual(16);
  });
});

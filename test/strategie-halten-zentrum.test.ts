// @ts-nocheck
import { describe, expect, it, vi } from "vitest";
vi.mock("../public/maps/classic-v3.js", () => import("./fixtures/classic-v3-square.js")); // the rules of the big square: Sand Canyon of 31.12.2026 has none, this is the map before it

vi.setConfig({ testTimeout: 30_000 }); // the files run next to each other; whole matches need longer than the 5 s default
import { existsSync } from "node:fs";
import { createRt, oilDemand, rtApply, rtEntry, rtStep, rtValid } from "../public/rt.js";
import { atGoal, goalAt, targetOf, goalsOf } from "../public/conquer.js";
import { simUnit, statsFor, UNITS } from "../public/sim.js";
import { stratInfo, tacKeyMode } from "../public/tactic-bar.js";
import { oilInfo } from "../public/money-info.js";
import { cardTip } from "../public/card-tip.js";
import { unitBoosts } from "../public/unit-boosts.js";

// "Hold position" (4) and "Conquer" (5), new "Classic" only.
const world = (opts = {}) => { const b = createRt(5, { probe: true, alt: true, factions: ["aegis", "krasny"], ...opts }); b.units = []; b.oil = [1e7, 1e7]; return b; };
const mk = (b, o) => { const u = simUnit(b, { id: b.nid++, ...o }, 0); if (o.hp) u.hp = u.mh = o.hp; b.units.push(u); return u; };
const play = (b, ticks, each) => { const ev = []; for (let i = 0; i < ticks && !b.over; i++) { ev.length = 0; rtStep(b, ev); each?.(i); } };
const inside = (z, u, m = 0) => u.x >= z.x0 - m && u.x <= z.x1 + m && u.y >= z.y0 - m && u.y <= z.y1 + m;

// @ts-ignore
import { sitInfo } from "../public/sit-info.js";
// @ts-ignore
import { goalOn, mapX as minimapX, mapY as minimapY } from "../public/minimap.js";
import { RT as FOGGY } from "../public/rt.js";
FOGGY.fog = true; // these rules rest while the fog is out of the game (test/nebel-aus.test.ts)
describe("hold position", () => {
  it("the machete biker burns 0.25 oil in the new Classic, 0.15 elsewhere (Bene 29.12.2026)", () => {
    for (const [alt, want] of [[true, 0.25], [false, 0.15]]) { const b: any = createRt(5, { factions: ["cartel", "aegis"], probe: true, alt, houses: false }); b.units.length = 0; mk(b, { t: "bik", team: 0, x: 2000, y: 2500 }); expect(oilDemand(b, 0)).toBeCloseTo(want, 6); expect(oilInfo(b, 0, "de").sheet.split("− " + String(want).replace(".", ",")).length).toBe(4); /* sum, use, line of the biker: never rounded apart */ expect(cardTip("bik", "de", b.research[0], "cartel")).toContain(String(want).replace(".", ",")); }
  });
  it("a vehicle that holds burns half the oil, until it is hit (Bene 29.12.2026)", () => {
    const b: any = createRt(5, { factions: ["krasny", "aegis"], probe: true, alt: true, houses: false }), need = () => oilDemand(b, 0); b.units.length = 0; b.oil[0] = 1e6;
    const u = mk(b, { t: "lob", team: 0, x: 2000, y: 2500 }), full = need(); expect(full).toBeGreaterThan(0);
    rtApply(b, 0, { type: "tac", ids: [u.id], mode: 4 }); expect(need()).toBeCloseTo(full / 2, 6);
    b.research[0].walze = true; expect(need()).toBeCloseTo((full * 1.25) / 2, 6); // together with the research
    u.lit = b.tick + 8; expect(need()).toBeCloseTo((full * 1.25 + UNITS.lob.burn) / 2, 6); u.lit = undefined;
    b.tick++; u.ht = b.tick; play(b, 2); expect(u.tac | 0).toBe(0); expect(need()).toBeCloseTo(full * 1.25, 6);
    const s = mk(b, { t: "sol", w: "flame", team: 0, x: 2000, y: 2600 }); s.lit = b.tick + 8; const base = need(); s.tac = 4; expect(need()).toBeCloseTo(base, 6); // a soldier is no vehicle
  });
  it("the unit stands, shoots what comes into range and is free again after the first hit", () => {
    const b = world(), u = mk(b, { t: "sol", w: "ak", team: 0, x: 1500, y: 2500, hp: 1e6 }), v = mk(b, { t: "kol", team: 0, x: 1500, y: 3300, hp: 1e6 });
    expect(rtApply(b, 0, { type: "tac", ids: [u.id, v.id], mode: 4 })).toBeFalsy();
    const at = [u.x, u.y, v.x, v.y];
    play(b, 300);
    expect([u.x, u.y, v.x, v.y]).toEqual(at);
    const far = mk(b, { t: "kol", team: 1, x: 2100, y: 2500, hp: 1e6 }); // in range of the rifle; its shot hits
    play(b, 600);
    expect(far.hp).toBeLessThan(far.mh);
    expect(u.hp).toBeLessThan(u.mh);
    expect(u.tac).toBe(0);
    expect(v.tac).toBe(4); // nobody hit this one
  });
  it("a hit before the order does not end it", () => {
    const b = world(), u = mk(b, { t: "sol", w: "ak", team: 0, x: 1500, y: 2500 });
    u.ht = b.tick; rtApply(b, 0, { type: "tac", ids: [u.id], mode: 4 });
    play(b, 60);
    expect(u.tac).toBe(4);
  });
  it("another order lets it walk again", () => {
    const b = world(), u = mk(b, { t: "sol", w: "ak", team: 0, x: 1500, y: 2500 }), x = u.x;
    rtApply(b, 0, { type: "tac", ids: [u.id], mode: 4 }); play(b, 60); expect(u.x).toBe(x);
    rtApply(b, 0, { type: "tac", ids: [u.id], mode: 0 }); play(b, 120); expect(u.x).not.toBe(x);
  });
});

describe("conquer (Bene 28.12.2026)", () => {
  const ids = (b) => goalsOf(b, 0).map((g) => g.id), idOf = (b, kind, east) => goalsOf(b, 0).find((g) => g.kind === kind && (east === undefined || (g.x > b.w / 2) === east)).id;
  const send = (b, us, to, team = 0) => rtApply(b, team, { type: "tac", ids: us.map((u) => u.id), mode: 5, to });
  const crate = (b, x, y, wait) => { b.drop = { key: "money", x, y, at: b.tick + wait, ct: -1, cs: 0, both: false }; return "d" + b.drop.at; };
  it("goals: the square, hospital, bazaar, two stations, two masts, no other house; the crate as soon as its place is known", () => {
    const b = world(); expect(goalsOf(b, 0).map((g) => g.kind).sort()).toEqual(["bazaar", "fuel", "fuel", "hospital", "mast", "mast", "square"]);
    b.plaza.own = 0; b.posts[0].own = 1; expect(ids(b)).not.toContain("sq"); expect(ids(b)).toContain("p0"); // own ones are no goals, those of the enemy are
    const id = crate(b, 10200, 1500, 4800); expect(ids(b)[0]).toBe(id); expect(goalAt(b, 0, 10200, 1500).kind).toBe("crate"); expect(goalAt(b, 0, 300, 300)).toBe(null);
    b.drop = null; expect(targetOf(b, id)).toBe(null);
  });
  for (const [kind, east] of [["square"], ["hospital"], ["bazaar"], ["fuel", false], ["mast", false], ["fuel", true], ["mast", true]]) it(`soldiers take the ${kind}${east ? " of the other side" : ""} and then fight as usual; tanks patrol, other vehicles get no such order`, () => {
    const b = world({ factions: ["aegis", "krasny"] }), id = idOf(b, kind, east);
    const us = [["sol", "ak"], ["sol", "ak"], ["kol"], ["mas"], ["hmr"]].map(([t, w], i) => mk(b, { t, w, team: 0, x: 1500, y: 1800 + i * 400, hp: 1e6 }));
    expect(send(b, us, id)).toBeFalsy(); let taken = false; const men = us.filter((u) => u.t === "sol"); // of the ground vehicles only tanks get "conquer" (Bene 31.12.2026)
    for (const u of us) expect(u.tac | 0).toBe(u.t === "hmr" ? 0 : 5);
    for (let i = 0; i < 60 * 260 && !taken; i++) { b.oil = [1e7, 1e7]; rtStep(b, []); if (targetOf(b, id).own === 0) taken = true; else for (const u of men) expect(u.tac).toBe(5); }
    expect(taken).toBe(true); for (const u of us) { expect(u.tac | 0).toBe(0); expect(u.to).toBe(undefined); }
  });
  it("an ordinary house stands for its block (Bene 31.12.2026): found under a point, taken house by house, and no arrow for it", () => {
    const b = world(), far = b.hz.mem.map((_, k) => targetOf(b, "h" + k)).filter((g) => g.kind === "house" && g.x > b.w * 0.55), h = far[0];
    expect(far.length).toBeGreaterThan(5); expect(goalsOf(b, 0).some((q) => q.kind === "house" || q.kind === "block")).toBe(false); // (a hundred arrows would hide the field)
    const g = goalAt(b, 0, h.x0 - 40, (h.y0 + h.y1) / 2); expect(g?.kind).toBe("block"); expect(g.ks).toContain(h.k); expect(atGoal(b, g, h.x0 - 40, (h.y0 + h.y1) / 2)).toBe(true);
    for (const k of g.ks) b.hz.own[k] = 0; expect(goalAt(b, 0, h.x, h.y)?.id).not.toBe(g.id); expect(send(b, [mk(b, { t: "sol", w: "ak", team: 0, x: 400, y: 2000 })], g.id)).toBe("goalno"); for (const k of g.ks) b.hz.own[k] = -1; // a block that is all its own is no goal
    const us = [["sol", "ak"], ["sol", "ak"], ["sol", "gur"]].map(([t, w], i) => mk(b, { t, w, team: 0, x: 1500, y: 1800 + i * 400, hp: 1e6 }));
    expect(send(b, us, g.id)).toBeFalsy(); let taken = false;
    for (let i = 0; i < 60 * 400 && !taken; i++) { b.oil = [1e7, 1e7]; rtStep(b, []); if (g.ks.every((k) => b.hz.own[k] === 0)) taken = true; else for (const u of us) expect(u.tac).toBe(5); }
    expect(taken).toBe(true); rtStep(b, []); for (const u of us) { expect(u.tac).toBe(0); expect(u.to).toBe(undefined); }
    expect(sitInfo(b, 0, { key: "block", owner: -1, goal: targetOf(b, g.id) }, "de").sheet).toContain("Punkte");
  });
  it("every kind of soldier reaches every goal, each has a place of its own; no vehicle gets the order", () => {
    const v = world(); expect(send(v, ["bab", "tgr", "hmr", "bik"].map((t, i) => mk(v, { t, team: 0, x: 400, y: 500 + i * 900 })), idOf(v, "square"))).toBe("modeno");
    for (const kind of ["square", "hospital", "bazaar", "fuel", "mast"]) {
      const b = world(), g = targetOf(b, idOf(b, kind)), us = ["ak", "gur", "jav"].map((w, i) => mk(b, { t: "sol", w, team: 0, x: g.x < 6400 ? 400 : 6000, y: 500 + i * 900, hp: 1e6 })); // before the town
      expect(send(b, us, g.id)).toBeFalsy(); if (kind === "square") b.plaza.lock = 1e9; const h = b.hz; const freeze = () => { b.oil = [1e7, 1e7]; if (g.k !== undefined) { h.cs[g.k] = 0; h.own[g.k] = -1; } const p = b.posts.find((z) => z.x === g.x && z.y === g.y); if (p) { p.own = -1; p.p = 0; } }; // nobody takes it, so all have the time to come
      for (let i = 0; i < 60 * 200; i++) { freeze(); rtStep(b, []); }
      expect(us.filter((u) => !atGoal(b, g, u.x, u.y)).map((u) => `${kind} ${u.t} ${u.x | 0} ${u.y | 0}`)).toEqual([]);
      expect(new Set(us.map((u) => `${u.tq.x | 0},${u.tq.y | 0}`)).size).toBe(us.length);
    }
  }, 60000);
  it("the crate: units go there before it lands, wait, take it and are free; lost or taken by the enemy it frees them too", () => {
    const b = world(), us = [0, 1].map((i) => mk(b, { t: "sol", w: "ak", team: 0, x: 8000, y: 1500 + i * 200, hp: 1e6 })), m = b.money[0], id = crate(b, 10200, 1500, 60 * 60);
    expect(send(b, us, id)).toBeFalsy(); play(b, 60 * 58); for (const u of us) { expect(u.tac).toBe(5); expect(Math.hypot(u.x - 10200, u.y - 1500)).toBeLessThan(130); }
    play(b, 60 * 8); expect(b.drop).toBe(null); expect(b.money[0]).toBeGreaterThan(m + 290_000); for (const u of us) expect(u.tac).toBe(0);
    const c = world(), v = mk(c, { t: "sol", w: "ak", team: 0, x: 1500, y: 2500 }), old = crate(c, 10200, 1500, 600); send(c, [v], old); c.drop = null; play(c, 1); expect(v.tac).toBe(0);
    crate(c, 10200, 1500, 9000); expect(send(c, [v], old)).toBe("goalno"); // the order for the last crate does not mean the next one
  });
  it("the player can choose another goal, and another strategy ends it", () => {
    const b = world(), u = mk(b, { t: "sol", w: "ak", team: 0, x: 1500, y: 2500 }), h = idOf(b, "hospital");
    send(b, [u], "sq"); play(b, 30); const was = u.tq; send(b, [u], h); play(b, 30); expect(u.to).toBe(h); expect(u.tq).not.toEqual(was);
    rtApply(b, 0, { type: "tac", ids: [u.id], mode: 0 }); expect([u.tac, u.to]).toEqual([0, undefined]);
  });
  it("helicopters go along and guard, they do not take it", () => {
    const b = world(), u = mk(b, { t: "dro", team: 0, x: 9000, y: 2500, hp: 1e6 }); send(b, [u], "sq"); play(b, 60 * 40);
    expect(inside(b.plaza, u, 60)).toBe(true); expect([u.tac, b.plaza.own]).toEqual([5, -1]); b.plaza.own = 0; play(b, 1); expect(u.tac).toBe(0);
  });
  it("the info window tells of a goal nobody holds that it is free, and how it is taken; the minimap finds the goal under the mouse", () => {
    const b = world(), g = targetOf(b, idOf(b, "hospital")), html = () => sitInfo(b, 0, { key: "hosp", owner: b.hz.own[g.k], goal: targetOf(b, g.id) }, "de").html;
    expect(html()).toContain("Gehört niemandem"); expect(html()).toContain("Einnehmen"); expect(html()).not.toContain("Gegner"); b.hz.own[g.k] = 1; expect(html()).toContain("Gegner heilen");
    const all = goalsOf(b, 0); expect(goalOn(all, 0, 0)).toBe(null); for (const q of all) expect(goalOn(all, minimapX(q.x), minimapY(q.y)).id).toBe(q.id);
  });
  it("new units get the goal until it is taken", () => {
    const b = world(); expect(rtApply(b, 0, { type: "tacnext", mode: 5, to: "p0" })).toBeFalsy(); expect([b.tacNext, b.tacTo]).toEqual([[5, 0], ["p0", null]]);
    play(b, 1); expect(b.tacNext[0]).toBe(5); b.posts[0].own = 0; play(b, 1); expect([b.tacNext[0], b.tacTo[0]]).toEqual([0, null]);
    rtApply(b, 0, { type: "tacnext", mode: 5, to: "sq" }); rtApply(b, 0, { type: "tacnext", mode: 2 }); play(b, 1); expect([b.tacNext[0], b.tacTo[0]]).toEqual([2, null]);
  });
  it("two enemies who cannot see each other round the hospital look for each other", () => {
    const b = world(), g = targetOf(b, idOf(b, "hospital")), u = mk(b, { t: "sol", w: "ak", team: 0, x: g.x0 - 50, y: g.y }), v = mk(b, { t: "sol", w: "rek", team: 1, x: g.x1 + 50, y: g.y });
    send(b, [u], g.id); rtApply(b, 1, { type: "tac", ids: [v.id], mode: 5, to: g.id }); play(b, 60 * 60); expect(u.dead || v.dead || u.hp <= 0 || v.hp <= 0).toBeTruthy();
  });
  it("what the server lets through", () => {
    for (const to of ["sq", "p3", "h258", "d14400"]) { expect(rtValid({ type: "tacnext", mode: 5, to })).toBe(true); expect(rtEntry(5, 0, { type: "tac", ids: [3], mode: 5, to }).a.to).toBe(to); }
    for (const to of [undefined, "x", "p", "h1e9", 4, "sq "]) expect(rtValid({ type: "tacnext", mode: 5, to })).toBe(false);
    expect(rtValid({ type: "tac", ids: [1], mode: 2, to: "sq" })).toBe(false); expect(rtValid({ type: "tacnext", mode: 4 })).toBe(true); expect(rtValid({ type: "tacnext", mode: 8 })).toBe(false);
    const b = world(), u = mk(b, { t: "sol", w: "ak", team: 0, x: 1500, y: 2500 }), ks = targetOf(b, "b0").ks; for (const to of ["p9", "h9999", "b9999", "d5", "h" + ks[0]]) expect(send(b, [u], to), to).toBe("goalno"); for (const k of ks) b.hz.own[k] = 0; expect(send(b, [u], "b0")).toBe("goalno"); for (const k of ks) b.hz.own[k] = -1; expect(send(b, [u], "b0")).toBeFalsy(); // (a single ordinary house is none since 31.12.2026, nor a block that is its own) b.plaza.own = 0; expect(send(b, [u], "sq")).toBe("goalno");
    const o = createRt(5), w = mk(o, { t: "sol", w: "ak", team: 0, x: 1500, y: 2500 }); expect(rtApply(o, 0, { type: "tac", ids: [w.id], mode: 4 })).toBe("bad"); expect(send(o, [w], "sq")).toBe("bad");
  });
});

it("keys 1 to 7 without town control, texts and pictures are there", () => {
  expect([1, 2, 3, 4, 5, 6, 7, 8].map((n) => tacKeyMode("Digit" + n, true))).toEqual([0, 2, 3, 4, 5, 6, 7, null]);
  const b = world(), u = mk(b, { t: "kol", team: 0, x: 600, y: 2500 }); // town control is gone from the new "Classic" (Bene 27.12.2026)
  expect(rtApply(b, 0, { type: "tac", ids: [u.id], mode: 1 })).toBe("bad"); expect(rtApply(b, 0, { type: "tacnext", mode: 1 })).toBe("bad");
  for (const f of ["aegis", "cartel", "krasny", "freedom"]) for (const m of [4, 5, 6, 7]) expect(existsSync(`public/img/strat/${m}-${f}.webp`)).toBe(true);
});

describe("attack is 10 % faster (new \"Classic\" only, Bene 27.12.2026)", () => {
  const way = (mode, t, w, opts = {}, prep) => { const b = world({ houses: false, ...opts }), u = mk(b, { t, w, team: 0, x: 600, y: 2500 }); u.tac = mode; prep?.(b); play(b, 60); const x = u.x; play(b, 60); return u.x - x; };
  it("on the march, on foot and on wheels", () => { for (const [t, w] of [["sol", "ak"], ["kol"], ["dro"]]) expect(way(2, t, w) / way(0, t, w), t).toBeCloseTo(1.1, 1); });
  it("only in attack, only in the new Classic, and gone with the next order", () => {
    const b = world(), u = mk(b, { t: "kol", team: 0, x: 600, y: 2500 }), s = statsFor(b, u).s;
    for (const m of [0, 1, 4, 5]) { u.tac = m; expect(statsFor(b, u).s).toBe(s); }
    u.tac = 2; expect(statsFor(b, u).s).toBeCloseTo(s * 1.1); b.alt = false; expect(statsFor(b, u).s).toBe(s);
  });
  it("the window says so: at the strategy and at the unit", () => {
    for (const [l, word] of [["de", "Tempo"], ["en", "Speed"]]) { expect(stratInfo(2, null, l).html).toContain(`${word}</span><b>+10 %`); expect(stratInfo(0, null, l).html).not.toContain("+10 %"); }
    const u = { t: "kol", id: 1 }; expect(unitBoosts({ u, rush: true, lang: "de" })[0]).toMatchObject({ name: "Strategie Angriff", lines: ["+10 % Tempo"] }); expect(unitBoosts({ u, lang: "de" })).toEqual([]);
  });
});

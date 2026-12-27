// @ts-nocheck
import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { createRt, rtApply, rtStep, rtValid } from "../public/rt.js";
import { simUnit, statsFor } from "../public/sim.js";
import { stratInfo, tacKeyMode } from "../public/tactic-bar.js";
import { unitBoosts } from "../public/unit-boosts.js";

// "Hold position" (4) and "Take the centre" (5), new "Classic" only (Bene 27.12.2026).
const world = (opts = {}) => { const b = createRt(5, { probe: true, alt: true, factions: ["aegis", "krasny"], ...opts }); b.units = []; b.oil = [1e7, 1e7]; return b; };
const mk = (b, o) => { const u = simUnit(b, { id: b.nid++, ...o }, 0); if (o.hp) u.hp = u.mh = o.hp; b.units.push(u); return u; };
const play = (b, ticks, each) => { const ev = []; for (let i = 0; i < ticks && !b.over; i++) { ev.length = 0; rtStep(b, ev); each?.(i); } };
const inside = (z, u, m = 0) => u.x >= z.x0 - m && u.x <= z.x1 + m && u.y >= z.y0 - m && u.y <= z.y1 + m;

describe("hold position", () => {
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

describe("take the centre", () => {
  it("soldiers and tanks go to the square, take it and stay there", () => {
    const b = world(); expect(b.plaza).toBeTruthy();
    const us = [0, 1, 2, 3, 4].map((i) => mk(b, { t: "sol", w: "ak", team: 0, x: 1500, y: 1800 + i * 300, hp: 1e6 })).concat(mk(b, { t: "kol", team: 0, x: 1500, y: 3400, hp: 1e6 }));
    rtApply(b, 0, { type: "tac", ids: us.map((u) => u.id), mode: 5 });
    play(b, 60 * 110);
    for (const u of us) { expect(u.tac).toBe(5); expect(inside(b.plaza, u, 20), `${u.t} ${u.x | 0} ${u.y | 0}`).toBe(true); }
    expect(b.plaza.own).toBe(0);
    const spots = us.map((u) => `${u.x | 0},${u.y | 0}`); expect(new Set(spots).size).toBe(us.length);
    const was = us.map((u) => [u.x, u.y]); play(b, 300);
    us.forEach((u, i) => expect(Math.hypot(u.x - was[i][0], u.y - was[i][1])).toBeLessThan(60));
  });
  it("without a square the order is refused, and the old mode knows neither", () => {
    const b = world(), u = mk(b, { t: "sol", w: "ak", team: 0, x: 1500, y: 2500 }); b.plaza = undefined;
    expect(rtApply(b, 0, { type: "tac", ids: [u.id], mode: 5 })).toBe("bad");
    const o = createRt(5), w = mk(o, { t: "sol", w: "ak", team: 0, x: 1500, y: 2500 });
    for (const mode of [4, 5]) expect(rtApply(o, 0, { type: "tac", ids: [w.id], mode })).toBe("bad");
    for (const mode of [4, 5]) expect(rtValid({ type: "tacnext", mode })).toBe(true);
    expect(rtValid({ type: "tacnext", mode: 6 })).toBe(false);
  });
  it("new units get it too", () => { const b = world(); for (const mode of [4, 5]) { expect(rtApply(b, 0, { type: "tacnext", mode })).toBeFalsy(); expect(b.tacNext[0]).toBe(mode); } });
});

it("keys 1 to 5 without town control, texts and pictures are there", () => {
  expect([1, 2, 3, 4, 5, 6].map((n) => tacKeyMode("Digit" + n, true))).toEqual([0, 2, 3, 4, 5, null]);
  const b = world(), u = mk(b, { t: "kol", team: 0, x: 600, y: 2500 }); // town control is gone from the new "Classic" (Bene 27.12.2026)
  expect(rtApply(b, 0, { type: "tac", ids: [u.id], mode: 1 })).toBe("bad"); expect(rtApply(b, 0, { type: "tacnext", mode: 1 })).toBe("bad");
  for (const f of ["aegis", "cartel", "krasny", "freedom"]) for (const m of [4, 5]) expect(existsSync(`public/img/strat/${m}-${f}.webp`)).toBe(true);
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

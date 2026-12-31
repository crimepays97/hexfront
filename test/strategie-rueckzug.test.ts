// @ts-nocheck
import { describe, expect, it } from "vitest";
import { createRt, rtApply, rtStep, rtValid } from "../public/rt.js";
import { simUnit, statsFor, UNITS } from "../public/sim.js";
import { stratInfo } from "../public/tactic-bar.js";
import { waveList } from "../public/wave-bar.js";
import { unitBoosts } from "../public/unit-boosts.js";
import { HOME_LINE, TAC } from "../public/tactics.js";
import { ROAD_BOUND } from "../public/tank-road.js";

// Defensive stance (6), retreat (7), new "Classic" only (Bene 28.12.2026).
const world = (f = ["aegis", "krasny"]) => { const b = createRt(5, { probe: true, alt: true, factions: f }); b.units = []; b.oil = [1e7, 1e7]; return b; };
const mk = (b, o) => { const u = simUnit(b, { id: b.nid++, ...o }, 0); if (o.hp) u.hp = u.mh = o.hp; b.units.push(u); return u; };
const play = (b, ticks, each) => { const all = []; for (let i = 0; i < ticks && !b.over; i++) { const ev = []; rtStep(b, ev); all.push(...ev); each?.(i); } return all; };
const give = (b, us, mode, team = 0) => rtApply(b, team, { type: "tac", ids: us.map((u) => u.id), mode });
const Y = 2500, shots = (ev, u) => ev.filter((e) => ["fire", "muzzle", "rkt"].includes(e.k) && (e.u?.id ?? e.src) === u.id).length;

describe("defensive stance", () => {
  it("infantry stays, looks where it was heading, reaches 100 further and a hit does not end it", () => {
    const b = world(), u = mk(b, { t: "sol", w: "ak", team: 0, x: 1500, y: Y, hp: 1e6 }), r = statsFor(b, u).r; play(b, 30);
    expect(give(b, [u], TAC.GUARD)).toBeFalsy(); const at = [u.x, u.y], a = u.a;
    expect(statsFor(b, u).r).toBe(r + 100); play(b, 200); expect([u.x, u.y, u.a]).toEqual([...at, a]);
    const e = mk(b, { t: "sol", w: "ak", team: 1, x: u.x + r + 60, y: Y, hp: 1e6 }); e.tac = TAC.HOLD; e.hat = 1e9; play(b, 300); // only in range because of the bonus
    expect(e.hp).toBeLessThan(e.mh); expect([u.x, u.y]).toEqual(at);
    e.x = u.x + 300; play(b, 200); expect(u.hp).toBeLessThan(u.mh); expect(u.tac).toBe(TAC.GUARD); expect([u.x, u.y]).toEqual(at);
    e.hp = 0; play(b, 200); expect(u.a).toBeCloseTo(a); give(b, [u], 0); expect(statsFor(b, u).r).toBe(r); play(b, 60); expect(u.x).not.toBe(at[0]);
  });
  it("only soldiers on foot: the rest of a mixed selection keeps its strategy", () => {
    const b = world(["freedom", "krasny"]), u = mk(b, { t: "sol", w: "gue", team: 0, x: 1500, y: Y }), g = mk(b, { t: "sol", w: "gur", team: 0, x: 1500, y: 3000 }), v = mk(b, { t: "plz", team: 0, x: 1500, y: 3500 }); v.tac = 2;
    expect(give(b, [u, g, v], TAC.GUARD)).toBeFalsy(); expect([u.tac, g.tac | 0, v.tac]).toEqual([TAC.GUARD, 0, 2]); expect(give(b, [g, v], TAC.GUARD)).toBe("modeno");
  });
});

const KINDS = [["sol", "ak"], ["sol", "gur"], ["sol", "jav"], ["kol"], ["zar"], ["mas"], ["mini"], ["tec"], ["nar"], ["bik"], ["btr"], ["bab"], ["vol"], ["dar"], ["plz"], ["hmr"], ["lob"]];
describe("retreat", () => {
  for (const [t, w] of [...KINDS, ["dro"], ["vos"]]) it(`${w ?? t}: runs to the base and never fires until the next order`, () => {
    const at = ROAD_BOUND.has(t) ? 1800 : Y; // tanks drive on the roads only: they start on the northern one
    const b = world(), u = mk(b, { t, w, team: 0, x: 3000, y: at, hp: 1e6 }), foe = mk(b, { t: "kol", team: 1, x: 3300, y: at, hp: 1e6 }), man = mk(b, { t: "sol", w: "ak", team: 1, x: 3200, y: at + 60, hp: 1e6 });
    play(b, 60); b.bullets = []; expect(give(b, [u], TAC.FLEE)).toBeFalsy(); const x = u.x, ev = play(b, 180);
    expect(shots(ev, u)).toBe(0); expect(x - u.x).toBeGreaterThan(t === "mas" ? -150 : statsFor(b, u).s * 2.4); // the heavy walker turns round in a wide arc first
    const more = play(b, 2400); expect(shots(more, u)).toBe(0); expect(Math.abs(u.x - HOME_LINE)).toBeLessThan(120);
    b.units = [u]; u.tac = TAC.FLEE; give(b, [u], 0); const s = u.x; play(b, 240); expect(u.x).toBeGreaterThan(s);
  }, 30000);
});

it("through the town and back out on the own side", () => {
  for (const [t, w] of [["sol", "ak"], ["kol"]]) for (const y of [900, 3700]) {
    const b = world(), u = mk(b, { t, w, team: 0, x: b.w / 2, y, hp: 1e6 }); give(b, [u], TAC.FLEE); play(b, 60 * 120); expect(Math.abs(u.x - HOME_LINE), `${w ?? t} ${y}`).toBeLessThan(80);
  }
}, 120000);

it("without oil nobody retreats; new units kneel but never spawn in a retreat; other modes know none of it", () => {
  const b = world(), v = mk(b, { t: "kol", team: 0, x: 1500, y: Y }); b.oil = [0, 0]; play(b, 5); give(b, [v], TAC.FLEE); const x = v.x; play(b, 60); if (b.dry?.[0]) expect(v.x).toBe(x);
  expect(rtApply(b, 0, { type: "tacnext", mode: TAC.GUARD })).toBeFalsy(); expect(rtApply(b, 0, { type: "tacnext", mode: TAC.FLEE })).toBe("noretreat");
  const o = createRt(5), w = mk(o, { t: "sol", w: "ak", team: 0, x: 1500, y: Y }); for (const m of [6, 7]) expect(rtApply(o, 0, { type: "tac", ids: [w.id], mode: m })).toBe("bad");
  expect(rtValid({ type: "tac", ids: [1], mode: 7 })).toBe(true); expect(rtValid({ type: "tac", ids: [1], mode: 8 })).toBe(false);
});

it("the window names range and speed; a wave shows the new strategies", () => {
  expect(stratInfo(6, null, "de").html).toContain("Reichweite</span><b>+2,9 m"); expect(stratInfo(7, null, "de").html).toContain(">Rückzug<"); expect(stratInfo(7, null, "en").html).toContain(">Retreat<");
  expect(unitBoosts({ u: { t: "sol", w: "ak", id: 1 }, guard: true, lang: "de" })[0]).toMatchObject({ name: "Defensivhaltung", lines: ["+2,9 m Reichweite"] });
  const b = world(), u = mk(b, { t: "sol", w: "ak", team: 0, x: 1500, y: Y }); u.wv = 1; b.waves = [[{ t: 1, n: 1, p: 1 }], []]; give(b, [u], TAC.FLEE); expect(waveList(b, 0)[0].mode).toBe(7);
});

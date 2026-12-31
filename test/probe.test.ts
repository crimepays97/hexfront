// @ts-nocheck
// The mode Classic: "supply drop and rising stakes" (public/probe.js, docs/features/probe-abwurf-akte.md)
import { describe, expect, it } from "vitest";
import { createRt, RT, rtApply, rtStep, spawnOf, tacPrice } from "../public/rt.js";
import { simUnit } from "../public/sim.js";
import { cardPrice } from "../public/rt-cards.js";
import { HOUSE } from "../public/houses.js";
import { actOf, dropGoal, dropStep, LOOT, nextActIn, pointsMult, PROBE } from "../public/probe.js";
import { endLines, lootName, turningPoint } from "../public/probe-ui.js";

const MIN = 3600, D = PROBE.drop, WARN = D.first * MIN - D.warn * 60;
const make = (probe = true, fac = ["aegis", "freedom"]) => createRt(5, { factions: fac, probe });
const man = (b, team, x, y, card = "ak") => { const u = simUnit(b, { id: b.nid++, ...spawnOf(card), team, x, y }, 0); u.born = b.tick; u.card = card; b.units.push(u); return u; };
/** Puts the crate with this content on the ground now. */
const land = (b, key) => { b.tick = D.first * MIN; b.drop = { key, x: b.w / 2, y: b.ch / 2, at: b.tick, ct: -1, cs: 0, both: false }; return b.drop; };
/** Runs only the crate for `secs`; returns the events and what was given. */
const run = (b, secs) => { const ev = [], got = []; for (let i = 0; i < secs * 60; i++) { b.tick++; dropStep(b, ev, (t, k) => got.push([t, k])); } return { ev, got }; };

describe("new Classic: the crate falls between the fronts", () => {
  const alt = (seed = 5) => { const b = createRt(seed, { factions: ["aegis", "freedom"], probe: true, alt: true }); b.units = b.units.filter((u) => u.t === "mgx"); return b; };
  const drop = (b) => { b.tick = WARN; dropStep(b, [], () => {}); return b.drop; };
  it("both sides at home, only their fixed nests outside: the middle of the map", () => {
    const b = alt(); expect(b.units.length).toBeGreaterThan(0); expect(drop(b).x).toBe(b.w / 2);
    const c = alt(); man(c, 0, 0, 900); man(c, 1, c.w, 5000); expect(drop(c).x).toBe(c.w / 2);
  });
  it("exactly half way between the foremost units, not the ones behind, aircraft or the dead; one side at home counts from its base", () => {
    const b = alt(); man(b, 0, 9000, 300); man(b, 0, 4000, 200); man(b, 1, 13000, 5000); man(b, 1, 15000, 300);
    man(b, 0, 12000, 100, "hal"); man(b, 1, 9100, 100, "hal"); man(b, 0, 12500, 50).dead = true;
    expect(drop(b).x).toBe(11000); man(b, 0, 12000, 500); b.tick++; dropStep(b, [], () => {}); expect(b.drop.x).toBe(11000); // it stays where it was announced
    const c = alt(); man(c, 0, 9000, 300); expect(drop(c).x).toBe((9000 + c.w) / 2);
    const e = alt(); man(e, 1, 400, 300); expect(drop(e).x).toBe(200); // the enemy right in front of my base, nobody of mine outside
  });
  it("wherever the fronts are: on free ground, inside the field, not in the outer edge", () => {
    for (let x = -200; x < 20600; x += 260) {
      const b = alt(x + 300); man(b, 0, x, 900); man(b, 1, x, 5000); const d = drop(b);
      expect(d.x).toBe(Math.min(b.w, Math.max(0, x))); expect(d.y).toBeGreaterThanOrEqual(Math.floor(b.ch * D.edge)); expect(d.y).toBeLessThanOrEqual(b.ch * (1 - D.edge));
      expect(b.city.some((c) => !c.dead && Math.abs(c.x - d.x) < c.hw + 40 && Math.abs(c.y - d.y) < c.hh + 40)).toBe(false);
      expect(b.posts.some((z) => Math.hypot(z.x - d.x, z.y - d.y) < 200)).toBe(false);
    }
  }, 30_000); // many matches are built: longer than 5 s with the map of 31.12.2026
});

describe("Classic: off", () => {
  it("draws no random number and leaves the points alone", () => {
    const b = make(false), before = b.rng.toString();
    b.tick = WARN; const ev = []; dropStep(b, ev, () => { throw new Error("must not give"); });
    expect(ev).toEqual([]); expect(b.drop).toBeUndefined(); expect(b.vouch).toBeUndefined(); expect(b.rng.toString()).toBe(before);
    for (const t of [0, 9 * MIN, 20 * MIN]) expect(pointsMult(b, t)).toBe(1);
  });
  it("is never on for two against two", () => {
    expect(createRt(5, { players: 4, factions: ["aegis", "krasny", "cartel", "freedom"], probe: true }).probe).toBeUndefined();
  });
});

describe("Classic: rising stakes", () => {
  it("changes the factor exactly at minutes 8 and 14", () => {
    const b = make();
    expect([0, 8 * MIN - 1, 8 * MIN, 14 * MIN - 1, 14 * MIN, 29 * MIN].map((t) => pointsMult(b, t))).toEqual([0.5, 0.5, 1.5, 1.5, 3, 3]);
    expect(actOf(8 * MIN)).toBe(1); expect(nextActIn(7 * MIN)).toBeCloseTo(60); expect(nextActIn(15 * MIN)).toBeNull();
  });
  it("counts for a breakthrough too", () => {
    const walk = (probe) => { const b = make(probe); man(b, 0, RT.w - RT.zone + 5, 2500); const t0 = b.town[0]; for (let i = 0; i < 5; i++) rtStep(b, []); return b.town[0] - t0; };
    expect(walk(false)).toBe(HOUSE.through[1]); expect(walk(true)).toBe(HOUSE.through[1] * 0.5);
  });
});

describe("Classic: supply crate", () => {
  it("is announced 80 s before, on the middle line, away from walls, every 3 minutes, never the same content twice in a row", () => {
    const b = make(); let last = null; const ev = [];
    for (let n = 0; n < 6; n++) {
      b.tick = WARN + n * D.every * MIN; dropStep(b, ev, () => {});
      expect(b.drop.at - b.tick).toBe(D.warn * 60); expect(b.drop.x).toBe(b.w / 2); expect(b.drop.key).not.toBe(last); last = b.drop.key;
      expect(b.city.some((c) => Math.abs(c.x - b.drop.x) < c.hw + 40 && Math.abs(c.y - b.drop.y) < c.hh + 40)).toBe(false);
    }
    expect(ev.filter((e) => e.k === "dropwarn")).toHaveLength(6);
  });
  it("goes to the side that stands alone at it for 5 s, not before the landing", () => {
    const b = make(), d = land(b, "money"); man(b, 1, d.x + 40, d.y);
    d.at += 120; expect(run(b, 1.9).got).toEqual([]); expect(d.cs).toBe(0);
    expect(run(b, 4.5).got).toEqual([]); const r = run(b, 1); expect(r.got).toEqual([[1, "money"]]); expect(b.drop).toBeNull();
  });
  it("does not move while both sides are there, and is lost after 90 s", () => {
    const b = make(), d = land(b, "money"); man(b, 0, d.x - 40, d.y); man(b, 1, d.x + 40, d.y);
    const r = run(b, D.stay - 1); expect(r.got).toEqual([]); expect(d.both).toBe(true); expect(d.cs).toBe(0);
    const e = run(b, 2); expect(e.got).toEqual([]); expect(b.drop).toBeNull(); expect(e.ev.map((x) => x.k)).toEqual(["droplost"]);
  });
  it("cannot be taken by a unit in attack mode or an aircraft", () => {
    const b = make(), d = land(b, "money"); man(b, 0, d.x, d.y).tac = 2; man(b, 0, d.x, d.y, "dro");
    expect(run(b, 8).got).toEqual([]);
  });
  it("pulls only units near by", () => {
    const b = make(); b.city = []; const d = land(b, "money");
    const near = man(b, 0, d.x - 500, d.y), far = man(b, 0, d.x - D.pull - 50, d.y), there = man(b, 0, d.x - 20, d.y);
    expect(dropGoal(b, near).x).toBeLessThan(d.x); expect(dropGoal(b, far)).toBeNull(); expect(dropGoal(b, there).hold).toBe(true);
  });
  const take = (key, fac) => { const b = make(true, fac), d = land(b, key); b.tick--; for (let i = 0; i < 3; i++) man(b, 0, d.x, d.y + i * 20); const was = { money: b.money[0], town: b.town[0], oil: b.oil[0], chips: b.chips[0], scrap: b.scrap?.[0] }; const ev = []; for (let i = 0; i < 6 * 60 && !ev.some((e) => e.k === "dropget"); i++) rtStep(b, ev); expect(ev.some((e) => e.k === "dropget" && e.team === 0)).toBe(true); return { b, was, ev }; };
  it("books every content once", () => {
    let r = take("money"); expect(r.b.money[0] - r.was.money).toBeGreaterThanOrEqual(300_000);
    r = take("points"); expect(r.b.town[0] - r.was.town).toBeGreaterThanOrEqual(75);
    r = take("supply"); expect(r.b.chips[0] - r.was.chips).toBe(150); expect(r.b.oil[0]).toBeGreaterThan(r.was.oil + 400);
    r = take("supply", ["freedom", "aegis"]); expect(r.b.scrap[0] - r.was.scrap).toBeGreaterThanOrEqual(1000); expect(r.b.chips[0]).toBe(r.was.chips);
    for (const [fac, k] of Object.entries(PROBE.loot.tank)) { r = take("tank", [fac, "aegis"]); expect(r.ev.filter((e) => e.k === "spawn" && e.u.card === k && e.u.team === 0)).toHaveLength(1); }
  });
  it("the free strike takes its price off once", () => {
    const { b } = take("strike"); expect(tacPrice(b, 0, "strike")).toBe(0); expect(tacPrice(b, 1, "strike")).toBe(cardPrice("strike")); expect(tacPrice(b, 0, "nuke")).toBe(cardPrice("nuke") - 500_000);
    const m = b.money[0]; expect(rtApply(b, 0, { type: "strike", x: 5000, y: 2000 })).toBeNull(); expect(b.money[0]).toBe(m); expect(tacPrice(b, 0, "strike")).toBe(cardPrice("strike"));
  });
});

describe("Classic: words", () => {
  it("names every content in both languages", () => { for (const l of ["de", "en"]) for (const k of LOOT) for (const f of ["aegis", "freedom", null]) expect(lootName(k, l, f, 1.5, (c) => c)).toMatch(/\S/); });
  const series = Array.from({ length: 40 }, (_, i) => ({ t: i * 300, houses: i < 20 ? [15, 15] : i < 26 ? [15 + (i - 19) * 2, 15 - (i - 19) * 2] : [27, 3] }));
  it("finds the 40 s that decided the match", () => {
    expect(turningPoint(series, 0)).toMatchObject({ got: 12, lost: 12 }); expect(turningPoint(series.slice(0, 20), 0)).toBeNull(); expect(turningPoint([{ t: 0 }], 0)).toBeNull();
  });
  it("speaks of a near miss only when it was one", () => {
    const at = (a, z, me) => endLines({ series: [], town: [a, z] }, { lang: "de", me, winner: 0, wins: [2, 1] });
    expect(at(4000, 3786, 1)).toEqual({ swing: "", near: "Es fehlten 214 Punkte.", today: "Heute 1 : 2" }); expect(at(4000, 3000, 1).near).toBe(""); expect(at(3000, 3100, 1).near).toBe("");
  });
});

// @ts-nocheck
// The mode "Classic Alternativ" (public/squad.js, docs/features/classic-alternativ.md): no standing order, every unit is bought once and stays.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { goalOf } from "../public/houses.js";
import { clampSpawnY, createRt, deployCheck, deployCost, fieldCount, RT, rtApply, rtEntry, rtPreview, rtStep, rtValid, tacPrice } from "../public/rt.js";
import { SQUAD, squadLine, squadSpots } from "../public/squad.js";
import { unitChips, unitPrice } from "../public/rt-cards.js";
import { waveList } from "../public/wave-bar.js";
import { botPlan } from "../public/rt-bot.js";
import { handOf, SIT } from "../public/situation.js";

it("the target is what all houses are worth, times 40 (Ben 30.12.2026)", () => {
  const b = createRt(5, { factions: ["aegis", "krasny"], probe: true, alt: true }), old = createRt(5, { factions: ["aegis", "krasny"], probe: true });
  expect(goalOf(b)).toBe(12500); expect(goalOf(old)).toBe(4500);
  b.town[0] = 12499; rtStep(b, []); expect(b.over).toBeFalsy();
  b.town[0] = 12500; rtStep(b, []); expect(b.over).toBeTruthy();
});
const make = (fac = ["aegis", "krasny"]) => createRt(5, { factions: fac, probe: true, alt: true });
const mine = (b, t = 0) => b.units.filter((u) => u.team === t && u.born !== undefined && !u.dead);
const run = (b, n) => { const ev = []; for (let i = 0; i < n; i++) rtStep(b, ev); return ev; };

describe("Classic Alternativ: the switch", () => {
  it("only exists together with Classic, never for two against two", () => {
    expect(createRt(5, { alt: true }).alt).toBeUndefined();
    expect(createRt(5, { players: 4, factions: ["aegis", "krasny", "cartel", "freedom"], probe: true, alt: true }).alt).toBeUndefined();
    const c = createRt(5, { factions: ["aegis", "krasny"], probe: true });
    expect(c.alt).toBeUndefined(); expect(c.research[0]).toEqual({}); expect(rtApply(c, 0, { type: "deploy", units: { ak: 1 } })).toBe("bad");
  });
  it("has no standing order and no instant order", () => {
    const b = make();
    expect(rtApply(b, 0, { type: "queue", key: "ak", d: 1 })).toBe("bad"); expect(rtApply(b, 0, { type: "now", key: "ak", d: 1 })).toBe("bad");
    run(b, RT.ticks + 5); expect(mine(b)).toHaveLength(0);
  });
});

describe("Classic Alternativ: buying", () => {
  it("costs a fifth, money and microchips, also after a research", () => {
    const b = make();
    expect(["kol", "dro", "dar"].map((k) => unitPrice(k, "aegis", b.research[0]))).toEqual([120_000, 150_000, 250_000]); expect(unitPrice("kol", "aegis", {})).toBe(530_000); // own prices (Bene 27.12.2026)
    for (const k of ["gl", "mas", "med"]) expect(unitPrice(k, "aegis", b.research[0])).toBe(Math.round(unitPrice(k, "aegis", {}) / 5));
    for (const k of ["ak", "mas", "jav"]) { expect(unitChips(k, "aegis", b.research[0])).toBe(Math.ceil(unitChips(k, "aegis", {}) / 5)); }
    b.works[0].fact = 1; b.money[0] = 1e7; run(b, 2); expect(b.research[0]).toMatchObject({ spot: SQUAD.price, fd: 1 });
  });
  it("shows the price of a strike the match really takes, in the choice before it and in the simulator (Bene 29.12.2026: Gunship stood at 1.5 million)", () => {
    const b = make(); expect(["strike", "emp", "gunship"].map((k) => tacPrice(b, 0, k))).toEqual([100_000, 50_000, 500_000]);
    const src = (f: string) => readFileSync(`public/${f}`, "utf8");
    for (const f of ["tac-pick.js", "duel-view.js"]) { expect(src(f)).toMatch(/priceIn\(/); expect(src(f)).not.toMatch(/cardPrice/); }
    expect(src("game.js")).toMatch(/tacUpdate\(\{alt:ROOMALT,/);
  });
  it("puts a single unit exactly on the middle of the line in the next step, paid once, as a wave of its own (Bene 01.01.2027)", () => {
    const b = make(); rtApply(b, 0, { type: "spawn", y: 1500 }); const m = b.money[0], p = unitPrice("ak", "aegis", b.research[0]);
    expect(rtApply(b, 0, { type: "deploy", units: { ak: 1 }, y1: 1000, y2: 2000 })).toBeNull(); expect(b.money[0]).toBe(m - p);
    run(b, 1); expect(mine(b)).toHaveLength(1); expect(Math.abs(mine(b)[0].y - clampSpawnY(1500))).toBeLessThan(5); expect(waveList(b, 0).map((w) => [w.num, w.n])).toEqual([[1, 1]]);
    run(b, RT.ticks); expect(mine(b)).toHaveLength(1); // no second one with the tick
  });
  it("puts a group round the middle of its line, as a wave with its own number", () => {
    const b = make(); b.research[0].tr = 2; b.money[0] = 1e7; rtApply(b, 0, { type: "spawn", y: 400 });
    for (const y of [3000, 4000]) expect(rtApply(b, 0, { type: "deploy", units: { ak: 5, snp: 2 }, y1: y + 700, y2: y })).toBeNull(); // both in one step
    run(b, 1); const w = waveList(b, 0);
    expect(w.map((x) => [x.num, x.n, x.left])).toEqual([[2, 7, null], [1, 7, null]]);
    const ys = mine(b).filter((u) => u.wv === 1).map((u) => u.y); expect(Math.abs((Math.min(...ys) + Math.max(...ys)) / 2 - 3350)).toBeLessThan(5); expect(Math.abs(Math.max(...ys) - Math.min(...ys) - 700)).toBeLessThan(10);
    expect(rtApply(b, 0, { type: "tac", ids: w[0].ids, mode: 2 })).toBeNull(); expect(waveList(b, 0)[0].mode).toBe(2);
  });
  it("refuses what is too dear, too much for a squad, of another faction or over the limit of the field", () => {
    const b = make(); b.chips[0] = 1e6;
    expect(deployCheck(b, 0, { tgr: 1 })).toBe("faction"); expect(deployCheck(b, 0, { ak: 51 })).toBe("squadfull"); expect(deployCheck(b, 0, {})).toBe("bad");
    b.money[0] = 10; expect(deployCheck(b, 0, { ak: 1 })).toBe("money");
    b.money[0] = 1e8; for (const n of [50, 50]) expect(rtApply(b, 0, { type: "deploy", units: { ak: n } })).toBeNull();
    expect(SQUAD.cap).toBe(100); expect(fieldCount(b, 0)).toBe(100); expect(rtApply(b, 0, { type: "deploy", units: { ak: 1 } })).toBe("fieldfull"); // counts what is on its way
    run(b, 1); expect(fieldCount(b, 0)).toBe(100); mine(b)[0].dead = true; expect(deployCheck(b, 0, { ak: 1 })).toBeNull();
  });
  it("counts the points of the tiers on the field, in the queue the tiers of the new Classic (Bene 29.12.2026)", () => {
    const put = (fac: string, units: any) => { const b = createRt(5, { factions: [fac, "aegis"], probe: true, alt: true }); b.money[0] = 1e9; b.chips[0] = b.scrap[0] = 1e6; b.research[0] = { ...b.research[0], tr: 4 }; expect(rtApply(b, 0, { type: "deploy", units })).toBeNull(); const before = fieldCount(b, 0); run(b, 1); return [before, fieldCount(b, 0), b]; };
    expect(put("aegis", { ak: 2, hmr: 2, kol: 1, mas: 1 }).slice(0, 2)).toEqual([20, 20]); // 2 + 6 + 5 + 7
    expect(put("krasny", { snk: 4, flame: 2, rek: 3 }).slice(0, 2)).toEqual([16, 16]); // 4 + 6 + 6: every recruit counts, two a card
    const b = put("aegis", { mas: 7 })[2]; expect(rtApply(b, 0, { type: "deploy", units: { mas: 7 } })).toBeNull(); // 98
    expect(deployCheck(b, 0, { hmr: 1 })).toBe("fieldfull"); expect(deployCheck(b, 0, { ak: 2 })).toBeNull(); expect(deployCheck(b, 0, { ak: 3 })).toBe("fieldfull");
    expect(deployCheck(put("krasny", { snk: 1 })[2], 0, { snk: 50 })).toBeNull(); // 50 points in one queue
  });
  it("previews an order without touching the match", () => {
    const b = make(), m = b.money[0], p = rtPreview(b, 0, [{ type: "deploy", units: { ak: 2 } }]);
    expect(p.money[0]).toBeLessThan(m); expect(fieldCount(p, 0)).toBe(2); expect(b.money[0]).toBe(m); expect(b.calls).toEqual([]); expect(b.st.bought[0].ak).toBeUndefined();
  });
  it("only lets well-formed orders through", () => {
    for (const a of [{ units: {} }, { units: { ak: 0 } }, { units: { ak: 1.5 } }, { units: { nope: 1 } }, { units: { __proto__x: 1 } }, { units: [1] }, { units: null }, { units: { ak: 101 } }, { units: { ak: 1 }, y1: 5 }, { units: { ak: 1 }, y1: -1, y2: 5 }]) expect(rtValid({ type: "deploy", ...a })).toBe(false);
    expect(rtEntry(9, 0, { type: "deploy", units: { ak: 2 }, y1: 10.4, y2: 900, x: 1 })).toEqual({ tick: 9, team: 0, a: { type: "deploy", units: { ak: 2 }, y1: 10, y2: 900 } });
  });
});

describe("Classic Alternativ: units stay", () => {
  it("outlives the seven waves of Classic", () => {
    const b = make(); rtApply(b, 0, { type: "deploy", units: { ak: 1 } }); run(b, 1); const u = mine(b)[0]; u.hp = u.mh = 1e9;
    b.tick = RT.lifeCycles * RT.ticks * 3 - 1; const ev = run(b, 2); expect(ev.some((e) => e.k === "expire")).toBe(false); expect(b.units.includes(u)).toBe(true);
  });
});

describe("Classic Alternativ: the line", () => {
  it("is put in order, kept on the field and never shorter than seven units", () => {
    expect(squadLine(2000, 1000, [0, RT.h])).toEqual([1000, 2000]);
    for (const y of [0, 900, RT.h]) { const [a, z] = squadLine(y, y, [0, RT.h]); expect(z - a).toBe(SQUAD.min); expect(a).toBeGreaterThanOrEqual(SQUAD.edge); expect(z).toBeLessThanOrEqual(RT.h - SQUAD.edge); }
  });
  it("spreads every row evenly over the line; a longer line takes more units into a row", () => {
    expect(squadSpots({ ak: 1 }, 1000, 3000)).toEqual([{ key: "ak", row: 0, y: 2000 }]); expect(squadSpots({ ak: 2 }, 1000, 3000).map((s) => s.y)).toEqual([1000, 3000]); expect(squadSpots({ ak: 3 }, 1000, 3000).map((s) => s.y)).toEqual([1000, 2000, 3000]);
    const rows = (y2) => Math.max(...squadSpots({ ak: 14 }, 1000, y2).map((s) => s.row)) + 1; expect([rows(1504), rows(2200)]).toEqual([2, 1]);
  });
  it("lets them out at the tunnel exit the side has chosen", () => {
    const b = make(["freedom", "krasny"]); b.units.push({ id: b.nid++, t: "tex", team: 0, x: 2000, y: 900, hp: 100, mh: 100, cd: 0, gi: 1 });
    expect(rtApply(b, 0, { type: "deploy", units: { gue: 1 }, y1: 3000, y2: 4000 })).toBeNull(); run(b, 1); const u = mine(b).find((q) => q.t === "sol"); expect(Math.hypot(u.x - 2000, u.y - 900)).toBeLessThan(60);
  });
  it("puts armour in front and never two units on one spot", () => {
    const s = squadSpots({ snp: 3, kol: 2, ak: 9 }, 1000, 1504);
    expect(s).toHaveLength(14); expect(s.slice(0, 2).map((x) => x.key)).toEqual(["kol", "kol"]); expect(s.at(-1).key).toBe("snp"); expect(new Set(s.map((x) => `${x.row}:${x.y}`)).size).toBe(14);
  });
});

describe("Classic Alternativ: cards and bot", () => {
  it("never deals a card about the standing order, and always three", () => {
    const b = make();
    for (const [, s] of SIT.window) { b.tick = s * 60 - 1; run(b, 2); for (const t of [0, 1]) { const c = handOf(b.sit.open, t); expect(c).toHaveLength(3); expect(new Set(c).size).toBe(3); for (const k of ["rearm", "twice", "post", "market", "last"]) expect(c).not.toContain(k); } b.sit.open = null; }
  });
  it("the bot buys squads the rules accept, for every faction and level", () => {
    for (const fac of ["aegis", "krasny", "cartel", "freedom"]) for (const lv of ["easy", "medium", "hard", "veryhard"]) {
      const b = make(["aegis", fac]), memo = {}; let got = 0;
      for (let i = 0; i < 8; i++) { /* 40 s: the easy bot of Krasny Vektor has the money for its first squad after about 25 s */ for (const a of botPlan(b, 1, () => 0.4, lv, memo)) { expect(a.type).not.toBe("queue"); expect(rtValid(a)).toBe(true); const e = rtApply(b, 1, a); if (a.type === "deploy") { expect(e).toBeNull(); got++; } } run(b, 300); }
      expect(got, `${fac} ${lv}`).toBeGreaterThan(0); expect(fieldCount(b, 1)).toBeLessThanOrEqual(SQUAD.cap);
    }
  }, 30_000); // sixteen matches: about 5 s alone
});

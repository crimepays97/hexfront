import { describe, expect, it } from "vitest";
import { DUEL, NO_EFFECT, Series, cleanSetup, costOf, countOf, duelCards, duelNodes, duelStep, setUp, tally, toggleResearch } from "../public/duel-sim.js";

const side = (fac: string | null, units: Record<string, number>, res: Record<string, boolean> = {}) => ({ fac, units, res });
const make = (a: any, b: any, gap = 900) => cleanSetup({ gap, sides: [a, b] });
const play = (s: any, seed = 1, swap = false) => { const f: any = setUp(s, seed, swap); while (!f.over) duelStep(f, []); return f; };
const digest = (f: any) => JSON.stringify([f.over, f.b.tick, f.men.map((m: any) => [m.k, m.side, Math.round(m.u.hp * 100), Math.round(m.u.x)])]);

describe("duel simulator", () => {
  it("fields every card for both teams, with every research on", () => {
    for (const fac of ["aegis", "cartel", "krasny", "freedom", null]) {
      const res = Object.fromEntries(duelNodes(fac).map((n: any) => [n.k, true]));
      const units = Object.fromEntries(duelCards(fac).map((k: string) => [k, 1]));
      const s = make(side(fac, units, res), side(fac, units, res)), f: any = setUp(s, 3);
      for (const t of [0, 1]) expect(new Set(f.men.filter((m: any) => m.side === t).map((m: any) => m.k))).toEqual(new Set(duelCards(fac)));
      for (let i = 0; i < 120; i++) duelStep(f, []);
      for (const m of f.men) expect(Number.isFinite(m.u.x + m.u.hp), m.k).toBe(true);
    }
  }, 30000);

  it("gives the same fight for the same seed, and an even one for equal armies", () => {
    const s = make(side("aegis", { ak: 5, kol: 1 }), side("aegis", { ak: 5, kol: 1 }));
    expect(digest(play(s, 7))).toBe(digest(play(s, 7)));
    const S = new Series(s, 40); S.step(1e9); const q = S.sum();
    expect(q.n).toBe(40);
    expect(Math.abs(q.wins[0] - q.wins[1])).toBeLessThanOrEqual(20);
  }, 30000);

  it("keeps the teams apart when the sides of the field are swapped", () => {
    const s = make(side("aegis", { kol: 3 }), side("cartel", { uzi: 3 }));
    for (const swap of [false, true]) { const f = play(s, 2, swap); expect(f.over.winner).toBe(0); expect(tally(f)[0].kol.n).toBe(3); expect(tally(f)[1].uzi.alive).toBe(0); }
  });

  it("lets research decide a fight, and marks only those without effect as such", () => {
    const S = (res: any) => { const q = new Series(make(side("aegis", { kol: 5 }), side("krasny", { zar: 4 }, res)), 10); q.step(1e9); return q.sum().wins[1]; };
    expect(S({ walze: true })).toBeGreaterThan(S({}));
    for (const fac of ["aegis", "cartel", "krasny", "freedom"]) {
      const army = Object.fromEntries(duelCards(fac).map((k: string) => [k, 2]));
      const plain = { gap: 900, sides: [side(fac, army), side("aegis", { ak: 10, kol: 3, dro: 2 })] };
      const base = digest(play(cleanSetup(plain), 5));
      for (const n of duelNodes(fac)) if (NO_EFFECT.has(n.k)) {
        const raw: any = structuredClone(plain); raw.sides[0].res = { [n.k]: true }; // the bare research, without what it needs
        expect(digest(play(raw, 5)), n.k).toBe(base);
      }
    }
  }, 60000);

  it("switches research like a match: with its needs, one top of a fork", () => {
    const need = duelNodes("krasny").find((n: any) => n.req.length)!, on = toggleResearch({}, need.k, "krasny");
    for (const r of need.req) expect(on[r]).toBe(true);
    expect(toggleResearch(on, need.req[0], "krasny")[need.k]).toBeUndefined();
    for (const fac of ["aegis", "cartel", "krasny", "freedom"]) {
      const forks: Record<string, any[]> = {}; for (const n of duelNodes(fac)) if (n.fork) (forks[n.fork] ??= []).push(n);
      for (const [a, b] of Object.values(forks)) if (b) { const r = toggleResearch(toggleResearch({}, a.k, fac), b.k, fac); expect([!!r[a.k], !!r[b.k]]).toEqual([false, true]); }
    }
  });

  it("cleans what comes out of the storage and counts the costs", () => {
    const s = cleanSetup({ gap: 1e9, sides: [side("aegis", { ak: 999, kol: 999, mas: 999, zar: 5, nope: 3 }), { fac: "x" }] });
    expect(s.gap).toBe(DUEL.gapMax); expect(s.sides[0].units.zar).toBeUndefined(); expect(countOf(s.sides[0])).toBe(DUEL.perTeam);
    expect(cleanSetup(null).sides.length).toBe(2); expect(cleanSetup({ sides: [null, 3] }).sides.length).toBe(2);
    expect(costOf(side("aegis", { ak: 2 })).money).toBe(2 * costOf(side("aegis", { ak: 1 })).money);
  });

  it("calls in the tactical strikes, for the right team, and counts what they did", () => {
    for (const k of ["strike", "gunship", "nuke"]) for (const swap of [false, true]) {
      const s = make({ ...side("aegis", { ak: 4 }), tac: { [k]: 1 } }, side("krasny", { rek: 6, zar: 1 }), 3000), f = play(s, 4, swap), row: any = tally(f)[0][k];
      expect(row, k).toMatchObject({ n: 1, tac: 1 }); expect(row.dmg, k).toBeGreaterThan(0); expect(tally(f)[1][k as any]).toBeUndefined();
      expect(costOf(s.sides[0]).tac).toBeGreaterThan(0);
    }
    const e = make({ ...side("aegis", { ak: 4 }), tac: { emp: 9 } }, side("krasny", { zar: 2 }));
    expect(e.sides[0].tac.emp).toBe(DUEL.perTac); expect((tally(play(e))[0].emp as any).n).toBeGreaterThan(0);
    expect(cleanSetup({ gap: 900, sides: [{ fac: null, tac: { foo: 2, nuke: -1 } }, {}] }).sides[0].tac).toEqual({});
  }, 30000);
  it("lets a side fight with strikes alone", () => {
    const won = play(make({ ...side("aegis", {}), tac: { nuke: 1 } }, side("krasny", { rek: 3 }))); expect(won.over.winner).toBe(0);
    const lost = play(make({ ...side("aegis", {}), tac: { emp: 1 } }, side("krasny", { lob: 1 }))); expect(lost.over.winner).toBe(1);
  }, 30000);
});

it("takes a unit out of the fight, a squad as a whole, the others stay (Bene 27.12.2026)", async () => {
  // @ts-ignore browser module
  const { takeOut, setUp: stand, duelStep: go, emptySide: side } = await import("../public/duel-sim.js");
  const f = stand({ gap: 1000, sides: [{ ...side("krasny"), units: { rek: 2, zar: 1 } }, { ...side("freedom"), units: { gue: 3 } }] });
  const before = f.b.units.length, squad = f.men.filter((m: any) => m.k === "rek"), rest = f.b.units.filter((u: any) => u.card !== "rek").map((u: any) => [u.id, u.x, u.y]);
  expect(takeOut(f, squad[0].u.id)).toEqual({ side: 0, k: "rek" });
  expect(f.b.units.length).toBe(before - squad.length / 2);
  expect(f.b.units.filter((u: any) => u.card !== "rek").map((u: any) => [u.id, u.x, u.y])).toEqual(rest);
  for (let i = 0; i < 200; i++) go(f); // in the middle of the fight too
  const g = f.men.find((m: any) => m.side === 1 && !m.u.dead); if (g) expect(takeOut(f, g.u.id)).toEqual({ side: 1, k: "gue" });
  for (let i = 0; i < 60 * 185 && !f.over; i++) go(f);
  expect(f.over).toBeTruthy(); expect(takeOut(f, -5)).toBeNull();
});

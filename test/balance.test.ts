import { describe, expect, it } from "vitest";
import { applyAction, baseDamage, bounty, createGame, manpower, MAX_STRUCTURES, stakes, START_HP, startIfFull, type Action, type Game, type Team } from "../src/game/rules";
import { CLEANUP_SECONDS, createBattle, levelFactor, MAX_SECONDS, outcome, runBattle, type SimInput } from "../public/sim.js";

const one = { sol: 1, kol: 1, mor: 1, dro: 1, flak: 1, mg: 1, mini: 1, pak: 1 };
const lv = [one, one];
const sol = (id: number, team: number, x: number, y: number): SimInput => ({ id, t: "sol", w: "ak", team, x, y });

describe("battle: abandoned machines and air strikes", () => {
  it("lets the side that holds the field destroy abandoned machines", () => {
    const ros = [[sol(1, 0, 900, 800), sol(2, 0, 900, 860), sol(3, 0, 900, 920)], [{ id: 10, t: "mor", team: 1, x: 1300, y: 860, empty: true }]];
    const b = runBattle(createBattle(ros, lv, 1));
    expect(b.t).toBeLessThan(CLEANUP_SECONDS + 1);
    expect(outcome(b)[1]).toEqual([]);
  });

  it("stops after a few seconds when the machines cannot be reached", () => {
    // an MG nest never moves and the empty tank stands far out of its range
    const ros = [[{ id: 1, t: "mg", team: 0, x: 300, y: 800 }], [{ id: 10, t: "kol", team: 1, x: 2100, y: 800, empty: true }]];
    const b = runBattle(createBattle(ros, lv, 1));
    expect(b.t).toBeGreaterThan(CLEANUP_SECONDS);
    expect(b.t).toBeLessThan(CLEANUP_SECONDS + 1);
    expect(b.timeout).toBeFalsy();
    expect(outcome(b)[1]).toHaveLength(1);
  });

  it("makes an air strike deadly for artillery", () => {
    const ros = [[sol(1, 0, 300, 800)], [{ id: 10, t: "mor", team: 1, x: 2100, y: 800 }]];
    const b = runBattle(createBattle(ros, lv, 1, [], [{ team: 0, x: 2100, y: 800 }]));
    expect(outcome(b)[1].find((s) => s.id === 10)).toBeUndefined();
    expect(b.stat.strike0.kills).toBeGreaterThanOrEqual(1);
  });

  it("counts a crew that dies inside its vehicle as kills", () => {
    const ros = [[sol(1, 0, 300, 800)], [{ id: 10, t: "mor", team: 1, x: 2100, y: 800, crew: [{ id: 11 }, { id: 12 }, { id: 13 }] }]];
    const b = runBattle(createBattle(ros, lv, 1, [], [{ team: 0, x: 2100, y: 800 }]));
    expect(b.stat.strike0.kills).toBe(4);
  });
});

describe("rules: stakes and timeouts", () => {
  it("lets late rounds cost more than early ones", () => {
    expect(stakes(1)).toBe(0.5);
    expect(baseDamage(1, 0)).toBe(1);
    expect(baseDamage(2, 4)).toBe(3);
    expect(baseDamage(10, 20)).toBe(37);
  });

  it("counts manpower: a soldier 1, a machine its crew", () => {
    expect([manpower("sol"), manpower("kol"), manpower("mg"), manpower("dro")]).toEqual([1, 3, 2, 2]);
  });

  it("makes veterans stronger and pays more for them", () => {
    expect([levelFactor(1), levelFactor(3), levelFactor(5), levelFactor(9)]).toEqual([1, 1.5, 2, 2]);
    expect([bounty(500_000, 1), bounty(500_000, 2), bounty(500_000, 5)]).toEqual([0, 75_000, 300_000]);
    const ros = [[{ id: 1, t: "kol", team: 0, x: 600, y: 800, lv: 5 }], [{ id: 2, t: "kol", team: 1, x: 1300, y: 800 }]];
    const b = createBattle(ros, lv, 1);
    expect(b.units.map((u) => u.mh)).toEqual([1400, 700]);
  });

  it("allows at most five buildings on the field", () => {
    const g0 = createGame();
    g0.players = [{ name: "a", token: "a" }, { name: "b", token: "b" }];
    startIfFull(g0);
    g0.sup = [20_000_000, 20_000_000];
    const run = (g: Game, ...a: Action[]) => a.reduce((s, x) => applyAction(s, 0, x), g);
    let g = run(g0, { type: "recruit", n: 10 }, { type: "recruit", n: 2 });
    for (let i = 0; i < MAX_STRUCTURES + 1; i++) g = run(g, { type: "buy", t: "mg" });
    const nests = g.army[0].filter((u) => u.t === "mg");
    for (let i = 0; i < MAX_STRUCTURES; i++) g = run(g, { type: "place", id: nests[i].id, x: 300, y: 150 + 200 * i });
    expect(() => run(g, { type: "place", id: nests[MAX_STRUCTURES].id, x: 500, y: 300 })).toThrow("structures");
    // one already standing may still be moved
    g = run(g, { type: "place", id: nests[0].id, x: 400, y: 150 });
    expect(g.army[0].find((u) => u.id === nests[0].id)!.x).toBe(400);
  });

  it("decides a battle that runs out of time by what is left on the field", () => {
    const g0 = createGame();
    g0.players = [{ name: "a", token: "a" }, { name: "b", token: "b" }];
    startIfFull(g0);
    g0.sup = [10_000_000, 10_000_000];
    const run = (g: Game, seat: Team, ...a: Action[]) => a.reduce((s, x) => applyAction(s, seat, x), g);
    // MG nests on both back edges never reach each other; side 0 has two, side 1 one.
    let g = run(g0, 0, { type: "recruit", n: 4 }, { type: "buy", t: "mg" }, { type: "buy", t: "mg" });
    g = run(g, 1, { type: "recruit", n: 2 }, { type: "buy", t: "mg" });
    const nests = (t: Team) => g.army[t].filter((u) => u.t === "mg");
    g = run(g, 0, { type: "place", id: nests(0)[0].id, x: 100, y: 300 }, { type: "place", id: nests(0)[1].id, x: 100, y: 1300 });
    g = run(g, 1, { type: "place", id: nests(1)[0].id, x: 2300, y: 800 });
    g = run(run(g, 0, { type: "ready", on: true }), 1, { type: "ready", on: true });
    g = run(run(g, 0, { type: "done", rnd: 1 }), 1, { type: "done", rnd: 1 });
    expect(g.battleSecs).toBeGreaterThan(MAX_SECONDS);
    expect(g.last?.win).toBe(0);
    // two nests left = 4 manpower; after a timeout only half of it counts
    expect(g.last?.mp).toBe(2);
    expect(g.hp).toEqual([START_HP, START_HP - baseDamage(1, 2)]);
  });
});

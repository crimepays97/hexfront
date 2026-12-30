import { describe, expect, it, onTestFinished } from "vitest";
import { applyAction, baseDamage, createGame, manpower, MAX_STRUCTURES, stakes, START_HP, startIfFull, type Action, type Game, type Team } from "../src/game/rules";
import { CLEANUP_SECONDS, createBattle, MAX_SECONDS, outcome, runBattle, stepBattle, UNITS, type SimInput } from "../public/sim.js";

const one = { sol: 1, kol: 1, mor: 1, dro: 1, mg: 1, mini: 1, pak: 1 };
const lv = [one, one];
const sol = (id: number, team: number, x: number, y: number): SimInput => ({ id, t: "sol", w: "ak", team, x, y });

describe("battle: abandoned machines and air strikes", () => {
  it("lets the side that holds the field destroy abandoned machines", () => {
    const ros = [[sol(1, 0, 900, 800), sol(2, 0, 900, 860), sol(3, 0, 900, 920)], [{ id: 10, t: "mor", team: 1, x: 1300, y: 860, empty: true, hp: 0.4 }]];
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

  it("takes 300 from artillery with one air strike", () => { // one bomb since 23.12.2026: artillery (750) survives one
    const ros = [[sol(1, 0, 300, 800)], [{ id: 10, t: "mor", team: 1, x: 2100, y: 800 }]];
    const b = runBattle(createBattle(ros, lv, 1, [], [{ team: 0, x: 2100, y: 800 }]));
    const m = b.units.find((u: any) => u.id === 10)!;
    expect(m.mh - m.hp).toBeGreaterThanOrEqual(300);
    expect(m.hp).toBeGreaterThan(0);
  });

  it("counts a crew that dies inside its vehicle as kills", () => {
    const ros = [[sol(1, 0, 300, 800)], [{ id: 10, t: "mor", team: 1, x: 2100, y: 800, hp: 0.3, crew: [{ id: 11 }, { id: 12 }, { id: 13 }] }]];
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
    // the nests must not reach each other on this small field: back to their base range, only for this test (30.12.2026: all ranges tripled)
    const far = UNITS.mg.r; UNITS.mg.r = UNITS.mg.r0; onTestFinished(() => { UNITS.mg.r = far; });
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

describe("battle: targeting and weapon bonuses", () => {
  const pzf = (id: number, x: number, y: number): SimInput => ({ id, t: "sol", w: "pzf", team: 0, x, y });
  const run = (b: ReturnType<typeof createBattle>, secs: number) => {
    for (let i = 0; i < secs * 60; i++) stepBattle(b, []);
    return b;
  };
  const hpOf = (b: ReturnType<typeof createBattle>, id: number) => b.units.find((u) => u.id === id)!.hp;

  it("keeps shooting the first enemy in range until it is gone, even if another comes closer", () => {
    // the rifleman has an enemy rifleman in range and a tank further away: he fires at the rifleman
    const b = createBattle([[{ id: 1, t: "sol", w: "ak", team: 0, x: 700, y: 800 }], [{ id: 2, t: "sol", w: "ak", team: 1, x: 1000, y: 800 }, { id: 3, t: "kol", team: 1, x: 1080, y: 900 }]], lv, 1);
    stepBattle(b, []);
    const me = b.units[0] as unknown as { tg: { id: number } };
    expect(me.tg.id).toBe(2);
    b.units[2].x = 800; // the tank is now much closer
    b.units[2].y = 800;
    stepBattle(b, []);
    expect(me.tg.id).toBe(2);
    b.units[1].dead = true;
    stepBattle(b, []);
    expect(me.tg.id).toBe(3);
  });

  it("lets Stinger and anti-tank emplacement hit helicopters", () => {
    // two Stinger soldiers: the helicopter's salvo (60) kills one before his rocket arrives, and an old battle ends with the last of a side
    for (const own of [[pzf(1, 700, 800), pzf(3, 700, 850)], [{ id: 1, t: "pak", team: 0, x: 700, y: 800 }]] as SimInput[][]) {
      const b = run(createBattle([own, [{ id: 2, t: "dro", team: 1, x: 1200, y: 800 }]], lv, 1), 2);
      expect(hpOf(b, 2)).toBeLessThan(650 - 90);
    }
  });

  it("deals the same damage to every target", () => {
    const first = (shooter: SimInput, t: string, x: number) => {
      const b = createBattle([[shooter], [{ id: 2, t, team: 1, x, y: 800 }]], lv, 1);
      const full = hpOf(b, 2);
      for (let i = 0; i < 600 && hpOf(b, 2) === full; i++) stepBattle(b, []);
      return full - hpOf(b, 2);
    };
    for (const t of ["pak", "mg"]) expect(first({ id: 1, t: "kol", team: 0, x: 700, y: 800 }, t, 1100)).toBeCloseTo(400);
  });
});

describe("flamethrower", () => {
  it("burns the target and the units around it every 0.1 s, armor like anyone else", () => {
    const b = createBattle([[{ id: 1, t: "sol", w: "flame", team: 0, x: 700, y: 800 }], [{ id: 2, t: "sol", w: "ak", team: 1, x: 800, y: 800 }, { id: 3, t: "sol", w: "ak", team: 1, x: 840, y: 800 }]], lv, 1);
    for (let i = 0; i < 120 && b.units[1].hp === b.units[1].mh; i++) stepBattle(b, []);
    expect(b.units[0].mh).toBe(200);
    expect(b.units[1].mh - b.units[1].hp).toBeCloseTo(5);
    expect(b.units[2].mh - b.units[2].hp).toBeCloseTo(2.5);
    const c = createBattle([[{ id: 1, t: "sol", w: "flame", team: 0, x: 700, y: 800 }], [{ id: 2, t: "kol", team: 1, x: 800, y: 800 }]], lv, 1);
    (c.units[1] as unknown as { cd: number }).cd = 60; // a tank shell would kill him outright
    for (let i = 0; i < 120 && c.units[1].hp === c.units[1].mh; i++) stepBattle(c, []);
    expect(c.units[1].mh - c.units[1].hp).toBeCloseTo(1); // Panzerung 10 (Ben 21.12.2026): 5 - 10, at least 1
  });
});

import { describe, expect, it } from "vitest";
import { applyAction, createGame, startIfFull, view, type Action, type Game, type Team } from "../src/game/rules";
import { createBattle, outcome, runBattle, WEAPONS } from "../public/sim.js";
import { analyse, statsSheet } from "../public/stats.js";
import * as P from "../public/placing.js";

function started(money = 10_000_000): Game {
  const g = createGame();
  g.players = [{ name: "a", token: "a" }, { name: "b", token: "b" }];
  startIfFull(g);
  g.sup = [money, money];
  return g;
}
const run = (g: Game, seat: Team, ...actions: Action[]) => actions.reduce((s, a) => applyAction(s, seat, a), g);
function deploy(g: Game, seat: Team, n: number): Game {
  g = run(g, seat, { type: "recruit", n }, { type: "weapons", w: "ak", n }, { type: "arm", w: "ak", n });
  for (let i = 0; i < n; i++) g = run(g, seat, { type: "place", w: "ak", x: seat ? 1500 : 900, y: 200 + 60 * i });
  return g;
}
const fight = (g: Game) => run(run(run(run(g, 0, { type: "ready", on: true }), 1, { type: "ready", on: true }), 0, { type: "done", rnd: g.rnd }), 1, { type: "done", rnd: g.rnd });

describe("rules: moving a deployed unit", () => {
  it("moves it without a detour to the base, but not onto another unit", () => {
    let g = deploy(started(), 0, 2);
    const [a, b] = g.army[0];
    g = run(g, 0, { type: "place", id: a.id, x: 800, y: 900 });
    expect(g.army[0][0]).toMatchObject({ at: "field", x: 800, y: 900 });
    expect(() => run(g, 0, { type: "place", id: a.id, x: b.x, y: b.y })).toThrow("overlap");
    g = run(g, 0, { type: "place", id: a.id, x: 810, y: 905 }); // next to its old place is fine
    expect(g.army[0][0].x).toBe(810);
  });
});

describe("match statistics", () => {
  it("books spending (undo takes it back), damage, losses and shows the sheet only at the end", () => {
    let g = started();
    g = run(g, 0, { type: "recruit", n: 2 });
    expect(g.stats.spent[0]).toEqual({ men: 20_000 });
    g = run(g, 0, { type: "undo" });
    expect(g.stats.spent[0]).toEqual({});
    g = fight(deploy(deploy(g, 0, 8), 1, 1));
    expect(g.stats.rounds).toHaveLength(1);
    expect(g.stats.rounds[0]).toMatchObject({ win: 0, lostValue: [expect.any(Number), 60_000] });
    const { teams } = analyse(g.stats, WEAPONS);
    expect(teams[0].kills).toBe(1);
    expect(teams[0].dmg).toBeGreaterThanOrEqual(100);
    expect(teams[0].types.sol.used).toBe(8);
    expect(view(g, 0).stats).toBeNull();
    g.hp = [100, 1];
    g = fight(deploy(g, 1, 1));
    expect(g.phase).toBe("over");
    const html = statsSheet(view(g, 0).stats, { me: 0, lang: "de", weapons: WEAPONS });
    expect(html).toContain("Held des Matches");
    expect(html).not.toContain("undefined");
    expect(html).not.toContain("NaN");
    expect(statsSheet(view(g, 1).stats, { me: 1, lang: "en", weapons: WEAPONS })).not.toContain("undefined");
    g = run(g, 0, { type: "restart" });
    expect(g.stats.rounds).toHaveLength(0);
  });
});

describe("placing: what hangs on the cursor next", () => {
  const veh = (id: number, t = "mor") => ({ id, t, at: "base", team: 0 });
  const crew = (id: number, of: number) => ({ id, t: "sol", at: "crew", veh: of, team: 0 });
  const man = (id: number, w?: string) => ({ id, t: "sol", w, at: "base", team: 0 });

  it("takes the next one from the base, else offers to buy one more", () => {
    const base = [veh(2), crew(3, 2), crew(4, 2), crew(5, 2)];
    expect(P.after({ t: "mor", id: 1 }, base, [])).toMatchObject({ id: 2 });
    expect(P.after({ t: "mor", id: 2 }, [], [])).toEqual({ key: "more", t: "mor", buy: true });
    expect(P.after({ t: "sol", w: "ak", id: 1 }, [man(7, "ak")], [])).toMatchObject({ id: 7 });
    expect(P.after({ t: "mor", id: 2, move: true }, base, [])).toBeNull();
  });
  it("never recruits when buying one more", () => {
    expect(P.restock({ t: "mor", buy: true }, [man(1)], {}, 5_000_000)).toEqual({ error: "crew" });
    expect(P.restock({ t: "mor", buy: true }, [man(1), man(2), man(3)], {}, 5_000_000)).toEqual({ orders: [{ type: "buy", t: "mor" }] });
    expect(P.restock({ t: "sol", w: "ak", buy: true }, [], {}, 5_000_000)).toEqual({ error: "noRecruit" });
    expect(P.restock({ t: "sol", w: "ak", n: 5, buy: true }, [man(1), man(2)], { ak: 1 }, 5_000_000).orders).toEqual([{ type: "weapons", w: "ak", n: 1 }, { type: "arm", w: "ak", n: 2 }]);
    expect(P.restock({ t: "sol", w: "ak+ap", buy: true }, [man(1)], {}, 5_000_000)).toEqual({ error: "noStock" });
  });
  it("walks through a framed selection and skips what is gone", () => {
    const base = [veh(2), crew(3, 2), crew(4, 2), crew(5, 2)];
    const field = [{ id: 9, t: "kol", team: 0 }];
    const first = P.fromQueue([1, 2, 9], 3, base, field)!;
    expect(first).toMatchObject({ id: 2, total: 3, move: false });
    expect(P.after(first, [], field)).toMatchObject({ id: 9, move: true });
    expect(P.after({ t: "kol", id: 9, queue: [9], total: 3 }, [], field)).toBeNull();
    const rect = { x0: 0, y0: 0, x: 100, y: 100 };
    const unit = (id: number, x: number, team = 0) => ({ id, t: "sol", w: "ak", team, x, y: 50 });
    expect(P.inFrame(rect, [unit(1, 10), { ...unit(2, 20), w: undefined }], [unit(3, 30), unit(4, 40, 1), unit(5, 300)], (x: number, y: number) => [x, y], 0)).toEqual([1, 3]);
  });
});

describe("no-go zone, anti-tank and orders for several units", () => {
  it("keeps the strip before the middle line free", () => {
    const g = run(started(), 0, { type: "recruit", n: 1 }, { type: "weapons", w: "pzf", n: 1 }, { type: "arm", w: "pzf", n: 1 });
    expect(() => run(g, 0, { type: "place", w: "pzf", x: 1000, y: 400 })).toThrow("zone");
    expect(run(g, 0, { type: "place", w: "pzf", x: 950, y: 400 }).army[0][0].at).toBe("field");
  });
  it("lets panzerfausts in numbers beat a tank, but not a few", () => {
    const lv = { sol: 1, kol: 1, mor: 1, dro: 1, flak: 1, mg: 1, mini: 1, pak: 1 };
    const tankSurvives = (n: number) => {
      const men = Array.from({ length: n }, (_, i) => ({ id: i + 1, t: "sol", w: "pzf", team: 0, x: 700, y: 844 + (i - n / 2) * 60 }));
      const b = runBattle(createBattle([men, [{ id: 99, t: "kol", team: 1, x: 1600, y: 844 }]], [lv, lv], 1));
      return outcome(b)[1].some((s) => s.field);
    };
    expect([tankSurvives(3), tankSurvives(8)]).toEqual([true, false]);
  });
  it("retreats several framed units with one order", () => {
    let g = deploy(deploy(started(), 0, 3), 1, 3);
    g = run(run(g, 0, { type: "ready", on: true }), 1, { type: "ready", on: true });
    const ids = g.army[0].map((u) => u.id);
    g = run(g, 0, { type: "command", ids, c: "retreat" });
    expect(g.replay!.cmds.map((c) => c.id)).toEqual(ids);
    expect(() => run(g, 0, { type: "command", ids, c: "retreat" })).toThrow("bad");
  });
});

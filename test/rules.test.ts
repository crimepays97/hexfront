import { describe, expect, it } from "vitest";
import { createBattle, datan2, dcos, dsin, runBattle, survivors, UNITS } from "../public/sim.js";
import { applyAction, cleanName, createGame, Game, RuleError, startIfFull, timeUp, view } from "../src/game/rules";

function started(): Game {
  const g = createGame();
  g.players = [
    { name: "Ada", token: "a" },
    { name: "Bob", token: "b" },
  ];
  startIfFull(g);
  return g;
}

/** Player 0 gets `a` infantry, player 1 gets `b`, then both are ready. */
function battle(g: Game, a: number, b: number): Game {
  for (let i = 0; i < a; i++) g = applyAction(g, 0, { type: "place", t: "sol", x: 600, y: 200 + 40 * i });
  for (let i = 0; i < b; i++) g = applyAction(g, 1, { type: "place", t: "sol", x: 1000, y: 200 + 40 * i });
  g = applyAction(g, 0, { type: "ready", on: true });
  return applyAction(g, 1, { type: "ready", on: true });
}

const err = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    return (e as RuleError).code;
  }
  return null;
};

describe("rules", () => {
  it("starts when both seats are taken", () => {
    const g = createGame();
    expect(g.phase).toBe("lobby");
    expect(started().phase).toBe("dep");
  });

  it("only allows placing in the own half", () => {
    const g = started();
    expect(err(() => applyAction(g, 0, { type: "place", t: "sol", x: 1000, y: 300 }))).toBe("half");
    expect(err(() => applyAction(g, 1, { type: "place", t: "sol", x: 300, y: 300 }))).toBe("half");
    expect(err(() => applyAction(g, 0, { type: "place", t: "sol", x: 10, y: 300 }))).toBe("near");
    const n = applyAction(g, 1, { type: "place", t: "sol", x: 1200, y: 300 });
    expect(n.ros[1]).toHaveLength(1);
    expect(n.sup[1]).toBe(300);
  });

  it("charges money, refuses overspending and refunds on sell", () => {
    let g = started();
    g = applyAction(g, 0, { type: "place", t: "mor", x: 200, y: 100 });
    expect(err(() => applyAction(g, 0, { type: "place", t: "mor", x: 200, y: 300 }))).toBe("money");
    g = applyAction(g, 0, { type: "sell", id: g.ros[0][0].id });
    expect(g.sup[0]).toBe(400);
  });

  it("hides the enemy's new units during deployment", () => {
    let g = started();
    g = applyAction(g, 1, { type: "place", t: "kol", x: 1200, y: 200 });
    expect(view(g, 0).ros[1]).toHaveLength(0);
    expect(view(g, 1).ros[1]).toHaveLength(1);
    expect(view(g, 0).lv[1]).toBeNull();
    expect(view(g, 0).sup).toBe(400);
  });

  it("starts the battle with a seed when both are ready", () => {
    let g = started();
    expect(err(() => applyAction(g, 0, { type: "ready", on: true }))).toBe("noUnits");
    g = applyAction(g, 0, { type: "place", t: "sol", x: 200, y: 200 });
    g = applyAction(g, 1, { type: "place", t: "sol", x: 1400, y: 200 });
    g = applyAction(g, 0, { type: "ready", on: true });
    expect(err(() => applyAction(g, 0, { type: "place", t: "sol", x: 300, y: 300 }))).toBe("isReady");
    g = applyAction(g, 1, { type: "ready", on: true });
    expect(g.phase).toBe("bat");
    expect(typeof g.seed).toBe("number");
    expect(view(g, 0).ros[1]).toHaveLength(1);
    expect(view(g, 0)).not.toHaveProperty("pending");
  });

  it("computes the result itself and applies it once", () => {
    let g = battle(started(), 3, 1);
    g = applyAction(g, 1, { type: "done", rnd: 1 });
    expect(g.phase).toBe("dep");
    expect(g.rnd).toBe(2);
    expect(g.last?.win).toBe(0);
    expect(g.hp[1]).toBe(20 - 1 - g.ros[0].length);
    expect(g.sup).toEqual([100 + 600, 300 + 600]);
    expect(applyAction(g, 0, { type: "done", rnd: 1 })).toBe(g);
    // survivors from earlier rounds are visible to the enemy
    expect(view(g, 1).ros[0]).toHaveLength(g.ros[0].length);
    // the finished battle can be replayed with the same outcome
    const r = view(g, 1).replay!;
    const again = runBattle(createBattle(r.ros, r.lv, r.seed));
    expect(survivors(again)[0]).toEqual(g.ros[0].map((u) => u.id));
  });

  it("ignores survivors claimed by a client", () => {
    let g = battle(started(), 3, 1);
    g = applyAction(g, 1, { type: "done", rnd: 1, alive: [[], g.ros[1].map((u) => u.id)] } as never);
    expect(g.last?.win).toBe(0);
  });

  it("starts or ends the phase when the time is up", () => {
    let g = started();
    expect(timeUp(g)).toBe(g); // nothing placed by anyone
    g = applyAction(g, 0, { type: "place", t: "sol", x: 200, y: 200 });
    g = timeUp(g);
    expect(g.phase).toBe("bat");
    g = timeUp(g);
    expect(g.phase).toBe("dep");
    expect(g.hp).toEqual([20, 18]);
  });

  it("ends the match and allows a rematch", () => {
    let g = started();
    g.hp[1] = 2;
    g = battle(g, 3, 1);
    g = applyAction(g, 0, { type: "done", rnd: 1 });
    expect(g.phase).toBe("over");
    expect(g.winner).toBe(0);
    expect(g.hp[1]).toBe(0);
    g = applyAction(g, 1, { type: "restart" });
    expect(g.phase).toBe("dep");
    expect(g.hp).toEqual([20, 20]);
    expect(g.replay).toBeNull();
    expect(g.players[1]?.name).toBe("Bob");
  });

  it("undoes and redoes purchases, sales and research", () => {
    let g = started();
    g = applyAction(g, 0, { type: "place", t: "sol", x: 200, y: 800 });
    g = applyAction(g, 0, { type: "upgrade", t: "sol" });
    g = applyAction(g, 0, { type: "sell", id: g.ros[0][0].id });
    const done = { ros: g.ros[0], sup: g.sup[0], lv: g.lv[0] };
    for (let i = 0; i < 3; i++) g = applyAction(g, 0, { type: "undo" });
    expect([g.ros[0], g.sup[0], g.lv[0].sol]).toEqual([[], 400, 1]);
    expect(view(g, 0).canUndo).toBe(false);
    expect(view(g, 1).canRedo).toBe(false);
    for (let i = 0; i < 3; i++) g = applyAction(g, 0, { type: "redo" });
    expect({ ros: g.ros[0], sup: g.sup[0], lv: g.lv[0] }).toEqual(done);
  });

  it("drops the redo steps after a new action and the history at battle start", () => {
    let g = started();
    g = applyAction(g, 0, { type: "place", t: "sol", x: 200, y: 200 });
    g = applyAction(g, 0, { type: "undo" });
    g = applyAction(g, 0, { type: "place", t: "sol", x: 200, y: 300 });
    expect(view(g, 0).canRedo).toBe(false);
    g = battle(g, 0, 1);
    expect(view(g, 0).canUndo).toBe(false);
    expect(err(() => applyAction(g, 0, { type: "undo" }))).toBe("phase");
  });

  it("uses the wider field and the slower, stronger tank", () => {
    const g = started();
    expect(applyAction(g, 0, { type: "place", t: "sol", x: 200, y: 880 }).ros[0]).toHaveLength(1);
    expect(err(() => applyAction(g, 0, { type: "place", t: "sol", x: 200, y: 895 }))).toBe("field");
    expect([UNITS.kol.d, UNITS.kol.cd]).toEqual([60, 2.4]);
  });

  it("cleans player names", () => {
    expect(cleanName("  Ada\u0000‮  ")).toBe("Ada");
    expect(cleanName("x".repeat(40))).toHaveLength(24);
    expect(cleanName(5)).toBe("");
  });
});

describe("sim", () => {
  it("has trigonometry matching Math", () => {
    for (let i = -100; i <= 100; i++) {
      const x = i * 0.173;
      const y = Math.cos(i * 1.7) * 9;
      expect(dsin(x)).toBeCloseTo(Math.sin(x), 9);
      expect(dcos(x)).toBeCloseTo(Math.cos(x), 9);
      expect(datan2(y, x)).toBeCloseTo(Math.atan2(y, x), 9);
    }
  });

  it("always ends, with all unit types", () => {
    const kinds = ["sol", "kol", "mor", "dro", "flak"];
    const side = (team: number) =>
      kinds.map((t, i) => ({ id: team * 10 + i, t, team, x: team ? 1100 : 500, y: 100 + 100 * i }));
    const lv = Object.fromEntries(kinds.map((k) => [k, 2]));
    const run = () => runBattle(createBattle([side(0), side(1)], [lv, lv], 42));
    const a = run();
    expect(a.over).toBe(true);
    expect(survivors(run())).toEqual(survivors(a));
  });
});

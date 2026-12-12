import { describe, expect, it } from "vitest";
import { applyAction, createGame, Game, RuleError, startIfFull, view } from "../src/game/rules";

function started(): Game {
  const g = createGame();
  g.players = [
    { name: "Ada", token: "a" },
    { name: "Bob", token: "b" },
  ];
  startIfFull(g);
  return g;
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
  });

  it("applies the first battle result and ignores stale ones", () => {
    let g = started();
    g = applyAction(g, 0, { type: "place", t: "sol", x: 200, y: 200 });
    g = applyAction(g, 0, { type: "place", t: "sol", x: 200, y: 400 });
    g = applyAction(g, 1, { type: "place", t: "sol", x: 1400, y: 200 });
    g = applyAction(g, 0, { type: "ready", on: true });
    g = applyAction(g, 1, { type: "ready", on: true });
    const ids = g.ros[0].map((u) => u.id);
    g = applyAction(g, 1, { type: "result", rnd: 1, alive: [ids, []] });
    expect(g.phase).toBe("dep");
    expect(g.hp).toEqual([20, 17]);
    expect(g.rnd).toBe(2);
    expect(g.sup).toEqual([200 + 600, 300 + 600]);
    expect(g.last).toEqual({ rnd: 1, win: 0, n: 3, inc: 600 });
    expect(applyAction(g, 0, { type: "result", rnd: 1, alive: [[], []] })).toBe(g);
    // survivors from earlier rounds are visible to the enemy
    expect(view(g, 1).ros[0]).toHaveLength(2);
  });

  it("ends the match and allows a rematch", () => {
    let g = started();
    g.hp[1] = 2;
    g = applyAction(g, 0, { type: "place", t: "sol", x: 200, y: 200 });
    g = applyAction(g, 1, { type: "place", t: "sol", x: 1400, y: 200 });
    g = applyAction(g, 0, { type: "ready", on: true });
    g = applyAction(g, 1, { type: "ready", on: true });
    g = applyAction(g, 0, { type: "result", rnd: 1, alive: [[g.ros[0][0].id], []] });
    expect(g.phase).toBe("over");
    expect(g.winner).toBe(0);
    expect(g.hp[1]).toBe(0);
    g = applyAction(g, 1, { type: "restart" });
    expect(g.phase).toBe("dep");
    expect(g.hp).toEqual([20, 20]);
    expect(g.players[1]?.name).toBe("Bob");
  });
});

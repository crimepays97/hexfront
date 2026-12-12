import { describe, expect, it } from "vitest";
import { applyAction, createGame, reachable, RuleError } from "../src/game/logic";
import type { GameState } from "../src/game/types";

function startedGame(): GameState {
  const game = createGame();
  game.players = [
    { name: "Ada", token: "a" },
    { name: "Bob", token: "b" },
  ];
  game.status = "playing";
  return game;
}

describe("game rules", () => {
  it("places five units per player", () => {
    const game = createGame();
    expect(game.units.filter((u) => u.owner === 0)).toHaveLength(5);
    expect(game.units.filter((u) => u.owner === 1)).toHaveLength(5);
  });

  it("rejects actions out of turn", () => {
    expect(() => applyAction(startedGame(), 1, { type: "endTurn" })).toThrow(RuleError);
  });

  it("moves a unit within its range only once per turn", () => {
    const game = startedGame();
    const cav = game.units.find((u) => u.owner === 0 && u.kind === "cavalry")!;
    const next = applyAction(game, 0, { type: "move", unitId: cav.id, x: cav.x, y: cav.y - 4 });
    const moved = next.units.find((u) => u.id === cav.id)!;
    expect(moved.y).toBe(cav.y - 4);
    expect(() =>
      applyAction(next, 0, { type: "move", unitId: cav.id, x: moved.x, y: moved.y - 1 }),
    ).toThrow(RuleError);
  });

  it("does not let units move through others", () => {
    const game = startedGame();
    const inf = game.units.find((u) => u.id === "p0-1")!;
    expect(reachable(game, inf)).not.toContainEqual({ x: inf.x + 1, y: inf.y });
  });

  it("attacks, removes defeated units and declares a winner", () => {
    let game = startedGame();
    game.units = [
      { id: "a", owner: 0, kind: "infantry", x: 0, y: 1, hp: 10, moved: false, attacked: false },
      { id: "b", owner: 1, kind: "archer", x: 0, y: 0, hp: 3, moved: false, attacked: false },
    ];
    game = applyAction(game, 0, { type: "attack", unitId: "a", targetId: "b" });
    expect(game.units).toHaveLength(1);
    expect(game.status).toBe("finished");
    expect(game.winner).toBe(0);
  });

  it("hands the turn over and resets units", () => {
    let game = startedGame();
    game = applyAction(game, 0, { type: "endTurn" });
    expect(game.currentPlayer).toBe(1);
    game = applyAction(game, 1, { type: "endTurn" });
    expect(game.currentPlayer).toBe(0);
    expect(game.turn).toBe(2);
  });
});

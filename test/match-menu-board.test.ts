// Every mode has its own leaderboard (public/leaderboard.js): which address is asked and how a history row is named.
import { describe, expect, it } from "vitest";
// @ts-expect-error plain browser module
import { BOARD_MODES, boardMode, boardUrl } from "../public/leaderboard.js";
// @ts-expect-error plain browser module
import { aggregate, byFaction } from "../public/stats-filter.js";

describe("ladders per mode", () => {
  it("asks Endless Spawn without a mode and Classic with mode=alt", () => {
    expect(boardUrl("classic")).toBe("/api/leaderboard");
    expect(boardUrl("alt")).toBe("/api/leaderboard?mode=alt");
    expect(BOARD_MODES.map((m: { name: string }) => m.name)).toEqual(["Classic", "Endless Spawn"]);
  });
  it("names history rows; a row without a mode is Endless Spawn", () => {
    expect(boardMode("alt").name).toBe("Classic");
    for (const m of [undefined, null, "", "classic"]) expect(boardMode(m).name).toBe("Endless Spawn");
  });
});

describe("win rates per faction", () => {
  it("leave Classic out, the count of wins and losses keeps it", () => {
    const row = (mode: string | null, won: boolean) => ({ mode, won, fac: "aegis", oppFac: "cartel", kind: "human", opp: "Bob", ts: 1, dur: 60, flat: null });
    const rows = [row("alt", true), row(null, false), row("classic", true)];
    expect(byFaction(rows, "fac")).toMatchObject([{ id: "aegis", games: 2, wins: 1 }]);
    expect(byFaction(rows, "oppFac")).toMatchObject([{ id: "cartel", games: 2, wins: 1 }]);
    expect(aggregate(rows)).toMatchObject({ wins: 2, losses: 1 });
  });
});

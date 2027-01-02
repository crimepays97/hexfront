// The window while an opponent is looked for (public/seek.js): when it may go, and that menu and game are wired to it.
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

vi.stubGlobal("document", { hidden: true, addEventListener() {} }); // online.js beats only on a visible page
const { clock, foundIn } = await import("../public/seek.js");
const read = (f: string) => readFileSync(new URL("../public/" + f, import.meta.url), "utf8");

describe("search window", () => {
  const st = (x: object) => ({ ph: "lobby", seat: 0, names: ["A", null], bots: [null, null], ...x });
  it("stays while the other seat is empty and goes once somebody is there", () => {
    expect(foundIn(st({}))).toBe(false);
    expect(foundIn(st({ seat: 1, names: [null, "B"] }))).toBe(false);
    expect(foundIn(st({ names: ["A", "B"] }))).toBe(true);
    expect(foundIn(st({ bots: [null, "easy"] }))).toBe(true);
    expect(foundIn(st({ ph: "pick" }))).toBe(true);
    expect(foundIn(st({ seat: null }))).toBe(true); // both seats taken: a spectator
  });
  it("counts the time", () => {
    expect([0, 9.9, 60, 754].map(clock)).toEqual(["0:00", "0:09", "1:00", "12:34"]);
  });
  it("opens for ranked, unranked, invite link and bot, and ends in the menu", () => {
    expect(read("start.js")).toContain("['match', 'invite', 'bot'].includes(b.dataset.mode)");
    expect(read("game.js")).toContain("SEEK.onCancel=toMenu");
  });
});

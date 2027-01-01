import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const start = readFileSync("public/start.js", "utf8");
const game = readFileSync("public/game.js", "utf8");

describe("the Classic tutorial is locked (issue #1)", () => {
  it("cannot be chosen in the tutorial window and says so in both languages", () => {
    expect(start).toMatch(/key: 'alt', name: 'Classic', pic: '\w+', tut: false/);
    expect(start).toContain("Coming soon – wird noch gemacht");
    expect(start).toContain("Coming soon – still in the works");
    expect(start).toContain("m.tut ? ` data-tutgame=\"${m.key}\"` : ' disabled'");
  });
  it("has no second way in: a stored 'again' and the again button start nothing", () => {
    expect(game).not.toContain("getItem('hf_again')");
    expect(game).toContain("function tutAgain(){toMenu()}");
  });
  it("leaves the tug tutorial as it was", () => {
    expect(start).toMatch(/key: 'tug',.*tut: 'own'/);
  });
});

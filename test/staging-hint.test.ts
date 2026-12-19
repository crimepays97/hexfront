import { describe, it, expect } from "vitest";
// @ts-ignore plain node script
import { hint } from "../tools/staging-hint.mjs";

const c = (...files: string[]) => ({ files });
describe("staging-hint", () => {
  it("schweigt bei wenigen oder verschiedenen Pushes", () => {
    expect(hint([c("public/a-sfx.js")])).toBe("");
    expect(hint([c("public/render3d.js"), c("public/start.css")])).toBe("");
  });
  it("schlaegt an, wenn dieselbe Datei oder Familie mehrfach dran war", () => {
    expect(hint([c("public/uzi-sfx.js", "src/game-room.ts"), c("public/mg-sfx.js")])).toContain('"sfx"');
    expect(hint([c("public/sim.js"), c("public/sim.js")])).toContain("public/sim.js");
  });
  it("ignoriert Version, Changelog, Doku und Tests", () => {
    expect(hint([c("src/game-room.ts", "public/changelog.json"), c("src/game-room.ts", "docs/x.md"), c("test/a.test.ts")])).toBe("");
  });
});

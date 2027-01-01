import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
// @ts-expect-error plain JS module without types
import { ENEMY, enemyDue, STEPS } from "../public/tutorial.js";

describe("tutorial", () => {
  it("the fixed enemy gives every order exactly once, in the same order every time", () => {
    const run = () => {
      const done = new Set<number>(), seen: unknown[] = [];
      for (let t = 0; t <= 20000; t += 7) seen.push(...enemyDue(t, done));
      return seen;
    };
    const a = run();
    expect(a.length).toBe(ENEMY.length);
    expect(JSON.stringify(run())).toBe(JSON.stringify(a));
  });
  it("every step has German and English text", () => {
    for (const s of STEPS) {
      expect(s.t.de && s.t.en && s.x.de && s.x.en).toBeTruthy();
      if (s.kind === "task") expect(typeof s.done).toBe("function");
    }
  });
});

describe("tutorial menu", () => {
  const start = readFileSync(new URL("../public/start.js", import.meta.url), "utf8");
  const room = readFileSync(new URL("../src/game-room.ts", import.meta.url), "utf8");
  const list = /const MODES = \[(.*?)\];/s.exec(start)![1];
  it("the Classic tutorial is locked for now (issue #1), only the tug tutorial is open", () => {
    expect(list).not.toMatch(/tut: true/);
    expect(list).toMatch(/\{ key: 'alt', name: 'Classic'[^}]*tut: false/);
    expect(start).toContain("m.key === 'alt' ? L.tutSoon : 'COMING SOON'");
  });
  it("the tutorial button opens the mode window and the match is a Classic match", () => {
    expect(start).toContain('data-tut="1"');
    expect(start).not.toContain('data-mode="tutorial"');
    expect(start).toContain("game = b.dataset.tutgame; pick({ dataset: { mode: 'tutorial' } })");
    expect(start).toContain("alt: game === 'alt'");
    expect(room).toContain("g.probe = !g.tug && !isDuo(g) && (!tutorial || !!g.alt)");
  });
});

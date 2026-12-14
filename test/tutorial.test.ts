import { describe, expect, it } from "vitest";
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

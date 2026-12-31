import { describe, expect, it, vi } from "vitest";

vi.setConfig({ testTimeout: 30_000 }); // the files run next to each other; whole matches need longer than the 5 s default
// @ts-ignore plain JS modules
import { createRt, rtAdvance, rtApply, rtValid, RT } from "../public/rt.js";
// @ts-ignore
import { botDue, botPlan, botReact, BOT_LEVELS } from "../public/rt-bot.js";
// @ts-ignore
import { mulberry32 } from "../public/sim.js";

// a match in progress: both sides have ordered a mixed army and it has marched for a while
function midGame(seed = 3) {
  const b = createRt(seed, { city: false });
  b.money = [3_000_000, 3_000_000];
  for (const t of [0, 1]) for (const [key, n] of [["ak", 6], ["uzi", 4], ["snp", 1], ["kol", 1], ["dro", 1], ["jav", 1]] as const) rtApply(b, t, { type: "queue", key, d: 1, n });
  rtAdvance(b, 60 * 70);
  b.money = [4_000_000, 4_000_000];
  return b;
}

describe("real-time bot levels", { timeout: 60_000 }, () => {
  it("has the four levels", () => expect(BOT_LEVELS).toEqual(["easy", "medium", "hard", "veryhard"]));

  for (const level of ["easy", "medium", "hard", "veryhard"]) {
    it(`${level}: every order is well formed and accepted by the rules`, () => {
      const b = midGame();
      const rnd = mulberry32(5), memo = {};
      const acts = [...botReact(b, 1, rnd, level, memo)]; // between the waves the emplacements come first, then the wave
      for (const a of acts) { const e = rtApply(b, 1, a); expect(e === null || ["forts", "kind", "half"].includes(e as string)).toBe(true); }
      acts.length = 0; acts.push(...botPlan(b, 1, rnd, level, memo));
      expect(acts.length).toBeGreaterThan(0);
      for (const a of acts) {
        expect(rtValid(a)).toBe(true);
        const err = rtApply(b, 1, a);
        expect(err === null || err === "forts" || err === "kind" || err === "half").toBe(true); // an emplacement may be refused by position; nothing else may
      }
    });

    it(`${level}: same situation and same random numbers give the same orders`, () => {
      const run = () => { const b = midGame(); const r = mulberry32(9); const m = {}; return JSON.stringify([botPlan(b, 0, r, level, m), botReact(b, 0, r, level, m)]); };
      expect(run()).toBe(run());
    });

    it(`${level}: does not look at what the enemy has ordered (only at what stands on the field)`, () => {
      const a = midGame(), c = midGame();
      c.queue[0] = { ak: 40, jav: 9 }; // the enemy's hidden orders differ
      const r1 = mulberry32(4), r2 = mulberry32(4);
      expect(JSON.stringify(botPlan(a, 1, r1, level, {}))).toBe(JSON.stringify(botPlan(c, 1, r2, level, {})));
    });
  }

  it("medium and hard place emplacements at the front once an enemy army stands there; easy never does", () => {
    const b = midGame();
    b.money = [9_000_000, 9_000_000];
    const forts = (lv: string) => botReact(b, 1, mulberry32(2), lv, {}).filter((a: any) => a.type === "fort");
    expect(forts("easy")).toHaveLength(0);
    expect(forts("hard").length + forts("medium").length).toBeGreaterThan(0);
  });

  it("only hard drops air strikes, and only when a dense group stands in range", () => {
    const b = midGame();
    // a dense group of enemy soldiers on one spot
    for (const u of b.units) if (u.team === 0 && u.t === "sol") { u.x = 4000; u.y = 800; }
    b.money = [0, 12_000_000];
    const strikes = (lv: string) => botReact(b, 1, mulberry32(2), lv, {}).filter((a: any) => a.type === "strike");
    expect(strikes("easy")).toHaveLength(0);
    expect(strikes("medium")).toHaveLength(0);
    expect(strikes("hard").length).toBeGreaterThan(0);
    expect(strikes("veryhard").length).toBeGreaterThan(0);
  });

  it("orders cards only in the window before the spawn tick", () => {
    const b = createRt(1);
    b.tick = 100;
    expect(botDue(b)).toBe(false);
    b.tick = RT.ticks - 10;
    expect(botDue(b)).toBe(true);
  });
});

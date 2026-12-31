import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { CARD, DECK, FLOOR, STEPS, STRIKES, TXT, fill, queued, top, tutorialMatch } from "../public/tug-tutorial.js";
import { newTugMatch } from "../public/tug-match.js";
import { rtPreview } from "../public/rt.js";
import { tugPrice } from "../public/tug.js";
import { BULK, buyOrder } from "../public/tug-buy.js";
import { TUG, draftDeckOk, strikesOk, tugRules } from "../public/tug-cards.js";

type Match = ReturnType<typeof tutorialMatch>;
type Step = (typeof STEPS)[number] & Record<string, any>;
const run = (M: Match, ticks: number) => { for (let i = 0; i < ticks; i++) M.f.step(M.f, []); };
const hq = (M: Match, team: number) => M.b.units.find((u: any) => u.id === M.b.tug.hq[team]);
/** What the player does in a task: exactly the clicks, through the way of the match. */
const DO: Record<string, (M: Match) => void> = {
  order: (M) => M.act(0, buyOrder(CARD)),
  delivery: () => {},
  worker: (M) => M.act(0, { type: "worker" }),
  tier: (M) => M.act(0, { type: "tierup" }),
  level: (M) => M.act(0, { type: "lvl", key: CARD }),
  fort: (M) => M.act(0, { type: "fort", key: "mg", x: 0, y: 0 }),
  strike: (M) => M.act(0, { type: "blast", key: STRIKES[0], x: 5200, y: 900 }),
  dam: (M) => M.act(0, { type: "flood" }),
};
function play(M: Match, s: Step) {
  s.prep?.(M);
  if (s.already?.(M)) return;
  const base = s.base?.(M);
  if (s.draft) { base.picked = true; expect(s.done(M, base), s.id).toBe(true); return; } // the click on the draft screen
  s.done(M, base);
  if (s.need) top(M, s.need); // what the page does while the task waits
  expect(DO[s.id](M), s.id).toBeFalsy(); // not refused
  for (let t = 0; t <= tugRules(true).takt + 60 && !s.done(M, base); t += 30) run(M, 30);
  expect(s.done(M, base), s.id).toBe(true);
}

describe("tug tutorial", () => {
  it("has at most eleven steps, the tasks have a player action", () => {
    expect(STEPS.length).toBeLessThanOrEqual(11);
    for (const s of STEPS as Step[]) if (s.kind === "task" && !s.draft) expect(DO[s.id], s.id).toBeTypeOf("function");
  });
  it("plays the rules of a real match: drafted deck, the new lane, no event", () => {
    expect(draftDeckOk(DECK)).toBe(true);
    expect(strikesOk(STRIKES)).toBe(true);
    const M = tutorialMatch(1);
    expect(M.b.tug.v2).toBe(true);
    expect(M.b.tug.event).toBeNull();
    expect(M.b.tug.lo[0]).toEqual(DECK);
    expect(M.b.w).toBe(tugRules(true).w);
  });
  it("every step can be done with the money at hand, one after the other", () => {
    const M = tutorialMatch(1);
    for (const s of STEPS as Step[]) if (s.kind === "task") play(M, s);
  });
  it("every task can also be done when all earlier ones were skipped", () => {
    for (const s of STEPS as Step[]) if (s.kind === "task") { const M = tutorialMatch(2); run(M, 60); play(M, s); }
  });
  it("bulk orders as many as the text says", () => {
    const M = tutorialMatch(3);
    top(M, tugPrice(M.b, CARD) * BULK); // the price of the match (card price and drawn gear)
    M.act(0, buyOrder(CARD, false, true));
    expect(queued(M, CARD)).toBe(BULK);
    expect(rtPreview(M.b, 0).money[0]).toBeGreaterThanOrEqual(0);
  });
  it("has German and English texts without open placeholders", () => {
    for (const lang of ["de", "en"] as const) {
      for (const s of STEPS as Step[]) for (const o of [s.t, s.x, s.hint, s.had]) if (o) expect(fill(o[lang], lang), `${s.id} ${lang}`).not.toMatch(/[{}]|undefined|NaN/);
      // the guns on the house are called by their card names (an unknown key would show as itself)
      const fort = STEPS.find((s) => s.id === "fort")!, names = fill(fort.x[lang], lang).replace(/\u00ad/g, ""); // card names carry a soft hyphen
      for (const name of lang === "de" ? ["MG-Nest", "Panzerabwehr", "Mörser"] : ["MG nest", "Anti-tank", "Mortar"]) expect(names.toLowerCase(), `fort ${lang}`).toContain(name.toLowerCase());
      for (const v of Object.values(TXT[lang])) expect(v).toBeTruthy();
    }
    expect(Object.keys(TXT.de)).toEqual(Object.keys(TXT.en));
  });
  it("cannot be lost: no house falls below the floor, not even far into overtime", () => {
    const M = tutorialMatch(4);
    run(M, TUG.overtime + 60 * 130);
    expect(M.f.over).toBeNull();
    for (const team of [0, 1]) expect(hq(M, team).hp).toBeGreaterThanOrEqual(hq(M, team).mh * FLOOR);
  }, 60_000);
  it("leaves the normal match as it was", () => {
    const M = newTugMatch({ seed: 4, bot: [] });
    expect(M.b.money).toEqual([TUG.start, TUG.start]);
    expect(rtPreview(M.b, 1).queue[1]).toEqual({});
    hq(M, 0).hp = 1;
    run(M, TUG.overtime + 60);
    expect(M.f.over?.winner).toBe(1);
  });
  it("is counted nowhere: no request and no stored result", () => {
    for (const f of ["tug-tutorial.js", "tug-view.js", "tug-match.js"]) expect(readFileSync(new URL(`../public/${f}`, import.meta.url), "utf8")).not.toMatch(/fetch\(|WebSocket|sendBeacon|localStorage\.setItem/);
  });
});

describe("tug tutorial menu", () => {
  const start = readFileSync(new URL("../public/start.js", import.meta.url), "utf8");
  const MODES = new Function(`return [${/const MODES = \[(.*?)\];/s.exec(start)![1]}]`)() as any[];
  const filter = /tutorials = \(\) => \{[\s\S]*?MODES\.filter\((.*?)\)\.map\(/.exec(start)![1];
  const tiles = (test: boolean) => (new Function("MODES", "el", `return MODES.filter(${filter})`)(MODES, { dataset: test ? { test: "1" } : {} }) as any[]);
  it("offers Tauziehen on live and on the test system, against the computer and for two", () => {
    const tug = MODES.find((m) => m.key === "tug");
    expect(tug).toMatchObject({ hide: true, tut: "own" });
    expect(tug.bot).toBeUndefined();
    expect(tug.test).toBeUndefined();
    expect(tiles(false).map((m) => m.key)).toContain("tug");
    const shown = tiles(true).find((m) => m.key === "tug");
    expect(shown?.tut).toBeTruthy();
  });
  it("opens the guided match of the mode itself, without a name", () => {
    expect(start).toContain("b.dataset.tutgame === 'tug'");
    expect(start).toContain("{ tutorial: true }");
  });
});

import { describe, expect, it } from "vitest";
// @ts-ignore plain JS modules
import * as rules from "../public/rt.js";
// @ts-ignore
import { TUG, TUG_LOADOUT } from "../public/tug-cards.js";
// @ts-ignore
import { tugCheck, tugPrice, tugRate, tugTakt } from "../public/tug.js";
// @ts-ignore
import { statsFor } from "../public/sim.js";
// @ts-ignore
import { EVENT_IDS, EVENT_WORDS, eventOf, TUG_EVENTS } from "../public/tug-events.js";
// @ts-ignore
import { tugBot } from "../public/tug-bot.js";
// @ts-ignore
import { newTugMatch } from "../public/tug-match.js";

const { createRt, rtAdvance, rtApply } = rules as any;
const LO = [TUG_LOADOUT, TUG_LOADOUT];
const make = (event: string | null | undefined, seed = 5) => {
  const b = createRt(seed, { tug: { loadouts: LO, v2: true, event } });
  b.money = [1e6, 1e6];
  b.tug.tier = [4, 4];
  return b;
};
const units = (b: any) => b.units.filter((u: any) => !u.dead && u.born !== undefined);
/** One delivery of `key` for side 0; returns the first man or machine of it. */
const out = (b: any, key: string) => {
  expect(rtApply(b, 0, { type: "queue", key, d: 1 })).toBe(null);
  rtAdvance(b, b.tick + tugTakt(b) + 60);
  return units(b).find((u: any) => u.card === key);
};
const price = (event: string | null, key: string) => tugPrice(make(event), key);

describe("Tauziehen: the event of a match", () => {
  it("is drawn from the seed alone: the same for both, ten of them, each with a name and a sentence", () => {
    const b = createRt(1234, { tug: { loadouts: LO, v2: true } }), c = createRt(1234, { tug: { loadouts: LO, v2: true } });
    expect(b.tug.event).toBe(c.tug.event);
    expect(b.tug.event).toBe(eventOf(1234));
    expect(new Set(Array.from({ length: 200 }, (_, i) => eventOf(i))).size).toBe(10);
    for (const l of ["de", "en"]) expect(Object.keys(EVENT_WORDS[l])).toEqual(Object.keys(TUG_EVENTS));
    expect(createRt(1234, { tug: { loadouts: LO } }).tug.event).toBeUndefined(); // the old rules draw none
  });
  it("fog halves every range, forced march speeds up, rapid fire shortens the pauses, thick air doubles the blasts", () => {
    const stat = (event: string | null, key = "gl") => { const b = make(event); return statsFor(b, out(b, key)); };
    const plain = stat(null);
    expect(stat("fog").r).toBe(plain.r / 2);
    expect(stat("march").s).toBeCloseTo(plain.s * 1.7, 5);
    expect(stat("rapid").cd).toBeCloseTo(plain.cd * 0.65, 5);
    expect(stat("boom").blast).toBe(plain.blast * 2);
  });
  it("tank day and uprising halve their prices, the refund follows", () => {
    expect(price("tanks", "kol")).toBe(price(null, "kol") / 2);
    expect(price("tanks", "ak")).toBe(price(null, "ak"));
    expect(price("uprising", "ak")).toBe(price(null, "ak") / 2);
    expect(price("uprising", "kol")).toBe(price(null, "kol"));
    const b = make("tanks");
    b.money = [1000, 0];
    rtApply(b, 0, { type: "queue", key: "kol", d: 1 });
    rtApply(b, 0, { type: "queue", key: "kol", d: -1 });
    expect(b.money[0]).toBeCloseTo(1000 - price("tanks", "kol") * (1 - TUG.refund), 5);
  });
  it("no-fly: helicopters cannot be ordered, by the computer neither", () => {
    const b = make("nofly");
    expect(tugCheck(b, 0, { type: "queue", key: "dro", d: 1 })).toBe("nofly");
    expect(tugCheck(b, 0, { type: "queue", key: "kol", d: 1 })).toBe(null);
    for (let i = 0; i < 20; i++) for (const a of tugBot(b, 0, () => i / 20)) expect(a.key).not.toBe("dro");
  });
  it("gold rush doubles the money, rapid supply delivers every 10 s, tough guys have more health", () => {
    expect(tugRate(make("gold"), 0)).toBeCloseTo(2 * tugRate(make(null), 0), 5);
    expect([tugTakt(make("supply")), tugTakt(make(null))]).toEqual([600, 900]);
    const b = make("supply");
    rtApply(b, 0, { type: "queue", key: "ak", d: 1 });
    rtAdvance(b, 11 * 60);
    expect(units(b).length).toBe(1);
    const hp = (event: string | null) => out(make(event), "ak").mh;
    expect(hp("tough")).toBeCloseTo(1.8 * hp(null), 5);
  });
  it("every event plays a whole stretch against the computer, with the works and the wall breaker", () => {
    for (const id of EVENT_IDS) {
      const M = newTugMatch({ seed: 3, loadouts: LO, bot: [0, 1], v2: true });
      M.b.tug = { ...M.b.tug, event: id, tier: [4, 4] };
      M.b.money = [3000, 3000];
      for (let t = 0; t < 2; t++) rtApply(M.b, t, { type: "keep" });
      while (M.b.tick < 5400 && !M.b.over) M.f.step(M.f, []);
      for (const u of M.b.units) expect([id, Number.isFinite(u.x), Number.isFinite(u.hp)]).toEqual([id, true, true]);
      expect(M.b.money.every((m: number) => Number.isFinite(m) && m >= 0)).toBe(true);
    }
  }, 120_000);
});

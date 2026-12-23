import { describe, it, expect } from "vitest";
// @ts-ignore
import { createRt, rtApply, rtStep, maxQueueOf, queueTotal, RT } from "../public/rt.js";
// @ts-ignore
import { unitPrice } from "../public/rt-cards.js";

describe("what comes back (Bene 23.12.2026)", () => {
  it("a sale returns 30 % of money, chips and scrap", () => {
    for (const [fac, key] of [["aegis", "kol"], ["freedom", "pkr"]] as const) {
      const b: any = createRt(3, { factions: [fac, "cartel"] });
      b.money = [10_000_000, 10_000_000]; b.chips = [1000, 1000]; b.scrap = [10_000, 10_000];
      const m = b.money[0], c = b.chips[0], s = b.scrap[0];
      expect(rtApply(b, 0, { type: "queue", key, d: 1 })).toBeNull();
      const paid = [m - b.money[0], c - b.chips[0], s - b.scrap[0]];
      expect(rtApply(b, 0, { type: "queue", key, d: -1 })).toBeNull();
      expect(m - b.money[0]).toBeCloseTo(paid[0] * 0.7);
      expect(c - b.chips[0]).toBeCloseTo(paid[1] * 0.7);
      expect(s - b.scrap[0]).toBeCloseTo(paid[2] * 0.7);
      expect(paid[0]).toBeGreaterThan(0);
    }
  });
  it("a card the game removes returns 30 % too, so the bonus cannot be used to sell dearer", () => {
    const b: any = createRt(3, { factions: ["cartel", "aegis"] });
    b.money = [10_000_000, 10_000_000];
    b.research[0].supply = true;
    while (queueTotal(b.queue[0]) < RT.maxQueue + 4) expect(rtApply(b, 0, { type: "queue", key: "uzi", d: 1 })).toBeNull();
    const n = b.queue[0].uzi, m = b.money[0], price = unitPrice("uzi", "cartel");
    b.research[0].supply = false;
    rtStep(b);
    const gone = n - b.queue[0].uzi;
    expect(gone).toBeGreaterThan(0);
    expect(b.money[0] - m).toBeCloseTo(gone * price * 0.3);
  });
});

describe("places bonus gone", () => {
  it("takes the most recently ordered cards back until the order fits, with a refund", () => {
    const b: any = createRt(3, { factions: ["cartel", "aegis"] });
    b.money = [10_000_000, 10_000_000];
    b.research[0].supply = true; // +4 places
    const keys = ["rek", "rek", "rek"];
    const order: string[] = [];
    for (let i = 0; i < RT.maxQueue + 4; i++) { const k = i % 2 ? "uzi" : "smu"; const e = rtApply(b, 0, { type: "queue", key: k, d: 1 }); if (e === null) order.push(k); else if (i < 2) console.log("ERR", k, e); }
    expect(queueTotal(b.queue[0])).toBeGreaterThan(RT.maxQueue);
    const before = b.money[0], total = queueTotal(b.queue[0]);
    b.research[0].supply = false; // the bonus is gone
    rtStep(b);
    expect(queueTotal(b.queue[0])).toBeLessThanOrEqual(maxQueueOf(b, 0));
    expect(queueTotal(b.queue[0])).toBeGreaterThanOrEqual(maxQueueOf(b, 0) - 2);
    expect(b.money[0]).toBeGreaterThan(before);
    // what stays is the oldest part of the order
    const left: any = {}; for (const k of order.slice(0, order.length - (total - queueTotal(b.queue[0])))) left[k] = (left[k] ?? 0) + 1;
    for (const k of Object.keys(b.queue[0])) expect(b.queue[0][k]).toBe(left[k] ?? 0);
    expect(keys.length).toBe(3);
  });
});

describe("boss dies", () => {
  it("the last ordered cards (the two Sicarios) go first", () => {
    const b: any = createRt(3, { factions: ["cartel", "aegis"] });
    b.money = [10_000_000, 10_000_000];
    b.hz.boss[0] = { k: 0 }; // the boss sits in his house: +10 places
    const base = RT.maxQueue;
    while (queueTotal(b.queue[0]) < base + 4) expect(rtApply(b, 0, { type: "queue", key: "uzi", d: 1 })).toBeNull();
    expect(rtApply(b, 0, { type: "queue", key: "sic", d: 1 })).toBeNull();
    expect(rtApply(b, 0, { type: "queue", key: "sic", d: 1 })).toBeNull();
    expect(queueTotal(b.queue[0])).toBeGreaterThan(base);
    b.hz.boss[0] = null; // the boss dies
    rtStep(b);
    expect(b.queue[0].sic ?? 0).toBe(0);
    expect(queueTotal(b.queue[0])).toBeLessThanOrEqual(base);
  });
});

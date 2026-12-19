import { describe, it, expect } from "vitest";
// @ts-ignore
import { createRt, rtApply, rtStep, maxQueueOf, queueTotal, RT } from "../public/rt.js";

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

// The report of a match of "Tauziehen": from the match in the browser to the numbers, and what the server refuses.
import { describe, expect, it } from "vitest";
import { tugReport } from "../public/balance-tug.js";
// @ts-ignore plain JS module
import { newTugMatch } from "../public/tug-match.js";
// @ts-ignore plain JS module
import { TUG_LOADOUT } from "../public/tug-cards.js";
import { aggregate, filtersOf } from "../src/balance";
import { senderOf, TUG_GUESTS_PER_HOUR, TugGate, tugRecord } from "../src/balance-tug";

const report = () => {
  const m = newTugMatch({ seed: 3, loadouts: [TUG_LOADOUT], level: "easy" });
  expect(m.act(0, { type: "queue", key: "uzi", d: 1 })).toBeNull();
  expect(m.act(0, { type: "worker" })).toBeNull();
  for (let i = 0; i < 600; i++) m.f.step(m.f, []);
  return tugReport({ level: "easy", loadout: m.b.tug.lo[0], orders: m.b.log, ticks: m.b.tick, over: m.b.over, winner: m.b.winner })!;
};
const stored = (r: any, i: number) => ({ ...tugRecord(r)!, id: `t${i}`, ts: 0, ver: 1 });

describe("Tauziehen reports", () => {
  it("carries the orders of the player into the numbers", () => {
    const r = report();
    expect(r).toMatchObject({ result: "left", units: { uzi: [1, expect.any(Number)] }, build: { worker: expect.any(Number) } });
    const win = { ...r, result: "win", ticks: 20_000 }, loss = { ...win, result: "loss", units: {} };
    const out = aggregate([stored(win, 0), stored(loss, 1), stored(r, 2)], filtersOf(new URLSearchParams("mode=tug&kind=ranked")));
    expect(out).toMatchObject({ matches: 2, baseline: 0.5, excluded: { aborted: 1 } });
    expect(out.units.find((u) => u.key === "uzi")).toMatchObject({ eligible: 2, used: 1, n: 1, wins: 1 });
    expect(out.loadouts.find((u) => u.key === "uzi")).toMatchObject({ eligible: 2, used: 2, n: 2, wins: 1 });
    expect(out.buildings.find((u) => u.key === "worker")).toMatchObject({ used: 2 });
  });
  it("is sent once, when a match is left, and not for matches that are not to be counted", () => {
    const real = globalThis.fetch, sent: string[] = [];
    globalThis.fetch = (async (url: string, init: { body: string }) => { sent.push(`${url} ${init.body}`); return new Response(null); }) as never;
    try {
      for (const report of [true, false]) {
        const m = newTugMatch({ seed: 3, loadouts: [TUG_LOADOUT], report });
        for (let i = 0; i < 400; i++) m.f.step(m.f, []);
        m.leave(); m.leave();
      }
    } finally { globalThis.fetch = real; }
    expect(sent).toHaveLength(1);
    expect(sent[0]).toContain('/api/tug-report {"level":"medium"');
  });
  it("refuses anything it does not know and impossible numbers", () => {
    const r = report();
    expect(tugRecord(r)).not.toBeNull();
    for (const bad of [{ level: "god" }, { loadout: ["uzi"] }, { result: "x" }, { ticks: 1e15 }, { ticks: 5 }, { trench: 999 }, { units: { benmueller: [1, 0] } }, { units: { uzi: [1e9, 0] } }, { build: { benmueller: 1 } }])
      expect(tugRecord({ ...r, ...bad }), JSON.stringify(bad)).toBeNull();
    expect(tugRecord(null)).toBeNull();
  });
  it("counts giving up as a lost match, reported once", () => {
    const real = globalThis.fetch, sent: any[] = [];
    globalThis.fetch = (async (_: string, init: { body: string }) => { sent.push(JSON.parse(init.body)); return new Response(null); }) as never;
    try {
      const m = newTugMatch({ seed: 3, loadouts: [TUG_LOADOUT], report: true });
      for (let i = 0; i < 400; i++) m.f.step(m.f, []);
      m.leave(true); m.leave(); // the button, then "to the menu"
    } finally { globalThis.fetch = real; }
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ result: "loss", gaveUp: true });
    expect(tugRecord(sent[0])).toMatchObject({ end: "forfeit", winner: 1 });
    expect(tugRecord({ ...sent[0], result: "win" })).toBeNull();
  });
  it("cannot be shut for a whole day by a sender with many addresses", () => {
    expect(senderOf("2001:db8:1:2:aaaa::1")).toBe(senderOf("2001:0db8:0001:0002:ffff:ffff:ffff:ffff"));
    expect(senderOf("2001:db8:1:3::1")).not.toBe(senderOf("2001:db8:1:2::1"));
    expect(senderOf("::ffff:1.2.3.4")).toBe("1.2.3.4");
    const gate = new TugGate(), t = 7 * 3_600_000;
    expect(gate.allow("2001:db8::1", null, t)).toBe(true);
    expect(gate.allow("2001:db8::2", null, t + 1)).toBe(false); // same /64
    let taken = 1;
    for (let i = 0; i < 3100; i++) if (gate.allow(`10.${i >> 8}.${i & 255}.1`, null, t + 2 + i)) taken++;
    expect(taken).toBe(TUG_GUESTS_PER_HOUR);
    expect(gate.allow("192.0.2.1", null, t + 4000)).toBe(false);
    expect(gate.allow("192.0.2.1", "discord:1", t + 4000)).toBe(true); // signed in: a quota of its own
    expect(gate.allow("192.0.2.1", null, t + 3_600_000)).toBe(true); // the next hour is open again
  });
});

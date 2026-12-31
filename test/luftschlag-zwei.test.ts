// The air strike of the new Classic has two marks (Bene 31.12.2026): one price, one cooldown, two bombs, the second STRIKE.second later.
import { describe, expect, it } from "vitest";
import { createRt, rtApply, rtEntry, rtStep, RT } from "../public/rt.js";
import { DT, simUnit, STRIKE } from "../public/sim.js";
import { priceIn } from "../public/rt-cards.js";

const classic = () => { const b = createRt(7, { probe: true, alt: true, factions: ["aegis", "krasny"] } as any); b.money = b.money.map(() => 5_000_000); return b; };
const foe = (b: any, x: number, y: number) => { const u = simUnit(b, { id: b.nid++, team: 1, x, y, t: "mg" }, 0); /* an emplacement: it stays where it is */ u.born = undefined; u.hp = u.mh = 5000; b.units.push(u); return u; };
const run = (b: any, secs: number) => { const ev: any[] = []; for (let i = 0; i < Math.round(secs / DT); i++) rtStep(b, ev); return ev; };

describe("air strike with two marks", () => {
  it("drops one bomb on each mark, the second STRIKE.second later, for one price and one cooldown", () => {
    const b = classic(), a = foe(b, 9000, 600), c = foe(b, 11000, 5500), m = b.money[0];
    expect(rtApply(b, 0, { type: "strike", x: 9000, y: 600, x2: 11000, y2: 5500 })).toBeNull();
    expect(m - b.money[0]).toBe(priceIn("strike", true));
    expect(b.strikes.length).toBe(2);
    expect(rtApply(b, 0, { type: "strike", x: 9000, y: 600, x2: 11000, y2: 5500 })).toBe("cool");
    const ev = run(b, STRIKE.from + STRIKE.second + 0.5), jets = ev.filter((e) => e.k === "jet"), hits = ev.filter((e) => e.k === "bmbhit");
    expect(jets.length).toBe(2); expect(jets[0].nd).toBeUndefined(); expect(jets[1].nd).toBe(1);
    expect(hits.map((e) => [e.x, e.y])).toEqual([[9000, 600], [11000, 5500]]);
    expect(a.mh - a.hp).toBe(STRIKE.dmg); expect(c.mh - c.hp).toBe(STRIKE.dmg);
  });
  it("hits the second mark exactly STRIKE.second after the first", () => {
    const b = classic(); foe(b, 9000, 600);
    rtApply(b, 0, { type: "strike", x: 9000, y: 600, x2: 11000, y2: 5500 });
    const at: number[] = []; for (let i = 0; i < 600; i++) { const ev: any[] = []; rtStep(b, ev); for (const e of ev) if (e.k === "bmbhit") at.push(b.tick); }
    expect(at.length).toBe(2); expect(at[1] - at[0]).toBe(Math.round(STRIKE.second / DT));
  });
  it("both marks on one place hit it twice", () => {
    const b = classic(), a = foe(b, 9000, 600);
    expect(rtApply(b, 0, { type: "strike", x: 9000, y: 600, x2: 9000, y2: 600 })).toBeNull();
    run(b, STRIKE.from + STRIKE.second + 0.5);
    expect(a.mh - a.hp).toBe(2 * STRIKE.dmg);
  });
  it("refuses a second mark beside the field and takes no money for it", () => {
    const b = classic(), m = b.money[0];
    expect(rtApply(b, 0, { type: "strike", x: 9000, y: 600, x2: b.w + 500, y2: 1500 })).toBe("bad");
    expect(rtApply(b, 0, { type: "strike", x: 9000, y: 600, x2: 9000, y2: NaN })).toBe("bad");
    expect(b.money[0]).toBe(m); expect(b.strikes.length).toBe(0);
  });
  it("without a second mark it is one bomb, and outside the new Classic a second mark is ignored", () => {
    const b = classic(); expect(rtApply(b, 0, { type: "strike", x: 9000, y: 600 })).toBeNull(); expect(b.strikes.length).toBe(1);
    const old = createRt(7, { houses: false }); old.money = old.money.map(() => 5_000_000);
    expect(rtApply(old, 0, { type: "strike", x: 9000, y: 600, x2: 11000, y2: 5500 })).toBeNull(); expect(old.strikes.length).toBe(1);
  });
  it("the server keeps the second mark of an order and drops a broken one", () => {
    expect(rtEntry(1, 0, { type: "strike", x: 9000.4, y: 600, x2: 11000.6, y2: 5500 })?.a ?? rtEntry(1, 0, { type: "strike", x: 9000.4, y: 600, x2: 11000.6, y2: 5500 })).toMatchObject({ type: "strike", x: 9000, x2: 11001, y2: 5500 });
    expect(rtEntry(1, 0, { type: "strike", x: 9000, y: 600, x2: -5, y2: 5500 })).toBeNull();
    expect(RT.strikeCool).toBeGreaterThan(0);
  });
});

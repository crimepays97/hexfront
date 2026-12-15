import { describe, expect, it } from "vitest";
import { createRt, rtAdvance, RT } from "../public/rt.js";
import { addTotals, canon, cleanFlat, flatStats, matchStats } from "../public/match-stats.js";

function play(seed: number, ticks: number) {
  const b = createRt(seed);
  b.money = [250_000, 250_000]; // the tests were written for the former start capital
  const log = [
    { tick: 1, team: 1, a: { type: "give", res: "money", amount: 1_000_000, to: 1 } },
    { tick: 5, team: 0, a: { type: "queue", key: "uzi", d: 1, n: 3 } },
    { tick: 5, team: 1, a: { type: "queue", key: "ak", d: 1, n: 2 } },
    { tick: 20, team: 0, a: { type: "worker" } },
    { tick: 30, team: 0, a: { type: "build", key: "oil" } },
    { tick: 3000, team: 1, a: { type: "fort", key: "mg", x: RT.w - 3368, y: 1500 } },
    { tick: 60, team: 1, a: { type: "queue", key: "ak", d: -1 } },
  ];
  b.log = log.map((e) => ({ ...e }));
  rtAdvance(b, ticks);
  return b;
}

describe("Matchstatistik", () => {
  it("zaehlt Bestellungen, Arbeiter und Gebaeude", () => {
    const b = play(7, 3100);
    const [me, foe] = matchStats(b);
    expect(me["b.uzi"]).toBe(3);
    expect(me["g.workers"]).toBe(1);
    expect(foe["b.ak"]).toBe(1); // 2 bestellt, 1 zurueck
    expect(foe["f.mg"]).toBe(1);
    expect(me["g.income"]).toBeGreaterThan(0);
    expect(me["g.spent"]).toBeGreaterThan(0);
  });
  it("Einheiten erscheinen im Takt des Tickers", () => {
    const b = play(7, RT.ticks * 2 + 5);
    const [me] = matchStats(b);
    expect(me["s.uzi"]).toBe(6);
    expect(me["g.units"]).toBe(6);
  });
  it("zwei Laeufe mit demselben Startwert ergeben dieselbe Tabelle", () => {
    const a = play(11, RT.ticks * 3), c = play(11, RT.ticks * 3);
    expect(canon(flatStats(a, 0))).toBe(canon(flatStats(c, 0)));
    expect(canon(flatStats(a, 1))).toBe(canon(flatStats(c, 1)));
  });
  it("Vorschau (Kopie) veraendert die Zaehler nicht", async () => {
    const { rtPreview } = await import("../public/rt.js");
    const b = play(3, 10);
    const before = canon(flatStats(b, 0));
    rtPreview(b, 0, [{ type: "queue", key: "uzi", d: 1 }, { type: "worker" }]);
    expect(canon(flatStats(b, 0))).toBe(before);
  });
  it("Summen und Bestwerte", () => {
    let t = addTotals({}, { "g.dmg": 100, "b.uzi": 2 });
    t = addTotals(t, { "g.dmg": 50, "b.uzi": 1 });
    expect(t["g.dmg"]).toBe(150);
    expect(t["m.dmg"]).toBe(100);
    expect(t["b.uzi"]).toBe(3);
  });
  it("Server-Eingabe wird bereinigt", () => {
    expect(cleanFlat({ "g.dmg": 5, "x.y": 4, "b.uzi": -3, "k.ak": "9", "d.ak": 1e15, "s.ak": 2.4 })).toEqual({ "g.dmg": 5, "s.ak": 2 });
    expect(cleanFlat(null)).toEqual({});
  });
});

import { describe, expect, it } from "vitest";
// @ts-ignore plain JS module without declarations
import { txt, nameOf, playerRows, unitsModel, incomeModel, moneyValue, moneyBetween, statusText, tickModel, lobbyModel, overModel } from "../public/console-view.js";

// @ts-ignore plain JS module without declarations
import { createRt, rate, RT, rtStep } from "../public/rt.js";
// @ts-ignore plain JS module without declarations
import { DT } from "../public/sim.js";

// one state object per screen (fields as game.js hands them to tablet.js update, plan "Schnittstelle der Oberflaeche")
const rt = (o: Record<string, unknown> = {}) => ({ lang: "de", screen: "play", seat: 0, me: 0, names: ["Ben", "Leon"], online: [true, true], money: 12345.9, rate: 1234.4, bonus: false, foeBonus: false, tickIn: 14, tickSecs: 20, countdown: null, alive: [12, 9], won: false, winner: null, mute: false, inviteUrl: "x", flat: false, keys: {}, ...o });

describe("console view: play", () => {
  it("tick bar fills as the tick approaches", () => {
    expect(tickModel(rt())).toMatchObject({ mode: "tick", text: "Tick in 14 s", secs: 14 });
    expect(tickModel(rt()).frac).toBeCloseTo(0.3);
    expect(tickModel(rt({ tickIn: 20 })).frac).toBe(0);
    expect(tickModel(rt({ tickIn: 0 })).frac).toBe(1);
    expect(tickModel(rt({ tickIn: 0.2 })).text).toBe("Tick in 1 s"); // rounds up, never shows 0 before the tick
    expect(tickModel(rt({ tickIn: 99 })).frac).toBe(0); // clamped
    expect(tickModel(rt({ lang: "en" })).text).toBe("Tick in 14 s");
  });
  it("income per second, +10 % only with bonus", () => {
    expect(incomeModel(rt())).toEqual({ value: 1234, label: "EINNAHMEN/S.", bonus: false });
    expect(incomeModel(rt({ bonus: true, lang: "en" }))).toEqual({ value: 1234, label: "INCOME/S.", bonus: true });
    expect(txt("en").bonus).toBe("+10 %");
  });
  it("money is whole units and never negative", () => {
    expect(moneyValue(rt())).toBe(12300); // steps of 100, rounded down
    expect(moneyValue(rt({ money: -5 }))).toBe(0);
  });
  it("counts on between two bookings, evenly and without ever stepping back (Bene 29.12.2026)", () => {
    const b: any = createRt(3, { factions: ["aegis", "krasny"], probe: true, alt: true }), seen: number[] = [];
    for (let i = 0; i < 61; i++) { rtStep(b, []); seen.push(moneyBetween(b.money[0], rate(b, 0), b.tick, RT.payTicks, DT)); }
    const per = rate(b, 0) * DT * 6; expect(per).toBeGreaterThan(0);
    for (let i = 6; i < seen.length; i++) expect(seen[i] - seen[i - 6]).toBeCloseTo(per, 4); // the same step every 0.1 s
    for (let i = 1; i < seen.length; i++) expect(seen[i]).toBeGreaterThanOrEqual(seen[i - 1]);
    const face = seen.filter((_, i) => i % 6 === 0).map((money) => moneyValue(rt({ money }))); expect(face.every((v) => v % 100 === 0)).toBe(true);
    if (rate(b, 0) === 1000) for (let i = 1; i < face.length; i++) expect(face[i] - face[i - 1]).toBe(100);
    expect(moneyBetween(500, 0, 7, 12, DT)).toBe(500); // match over or held: nothing is added
  });
  it("players: me first, online dots, foe bonus tag", () => {
    expect(playerRows(rt())).toEqual([{ cls: "me", name: "Ben", online: true, bonus: false, fac: null }, { cls: "foe", name: "Leon", online: true, bonus: false, fac: null }]);
    const r = playerRows(rt({ me: 1, seat: 1, names: ["Ben", "Leon"], online: [false, true], foeBonus: true }));
    expect(r[0]).toMatchObject({ name: "Leon", online: true });
    expect(r[1]).toMatchObject({ name: "Ben", online: false, bonus: true });
    expect(playerRows(rt({ facs: ["aegis", "krasny"] })).map((x: any) => x.fac)).toEqual(["aegis", "krasny"]);
  });
  it("empty names fall back to You / Enemy", () => {
    expect(nameOf(rt({ names: ["", ""] }), 0)).toBe("Du");
    expect(nameOf(rt({ names: ["", ""], lang: "en" }), 1)).toBe("Enemy");
  });
  it("units own first", () => {
    expect(unitsModel(rt())).toEqual({ label: "Kampfkraft", me: 12, foe: 9 });
    expect(unitsModel(rt({ me: 1, seat: 1 }))).toMatchObject({ me: 9, foe: 12 });
  });
});

describe("console view: countdown, gate, lobby, spect, over", () => {
  it("countdown beats the tick", () => {
    expect(tickModel(rt({ countdown: 2.1 }))).toMatchObject({ mode: "countdown", text: "Start in 3", frac: 0 });
    expect(tickModel(rt({ countdown: 0 })).text).toBe("Start in 0");
  });
  it("gate: idle, no status text", () => {
    const g = rt({ screen: "gate", seat: null, names: ["", ""], online: [false, false] });
    expect(tickModel(g)).toMatchObject({ mode: "idle", text: "" });
    expect(statusText(g)).toBe("");
  });
  it("lobby: waiting seat, then both here, then opponent offline", () => {
    expect(tickModel(rt({ screen: "lobby" })).text).toBe("wartet auf Mitspieler");
    expect(lobbyModel(rt({ screen: "lobby", names: ["Ben", ""], online: [true, false] }))).toMatchObject({ meName: "Ben ✓", foeName: "", foeCls: "wait" });
    expect(lobbyModel(rt({ screen: "lobby" }))).toMatchObject({ foeName: "Leon ✓", foeCls: "here" });
    expect(lobbyModel(rt({ screen: "lobby", online: [true, false] }))).toMatchObject({ foeName: "Leon · offline", foeCls: "off" });
    expect(lobbyModel(rt({ screen: "lobby", lang: "en" })).foeLabel).toBe("Enemy");
  });
  it("spectator: dark money and income, status text", () => {
    const s = rt({ screen: "spect", seat: null });
    expect(moneyValue(s)).toBeNull();
    expect(incomeModel(s).value).toBeNull();
    expect(tickModel(s)).toMatchObject({ mode: "idle", text: "Zuschauer" });
  });
  it("over: won, lost, draw", () => {
    expect(overModel(rt({ screen: "over", won: true, winner: 0 }))).toMatchObject({ kind: "won", title: "SIEG", foe: "gegen Leon", again: "Nochmal spielen", menu: "Hauptmenü" });
    expect(overModel(rt({ screen: "over", won: false, winner: 1, lang: "en" }))).toMatchObject({ kind: "lost", title: "DEFEAT", foe: "vs Leon" });
    expect(overModel(rt({ screen: "over", winner: null })).kind).toBe("over");
    expect(statusText(rt({ screen: "over", won: true, winner: 0 }))).toBe("du hast gewonnen");
    expect(statusText(rt({ screen: "over", won: false, winner: 1 }))).toBe("du hast verloren");
  });
  it("every text exists in de and en (only these two languages)", () => {
    expect(Object.keys(txt("de")).sort()).toEqual(Object.keys(txt("en")).sort());
    expect(txt("zh")).toBe(txt("de"));
  });
});

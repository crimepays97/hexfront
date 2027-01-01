import { describe, it, expect, vi, afterEach } from "vitest";
// @ts-ignore plain JS modules
import { createRt, rtApply, rtStep } from "../public/rt.js";
// @ts-ignore
import { waveOrder } from "../public/wave-bar.js";
// @ts-ignore
import { SQUAD } from "../public/squad.js";

const make = (factions = ["aegis", "krasny"]) => { const b: any = createRt(3, { factions, probe: true, alt: true }); b.money = [1e8, 1e8]; b.chips = [1e4, 1e4]; return b; };
const wave = (b: any, p: number, units: any) => { expect(rtApply(b, p, { type: "deploy", units })).toBeNull(); rtStep(b); return b.waves[p].at(-1).t; };

describe("Shift + click on the symbol of a wave orders it again", () => {
  it("the whole wave comes back, the fallen too, on top of the queue; nothing is paid and the queue passed in stays as it was", () => {
    const b = make(), t = wave(b, 0, { ak: 3, gl: 2 }), have = { ak: 1 }, money = [...b.money];
    b.units.find((u: any) => u.wv === t && u.card === "ak").dead = true;
    expect(waveOrder(b, 0, have, t)).toMatchObject({ units: { ak: 4, gl: 2 }, n: 5, err: null });
    expect(have).toEqual({ ak: 1 }); expect(b.money).toEqual(money);
    expect(waveOrder(b, 0, {}, 999)).toBeNull(); expect(waveOrder(b, 1, {}, t)).toBeNull();
  });
  it("cards count, not men: a squad card of Krasny Vektor stays one card, also after the research that adds a man", () => {
    const b = make(), t = wave(b, 1, { rek: 3 });
    expect(b.units.filter((u: any) => u.wv === t).length).toBeGreaterThan(3);
    b.research[1] = { ...b.research[1], wehr: true };
    expect(waveOrder(b, 1, {}, t).units).toEqual({ rek: 3 });
  });
  it("too little money: as much as fits, mixed, with the reason; a full queue takes nothing", () => {
    const b = make(), t = wave(b, 0, { ak: 4, gl: 4 }); b.money[0] = 0;
    expect(waveOrder(b, 0, {}, t)).toMatchObject({ units: {}, n: 0, err: "money" });
    b.money[0] = 1e8; const r = waveOrder(b, 0, { ak: SQUAD.queue - 4 }, t);
    expect(r.n).toBe(4); expect(r.units).toEqual({ ak: SQUAD.queue - 2, gl: 2 }); expect(r.err).toBe("squadfull");
  });
});

describe("window of a clicked unit", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("an own emplacement that can be upgraded shows the button with the short price (V717 stopped the display here)", async () => {
    const el = (): any => { const kids: any = {}, cls = new Set<string>(); return { style: { setProperty() {}, removeProperty() {} }, dataset: {}, innerHTML: "", hidden: true, append() {}, setAttribute() {}, addEventListener() {}, querySelectorAll: () => [], querySelector(q: string) { return (kids[q] ??= Object.assign(el(), { parentElement: {} })); },
      classList: { add: (c: string) => cls.add(c), remove: (c: string) => cls.delete(c), contains: (c: string) => cls.has(c), toggle: (c: string, on: boolean) => (on ? cls.add(c) : cls.delete(c)) } }; };
    const made: any[] = [];
    vi.stubGlobal("document", { body: el(), addEventListener() {}, querySelector: () => null, getElementById: () => null, createElement: () => { const e = el(); made.push(e); return e; } });
    vi.stubGlobal("addEventListener", () => {});
    // @ts-ignore
    const { unitStats } = await import("../public/unit-stats.js");
    const info = { lang: "de", name: "MG", id: 1, hp: 10, mh: 10, range: 100, dmg: 0, kills: 0, left: null, up: { to: 2, cost: 156000, can: true } };
    unitStats(info); const box = made.find((e) => e.id === "unitbox");
    expect(box.querySelector(".ub-actions").innerHTML).toMatch(/data-up="1".*156/);
    unitStats({ ...info, lang: "en" }); expect(box.querySelector(".ub-actions").innerHTML).toMatch(/data-up="1".*156/);
  });
});

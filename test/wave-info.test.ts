import { describe, it, expect } from "vitest";
// @ts-ignore plain JS modules
import { createRt, rtApply, rtStep } from "../public/rt.js";
// @ts-ignore
import { waveInfo, waveState } from "../public/wave-info.js";
// @ts-ignore
import { waveList } from "../public/wave-bar.js";
// @ts-ignore
import { levelInfo } from "../public/level-info.js";
// @ts-ignore
import { XP } from "../public/xp.js";
// @ts-ignore
import { sitInfo } from "../public/sit-info.js";

const make = () => { const b: any = createRt(3, { factions: ["aegis", "krasny"], probe: true, alt: true }); b.money = [1e8, 1e8]; b.chips = [1e4, 1e4]; return b; };
const wave = (b: any) => { rtApply(b, 0, { type: "deploy", units: { ak: 3, gl: 2 } }); rtStep(b); return b.waves[0].at(-1).t; };

import { vi } from "vitest";
vi.mock("../public/maps/classic-v3.js", () => import("./fixtures/classic-v3-square.js")); // the statue stands on the big square: Sand Canyon of 31.12.2026 has none

describe("info windows of the new Classic", () => {
  it("a wave: every kind of unit with the living, the fallen and those who broke through; what the dead did stays", () => {
    const b = make(), t = wave(b), men = b.units.filter((u: any) => u.wv === t);
    expect(waveState(b, 0, t)).toMatchObject({ all: 5, live: 5, lost: 0, home: 0, kills: 0 }); expect(waveState(b, 0, t).cards.map((c: any) => c.key + c.all).sort()).toEqual(["ak3", "gl2"]);
    const [dead, home] = men.filter((u: any) => u.card === "ak"); b.stat[dead.id] = { kills: 2, dmg: 90 }; dead.hp = 0; dead.dead = true; home.home = true;
    const now = waveState(b, 0, t); expect(now).toMatchObject({ all: 5, live: 3, lost: 1, home: 1, kills: 2, dmg: 90 });
    for (let i = 0; i < 60 * 90 && b.units.includes(dead); i++) rtStep(b); expect(b.units.includes(dead)).toBe(false);
    const later = waveState(b, 0, t); expect(later.kills).toBeGreaterThanOrEqual(2); expect(later.dmg).toBeGreaterThanOrEqual(90); expect(later.home).toBeGreaterThanOrEqual(1); expect(later.live + later.lost + later.home).toBe(5);
  }, 60000);
  it("the window of a wave shows a picture per kind and fits both languages; the other modes keep their records", () => {
    const b = make(), t = wave(b), w = waveList(b, 0).find((x: any) => x.t === t), i = waveInfo(b, 0, w, "de");
    expect(i.title).toBe("Welle 1"); expect(i.sheet.split('class="wi-u"').length - 1).toBe(2); expect(i.sheet).toContain("ak.webp"); expect(i.sheet).toContain("Neutral"); expect(waveInfo(b, 0, w, "en").sheet).not.toMatch(/undefined|NaN|Gefallen/);
    expect(waveState(b, 0, 99)).toBeNull();
  });
  it("the next level: numbers before and after from the rules, and what is missing", () => {
    const b = make(); b.cxp[0] = XP.steps[1]; const i = levelInfo(b, 0, "ak", "de").sheet; expect(i).toMatch(/100<\/s><i>›<\/i>120/); expect(i).toMatch(/1 Punkt · [\d,]+ K \$/); expect(i).not.toContain("Es fehlen"); b.money[0] = 0; expect(levelInfo(b, 0, "ak", "de").sheet).toContain("Es fehlen");
  });
  it("the statue: nobody, you, the enemy", () => {
    const b = make(), say = (own: number) => { b.plaza.own = own; return sitInfo(b, 0, { key: "square", owner: own }, "de").sheet; };
    expect(say(-1)).toContain("Gehört niemandem"); expect(say(-1)).toContain("30 s"); expect(say(0)).toContain("Gehört dir"); expect(say(1)).toContain("Dem Gegner gehört");
  });
});

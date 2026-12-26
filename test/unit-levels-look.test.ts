// The look of the units on level II and III of the new "Classic" (Bene 26.12.2026): every unit that rises has one, a picture in the wiki, and its own marks on the switch.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const root = new URL("../public/", import.meta.url), read = (f: string) => readFileSync(new URL(f, root), "utf8");

describe("looks of level II and III", () => {
  it("every unit with levels is known to one of the two model files", async () => {
    const { WIKI_CARDS, WEAPONS } = await import("../public/rt-cards.js").then(async (m) => ({ ...m, ...(await import("../public/sim.js")) })), { unitLevels } = await import("../public/card-tip.js");
    const veh = read("model-level-veh.js"), names = [...veh.slice(veh.indexOf("const UNIT = {"), veh.indexOf("export const hasVehicleLevels")).matchAll(/(\w+): F\('/g)].map((m) => m[1]);
    const kits = veh.slice(veh.indexOf("const KIT = {"), veh.indexOf("const BANDS"));
    const vehicles = [...WIKI_CARDS].filter((k: string) => unitLevels(k) && !(WEAPONS as Record<string, unknown>)[k] && !["rek", "uzi"].includes(k));
    expect(vehicles.length).toBeGreaterThan(20);
    for (const k of vehicles) { expect(names, k).toContain(k); expect(kits, k).toMatch(new RegExp(`\\b${k}\\(W, lv\\)`)); }
  });
  it("the wiki has a picture for each level, the field a skin of its own", async () => {
    const { WIKI_CARDS, skinOf } = await import("../public/rt-cards.js"), { unitLevels } = await import("../public/card-tip.js");
    for (const k of WIKI_CARDS) for (const n of unitLevels(k) ? ["", "-2", "-3"] : [""]) expect(existsSync(new URL(`img/wiki/card/${k}${n}.webp`, root)), k + n).toBe(true);
    expect([1, 2, 3].map((xl) => skinOf({ t: "sol", w: "ak", id: 1, xl }))).toEqual(["ak", "ak~2", "ak~3"]);
    expect(skinOf({ t: "kol", id: 1, xl: 3 })).toBe("~3");
  });
  it("units are switched with I, II and the golden star, emplacements keep Stufe 1 to 3", async () => {
    const { levelSwitch } = await import("../public/card-tip.js"), text = (h: string) => [...h.matchAll(/<button[^>]*>(.*?)<\/button>/g)].map((m) => m[1].replace(/<[^>]+>/g, ""));
    expect(text(levelSwitch(1, "de", true))).toEqual(["I", "II", "★"]); expect(text(levelSwitch(1, "de"))).toEqual(["Stufe 1", "Stufe 2", "Stufe 3"]);
  });
  it("the assault trooper has his new shots, the third level another one", async () => {
    const { fireKey } = await import("../public/sound-keys.js");
    expect([1, 2, 3].map((xl) => fireKey({ t: "sol", w: "ak", xl }))).toEqual(["m16", "m16", "ak3"]);
    expect([1, 2, 3].map((xl) => fireKey({ t: "btr", xl }))).toEqual(["btr", "btr", "btr3"]);
  });
});

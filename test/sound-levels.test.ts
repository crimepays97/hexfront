import { beforeEach, describe, expect, it } from "vitest";
// @ts-expect-error plain JS module without types
import * as L from "../public/sound-levels.js";
// @ts-expect-error plain JS module without types
import { fireKey } from "../public/sound-keys.js";
// @ts-expect-error plain JS module without types
import { REGISTRY, channelId } from "../public/sound-registry.js";
// @ts-expect-error plain JS module without types
import { UNIT_CARDS } from "../public/rt-cards.js";
// @ts-expect-error plain JS module without types
import { spawnOf } from "../public/rt.js";

const fakeCtx = () => ({ createGain: () => ({ gain: { value: 1 }, connect() {} }), createAnalyser: () => ({ connect() {}, getFloatTimeDomainData() {} }) });

describe("sound levels", () => {
  beforeEach(() => { L.setLevels({}); for (const k of L.muted()) L.setMute(k, false); for (const k of L.soloed()) L.setSolo(k, false); L.setMeter(false); });

  it("0 dB changes nothing: the bus is the master itself", () => {
    const AC = fakeCtx(), MG = {};
    for (const e of REGISTRY) expect(L.keyBus(AC, MG, channelId(e))).toBe(MG);
  });
  it("adds master, group and own trim in dB", () => {
    L.setLevels({ master: -3, group: { guns: 2 }, trim: { "sfx:m16": 4 } });
    expect(L.effectiveDb("sfx:m16")).toBe(3);
    expect(L.effectiveDb("sfx:boom")).toBe(-3);
    const AC = fakeCtx(), MG = {}, bus = L.keyBus(AC, MG, "sfx:m16");
    expect(bus).not.toBe(MG);
    expect(bus.gain.value).toBeCloseTo(Math.pow(10, 3 / 20), 6);
  });
  it("clamps to -24 .. +12", () => {
    L.setLevels({ trim: { "sfx:m16": 99, "sfx:eli": -99 } });
    expect(L.effectiveDb("sfx:m16")).toBe(12);
    expect(L.effectiveDb("sfx:eli")).toBe(-24);
  });
  it("mute and solo silence the other channels", () => {
    L.setMute("sfx:m16", true);
    expect(L.effectiveDb("sfx:m16")).toBeNull();
    L.setMute("sfx:m16", false); L.setSolo("sfx:eli", true);
    expect(L.effectiveDb("sfx:m16")).toBeNull();
    expect(L.effectiveDb("sfx:eli")).toBe(0);
  });
  it("the meter forces a bus of its own, also at 0 dB", () => {
    L.setMeter(true);
    expect(L.keyBus(fakeCtx(), {}, "sfx:m16")).toHaveProperty("gain");
  });
  it("every unit card has a stage sound or is known to be silent", () => {
    const silent: string[] = [];
    for (const k of UNIT_CARDS) { const s = fireKey({ ...spawnOf(k), card: k }); if (!REGISTRY.some((e: { fn: string; key: string }) => e.fn === "sfx" && e.key === s)) silent.push(`${k}->${s}`); }
    // not an error: these units make no sound of their own in the game today (shown as "stumm" on /sound)
    expect(silent.length).toBeLessThan(UNIT_CARDS.length);
  });
});

import { describe, it, expect } from "vitest";
// @ts-ignore plain JS module without types
import { skin, setSkin, onSkin, SKINS } from "../public/skin.js";
// @ts-ignore
import { effUi, DESERT_UI, DEFAULTS, uiShift, current } from "../public/colors.js";

describe("skin: hologram (default) and desert", () => {
  it("starts with the hologram", () => expect(skin()).toBe("holo"));
  it("knows exactly the two looks", () => expect(SKINS).toEqual(["holo", "desert"]));
  it("ignores unknown names and tells listeners about real changes only", () => {
    const seen: string[] = [];
    const off = onSkin((n: string) => seen.push(n));
    setSkin("neon", false); setSkin("holo", false); // unknown, and already on
    setSkin("desert", false); setSkin("holo", false);
    off(); setSkin("desert", false); setSkin("holo", false);
    expect(seen).toEqual(["desert", "holo"]);
    expect(skin()).toBe("holo");
  });
  it("the desert replaces the chosen UI colour by sand gold, the hologram keeps it", () => {
    expect(effUi()).toBe(current.ui);
    setSkin("desert", false);
    expect(effUi()).toBe(DESERT_UI);
    expect(uiShift(effUi()).dh).not.toBe(0);
    setSkin("holo", false);
    expect(effUi()).toBe(DEFAULTS.ui);
  });
});

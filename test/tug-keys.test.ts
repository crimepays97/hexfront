import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
// @ts-ignore
import { STORE, defaults, bindings, lookup, bind, bindable, loadOwn, saveOwn, codeName } from "../public/tug-keys.js";

const std = defaults(["ak", "snp", "kol"], ["emp", "fire"]);

describe("tug keys", () => {
  it("standard: cards in bar order, strikes, house; nothing to intercept", () => {
    expect([std["card:ak"], std["card:snp"], std["blast:fire"], std.wire]).toEqual(["Digit1", "Digit2", "KeyC", "KeyR"]);
    expect(lookup(std, {}, "Digit1")).toBeNull();
    expect(lookup(std, {}, "KeyZ")).toBeNull();
  });
  it("an own key wins, the standard key of that action does nothing any more", () => {
    const { own, old } = bind(std, {}, "wire", "KeyY");
    expect(old).toBeNull();
    expect(lookup(std, own, "KeyY")).toBe("wire");
    expect(lookup(std, own, "KeyR")).toBe("");
  });
  it("a key stands on one thing only", () => {
    const { own, old } = bind(std, {}, "card:kol", "Digit1");
    expect(old).toBe("card:ak");
    expect(bindings(std, own)["card:ak"]).toBe("");
    expect(lookup(std, own, "Digit1")).toBe("card:kol");
  });
  it("is kept and survives a broken store", () => {
    const m = new Map<string, string>(), store = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
    saveOwn({ own: { wire: "KeyQ" }, names: {} }, store);
    expect(loadOwn(store).own).toEqual({ wire: "KeyQ" });
    m.set(STORE, "{");
    expect(loadOwn(store).own).toEqual({});
  });
  it("keeps cancel and the camera free and names keys", () => {
    expect(["Escape", "KeyA", "ShiftLeft", "ArrowLeft"].some(bindable)).toBe(false);
    expect(bindable("KeyQ")).toBe(true);
    expect([codeName("Minus", "de"), codeName("KeyY", "de"), codeName("Digit4", "en")]).toEqual(["ß", "Z", "4"]);
  });
});

describe("tug: no text bubbles of the browser", () => {
  it("the own files of the controls set no title", () => {
    for (const f of ["tug-hud.js", "tug-loadout.js", "tug-keymap.js"]) {
      const s = readFileSync(new URL(`../public/${f}`, import.meta.url), "utf8");
      expect(s.match(/\btitle="|\.title\s*=[^=]/g), f).toBeNull();
    }
  });
});

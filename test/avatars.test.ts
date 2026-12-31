// @ts-nocheck
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { AVATARS, avatarUrl, cleanZoom, isAvatar, zoomed, zoomOf, zoomStyle } from "../public/avatars.js";
import { UNIT_CARDS } from "../public/rt-cards.js";

describe("profile pictures", () => {
  it("sixteen different units, each with its picture", () => {
    expect(new Set(AVATARS).size).toBe(16);
    for (const k of AVATARS) { expect(UNIT_CARDS, k).toContain(k); expect(existsSync("public" + avatarUrl(k)), k).toBe(true); }
  });
  it("the size travels with the address of the picture and stays within 60 to 200 percent", () => {
    expect([cleanZoom(1.4), cleanZoom(9), cleanZoom(0.1), cleanZoom("abc"), cleanZoom(undefined), cleanZoom(null)]).toEqual([1.4, 2, 0.6, 1, 1, 1]);
    const url = zoomed(avatarUrl("ak"), 1.4);
    expect(url).toBe("/img/avatar/ak.webp#z=1.4");
    expect(zoomOf(url)).toBe(1.4);
    expect(zoomed(url, 1.2)).toBe("/img/avatar/ak.webp#z=1.2");
    expect([zoomed(avatarUrl("ak"), 1), zoomed(null, 1.4)]).toEqual([avatarUrl("ak"), null]);
    expect(zoomStyle(avatarUrl("ak"))).toBe("");
    expect(zoomStyle(url)).toContain("scale(1.4)");
    expect(zoomStyle(url)).toContain("clip-path");
    expect(zoomStyle(zoomed("x", 0.7))).toBe("transform:scale(0.7)");
  });
  it("the server takes nothing but a key of the list", () => {
    for (const k of ["ak", "bos"]) expect(isAvatar(k)).toBe(true);
    for (const k of ["", "med", "../x", "https://a.b/c.png", null, undefined, 3, {}, "__proto__"]) expect(isAvatar(k)).toBe(false);
  });
});

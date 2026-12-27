// @ts-nocheck
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { AVATARS, avatarUrl, isAvatar } from "../public/avatars.js";
import { UNIT_CARDS } from "../public/rt-cards.js";

describe("profile pictures", () => {
  it("sixteen different units, each with its picture", () => {
    expect(new Set(AVATARS).size).toBe(16);
    for (const k of AVATARS) { expect(UNIT_CARDS, k).toContain(k); expect(existsSync("public" + avatarUrl(k)), k).toBe(true); }
  });
  it("the server takes nothing but a key of the list", () => {
    for (const k of ["ak", "bos"]) expect(isAvatar(k)).toBe(true);
    for (const k of ["", "med", "../x", "https://a.b/c.png", null, undefined, 3, {}, "__proto__"]) expect(isAvatar(k)).toBe(false);
  });
});

// @ts-nocheck
// The situation cards in the wiki (sit-wiki.js): every card the new "Classic" can draw stands in exactly one group, with picture, texts and symbols.
import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { SIT_GROUPS, WIKI_SITS, sitHead, sitText } from "../public/sit-wiki.js";

describe("situation cards in the wiki", () => {
  it("every card once", () => expect(SIT_GROUPS.flat().sort()).toEqual([...WIKI_SITS].sort()));
  for (const l of ["de", "en"]) it(`${l}: picture, name, sentence, numbers`, () => {
    for (const k of WIKI_SITS) {
      const x = sitText(k, l); expect(existsSync(`public/img/sit/${k}.webp`), k).toBe(true);
      expect(x.name && x.what && x.mark, k).toBeTruthy(); expect(JSON.stringify(x), k).not.toMatch(/undefined|NaN/);
    }
    expect(sitHead(l).groups.length).toBe(SIT_GROUPS.length); expect(JSON.stringify(sitHead(l))).not.toMatch(/undefined|NaN/);
  });
});

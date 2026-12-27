// @ts-nocheck
import { describe, expect, it } from "vitest";
import { createRt, rtStep } from "../public/rt.js";
import { dropInfo, playerInfo, scoreInfo } from "../public/match-info.js";

// The info window for the score box, the crate timer and the two pictures (Bene 27.12.2026).
const b = createRt(5, { probe: true, alt: true, factions: ["aegis", "krasny"] }); for (let i = 0; i < 200; i++) rtStep(b, []);
const clean = (x) => { const s = JSON.stringify(x); expect(s).not.toMatch(/undefined|NaN|\[object/); return s; };
const sess = (o = {}) => ({ names: ["Ada", "Grace"], bots: [false, false], accounts: [true, true], series: [2, 1], cards: [{ w: 14, l: 9, bw: 3, bl: 4, form: [1, 0, 1], games: 12, rating: 1312, place: 2, need: 0, fav: "aegis", vs: [5, 3] }, { w: 0, l: 0, bw: 0, bl: 0, form: [], games: 0, rating: 1000, place: null, need: 10, fav: null, vs: [3, 5] }], ...o });

describe("match info", () => {
  for (const lang of ["de", "en"]) it(`${lang}: no gaps in any text`, () => {
    for (const me of [0, 1]) {
      clean(scoreInfo(b, me, lang)); clean(dropInfo(b, me, lang, { fac: "aegis", cardName: (k) => k }));
      for (const p of [0, 1]) for (const s of [sess(), sess({ cards: null }), sess({ cards: [null, null], accounts: [false, false], series: null }), sess({ bots: [false, true] })]) clean(playerInfo(b, me, p, lang, s));
    }
  });
  it("shows the record of the player", () => expect(clean(playerInfo(b, 0, 0, "de", sess()))).toMatch(/14/));
});

import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";

const src = (f: string) => readFileSync("public/" + f, "utf8");
const game = src("game.js");
// the two language blocks of I18N in game.js: from "de:{" to "en:{" and from "en:{" to the end of the object
const i18n = game.slice(game.indexOf("const I18N={"), game.indexOf("const $=id=>"));
const de = i18n.slice(0, i18n.indexOf("\nen:{")), en = i18n.slice(i18n.indexOf("\nen:{"));

describe("every refusal of the rules has a message", () => {
  const codes = new Set<string>();
  for (const f of ["rt.js", "squad.js", "probe-army.js", "type-levels.js", "house-up.js", "recruit-house.js", "spawn-truck.js", "research-tree.js", "situation.js"]) {
    const s = src(f);
    for (const m of s.matchAll(/return (?:[^;\n]*?\? )?"([a-z]{3,12})"/g)) codes.add(m[1]);
    for (const m of s.matchAll(/(?:return|:) ["']([a-z]{3,12})["'](?=;| : )/g)) codes.add(m[1]);
  }
  for (const c of ["gap", "tactic", "used", "req", "fork", "sat", "fact", "airf", "meth", "spwfar", "spwfoe"]) codes.add(c);
  // words the pattern also catches that are no error codes
  for (const c of ["factory", "airfield", "house", "roof", "third", "bounty", "salvage"]) codes.delete(c);
  it("in German and English", () => {
    const missing = [...codes].filter((c) => !new RegExp(`[,{\\n]${c}:`).test(de) || !new RegExp(`[,{\\n]${c}:`).test(en));
    expect(missing).toEqual([]);
  });
});

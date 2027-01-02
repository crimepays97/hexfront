import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// A section of a base is ONE drawing, not one per colour (models3d.js fuse). From V818 to V847 it was not: every colour of mat() had got the step of unit-skin.js, and the question
// "may this be merged?" took any step for a special shader. Nothing looked wrong, a base just cost 300 to 500 drawings more. three.js is not installed for the tests, so the two
// small questions are taken out of the source and asked with stand-ins for a material.
const src = (f: string) => readFileSync("public/" + f, "utf8").replace(/\r/g, "");
const line = (f: string, start: string) => { const l = src(f).split("\n").find((q) => q.startsWith(start)); if (!l) throw new Error(`${f}: ${start} is gone`); return l.replace(/^export /, ""); };
const make = () => new Function("THREE", "keepUniforms", "hqJoin", `${line("unit-skin.js", "const raw = ")} ${line("unit-skin.js", "export const skinless = ")} ${line("unit-skin.js", "export const skinlessKey = ")} ${line("unit-skin.js", "export const skinned = ")}
  ${src("unit-skin.js").match(/export function unitSkin\([\s\S]*?\n\}/)![0].replace("export ", "")} ${line("models3d.js", "const unhooked = ")} ${line("models3d.js", "const plain = ")} return { plain, unitSkin };`);

class Material { uuid = Math.random().toString(36); userData: any = {}; isMeshLambertMaterial = true; opacity = 1; side = 0; emissive = { getHex: () => 0 }; constructor(more = {}) { Object.assign(this, more); } onBeforeCompile() {} customProgramCacheKey() { return ""; } }

describe("the colours of a base share one drawing", () => {
  const { plain, unitSkin } = make()({ Material, FrontSide: 0 }, () => {}, () => {});
  it("a plain colour does, also with the real surfaces of unit-skin.js", () => {
    expect(plain(new Material())).toBe(true);
    expect(plain(unitSkin(new Material(), false))).toBe(true);
  });
  it("a shader of its own, cloth, glass and glow do not", () => {
    expect(plain(new Material({ onBeforeCompile: () => {} }))).toBe(false);
    expect(plain(unitSkin(new Material({ onBeforeCompile: () => {} }), false))).toBe(false);
    expect(plain(unitSkin(new Material(), true))).toBe(false);
    expect(plain(new Material({ transparent: true }))).toBe(false);
    expect(plain(new Material({ emissive: { getHex: () => 0xff0000 } }))).toBe(false);
  });
  it("mat() gives the merged part the same step as the single colours", () => {
    expect(src("models3d.js")).toMatch(/unitSkin\(m, false\)/);
  });
});

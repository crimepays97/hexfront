// Houses, sand and trees vanished for good when the game went back to a shader it had used before (V817, keep-uniforms.js).
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
// @ts-ignore
import { keepUniforms } from "../public/keep-uniforms.js";

// what WebGLRenderer.getProgram does (r170): programs by key, the uniforms of the last translation only
function renderer() {
  const programs = new Map<string, string[]>(); let uniforms: any = {};
  return (m: any) => { const key = m.customProgramCacheKey(); if (!programs.has(key)) { const sh = { uniforms: { diffuse: {} } as any, needs: [] as string[] }; m.onBeforeCompile(sh); programs.set(key, sh.needs); uniforms = sh.uniforms; } return programs.get(key)!.filter((k) => !(k in uniforms)); };
}
const material = (keep: boolean) => { const m: any = { on: false, shadows: 1 }, pic = { value: null }; m.customProgramCacheKey = () => m.on + "|" + m.shadows; m.onBeforeCompile = (sh: any) => { if (m.on) { sh.uniforms.tHqC = pic; sh.needs.push("tHqC"); } if (keep) keepUniforms(m, sh); }; return m; };
const tour = (m: any) => { const draw = renderer(), missing: string[] = []; for (const [on, shadows] of [[false, 1], [true, 1], [false, 0], [true, 1]] as any) { m.on = on; m.shadows = shadows; missing.push(...draw(m)); } return missing; };

describe("a material whose shader step is switched on and off", () => {
  it("keeps the pictures of a shader it comes back to", () => {
    expect(tour(material(false))).toEqual(["tHqC"]); // what went wrong: normal -> performance -> normal
    expect(tour(material(true))).toEqual([]);
  });
  it("a value named anew wins over the kept one, and two materials share nothing", () => {
    const a = {}, b = {}, s1: any = { uniforms: { x: 1, y: 2 } }, s2: any = { uniforms: { x: 3 } }, s3: any = { uniforms: {} };
    keepUniforms(a, s1); keepUniforms(a, s2); keepUniforms(b, s3); expect(s2.uniforms).toEqual({ x: 3, y: 2 }); expect(s3.uniforms).toEqual({});
  });
  it.each(["hq-tex.js", "hq-ground.js", "hq-fx/glass.js"])("%s uses it", (f) => { expect(readFileSync("public/" + f, "utf8")).toContain("dress(sh, r); keepUniforms(m, sh);"); });
});

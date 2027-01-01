import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

// unit-skin.js needs three.js and a graphics card, so these checks read the source: the places that must not forget the surfaces of the units.
const src = (f: string) => readFileSync(new URL("../public/" + f, import.meta.url), "utf8");

describe("surfaces of the unit models (unit-skin.js)", () => {
  it("keeps the uniforms of every program, also while the step is off", () => {
    const s = src("unit-skin.js"), dress = s.slice(s.indexOf("const dress = (sh, r) => {"), s.indexOf("dress.usRaw = before"));
    expect(dress).toMatch(/\n    keepUniforms\(m, sh\);\n  \};/); // outside the "if (m.userData.hqOn ...)" block
  });
  it("every copy of a unit material is dressed again", () => {
    expect(src("kind-mat.js")).toContain("skinCopy(m, c)");
    expect(src("model-level-veh.js")).toContain("skinCopy(m, c)");
    expect(src("render3d.js")).toContain("skinCopy(m0, m0.clone())");
    expect(src("team-glow.js")).toContain("unitSkin(c, m.userData.usSoft)");
    expect(src("hq-fx/pbr.js")).toContain("unitSkin(c, m.userData.usSoft)");
  });
  it("a base never wears the unit step and the house step together", () => {
    const s = src("hq-tex.js");
    expect(s.match(/c = m\.clone\(\); bare\(c, m\);/g)?.length).toBe(2);
    expect(src("hq-fx/glass.js")).toContain("m.userData.usk === m.uuid");
  });
  it("uses only pictures that exist", () => {
    const tex = src("world-mats.js");
    for (const [, name] of src("unit-skin.js").matchAll(/L\('([a-z_0-9]+)'\)/g)) expect(tex).toContain("'" + name + "'");
  });
  it("a grading concept names only values the look has", () => {
    const s = src("hq-fx/grade.js"), look = s.slice(s.indexOf("desert: {"), s.indexOf("export const GRADES")), grades = s.slice(s.indexOf("export const GRADES"), s.indexOf("export const GRADE ="));
    const keys = new Set([...look.matchAll(/^\s+(\w+):/gm)].map((m) => m[1]));
    for (const [, k] of grades.matchAll(/[{,]\s*(\w+):/g)) if (!/^(standard|kodak|bleach|dusk|sunbleached|steel)$/.test(k)) expect(keys.has(k), k).toBe(true);
  });
});

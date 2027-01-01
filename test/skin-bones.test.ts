// The parts of a skinned figure are its bones: hidden on layer 31, drawn as one body (models3d.js skinify). far-cost.js brings small things of the
// bases back into the picture by setting their layer; it must leave the bones alone. Until V789 it did not: every walking man of a base was drawn
// twice (his body and each of his 13 parts, about 660 drawings a picture). three.js is not installed for the tests, so this reads the source.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const src = (f: string) => readFileSync(new URL("../public/" + f, import.meta.url), "utf8");

describe("bones of a skinned figure stay hidden", () => {
  it("skinify marks every part it hides as a bone", () => {
    const body = src("models3d.js").match(/export function skinify\(root\) \{[\s\S]*?\n\}/)![0];
    expect(body).toMatch(/p\.layers\.set\(31\);\s*p\.userData\.bone = 1;/);
  });
  it("a grenade that is hidden after the shot is never merged into the body", () => {
    // a hidden bone is not moved any more (quick-matrices.js), so its corners would stay where the shot was fired
    expect(src("model-soldier.js")).toMatch(/if \(roleOf\(tf\)\.anim === 'rpg'\) solo\(D\.G\)/);
    expect(src("model-soldier.js")).toMatch(/d\.drum && d\.anim === 'rpg'\) d\.drum\.visible/);
  });
  it("trimFar never sets the layer of a bone", () => {
    const lines = src("far-cost.js").split("\n").filter((l) => /o\.layers\.mask\s*=/.test(l));
    expect(lines.length).toBeGreaterThan(0);
    for (const l of lines) expect(l).toMatch(/!o\.userData\.bone\)\s*o\.layers\.mask\s*=|o\.isInstancedMesh\) o\.layers\.mask|= o\.userData\.low; if \(low\)/); // instanced scenery and the instanced men of a base (base-units.js low) are no bones
  });
});

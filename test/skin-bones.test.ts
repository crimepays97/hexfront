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
  it("trimFar never sets the layer of a bone", () => {
    const lines = src("far-cost.js").split("\n").filter((l) => /o\.layers\.mask\s*=/.test(l));
    expect(lines.length).toBe(1);
    expect(lines[0]).toMatch(/!o\.userData\.bone\)\s*o\.layers\.mask\s*=/);
  });
});

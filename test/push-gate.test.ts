import { describe, it, expect } from "vitest";
// @ts-ignore plain module
import { judge, section, SECTIONS } from "../tools/push-gate.mjs";

const full = SECTIONS.map((s: string) => `## ${s}\n${"x".repeat(50)}\n`).join("\n");
const ok = { files: ["public/sim.js"], hash: "a", stamp: { hash: "a" }, newCards: ["x"], sheets: { x: full } };

describe("push gate", () => {
  it("lets one finished, looked-at feature through", () => expect(judge(ok)).toEqual([]));
  it("blocks a state nobody looked at, and a changed one", () => {
    expect(judge({ ...ok, stamp: null })[0]).toMatch(/nicht lokal angesehen/);
    expect(judge({ ...ok, hash: "b" })[0]).toMatch(/geaendert/);
  });
  it("needs no look for changes outside the game", () => expect(judge({ ...ok, files: [], stamp: null, newCards: [] })).toEqual([]));
  it("never applies to backend-only pushes, even with a new card", () => expect(judge({ ...ok, files: [], stamp: null, sheets: {} })).toEqual([]));
  it("blocks two new features at once", () => expect(judge({ ...ok, newCards: ["x", "y"], sheets: { x: full, y: full } })[0]).toMatch(/2 neue Features/));
  it("blocks a missing or empty sheet; template comments do not count", () => {
    expect(judge({ ...ok, sheets: {} })[0]).toMatch(/fehlt/);
    const hollow = full.replace(`## Urteil\n${"x".repeat(50)}`, `## Urteil\n<!-- ${"y".repeat(80)} -->`);
    expect(section(hollow, "Urteil")).toBe("");
    expect(judge({ ...ok, sheets: { x: hollow } })[0]).toMatch(/Urteil/);
  });
});

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PT_COVER, ptClean, ptView, type PtRow } from "../src/playtest";
// @ts-expect-error plain JS module without types
import { asText, byMatch, plan } from "../public/playtest.js";

const ctx = { match: "g:1", mode: "Classic", map: "Standardkarte", facs: ["aegis", "cartel"], seat: 0, tick: 3653, secs: 61, duo: true, names: ["A", "B"], winner: 1 };
const sheet = { kind: "sheet", ctx, answers: { fun: 4, again: true, strong: "MG", other: "x" } };
const row = (id: number, uid: string, body: unknown, ts = 0): PtRow => { const e = ptClean(body)!; return { id, ts, uid, who: uid, kind: e.kind, match: e.match, ver: 1, data: JSON.stringify(e.data), done: 0 }; };

describe("playtest notebook", () => {
  it("keeps only known fields and refuses what is no entry", () => {
    expect(ptClean(sheet)!.data).toMatchObject({ fun: 4, again: true, strong: "MG", tick: 3653 });
    expect(ptClean(sheet)!.data).not.toHaveProperty("other");
    for (const bad of [null, 1, {}, { kind: "note", tag: "x", text: "a" }, { kind: "note", tag: "fehler", text: " " }, { ...sheet, answers: {} }, { kind: "match", ctx: {} }]) expect(ptClean(bad)).toBeNull();
    expect((ptClean({ kind: "note", tag: "idee", text: "x".repeat(9000) })!.data.text as string).length).toBe(1500);
  });
  it("covers the sheet of the other one until the own one is there", () => {
    const b = row(1, "b", sheet);
    expect(ptView([b], "a", 1)[0]).toMatchObject({ covered: true });
    expect(ptView([b], "a", 1)[0]).not.toHaveProperty("strong");
    expect(ptView([b], "b", 1)[0]).toMatchObject({ covered: false, strong: "MG" });
    expect(ptView([b, row(2, "a", sheet)], "a", 1)[0]).toMatchObject({ covered: false, strong: "MG" });
    expect(ptView([b], "a", PT_COVER + 1)[0]).toMatchObject({ covered: false });
  });
  it("puts everything of a match together and counts the pairs", () => {
    const items = ptView([row(1, "a", { kind: "match", ctx }), row(2, "a", sheet), row(3, "b", { kind: "note", tag: "fehler", text: "hängt", ctx })], "a", 1);
    expect(byMatch(items)).toHaveLength(1);
    expect(byMatch(items)[0].notes).toHaveLength(1);
    expect(plan(items)["aegis|cartel"]).toEqual({ n: 1, wins: { cartel: 1 } });
    expect(asText(items)).toContain("Tick 3653");
  });
  it("never reaches live: route and file are closed there, the game loads it only with the cheats", () => {
    const index = readFileSync("src/index.ts", "utf8"), game = readFileSync("public/game.js", "utf8"), live = readFileSync("wrangler.jsonc", "utf8").split('"env"')[0];
    expect(index).toContain('if (url.pathname.startsWith("/playtest") && !cheatsOn(env)) return new Response("Not found", { status: 404 });');
    expect(live).toContain('"/playtest*"');
    expect(game).toContain("if(CHEATS&&me.user)import('./playtest.js')");
    expect(game).not.toMatch(/from ?'\.\/playtest\.js'/);
    expect(readFileSync("public/index.html", "utf8")).not.toContain("playtest");
  });
});

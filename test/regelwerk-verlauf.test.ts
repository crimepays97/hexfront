// Changelog of /regelwerk: comparison, recording, build step, live query. Only artificial states, never game values.
import { afterEach, describe, expect, it, vi } from "vitest";
import { tmpdir } from "node:os";

vi.mock("cloudflare:workers", () => ({ DurableObject: class {} }));
import worker from "../src/index";
import { COOKIE, signSession } from "../src/auth";
// @ts-expect-error plain JS module without types
import { createArchive, patchText, ruleName, listDiff } from "../public/regelwerk-vergleich.js";
// @ts-expect-error plain JS module without types
import { withLive } from "../public/regelwerk-changelog.js";
// @ts-expect-error plain JS module without types
import { append, cli, mainline, shouldRun } from "../tools/regelwerk-verlauf.mjs";

const state = (flat: Record<string, unknown>, status: Record<string, string> = {}) => ({ flat, names: {}, status: { einheiten: "ok", regeln: "ok", ...status } });
const row = (t: string, k: string, fields: Record<string, unknown>) => Object.fromEntries([[`${t}|${k}|@`, 1], ...Object.entries(fields).map(([f, v]) => [`${t}|${k}|${f}`, v])]);
const history = (...states: ReturnType<typeof state>[]) => {
  const data = { stands: [] as { v: number }[], names: { "einheiten|a": ["Alpha", "Alpha", "G", "G"] } as Record<string, string[]>, live: {} as object };
  states.forEach((s, i) => append(data, { v: i + 1, c: `c${i}`, d: "2026-01-01T00:00:00Z" }, s));
  data.live = { v: 1, c: "c0", d: "2026-01-01T00:00:00Z", equal: true };
  return data;
};

describe("changelog: comparison and recording", () => {
  it("records only differences and shows a changed value once", () => {
    const data = history(state(row("einheiten", "a", { hp: 1 })), state(row("einheiten", "a", { hp: 2 })));
    const A = createArchive(data);
    expect(A.net(0, 1)).toMatchObject([{ t: "einheiten", row: "a", f: "hp", old: 1, neu: 2, kind: "up" }]);
    expect(append(data, { v: 2, c: "x", d: "" }, state(row("einheiten", "a", { hp: 2 })))).toBe(false);
    expect(data.stands).toHaveLength(2);
  });
  it("never turns something unreadable into a change", () => {
    const A = createArchive(history(state(row("einheiten", "a", { hp: 1 })), state({}, { einheiten: "fehler: broken" })));
    expect(A.net(0, 1)).toEqual([]);
    expect(A.gaps(0, 1)).toContainEqual(expect.objectContaining({ t: "einheiten", all: true }));
  });
  it("names rules it knows, keeps technical values apart and out of the patch notes", () => {
    expect(ruleName({}, "sim.TOPGUN", "x.tgr.0")).toBeNull();
    const A = createArchive(history(state({}), state({ ...row("regeln", "rt.RT", { "x.income": 5 }), ...row("regeln", "sim.TOPGUN", { "x.tgr.0": 7 }) })));
    const changes = A.net(0, 1) as { rn: string[] | null }[];
    expect(changes).toHaveLength(2);
    expect(changes.filter((c) => c.rn)).toHaveLength(1);
    const text = patchText(changes, { from: 1, to: 2 });
    expect(text).toContain("5");
    expect(text).not.toContain("TOPGUN");
  });
  it("shows lists only with their difference", () => {
    expect(listDiff({ f: "units", old: "A, B", neu: "A, B, C" })).toBe("neu: C");
  });
  it("follows the higher version through a merge", () => {
    const commits = [{ id: "mine", parents: [], v: 1 }, { id: "theirs", parents: [], v: 2 }, { id: "merge", parents: ["mine", "theirs"], v: 2 }];
    expect(mainline(commits, "merge")).toEqual(["theirs", "merge"]);
  });
});

describe("changelog: build step", () => {
  const cloud = { WORKERS_CI: "1", WORKERS_CI_BRANCH: "staging" };
  afterEach(() => { vi.restoreAllMocks(); });
  it("does something only in Cloudflare's staging build", () => {
    expect(shouldRun(cloud)).toBe(true);
    for (const env of [{}, { ...cloud, WORKERS_CI_BRANCH: "main" }, { ...cloud, WRANGLER_COMMAND: "dev" }]) expect(shouldRun(env)).toBe(false);
  });
  it("ends with 0 when it fails", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    await cli([], cloud, tmpdir() + "/nowhere-regelwerk");
    expect(warn).toHaveBeenCalled();
    expect(process.exitCode).toBe(0);
  });
});

describe("changelog: live moves on", () => {
  const stand = (v: number, set: object, del: string[] = []) => ({ v, c: `c${v}`, d: "2026-12-23T00:00:00Z", set, del, st: { einheiten: "ok" } });
  const data = { stands: [stand(1, { a: 1, b: 2 }), stand(2, { a: 5 }, ["b"]), stand(3, { a: 9 })], live: { v: 0, full: {}, st: {} } };
  it("compares with the recorded state of the version now on live", () => {
    expect(withLive(data, 2).live).toMatchObject({ v: 2, c: "c2", full: { a: 5 } });
  });
  it("keeps the old live state when that version was never recorded", () => {
    expect(withLive(data, 7).live.v).toBe(0);
  });
});

describe("changelog: live version", () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  const ask = async () => {
    const env = { STAGING: "1", SESSION_SECRET: "test-secret", ADMIN_UIDS: "1" };
    const headers = { Cookie: `${COOKIE}=${await signSession("test-secret", { uid: "1", name: "Ada" } as never)}` };
    const r = await (worker.fetch as (r: Request, e: unknown) => Promise<Response>)(new Request("https://x.test/regelwerk-live", { headers }), env);
    return r.json();
  };
  it("fails cleanly and then answers with the version", async () => {
    vi.stubGlobal("fetch", async () => { throw new Error("offline"); });
    expect(await ask()).toEqual({ ok: false });
    vi.stubGlobal("fetch", async () => Response.json({ version: 7 }));
    expect(await ask()).toEqual({ ok: true, version: 7 });
  });
});

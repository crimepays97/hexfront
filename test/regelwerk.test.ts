// Internal page /regelwerk: value tables built in the browser from the shipped modules. Test system only, admins only.
// The tests never depend on concrete game values.
import { describe, expect, it, vi } from "vitest";
import { readdirSync, readFileSync } from "node:fs";

vi.mock("cloudflare:workers", () => ({ DurableObject: class {} }));
import worker from "../src/index";
import { COOKIE, signSession } from "../src/auth";
// @ts-expect-error plain JS module without types
import { build } from "../public/regelwerk-data.js";

const PAGE = "/regelwerk";
const files = readdirSync("public").filter((f) => f.startsWith("regelwerk"));
// The history file is written by Cloudflare's build only, so it is named here; it must be as closed as every other file.
const paths = [...new Set([PAGE, `${PAGE}.html`, `${PAGE}-page`, `${PAGE}-verlauf.json`, ...files.map((f) => `/${f}`)])];
const env = (extra: object = {}) => ({
  STAGING: "1", SESSION_SECRET: "test-secret", ADMIN_UIDS: "1",
  ASSETS: { fetch: async (r: Request) => new Response(`asset ${new URL(r.url).pathname}`) }, ...extra,
});
const get = async (path: string, e: object, uid?: string) => {
  const headers: Record<string, string> = uid ? { Cookie: `${COOKIE}=${await signSession("test-secret", { uid, name: "Ada" } as never)}` } : {};
  return (worker.fetch as (r: Request, e: unknown) => Promise<Response>)(new Request(`https://x.test${path}`, { headers }), e);
};

describe("page /regelwerk", () => {
  it("is a 404 on live for every path, also for an admin", async () => {
    for (const p of paths) expect((await get(p, env({ STAGING: undefined }), "1")).status, p).toBe(404);
  });
  it("gives nothing without sign-in", async () => {
    for (const p of paths) {
      const r = await get(p, env());
      expect(r.status, p).toBe(302);
      expect(r.headers.get("Location"), p).toContain("/api/auth/discord/login");
    }
  });
  it("turns away accounts that are not admins", async () => {
    for (const p of paths) {
      const r = await get(p, env(), "2");
      expect(r.status, p).toBe(403);
      expect(await r.text(), p).not.toContain("asset ");
    }
  });
  it("serves an admin the page and its files, uncached and not indexed", async () => {
    for (const p of paths) {
      const r = await get(p, env(), "1");
      expect(r.status, p).toBe(200);
      expect(r.headers.get("Cache-Control"), p).toBe("no-store");
      expect(r.headers.get("X-Robots-Tag"), p).toContain("noindex");
    }
    expect(await (await get(PAGE, env(), "1")).text()).toBe(`asset ${PAGE}-page`);
  });
  it("is routed through the worker on live (run_worker_first)", () => {
    const live = readFileSync("wrangler.jsonc", "utf8").split('"env"')[0];
    const rules = JSON.parse(live.match(/"run_worker_first":\s*(\[[^\]]*\])/)![1]) as string[];
    const covered = (p: string) => rules.some((r) => (r.endsWith("*") ? p.startsWith(r.slice(0, -1)) : p === r));
    for (const p of paths) expect(covered(p), p).toBe(true);
  });
});

describe("tables of /regelwerk", () => {
  const io = {
    text: async (f: string) => readFileSync(`public/${f}`, "utf8"),
    load: (f: string) => import(/* @vite-ignore */ `../public/${f}`),
  };
  type Data = { tables: { id: string; rows: unknown[]; broken?: string }[]; findings: { go?: { table: string } | null }[] };
  it("builds every table from the current game", async () => {
    const d: Data = await build(io);
    expect(d.tables.length).toBe(8);
    // A table that the current code breaks shows a hint in the page; it must not turn the tests of a value change red.
    expect(d.tables.filter((t) => !t.broken).length).toBeGreaterThan(0);
    for (const t of d.tables) if (!t.broken) expect(t.rows.length, t.id).toBeGreaterThan(0);
  });
  it("loses only the affected table when a source cannot be read any more", async () => {
    const d: Data = await build({ ...io, text: async (f: string) => (f === "tactic-bar.js" || f === "shot-fx.js" ? "" : io.text(f)) });
    expect(d.tables.find((t) => t.id === "ereignisse")!.broken).toBeTruthy();
    expect(d.tables.find((t) => t.id === "einheiten")!.rows.length).toBeGreaterThan(0);
    expect(d.tables.find((t) => t.id === "taktik")!.rows.length).toBeGreaterThan(0);
  });
});

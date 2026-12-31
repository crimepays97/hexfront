import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Ben 23.12.2026: the sound page is for the admins on the test system, players must not reach it on the live site.
const src = readFileSync("src/index.ts", "utf8");
const live = readFileSync("wrangler.jsonc", "utf8").split('"env"')[0];
describe("sound page on live", () => {
  it("asks the worker before the files are served", () => {
    const first = live.match(/"run_worker_first":\s*\[([^\]]*)\]/)![1];
    for (const p of ['"/sound"', '"/sound.html"', '"/sound-page*"']) expect(first).toContain(p);
  });
  it("answers 404 for every file of the page, before the login route", () => {
    const lock = src.indexOf('if (env.STAGING !== "1" && url.pathname.startsWith("/sound-page")) return new Response("Not found", { status: 404 });');
    expect(lock).toBeGreaterThan(0);
    expect(lock).toBeLessThan(src.indexOf('url.pathname === "/sound-page.html"'));
  });
  it("closes the other internal viewers too: every path in the code is also asked for in the config", () => {
    const viewers = JSON.parse(src.match(/const VIEWERS = (\[[^\]]*\]);/)![1]) as string[];
    expect(viewers).toHaveLength(6); // 6th: the lab of the event draw of "Tauziehen"
    const first = live.match(/"run_worker_first":\s*\[([^\]]*)\]/)![1];
    for (const v of viewers) expect(first).toContain(`"${v}*"`);
  });
});

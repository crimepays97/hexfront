// No file of the browser uses a name that does not exist (31.12.2026): two such leftovers of a rebuild (yard-life.js, game.js) threw in the middle of a match while every
// other test was green, because nothing here runs these files. The compiler reads all of public/ once (about 3 s) and only unknown names count.
import { it, expect } from "vitest";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { resolve, join } from "node:path";
import { tmpdir } from "node:os";

it("every name used in public/ is defined somewhere", () => {
  const dir = mkdtempSync(join(tmpdir(), "names-")), cfg = join(dir, "tsconfig.json"), pub = resolve("public").replace(/\\/g, "/");
  writeFileSync(cfg, JSON.stringify({ compilerOptions: { noEmit: true, allowJs: true, checkJs: true, skipLibCheck: true, target: "esnext", module: "esnext", moduleResolution: "bundler", lib: ["esnext", "dom", "dom.iterable"], types: [], strict: false }, include: [pub + "/**/*.js"], exclude: [pub + "/**/*.min.js", pub + "/admin*.js"] })); // the admin page shares names between its scripts
  const out = spawnSync(process.execPath, [resolve("node_modules/typescript/lib/tsc.js"), "-p", cfg], { encoding: "utf8", maxBuffer: 1 << 26 }).stdout; rmSync(dir, { recursive: true, force: true });
  const lines = out.split(/\r?\n/).filter((l) => /error TS/.test(l));
  expect(lines.length).toBeGreaterThan(100); // the compiler did read the files (untyped code always gives remarks)
  expect(lines.filter((l) => /error TS(2304|2552|18004):/.test(l))).toEqual([]);
}, 120000);

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
// @ts-ignore plain module
import { judge, missing, section } from "../tools/push-gate.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const sheet = (...names: string[]) => names.map((s) => `## ${s}\ngefüllt\n`).join("\n");
const unit = sheet("Zweck", "Werte", "Spielertext", "Stark und schwach gegen", "Entscheidungen");
const mode = sheet("Zweck", "Werte", "Spielertext", "Ablauf", "Sieg", "Gehört nicht dazu", "Entscheidungen");
const ok = { files: ["public/sim.js"], hash: "a", stamp: { hash: "a" }, newCards: [{ id: "x", stufe: "neu" }], sheets: { x: unit } };

describe("push gate: Entscheidung", () => {
  it("lets a tested state with a full sheet through", () => expect(judge(ok)).toEqual([]));
  it("blocks an untested or changed state and says what to run", () => {
    expect(judge({ ...ok, stamp: null })[0]).toMatch(/push-gate\.mjs tests/);
    expect(judge({ ...ok, hash: "b" })[0]).toMatch(/nicht getestet/);
  });
  it("leaves backend and docs pushes free", () => expect(judge({ ...ok, files: [], stamp: null, sheets: {} })).toEqual([]));
  it("allows several cards; klein and mittel need no sheet", () =>
    expect(judge({ ...ok, newCards: [{ id: "a", stufe: "klein" }, { id: "b", stufe: "mittel" }, { id: "x", stufe: "gross" }] })).toEqual([]));
  it("names the missing or unknown field", () => {
    expect(judge({ ...ok, newCards: [{ id: "x" }] })[0]).toMatch(/"stufe" fehlt/);
    expect(judge({ ...ok, newCards: [{ id: "x", stufe: "riesig" }] })[0]).toMatch(/unbekannt \("riesig"\)/);
  });
  it("blocks neu and gross without a complete sheet", () => {
    for (const stufe of ["neu", "gross"]) expect(judge({ ...ok, newCards: [{ id: "x", stufe }], sheets: {} })[0]).toMatch(/fehlt/);
    const hollow = unit.replace("## Werte\ngefüllt", "## Werte\n<!-- Hinweis -->");
    expect(section(hollow, "Werte")).toBe("");
    expect(judge({ ...ok, sheets: { x: hollow } })[0]).toMatch(/Werte/);
  });
  it("accepts the mode variant and asks for its missing parts", () => {
    expect(missing(mode)).toEqual([]);
    expect(missing(sheet("Zweck", "Werte", "Spielertext", "Ablauf", "Entscheidungen"))).toEqual(["Sieg", "Gehört nicht dazu"]);
  });
  it("the empty template is incomplete", () =>
    expect(missing(readFileSync(join(ROOT, "docs/features/_vorlage.md"), "utf8"))).toHaveLength(5));
});

/** Ein kleines Repo mit origin/staging, dem echten Skript und dem echten Hook; vitest wird nicht gestartet. */
describe("push gate: echtes git", { timeout: 60_000 }, () => {
  let dir = "";
  const git = (...a: string[]) => execFileSync("git", a, { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  const put = (file: string, text: string) => { mkdirSync(dirname(join(dir, file)), { recursive: true }); writeFileSync(join(dir, file), text); };
  const cards = (...items: object[]) => put("public/changes.json", JSON.stringify({ items }));
  const commit = (msg: string) => { git("add", "-A"); git("commit", "-qm", msg); };
  const gate = () => spawnSync("node", ["tools/push-gate.mjs"], { cwd: dir, encoding: "utf8" });
  const stamp = (red: string[] = [], retryGreen = true) => spawnSync("node", ["--input-type=module", "-e",
    `import { runTests } from "./tools/push-gate.mjs"; let n = 0;
     runTests((args) => { n++; console.log("RUN " + args.join(" ")); const red = ${JSON.stringify(red)};
       return n === 1 || !${retryGreen} ? { green: !red.length, red } : { green: true, red: [] }; });`], { cwd: dir, encoding: "utf8" });
  const hook = (command: string) => spawnSync("node", [".claude/hooks/push-gate-hook.mjs"],
    { cwd: dir, encoding: "utf8", input: JSON.stringify({ cwd: dir, tool_input: { command } }) });
  const reset = () => { git("checkout", "-qf", "staging"); git("reset", "-q", "--hard", "origin/staging"); git("clean", "-qfd"); rmSync(join(dir, ".gate"), { recursive: true, force: true }); };

  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), "push-gate-"));
    git("init", "-q", "-b", "staging");
    git("config", "user.email", "t@example.invalid"); git("config", "user.name", "t"); git("config", "commit.gpgsign", "false");
    cpSync(join(ROOT, "tools/push-gate.mjs"), join(dir, "tools/push-gate.mjs"), { recursive: true });
    cpSync(join(ROOT, ".claude/hooks/push-gate-hook.mjs"), join(dir, ".claude/hooks/push-gate-hook.mjs"), { recursive: true });
    put(".gitignore", ".gate/\n");
    put("public/sim.js", "one\n");
    put("public/old.js", "old content that is long enough for rename detection\n");
    put("test/a.test.ts", "a\n");
    cards({ id: "alt", status: "test" });
    commit("base");
    git("update-ref", "refs/remotes/origin/staging", "HEAD");
  });
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it("is free without game changes; old cards without stufe never block", () => {
    reset();
    put("docs/x.md", "doc\n");
    expect(gate().status).toBe(0);
    put("public/sim.js", "two\n");
    stamp();
    expect(gate().status).toBe(0);
  });
  it("keeps the stamp when the tested state is only committed, also with a moved and a new file", () => {
    reset();
    put("public/sim.js", "two\n");
    put("public/new.js", "new\n");
    put("public/moved.js", readFileSync(join(dir, "public/old.js"), "utf8"));
    rmSync(join(dir, "public/old.js"));
    expect(gate().stderr).toMatch(/nicht getestet/);
    stamp();
    expect(gate().status).toBe(0);
    commit("work");
    expect(gate().status).toBe(0);
    put("test/a.test.ts", "changed\n");
    expect(gate().status).toBe(1);
  });
  it("retries only the red files once; still red means no stamp", () => {
    reset();
    put("public/sim.js", "two\n");
    const flaky = stamp(["test/a.test.ts"]);
    expect(flaky.status).toBe(0);
    expect(flaky.stdout).toContain("RUN --no-file-parallelism test/a.test.ts");
    expect(gate().status).toBe(0);
    const red = stamp(["test/a.test.ts"], false);
    expect(red.status).not.toBe(0);
    expect(red.stderr).toMatch(/kein Stempel: test\/a\.test\.ts/);
    expect(gate().status).toBe(1);
  });
  it("checks new cards, but not cards that came in by merging pushed work", () => {
    reset();
    git("checkout", "-qb", "other");
    cards({ id: "alt", status: "test" }, { id: "fremd", status: "test" });
    put("public/other.js", "x\n");
    commit("foreign");
    git("update-ref", "refs/remotes/origin/main", "HEAD");
    git("checkout", "-q", "staging");
    put("public/sim.js", "two\n");
    commit("mine");
    git("merge", "-q", "--no-edit", "other");
    stamp();
    expect(gate().stderr).toBe("");
    cards({ id: "alt", status: "test" }, { id: "fremd", status: "test" }, { id: "meins", status: "test", stufe: "neu" });
    expect(gate().stderr).toMatch(/"meins"[^\n]*Feature-Blatt fehlt/);
    expect(gate().stderr).not.toMatch(/"fremd"/);
    put("docs/features/meins.md", unit);
    expect(gate().status).toBe(0);
    git("update-ref", "-d", "refs/remotes/origin/main");
    git("branch", "-qD", "other");
  });
  it("hook: blocks pushes to staging only", () => {
    reset();
    put("public/sim.js", "two\n");
    for (const c of ["git push origin HEAD:staging", "git push", "git push origin staging 2>&1 | tail -3", "git fetch && git push -u origin HEAD"]) {
      const r = hook(c);
      expect(r.status, c).toBe(2);
      expect(r.stderr).toMatch(/PUSH GESPERRT/);
    }
    for (const c of ["git push origin HEAD:meinzweig", "git push origin feature/x", "git status", 'git commit -am "vor dem git push staging"']) expect(hook(c).status, c).toBe(0);
    git("checkout", "-qb", "feature");
    for (const c of ["git push", "git push origin HEAD", "git push -u origin feature"]) expect(hook(c).status, c).toBe(0);
    expect(hook("git push origin HEAD:staging").status).toBe(2);
    git("checkout", "-q", "staging");
    stamp();
    expect(hook("git push origin HEAD:staging").status).toBe(0);
  });
});

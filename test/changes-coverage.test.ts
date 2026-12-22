// Every game commit since the live state (origin/main..HEAD) must be covered by a card in public/changes.json (Ben 21.12.2026).
// Covered = (a) its SHA (prefix >= 7) is in `commits` of a card with status "test",
//           (b) its message carries [karte:<id>] and that id exists in changes.json,
//           (c) it only touches exempt files (tests, docs, tools, *.md, backend files, changelog.json).
// Skipped (not red) when git or origin/main is unavailable. No network access.
import { describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const ROOT = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const BACKEND = new Set(["public/admin-page.html", "public/changes.json", "public/messprotokoll.json", "src/admin-ext.ts"]);
const exempt = (f: string) =>
  /^(test|docs|tools|\.claude)\//.test(f) || f === ".gitignore" || /\.md$/i.test(f) || BACKEND.has(f) || f === "public/changelog.json";

function git(args: string[]): string | null {
  try {
    return execFileSync("git", args, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 64 << 20 });
  } catch {
    return null;
  }
}

interface Commit { sha: string; subject: string; body: string; files: string[] }

function readCommits(): Commit[] | null {
  if (git(["rev-parse", "--verify", "--quiet", "origin/main"]) === null) return null;
  const out = git(["log", "--no-merges", "--name-only", "--format=%x1e%H%x1f%s%x1f%b%x1f", "origin/main..HEAD"]);
  if (out === null) return null;
  return out.split("\x1e").filter((s) => s.trim()).map((rec) => {
    const [sha, subject, body, files] = rec.split("\x1f");
    return { sha: sha.trim(), subject, body, files: files.split("\n").map((f) => f.trim()).filter(Boolean) };
  });
}

const commits = readCommits();

describe("changes coverage", () => {
  (commits === null ? it.skip : it)("every game commit since origin/main is covered by a card", () => {
    const items: any[] = JSON.parse(readFileSync(new URL("../public/changes.json", import.meta.url), "utf8")).items;
    const ids = new Set(items.map((c) => c.id));
    const shas: string[] = [];
    for (const c of items) if (c.status === "test") for (const k of c.commits || []) if (k && k.sha) shas.push(String(k.sha));
    const missing: string[] = [];
    for (const c of commits!) {
      if (c.files.every(exempt)) continue;
      if (shas.some((s) => s.length >= 7 && c.sha.startsWith(s))) continue;
      const tags = [...(c.subject + "\n" + c.body).matchAll(/\[karte:([^\]\s]+)\]/g)].map((m) => m[1]);
      if (tags.some((t) => ids.has(t))) continue;
      const bad = tags.length ? ` (Kennzeichen ${tags.map((t) => "[karte:" + t + "]").join(", ")} nennt keine vorhandene Karte)` : "";
      missing.push(
        `${c.sha.slice(0, 8)}  ${c.subject}${bad}\n    Dateien: ${c.files.join(", ")}\n` +
        `    Zu tun: Karte anlegen/ergänzen: commits-Eintrag {sha,text} in public/changes.json oder [karte:id] in die Commit-Nachricht.`
      );
    }
    expect(missing, `Commits ohne Karte (${missing.length}):\n` + missing.join("\n")).toEqual([]);
  });
  if (commits === null) it("skipped: git oder origin/main nicht verfügbar", () => { /* nothing to check */ });
});

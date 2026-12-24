// Reads public/game.js and lists every sound key of sfx() and uiSnd() with the kind of its branch:
// 'sample' when the branch calls a recording module (…Shot, …Fire, …Hit, …Boom …), otherwise 'synth' (8-bit placeholder).
// Used by test/sound-registry.test.ts and by `node tools/sound-scan.mjs` (prints a table).
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

/** Names imported from the *-sfx.js modules (the recordings) in game.js. */
export function sampleFns(src) {
  const out = new Set();
  for (const m of src.matchAll(/import\s*\{([^}]*)\}\s*from\s*'\.\/([\w-]+-sfx)\.js'/g))
    for (const n of m[1].split(",").map((s) => s.trim()).filter((n) => n && !/^preload|^[A-Z_]+$/.test(n))) out.add(n);
  return out;
}

/** Splits a function body (from the line of `function name(`) into its `else if(k==='key')` branches. */
function branches(lines, from, to, fns) {
  const text = lines.slice(from, to).join("\n");
  const re = /k===\x27(\w+)\x27/g, hits = [...text.matchAll(re)];
  const res = {};
  hits.forEach((h, i) => {
    const seg = text.slice(h.index, i + 1 < hits.length ? hits[i + 1].index : text.length);
    const use = [...fns].filter((f) => new RegExp(`\\b${f}\\(`).test(seg));
    res[h[1]] = res[h[1]] === "sample" ? "sample" : use.length ? "sample" : "synth";
    if (use.length) (res.__fns ??= {})[h[1]] = use;
  });
  return res;
}

export function scan(file = join(root, "public", "game.js")) {
  const src = readFileSync(file, "utf8"), lines = src.split(/\r?\n/), fns = sampleFns(src);
  const sfxAt = lines.findIndex((l) => l.startsWith("function sfx(")), uiAt = lines.findIndex((l) => /function uiSnd\(/.test(l));
  const sfxEnd = lines.findIndex((l, i) => i > sfxAt && /^function /.test(l));
  const uiEnd = lines.findIndex((l, i) => i > uiAt && /^(function|const|let) /.test(l));
  const s = branches(lines, sfxAt, sfxEnd, fns), u = branches(lines, uiAt, uiEnd, fns);
  const fnsBy = { ...(s.__fns || {}), ...(u.__fns || {}) };
  delete s.__fns; delete u.__fns;
  for (const m of (src.match(/LOOPK=\{([^}]*)\}/)?.[1] ?? "").matchAll(/(\w+):\[/g)) { s[m[1]] = "sample"; fnsBy[m[1]] = ["loopFire"]; } // the machine weapons: their loop is called at the top of sfx()
  return { sfx: s, ui: u, fns: fnsBy };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const r = scan();
  for (const [n, o] of [["sfx", r.sfx], ["ui", r.ui]]) for (const [k, kind] of Object.entries(o)) console.log(n.padEnd(4), k.padEnd(8), kind.padEnd(7), (r.fns[k] || []).join(","));
}

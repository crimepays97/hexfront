// Writes public/audio/index.json: every file in public/audio with size, duration (wav) and the scripts that use it.
// The sound page (/sound) shows files that no script uses as "Neue Datei, noch nicht zugeordnet"; test/audio-index.test.ts fails while
// this list is out of date. Run: node tools/audio-index.mjs
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "public");

function wavSeconds(buf) {
  if (buf.length < 44 || buf.toString("ascii", 0, 4) !== "RIFF") return null;
  let p = 12, rate = 0, ch = 0, bits = 0;
  while (p + 8 <= buf.length) {
    const id = buf.toString("ascii", p, p + 4), n = buf.readUInt32LE(p + 4);
    if (id === "fmt ") { ch = buf.readUInt16LE(p + 10); rate = buf.readUInt32LE(p + 12); bits = buf.readUInt16LE(p + 22); }
    if (id === "data" && rate && ch && bits) return Math.round((n / (rate * ch * (bits / 8))) * 100) / 100;
    p += 8 + n + (n & 1);
  }
  return null;
}

export function build() {
  const scripts = readdirSync(root).filter((f) => /\.(js|html)$/.test(f)).map((f) => [f, readFileSync(join(root, f), "utf8")]);
  const files = readdirSync(join(root, "audio")).filter((f) => f !== "index.json").sort();
  return files.map((f) => {
    const buf = readFileSync(join(root, "audio", f));
    return { file: f, bytes: statSync(join(root, "audio", f)).size, seconds: f.endsWith(".wav") ? wavSeconds(buf) : null, usedBy: scripts.filter(([, t]) => t.includes("audio/" + f)).map(([n]) => n) };
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = build();
  writeFileSync(join(root, "audio", "index.json"), JSON.stringify({ files: out }, null, 1) + "\n");
  console.log(out.length + " files, " + out.filter((x) => !x.usedBy.length).length + " not used by any script");
}

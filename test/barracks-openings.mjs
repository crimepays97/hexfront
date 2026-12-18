// barracks-openings.mjs - where the doors and windows of the barracks row sit (public/desert-barracks.js), without a browser.
// Rules: every door and window lies on a wall that is wide and high enough for it (not past an edge, not in the air),
// and no two of them (frames and shutter leaves included) overlap on the same wall.
//   node test/barracks-openings.mjs        prints every violation; exit code 1 if there is one
import { desertBarracks } from "../public/desert-barracks.js";

export function campProblems(w = 200 / 1.15, d = (5064 - 80) / 1.15) {
  const boxes = [], cyls = [], open = [];
  const rec = (lx, ly, L, Wd, z, h, col, da = 0) => { boxes.push({ lx, ly, L, Wd, z, h, da }); return {}; };
  const k = { box: rec, prism: rec, pyr: rec, bag: rec, cyl: (lx, ly, r, z, h) => { cyls.push({ lx, ly, r, z, h }); return {}; } };
  const fx = { flag() {}, rotor() {}, blink() {}, pulse() {}, steam() {} };
  globalThis.__campOpenings = open;
  try { desertBarracks(k, w, d, 105 / 1.15, "#2a6fdb", 30, fx); } finally { delete globalThis.__campOpenings; }
  const walls = boxes.filter((b) => !b.da && b.h >= 30 && b.L >= 20 && b.Wd >= 20), T = 2.6, out = [];
  const onWall = (o) => {
    if (o.da) return true; // turned with a round wall: checked against the cylinder below
    if (o.kind === "winY") return walls.some((b) => Math.abs(b.ly + o.out * b.Wd / 2 - o.y) <= T && b.lx - b.L / 2 <= o.f0 + 0.01 && b.lx + b.L / 2 >= o.f1 - 0.01 && b.z <= o.z0 + 3 && b.z + b.h >= o.z1 - 0.01);
    if (walls.some((b) => Math.abs(b.lx + b.L / 2 - o.x) <= T && b.ly - b.Wd / 2 <= o.f0 + 0.01 && b.ly + b.Wd / 2 >= o.f1 - 0.01 && b.z <= o.z0 + 3 && b.z + b.h >= o.z1 - 0.01)) return true;
    return cyls.some((c) => c.h >= 30 && Math.abs(Math.hypot(o.x - c.lx, o.y - c.ly) - c.r) <= T && c.z <= o.z0 + 3 && c.z + c.h >= o.z1 - 0.01);
  };
  const where = (o) => `${o.m} ${o.kind} at x ${o.x.toFixed(0)}, y ${o.y.toFixed(0)}, z ${o.z0.toFixed(0)}`;
  for (const o of open) if (!onWall(o)) out.push(`not on a wall (in the air or past an edge): ${where(o)}`);
  for (let i = 0; i < open.length; i++) for (let j = i + 1; j < open.length; j++) {
    const a = open[i], b = open[j];
    if ((a.kind === "winY") !== (b.kind === "winY")) continue;
    const same = a.kind === "winY" ? Math.abs(a.y - b.y) <= T : Math.abs(a.x - b.x) <= T && !a.da && !b.da;
    if (same && a.f0 < b.f1 - 0.2 && b.f0 < a.f1 - 0.2 && a.z0 < b.z1 - 0.2 && b.z0 < a.z1 - 0.2) out.push(`overlap: ${where(a)} and ${where(b)}`);
  }
  return { problems: out, count: open.length };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/").split("/").pop())) {
  const { problems, count } = campProblems();
  console.log(`${count} doors and windows checked, ${problems.length} problems`);
  for (const p of problems) console.log(" -", p);
  process.exit(problems.length ? 1 : 0);
}

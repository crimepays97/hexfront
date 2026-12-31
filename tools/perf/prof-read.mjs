// node tools/perf/prof-read.mjs <dir|file> [rows] - self and total time by function of a .cpuprofile
import fs from "node:fs"; import path from "node:path";
let f = process.argv[2]; if (fs.statSync(f).isDirectory()) f = path.join(f, fs.readdirSync(f).filter((x) => x.endsWith(".cpuprofile")).sort().at(-1));
const profile = JSON.parse(fs.readFileSync(f, "utf8")), nodes = new Map(profile.nodes.map((n) => [n.id, n])), parent = new Map(); for (const n of profile.nodes) for (const ch of n.children ?? []) parent.set(ch, n.id);
const file = (n) => n.callFrame.url.split("/").slice(-1)[0] || "(" + n.callFrame.functionName.replace(/[()]/g, "") + ")", nm = (n) => (n.callFrame.functionName || "(anon)") + " " + file(n) + ":" + (n.callFrame.lineNumber + 1);
const self = new Map(), tot = new Map(), lines = new Map(); let all = 0;
profile.samples.forEach((id, i) => { const d = profile.timeDeltas[i] / 1000, n = nodes.get(id); all += d; self.set(nm(n), (self.get(nm(n)) ?? 0) + d); const seen = new Set(); for (let q = id; q; q = parent.get(q)) { const kk = nm(nodes.get(q)); if (!seen.has(kk)) { seen.add(kk); tot.set(kk, (tot.get(kk) ?? 0) + d); } } });
const pc = (v) => (100 * v / all).toFixed(1).padStart(5) + " %", top = (m, k, flt = () => true) => [...m].filter(([q]) => flt(q)).sort((a, b) => b[1] - a[1]).slice(0, k).map(([q, v]) => pc(v) + "  " + q).join("\n"), K = +(process.argv[3] ?? 30);
console.log("gesamt " + Math.round(all) + " ms\n-- selbst\n" + top(self, K) + "\n-- gesamt\n" + top(tot, K + 10, (q) => !/^\(root\)|^\(program\)|^\(idle\)|simbench|^\(anon\) rt.js|run_main|loader/.test(q)));
const dt = all / profile.samples.length; for (const n of profile.nodes) for (const pt of n.positionTicks ?? []) { const k = file(n) + ":" + pt.line; lines.set(k, (lines.get(k) ?? 0) + pt.ticks * dt); }
console.log("-- Zeilen\n" + top(lines, +(process.argv[4] ?? 40)));

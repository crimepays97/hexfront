// Bakes the levels of the /sound page into the game: node tools/sound-bake.mjs <sound-levels.json from "Exportieren">
// Writes public/sound-levels.json, which every system loads as baseline (0 dB where nothing is set). Then commit it like any game change.
import { readFileSync, writeFileSync } from "node:fs";
const src = process.argv[2];
if (!src) { console.error("usage: node tools/sound-bake.mjs <export.json>"); process.exit(1); }
const j = JSON.parse(readFileSync(src, "utf8"));
const lv = j.levels ?? j;
const clean = (o = {}) => Object.fromEntries(Object.entries(o).filter(([k, v]) => k.length <= 60 && typeof v === "number" && isFinite(v) && v >= -24 && v <= 12 && v !== 0).sort(([a], [b]) => a.localeCompare(b)));
const out = { trim: clean(lv.trim), group: clean(lv.group), master: typeof lv.master === "number" && lv.master >= -24 && lv.master <= 12 ? lv.master : 0 };
writeFileSync(new URL("../public/sound-levels.json", import.meta.url), JSON.stringify(out, null, 2) + "\n");
console.log(`baked: ${Object.keys(out.trim).length} channels, ${Object.keys(out.group).length} groups, master ${out.master} dB`);

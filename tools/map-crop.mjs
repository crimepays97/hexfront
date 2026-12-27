// map-crop.mjs - cuts both ends off a map of the editor: node tools/map-crop.mjs (maps/alt-standard.js, 1200 at each end -> maps/classic-v2.js; Bene 27.12.2026)
import fs from 'fs';
const { ALT_STD } = await import('../public/maps/alt-standard.js'), { footOf, ASSETS } = await import('../public/map-assets.js');
const CUT = 1200, m = structuredClone(ALT_STD), w = m.w - 2 * CUT, inside = (o, hw = 0) => o.x - CUT - hw >= 0 && o.x - CUT + hw <= w;
m.name = 'CLASSIC V2'; m.w = w;
for (const l in m.layers) m.layers[l] = Object.fromEntries(Object.entries(m.layers[l]).map(([k, v]) => [+k - (CUT / 100) * 1000, v, Math.floor(+k / 1000) - CUT / 100]).filter(([, , x]) => x >= 0 && x < w / 100).map(([k, v]) => [k, v]));
m.items = m.items.filter((i) => inside(i, footOf(ASSETS[i.a], i.r)[0])).map((i) => ({ ...i, x: Math.round((i.x - CUT) * 1000) / 1000 })); m.units = m.units.filter((u) => inside(u)).map((u) => ({ ...u, x: u.x - CUT }));
fs.writeFileSync(new URL('../public/maps/classic-v2.js', import.meta.url), `// The map of the new "Classic" (Bene 27.12.2026): Bene's map from the editor (alt-standard.js) with ${CUT} cut off at both ends, so that the way from the base to the town is shorter. Made by tools/map-crop.mjs.\nexport const CLASSIC_V2 = ${JSON.stringify(m)};\n`);
console.log(ALT_STD.items.length, '->', m.items.length, 'w', m.w);

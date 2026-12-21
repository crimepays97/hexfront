// node docs/packages/ui-symbole/build-sheet.mjs [nr]  -> kontaktblatt-<nr>.html (alles eingebettet) + Vorschlag-SVGs
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { ICONS, GROUPS, LABEL, svg } from './icons-src.mjs';
const root = path.resolve(import.meta.dirname, '../../../public');
const { statIcon } = await import(pathToFileURL(path.join(root, 'stat-icons.js')));
const { tacIcon } = await import(pathToFileURL(path.join(root, 'tactic-icons.js')));
const { icon } = await import(pathToFileURL(path.join(root, 'tablet-icons.js')));
const nr = process.argv[2] || '1';

const PIX = {
  oil: ['.....#.....', '....###....', '....###....', '...#####...', '...#####...', '..#######..', '..##oo###..', '.###o######', '.###o######', '.##########', '.##########', '..########.', '...#####...'],
  scrap: ['....#..#....', '...###.###...', '..#########..', '.###.###.###.', '#####...#####', '.###.###.###.', '..#########..', '...###.###...', '....#..#....'],
  shard: ['.....#.....', '....###....', '...##o##...', '..###o###..', '.####o####.', '..###o###..', '...##o##...', '....###....', '.....#.....'],
  chip: ['..#.#.#.#..', '.#########.', '##ooooooo##', '.#o#####o#.', '##o#...#o##', '.#o#...#o#.', '##o#...#o##', '.#o#####o#.', '##ooooooo##', '.#########.', '..#.#.#.#..'],
};
const pix = (k, px = 3) => { const r = PIX[k], w = Math.max(...r.map((x) => x.length)); let s = ''; r.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.') s += `<rect x="${x}" y="${y}" width="1" height="1" ${c === 'o' ? 'fill-opacity=".45"' : ''}/>`; })); return `<svg viewBox="0 0 ${w} ${r.length}" width="${w * px}" height="${r.length * px}" fill="currentColor" shape-rendering="crispEdges">${s}</svg>`; };
const txt = (t, s = 18) => `<span class="tx" style="font-size:${s}px">${t}</span>`;
const WAVE = '<svg viewBox="0 0 16 16" width="20" height="20" fill="currentColor"><circle cx="4" cy="4.5" r="1.7"/><path d="M1.5 14v-5.5h5V14z"/><circle cx="8" cy="3" r="1.7"/><path d="M5.5 12.5V7h5v5.5z"/><circle cx="12" cy="4.5" r="1.7"/><path d="M9.5 14V8.5h5V14z"/></svg>';
const SPK = '<svg viewBox="0 0 16 16" width="20" height="20"><path d="M2 6h3l4-3.500v11L5 10H2z" fill="currentColor"/></svg>';
const IST = {
  money: txt('$'), oil: pix('oil'), chip: pix('chip'), scrap: pix('scrap'), shard: pix('shard'),
  income: txt('+ $/s', 13), quicksell: txt('50 %', 13), houses: txt('Häuser', 11), points: txt('Punkte', 11),
  stance_neutral: tacIcon(0, 20), stance_defence: tacIcon(1, 20), stance_attack: tacIcon(2, 20),
  view_normal: txt('N'), view_analysis: txt('A'), view_action: txt('⚡'), view_cinema: txt('▭'),
  wave: WAVE, settings: txt('⚙'), sound: SPK, speed: txt('1×', 14), pause: txt('II', 14), help: txt('?'),
};
const WHERE = {
  money: 'Geldanzeige (LED-Ziffer „$“), Kartenpreise · console.js:27 cleanFace, hotbar.js:46', oil: 'Öl-Modul · console.js:70 PIX.oil · Pixelbild 11×13 · auch stat-icons.js `oil`, tablet-icons `oil`',
  chip: 'Chip-Modul, Chip-Preis auf Karten · console.js PIX.chip, hotbar.js:49 icon(chip,11) · 11 px', scrap: 'Rebellen-Modul statt Chips, Schrott-Preis auf Karten · console.js PIX.scrap, hotbar.js:50',
  shard: 'Kartell-Modul · console.js PIX.shard', income: 'Zeile unter dem Geld „+ n $/s“ · console.js #cInc (nur Text)', quicksell: 'Knopf `.rqs` unter Öl/Chips · console.js:231 (nur Text)',
  houses: 'Punkte-Anzeige oben, Häuser-Balken · console.js #scHL (nur Text)', points: 'Punkte-Anzeige oben (Fortschrittsbalken bis 4000) · kein Symbol', stance_neutral: 'Strategie-Leiste · tactic-icons.js (16 px)',
  stance_defence: 'tactic-icons.js', stance_attack: 'tactic-icons.js', view_normal: 'Ansicht-Knöpfe oben links · game.js:177 (Buchstabe)', view_analysis: 'game.js:177 `#viewbtn`', view_action: 'game.js:177',
  view_cinema: 'game.js:177', wave: 'Wellen-Leiste · wave-bar.js:38 GLYPH (18 px)', settings: 'Zahnrad oben rechts · tablet-system.js', sound: 'Lautsprecher `#sn` · tablet-system.js:30 (16 px)', speed: 'Tempo-Taste `#spd` (Text 1×/2×/3×)', pause: 'Pause (P) · Text', help: 'Hilfe-Knopf · Text',
};
const sizes = [16, 20, 32];
const cell = (k, theme) => `<div class="cell ${theme}">${sizes.map((s) => svg(k, s)).join('')}</div>`;
let rows = '';
for (const [g, keys] of GROUPS) {
  rows += `<tr class="g"><td colspan="5">${g}</td></tr>`;
  for (const k of keys) rows += `<tr><td class="nm"><b>${LABEL[k]}</b><br><code>${k}</code></td><td><div class="cell dark ist">${IST[k]}</div></td><td>${cell(k, 'dark')}</td><td>${cell(k, 'light')}</td><td class="wh">${WHERE[k]}</td></tr>`;
}
const strip = (ist) => {
  const mk = (ico, n, s, cls = '') => `<div class="r ${cls}"><span class="ic">${ico}</span><span class="n">${n}</span><span class="s">${s}</span></div>`;
  const I = (k) => svg(k, 22);
  return ist
    ? `<div class="bar">${mk(txt('$', 20), '1.234.500', '+ 1.500 $/s', 'money')}${mk(pix('oil', 2), '186', '+ 4,0/s')}${mk(pix('chip', 2), '42', '+ 1,5/s')}${mk(pix('scrap', 2), '310', '5 × 0,1')}</div>`
    : `<div class="bar">${mk(I('money'), '1.234.500', '<i>' + svg('income', 12) + '</i> 1.500/s', 'money')}${mk(I('oil'), '186', '+ 4,0/s')}${mk(I('chip'), '42', '+ 1,5/s')}${mk(I('scrap'), '310', '5 × 0,1')}${mk(I('houses'), '7', 'Häuser')}${mk(I('points'), '1.980', 'Punkte')}</div>`;
};
const html = `<!doctype html><html lang="de"><meta charset="utf-8"><title>Hexfront UI-Symbole, Kontaktblatt ${nr}</title><style>
:root{--gold:#f0cf7a;--ink:#6b4a14}body{margin:0;background:#17110a;color:#e6d7a8;font:14px/1.35 Bahnschrift,Segoe UI,sans-serif;padding:24px 28px}
h1{font-size:20px;color:var(--gold);margin:0 0 4px}p.s{color:#9a8a66;margin:0 0 16px;max-width:900px}table{border-collapse:collapse;width:100%}th{font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#9a8a66;text-align:left;padding:6px 8px;border-bottom:1px solid #5d4a2a}
td{padding:6px 8px;vertical-align:middle;border-bottom:1px solid #2a2014}tr.g td{padding-top:18px;color:var(--gold);font-weight:700;letter-spacing:.08em;border-bottom:1px solid #8a6d3b}.nm code{color:#9a8a66;font-size:11px}.wh{font-size:11px;color:#9a8a66;max-width:330px}
.cell{display:inline-flex;align-items:center;gap:16px;padding:8px 14px;border:1px solid #5d4a2a;min-height:36px}.cell.dark{background:#241a10;color:var(--gold)}.cell.light{background:#efe6cf;color:var(--ink);border-color:#c9b98c}.cell.ist{color:#c9b98c;opacity:.9}.tx{font-family:'Share Tech Mono',Consolas,monospace;font-weight:700}
h2{font-size:15px;color:var(--gold);margin:28px 0 8px}.bar{display:flex;gap:4px;background:linear-gradient(#241a10,rgba(36,26,16,.9));padding:6px 8px;border:1px solid #8a6d3b;width:max-content;max-width:100%}
.r{display:flex;align-items:center;gap:6px;padding:3px 8px 3px 6px;background:rgba(0,0,0,.35);border:1px solid #5d4a2a;height:32px;min-width:84px}.r.money{min-width:150px}.r .ic{display:grid;place-items:center;width:22px;color:#ffb62e}
.r .n{font-family:Consolas,monospace;font-size:20px;color:#ffb62e;text-shadow:0 0 6px rgba(255,182,46,.45);line-height:1}.r.money .n{font-size:24px}.r .s{font-size:10px;color:#9a8a66;line-height:1.1;margin-left:auto;text-align:right}.r .s i{font-style:normal;color:#ffb62e}.r .s svg{vertical-align:-2px}
.lab{font-size:11px;color:#9a8a66;letter-spacing:.1em;margin:10px 0 4px}</style>
<h1>UI-Symbole · Kontaktblatt ${nr}</h1><p class="s">Links der Ist-Stand im Spiel (Pixelbilder, Textzeichen, 16-px-Linien), rechts der Vorschlag: eine Familie, 24×24, Strich 1,6, eine Grundfarbe plus eine Tönung (dieselbe Farbe, 28 %). Je Symbol 16 / 20 / 32 px auf dunklem und hellem Grund.</p>
<h2>Im UI: obere Leiste wie mock3.html</h2><div class="lab">IST (heute)</div>${strip(true)}<div class="lab">VORSCHLAG</div>${strip(false)}
<h2>Alle Symbole</h2><table><tr><th>Symbol</th><th>Ist-Stand</th><th>Vorschlag dunkel · 16 / 20 / 32</th><th>hell</th><th>Wo benutzt</th></tr>${rows}</table></html>`;
writeFileSync(path.join(import.meta.dirname, `kontaktblatt-${nr}.html`), html);
console.log('ok', html.length);

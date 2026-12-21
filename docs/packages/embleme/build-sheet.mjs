// Builds kontaktblatt-N.html (everything embedded) and a PNG. Usage: node build-sheet.mjs <vorschlag-modul> <ausgabe-ohne-endung>
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import sharp from 'sharp';
const [mod, out] = process.argv.slice(2);
const { LOGO } = await import('../../../public/faction-logos.js');
const { LOGO_NEW } = await import(pathToFileURL(resolve(mod)).href);
const F = { aegis: ['Terra Firma', '#3fa34d'], cartel: ['Kartell', '#08080a'], krasny: ['Krasny Vektor', '#e0302a'], freedom: ['Rebellen', '#f2cb1d'] };
const darkCol = (id) => (id === 'cartel' ? '#d9a93a' : F[id][1]); // cartel is near-black in the game: gold on dark ground (open question)
const svg = (inner, px, col) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="${px}" height="${px}" style="color:${col}" color="${col}">${inner}</svg>`;
const cell = (bg, inner, id, sizes) => `<td class="g" style="background:${bg}">${sizes.map((s) => svg(inner, s, bg === '#171c26' ? darkCol(id) : F[id][1])).join('')}</td>`;
const rows = Object.keys(F).map((id) => `<tr><th>${F[id][0]}</th>${cell('#171c26', LOGO[id], id, [128])}${cell('#171c26', LOGO_NEW[id], id, [128, 64, 32])}${cell('#e9e6dd', LOGO_NEW[id], id, [128, 64, 32])}</tr>`).join('');
const html = `<!doctype html><meta charset="utf-8"><title>Embleme Kontaktblatt</title><style>body{margin:0;padding:24px;background:#0b0e14;color:#cfd6e4;font:14px Bahnschrift,Segoe UI,sans-serif}table{border-collapse:separate;border-spacing:8px}th{width:110px;text-align:left}td.g{padding:12px 16px;border-radius:6px;white-space:nowrap}td.g svg{margin-right:18px;vertical-align:middle}h1{font-size:18px;margin:0 0 6px}p{max-width:900px;line-height:1.4}</style>
<h1>Fraktionsembleme: Ist-Stand und Vorschlag</h1>
<p>Regeln der Familie: eine Farbe (die Fraktionsfarbe), Rahmen 4 stark, Haarlinie 1,5 bei 50 %, Motiv voll plus 16–30 % Tönung, feinstes Detail ab 2,4, kein Text, spiegelsymmetrisch, Rahmen je Fraktion eigen (Schild, Raute, Zahnkranz, Kreis).</p>
<table><tr><th></th><th>Ist (128)</th><th>Neu auf dunkel (128/64/32)</th><th>Neu auf hell (128/64/32)</th></tr>${rows}</table>
<p>Kartell ist im Spiel fast schwarz (#08080a): auf dunklem Grund hier in Gold gezeigt, auf hellem in Spielfarbe.</p>`;
writeFileSync(out + '.html', html);
// PNG: render the same table via sharp pieces is awkward, so compose the SVG pieces on one canvas
const W = 1000, rowH = 150; let y = 40, parts = '';
Object.keys(F).forEach((id, i) => {
  const yy = 40 + i * rowH, put = (inner, x, s, col) => `<svg x="${x}" y="${yy + (128 - s) / 2 + 8}" width="${s}" height="${s}" viewBox="0 0 128 128" color="${col}" style="color:${col}">${inner}</svg>`;
  parts += `<rect x="130" y="${yy}" width="150" height="140" fill="#171c26"/><rect x="290" y="${yy}" width="290" height="140" fill="#171c26"/><rect x="590" y="${yy}" width="290" height="140" fill="#e9e6dd"/><text x="10" y="${yy + 80}" fill="#cfd6e4" font-size="16" font-family="Arial">${F[id][0]}</text>` +
    put(LOGO[id], 140, 128, darkCol(id)) + put(LOGO_NEW[id], 300, 128, darkCol(id)) + put(LOGO_NEW[id], 440, 64, darkCol(id)) + put(LOGO_NEW[id], 520, 32, darkCol(id)) +
    put(LOGO_NEW[id], 600, 128, F[id][1]) + put(LOGO_NEW[id], 740, 64, F[id][1]) + put(LOGO_NEW[id], 820, 32, F[id][1]);
});
const H = 60 + Object.keys(F).length * rowH;
const sheet = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#0b0e14"/><g font-family="Arial" font-size="15" fill="#cfd6e4"><text x="140" y="26">Ist</text><text x="300" y="26">Neu dunkel 128/64/32</text><text x="600" y="26">Neu hell 128/64/32</text></g>${parts}</svg>`;
await sharp(Buffer.from(sheet)).png().toFile(out + '.png');
console.log('ok', out);

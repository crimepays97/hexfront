// Paper renderer: HTML with print CSS -> PDF through the Edge that Playwright drives. Usage from a paper script: await renderPaper({...}).
import { chromium } from "playwright-core";
import { writeFileSync } from "node:fs";

const CSS = `
@page { size: A4; margin: 22mm 20mm 22mm 20mm; }
* { box-sizing: border-box; }
body { font-family: Cambria, Georgia, "Times New Roman", serif; font-size: 10.4pt; line-height: 1.5; color: #14222e; margin: 0; }
h1, h2, h3, .sans { font-family: "Segoe UI", Helvetica, Arial, sans-serif; }
.cover { padding: 6mm 0 4mm; border-bottom: 3px solid #0b7a99; margin-bottom: 7mm; }
.kicker { font: 600 8.5pt "Segoe UI", sans-serif; letter-spacing: .14em; text-transform: uppercase; color: #0b7a99; }
h1 { font-size: 22pt; line-height: 1.2; margin: 3mm 0 2mm; }
.sub { font: 400 11.5pt "Segoe UI", sans-serif; color: #5b6b78; margin: 0 0 4mm; }
.meta { font: 400 8.8pt "Segoe UI", sans-serif; color: #5b6b78; }
.abstract { background: #f2f7fa; border-left: 4px solid #0b7a99; padding: 4mm 5mm; margin: 0 0 6mm; font-size: 10pt; }
.abstract b { font-family: "Segoe UI", sans-serif; }
h2 { font-size: 14pt; margin: 8mm 0 2.5mm; color: #0b5e7d; break-after: avoid; }
h3 { font-size: 11.2pt; margin: 5mm 0 1.5mm; break-after: avoid; }
p { margin: 0 0 2.6mm; text-align: justify; hyphens: auto; }
ul, ol { margin: 0 0 3mm; padding-left: 6mm; } li { margin-bottom: 1mm; }
figure { margin: 4mm 0 5mm; break-inside: avoid; text-align: center; }
figure svg { max-width: 100%; height: auto; }
figcaption { font: 400 8.8pt "Segoe UI", sans-serif; color: #5b6b78; margin-top: 1.5mm; text-align: left; }
figcaption b { color: #14222e; }
table { border-collapse: collapse; width: 100%; margin: 3mm 0 5mm; font: 400 8.8pt "Segoe UI", sans-serif; break-inside: avoid; }
th { background: #0b5e7d; color: #fff; text-align: left; padding: 1.6mm 2mm; font-weight: 600; }
td { padding: 1.4mm 2mm; border-bottom: 1px solid #dfe6eb; vertical-align: top; }
tr:nth-child(even) td { background: #f6f9fb; }
td.n, th.n { text-align: right; font-variant-numeric: tabular-nums; }
caption { caption-side: top; text-align: left; font: 400 8.8pt "Segoe UI", sans-serif; color: #5b6b78; padding-bottom: 1.2mm; }
caption b { color: #14222e; }
.box { border: 1px solid #c8d6de; border-radius: 3px; padding: 3mm 4mm; margin: 3mm 0 5mm; background: #fbfdfe; break-inside: avoid; font-size: 9.8pt; }
.box .t { font: 600 9pt "Segoe UI", sans-serif; color: #0b5e7d; margin-bottom: 1mm; text-transform: uppercase; letter-spacing: .06em; }
.warn { border-left: 4px solid #d9822b; background: #fdf6ee; }
code { font: 9pt Consolas, "Courier New", monospace; background: #eef3f6; padding: 0 1mm; border-radius: 2px; }
pre { font: 8.4pt Consolas, monospace; background: #eef3f6; padding: 2.5mm 3mm; border-radius: 3px; overflow: hidden; white-space: pre-wrap; margin: 2mm 0 4mm; break-inside: avoid; }
.refs { font: 400 8.6pt "Segoe UI", sans-serif; line-height: 1.38; } .refs li { margin-bottom: 1.4mm; word-break: break-word; }
.pb { break-before: page; }
sup { font-size: 7.5pt; line-height: 0; }
`;

/** parts: array of HTML strings (sections). */
export async function renderPaper({ kicker, title, subtitle, meta, abstract, body, outPdf, outHtml }) {
  const html = `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>${title}</title><style>${CSS}</style></head><body>
<div class="cover"><div class="kicker">${kicker}</div><h1>${title}</h1><p class="sub">${subtitle}</p><div class="meta">${meta}</div></div>
<div class="abstract"><b>Zusammenfassung.</b> ${abstract}</div>
${body}
</body></html>`;
  if (outHtml) writeFileSync(outHtml, html);
  const b = await chromium.launch({ channel: "msedge" });
  const p = await b.newPage();
  await p.setContent(html, { waitUntil: "load" });
  await p.pdf({
    path: outPdf, format: "A4", printBackground: true, displayHeaderFooter: true,
    headerTemplate: `<div style="font:7.5pt 'Segoe UI',sans-serif;color:#8a99a5;width:100%;padding:0 20mm;">Hexfront · ${kicker}</div>`,
    footerTemplate: `<div style="font:7.5pt 'Segoe UI',sans-serif;color:#8a99a5;width:100%;padding:0 20mm;display:flex;justify-content:space-between"><span>Winning Son Studios · intern, Entwurf zur Durchsicht</span><span>Seite <span class="pageNumber"></span> von <span class="totalPages"></span></span></div>`,
    margin: { top: "22mm", bottom: "20mm", left: "20mm", right: "20mm" },
  });
  await b.close();
}

let figN = 0;
/** A figure with a numbered caption. */
export const fig = (svg, caption) => `<figure>${svg}<figcaption><b>Abb. ${++figN}.</b> ${caption}</figcaption></figure>`;
export const resetFigures = () => { figN = 0; };
export const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/** A table from a header row and rows (arrays of HTML strings); `num` lists the right-aligned columns. */
export function table(head, rows, { caption, num = [] } = {}) {
  const tdc = (c, i) => `<td${num.includes(i) ? ' class="n"' : ""}>${c}</td>`;
  return `<table>${caption ? `<caption>${caption}</caption>` : ""}<thead><tr>${head.map((h, i) => `<th${num.includes(i) ? ' class="n"' : ""}>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map(tdc).join("")}</tr>`).join("")}</tbody></table>`;
}

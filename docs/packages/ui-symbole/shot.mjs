import { chromium } from 'playwright-core';
import path from 'node:path';
const [,, nr = '1', w = '1500'] = process.argv;
const b = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' });
const p = await b.newPage({ viewport: { width: +w, height: 900 }, deviceScaleFactor: 1.5 });
await p.goto('file:///' + path.resolve(import.meta.dirname, `kontaktblatt-${nr}.html`).replace(/\\/g, '/'));
await p.screenshot({ path: path.resolve(import.meta.dirname, `kontaktblatt-${nr}.png`), fullPage: true });
await b.close();

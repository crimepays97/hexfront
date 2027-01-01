// camo-bake.mjs [address] - writes public/textures/camo.webp and public/camo-baked.js. Needed after a camouflage pattern (pattern(...)) or the
// painting in model-tf.js has changed. Wants a running dev server (npx wrangler dev --var STAGING:1) and playwright-core with Chrome.
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
import { camoSource } from './camo-source.mjs';
const B = process.argv[2] || 'http://127.0.0.1:8797';
const br = await chromium.launch({ channel: 'chrome', headless: true });
const p = await br.newPage();
await p.goto(B + '/api/auth/fake?name=Ada'); await p.goto(B + '/model-view.html?k=sol&w=ak'); await p.waitForTimeout(2500);
const r = await p.evaluate(async () => {
  await import('/model-soldier.js'); // registers every pattern of every faction
  const m = await import('/model-tf.js'), cv = document.createElement('canvas'); [cv.width, cv.height] = m.CAMO_SIZE;
  const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); m.paintAtlas(g);
  return { sig: m.camoSig(), url: cv.toDataURL('image/webp', 0.92) };
});
await br.close();
const img = Buffer.from(r.url.split(',')[1], 'base64');
writeFileSync('public/textures/camo.webp', img);
writeFileSync('public/camo-baked.js', "// written by tools/camo-bake.mjs, do not edit\n// source: " + camoSource() + "\nexport const CAMO_SIG = '" + r.sig + "';\n");
console.log('camo.webp', Math.round(img.length / 1024), 'KB, signature', r.sig);

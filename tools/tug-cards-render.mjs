// tug-cards-render.mjs - the pictures of the card draft of "Tauziehen" (also for the info window of a match): public/img/tug/bg.webp (1600 x 1200, the one
// background), cut/unit/<key>.webp and cut/strike/<name>.webp (transparent, cut close to the subject with its shadow, longer side about 1100 px).
// node tools/tug-cards-render.mjs [base url] [keys,...]   Needs the dev server and Chrome or Edge (CHROME=path). New units come from TUG_TIER by themselves.
// Show them as two layers: bg.webp "cover", the picture "contain" with 5 % room around it. Then it fills a frame of any shape and nothing is cut.
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const D = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(D, '../public/img/tug');
const base = process.argv[2] || 'http://127.0.0.1:8851', only = process.argv[3]?.split(',');
const exe = process.env.CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((f) => fs.existsSync(f));
const HTML = '<!doctype html><meta charset="utf-8"><script type="importmap">{"imports":{"three":"https://unpkg.com/three@0.170.0/build/three.module.js","three/addons/":"https://unpkg.com/three@0.170.0/examples/jsm/"}}</script><body></body>';

/** Runs in the page: draws all pictures. Returns { 'unit/<key>' | 'strike/<name>': png data url }. */
async function draw(only) {
  const { createCardModel } = await import('/card-model.js');
  const { TUG_TIER, TUG_STRIKES } = await import('/tug-cards.js');
  const out = {}, errors = [], LONG = 1050; // LONG: the longer side of a subject in the file
  let seed = 1;
  const rnd = (a = 0, b = 1) => { seed = (seed * 1664525 + 1013904223) >>> 0; return a + (b - a) * (seed / 4294967296); };
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.round(w), height: Math.round(h) });
  const load = (url) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
  const radial = (g, x, y, r, stops) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); stops.forEach(([at, c]) => gr.addColorStop(at, c)); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  /** The one background of all pictures: a smoky war evening in warm earth colours (drawn on 800 x 600, kept at twice that). */
  function ground() {
    seed = 7;
    const W = 800, H = 600, c = canvas(W * 2, H * 2), g = c.getContext('2d'), line = H * 0.46;
    g.scale(2, 2);
    let gr = g.createLinearGradient(0, 0, 0, line); gr.addColorStop(0, '#4c3d2a'); gr.addColorStop(1, '#a98a60'); g.fillStyle = gr; g.fillRect(0, 0, W, line);
    for (let i = 0; i < 40; i++) { const x = rnd(0, W), y = rnd(H * 0.05, line), r = rnd(50, 130), col = rnd() < 0.5 ? '60,46,32' : '196,166,120'; radial(g, x, y, r, [[0, `rgba(${col},.16)`], [1, `rgba(${col},0)`]]); }
    g.fillStyle = '#6a563a'; g.beginPath(); g.moveTo(0, line); // a far ridge with broken stumps
    for (let x = 0; x <= W; x += 40) g.lineTo(x, line - rnd(4, 26)); g.lineTo(W, line); g.fill();
    for (let i = 0; i < 9; i++) { const x = rnd(0, W); g.fillRect(x, line - rnd(30, 62), rnd(4, 9), 40); }
    gr = g.createLinearGradient(0, line, 0, H); gr.addColorStop(0, '#7d6441'); gr.addColorStop(1, '#2e2316'); g.fillStyle = gr; g.fillRect(0, line, W, H - line);
    for (let i = 0; i < 260; i++) { const t = rnd() ** 0.7, y = line + t * (H - line); g.fillStyle = rnd() < 0.5 ? 'rgba(40,30,18,.35)' : 'rgba(190,160,112,.22)'; g.beginPath(); g.ellipse(rnd(0, W), y, rnd(3, 12) * (0.4 + t), rnd(1, 4) * (0.4 + t), 0, 0, 7); g.fill(); }
    radial(g, W / 2, H * 0.45, W * 0.46, [[0, 'rgba(255,224,165,.42)'], [1, 'rgba(255,224,165,0)']]);
    gr = g.createRadialGradient(W / 2, H * 0.45, W * 0.3, W / 2, H * 0.45, W * 0.68); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(12,8,4,.55)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    return c;
  }
  if (!only || only.includes('bg')) out.bg = ground().toDataURL('image/png');
  /** The part of a canvas that shows anything. */
  function bounds(c) {
    const px = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (px[(y * c.width + x) * 4 + 3] > 12) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  }

  const cm = createCardModel();
  for (const key of Object.keys(TUG_TIER)) {
    if (only && !only.includes(key)) continue;
    const url = cm.portrait(key, null, 1, [2500, 2500]);
    if (!url) { errors.push(key + ': no model'); continue; }
    const img = await load(url), src = canvas(img.width, img.height);
    src.getContext('2d').drawImage(img, 0, 0);
    const b = bounds(src);
    if (!b) { errors.push(key + ': empty'); continue; }
    if (b.x <= 1 || b.y <= 1 || b.x + b.w >= src.width - 1 || b.y + b.h >= src.height - 1) errors.push(key + ': touches the edge of the render');
    const k = LONG / Math.max(b.w, b.h), w = b.w * k, h = b.h * k, pad = 24;
    if (k > 1) errors.push(key + ': enlarged ' + k.toFixed(2));
    const c = canvas(w + 2 * pad, h + h * 0.04 + 2 * pad), g = c.getContext('2d'), foot = pad + h;
    g.save(); g.translate(c.width / 2, foot - h * 0.035); g.scale(1, Math.min(0.14, (h * 0.075 + pad) / (w * 0.5))); radial(g, 0, 0, w * 0.5, [[0, 'rgba(15,9,3,.7)'], [0.55, 'rgba(15,9,3,.45)'], [1, 'rgba(15,9,3,0)']]); g.restore();
    g.imageSmoothingQuality = 'high';
    g.shadowColor = 'rgba(20,12,4,.75)'; g.shadowBlur = 20;
    g.filter = 'brightness(1.12) contrast(1.06)';
    g.drawImage(src, b.x, b.y, b.w, b.h, pad, pad, w, h);
    out['unit/' + key] = c.toDataURL('image/png');
  }

  /* ---------- the tactical strikes: drawn, no unit in them ---------- */
  const poly = (g, pts, fill, stroke, lw) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); } };
  const burst = (g, x, y, r) => {
    radial(g, x, y, r * 1.5, [[0, 'rgba(255,190,70,.85)'], [1, 'rgba(255,120,20,0)']]);
    const star = (s, col) => { const pts = []; for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.283, q = i % 2 ? s * 0.5 : s * rnd(0.85, 1.15); pts.push([x + Math.cos(a) * q, y + Math.sin(a) * q * 0.82]); } poly(g, pts, col); };
    star(r, '#e2540f'); star(r * 0.68, '#ffad22'); star(r * 0.38, '#fff0b8');
  };
  const shell = (g, x, y, a, s) => {
    g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
    const tail = g.createLinearGradient(0, -190, 0, -40); tail.addColorStop(0, 'rgba(255,236,190,0)'); tail.addColorStop(1, 'rgba(255,236,190,.9)'); poly(g, [[-20, -40], [0, -165], [20, -40]], tail);
    g.beginPath(); g.moveTo(-28, -55); g.lineTo(28, -55); g.lineTo(28, 20); g.quadraticCurveTo(24, 66, 0, 88); g.quadraticCurveTo(-24, 66, -28, 20); g.closePath(); g.fillStyle = '#23241c'; g.fill(); g.lineWidth = 7; g.strokeStyle = '#f3dfae'; g.stroke();
    g.fillStyle = '#d9a441'; g.fillRect(-28, -22, 56, 17);
    g.restore();
  };
  const strikes = {
    salvo(g) { // three shells coming down on the slant, one blast each
      for (const [x, y, r] of [[235, 395, 82], [400, 420, 92], [565, 395, 82]]) burst(g, x, y, r);
      shell(g, 275, 260, 0.3, 0.95); shell(g, 440, 225, 0.3, 1.05); shell(g, 575, 275, 0.3, 0.95);
    },
    airstrike(g) { // one big bomb falling on a red target ring
      g.strokeStyle = '#e0281c'; g.lineWidth = 17;
      for (const r of [150, 88]) { g.beginPath(); g.ellipse(400, 420, r, r * 0.3, 0, 0, 7); g.stroke(); }
      for (const [a, b, c, d] of [[215, 420, 285, 420], [515, 420, 585, 420], [400, 455, 400, 480]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
      g.strokeStyle = 'rgba(255,240,205,.8)'; g.lineWidth = 9; g.lineCap = 'round';
      for (const [x, y, l] of [[300, 90, 90], [500, 105, 80], [330, 200, 55], [470, 210, 55]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + l); g.stroke(); }
      poly(g, [[345, 75], [400, 135], [455, 75], [455, 150], [400, 185], [345, 150]], '#3c4230', '#f3dfae', 7);
      g.beginPath(); g.moveTo(400, 135); g.bezierCurveTo(490, 150, 478, 300, 400, 395); g.bezierCurveTo(322, 300, 310, 150, 400, 135); g.fillStyle = '#2b3024'; g.fill(); g.lineWidth = 8; g.strokeStyle = '#f3dfae'; g.stroke();
      g.fillStyle = '#e9b93a'; g.fillRect(345, 228, 110, 26);
    },
    emp(g) { // a blue shock: rings and a lightning bolt
      radial(g, 400, 270, 250, [[0, 'rgba(120,225,255,.95)'], [0.45, 'rgba(30,130,200,.75)'], [1, 'rgba(10,60,110,0)']]);
      for (const [r, a] of [[105, 1], [160, 0.85], [215, 0.6]]) { g.strokeStyle = `rgba(175,240,255,${a})`; g.lineWidth = 12; g.setLineDash([r * 0.75, r * 0.3]); g.beginPath(); g.arc(400, 270, r, r, r + 6.283); g.stroke(); }
      g.setLineDash([]);
      poly(g, [[445, 80], [320, 295], [390, 295], [345, 465], [495, 235], [415, 235], [485, 80]], '#ffffff', '#0d4f80', 10);
    },
    fire(g) { // burning ground: a wall of flames
      radial(g, 400, 300, 215, [[0, 'rgba(255,130,20,.8)'], [1, 'rgba(200,50,0,0)']]);
      const flame = (x, y, w, h, col, lean) => { g.beginPath(); g.moveTo(x - w, y - w * 0.35); g.bezierCurveTo(x - w * 1.25, y - h * 0.45, x - w * 0.1, y - h * 0.55, x + lean, y - h); g.bezierCurveTo(x + w * 0.15, y - h * 0.6, x + w * 1.3, y - h * 0.45, x + w, y - w * 0.35); g.quadraticCurveTo(x, y + w * 0.4, x - w, y - w * 0.35); g.fillStyle = col; g.fill(); };
      for (const [x, h, w, lean] of [[235, 230, 62, -20], [565, 250, 62, 22], [320, 320, 75, 18], [480, 290, 72, -16], [400, 390, 90, 6]]) { flame(x, 450, w, h, '#d93a0c', lean); flame(x, 450, w * 0.68, h * 0.72, '#ff8a14', lean * 0.6); flame(x, 448, w * 0.36, h * 0.44, '#ffe072', lean * 0.3); }
      g.fillStyle = '#21150c'; g.beginPath(); g.ellipse(400, 458, 232, 22, 0, 0, 7); g.fill();
      for (let i = 0; i < 26; i++) radial(g, rnd(200, 600), rnd(90, 300), rnd(4, 9), [[0, 'rgba(255,220,120,1)'], [1, 'rgba(255,100,0,0)']]);
    },
  };
  for (const name of Object.keys(TUG_STRIKES)) {
    if (only && !only.includes(name)) continue;
    if (!strikes[name]) { errors.push(name + ': no drawing'); continue; }
    seed = 11;
    const big = canvas(1760, 1408), g = big.getContext('2d');
    g.scale(2.2, 2.2);
    strikes[name](g);
    const b = bounds(big), k = Math.min(1, LONG / Math.max(b.w, b.h)), c = canvas(b.w * k, b.h * k), cg = c.getContext('2d');
    cg.imageSmoothingQuality = 'high'; cg.drawImage(big, b.x, b.y, b.w, b.h, 0, 0, c.width, c.height);
    out['strike/' + name] = c.toDataURL('image/png');
  }
  return { out, errors };
}

const b = await chromium.launch({ executablePath: exe, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
try {
  const p = await b.newPage();
  p.setDefaultTimeout(180000);
  p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 300)));
  await p.route((u) => u.pathname === '/x-tug-cards.html', (r) => r.fulfill({ contentType: 'text/html', body: HTML }));
  await p.goto(base + '/x-tug-cards.html');
  const { out, errors } = await p.evaluate(draw, only ?? null);
  for (const [name, url] of Object.entries(out)) {
    const file = path.join(ROOT, name === 'bg' ? '' : 'cut', name + '.webp');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const png = Buffer.from(url.split(',')[1], 'base64');
    let webp;
    for (const quality of [76, 66, 56, 46]) { webp = await sharp(png).webp({ quality, alphaQuality: 75, effort: 6 }).toBuffer(); if (webp.length < 80 * 1024) break; } // under 80 KB a picture
    fs.writeFileSync(file, webp);
  }
  const sizes = Object.keys(out).map((n) => fs.statSync(path.join(ROOT, n === 'bg' ? '' : 'cut', n + '.webp')).size);
  console.log(sizes.length, 'pictures, total', Math.round(sizes.reduce((a, c) => a + c, 0) / 1024), 'KB, largest', Math.round(Math.max(...sizes) / 1024), 'KB');
  for (const e of errors) console.log('!', e);
} finally {
  await b.close();
}

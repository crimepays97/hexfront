// record.mjs - pictures and videos (MP4, 60 pictures a second, with sound) of the closing scenes (public/finale-scenes.js): node tools/finale-video/record.mjs <alien|baby|lab|gamer> <out> still 1,3,5   or   ... <out.mp4> video
// Needs the dev server (BASE) and Chrome; DSF=1.5 for smoother edges. The battlefield is the show of the graphics test (menu-demo.js). For the video the clock of the page is moved on picture by picture.
import { chromium } from 'playwright-core'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const D = path.dirname(fileURLToPath(import.meta.url)), [, , name, out, mode, times] = process.argv, BASE = process.env.BASE || 'http://127.0.0.1:8817', VIDEO = mode === 'video', DSF = +(process.env.DSF || 1);
const b = await chromium.launch({ executablePath: process.env.CHROME || 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const c = await b.newContext({ locale: 'de-DE', viewport: { width: 1920, height: 1080 }, deviceScaleFactor: DSF }); await c.addInitScript(() => { localStorage.setItem('wf_name', 'Test'); localStorage.setItem('wf_lang', 'de'); localStorage.setItem('wf_vol_music', '0'); localStorage.setItem('wf_hq', '1');
  // the clock of the page can be held and moved on picture by picture (video): the battle runs at its own speed however long a picture takes
  const now = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window); window.__real = now; window.__vt = null; performance.now = () => window.__vt ?? now(); window.requestAnimationFrame = (f) => raf((t) => f(window.__vt ?? t)); });
const p = await c.newPage(); p.setDefaultTimeout(60000); p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 400))); p.on('console', (m) => { if (m.type() === 'error' || m.text().startsWith('::')) console.log(m.text().slice(0, 700)); });
const patch = (f, a, z) => p.route((u) => u.pathname === '/' + f, async (r) => { const s = await (await r.fetch()).text(); if (!s.includes(a)) console.log('patch fehlt', f); await r.fulfill({ body: s.replace(a, () => z), contentType: 'text/javascript' }); });
await patch('game.js', 'R3=createRenderer(cv)', 'R3=window.__R=createRenderer(cv)');
await p.route((u) => u.pathname === '/finale-video/mp4.js', (r) => r.fulfill({ body: fs.readFileSync(path.join(D, path.basename(new URL(r.request().url()).pathname)), 'utf8'), contentType: 'text/javascript' }));
await p.goto(BASE + '/?start&debug'); await p.waitForSelector('#start'); await p.waitForTimeout(1500);
await p.evaluate(async (name) => {
  const { DEMO } = await import('/menu-demo.js'), { setLevel } = await import('/gfx-menu.js'), { hqSet } = await import('/hq-tex.js'); DEMO.pin = 0; document.body.dataset.gfxbench = '1'; setLevel('hq', false); DEMO.start(); await hqSet(true);
    while (!window.__R) await new Promise((r) => setTimeout(r, 100)); { const { MATCH } = await import('/finale-pick.js'); let a = 0, b = 0; MATCH.colors = ['#2f78ff', '#ff3b3b']; MATCH.curve = [[], []]; for (let i = 0; i < 70; i++) { a += 34 + 30 * Math.sin(i * 0.23) + (i > 45 ? 34 : 0); b += 44 + 28 * Math.sin(i * 0.19 + 2) - (i > 45 ? 14 : 0); MATCH.curve[0].push(a + 60 * Math.sin(i * 0.9)); MATCH.curve[1].push(b + 60 * Math.sin(i * 0.7 + 1)); } } // an example: behind the show there is no match
    await window.__R.finalePrep(name); const S = window.S = { ...window.__R.finaleScene }; S.title = S.fade1 - 0.2; S.end = Math.min(14.3, S.title + 5); const R = window.__R, frame = R.frame, ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const cv = document.getElementById('cv'), o = document.createElement('canvas'); o.width = 1920; o.height = 1080; const g = o.getContext('2d'); window.__out = o; window.__t = null; g.imageSmoothingQuality = 'high';
  let on = false, n = 0; window.__n = () => n;
  R.frame = function (st) {
    const t = typeof window.__t === 'function' ? window.__t() : window.__t;
    if (t === null) { if (on) { R.finale(null); R.sim(0); on = false; } return frame.call(R, st); }
    on = true; n++; R.finale(Math.min(t, S.total), ['#2f78ff', '#ff3b3b']); R.sim(t < S.simFrom ? 1 : Math.max(0, 1 - ease((t - S.simFrom) / (S.simTo - S.simFrom))));
    frame.call(R, st); g.globalAlpha = 1; g.drawImage(cv, 0, 0, 1920, 1080);
    const f = ease((t - S.fade0) / (S.fade1 - S.fade0)); if (f) { g.globalAlpha = f; g.fillStyle = '#000'; g.fillRect(0, 0, 1920, 1080); }
    const a = ease((t - S.title) / 0.8) * (1 - ease((t - S.end + 1.8) / 1.7)); if (a) { g.globalAlpha = a; g.textAlign = 'center'; g.fillStyle = '#e8d8b0'; g.font = "700 60px 'Courier New',monospace"; g.letterSpacing = '8px'; g.fillText('NO MAN’S TABLE', 960, 535); g.fillStyle = '#a69468'; g.font = "17px 'Courier New',monospace"; g.letterSpacing = '3.4px'; g.fillText('DAS SPIEL IST AUS.', 960, 580); }
  };
}, name);
await p.waitForTimeout(9000);
const still = async (t) => { await p.evaluate(async (t) => { const n = window.__n(); window.__t = t; while (window.__n() < n + 5) await new Promise((r) => setTimeout(r, 20)); }, t); return Buffer.from((await p.evaluate(() => window.__out.toDataURL('image/jpeg', 0.92))).split(',')[1], 'base64'); };
if (!VIDEO) { await still(0); const { default: sharp } = await import('sharp'), T = times.split(',').map(Number), W = +(process.env.W || 960), H = W * 9 / 16, cols = +(process.env.COLS || 2), im = []; for (const t of T) im.push(await sharp(await still(t)).resize(W, H).toBuffer()); await sharp({ create: { width: W * cols, height: H * Math.ceil(T.length / cols), channels: 3, background: '#000' } }).composite(im.map((input, i) => ({ input, left: W * (i % cols), top: H * Math.floor(i / cols) }))).jpeg({ quality: 88 }).toFile(out); }
else {
  for (let t = 0; t < 14; t += 0.7) await still(t); // everything is loaded and compiled once
  const r = await p.evaluate(async (name) => {
    const { renderTrack } = await import('/finale-sound.js'), { mp4 } = await import('/finale-video/mp4.js'), S = window.S, FPS = 60, N = Math.round(S.end * FPS), V = { w: 1920, h: 1080, fps: FPS, s: [] }, A = { rate: 48000, s: [] }, track = async () => { // the sounds, under them the end of "Frenemies" as in the match
      const ac = new OfflineAudioContext(2, Math.ceil(S.end * 48000), 48000), put = (b, g, at = 0) => { const s = ac.createBufferSource(); s.buffer = b; s.connect(g).connect(ac.destination); s.start(0, at); }, g1 = ac.createGain(), g2 = ac.createGain(), { OUTRO } = await import('/music.js'); g1.gain.value = 0.75; put(await renderTrack(S.sound, S), g1);
      g2.gain.value = 0.42; /* as loud under the title as before it, to its own last chord */ put(await ac.decodeAudioData(await (await fetch('/audio/frenemies.m4a')).arrayBuffer()), g2, Math.max(0, OUTRO.to - S.end)); return ac.startRendering();
    }, raw = (c) => { const d = new Uint8Array(c.byteLength); c.copyTo(d); return d; }, err = [];
    const buf = await track(), ve = new VideoEncoder({ output: (c, m) => { if (m?.decoderConfig?.description) V.desc ??= new Uint8Array(m.decoderConfig.description.slice(0)); V.s.push({ d: raw(c), key: c.type === 'key' }); }, error: (e) => err.push(String(e)) }); ve.configure({ codec: 'avc1.64002a', width: 1920, height: 1080, framerate: FPS, bitrate: 14e6, latencyMode: 'quality', avc: { format: 'avc' } });
    const ae = new AudioEncoder({ output: (c, m) => { if (m?.decoderConfig?.description) A.desc ??= new Uint8Array(m.decoderConfig.description.slice(0)); A.s.push({ d: raw(c) }); }, error: (e) => err.push(String(e)) }); ae.configure({ codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 });
    const L = N * 800; for (let i = 0; i < L; i += 4800) { const n = Math.min(4800, L - i), d = new Float32Array(n * 2); for (let c = 0; c < 2; c++) d.set(buf.getChannelData(c).subarray(i, i + n), c * n); ae.encode(new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(i / 0.048), data: d })); } await ae.flush();
    const R = window.__R, frame = R.frame; let k = 0, done; const all = new Promise((r) => { done = r; }), v0 = window.__real(); window.__t = null; R.finale(null); R.sim(0); window.__vt = v0;
    R.frame = function (st) { if (k >= N || ve.encodeQueueSize > 6) return; window.__t = k / FPS; frame.call(R, st); const f = new VideoFrame(window.__out, { timestamp: Math.round(k * 1e6 / FPS), duration: Math.round(1e6 / FPS) }); ve.encode(f, { keyFrame: k % 60 === 0 }); f.close(); k++; window.__vt = v0 + k * 1000 / FPS; if (k === N) done(); };
    await all; await ve.flush(); if (err.length) throw new Error(err.join()); const u = mp4(V, A); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return { s: btoa(s), n: V.s.length, sec: (window.__real() - v0) / 1000 };
  }, name); fs.writeFileSync(out, Buffer.from(r.s, 'base64')); console.log(out, (fs.statSync(out).size / 1e6).toFixed(1) + ' MB', r.n, 'Bilder in', r.sec.toFixed(0), 's');
}
await b.close();

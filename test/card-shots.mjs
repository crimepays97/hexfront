// card-shots.mjs - single unit cards in the REAL bot match: orders them, then looks for each one in the field, close up, in the follow view, moving, and as a wreck.
// Needs the dev server with STAGING=1 (wrangler dev --var STAGING:1; the test order "give" pays money, oil, scrap).
//   FACTION=krasny KEYS=vol,vos node test/card-shots.mjs <dir>     Env: BASE_URL, LEVEL, SECS (default 150), PICK_SOON=1 (only for a local copy that opens AURORA)
import { chromium } from "playwright-core";
import { mkdirSync, appendFileSync } from "node:fs";
const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8932", OUT = process.argv[2] ?? "test-results/card-shots", SECS = +(process.env.SECS ?? 150);
const FAC = process.env.FACTION ?? "aegis", KEYS = (process.env.KEYS ?? "").split(",").filter(Boolean);
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const ctx = await browser.newContext({ locale: "de-DE", viewport: { width: 1600, height: 900 } });
await ctx.addInitScript(() => { localStorage.setItem("wf_name", "Ben"); localStorage.setItem("wf_lang", "de"); localStorage.setItem("wf_mute", "1"); });
const p = await ctx.newPage(), log = [], notes = [];
p.on("pageerror", (e) => log.push("pageerror " + e.message));
p.on("console", (m) => { if (m.type() === "error") log.push("console " + m.text().slice(0, 200)); });
const say = (s) => { console.log(s); notes.push(s); };
await p.goto(BASE + "/?start&pick");
await p.waitForSelector("#start", { timeout: 30000 });
await p.waitForTimeout(1200);
await p.click('#start [data-go="bot"]'); await p.click('#start [data-game="classic"]'); await p.click(`#start [data-level="${process.env.LEVEL ?? "medium"}"]`);
await p.click("#vsGo", { timeout: 60000 });
await p.waitForSelector(`#pick [data-fac="${FAC}"]`, { timeout: 60000 });
if (process.env.PICK_SOON) await p.evaluate((f) => { const b = document.querySelector(`#pick [data-fac="${f}"]`); b.disabled = false; }, FAC);
await p.click(`#pick [data-fac="${FAC}"]`, { timeout: 60000 });
const tac = await p.waitForSelector("[data-tac]", { timeout: 20000 }).catch(() => null);
if (tac) { const t = await p.$$("[data-tac]"); await t[0].click(); await t[1].click(); await p.click(".tp-ok").catch(() => {}); }
await p.waitForSelector("#hotbar .hb-card", { timeout: 90000, state: "attached" });
await p.waitForFunction(() => window.hexfront?.session?.b?.tick > 30, null, { timeout: 60000 });
const shot = async (n, w = 700) => { await p.waitForTimeout(w); await p.screenshot({ path: `${OUT}/${n}.jpg`, quality: 85 }); };
const buy = async () => { for (const c of await p.$$("#hotbar .hb-card[data-card]:not(.hb-off)")) if (await c.isVisible()) await c.click({ timeout: 1500 }).catch(() => {}); };
for (let i = 0; i < 6; i++) await p.click("#cheat").catch(() => {});
await p.evaluate(() => { const me = window.hexfront.seat ?? 0; for (const res of ["oil", "scrap", "chips"]) window.hexfront.order({ type: "give", res, amount: 20000, to: me }); });
await p.waitForTimeout(1500);
const ordered = await p.evaluate(async (want) => {
  const ok = [], no = [];
  for (const key of want) { if (window.hexfront.order({ type: "queue", key, d: 1 })) ok.push(key); else no.push(key); await new Promise((r) => setTimeout(r, 200)); }
  return { ok, no };
}, KEYS);
say(`faction ${FAC} ordered ${ordered.ok.join(" ")} refused ${ordered.no.join(" ") || "-"}`);
await shot("feld-start");
// the own unit of a card: rek is a squad of soldiers (u.card), the rest by type or weapon
const find = (key) => p.evaluate((k) => {
  const h = window.hexfront, b = h.session.b, me = h.seat ?? 0;
  const l = b.units.filter((u) => u.team === me && !u.dead && !u.home && !u.ghost && (u.card === k || (k !== "rek" && (u.t === k || u.w === k))));
  const u = l[0]; return u ? { id: u.id, x: u.x, y: u.y, t: u.t, w: u.w, n: l.length, hp: u.hp } : null;
}, key);
const wreckOf = (key) => p.evaluate((k) => { for (const w of window.__hf3d?.decals?.keys() ?? []) if (w && w.kind === k) return { x: w.x, y: w.y }; return null; }, key);
const done = {}, wrecked = {}, AIR = +(process.env.AIR ?? 250), FLIES = new Set(["dro", "bmb", "hal", "vos", "dhe"]); // AIR: flying height (field units) the camera aims at, for aircraft
const t0 = Date.now();
while ((Date.now() - t0) / 1000 < SECS) {
  await buy();
  for (const key of KEYS) {
    if (!ordered.ok.includes(key)) continue;
    const u = done[key] ? null : await find(key);
    if (u) {
      done[key] = u; say(`${key} im Feld: id ${u.id} typ ${u.t} waffe ${u.w ?? "-"} anzahl ${u.n} bei ${Math.round(u.x)},${Math.round(u.y)}`);
      // fast units (aircraft) leave the picture within a second and the camera glides softly: pause the match (key P), aim twice (the second time with the flying height taken into account), then take the picture
      const aim = async (zoom) => {
        const q = await find(key); if (!q) return;
        for (let r = 0; r < 2; r++) {
          await p.evaluate(([a, b, z, air, r]) => {
            const R = window.__hf3d.R; if (!r) return R.focus(a, b, z);
            const P0 = R.projC(a, b, air), G = R.projC(a, b, 0), A = R.projC(a + 100, b, 0), B = R.projC(a, b + 100, 0), d = [800 - P0[0], 430 - P0[1]];
            const m = [[(A[0] - G[0]) / 100, (B[0] - G[0]) / 100], [(A[1] - G[1]) / 100, (B[1] - G[1]) / 100]], det = m[0][0] * m[1][1] - m[0][1] * m[1][0];
            R.focus(a - (m[1][1] * d[0] - m[0][1] * d[1]) / det, b - (-m[1][0] * d[0] + m[0][0] * d[1]) / det, z);
          }, [q.x, q.y, zoom, FLIES.has(key) ? AIR : 0, r]);
          await p.waitForTimeout(1600);
        }
      };
      await p.keyboard.press("p"); await p.waitForTimeout(400);
      const paused = await p.evaluate(() => !!window.hexfront.session.pausedAt); if (!paused) say(`${key}: Pause nicht aktiv`);
      const hidePause = () => p.evaluate(() => { const l = [...document.querySelectorAll("div")].filter((d) => /^Pause/.test(d.textContent.trim()) && d.querySelector("button")); if (l.length) l.sort((a, b) => a.textContent.length - b.textContent.length)[0].style.visibility = "hidden"; });
      const showPause = () => p.evaluate(() => { for (const d of document.querySelectorAll("div")) if (d.style.visibility === "hidden" && /^Pause/.test(d.textContent.trim())) d.style.visibility = ""; });
      for (const [name, z] of [["feld", 5], ["nah", 12]]) { await aim(z); await hidePause(); await p.screenshot({ path: `${OUT}/${key}-${name}.jpg`, quality: 85 }); }
      await showPause(); await p.keyboard.press("p"); await p.waitForTimeout(600);
      // the moment of a shot: poll for the recoil mark (u.rc, set by the simulation when the weapon fires), pause at once, aim, picture
      let fired = false;
      for (let i = 0; i < Number(process.env.SHOT_POLLS ?? 400) && !fired; i++) {
        fired = await p.evaluate((k) => { const h = window.hexfront, me = h.seat ?? 0, q = h.session.b.units.find((x) => x.team === me && !x.dead && (x.card === k || x.t === k || x.w === k) && x.rc > 0.6); return !!q; }, key);
        if (fired) { await p.keyboard.press("p"); await p.waitForTimeout(300); await aim(12); await hidePause(); await p.screenshot({ path: `${OUT}/${key}-schuss.jpg`, quality: 85 }); await showPause(); await p.keyboard.press("p"); await p.waitForTimeout(500); }
        else await p.waitForTimeout(60);
      }
      say(`${key} Schuss ${fired ? "gesehen" : "nicht gesehen"}`);
      await p.evaluate((i) => window.hexfront.pick(i), u.id); await shot(`${key}-nah-gewaehlt`, 600);
      await p.evaluate((i) => window.hexfront.follow(i), u.id); await p.waitForTimeout(2500); await shot(`${key}-folgen-a`);
      const a = await find(key); await p.waitForTimeout(2000); await shot(`${key}-folgen-b`, 100); const c = await find(key);
      say(`${key} Bewegung: ${a && c ? Math.round(Math.hypot(c.x - a.x, c.y - a.y)) : "?"} Einheiten in 2 s`);
      await p.waitForTimeout(3000); await shot(`${key}-folgen-c`, 100);
      await p.evaluate(() => window.hexfront.follow(null)); await p.waitForTimeout(500);
    }
    if (done[key] && !wrecked[key]) { const w = await wreckOf(key); if (w) { wrecked[key] = w; say(`${key} Wrack bei ${Math.round(w.x)},${Math.round(w.y)}`); await p.evaluate(([a, b]) => window.__hf3d.R.focus(a, b, 14), [w.x, w.y]); await shot(`${key}-wrack`, 900); } }
  }
  if (KEYS.every((k) => !ordered.ok.includes(k) || (done[k] && wrecked[k]))) break;
  await p.waitForTimeout(3000);
}
for (const k of KEYS) say(`${k}: gesehen ${done[k] ? "ja" : "nein"}, Wrack ${wrecked[k] ? "ja" : "nein"}`);
console.log(log.length ? [...new Set(log)].join("\n") : "errors none");
await browser.close();

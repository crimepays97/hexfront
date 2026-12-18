// hq-cloth.mjs - cloth keeps taking colour in the high-quality mode (public/hq-tex.js): the flags of held houses in the team colours, then
// both team colours changed while the picture runs (colors.js setColor, as the gear menu does). Writes <dir>/cloth-1.png (colours as set),
// cloth-2.png and cloth-3.png (changed at runtime). Needs a server for public/ (BASE_URL).   node test/hq-cloth.mjs <dir>
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
const BASE = process.env.BASE_URL ?? "http://localhost:8801", dir = process.argv[2] ?? "test-results/hq-cloth";
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text().slice(0, 300)); });
await page.goto(`${BASE}/world-view.html?n=0&flags=1&hq=1&x=5600&y=2300&zoom=11&tilt=0.5`);
await page.waitForFunction(() => window.__ready, null, { timeout: 90000 });
await page.waitForTimeout(2500); await page.screenshot({ path: `${dir}/cloth-1.png` });
const set = (own, enemy) => page.evaluate(async ([own, enemy]) => { const c = await import("/colors.js"); c.setColor("own", own, false); c.setColor("enemy", enemy, false); }, [own, enemy]);
await set("#22aa44", "#e0a020"); await page.waitForTimeout(1500); await page.screenshot({ path: `${dir}/cloth-2.png` });
await set("#b030c0", "#20b8c8"); await page.waitForTimeout(1500); await page.screenshot({ path: `${dir}/cloth-3.png` });
console.log(errors.length ? "errors\n" + errors.join("\n") : "errors none");
await browser.close();

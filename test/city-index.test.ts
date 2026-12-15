import { describe, expect, it } from "vitest";
// @ts-ignore plain JS modules
import { createRt } from "../public/rt.js";
// @ts-ignore no type file
import { cityFirst, cityPush } from "../public/city.js";

// The lookup grid of city.js must give exactly what going through every house gives.
const enters = (c: any, ax: number, ay: number, bx: number, by: number, pad: number) => {
  if (c.dead || (c.low && !pad)) return 2;
  let t0 = 0, t1 = 1;
  for (const [p, d, lo, hi] of [[ax, bx - ax, c.x - c.hw - pad, c.x + c.hw + pad], [ay, by - ay, c.y - c.hh - pad, c.y + c.hh + pad]]) {
    if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) return 2; continue; }
    let a = (lo - p) / d, b = (hi - p) / d;
    if (a > b) [a, b] = [b, a];
    t0 = Math.max(t0, a); t1 = Math.min(t1, b);
    if (t0 > t1) return 2;
  }
  return t0;
};
const push = (city: any[], u: any, rad: number) => {
  for (const c of city) {
    if (c.dead) continue;
    const dx = u.x - c.x, dy = u.y - c.y, ex = c.hw + rad, ey = c.hh + rad;
    if (Math.abs(dx) >= ex || Math.abs(dy) >= ey) continue;
    const nx = Math.max(-c.hw, Math.min(c.hw, dx)), ny = Math.max(-c.hh, Math.min(c.hh, dy)), ox = dx - nx, oy = dy - ny, d2 = ox * ox + oy * oy;
    if (d2 > 0) { if (d2 >= rad * rad) continue; const k = rad / Math.sqrt(d2); u.x = c.x + nx + ox * k; u.y = c.y + ny + oy * k; }
    else if (ex - Math.abs(dx) < ey - Math.abs(dy)) u.x = c.x + (dx < 0 ? -ex : ex);
    else u.y = c.y + (dy < 0 ? -ey : ey);
  }
};

describe("house lookup grid", () => {
  it("finds the same first house and pushes units the same as the plain loop", () => {
    let r = 1;
    const rnd = (n: number) => ((r = (r * 48271) % 2147483647) / 2147483647) * n;
    for (const seed of [1, 7, 42]) {
      const b = createRt(seed), city = b.city;
      for (const c of city) if (rnd(1) < 0.1) c.dead = true;
      for (let n = 0; n < 20000; n++) {
        const house = city[Math.floor(rnd(city.length))];
        const edge = n % 3 === 0; // some lines start or end exactly on a wall or a cell border
        const ax = edge ? house.x + house.hw : n % 2 ? rnd(b.w) : house.x + rnd(600) - 300, ay = rnd(b.ch);
        const bx = n % 5 === 0 ? ax : n % 2 ? rnd(b.w) : house.x + rnd(900) - 450, by = n % 7 === 0 ? ay : rnd(b.ch);
        const pad = [0, 0, 16, 45, 90][n % 5];
        let want: any = null, bt = 2;
        for (const c of city) { const t = enters(c, ax, ay, bx, by, pad); if (t < bt) { bt = t; want = c; } }
        expect(cityFirst(city, ax, ay, bx, by, pad)).toBe(want);
        expect(!!cityFirst(city, ax, ay, bx, by, pad, true)).toBe(!!want);
        const rad = 8 + rnd(50), u = { x: house.x + rnd(500) - 250, y: house.y + rnd(500) - 250 }, v = { ...u };
        push(city, v, rad); cityPush(city, u, rad);
        expect(u).toEqual(v);
      }
    }
  }, 60_000);
});

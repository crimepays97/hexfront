import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
// @ts-ignore plain JS modules
import { cleanMap } from "../public/map-data.js";
// @ts-ignore plain JS modules
import { mapCity } from "../public/map-town.js";
// @ts-ignore no type file
import { cityBlocked, cityFirst } from "../public/city.js";

// V846: a look or a shot (pad 0) only goes through the list of what is not low (city.js `sight`). Citadel has 1110 entries, 795 of them slopes and
// water, which never stop a look: the answer must be the one of a town that has no low entries at all, for every line.
const MAP = cleanMap(JSON.parse(readFileSync("public/maps/citadel.json", "utf8")));

describe("looks over Citadel skip what is low (V846)", () => {
  it("answers as a town without the low entries does, and a walking test still counts them", () => {
    const city = mapCity(MAP, MAP.w, MAP.h), high = city.filter((c: any) => !c.low);
    expect(city.length - high.length).toBeGreaterThan(500);
    let r = 7, stopped = 0, walked = 0;
    const rnd = (n: number) => ((r = (r * 48271) % 2147483647) / 2147483647) * n;
    for (const c of city) if (rnd(1) < 0.05) c.dead = true;
    for (let n = 0; n < 30000; n++) {
      const h = city[Math.floor(rnd(city.length))];
      const ax = n % 2 ? rnd(MAP.w) : h.x + rnd(800) - 400, ay = n % 2 ? rnd(MAP.h) : h.y + rnd(800) - 400;
      const bx = n % 5 === 0 ? ax : n % 3 ? ax + rnd(2400) - 1200 : rnd(MAP.w), by = n % 7 === 0 ? ay : n % 3 ? ay + rnd(2400) - 1200 : rnd(MAP.h);
      const want = cityFirst(high, ax, ay, bx, by, 0);
      expect(cityFirst(city, ax, ay, bx, by, 0)).toBe(want);
      expect(cityBlocked(city, ax, ay, bx, by)).toBe(!!want);
      if (want) stopped++;
      if (!want && cityBlocked(city, ax, ay, bx, by, 16)) walked++; // a man is stopped where a look is not: the low ones are still in the list for walking
    }
    expect(stopped).toBeGreaterThan(1000);
    expect(walked).toBeGreaterThan(100);
  }, 60_000);
});

// Fixed queries against the town paths (cityPath, cityWay, cityReach): the digest of the answers was taken from the code BEFORE the speed-up (V550, heap fields, Map A*),
// so a test that gets the same digest proves the faster fields and the typed A* find exactly the same ways. Pure: its own LCG, no clock, no Math.random.
import { createHash } from "node:crypto";
export function pathDigest(rt, city) {
  const b = rt.createRt(7, { city: true }), box = city.cityBox(b.city), h = createHash("sha1");
  let s = 99; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  let ways = 0, nulls = 0;
  for (let k = 0; k < 600; k++) {
    if (k === 300) { for (let q = 0; q < 8; q++) b.city[(q * 7) % b.city.length].dead = true; b.cityVer = (b.cityVer || 0) + 1; } // houses fall: every field is built again
    const ax = box.x0 - 100 + rnd() * (box.x1 - box.x0 + 200), ay = 150 + rnd() * (b.ch - 300), bx = box.x0 + rnd() * (box.x1 - box.x0), by = 150 + rnd() * (b.ch - 300), cls = k % 3, team = k % 2;
    const p = city.cityPath(b, cls, team, ax, ay, bx, by), w = city.cityWay(b, { x: ax, y: ay, team }, cls), r = city.cityReach(b, cls, team, ax, ay);
    if (p) ways++; else nulls++;
    h.update(JSON.stringify([p, w, r]));
  }
  return { digest: h.digest("hex").slice(0, 16), ways, nulls };
}

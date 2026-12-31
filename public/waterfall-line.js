// waterfall-line.js - the way of a waterfall down the slope of a map (no drawing: waterfall.js draws it).
import { heightAt } from './map-height.js';
import { CELL, keyOf } from './map-data.js';

const DROPS = [165, 60], LIFT = 14, STEP = 6, LONG = 900, OVER = 70; // how deep the first and the later falls are, how high the water lies over the ground; field units

/** The line of the water from its spring to the lake: [{ x, y, z, s (way so far), f (1 = falls) }]. null: it meets no water, or there is no slope. */
export function fallLine(map, f, item, level) {
  const a = (item.r * Math.PI) / 180, dx = -Math.sin(a), dy = Math.cos(a), out = [], wet = (x, y) => keyOf(Math.floor(x / CELL), Math.floor(y / CELL)) in map.layers.water;
  let z = heightAt(f, item.x, item.y) + LIFT + 10, falls = 0, down = false, s = 0, end = -1, speed = 0;
  for (let v = 0; v <= LONG; v += down ? 2 : STEP) {
    const x = item.x + dx * v, y = item.y + dy * v, was = z; if (end < 0 && wet(x, y)) end = v + OVER;
    const g = Math.max(heightAt(f, x, y) + (end < 0 ? LIFT : 1), level + 1); // over the lake it comes down to the water itself
    if (!down && z - g > (DROPS[falls] ?? DROPS[1]) || (!down && end >= 0 && z > level + 4)) { down = true; falls++; speed = 5; }
    if (down) { z -= speed; speed = Math.min(34, speed * 1.5); if (z <= g) { z = g; down = false; } } else z = Math.max(g, z - STEP * 0.1);
    if (out.length) s += Math.hypot(down ? 2 : STEP, z - was); out.push({ x, y, z, s, f: 0 });
    if (end >= 0 && v >= end && !down) break;
  }
  if (end < 0 || !falls) return null;
  for (let i = 0; i < out.length; i++) { const p = out[Math.max(0, i - 1)], q = out[Math.min(out.length - 1, i + 1)], run = Math.hypot(q.x - p.x, q.y - p.y) || 1; out[i].f = Math.min(1, Math.max(0, (p.z - q.z) / run - 0.25) / 1.6); }
  return out;
}

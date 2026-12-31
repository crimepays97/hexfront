// tug-field-map.js - the part of the "Tauziehen" field that needs no three.js: where the traps lie, what the picture reads out of the match and what
// stands and lies on the editor map round the lane. Looks only, nothing here touches the rules (tug-field.js draws the traps).
import { seeded } from './tug-look.js';
import { GROUNDS, groundStroke } from './map-ground.js';
import { FLOOD } from './tug-flood-data.js';

/** Where the traps of a side lie, measured from its end of the lane, and how far they reach to both sides. */
export const FIELD = { mine: { at: 3300, half: 185 }, dam: { at: 1100 } };
const TPS = 60;
export const LONG = FLOOD.frames / FLOOD.fps;
export const trapX = (at, team, w) => (team ? w - at : at);
export const minePhase = (s, tick) => (!s ? 'none' : tick < (s.ready ?? 0) ? 'spent' : 'armed');
/** phase of a dam and the seconds since it broke. */
export function damPhase(s, tick) {
  if (s === undefined) return { phase: 'none', t: 0 };
  if (!s?.at || tick < s.at) return { phase: 'shut', t: 0 };
  const t = (tick - s.at) / TPS;
  return { phase: t < LONG ? 'flood' : 'broken', t };
}

// ----- the map round the lane: more life on the ground and beside the lane -----
/** More of everything round the lane, as items and painted ground of the editor map. pad: where the lane lies in the map; lean: performance mode. */
export function dressMap(map, w, ch, pad, lean, damAt = FIELD.dam.at) {
  if (w <= 4000) return;
  const r = seeded(17), jit = (n) => Math.round((r() - 0.5) * n), pick = (l) => l[Math.floor(r() * l.length)];
  const dams = [0, 1].map((t) => trapX(damAt, t, w)), k = w / 8000; // the places below were set on a lane 8000 long
  // where the reservoirs stand, nothing of the village does
  map.items = map.items.filter((i) => !dams.some((d) => Math.abs(i.x - pad.x - d) < 330 && i.y - pad.top > -720 && i.y - pad.top < -20));
  if (lean) return;
  let n = 0;
  const add = (a, x, y, turn = jit(360)) => map.items.push({ a, x: Math.round(x + pad.x), y: Math.round(y + pad.top), r: turn, s: 4001 + n++ * 13 });
  const some = (list, x, y, count, spread) => { for (let i = 0; i < count; i++) add(pick(list), x + jit(spread), y + jit(spread * 0.6)); };
  // in front of the lane: low things close to it, so that nothing hides the fight
  for (const at of [1700, 3300, 4700, 6300].map((x) => x * k)) { add('sandbags', at + jit(120), ch + 190, jit(30)); some(['ammoBoxes', 'oilDrums', 'jerrycans', 'crate', 'barrel'], at + 150, ch + 220, 4, 150); }
  for (const at of [520, 2150 * k, 5850 * k, w - 520]) { add(pick(['carWreck', 'tyrePile']), at + jit(200), ch + 250 + jit(80)); some(['rocks', 'dryShrub', 'grass'], at, ch + 260, 3, 340); }
  // caravans rest, farmers keep their fields, a market stands before the middle
  for (const at of [w * 0.17, w * 0.83]) {
    add('camp', at, ch + 640); add('tarpShelter', at + 190, ch + 590); add('cart', at - 170, ch + 570); add('firePit', at + 40, ch + 520);
    some(['jars', 'sacks', 'baskets', 'crate'], at + 60, ch + 690, 6, 340); some(['datePalm', 'palm'], at - 330, ch + 760, 3, 220); some(['datePalm', 'palm'], at + 420, ch + 700, 2, 200);
  }
  for (const at of [w * 0.32, w * 0.68]) {
    add('cropField', at, ch + 760, 0); for (let i = -2; i <= 2; i++) add('woodFence', at + i * 90, ch + 520, 0);
    add('hayStack', at - 290, ch + 640); add('hayStack', at - 300, ch + 760); add('trough', at + 280, ch + 620, 90); add('well', at + 310, ch + 800);
    some(['grove', 'bush'], at - 460, ch + 880, 3, 200); some(['cypress'], at + 440, ch + 780, 3, 160);
  }
  for (let i = -2; i <= 2; i++) if (i) add('stall', w / 2 + i * 190, ch + 520 + Math.abs(i) * 40, 0);
  add('well', w / 2, ch + 700); add('rugStand', w / 2 - 230, ch + 690); add('rugStand', w / 2 + 250, ch + 660); add('pergola', w / 2, ch + 900, 0);
  some(['jars', 'sacks', 'baskets', 'barrel', 'crate'], w / 2, ch + 620, 10, 620);
  for (let x = -500; x < w + 500; x += 330) {
    some(['grove', 'datePalm', 'palm', 'bush', 'rocks'], x + 100, ch + 1010, 2, 220);
    if (r() < 0.6) add(pick(['boulders', 'agave', 'dryShrub', 'opuntia']), x + jit(200), ch + 420 + jit(120));
  }
  // behind the lane: a little square behind the middle and green between the houses
  add('obelisk', w / 2, -430, 0); add('palmBed', w / 2 - 190, -440, 0); add('palmBed', w / 2 + 190, -440, 0); add('archway', w / 2, -620, 0);
  for (let x = 420; x < w - 420; x += 280) {
    if (dams.some((d) => Math.abs(x - d) < 420) || Math.abs(x - w / 2) < 320) continue;
    some(['grass', 'bush', 'dryShrub', 'opuntia', 'rocks'], x, -470 + jit(120), 2, 200);
  }
  // life at the back doors of the village: stores, a little green
  for (let x = 760; x < w - 600; x += 640) {
    if (dams.some((d) => Math.abs(x - d) < 520) || Math.abs(x - w / 2) < 560) continue;
    some(['jars', 'baskets', 'sacks', 'barrel'], x + jit(160), -590, 3, 150); some(['grass', 'bush'], x + 170, -580, 3, 180);
  }
  // the ground itself, photographed: paving, gravel, earth and dry grass
  const id = (key) => GROUNDS.find((g) => g.key === key)?.id;
  const paint = (key, x, y, radius, strength = 1, hard = 0.6, x2 = x, y2 = y) => {
    const s = groundStroke(map, id(key), { radius, hard, strength }); s.to(x + pad.x, y + pad.top); if (x2 !== x || y2 !== y) s.to(x2 + pad.x, y2 + pad.top);
  };
  paint('flagstone', w / 2, ch / 2, 390, 1, 0.82);
  paint('flagstone', w / 2, -440, 250, 0.9, 0.7);
  for (const y of [-55, ch + 55]) paint('gravel', 300, y, 80, 0.85, 0.4, w - 300, y);
  for (const d of dams) paint('pebbles', d, 20, 150, 0.95, 0.5, d, ch - 20);
  // the lane itself: one calm bed of trodden sand, a little deeper in tone than the land round it
  paint('dune', 380, ch / 2, ch / 2 - 40, 0.55, 0.6, w - 380, ch / 2);
  for (let x = -300; x < w + 300; x += 240) {
    paint('dryGrass', x + jit(120), ch + 420 + jit(320), 90 + r() * 140, 0.8, 0.2);
    if (r() < 0.6) paint('dryGrass', x + jit(120), -300 + jit(260), 70 + r() * 100, 0.7, 0.2);
  }
  for (const at of [w * 0.32, w * 0.68]) paint('field', at, ch + 760, 300, 1, 0.7);
  paint('earth', -200, ch + 380, 75, 0.8, 0.3, w + 200, ch + 380);
}

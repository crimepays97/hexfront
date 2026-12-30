// tug-look.js - the pure part of the picture of "Tauziehen" (tug-scene.js): where the backdrop stands, how the fire trench is loaded, which scorch marks lie on the lane.
// Every measure follows from the length and the width of the lane (and of the trench), nothing here touches the rules.

/** The map of the scene is larger than the lane: the river and the far bank need cells of their own (water only lies in cells from 0 on). Margins in field units, in hundreds. */
export const PAD = { x: 1500, top: 3600, bottom: 1100 };
export const RIVER = { y: -1650, wave: 120, half: 250 }; // middle, how far it winds, half of its width (field y of the lane: negative is away from the camera)
export const riverY = (x) => RIVER.y + RIVER.wave * Math.sin(x / 900);
const HOUSE_END = 420; // the edges of the lane stay free this far from both ends: the houses and their workers stand there

export const seeded = (seed) => { let s = seed >>> 0; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; };

/** What stands near the lane, from the picture of the 2700 lane, stretched to any length: [asset, x (at 2700), y, storeys]. */
const NEAR = [['house21', 250, -330, 1], ['house11', 640, -390, 1], ['house22', 960, -440, 2], ['house32', 1450, -520, 1], ['house11', 1800, -330, 2], ['house21', 2150, -420, 1], ['house11', 2520, -300, 1]];
const NEAR_GREEN = [['palm', 470, -200], ['crateStack', 760, -150], ['datePalm', 1120, -210], ['dryShrub', 1260, -160], ['palm', 1620, -240], ['barrels', 1930, -170], ['datePalm', 2330, -220], ['palm', 140, -220], ['dryShrub', 2680, -180]];
const RUBBLE = ['sandbags', 'carWreck', 'tyrePile', 'barrels', 'debris', 'rocks', 'hedgehog', 'sandbags', 'ammoBoxes', 'oilDrums', 'debris', 'rocks', 'bush', 'dryShrub', 'agave'];

/** Everything that stands around a lane of length w and width ch: [asset, x, y, turn, storeys?], in the field units of the lane. trench: TUG.trench or nothing.
 * lean (performance mode): only the houses and a little rubble, no river banks, woods or garden things. */
export function backdrop(w, ch, trench, lean = false) {
  const out = [], r = seeded(7), pick = (list) => list[Math.floor(r() * list.length)], jit = (n) => Math.round((r() - 0.5) * n);
  const add = (a, x, y, turn = 0, fl) => out.push([a, Math.round(x), Math.round(y), turn, fl]);
  const k = w / 2700;
  for (const [a, x, y, fl] of NEAR) add(a, x * k, y, 0, fl);
  for (const [a, x, y] of NEAR_GREEN) add(a, x * k, y, jit(360));
  for (let x = 330; x < w - 200; x += 640) add(pick(['palm', 'dryShrub', 'jars', 'cart', 'sacks']), x + jit(160), -250 + jit(100), jit(360));
  // the village: houses with walls and gardens between them
  const homes = ['house11', 'house22', 'house21', 'house11', 'house32', 'house21'];
  for (let x = -700, i = 0; x <= w + 700; x += 520, i++) {
    add(homes[i % homes.length], x + jit(120), i % 2 ? -880 + jit(90) : -720 + jit(90), 0, 1 + (i % 3 === 1 ? 1 : 0));
    add('mudWall', x + 260 + jit(60), -640 + jit(80), r() < 0.5 ? 0 : 90);
    add(pick(['grove', 'datePalm', 'palm']), x + 250 + jit(120), -1000 + jit(160), jit(360));
    add(pick(['palm', 'tree', 'bush']), x + 90 + jit(200), -1130 + jit(80), jit(360));
    if (i % 3 === 2) add(pick(['well', 'camp', 'tarpShelter']), x + 250 + jit(80), -800, jit(360));
  }
  // both banks of the river, then the far bank: woods and rocks
  for (let x = -PAD.x + 150; x < w + PAD.x - 100; x += 230) {
    for (const s of [-1, 1]) if (r() < 0.75) add(pick(['palm', 'datePalm', 'bush', 'grass', 'dryShrub', 'rocks']), x + jit(150), riverY(x) + s * (RIVER.half + 90 + r() * 80), jit(360));
    for (let y = -2250; y >= -3200; y -= 330) if (r() < 0.72) add(pick(['grove', 'grove', 'acacia', 'palm', 'datePalm', 'rocks', 'rocks', 'bigTree']), x + jit(200), y + jit(200), jit(360));
  }
  // beyond both ends of the lane
  for (const side of [-1, 1]) for (let y = -450; y <= ch + 600; y += 230) for (let d = 330; d < PAD.x - 100; d += 330) if (r() < 0.45) add(pick(['grove', 'palm', 'datePalm', 'dryShrub', 'rocks', 'agave']), (side < 0 ? -d : w + d) + jit(180), y + jit(160), jit(360));
  // in front of the lane: low things, then a looser second row
  for (let x = -600; x < w + 600; x += 260) {
    add(pick(['rocks', 'bush', 'dryShrub', 'agave', 'grass']), x + jit(160), ch + 330 + jit(200), jit(360));
    if (r() < 0.4) add(pick(['palm', 'bush', 'rocks']), x + jit(200), ch + 640 + jit(160), jit(360));
  }
  // the edges of the lane: what a fight leaves behind. The lane itself stays clear, and so do the tanks of the trench
  const tank = (x) => !!trench && trench.x.some((t) => Math.abs(x - t) < trench.half + 40);
  for (let x = HOUSE_END; x <= w - HOUSE_END; x += 150) {
    const back = x + jit(80), front = x + jit(80);
    if (!tank(back) && r() < 0.8) add(pick(RUBBLE), back, -40 - r() * 70, jit(360));
    if (r() < 0.8) add(pick(RUBBLE), front, ch + 40 + r() * 90, jit(360));
  }
  const clear = out.filter(([a, x, y]) => a.startsWith('house') || !(y < 0 && y > -330 && tank(x))); // room for the tanks behind the lane
  if (!lean) return clear;
  let n = 0;
  return clear.filter(([a, , y]) => a.startsWith('house') || ((y > ch || (y < 0 && y > -130)) && n++ % 4 === 0));
}

/** The water cells of the river in the grid of the large map (cell = 100): [column, row] pairs. */
export function riverCells(w, cell = 100) {
  const out = [];
  for (let c = 0; c < (w + 2 * PAD.x) / cell; c++) {
    const mid = riverY((c + 0.5) * cell - PAD.x) + PAD.top;
    for (let r = Math.floor((mid - RIVER.half) / cell); r < Math.ceil((mid + RIVER.half) / cell); r++) out.push([c, r]);
  }
  return out;
}

/** Marks on the lane itself, few and away from the house ends: craters [x, y, size] and pebbles [x, y, radius, turn]. */
export function laneMarks(w, ch) {
  const r = seeded(31), at = () => HOUSE_END + 80 + r() * (w - 2 * HOUSE_END - 160);
  const n = Math.round(w / 420);
  const craters = Array.from({ length: n }, (_, i) => [Math.round(HOUSE_END + 100 + ((i + 0.2 + r() * 0.6) / n) * (w - 2 * HOUSE_END - 200)), Math.round(150 + r() * (ch - 300)), Math.round(130 + r() * 90)]);
  const pebbles = Array.from({ length: Math.round(w / 22) }, () => [Math.round(at()), Math.round(110 + r() * (ch - 220)), Math.round(3 + r() * r() * 6), r() * 6.3]);
  return { craters, pebbles };
}

/** The state of one fire trench: 'burn', 'load' or 'ready', and how full it is (0..1). s: b.tug.trench[team]; none: ready. */
export function trenchPhase(s, tick, rules, out = {}) {
  out.phase = 'ready'; out.fill = 1;
  if (!s) return out;
  if (tick < s.until) out.phase = 'burn';
  else if (tick < s.ready) {
    const long = s.ready <= (rules?.first ?? 0) ? rules.first : rules?.cool ?? s.ready;
    out.phase = 'load'; out.fill = Math.max(0, Math.min(1, 1 - (s.ready - tick) / long));
  }
  return out;
}

/** Scorch marks where units fell, at most `max`, the oldest goes first; each fades out over `life` ticks. */
export function createScorches(max = 40, life = 45 * 60) {
  const list = [];
  let seen = new Set(), still = new Set(); // swapped after every reading: nothing is made anew for a picture without a new dead
  return {
    /** Reads the dead of the match. Returns true when the list changed. */
    read(b) {
      let changed = false;
      still.clear();
      for (const u of b.units) {
        if (!u.dead || u.born === undefined) continue;
        still.add(u.id);
        if (seen.has(u.id)) continue;
        const h = Math.abs(Math.sin(u.id * 12.9898) * 43758.5453) % 1;
        list.push({ x: u.x, y: u.y, size: 90 + Math.round(h * 80), turn: h * 6.3, tick: u.deadAt ?? b.tick });
        changed = true;
      }
      const last = seen; seen = still; still = last; // the rules drop their dead after a while: nothing piles up here either
      let n = 0;
      for (const m of list) if (b.tick - m.tick < life) list[n++] = m;
      if (n > max) { list.copyWithin(0, n - max, n); n = max; }
      if (n !== list.length) { list.length = n; changed = true; }
      return changed;
    },
    get list() { return list; },
    /** 1 fresh, 0 gone. */
    strength: (m, tick) => Math.max(0, Math.min(1, (1 - (tick - m.tick) / life) * 1.6)),
  };
}

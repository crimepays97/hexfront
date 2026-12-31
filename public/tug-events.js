// tug-events.js - the event of a match of "Tauziehen" (new rules, b.tug.v2): one of ten, drawn from the seed of the match, the same for both sides.
// Pure data and small helpers, no imports: the rules (tug.js, tug-keep.js, sim.js), the room (game-room.ts) and the drawing (tug-draw.js) read it.

/** What an event changes. range / speed / hp / blast / pay: factors; rate: factor on every pause between shots; takt: ticks between two deliveries. */
export const TUG_EVENTS = {
  fog: { range: 0.5 },
  tanks: { tankPrice: 0.5 },
  nofly: { noAir: true },
  gold: { pay: 2 },
  march: { speed: 1.7 },
  supply: { takt: 10 * 60 },
  tough: { hp: 1.8 },
  uprising: { infPrice: 0.5 },
  boom: { blast: 2 },
  rapid: { rate: 0.65 },
};
export const EVENT_IDS = Object.keys(TUG_EVENTS);
/** The cards that count as tanks (Panzertag). */
export const TANK_CARDS = ['kol', 'zar', 'shm', 'plz', 'mini', 'lob', 'mas', 'apc', 'btr', 'pkr'];
/** How long the drawing takes: the reel, then the card with its countdown. The match starts after both. */
export const TUG_DRAW = { roll: 3500, show: 5000 };
export const TUG_DRAW_MS = TUG_DRAW.roll + TUG_DRAW.show;

export const EVENT_WORDS = {
  de: {
    fog: ['Nebelbank', 'Alle schießen nur halb so weit.'],
    tanks: ['Panzertag', 'Panzer kosten nur die Hälfte.'],
    nofly: ['Flugverbot', 'Keine Hubschrauber in dieser Partie.'],
    gold: ['Goldrausch', 'Doppeltes Geld für beide.'],
    march: ['Eilmarsch', 'Alle Einheiten sind viel schneller.'],
    supply: ['Blitznachschub', 'Lieferung schon alle 10 Sekunden.'],
    tough: ['Harte Kerle', 'Alle Einheiten haben viel mehr Leben.'],
    uprising: ['Volksaufstand', 'Infanterie zum halben Preis.'],
    boom: ['Dicke Luft', 'Explosionen sind doppelt so groß.'],
    rapid: ['Dauerfeuer', 'Alle schießen viel schneller.'],
  },
  en: {
    fog: ['Fog bank', 'Everyone shoots only half as far.'],
    tanks: ['Tank day', 'Tanks cost half.'],
    nofly: ['No-fly zone', 'No helicopters this match.'],
    gold: ['Gold rush', 'Double money for both.'],
    march: ['Forced march', 'All units move much faster.'],
    supply: ['Rapid supply', 'A delivery every 10 seconds.'],
    tough: ['Tough guys', 'All units have far more health.'],
    uprising: ['Uprising', 'Infantry at half price.'],
    boom: ['Thick air', 'Explosions are twice as big.'],
    rapid: ['Rapid fire', 'Everyone shoots much faster.'],
  },
};

/** The event of a match: from its seed alone, so both browsers draw the same; no dice of the match are used. */
export function eventOf(seed) {
  let t = (seed ^ 0x3c6ef372) >>> 0;
  t = Math.imul(t ^ (t >>> 16), 0x45d9f3b);
  t = Math.imul(t ^ (t >>> 16), 0x45d9f3b);
  return EVENT_IDS[((t ^ (t >>> 16)) >>> 0) % EVENT_IDS.length];
}
const NONE = {};
/** What the event of this match changes; nothing without one. */
export const eventRules = (b) => TUG_EVENTS[b.tug?.event] ?? NONE;

function changed(d, e) {
  const out = { ...d }, k = e.blast;
  if (e.range && d.r > 0 && !d.support && !d.bike && !d.blade && !d.boom) out.r = d.r * e.range; // shooting only: heal radius and the biker's blade stay
  if (e.speed && d.s) out.s = d.s * e.speed;
  if (e.rate) {
    if (d.cd) out.cd = d.cd * e.rate;
    if (d.gap) out.gap = d.gap * e.rate;
    if (d.rockets) out.rockets = { ...d.rockets, gap: d.rockets.gap * e.rate, load: d.rockets.load * e.rate };
    if (d.pods) out.pods = { ...d.pods, gap: d.pods.gap * e.rate, cd: d.pods.cd * e.rate };
  }
  if (k) {
    for (const f of ['blast', 'core', 'spl', 'sp', 'burst']) if (d[f]) out[f] = d[f] * k;
    for (const f of ['rockets', 'pods', 'scud']) if (d[f]?.splash) out[f] = { ...(out[f] ?? d[f]), splash: d[f].splash * k, ...(d[f].inner ? { inner: d[f].inner * k } : {}) };
  }
  return out;
}
const cache = new WeakMap();
/** The numbers of a unit under the event. Always the same object for the same unit: the caches in sim.js hang on it. */
export function eventStats(d, id) {
  const e = TUG_EVENTS[id];
  if (!e || !(e.range || e.speed || e.rate || e.blast)) return d;
  let m = cache.get(d);
  if (!m) cache.set(d, (m = new Map()));
  let out = m.get(id);
  if (!out) m.set(id, (out = changed(d, e)));
  return out;
}

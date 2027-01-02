// Houses as the objective (Ben 17.12.2026, docs/packages/haeuser-flaggen.md). Pure rules, shared by server, browsers and tests.
// Every house (not the market stalls) has an area round it (HOUSE.zone from the wall). A side that stands alone in it for HOUSE.secs seconds takes the house;
// its flag turns to the team colour. A house that has fallen in stays an objective (the flag then stands on the heap). Each house held pays HOUSE.pts per second times its value (small 1, large 2, industry 3);
// more than 50 % of the houses: +10 % points, more than 80 %: +20 % (not in the new "Classic", b.alt: always factor 1). The side with more houses gets the income bonus.
// Fog: who holds a house is known to a side only while it sees the house (or after it was last seen); `kn` keeps what each side last saw.
import { BOSS, DT, UNITS, WEAPONS, hurt, simUnit, revealRadius, seesAll, statsFor, sightOf, dcos, dsin, datan2 } from "./sim.js";
import { boxesOf, fogReach, houseTop } from "./city.js";
import { gaps, nearest, houseDist } from "./tilt.js";
import { postEyes } from "./outpost.js";
import { TIER } from "./rt-cards.js";
import { REKGUN } from "./rek.js";
import { houseTaken } from "./house-up.js";
import { recAt } from "./recruit-house.js";
import { own, playersOf } from "./estate.js";
import { pointsMult } from "./probe.js";
import { sitPay, sitSight, sitTake, sitTrap } from "./situation.js";
import { areaIn, areaSpot, areaSpots } from "./take-area.js";

/** The numbers (kept here, not in RT, so that houses.js does not import rt.js: sim.js imports this file). */
export const HOUSE = {
  pts: 0.05, // points per second for each house a side holds, paid out in one piece every `every` seconds (Ben 17.12.2026: with the 20 s ticker)
  every: 20, // seconds between two payouts (the ticker under the houses row)
  bonus: [[0.8, 1.2], [0.5, 1.1]], // holding more than this share of the houses multiplies the points (Ben 17.12.2026)
  secs: 3, // seconds a side has to stand alone in the area of a house to take it
  zone: 90, // the area round a house, measured from its wall
  value: { bigFl: 3, big: 2, industry: 3 }, // what a house pays (Ben 30.12.2026): small 1, large (from bigFl storeys, or the inner town) 2, industry 3
  goal: { per: 40, step: 500 }, // the target of a match: the values of all houses on the field times `per`, rounded to `step` (Ben 30.12.2026)
  targetDuo: 5000, // two against two (Bene 22.12.2026, V587)
  target: 4000, // the first side to this many points wins (Ben 17.12.2026, vorher 5000)
  targetAlt: 10000, // the new "Classic" (Bene 27.12.2026, before 4000)
  through: [0, 10, 30, 60, 100], // points for a ground unit that gets through to the enemy base, by tier (the unit is used up)
};

/** Buildings of the map editor that count as industry (map-assets.js); the official maps say it by `zone`. */
const INDUSTRY = new Set(['sawHall', 'factory', 'foundry', 'logistics']);
/** What one building pays, a small house 1. */
export const houseValue = (city, c) => c.pts ?? (c.zone === 'industry' || INDUSTRY.has(city.$map?.items?.[c.item]?.a) ? HOUSE.value.industry
  : c.zone === 'city' || c.zone === 'special' || c.fl >= HOUSE.value.bigFl ? HOUSE.value.big : 1); // pts: a map says it itself (maps/vostokgorod.js: a house people lived in pays 1 whatever its height)
/** A map can give its buildings their own time to take (`secs` of a house, seconds): h.need, which is read before HOUSE.secs. Once, when the match is made. */
export function houseSecs(h, city) {
  const need = h.mem.map((l) => { const s = l.map((i) => city[i].secs).filter((v) => v > 0); return s.length ? Math.max(...s) : null; });
  if (need.some((v) => v !== null)) h.need = need;
}
/** Seconds the other side has to stand alone at house k now: its own time (h.need) or the usual one, and longer while its holder has the citadel (boons.js guard). Every rule and every display asks here. */
export const takeSecs = (b, k) => (b.hz.need?.[k] ?? HOUSE.secs) + (b.boon?.[b.hz.own[k]]?.guard ?? 0);
/** The target of a match on these houses (`h`: what makeHouses returns). */
export const houseTarget = (h) => Math.max(HOUSE.goal.step, Math.round((h.val.reduce((a, v) => a + v, 0) * HOUSE.goal.per) / HOUSE.goal.step) * HOUSE.goal.step);

/** Points that win this match (`b.goal` from the houses; the fixed numbers only for a match without houses). */
export const goalOf = (b) => b?.goal ?? (b?.duo ? HOUSE.targetDuo : b?.alt ? HOUSE.targetAlt : HOUSE.target);

/** Houses that men cannot walk between (the gap is narrower than a man plus the room he keeps from walls, 2 x PADS[0] in city.js) form one complex, like one plot (Ben 17.12.2026):
 *  it is taken once and pays once, however many buildings it has or how many of them fall. Returns { mem: [[city index, ...]], main: [city index of the biggest building] } (stalls left out). */
export const JOIN_GAP = 36;
export function houseComplexes(city) {
  if (city.$cx && city.$cxN === city.length) return city.$cx;
  const ids = [];
  city.forEach((c, i) => { if (!c.stall) ids.push(i); });
  const up = ids.map((_, i) => i), root = (i) => (up[i] === i ? i : (up[i] = root(up[i])));
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) if (houseDist(city[ids[i]], city[ids[j]]) < JOIN_GAP) up[root(i)] = root(j);
  const groups = new Map();
  ids.forEach((id, i) => { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(id); });
  const mem = [...groups.values()], main = mem.map((m) => m.reduce((best, id) => (city[id].hw * city[id].hh > city[best].hw * city[best].hh ? id : best), m[0]));
  city.$cx = { mem, main }; city.$cxN = city.length;
  return city.$cx;
}

/** The complexes of a town: `ids` are the main buildings (indexes into the city), `mem` all buildings of each complex; parallel lists hold the owner (-1 nobody), the side that is taking it, the seconds taken so far and what each side last saw. */
export function makeHouses(city, players = 2) {
  const list = city ?? [], cx = list.length ? houseComplexes(list) : { mem: [], main: [] };
  const ids = cx.main, mem = cx.mem, n = ids.length, fill = (v) => new Array(n).fill(v);
  const bb = mem.map((m) => [Math.min(...m.map((i) => list[i].x - list[i].hw)), Math.max(...m.map((i) => list[i].x + list[i].hw)), Math.min(...m.map((i) => list[i].y - list[i].hh)), Math.max(...m.map((i) => list[i].y + list[i].hh))]);
  // ar: the areas the map shapes itself (take-area.js), one for a complex or null; an area without room for a man does not count
  const free = freeIn(list), ar = mem.map((m) => { for (const i of m) if (list[i].area) return areaSpots(list[i].area, free).list.length ? list[i].area : null; return null; });
  return { boss: new Array(players).fill(null), inside: new Array(players).fill(null), ids, mem, bb, val: mem.map((m) => Math.max(...m.map((i) => houseValue(list, list[i])))), own: fill(-1), ct: fill(-1), cs: fill(0), n: [0, 0], v: [0, 0], mult: [1, 1], kn: [fill(-1), fill(-1)], ...(ar.some(Boolean) ? { ar } : {}) };
}
/** Distance from a point to the nearest wall of a complex. */
const gapK = (b, k, x, y) => { let d = 1e9; for (const i of b.hz.mem[k]) { const g = gap(b.city[i], x, y); if (g < d) d = g; } return d; };

export const houseGap = gapK; // for conquer.js
/** Can a man stand at this place of the town? Not in a wall or in water, and not right at one (a steep slope stops only vehicles). */
const freeIn = (city) => (x, y) => { for (const c of city) if (!c.steep && gap(c, x, y) < 26) return false; return true; };
const FREE = new WeakMap(); // city -> its freeIn (the areas keep their places beside themselves, take-area.js)
const freeOf = (b) => { let f = FREE.get(b.city); if (!f) FREE.set(b.city, (f = freeIn(b.city))); return f; };
/** Is the point in the area in which house k is taken? Round its walls (HOUSE.zone), or the area its map shapes. */
export const houseIn = (b, k, x, y) => { const ar = b.hz.ar?.[k]; return ar ? areaIn(ar, x, y) : gapK(b, k, x, y) <= HOUSE.zone; };
/** The area of house k as its map shapes it, or null (for the picture and conquer.js). */
export const houseArea = (b, k) => b.hz?.ar?.[k] ?? null;
/** Where a unit stands at a house whose area the map shapes: the free place in it nearest to the unit; it is there once it stands inside. null: the house has its usual area. to: sim.js walks to that very point. */
function areaStand(b, k, u) {
  const ar = b.hz.ar?.[k]; if (!ar) return null;
  const free = freeOf(b), s = areaSpot(ar, free, u.x, u.y, u.id); if (!s) return null;
  return { k, x: s[0], y: s[1], hold: areaIn(ar, u.x, u.y, areaSpots(ar, free).hold), to: 1 };
}
/** The point to walk to for a unit in the area of house k while enemies are in it as well, whom it does not see through the walls; null when none is there. */
export const houseHunt = (b, u, k) => (b.hz.cm?.[k] && taker(u) && foeAtHouse(b, u, k) ? circleGoal(b, u, k) : null);

/** A unit that can take houses: a living ground unit with a tier (not aircraft, emplacements, empty vehicles, the dead, those used up at the enemy base, or a vehicle still being built). */
export const taker = (u) => u.tac !== 2 && u.tac !== 7 /* it runs away */ && !u.dead && !u.home && !u.empty && !(u.cons > 0) && !UNITS[u.t].air && !UNITS[u.t].bld && !UNITS[u.t].immobile && (TIER[u.w || u.t] ?? (u.t === "sol" ? 1 : 0)) > 0;
/** Distance from a point to the wall of a house (0 inside). */
const gap = (c, x, y) => { const [dx, dy] = gaps(c, x, y); return Math.sqrt(dx * dx + dy * dy); };
const STEP = 6; // the taking is calculated every 6 ticks (0.1 s)

/** One tick of the house rules: taking (every STEP ticks), points of this tick, the income bonus. */
export function houseStep(b, ev) {
  const h = b.hz;
  if (!h || !h.ids.length) return;
  const city = b.city, n = h.ids.length, zone = HOUSE.zone;
  if (b.tick % STEP === 0) bossStep(b);
  if (b.tick % STEP === 0) {
    const dt = STEP * DT, cnt = [new Array(n).fill(0), new Array(n).fill(0)];
    for (const u of b.units) {
      if (!taker(u)) continue;
      const gb = u.esc !== undefined ? bossOf(b, u) : undefined; // a guard is bound to the hideout of his boss (Bene 19.12.2026): he takes no other house, he only guards
      for (let k = 0; k < n; k++) {
        if (gb && gb.bk !== k) continue;
        const ar = h.ar?.[k]; if (ar) { if (areaIn(ar, u.x, u.y)) cnt[u.team][k]++; continue; } // the map shapes this area itself
        const bb = h.bb[k];
        if (u.x < bb[0] - zone || u.x > bb[1] + zone || u.y < bb[2] - zone || u.y > bb[3] + zone) continue;
        if (gapK(b, k, u.x, u.y) <= zone) cnt[u.team][k]++;
      }
    }
    for (let k = 0; k < n; k++) {
      const a = cnt[0][k], e = cnt[1][k];
      h.cm ??= [];
      h.cm[k] = a > 0 && e > 0; // contested: both sides stand in the area (the units there go for each other, see `foeAtHouse`)
      if (a && e) continue; // contested: nothing moves
      if (!a && !e) { if (h.cs[k] > 0) { h.cs[k] = Math.max(0, h.cs[k] - dt * 0.5); if (!h.cs[k]) h.ct[k] = -1; } continue; } // nobody there: the progress fades slowly
      const t = a ? 0 : 1;
      if (h.own[k] === t) { h.cs[k] = 0; h.ct[k] = -1; continue; }
      if ((h.inside && h.inside.some((ins) => ins?.k === k)) || recAt(b, k)) { h.cs[k] = 0; h.ct[k] = -1; continue; } // the Cartel boss sits inside (Bene 19.12.2026): the house can only be destroyed, not taken
      if (h.ct[k] !== t) { h.ct[k] = t; h.cs[k] = 0; }
      h.cs[k] += dt;
      const need = takeSecs(b, k); // a building with a time of its own (plaza.js), the garrison of the citadel. // Hausbesitzer-Pakt: 4.5 s against its owner, 2 s for him
      if (h.cs[k] >= need - 1e-6) {
        const was = h.own[k], boom = was === 1 - t ? sitTrap(b, was) : 0;
        if (boom) { // situation card "Sprengfalle": the house blows up under who takes it and belongs to nobody
          h.own[k] = h.ct[k] = h.kn[0][k] = h.kn[1][k] = -1; h.cs[k] = 0; knMoved(h);
          const c = city[h.ids[k]];
          for (const u of b.units) if (u.team === t && !u.dead && !u.home && !UNITS[u.t].air && houseIn(b, k, u.x, u.y)) { hurt(b, u, boom, "trap" + was); u.lh = { x: c.x, y: c.y }; }
          ev.push({ k: "gunhit", x: c.x, y: c.y, gun: 1, team: was });
          continue;
        }
        h.own[k] = t; h.ct[k] = -1; h.cs[k] = 0; h.kn[t][k] = t; knMoved(h);
        houseTaken(b, k, t);
        const c = city[h.ids[k]];
        b.town[t] += sitTake(b, t); // situation card "Zwangsräumung"
        ev.push({ k: "take", team: t, house: h.ids[k], x: c.x, y: c.y });
      }
    }
    h.n = [0, 0]; h.v = [0, 0]; // houses held, and what they are worth
    for (let k = 0; k < n; k++) if (h.own[k] >= 0) { h.n[h.own[k]]++; h.v[h.own[k]] += h.val?.[k] ?? 1; }
    h.mult = b.alt ? [1, 1] /* the new "Classic": no extra points for holding many houses (Bene 01.01.2027) */ : [0, 1].map((t) => { const s = h.n[t] / n; for (const [th, m] of HOUSE.bonus) if (s > th) return m; return 1; });
    if (!b.plaza) { // Classic Alternativ: the square decides the income bonus instead (plaza.js)
    b.holder = h.n[0] > h.n[1] ? 0 : h.n[1] > h.n[0] ? 1 : null;
    b.bonusOf = b.alt ? [false, false] : [b.holder === 0, b.holder === 1]; // the new "Classic" asks halfOf instead
    }
  }
  if (b.tick > 0 && b.tick % Math.round(HOUSE.every / DT) === 0) for (const t of [0, 1]) b.town[t] += (h.v ?? h.n)[t] * HOUSE.pts * HOUSE.every * h.mult[t] * pointsMult(b, b.tick - 1) * sitPay(b) /* the 20 s that end now */; // the ticker pays: 2 points a house at 0.1 per second
}

/** The new "Classic": does this side hold more than half of all houses? Then it gets the income bonus RT.bonus, on top of what the square gives (Bene 01.01.2027; incomeMore in rt.js). */
export const halfOf = (b, side) => !!b.alt && (b.hz?.n?.[side] ?? 0) > (b.hz?.ids.length ?? 0) / 2;

/** What each side knows of the owners of the houses: updated while it sees the house (its own half of the field is always seen; a GNSS licence shows everything). */
export function houseKnow(b) {
  const h = b.hz;
  if (!h || !h.ids.length || b.tick % 15 !== 0) return;
  const reach = (b.fogD ??= fogReach(b.city ?? [], b.w));
  for (const t of [0, 1]) {
    const eyes = seesAll(b, t) ? null : b.units.filter((u) => u.team === t && !u.dead && !u.home && u.t !== "mgx").map((u) => ({ x: u.x, y: u.y, r: 0.8 * revealRadius(u, b.city, sitSight(b, t), b.alt) })).concat(postEyes(b, t, sitSight(b, t)));
    const s = t === 0 ? 1 : -1;
    for (let k = 0; k < h.ids.length; k++) {
      const c = b.city[h.ids[k]];
      if (h.own[k] === t) { if (h.kn[t][k] !== t) { h.kn[t][k] = t; knMoved(h); } continue; }
      if (!eyes || (c.x - b.w / 2) * s + reach <= 80 || eyes.some((e) => gapK(b, k, e.x, e.y) <= e.r)) { if (h.kn[t][k] !== h.own[k]) { h.kn[t][k] = h.own[k]; knMoved(h); } }
    }
  }
}

/** The house a unit heads for: the nearest one that its side does not know as its own (houses behind it count less), with a little spread by unit id so a group does not pile up on one.
 *  Returns { k, x, y, hold } (the point to walk to; `hold` once it stands in the area), or null when it knows no house to take (then it marches on to the enemy base). */
/** How far from a unit a house may be for it to head there (Ben 17.12.2026: only houses in its range, so nobody crosses the field sideways; houses out of reach are ignored and the unit marches on to the enemy end). */
export const houseReach = (b, u) => sightOf(u, statsFor(b, u)); // Ben 18.12.2026: a house is a goal only inside the unit's sight (range + 400, aircraft + 800), the same sight it sees enemies with; houses do not hide each other

const XCLAIM = new WeakMap(); // per state: { tick, m: Map(team * 10000 + house -> racketeers that hold it) }
function xclaims(b) {
  let c = XCLAIM.get(b);
  if (!c || c.tick !== b.tick) {
    c = { tick: b.tick, m: new Map() };
    for (const o of b.units) if (o.xk !== undefined && !o.dead && !o.home && WEAPONS[o.w]?.extort) { const q = o.team * 10000 + o.xk; c.m.set(q, (c.m.get(q) || 0) + 1); }
    XCLAIM.set(b, c);
  }
  return c.m;
}
/** The racketeer's goal: the nearest house his side holds that no other racketeer of his side has taken (one man to a house). He stands in its zone and `extortPay` pays him. */
export function extortGoal(b, u) {
  const h = b.hz;
  if (!h || !h.ids.length || !taker(u)) return null;
  // which houses the racketeers of each side hold: counted once per tick for all racketeers (a pass over the units for every racketeer cost racketeers x units each tick, V535)
  const cl = xclaims(b), key = (k) => u.team * 10000 + k;
  const claimed = (k) => (cl.get(key(k)) || 0) - (u.xk === k ? 1 : 0) > 0;
  const drop = () => { const q = key(u.xk); cl.set(q, (cl.get(q) || 1) - 1); u.xk = undefined; };
  if (u.xk !== undefined && (h.own[u.xk] !== u.team || claimed(u.xk))) drop(); // lost the house, or another man was there first
  if (u.xk === undefined) {
    let best = -1, bc = 1e9;
    for (let k = 0; k < h.ids.length; k++) {
      if (h.own[k] !== u.team || claimed(k)) continue;
      const g = gapK(b, k, u.x, u.y);
      if (g < bc) { bc = g; best = k; }
    }
    if (best < 0) return null;
    u.xk = best; cl.set(key(best), (cl.get(key(best)) || 0) + 1);
  }
  { const s = areaStand(b, u.xk, u); if (s) return s; } // the map shapes its area: a place in it
  let c = b.city[h.ids[u.xk]], cd = 1e9;
  for (const i of h.mem[u.xk]) { const m = b.city[i], d = gap(m, u.x, u.y); if (d < cd) { cd = d; c = m; } }
  const [nx, ny] = nearest(c, u.x, u.y);
  let dx = u.x - nx, dy = u.y - ny, d = Math.sqrt(dx * dx + dy * dy);
  if (d < 1) { dx = u.team === 0 ? -1 : 1; dy = 0; d = 1; }
  return { k: u.xk, x: nx + (dx / d) * 50, y: ny + (dy / d) * 50, hold: d <= HOUSE.zone - 15 };
}
/** Money of the racketeers standing in the zone of a house their side holds: `rate` per second, booked in the 0.2 s pay step. */
/** Is this racketeer collecting right now (at a house his side holds, in its zone)? */
const collecting = (b, u) => u.xk !== undefined && !u.dead && !u.home && WEAPONS[u.w]?.extort && b.hz.own[u.xk] === u.team && houseIn(b, u.xk, u.x, u.y);
/** What the racketeers of a team bring in per second at this moment: it is part of the income (`rate` in rt.js), so that the display and the booking agree. */
export function extortRate(b, team, rate) {
  const h = b.hz;
  if (!h || !h.ids.length) return 0;
  let n = 0;
  for (const u of b.units) if (own(u) === team && collecting(b, u)) n++;
  return n * rate;
}
/** The racketeers' take is booked with the income (`rate`, every second); here only the +N over their heads, every 5 s as the sum of those 5 s (Bene 18.12.2026). */
const EXT_SHOW = 4; // seconds per +N
export function extortPay(b, dt, rate, ev) {
  const h = b.hz;
  if (!h || !h.ids.length) return;
  for (const u of b.units) {
    if (!collecting(b, u)) continue;
    const rt = typeof rate === "function" ? rate(own(u)) : rate;
    u.xp = (u.xp ?? 0) + rt * dt;
    if (ev && u.xp >= rt * EXT_SHOW - 1e-6) { ev.push({ k: "bounty", team: u.team, own: u.own, id: u.id, x: u.x, y: u.y, air: 0, amount: Math.round(u.xp) }); u.xp = 0; } // the +N over his head, every 5 s
  }
}
/** Is the Cartel boss of this team moved in (alive, in his house, the house still his)? Income and rate of fire read this. */
export const bossIn = (b, team) => !!b.hz?.boss?.[team];
/** The buildings that carry a boss's hideout (with their wings), or null. */
export function bossHomes(b) {
  let out = null;
  for (const s of b.hz?.inside ?? []) if (s) for (const i of b.hz.mem[s.k]) for (const c of boxesOf(b, b.city[i])) (out ??= new Set()).add(c);
  return out;
}
const SITE = new WeakMap(); // the lines of bossSite, by the list of the complexes' boxes: it never changes in a match
/** What the boss's bonuses count in house k for this side (new Classic, Bene 01.01.2027): BOSS.site by thirds of the houses in the own half, counted from the own end; beyond the middle as at the front.
 *  Thirds of the houses, not of the ground: the towns begin at a different depth on every map. */
export function bossSite(b, side, k) {
  const h = b.hz, bb = h?.bb?.[k];
  if (!b.alt || !bb) return 1;
  const depth = (q, s) => (s === 0 ? (q[0] + q[1]) / 2 : b.w - (q[0] + q[1]) / 2);
  let l = SITE.get(h.bb);
  if (!l) {
    l = [0, 1].map((s) => { const d = h.bb.map((q) => depth(q, s)).filter((v) => v <= b.w / 2).sort((a, z) => a - z); return [d[Math.ceil(d.length / 3)] ?? 0, d[Math.ceil((2 * d.length) / 3)] ?? 0]; });
    SITE.set(h.bb, l);
  }
  const d = depth(bb, side), [mid, front] = l[side];
  return BOSS.site[d >= front ? 2 : d >= mid ? 1 : 0];
}
/** What the bonuses of a player's boss count where he sits now. */
export const bossGain = (b, team) => bossSite(b, team & 1, b.hz?.boss?.[team]?.k);
/** The boss's hideout (Bene 19.12.2026): from the moment he steps into his house he is no longer a unit on the field; the house carries the hideout `bun` (2000 HP) in his place.
 *  He lives while the hideout stands and dies with it (or when the house falls); his guards and his SUV have nothing to do with it. */
export function enterBoss(b, u, k) {
  const h = b.hz, bb = h.bb[k], team = u.team, pl = own(u);
  let top = 0;
  for (const i of h.mem[k]) top = Math.max(top, houseTop(b.city[i]));
  b.units = b.units.filter((o) => o !== u);
  const sh = simUnit(b, { id: b.nid++, t: "bun", team, own: u.own, x: (bb[0] + bb[1]) / 2, y: (bb[2] + bb[3]) / 2, a: team === 0 ? 0 : Math.PI }, 0);
  sh.rz = top;
  if (u.w !== "bos") sh.vfac = b.factions[pl]; // whose look it has (vip.js)
  if (h.mem[k].some((i) => b.city[i]?.up?.pool)) sh.pool = 1; // the pool belongs to the house: a hideout that moves in here later has it too
  b.units.push(sh);
  u.x = sh.x; u.y = sh.y; u.bk = k; u.bin = 1;
  h.inside[pl] = { k, u, sid: sh.id, at: b.tick };
  return sh;
}
/** Puts the boss back on the field (the house changed hands) or lets him die (the hideout or the house fell). */
function bossLeave(b, team, dies) {
  const h = b.hz, ins = h.inside[team];
  if (!ins) return;
  const sh = b.units.find((o) => o.id === ins.sid), u = ins.u;
  h.inside[team] = null; h.boss[team] = null;
  if (sh && !sh.dead) { if (dies) sh.hp = 0; else b.units = b.units.filter((o) => o !== sh); }
  if (dies) { u.hp = 0; u.killer = sh?.killer; } else { u.bin = 0; u.bk = undefined; u.x += (team & 1) === 0 ? -50 : 50; }
  b.units.push(u);
}
/** Can the boss of this team move out of his hideout to house k (Bene 19.12.2026)? He is inside, k is a house the side holds, and not the one he sits in. */
export const bossMoveOk = (b, team, k) => {
  const h = b.hz, ins = h?.inside?.[team];
  if (!h || !Number.isInteger(k) || k < 0 || k >= h.ids.length || h.own[k] !== (team & 1) || recAt(b, k)) return false; // (recAt: a recruiting house has no room for him)
  if (h.inside?.some((o, i) => o && i !== team && o.k === k)) return false; // two against two: the boss of the partner lives there
  return ins ? k !== ins.k : !!bossWaits(b, team); // the same order sends the boss out of his hacienda (Bene 21.12.2026) and out of a hideout (evacuation)
};
/** The Cartel boss who stands in his hacienda and waits for the order to a house (Bene 21.12.2026: he is there from the start and cannot be bought, he lives once). */
export const bossWaits = (b, team) => b.units.find((o) => own(o) === team && o.wait && !o.dead && !o.home && o.hp > 0 && WEAPONS[o.w]?.boss);
/** The boss leaves his hideout (it is gone with the evacuation), gets into his SUV with the guards who are still alive and drives to house k; from there everything runs as at the first move-in.
 *  The bonuses are gone from the moment he is out and come back ten seconds after he has moved in. The empty SUV of the first drive is used again, or a new one comes if it was shot up. */
function bossMove(b, team, k) { // team: the player
  const side = team & 1;
  const h = b.hz, ins = h.inside[team], waiting = !ins;
  const boss = ins ? ins.u : bossWaits(b, team);
  let x, y;
  if (ins) {
    const old = h.bb[ins.k];
    bossLeave(b, team, false); // he stands in the open for a moment, the hideout is taken away
    x = (old[0] + old[1]) / 2 + (side === 0 ? -1 : 1) * ((old[1] - old[0]) / 2 + 70); y = (old[2] + old[3]) / 2;
  }
  let car = b.units.find((o) => o.t === "bsv" && own(o) === team && o.bid === boss.id && !o.dead && o.hp > 0 && !o.cargo);
  if (!car) { car = simUnit(b, { id: b.nid++, t: "bsv", team: side, own: boss.own, x: x ?? boss.x, y: y ?? boss.y, a: side === 0 ? 0 : Math.PI }, 0); if (boss.w !== "bos") car.vfac = b.factions[team]; b.units.push(car); }
  if (waiting) { delete boss.wait; delete car.haz; car.est = 1; } // out of the courtyard, through the gate and along the country road (estate.js), the same way he once drove out of the barracks
  else { car.x = x; car.y = y; car.a = side === 0 ? 0 : Math.PI; }
  const guards = b.units.filter((o) => own(o) === team && o.esc === boss.id && !o.dead && !o.home && o.hp > 0).slice(0, BOSS.guards);
  b.units = b.units.filter((o) => o !== boss && !guards.includes(o));
  for (const o of [boss, ...guards]) delete o.haz;
  car.cargo = [boss, ...guards]; car.empty = false; delete car.left; delete car.gone;
  car.ck = k; car.fix = 1; boss.bk = k; boss.bin = 0;
}
/** The boss's bonuses as one line of text for the notices. */
/** `alt`: the new Classic, where he brings commander XP instead of a higher rate of fire (Bene 29.12.2026). */
/** f: what they count at his place (bossSite), or 'any' for the span of all places. */
export const bossShare = (v, lang, f = 1) => { const n = (x) => (Math.round(x * 1000) / 10).toLocaleString(lang === 'de' ? 'de' : 'en'); return f === 'any' ? `${n(v * BOSS.site[0])} ${lang === 'de' ? 'bis' : 'to'} ${n(v * BOSS.site.at(-1))}` : n(v * f); };
export const bossBonusText = (lang, alt, f = 1) => { const p = (v) => bossShare(v, lang, f); return lang === 'de' ? `+${p(BOSS.income)} % Einkommen · ${alt ? `+${p(BOSS.xp)} % Commander-XP` : `+${p(BOSS.fire)} % Feuerrate`}` : `+${p(BOSS.income)}% income · ${alt ? `+${p(BOSS.xp)}% commander XP` : `+${p(BOSS.fire)}% rate of fire`}`; };
/** The boss's goal: the nearest house his side holds. He stands at its wall; `bossStep` counts the 10 s. */
export function bossGoal(b, u) {
  const h = b.hz;
  if (!h || !h.ids.length || !taker(u)) return null;
  if (u.wait) return { x: u.x, y: u.y, hold: true }; // he stands in his hacienda until the player gives the order
  if (u.bk !== undefined && h.own[u.bk] >= 0 && h.own[u.bk] !== u.team) { u.bk = undefined; u.bin = 0; } // lost to the enemy: look again (a free house stays his goal: he and his guards take it)
  if (u.bk === undefined) {
    let best = -1, bc = 1e18;
    for (let k = 0; k < h.ids.length; k++) { if ((h.own[k] >= 0 && h.own[k] !== u.team) || recAt(b, k)) continue; const g = gapK(b, k, u.x, u.y) + (h.own[k] === u.team ? 0 : 2500); if (g < bc) { bc = g; best = k; } } // his own houses first, else the nearest free one (when the SUV was shot up before it got there)
    if (best < 0) return null;
    u.bk = best;
  }
  if (h.own[u.bk] !== u.team && b.tick % 60 === 0) { let best = u.bk, bc = 1e18; for (let k = 0; k < h.ids.length; k++) if (h.own[k] === u.team && !recAt(b, k)) { const g = gapK(b, k, u.x, u.y); if (g < bc) { bc = g; best = k; } } u.bk = best; } // one of his own has come up meanwhile
  { const s = areaStand(b, u.bk, u); if (s) return s; } // the map shapes its area: a place in it
  let c = b.city[h.ids[u.bk]], cd = 1e9;
  for (const i of h.mem[u.bk]) { const m = b.city[i], d = gap(m, u.x, u.y); if (d < cd) { cd = d; c = m; } }
  const [nx, ny] = nearest(c, u.x, u.y);
  let dx = u.x - nx, dy = u.y - ny, d = Math.sqrt(dx * dx + dy * dy);
  if (d < 1) { dx = u.team === 0 ? -1 : 1; dy = 0; d = 1; }
  return { k: u.bk, x: nx + (dx / d) * 50, y: ny + (dy / d) * 50, hold: d <= HOUSE.zone - 15 };
}
const SLOT = [[1, 0], [0.309, 0.951], [-0.809, 0.588], [-0.809, -0.588], [0.309, -0.951]]; // five places round the boss or his house
const bossOf = (b, u) => b.units.find((o) => o.id === u.esc && !o.dead && !o.home) ?? (b.hz?.inside?.[own(u)]?.u.id === u.esc ? b.hz.inside[own(u)].u : undefined);
/** Where a guard stands: round the house while the boss is moving in or has moved in, otherwise round the boss. */
function guardSpot(b, u, o) {
  const h = b.hz, s = SLOT[(u.esi ?? 0) % 5];
  if (h && o.bk !== undefined && o.bin > 0 || (h && h.boss[own(u)])) {
    const k = h.boss[own(u)]?.k ?? o.bk, bb = h.bb[k], cx = (bb[0] + bb[1]) / 2, cy = (bb[2] + bb[3]) / 2;
    let r = Math.hypot(bb[1] - bb[0], bb[3] - bb[2]) / 2 + 70, x = cx + s[0] * r, y = cy + s[1] * r;
    for (let i = 0; i < 20 && Math.hypot(Math.max(0, bb[0] - x, x - bb[1]), Math.max(0, bb[2] - y, y - bb[3])) < 90; i++) { r += 15; x = cx + s[0] * r; y = cy + s[1] * r; } // clear of the wall: a place close to it cannot be reached (the men keep away from walls) and the guard would shuffle for ever
    return { k, x, y };
  }
  return { x: o.x + s[0] * 55, y: o.y + s[1] * 55 };
}
export function escortGoal(b, u) {
  const o = bossOf(b, u);
  if (!o) return null; // the boss is gone: the guard goes with him (`expire` in rt.js)
  const g = guardSpot(b, u, o);
  return { k: g.k, x: g.x, y: g.y, hold: Math.hypot(g.x - u.x, g.y - u.y) < 40 }; // `k`: the way round the houses to this house (sim.js), not the lane to the enemy end
}
/** A guard farther than 300 from his place ignores the enemy and walks back. */
export function escortFar(b, u) {
  const o = bossOf(b, u);
  if (!o) return false;
  const g = guardSpot(b, u, o);
  return Math.hypot(g.x - u.x, g.y - u.y) > 300;
}
/** The boss moves in: BOSS.secs in the area of his house. Dead, or the house lost: the bonuses are gone until the next one moves in. */
export function bossStep(b) {
  const h = b.hz;
  for (const team of playersOf(b)) { // every player's own boss
    const ins = h.inside[team], mv = b.bmove?.[team];
    if (mv != null) { b.bmove = b.bmove.map((v, i) => (i === team ? null : v)); if (bossMoveOk(b, team, mv)) { bossMove(b, team, mv); continue; } } // the player has had him evacuated (rt.js, action `bossmove`)
    if (h.inside[team]) { // inside: the hideout and the house decide
      const sh = b.units.find((o) => o.id === ins.sid), c = b.city[h.ids[ins.k]];
      if (!sh || sh.dead || sh.hp <= 0 || !c || c.dead) { bossLeave(b, team, true); continue; }
      if (h.own[ins.k] !== (team & 1)) { bossLeave(b, team, false); continue; } // the house was taken: he comes out and looks for another
      if (!h.boss[team] && b.tick - ins.at >= BOSS_SECS * 60) h.boss[team] = { k: ins.k, id: ins.u.id }; // moved in: the bonuses start
      continue;
    }
    const u = b.units.find((o) => own(o) === team && !o.dead && !o.home && WEAPONS[o.w]?.boss);
    if (!u || u.bk === undefined || h.own[u.bk] !== (team & 1)) { h.boss[team] = null; if (u) u.bin = 0; continue; }
    if (!houseIn(b, u.bk, u.x, u.y)) { u.bin = 0; continue; }
    enterBoss(b, u, u.bk); // he steps in at once
  }
}
const BOSS_SECS = 10;
/** The boss's SUV drives to the nearest house of its side; with none, to the nearest free one, else to the nearest at all (`u.ck`). */
export function bossCarGoal(b, u) {
  const h = b.hz;
  if (!h || !h.ids.length || !u.cargo) return null;
  if (u.fix && h.own[u.ck] !== u.team) u.fix = 0; // the house he was driven to was lost on the way: look for another
  if (u.ck === undefined || (!u.fix && b.tick % 30 === 0)) {
    let best = -1, bc = 1e18;
    for (let k = 0; k < h.ids.length; k++) {
      if (recAt(b, k)) continue;
      const o = h.own[k], cost = gapK(b, k, u.x, u.y) + (o === u.team ? 0 : o < 0 ? 2500 : 6000);
      if (cost < bc) { bc = cost; best = k; }
    }
    u.ck = best;
  }
  { const s = areaStand(b, u.ck, u); if (s) return s; } // the map shapes its area: a place in it
  let c = b.city[h.ids[u.ck]], cd = 1e9;
  for (const i of h.mem[u.ck]) { const m = b.city[i], d = gap(m, u.x, u.y); if (d < cd) { cd = d; c = m; } }
  const [nx, ny] = nearest(c, u.x, u.y);
  let dx = u.x - nx, dy = u.y - ny, d = Math.sqrt(dx * dx + dy * dy);
  if (d < 1) { dx = u.team === 0 ? -1 : 1; dy = 0; d = 1; }
  return { k: u.ck, x: nx + (dx / d) * 60, y: ny + (dy / d) * 60, hold: d <= HOUSE.zone - 10 };
}
const DOORS = [[8, 1], [8, -1], [-6, 1], [-6, -1], [-20, 1], [-20, -1]]; // where the six get out: front and rear doors on both sides, two at the tailgate
/** Everyone gets out of the boss's SUV at its house (or when it is shot to pieces, or without houses at all). The empty car stays parked until the boss dies (Bene 18.12.2026),
 *  then it fades away at once like a unit whose time is up (`u.gone`; rt.js takes it away). Returns true when a car is to go. */
export function bossCarStep(b, ev) {
  let gone = false;
  for (const u of b.units) {
    if (u.t === "bsv" && u.empty && !u.dead && !b.units.some((o) => o.id === u.bid && !o.dead && o.hp > 0) && b.hz?.inside?.[own(u)]?.u.id !== u.bid) gone = u.gone = true; // the boss is dead: the car goes
    if (u.t !== "bsv" || !u.cargo) continue;
    if (u.est !== undefined && !u.dead && u.hp > 0) continue; // still on the road out of the hacienda
    const h = b.hz, at = !h || !h.ids.length || (u.ck !== undefined && houseIn(b, u.ck, u.x, u.y));
    if (!u.dead && u.hp > 0 && !at) continue;
    const a = u.a ?? (u.team === 1 ? Math.PI : 0), ca = dcos(a), sa = dsin(a);
    const wreck = u.dead || u.hp <= 0, hideout = wreck && h?.ids.length && u.ck !== undefined && h.own[u.ck] === u.team && !h.inside[own(u)] ? u.ck : -1; // the car was shot up: the boss does not get out in the open, he is in his house at once
    u.cargo.forEach((o, i) => {
      if (i === 0 && hideout >= 0) { const sh = enterBoss(b, o, hideout); for (const id of u.hb ?? []) { const s = b.units.find((q) => q.id === id && !q.dead && q.team !== u.team); if (s) s.hk = sh.id; } /* whoever shot the car now knows where he is */ ev.push({ k: "carout", u: o, car: u.id }); return; }
      const [fx, side] = DOORS[i % DOORS.length], sy = side * (i >= 4 ? 8 : 26) * (u.dead ? 2.2 : 1), fxx = u.dead ? fx * 1.6 : fx; // out of a wreck they step well clear of it
      o.x = u.x + ca * fxx - sa * sy; o.y = u.y + sa * fxx + ca * sy; o.a = a + side * 1.4; o.out = b.tick; // out through the doors, turned away from the car
      b.units.push(o);
      ev.push({ k: "carout", u: o, car: u.id });
    });
    u.bid = u.cargo[0]?.id; // the boss rides first
    u.cargo = null;
    if (!u.dead && u.hp > 0) { u.empty = true; u.left = b.tick; } // parked until the boss dies (see above)
  }
  return gone;
}

/** Bene 18.12.2026: a man who stands in the area of a house together with an enemy does not wait (they often cannot see each other through the walls and both just
 *  stood there trying to take the house): he goes for the nearest enemy man in the same area until the two see each other and fight. Remembered for a second. */
function foeAtHouse(b, u, k) {
  const keep = u.hf && b.tick < u.hf.t ? b.units.find((o) => o.id === u.hf.id) : null;
  if (keep && !keep.dead && !keep.home && houseIn(b, k, keep.x, keep.y)) return keep;
  let best = null, bd = 1e9;
  for (const o of b.units) {
    if (o.team === u.team || o.dead || o.home || !taker(o) || !houseIn(b, k, o.x, o.y)) continue; // `hid` (not seen) does not matter: the men in the area are known to the rules, that is the point
    const d = (o.x - u.x) * (o.x - u.x) + (o.y - u.y) * (o.y - u.y);
    if (d < bd) { bd = d; best = o; }
  }
  u.hf = best ? { id: best.id, t: b.tick + 60 } : null;
  return best;
}

/** Bene 18.12.2026: the search looks like a careful tactical walk round the building (slowly, at a little distance from the walls) until the two see each other.
 *  The next point lies a few degrees further round the house; team 0 goes one way, team 1 the other, so that they meet and do not chase each other round it. */
function circleGoal(b, u, k) {
  const bb = b.hz.bb[k], cx = (bb[0] + bb[1]) / 2, cy = (bb[2] + bb[3]) / 2, hw = (bb[1] - bb[0]) / 2 + 55, hh = (bb[3] - bb[2]) / 2 + 55;
  const na = datan2(u.y - cy, u.x - cx) + (u.team === 0 ? 0.45 : -0.45), dx = dcos(na), dy = dsin(na);
  const t = Math.min(hw / (Math.abs(dx) || 1e-6), hh / (Math.abs(dy) || 1e-6));
  return { k, x: cx + dx * t, y: cy + dy * t, hold: false, hunt: 1, slow: 1 };
}

// Speed: a unit that knows no house to take would look at every house again in every tick. So the look that found nothing notes how far the
// unit is from the outline of the nearest house it does not know as its own (`room`: that distance minus its reach). Until it has moved or
// its reach has grown by that much, or its side learns something new about a house, the answer is still "none" and the look is skipped.
const KN = new WeakMap(), NONE = new WeakMap(); // houses -> counter; unit -> { h, ver, x, y, reach, room }
const knMoved = (h) => KN.set(h, (KN.get(h) ?? 0) + 1);
export function houseGoal(b, u) {
  const h = b.hz;
  if (!h || !h.ids.length || !taker(u)) return null;
  const reach = houseReach(b, u);
  let g = u.hg;
  if (g && gapK(b, g.k, u.x, u.y) > reach + 150) g = null; // drifted out of sight
  if (!g) {
    const n = NONE.get(u);
    if (n && n.h === h && n.ver === (KN.get(h) ?? 0) && Math.sqrt((u.x - n.x) * (u.x - n.x) + (u.y - n.y) * (u.y - n.y)) + Math.max(0, reach - n.reach) < n.room - 2) { u.hg = null; return null; }
  }
  if (!g || b.tick >= g.until || h.kn[u.team][g.k] === u.team) {
    let best = -1, bc = 1e9, room = Infinity;
    const far2 = (reach + 1) * (reach + 1);
    for (let k = 0; k < h.ids.length; k++) {
      if (h.kn[u.team][k] === u.team) continue;
      { const q = h.bb[k], qx = Math.max(0, q[0] - u.x, u.x - q[1]), qy = Math.max(0, q[2] - u.y, u.y - q[3]), d2 = qx * qx + qy * qy; if (d2 < room) room = d2; } // (also for a house it avoids for a moment, u.hgx: that ends by itself)
      if (u.hgx && u.hgx.k === k && b.tick < u.hgx.until) continue; // it got stuck on the way to this one a moment ago (stage 1 of unstick): another house first
      const bb = h.bb[k], bx = Math.max(0, bb[0] - u.x, u.x - bb[1]), by = Math.max(0, bb[2] - u.y, u.y - bb[3]);
      if (bx * bx + by * by > far2) continue; // (speed: not even the outline of the complex is in reach, so no wall of it is)
      const gk = gapK(b, k, u.x, u.y);
      if (gk > reach) continue;
      const cost = gk + ((u.id * 31 + k * 17) % 97) * 0.3; // the nearest house first (a few units of spread by id only break ties, so a group does not pile up on one)
      if (cost < bc) { bc = cost; best = k; }
    }
    g = best < 0 ? null : { k: best, until: b.tick + 90 + (u.id % 30) };
    if (!g) { const n = NONE.get(u) ?? {}; n.h = h; n.ver = KN.get(h) ?? 0; n.x = u.x; n.y = u.y; n.reach = reach; n.room = Math.sqrt(room) - reach; NONE.set(u, n); }
    u.hg = g;
  }
  if (!g) return null;
  { const s = areaStand(b, g.k, u); if (s) { const f = s.hold && h.cm?.[g.k] ? foeAtHouse(b, u, g.k) : null; return f ? { k: g.k, x: f.x, y: f.y, hold: false, hunt: 1, slow: 1, to: 1 } : s; } } // the map shapes its area: a place in it; an enemy in the same area is looked for
  let c = b.city[h.ids[g.k]], cd = 1e9;
  for (const i of h.mem[g.k]) { const m = b.city[i], d = gap(m, u.x, u.y); if (d < cd) { cd = d; c = m; } } // the building of the complex nearest to the unit
  const [nx, ny] = nearest(c, u.x, u.y);
  let dx = u.x - nx, dy = u.y - ny, d = Math.sqrt(dx * dx + dy * dy);
  if (d < 1) { dx = u.team === 0 ? -1 : 1; dy = 0; d = 1; }
  const stand = 50;
  const hold = d <= HOUSE.zone - 15;
  if (hold && h.cm?.[g.k]) { const f = foeAtHouse(b, u, g.k); if (f) return circleGoal(b, u, g.k); } // an enemy in the same area: look for him, carefully round the house
  return { k: g.k, x: nx + (dx / d) * stand, y: ny + (dy / d) * stand, hold };
}

/** What the top bar shows a side: [houses it holds, houses the enemy holds, all houses]. The numbers are the truth for everybody, fog or not (Ben 17.12.2026);
 *  only the flags and who holds a single house stay under the fog (`hz.kn`, `houseKnow`). */
export function houseCounts(b, team) {
  const h = b?.hz;
  if (!h || !h.ids.length) return [0, 0, 0];
  let n0 = 0, n1 = 0;
  for (let k = 0; k < h.ids.length; k++) { if (h.own[k] === 0) n0++; else if (h.own[k] === 1) n1++; }
  return team === 1 ? [n1, n0, h.ids.length] : [n0, n1, h.ids.length];
}

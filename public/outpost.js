// outpost.js - the ground between base and town in the new "Classic" (Bene 27.12.2026, docs/features/aussenposten-713.md): on each side a filling station (oil) and a radio mast
// (uncovers enemies round it), and two roads. Pure rules. The picture: maps/classic-front.js (the things themselves) and outpost-look.js (flag and ring).
// All four belong to nobody at the start (Bene 28.12.2026, before that each side had its own two). Whoever stands alone at a post takes it, more units faster (the times: POST), and has its bonus until it is taken back. No points.
import { DT, UNITS } from "./sim.js";
import { reconEyes } from "./tac-new.js";
import { taker } from "./houses.js";
import { FRONT, frontPosts } from "./maps/classic-front.js";
import { cityBox, fogReach } from "./city.js";
import { gaps } from "./tilt.js";
import { areaIn, areaSpot, areaSpots } from "./take-area.js";

export const POST = {
  r: 260, // how far round its middle a unit stands "at" the post
  secs: 20, fast: 5, // one unit alone takes it in 20 s, n units in 20 / n, never faster than 5 s (chosen by the AI)
  mastSecs: 10, // the radio mast is taken quickly, in 10 s however many stand there (Bene 31.12.2026; before a full minute)
  towerSecs: 120, towerR: 320, // the great radio tower of a map of the editor (docs/features/grosser-funkturm.md): two minutes alone in its area, however many
  towerShare: 0.8, // its holder sees a great circle round it, so large that this share of the field lies open to him, his own side included (Bene 01.01.2027; before that the whole map): fog stays in front of the enemy base and in corners
  reach: 800, // a unit without another goal walks to a post this near that is not its side's (chosen by the AI)
  oil: 2, // filling station: oil per second, as much as an oil derrick of level 1 (chosen by the AI)
  sight: 2100, // radio mast: enemies this near are uncovered, houses hide nothing from it (Bene 31.12.2026: a small circle, a little larger than the 1800 of before)
  eye: 1e6, // the height of that eye: over every house
};
export const ROAD = {
  fast: 1.25, // marching on it is 25 % faster (Bene 27.12.2026)
  half: 110, // half its width for the rules
  pull: 700, // a unit without a goal takes the road when its middle is this near (chosen by the AI: who is sent through the middle or along the edge keeps his line)
  lane: 70, // how far from the middle of the road the units spread
};

/** The posts of a match: [{ kind, home (side), x, y, own, take, p, both }]. own: the side that holds it, -1 nobody yet; take: who is taking it (-1 nobody), p: how far (0..1), both: units of both sides there. */
/** clear: a match without fog. The radio masts only uncover enemies: they then stand there as scenery (still an obstacle, see postBlocks), nobody takes them. */
export const makePosts = (w, clear = false, own = null) => (own ?? frontPosts(w)).filter((q) => !clear || (q.kind !== "mast" && q.kind !== "tower")).map((q) => ({ ...q, ...(own ? { map: true } : {}), own: -1, take: -1, p: 0, both: false }));
/** Posts that belong to a map of its own (Vostokgorod): no roads of the Classic lead to them. */
const onClassic = (b) => !!b.posts && !b.posts[0]?.map;

/** How far round its middle a unit stands at this post. */
export const postR = (z) => (z.kind === "tower" ? POST.towerR : POST.r);
/** Is a point in the area in which the post is taken? Its circle, or the area its map shapes (take-area.js). */
export const postIn = (z, x, y) => { if (z.area) return areaIn(z.area, x, y); const r = postR(z); return (x - z.x) ** 2 + (y - z.y) ** 2 <= r * r; };
const FREE = new WeakMap(); // city -> can a man stand there?
const freeOf = (b) => { const city = b.city ?? []; let f = FREE.get(city); if (!f) FREE.set(city, (f = (x, y) => { for (const c of city) { if (c.steep) continue; const [dx, dy] = gaps(c, x, y); if (dx * dx + dy * dy < 26 * 26) return false; } return true; })); return f; };
/** An area a map shaped without room for a man (all of it in walls or water) does not count: the post keeps its circle. Called once the town of the match stands. */
export function postAreas(b) { for (const z of b.posts ?? []) if (z.area && !areaSpots(z.area, freeOf(b)).list.length) delete z.area; }
/** Does the side hold the great radio tower? Then it sees the great circle round it (postEyes). */
export const holdsTower = (b, side) => !!b.posts && b.posts.some((z) => z.kind === "tower" && z.own === side);
/** One tick of the posts, called after plazaStep. */
export function postStep(b, ev) {
  if (!b.posts || b.tick % 6 !== 0) return;
  const n = b.posts.map(() => [0, 0]);
  for (const u of b.units) if (taker(u)) b.posts.forEach((z, i) => { if (z.area) { if (areaIn(z.area, u.x, u.y)) n[i][u.team]++; return; } const r = postR(z); if ((u.x - z.x) ** 2 + (u.y - z.y) ** 2 <= r * r) n[i][u.team]++; });
  b.posts.forEach((z, i) => {
    z.both = n[i][0] > 0 && n[i][1] > 0;
    const side = n[i][0] > 0 ? 0 : n[i][1] > 0 ? 1 : -1;
    if (z.both || side < 0) return; // nothing moves
    if (side === z.own) { z.take = -1; z.p = 0; return; } // the holder is back: what the other side had begun is lost
    if (z.take !== side) { z.take = side; z.p = 0; }
    z.p += (6 * DT) / (z.kind === "mast" ? POST.mastSecs : z.kind === "tower" ? POST.towerSecs : Math.max(POST.fast, POST.secs / n[i][side]));
    if (z.p >= 1 - 1e-9) { z.own = side; z.take = -1; z.p = 0; ev.push({ k: "post", team: side, kind: z.kind, x: z.x, y: z.y }); }
  });
}
const held = (b, side, kind) => (b.posts ? b.posts.filter((z) => z.own === side && z.kind === kind) : []);
/** Oil per second from the filling stations a side holds. */
export const postOil = (b, side) => (b.posts ? held(b, side, "fuel").length * POST.oil : 0);
/** The eyes of the radio masts a side holds: [{ x, y, r }], a small circle round each. cap: the situation card "Funkstille". */
export const postEyes = (b, side, cap = Infinity) => { const l = held(b, side, "mast").map((z) => ({ x: z.x, y: z.y, r: Math.min(cap, POST.sight) })); for (const z of held(b, side, "tower")) l.push({ x: z.x, y: z.y, r: Math.min(cap, towerSight(b, side, z)) }); l.push(...reconEyes(b, side)); /* the radar scan */ return l; };
const TOWER = new Map(); // field, place of the tower and side -> radius
/** How far the great radio tower looks for this side: the smallest circle (steps of 20) with which towerShare of the field is open, what has no fog for the side anyway counted in. */
export function towerSight(b, side, z) {
  const reach = (b.fogD ??= fogReach(b.city ?? [], b.w)), key = [b.w, b.ch, reach, z.x, z.y, side].join("|");
  let r = TOWER.get(key); if (r !== undefined) return r;
  const NX = 160, NY = 60, need = Math.ceil(NX * NY * POST.towerShare), far = []; let open = 0;
  for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) {
    const x = ((i + 0.5) / NX) * b.w, y = ((j + 0.5) / NY) * b.ch;
    if ((x - b.w / 2) * (side === 0 ? 1 : -1) + reach <= 80) open++; else far.push((x - z.x) ** 2 + (y - z.y) ** 2);
  }
  far.sort((p, q) => p - q);
  r = Math.max(POST.sight, Math.ceil(Math.sqrt(far[Math.max(0, Math.min(far.length - 1, need - open - 1))] ?? 0) / 20) * 20);
  TOWER.set(key, r); return r;
}

/** Where a unit with nothing else to do goes: a near post that is not its side's; at the post it stays until it is taken. */
export function postGoal(b, u) {
  if (!b.posts || !taker(u)) return null;
  let best = null, bd = POST.reach;
  for (const z of b.posts) { if (z.own === u.team) continue; const d = Math.sqrt((u.x - z.x) ** 2 + (u.y - z.y) ** 2); if (d < bd) { bd = d; best = z; } }
  if (!best) return null;
  if (best.area) { const free = freeOf(b), p = areaSpot(best.area, free, u.x, u.y, u.id); if (p) return { x: p[0], y: p[1], hold: areaIn(best.area, u.x, u.y, areaSpots(best.area, free).hold), to: 1 }; } // the map shapes its area: a place in it
  const r = postR(best), s = r * 0.62; // eight places round the middle: the things of the post stand there
  return { x: best.x + s * SPOT[u.id % 8][0], y: best.y + s * SPOT[u.id % 8][1], hold: bd <= r * 0.8 };
}
const SPOT = [[1, 0], [0.7, 0.7], [0, 1], [-0.7, 0.7], [-1, 0], [-0.7, -0.7], [0, -1], [0.7, -0.7]];

/** What units walk round at the posts, for sim.js steer: circles like the emplacements. */
export const postBlocks = (b) => (b.posts ? (b.posts.$walls ??= (b.posts[0]?.map ? b.posts : frontPosts(b.w)).flatMap((z) => (z.boxes ?? []).map(([x, y, hb]) => ({ x: z.x + x, y: z.y + y, t: "wire", id: -1, hb })))) : []);
const between = (b, x) => { const t = b.city.$town; return !t ? -1 : x < t.x0 ? 0 : x > t.x1 ? 1 : -1; };
/** Factor on the marching speed: on a road outside the town. */
export const roadPace = (b, u) => (onClassic(b) && !UNITS[u.t].air && between(b, u.x) >= 0 && FRONT.roads.some((y) => Math.abs(u.y - y) <= ROAD.half) ? ROAD.fast : 1);
/** The direction [x, y] (length 1) of a unit that marches across the open ground without a goal: along the nearest road when one is near, else null (straight on). */
export function roadDir(b, u) {
  if (!onClassic(b) || UNITS[u.t].air || between(b, u.x) < 0) return null;
  let y = null; for (const q of FRONT.roads) if (Math.abs(q - u.y) <= ROAD.pull && (y === null || Math.abs(q - u.y) < Math.abs(y - u.y))) y = q;
  if (y === null) return null;
  const lane = y + (((u.id * 37) % 21) / 10 - 1) * ROAD.lane, dy = lane - u.y, dx = 260, l = Math.sqrt(dx * dx + dy * dy);
  return [((u.team === 0 ? 1 : -1) * dx) / l, dy / l];
}

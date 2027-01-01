// estate.js - the country road of the Cartel boss (19.12.2026, Bene): he does not appear at the barracks gate but drives out of his hacienda through its gate and along a road
// to the field. Pure numbers, no DOM: rt.js starts the car here, sim.js drives it along the points, models3d.js draws the road.
import { homeMid } from "./base-place.js";
/** Two against two (V586, docs/packages/zwei-gegen-zwei.md): the players are 0..3, the SIDE of a player is player & 1 (0 and 2 against 1 and 3). `u.team` stays the side (who shoots whom, houses, points);
 *  `own(u)` is the player who owns the unit (money, research, faction). One against one: `u.own` does not exist and both are the same number. */
export const own = (u) => u.own ?? u.team;
export const sideOf = (player) => player & 1;
const P2 = [0, 1], P4 = [0, 1, 2, 3];
/** All players of a match. */
export const playersOf = (b) => (b.duo ? P4 : P2);
/** The marks of something a player puts into the match: its side and, two against two, its owner. */
export const mark = (b, player) => (b.duo ? { team: player & 1, own: player } : { team: player });
/** The shared base: each partner has one half of the width. `k` moves the building sites together, `size` is how large the buildings are drawn, `mid` the distance of the middle of a half from the middle of the field. */
export const DUO = { k: 0.9, size: 0.9, mid: 1582.5 }; // mid: a quarter of RT.hDuo; k 0.9: the outermost landing place (side 1550) still lies inside the half
/** A place across the base (`side`, seen from the own end) for this player: in a shared base it moves into the player's own half. */
export const laneSide = (player, side, duo) => (duo ? (player < 2 ? -DUO.mid : DUO.mid) + side * DUO.k : side);
/** The head quarters of a faction: `back` behind the own end line, `side` seen from the own end (the hacienda is drawn 1.5 times larger, base-hq.js). */
export const HQ_AT = { back: 1180, side: -800 };
/** The road in the frame of a team: u along the field (0 = the own end line, negative = behind it), v across (0 = middle of the field). Start in the courtyard, then the gate, then the road. */
export const ESTATE_ROAD = [[-1075, -800], [-985, -800], [-880, -800], [-700, -770], [-480, -690], [-280, -600], [-80, -500], [150, -440]];
export const ESTATE_WIDTH = 46; // field units
/** The VIPs of the other factions (vip.js) wait on the avenue in front of their head quarters, clear of the flags and gate posts at their door; from there it is the same road. */
const AVENUE = [[-860, -800], [-855, -800], [-850, -800], ...ESTATE_ROAD.slice(3)];
export const roadOf = (fac) => (!fac || fac === "cartel" ? ESTATE_ROAD : AVENUE);
/** The road as field positions for a team of a field `w` × `h`, `mid` the middle of its base (team 1 is turned by 180 degrees). */
export const estatePts = (player, w, h, duo, mid = h / 2, fac = null) => roadOf(fac).map(([u, v0]) => { const v = laneSide(player, v0, duo), t = player & 1; return { x: t === 0 ? u : w - u, y: mid + (t === 0 ? v : -v) }; });
/** The next point the boss's car drives to, or null when it has reached the field (the flag `u.est`, the index of the point, is then deleted). */
export function estateGoal(b, u) {
  const pts = estatePts(own(u), b.w, b.ch ?? 5064, b.duo, homeMid(b, own(u), b.ch ?? 5064), b.factions?.[own(u)]);
  for (;;) {
    const p = pts[u.est];
    if (!p) { delete u.est; return null; }
    if (Math.hypot(p.x - u.x, p.y - u.y) < 70 && u.est < pts.length - 1) { u.est++; continue; }
    if (u.est >= pts.length - 1 && (u.team === 0 ? u.x >= p.x - 40 : u.x <= p.x + 40)) { delete u.est; return null; }
    return { x: p.x, y: p.y };
  }
}

// estate.js - the country road of the Cartel boss (19.12.2026, Bene): he does not appear at the barracks gate but drives out of his hacienda through its gate and along a road
// to the field. Pure numbers, no DOM: rt.js starts the car here, sim.js drives it along the points, models3d.js draws the road.
/** The head quarters of a faction: `back` behind the own end line, `side` seen from the own end (the hacienda is drawn 1.5 times larger, base-hq.js). */
export const HQ_AT = { back: 1180, side: -800 };
/** The road in the frame of a team: u along the field (0 = the own end line, negative = behind it), v across (0 = middle of the field). Start in the courtyard, then the gate, then the road. */
export const ESTATE_ROAD = [[-1075, -800], [-985, -800], [-880, -800], [-700, -770], [-480, -690], [-280, -600], [-80, -500], [150, -440]];
export const ESTATE_WIDTH = 46; // field units
/** The road as field positions for a team of a field `w` × `h` (team 1 is turned by 180 degrees). */
export const estatePts = (team, w, h) => ESTATE_ROAD.map(([u, v]) => ({ x: team === 0 ? u : w - u, y: h / 2 + (team === 0 ? v : -v) }));
/** The next point the boss's car drives to, or null when it has reached the field (the flag `u.est`, the index of the point, is then deleted). */
export function estateGoal(b, u) {
  const pts = estatePts(u.team, b.w, b.h ?? 5064);
  for (;;) {
    const p = pts[u.est];
    if (!p) { delete u.est; return null; }
    if (Math.hypot(p.x - u.x, p.y - u.y) < 70 && u.est < pts.length - 1) { u.est++; continue; }
    if (u.est >= pts.length - 1 && (u.team === 0 ? u.x >= p.x - 40 : u.x <= p.x + 40)) { delete u.est; return null; }
    return { x: p.x, y: p.y };
  }
}

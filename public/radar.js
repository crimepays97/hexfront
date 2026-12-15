// radar.js - the radar truck of AURORA (docs/packages/spezialeinheiten-krasny-aegis-aurora.md). Pure functions of the tick and the unit list: no DOM, and the
// simulation never reads them (the radar only shows the owner what is there, fog or not). The client calls radarScan every frame for the ticks that have passed.
import { UNITS } from './sim.js';

/** period: seconds of one turn of the beam; life: seconds a ping stays on the screen; trail: radians of the fading tail behind the beam. */
export const RADAR = { period: 4, life: 3.5, trail: 1.1 };
const TAU = Math.PI * 2, PER = RADAR.period * 60;

/** Angle of the beam of radar truck `u` at tick `t` (0..2π, counted from the x axis like atan2): every truck has its own phase from its id, so two trucks do not sweep in step. */
const beamPos = (u, t) => (((t + u.id * 37) % PER) + PER) % PER; // the beam in ticks of its turn (0..PER): whole numbers, so that the edge of a sweep is exact
export const beamAngle = (u, t) => (beamPos(u, t) / PER) * TAU;
/** Own radar trucks that are working. */
export const radarTrucks = (b, team) => b.units.filter((u) => u.team === team && u.t === 'rad' && !u.dead && !u.home && u.hp > 0 && !u.empty && !(u.cons > 0));

/** Pings for the ticks t0 (exclusive) .. t1 (inclusive): every enemy within the range of a radar truck that its beam sweeps over in that time, once.
 *  [{ id, x, y, truck, tick }] with the place where the enemy was when the beam crossed it. */
export function radarScan(b, team, t0, t1) {
  const out = [];
  if (!(t1 > t0)) return out;
  const trucks = radarTrucks(b, team);
  if (!trucks.length) return out;
  const foes = b.units.filter((e) => e.team !== team && !e.dead && !e.home && e.hp > 0);
  for (const r of trucks) {
    const R = UNITS.rad.r, p0 = beamPos(r, t0), adv = Math.min(PER, t1 - t0); // the beam moves from p0 on by adv ticks
    for (const e of foes) {
      const dx = e.x - r.x, dy = e.y - r.y;
      if (dx * dx + dy * dy > R * R) continue;
      const ph = ((((Math.atan2(dy, dx) / TAU) * PER) % PER) + PER) % PER; // the bearing of the enemy in the same ticks
      let rel = (((ph - p0) % PER) + PER) % PER; // how many ticks the beam needs from where it was to reach the enemy
      if (rel === 0) rel = PER; // it stands on the enemy: the next time round
      if (rel <= adv) out.push({ id: e.id, x: e.x, y: e.y, truck: r.id, tick: t1 });
    }
  }
  return out;
}

// own-arrow.js - a small arrow in the player's colour over each of his own units, hopping a little up and down (Bene 30.12.2026, asked for with the map Vostokgorod:
// in a town of real size a man is small, and the arrow says at a glance which ones are mine). Only the picture; drawn on the 2D layer over the field like the health bars.
import { UNITS } from './sim.js';

export const ARROW = { hops: 1.15 /* a second */, lift: 0.85 /* how high a hop goes, in arrow heights */, min: 4.5, max: 9.5, perZoom: 2.3 /* pixels of half width per unit of zoom */ };
/** Which units get one: what the player sent into the field and what moves. Not emplacements, camps, wire, tunnels, shelters, and nothing dead, at home or still a ghost. */
export function arrowOk(u, me) {
  if (!u || u.dead || u.home || u.ghost || (u.own ?? u.team) !== me) return false;
  const d = UNITS[u.t];
  return !!d && !(d.bld || d.immobile || d.fixed || d.camp || d.wire || d.tunnel || d.shelter);
}
/** How high the arrow stands in its hop at time t (seconds), 0..1: it falls, touches down and springs up again. Every unit a little out of step with its neighbours. */
export const hopOf = (t, id = 0) => Math.abs(Math.sin((t * ARROW.hops + ((id * 0.618034) % 1)) * Math.PI));
/** Half the width of the arrow in pixels at this unit scale. */
export const arrowSize = (z) => Math.max(ARROW.min, Math.min(ARROW.max, ARROW.perZoom * z));
/**
 * Draws them. o = { me, z, at(u) -> [x, y] of the point over its head on screen (where its health bar hangs), above(u) -> pixels already taken over that point (the strategy symbol),
 * color, dark (the colour is dark: a light edge), w, h, t }. Returns how many were drawn.
 */
export function drawOwnArrows(ox, units, o) {
  const s = arrowSize(o.z), hh = s * 1.05; let n = 0;
  ox.save(); ox.lineJoin = 'round'; ox.lineWidth = Math.max(1, s * 0.26); ox.strokeStyle = o.dark ? 'rgba(255,255,255,.92)' : 'rgba(8,10,14,.9)'; ox.fillStyle = o.color;
  for (const u of units) {
    if (!arrowOk(u, o.me)) continue;
    const p = o.at(u); if (p[0] < -s || p[0] > o.w + s || p[1] < -3 * hh || p[1] > o.h + 3 * hh) continue;
    const tip = p[1] - 3 - (o.above?.(u) ?? 0) - hopOf(o.t, u.id) * hh * ARROW.lift; // the tip points down at the head
    ox.beginPath(); ox.moveTo(p[0], tip); ox.lineTo(p[0] - s, tip - hh); ox.lineTo(p[0] - s * 0.38, tip - hh * 0.78); ox.lineTo(p[0], tip - hh * 0.5); ox.lineTo(p[0] + s * 0.38, tip - hh * 0.78); ox.lineTo(p[0] + s, tip - hh); ox.closePath(); ox.stroke(); ox.fill(); // a broad head with a notch in its back
    n++;
  }
  ox.restore(); return n;
}

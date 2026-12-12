// The own yard and parking area behind the base: where soldiers and machines that are not
// deployed stand, and how new soldiers march out of the barracks. Positions in field units,
// relative to the own base (x = distance behind the field edge, y = offset from the middle).
import { H, W } from './sim.js';
import { moduleAt, MODULES } from './models3d.js';

const MARCH = 130; // field units per second
const YARD = { x: 45, y: -175, step: 48, cols: 9 }; // 63 places between barracks and factory
const PARK = { x: 60, y: -810, step: 68, cols: 5 }; // 20 places beyond the barracks

export function createYard() {
  const units = new Map(); // id -> drawable unit
  let team = null;

  const at = (dist, off) => (team ? [W + dist, H / 2 - off] : [-dist, H / 2 + off]);
  const slot = (area, i) => at(area.x + (i % area.cols) * area.step, area.y + Math.floor(i / area.cols) * area.step);
  const freeSlot = (sol) => {
    const used = new Set([...units.values()].filter((u) => (u.t === 'sol') === sol).map((u) => u.slot));
    let i = 0;
    while (used.has(i)) i++;
    return i;
  };

  /** base = the own units that are not deployed (view.base). */
  function sync(base, me, now) {
    const first = team !== me;
    if (first) units.clear();
    team = me;
    const here = base.filter((s) => s.at === 'base');
    const ids = new Set(here.map((s) => s.id));
    for (const id of units.keys()) if (!ids.has(id)) units.delete(id);
    let marching = 0;
    for (const s of here) {
      let u = units.get(s.id);
      if (!u) {
        const sol = s.t === 'sol';
        const i = freeSlot(sol);
        const [tx, ty] = slot(sol ? YARD : PARK, i);
        u = { id: s.id, t: s.t, team: me, x: tx, y: ty, a: me ? Math.PI : 0, vx: 0, vy: 0, slot: i, yard: true, path: [] };
        // Soldiers who have never been anywhere else come out of the barracks gate, one behind the other.
        if (!first && sol && !s.w && s.hp === 1 && !s.fresh) {
          const m = MODULES.barracks;
          const gate = at(moduleAt('barracks', 0).x - m.w / 2 + 6, m.y);
          [u.x, u.y] = gate;
          u.path = [at(110, m.y), at(110, m.y + m.d / 2 + 20), [tx, ty]];
          u.wait = now + marching++ * 260;
        }
        units.set(s.id, u);
      }
      u.w = s.w;
      u.hp = s.hp;
      u.ret = s.ret;
      u.crew = base.filter((c) => c.at === 'crew' && c.veh === s.id);
    }
  }

  /** Moves the marching soldiers on. dt in seconds. */
  function step(dt, now) {
    for (const u of units.values()) {
      u.vx = u.vy = 0;
      if (!u.path.length || now < u.wait) continue;
      const [tx, ty] = u.path[0];
      const dx = tx - u.x;
      const dy = ty - u.y;
      const d = Math.hypot(dx, dy);
      const go = MARCH * dt;
      if (d <= go) {
        u.x = tx;
        u.y = ty;
        u.path.shift();
        if (!u.path.length) u.a = team ? Math.PI : 0;
      } else {
        u.a = Math.atan2(dy, dx);
        u.vx = (dx / d) * MARCH;
        u.vy = (dy / d) * MARCH;
        u.x += u.vx * dt;
        u.y += u.vy * dt;
      }
    }
  }

  return { sync, step, list: () => [...units.values()] };
}

// broad-tree.js - one broadleaf tree after a linden standing alone (Bene, 29.12.2026): a short stout trunk with roots, boughs that reach up into the crown, a wide round crown with a ragged edge.
// The crown is not a ball but some two hundred sprays of leaves (leafage.js), laid over eight or nine dark lumps: light and yellow-green outside and on top, dark in the hollows, so the light plays in it.
// Every spray carries the normal of the whole crown: the shading stays soft although the leaves point everywhere. Kit units.
import { shade, mixc, pick, mt } from './world-kit.js';
import { M } from './world-mats.js';
import { ball, lathe, tube } from './smooth-kit.js';
import { spray } from './leafage.js';

const GREENS = [['#1d3512', '#4f7d22', '#a9c944'], ['#1b3314', '#467626', '#93bd3e'], ['#223a14', '#5d8526', '#b9cc4c'], ['#1a3018', '#3f6d2c', '#86b045']], BARK = ['#6f6152', '#7b6c5a', '#645648'];
const unit = (v) => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

/** h: height, R: half width of the crown, o: leaves (how many sprays), base (where the crown begins, share of h), greens [hollow, leaf, sunlit]. fine(draw): the sprays go through it (the performance mode leaves them out). */
export function broadTree(k, x, y, r, h, R, o = {}) {
  k.phase = r() * 6.283;
  const base = h * (o.base ?? 0.23), hz = (h - base) / 2, cz = base + hz, [dark, body, tip] = o.greens ?? pick(r, GREENS), bark = pick(r, BARK), lx = (r() - 0.5) * R * 0.16, ly = (r() - 0.5) * R * 0.16, S = k.S, sway = Math.min(0.02, h * S * 0.012), lobes = [];
  const n = o.lobes ?? 8, turn = r() * 6.283; for (let i = 0; i < n; i++) { // lumps on a flattened spiral: wide below the middle, closing at the top
    const t = (i + 0.5) / n, u = -0.62 + t * 1.5, a = turn + i * 2.39996, w = Math.sqrt(Math.max(0, 1 - (u * 0.92) ** 2)) * (0.56 + r() * 0.1), q = 0.43 + r() * 0.1; lobes.push([x + lx + Math.cos(a) * R * w, y + ly + Math.sin(a) * R * w, cz + u * hz * 0.6, R * q, hz * (q + 0.04)]);
  }
  lobes.push([x + lx, y + ly, cz + hz * 0.1, R * 0.56, hz * 0.62]);
  // the trunk and its boughs
  mt(M.bark); const T = R * 0.105, fork = base * 1.05; lathe(k, x, y, 0, [[T * 1.75, 0, shade(bark, 0.62)], [T * 1.2, h * 0.035, shade(bark, 0.85)], [T, h * 0.11, bark], [T * 0.86, fork, shade(bark, 0.8)], [T * 0.4, cz + hz * 0.2, shade(bark, 0.5)]], bark, 8, { dx: lx, dy: ly, cap: false });
  for (let i = 0; i < Math.min(n, 6); i++) { const e = lobes[i], s = 0.62 + r() * 0.3, z = fork * (0.82 + i * 0.07); tube(k, [x + lx * 0.4, y + ly * 0.4, z], [x + (e[0] - x) * s, y + (e[1] - y) * s, z + (e[2] - z) * (s + 0.05)], T * 0.44, shade(bark, 0.66), 5, T * 0.16); }
  // the dark inside, then the leaves over it
  mt(M.leaf2); for (const [a, b, c, q, qz] of lobes) ball(k, a, b, c, q * 0.72, q * 0.72, qz * 0.72, mixc(dark, body, 0.2), { dark: 0.5, w: sway * 0.8, plain: true });
  const draw = () => {
    const per = Math.ceil(((o.leaves ?? 230) * 1.45) / lobes.length), size = R * (o.size ?? 0.29);
    for (const [a, b, c, q, qz] of lobes) for (let i = 0; i < per; i++) {
      const v = 1 - (2 * (i + r())) / per, f = i * 2.39996 + r() * 0.8, s = Math.sqrt(1 - v * v), d = [Math.cos(f) * s, Math.sin(f) * s, v], g = 0.8 + r() * r() * 0.42, p = [a + d[0] * q * g, b + d[1] * q * g, c + d[2] * qz * g];
      if (lobes.some((e) => e[0] !== a && ((p[0] - e[0]) / e[3]) ** 2 + ((p[1] - e[1]) / e[3]) ** 2 + ((p[2] - e[2]) / e[4]) ** 2 < 0.6)) continue; // inside another lump: nobody would see it
      const m = [(p[0] - x - lx) / R, (p[1] - y - ly) / R, (p[2] - cz) / hz], far = Math.min(1, Math.hypot(...m)), nn = unit([d[0] * 0.75 + m[0] * 0.8, d[1] * 0.75 + m[1] * 0.8, d[2] * 0.75 + m[2] * 0.7 + 0.25]);
      const sun = Math.min(1, Math.max(0, 0.3 + m[2] * 0.3 + (far - 0.62) * 0.7 + d[2] * 0.22 + (r() - 0.5) * 0.4)), col = sun < 0.5 ? mixc(dark, body, sun * 2) : mixc(body, tip, sun * 2 - 1);
      spray(k, p, [d[0] + (r() - 0.5) * 1.1, d[1] + (r() - 0.5) * 1.1, d[2] * 0.8 + 0.25 + (r() - 0.5) * 0.9], nn, size * (0.75 + r() * 0.5), col, sway * (0.8 + far * 0.7), r, true);
    }
  };
  (o.fine ?? ((f) => f()))(draw);
}

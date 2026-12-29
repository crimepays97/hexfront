// plot-lines.js - lines on the ground: the spawn line of "Classic Alternativ" (squad.js), the grid of 100 while an emplacement is being placed ("Classic Alternativ"), and the white dashed outline round the own
// buildings that open a window (base-plot.js). Looks only; both are only made anew when they change.
import * as THREE from 'three';

export function createPlots(parent, f2w, WS) {
  const mk = (geo, mat, order) => { const m = new geo(new THREE.BufferGeometry(), mat); m.visible = false; m.renderOrder = order; m.frustumCulled = false; parent.add(m); return m; };
  const flat = (color, opacity) => ({ color, transparent: true, opacity, depthWrite: false });
  const grid = mk(THREE.LineSegments, new THREE.LineBasicMaterial(flat(0xfff3d0, 0.26)), 3), rim = mk(THREE.LineSegments, new THREE.LineBasicMaterial(flat(0xffe2a0, 0.9)), 3);
  const dash = mk(THREE.Mesh, new THREE.MeshBasicMaterial({ ...flat(0xffffff, 0.8), side: THREE.DoubleSide, fog: false }), 3);
  const under = mk(THREE.Mesh, new THREE.MeshBasicMaterial({ ...flat(0x10141a, 0.75), side: THREE.DoubleSide, fog: false }), 4), over = mk(THREE.Mesh, new THREE.MeshBasicMaterial({ ...flat(0xffcf2e, 0.95), side: THREE.DoubleSide, fog: false }), 5), hot = mk(THREE.Mesh, new THREE.MeshBasicMaterial({ ...flat(0xfff6d0, 1), side: THREE.DoubleSide, fog: false }), 6);
  let gk = '', pk = '', lk = '';
  const fill = (m, pts) => { m.geometry.dispose(); m.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); };
  const P = (out, x, y, z) => { const v = f2w(x, y, z); out.push(v.x, v.y, v.z); };
  const quad = (out, x0, y0, x1, y1, z) => { for (const [x, y] of [[x0, y0], [x1, y0], [x1, y1], [x0, y0], [x1, y1], [x0, y1]]) P(out, x, y, z); };
  const strip = (out, x, w, y0, y1, z) => { const n = Math.max(1, Math.ceil((y1 - y0) / 60)); for (let i = 0; i < n; i++) quad(out, x - w, y0 + ((y1 - y0) * i) / n, x + w, y0 + ((y1 - y0) * (i + 1)) / n, z); }; // in pieces: the ground is not flat
  return {
    /** The spawn line: q = { x, l: [y1, y2], hot: 1 | 2 an end, 3 the line under the pointer, 4 the line and both ends (the pointer is on the spawn area), d: towards the enemy, spots: [{ row, y }] } or null */
    line(q) {
      under.visible = over.visible = !!q; hot.visible = !!q?.hot;
      if (!q) return;
      const k = JSON.stringify(q);
      if (k === lk) return;
      lk = k; const { x, l: [a, b], d } = q, U = [], O = [], H = [], m = (a + b) / 2, Z = 8;
      const tri = (out, s, z) => { P(out, x + d * (26 - s), m - 30 - s * 1.6, z); P(out, x + d * (26 - s), m + 30 + s * 1.6, z); P(out, x + d * (74 + s * 1.6), m, z); }; // the way out, in the middle
      strip(U, x, 18, a, b, Z); strip(O, x, 12, a, b, Z + 1); tri(U, 6, Z); tri(O, 0, Z + 1);
      for (const y of [a, b]) { quad(U, x - 56, y - 40, x + 56, y + 40, Z + 2); quad(O, x - 47, y - 31, x + 47, y + 31, Z + 3); for (const k of [-11, 11]) quad(U, x - 26, y + k - 4, x + 26, y + k + 4, Z + 4); /* a grip with two grooves */ }
      for (const s of q.spots) { const c = x - d * (52 + s.row * 34); quad(U, c - 15, s.y - 15, c + 15, s.y + 15, Z); quad(O, c - 10, s.y - 10, c + 10, s.y + 10, Z + 1); }
      if (q.hot >= 3) strip(H, x, 12, a + 40, b - 40, Z + 2); for (const [k, y] of [[1, a], [2, b]]) if (q.hot === k || q.hot === 4) quad(H, x - 47, y - 31, x + 47, y + 31, Z + 5);
      fill(under, U); fill(over, O); if (H.length) fill(hot, H);
    },
    /** g: { x0, x1, y0, y1 } the ground one may build on, or null; list: [{ x0, x1, y0, y1 }] or null */
    set(g, list) {
      grid.visible = rim.visible = !!g; dash.visible = !!list?.length;
      if (g) {
        const k = [g.x0, g.x1, g.y0, g.y1].join();
        if (k !== gk) { // only whole cells; the edge of the ground one may build on is brighter
          gk = k; const a = [], b = [], Z = 1.4;
          for (let x = g.x0; x <= g.x1; x += 100) for (let y = g.y0; y < g.y1; y += 100) { P(a, x, y, Z); P(a, x, y + 100, Z); } // cell by cell: the ground is not flat
          for (let y = g.y0; y <= g.y1; y += 100) for (let x = g.x0; x < g.x1; x += 100) { P(a, x, y, Z); P(a, x + 100, y, Z); }
          for (let x = g.x0; x < g.x1; x += 100) for (const y of [g.y0, g.y1]) { P(b, x, y, Z + 0.3); P(b, x + 100, y, Z + 0.3); }
          for (let y = g.y0; y < g.y1; y += 100) for (const x of [g.x0, g.x1]) { P(b, x, y, Z + 0.3); P(b, x, y + 100, Z + 0.3); }
          fill(grid, a); fill(rim, b);
        }
      }
      if (list?.length) {
        const k = JSON.stringify(list.map((q) => [q.x0, q.x1, q.y0, q.y1]));
        if (k !== pk) {
          pk = k; const a = [], W = 3.5, Z = 7;
          const box = (x0, y0, x1, y1) => { for (const [x, y] of [[x0, y0], [x1, y0], [x1, y1], [x0, y0], [x1, y1], [x0, y1]]) P(a, x, y, Z); };
          for (const q of list) for (const v of [0, 1]) { // dashes of about 34 with gaps of 24, whole ones at the corners
            const from = v ? q.y0 : q.x0, to = v ? q.y1 : q.x1, n = Math.max(2, Math.round((to - from - 34) / 58)), step = (to - from - 34) / n;
            for (const c of v ? [q.x0, q.x1] : [q.y0, q.y1]) for (let i = 0; i <= n; i++) { const s = from + i * step; if (v) box(c - W, s, c + W, s + 34); else box(s, c - W, s + 34, c + W); }
          }
          fill(dash, a);
        }
      }
    },
  };
}

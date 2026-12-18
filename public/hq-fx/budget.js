// hq-fx/budget.js - the common light budget of the high-quality mode (docs/packages/aaa-grafik.md, points 6 and 18).
// Every effect that wants a light (muzzle flash, explosion, lantern, burning wreck, window) asks for it each frame with claim();
// the strongest MAX claims get one of the pooled point lights, the rest get none. The pool is made once when the mode goes on
// (the number of lights is part of every lit shader: it must not change from frame to frame) and removed when it goes off.
// Lights fade in and out softly, so a claim that wins or loses its place never pops.

/** How many point lights the effects share. Chosen by the AI (Ben has not confirmed it): 8, on top of the 5 flash lights of render3d.js. */
export const MAX = 8;

export function createLightBudget(THREE, parent) {
  let pool = null; const claims = []; let asked = 0, granted = 0;
  const keyOf = new Map(); // key -> pooled light, so a claim keeps its light from frame to frame
  return {
    start() {
      if (pool) return;
      pool = Array.from({ length: MAX }, () => { const l = new THREE.PointLight(0xffaa55, 0, 10, 2); l.userData.hqfx = true; parent.add(l); return { l, key: null, want: 0, cur: 0 }; });
    },
    stop() { if (!pool) return; for (const s of pool) { parent.remove(s.l); s.l.dispose(); } pool = null; keyOf.clear(); claims.length = 0; },
    /** key: stable per source (unit id, house id); p: THREE.Vector3 in world space; prio: tie-breaker on top of the intensity (1 = normal). */
    claim(key, p, color, intensity, distance, prio = 1) { if (pool && intensity > 0.01) claims.push({ key, p, color, intensity, distance, score: intensity * prio }); },
    flush(dt) {
      if (!pool) return;
      asked = claims.length;
      claims.sort((a, b) => b.score - a.score); claims.length = Math.min(claims.length, MAX);
      granted = claims.length;
      const live = new Set(claims.map((c) => c.key));
      for (const s of pool) if (s.key !== null && !live.has(s.key)) { s.want = 0; if (s.cur < 0.01) { keyOf.delete(s.key); s.key = null; } } // lost its place: fades out, then the light is free
      for (const c of claims) {
        let s = keyOf.get(c.key);
        if (!s) { s = pool.find((x) => x.key === null); if (!s) continue; s.key = c.key; s.cur = 0; keyOf.set(c.key, s); }
        s.want = c.intensity; s.l.position.copy(c.p); s.l.color.set(c.color); s.l.distance = c.distance;
      }
      const k = 1 - Math.exp(-(dt || 0.016) * 14); // about 70 ms to reach the wanted strength
      for (const s of pool) { s.cur += (s.want - s.cur) * k; s.l.intensity = s.cur < 0.005 ? 0 : s.cur; }
      claims.length = 0;
    },
    stats: () => ({ max: MAX, asked, granted }),
  };
}

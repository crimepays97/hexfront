// base-anim.js - the bases at work, frame by frame: flags, rotors, lights, flames, steam, pump jacks, the block in the derrick, the dish,
// and the machinery the buildings bring themselves (kind 'fn', see base-*.js). Called by render3d.js and by the model gallery.
import { WS } from './models3d.js';
import { WIND } from './world-plants.js';
import { PERF } from './perf.js';

const swing = [0, 0, 0, 0]; // how long each dish has been swinging
/** seen(mesh): is this in the picture? (render3d.js; without it everything moves) A flag outside it keeps its pose: every flag of both bases was bent corner by
 *  corner and given new normals in every picture, also while the camera was over the battle (3 MB of garbage a second and the work with it). */
export function animateBases(list, t, gnss, dt, seen = null) {
  const G = WIND.gust.value, amp = 0.4 + 0.6 * G, sag = 0.1 + 0.14 * Math.max(0, 1 - G); // the one wind of the picture: a gust lifts the cloth and makes it beat harder, in a lull it hangs lower
  for (const p of list) {
    if (p.kind === 'flag') {
      if (PERF.on) { if (p.still) continue; p.still = true; } else p.still = false;
      if (seen && !PERF.on && !seen(p.mesh)) continue; // performance mode: one last pose, then the flag stands still (no vertex work per frame) // the wave runs from the pole to the free end and grows on the way
      const a = p.mesh.geometry.attributes.position, b = p.base;
      for (let i = 0; i < a.count; i++) {
        const u = b[i * 3] / p.len;
        a.setZ(i, (Math.sin(t * 4.2 - u * 7 + p.phase) * 0.2 + Math.sin(t * 2.3 - u * 3 + p.phase * 1.7) * 0.07 + Math.sin(t * 9.1 - u * 13 + p.phase * 2.3) * 0.05 * u * u) * amp * p.hgt * u); // the free end also flutters fast, the edge at the pole stays put
        a.setY(i, b[i * 3 + 1] - u * u * sag * p.hgt);
      }
      a.needsUpdate = true; p.mesh.geometry.computeVertexNormals();
      continue;
    }
    if (p.kind === 'fn') { p.tick(t, dt, gnss[p.team]); continue; } // a building's own machinery (base-*.js)
    if (p.kind === 'rotor') { p.part.rotation[p.axis] = t * p.rate; continue; }
    if (p.kind === 'blink') { p.mesh.visible = Math.sin(t * 3 + p.phase * 2) > 0.1; continue; }
    if (p.kind === 'pulse') { p.mesh.scale.y = 0.75 + 0.3 * Math.sin(t * 11 + p.phase) + 0.15 * Math.sin(t * 23 + p.phase); p.mesh.scale.x = p.mesh.scale.z = 0.9 + 0.15 * Math.sin(t * 17 + p.phase); continue; }
    if (p.kind === 'steam') { p.puffs.forEach((m, j) => { const u = (t * 0.3 + p.phase * 0.37 + j / 3) % 1; m.position.set(Math.sin(u * 5 + j) * 2, u * 36 * WS, 0); m.scale.setScalar((2 + u * 7) * WS); m.material.opacity = 0.55 * (1 - u); }); continue; }
    if (p.kind === 'dish') { // swings slowly to and fro while the licence is on, stands still otherwise
      if (gnss[p.team]) p.az.rotation.y = 0.55 + 0.9 * Math.sin((swing[p.team] += dt) * 0.45);
      else p.az.rotation.y = 0.55 + 0.9 * Math.sin(swing[p.team] * 0.45);
      continue;
    }
    const q = Math.sin(t * 2.6 + p.phase);
    let lo, hi;
    if (p.kind === 'pump') { p.part.rotation.z = 0.3 * q; lo = 12; hi = 46 + 44 * Math.sin(0.3 * q) - 12; } // rod: from the well head up to the horse head
    else { const z = 30 + (p.top - 45) * (0.5 + 0.5 * Math.sin(t * 1.3 + p.phase)); p.part.position.y = z * p.rod.scale.x / 3; lo = z + 14; hi = p.top + 4; } // cable: from the block up to the crown
    const S = p.rod.scale.x / 3; // one kit unit
    p.rod.scale.y = Math.max(1, hi - lo) * S; p.rod.position.y = ((lo + hi) / 2) * S;
  }
}

// tac-new-fx.js - the strikes of tac-new.js as one sees them: the transport plane, the jumpers on their parachutes, and the mines of the own side. Looks only,
// all of it from the orders and the tick, so a rebuild or a late join draws the same. The riders of the drive-by are units, the radar scan is drawn by radar-fx.js.
import * as THREE from 'three';
import { FW } from './field-view.js';
import { f2w, WS, buildUnit } from './models3d.js';
import { buildPlane } from './gunship-fx.js';
import { current, teamShades } from './colors.js';
import { onePass } from './one-pass.js';
import { LEND } from './situation.js';
import { FALL, JUMP, MINES, PARA, canopy, paraPlane } from './tac-new.js';

const DT = 1 / 60, MAN = 2.88, GORES = 16, RIM = 128, LINE = 205, FOLD = 3.2; // drawn size of a man as on the field; canopy: radius and length of the lines in field units; seconds the silk takes to settle
const MAXM = 160, DRIFT = JUMP[JUMP.length - 1][1];
const ease = (q) => { const k = Math.max(0, Math.min(1, q)); return k * k * (3 - 2 * k); };

/** A round canopy of gores that bulge between their seams, every fourth one in the colour of the side; its origin is at the shoulders of the man. */
export function buildChute(color) {
  const g = new THREE.Group(), pos = [], col = [], RINGS = 7, SUB = 4, N = GORES * SUB, silk = [new THREE.Color('#8b8a66'), new THREE.Color('#7b7b58')], own = new THREE.Color(color), at = (r, n) => {
    const q = r / RINGS, a = (n / N) * Math.PI * 2, bulge = 1 + 0.055 * Math.sin(((n % SUB) / SUB) * Math.PI) * q, R = (0.07 + 0.93 * Math.sin(q * Math.PI * 0.5)) * RIM * bulge, y = LINE + Math.cos(q * Math.PI * 0.5) * RIM * 0.62 + (r === RINGS ? 7 * Math.sin(((n % SUB) / SUB) * Math.PI) : 0);
    return [Math.cos(a) * R * WS, y * WS, Math.sin(a) * R * WS];
  };
  for (let n = 0; n < N; n++) for (let r = 0; r < RINGS; r++) {
    const k = Math.floor(n / SUB), c = k % 4 === 0 ? own : silk[k % 2], a = at(r, n), b = at(r, n + 1), d = at(r + 1, n), e = at(r + 1, n + 1);
    for (const v of [a, e, d, a, b, e]) { pos.push(...v); col.push(c.r, c.g, c.b); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  const top = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); top.castShadow = true; g.add(top);
  const pts = []; for (let i = 0; i < GORES; i++) { const a = (i / GORES) * Math.PI * 2, s = Math.cos(a) < 0 ? -1 : 1; pts.push(s * 4 * WS, 0, 0, Math.cos(a) * RIM * WS, LINE * WS, Math.sin(a) * RIM * WS); } // to the two risers at his shoulders
  const lines = new THREE.BufferGeometry(); lines.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const ropes = new THREE.LineSegments(lines, new THREE.LineBasicMaterial({ color: 0x4c4838, transparent: true, opacity: 0.8 })); g.add(ropes);
  g.userData = { top, ropes };
  return g;
}

/** Where a jumper is at tick `now`: { x, y, z, vx, vz, s: seconds since the jump } or null before it and after the landing. */
export function jumperAt(t, m, now, w) {
  const i = now - m.at; if (i < 0 || now > m.land) return null;
  const q = Math.min(JUMP.length - 1, i), lo = Math.floor(q), f = q - lo, a = JUMP[lo], b = JUMP[Math.min(JUMP.length - 1, lo + 1)], z = a[0] + (b[0] - a[0]) * f, d = a[1] + (b[1] - a[1]) * f;
  const from = paraPlane(t, (m.at - t.tick) * DT, w), dir = from.dir, side = m.y >= t.y ? 1 : -1, k = ease((i / 60 - FALL.open) / (JUMP.length / 60 - FALL.open - 0.4)); // under the canopy he steers to his place
  const x0 = from.x + dir * d, y0 = t.y + side * 46, x1 = m.x - dir * (DRIFT - d), y1 = m.y;
  return { x: x0 + (x1 - x0) * k, y: y0 + (y1 - y0) * k, z, vx: (b[1] - a[1]) * 60, vz: (b[0] - a[0]) * 60, s: i * DT, dir };
}

const MINE = () => [[new THREE.CylinderGeometry(15, 17, 6, 14).translate(0, 3, 0), '#59603f'], [new THREE.CylinderGeometry(7.5, 8.5, 3.4, 12).translate(0, 7.4, 0), '#2c2f26']]; // the body and its pressure plate
/** One mine as a model (pictures of the cards). */
export function buildMine() { const g = new THREE.Group(); for (const [geo, color] of MINE()) { const o = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color })); o.castShadow = true; g.add(o); } return g; }

/* "Leihgabe" (Bene 02.01.2027): the vehicles of the card hang under three canopies each until they stand on the ground, where the match takes over */
const FALL_H = 1500, SIDE = 150;
function lendDrops(scene, drops) {
  return (list, tick, me) => {
    const keep = new Set();
    for (const e of list ?? []) {
      if (e.x === undefined) continue;
      const en = e.t !== me, C = teamShades(en ? current.enemy : current.own).C, keys = Object.entries(e.units).flatMap(([k, n]) => Array(n).fill(k)), left = Math.max(0, e.land - tick), q = 1 - left / (LEND.fall * 60);
      keys.forEach((k, i) => {
        const id = `${e.t}:${e.land}:${i}`; keep.add(id); let d = drops.get(id);
        if (!d) {
          const g = new THREE.Group(), car = buildUnit(k, en).group; car.scale.setScalar(MAN); g.add(car);
          for (const [x, z] of [[-70, 0], [55, 55], [55, -55]]) { const c = buildChute(C); onePass(c); c.position.set(x * WS * 0.6, 60 * WS, z * WS * 0.6); g.add(c); }
          scene.add(g); drops.set(id, (d = g));
        }
        d.position.copy(f2w(e.x, e.y + (i - (keys.length - 1) / 2) * SIDE, FALL_H * (1 - q))); // steady, as under a full canopy
        d.rotation.set(0, e.t === 0 ? 0 : Math.PI, 0); d.rotateZ(Math.sin(tick / 31 + i * 2) * 0.07);
      });
    }
    for (const [id, g] of drops) if (!keep.has(id)) { scene.remove(g); for (const c of g.children.slice(1)) for (const o of [c.userData.top, c.userData.ropes]) { o.geometry.dispose(); o.material.dispose(); } drops.delete(id); }
  };
}

export function createTacNewFx(scene) {
  const drop = lendDrops(scene, new Map());
  const planes = new Map(), jumps = new Map(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), q0 = new THREE.Quaternion(), M = new THREE.Matrix4(), P = new THREE.Vector3(), SC = new THREE.Vector3(), Q = new THREE.Quaternion();
  let mines = null, blink = null;
  const makeMines = () => {
    mines = MINE().map(([g, c]) => { const o = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: c, transparent: true }), MAXM); o.renderOrder = 4; /* after the veil of the fog: one's own mines are marked on the map, seen or not */ o.frustumCulled = false; o.count = 0; o.castShadow = true; scene.add(o); return o; });
    const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, '#fff'); r.addColorStop(0.3, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAXM * 3), 3));
    blink = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#ff4a30', size: 11, sizeAttenuation: false, map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); blink.renderOrder = 5; blink.frustumCulled = false; scene.add(blink); // the lamp: as big on the screen from any height, so the owner finds his field
  };
  const dropMan = (j) => { scene.remove(j.man, j.chute); for (const o of [j.chute.userData.top, j.chute.userData.ropes]) { o.geometry.dispose(); o.material.dispose(); } };
  /** list: the orders this viewer may see (b.tacs), tick: b.tick, me: the viewer's side. */
  return function update(list, tick, me, lend) {
    drop(lend, tick, me);
    const keepP = new Set(), keepJ = new Set(); let n = 0;
    for (const t of list ?? []) {
      const en = t.team !== me, C = teamShades(en ? current.enemy : current.own).C;
      if (t.key === 'para') {
        const s = (tick - t.tick) * DT, at = paraPlane(t, s, FW);
        if (!at.gone) {
          keepP.add(t.id); let p = planes.get(t.id);
          if (!p) { planes.set(t.id, (p = buildPlane(C))); scene.add(p); }
          p.position.copy(f2w(at.x, at.y, at.z)); p.rotation.set(0, at.dir > 0 ? 0 : Math.PI, 0);
          for (const prop of p.userData.props) prop.rotation.x = tick * 1.7;
        }
        (t.men ?? []).forEach((m, i) => {
          const after = (tick - m.land) * DT, id = t.id * 10 + i; if (tick < m.at || after > FOLD) return;
          keepJ.add(id); let j = jumps.get(id);
          if (!j) { j = { man: buildUnit('sol', en, false, true, m.key).group, chute: buildChute(C) }; onePass(j.chute); j.man.scale.setScalar(MAN); scene.add(j.man, j.chute); jumps.set(id, j); }
          const a = jumperAt(t, m, tick, FW), { top, ropes } = j.chute.userData;
          j.man.visible = !!a; // on the ground the soldier of the match takes over
          if (a) {
            const open = canopy(a.s), fall = 1 - ease((a.s - FALL.open + 0.2) / 0.9), swing = Math.exp(-Math.max(0, a.s - FALL.open) * 0.42) * 0.3 * Math.sin((a.s - FALL.open) * 2.3 + i) + 0.035 * Math.sin(a.s * 1.3 + i * 2); // he swings out under the canopy and comes to rest
            v.set(-a.vx * a.dir, -a.vz, 0).normalize(); // the silk stands against the wind of his own fall: first far behind him, then over him
            v.x += swing * open; v.z = swing * 0.6 * open * (i % 2 ? 1 : -1); v.normalize();
            q0.setFromUnitVectors(up, v);
            j.man.position.copy(f2w(a.x, a.y, a.z)); j.man.rotation.set(0, a.dir > 0 ? 0 : Math.PI, 0);
            if (fall > 0.01) j.man.rotateZ(-1.15 * fall * ease(a.s / 0.5)); // face down in the free fall
            if (open > 0) j.man.quaternion.premultiply(Q.identity().slerp(q0, 0.55 * open)); // he hangs in line with his lines
            j.chute.visible = a.s > FALL.open * 0.55;
            j.chute.position.copy(j.man.position); j.chute.position.y += 42 * WS * (1 - fall * 0.5); j.chute.quaternion.copy(q0);
            const w = 0.07 + 0.93 * open; j.chute.scale.set(w * (1 + 0.04 * Math.sin(a.s * 9) * (1 - open)), 1.12 - 0.12 * open, w); ropes.visible = true;
          } else { // the silk sinks down beside him and lies there
            const k = ease(after / 1.5), fade = ease((after - 2.2) / 1); ropes.visible = k < 0.5; j.chute.visible = true;
            j.chute.position.copy(f2w(m.x - (t.team === 0 ? 1 : -1) * 70 * k, m.y + 30 * k, 3)); j.chute.quaternion.setFromAxisAngle(v.set(0, 0, 1), (t.team === 0 ? 1 : -1) * 0.5 * Math.sin(k * Math.PI));
            j.chute.scale.set(1 - 0.18 * k, Math.max(0.03, (1 - k) * (1 - k)), 1 - 0.3 * k); j.chute.position.y -= 4 * fade * WS;
            top.material.transparent = fade > 0; top.material.opacity = 1 - fade;
          }
        });
      } else if (t.key === 'mines' && t.mines?.length) {
        if (!mines) makeMines();
        const age = (tick - t.tick) * DT, left = MINES.arm + MINES.secs - age, size = Math.min(1, age / 0.5) * Math.min(1, Math.max(0, left)), on = age < MINES.arm || tick % 60 < 30 /* steady while it arms, then blinking */;
        for (const m of t.mines) {
          if (n >= MAXM) break;
          P.copy(f2w(m.x, m.y, 0.5)); M.compose(P, Q.setFromAxisAngle(up, m.x * 0.7), SC.setScalar(Math.max(0.001, size) * WS * 1.35));
          for (const o of mines) o.setMatrixAt(n, M);
          blink.geometry.attributes.position.setXYZ(n, P.x, on ? P.y + 9 * WS : -1e5, P.z); n++;
        }
      }
    }
    for (const [id, p] of planes) if (!keepP.has(id)) { scene.remove(p); planes.delete(id); }
    for (const [id, j] of jumps) if (!keepJ.has(id)) { dropMan(j); jumps.delete(id); }
    if (mines) { for (const o of mines) { o.count = n; o.visible = n > 0; o.instanceMatrix.needsUpdate = true; } blink.visible = n > 0; blink.geometry.setDrawRange(0, n); blink.geometry.attributes.position.needsUpdate = true; }
  };
}

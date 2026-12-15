// model-view.js - development view of the soldier models side by side: every weapon, big, walking or standing, with the head turned.
// Open /model-view.html?walk=1&look=0.8&yaw=0.6&zoom=1&aim=0 (w=ak shows one soldier only). Not part of the game.
// mv=65: his speed in field units/s (30 = walk, 65 = run, 180 = sprint); turn=1.57: every man turned on the spot (front), 3.14 (back);
// cycle=8: one soldier in 8 phases of one stride, frozen; k=mg|mgx|tec shows that unit instead (its gunners use the same body); calls=1 logs draw calls.
import * as THREE from 'three';
import { buildUnit, poseUnit } from './models3d.js';

const q = new URLSearchParams(location.search), num = (k, d) => (q.has(k) ? Number(q.get(k)) : d);
const CYC = num('cycle', 0); // cycle=6: one soldier (w=) in 6 phases of one step, side by side, time frozen
const KEYS = CYC ? Array(CYC).fill((q.get('w') || 'ak').split(',')[0]) : q.get('w') ? q.get('w').split(',') : ['uzi', 'ak', 'snp', 'gl', 'flame', 'jav'];
const cv = document.getElementById('cv'), r = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.shadowMap.enabled = true;
const sc = new THREE.Scene(); sc.background = new THREE.Color('#d8c9a8');
sc.add(new THREE.HemisphereLight('#fff4dd', '#8a7a58', 1.3));
const dl = new THREE.DirectionalLight('#ffffff', 2.4); dl.position.set(-3, 6, 4); dl.castShadow = true; sc.add(dl);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(10, 4), new THREE.MeshLambertMaterial({ color: '#c9b78e' })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; sc.add(ground);
const cam = new THREE.PerspectiveCamera(30, 1, 0.01, 100);
const GAP = CYC ? 0.3 : 0.2; // one soldier is about 0.18 tall (field units * S)
const UNIT = q.get('k') || 'sol', TURN = num('turn', 0), MV = num('mv', 30);
const men = (UNIT === 'sol' ? KEYS : [UNIT]).map((w, i) => {
  const m = UNIT === 'sol' ? buildUnit('sol', q.get('team') === '1', false, w !== 'none', w === 'none' ? '' : w) : buildUnit(UNIT, q.get('team') === '1');
  m.group.rotation.y = TURN;
  m.group.position.x = (i - (KEYS.length - 1) / 2) * GAP; m.w = w; sc.add(m.group); return m;
});
let yaw = num('yaw', 0.5), pitch = num('pitch', 0.25), zoom = num('zoom', 1);
cv.addEventListener('pointermove', (e) => { if (e.buttons) { yaw -= e.movementX * 0.01; pitch = Math.max(0, Math.min(1.3, pitch + e.movementY * 0.008)); } });
cv.addEventListener('wheel', (e) => { zoom *= e.deltaY > 0 ? 1.1 : 0.9; });
const walk = num('walk', 0), look = num('look', 0), aim = num('aim', 0);
const frame = (now) => {
  const W = innerWidth, H = innerHeight; r.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix();
  const span = Math.max(0.3, KEYS.length * GAP), dist = (span * 1.1 + 0.3) / zoom;
  cam.position.set(Math.sin(yaw) * Math.cos(pitch) * dist, 0.07 + Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist); cam.lookAt(0, 0.07, 0);
  men.forEach((m, i) => {
    const t = now / 1000 + i * 0.37;
    m.mv = walk ? MV : 0; m.dist = walk ? t * MV : 0; m.gph = CYC ? (i / CYC) * 6.2832 : undefined; m.s1 = CYC ? 0 : (i * 0.37) % 1; m.s2 = CYC ? 0.5 : (i * 0.61) % 1; m.gv = CYC ? 0 : i;
    poseUnit(m, { ang: 0, ta: 0, rc: num('rc', 0), tg: aim ? {} : undefined, lk: look ? look * Math.sin(now / 900 + i) : 0 }, now);
  });
  r.render(sc, cam); if (q.has('calls')) document.title = 'calls ' + r.info.render.calls + ' tris ' + r.info.render.triangles; requestAnimationFrame(frame);
};
requestAnimationFrame(frame);

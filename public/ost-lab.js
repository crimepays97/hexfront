// ost-lab.js - the viewing page of the style probe "Ost" (docs/packages/welt-ost.md): a quarter of a late-autumn ghost town in real metres. Development only,
// nothing of the game loads it. ?cam=x,z,dist,yaw,pitch sets the view, ?shot=1 hides the bar, ?t=seconds runs the world on before the first picture.
import * as THREE from 'three';
import { Kit, rng } from './ost/kit.js';
import { loadPhotos, plainTex, skyEnv } from './ost/tex.js';
import { makeCtx } from './ost/build.js';
import { createGround } from './ost/ground.js';
import { buildDistrict } from './ost/district.js';
import { PHOTOS, std, makeMats } from './ost/mats.js';
import * as river from './ost/river.js';
import { LOOK } from './ost/look.js';

const q = new URLSearchParams(location.search), cv = document.getElementById('cv'), info = document.getElementById('info');
if (q.get('shot')) document.body.classList.add('shot');
const opt = async (path) => { try { return await import(path); } catch (e) { console.warn('ost: without', path, e.message); return null; } };
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 1, 4000);
const AIR = new THREE.Color(LOOK.air); scene.background = AIR;
const sun = new THREE.DirectionalLight(LOOK.sunCol, LOOK.sun), SUN = new THREE.Vector3(-0.62, 0.42, 0.55).normalize(); sun.position.copy(SUN).multiplyScalar(500); sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -440, right: 440, top: 440, bottom: -440, near: 50, far: 1200 }); sun.shadow.mapSize.set(8192, 8192); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.25; sun.shadow.radius = 3;
scene.add(sun, sun.target, new THREE.HemisphereLight(LOOK.sky, LOOK.earth, LOOK.hemi));

await loadPhotos(PHOTOS);
scene.environment = skyEnv(renderer); scene.environmentIntensity = LOOK.env;
const mats = makeMats();
const ground = createGround(renderer); scene.add(ground.mesh);
const K = new Kit(), C = makeCtx(K, mats), [props, trees] = await Promise.all([opt('./ost/props.js'), opt('./ost/trees.js')]);
props?.materials?.(mats, std, plainTex); trees?.materials?.(mats); river.materials(mats, std);
const town = buildDistrict(C, ground, props, trees, 7); ground.done(); scene.add(K.build(mats));
const post = (await opt('./ost/post.js'))?.createPost(renderer, scene, cam, { sun: SUN, air: AIR });
const fxm = await opt('./ost/fx.js'), fx = fxm?.createFx({ scene, renderer, ground, sun: SUN, post, town, mats });
if (!post) scene.fog = new THREE.FogExp2(AIR, 0.0022);

// ---- the view: a point on the ground, a distance, two angles ----
const VIEWS = [[0, 60, 260, 0.5, 0.7], [0, 125, 110, 0.6, 0.45], [-110, 262, 170, 2.7, 0.75], [120, -270, 190, 0.4, 0.75], [-141, 70, 230, 0.5, 0.86], [0, 0, 800, 0.2, 1.1]];
let vi = 0; const V = { x: 0, z: 0, d: 200, yaw: 0, pitch: 0.8 }, setView = (a) => Object.assign(V, { x: +a[0], z: +a[1], d: +a[2], yaw: +a[3], pitch: +a[4] });
setView(q.get('cam') ? q.get('cam').split(',') : VIEWS[+(q.get('view') || 0)]);
const place = () => { const ch = Math.cos(V.pitch) * V.d; cam.position.set(V.x + Math.sin(V.yaw) * ch, Math.sin(V.pitch) * V.d, V.z + Math.cos(V.yaw) * ch); cam.lookAt(V.x, 0, V.z); };
let drag = null; cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, b: e.button, moved: 0 }; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
  if (drag.b === 2) { V.yaw -= dx * 0.005; V.pitch = Math.min(1.5, Math.max(0.08, V.pitch + dy * 0.004)); } else { const k = V.d * 0.0016; V.x -= (Math.cos(V.yaw) * dx + Math.sin(V.yaw) * dy / Math.sin(V.pitch)) * k; V.z -= (-Math.sin(V.yaw) * dx + Math.cos(V.yaw) * dy / Math.sin(V.pitch)) * k; } });
const ray = new THREE.Raycaster(), groundAt = (e) => { ray.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), cam); const t = -ray.ray.origin.y / ray.ray.direction.y; return t > 0 ? ray.ray.origin.clone().addScaledVector(ray.ray.direction, t) : null; };
let last = new THREE.Vector3(-70, 0, 92);
cv.addEventListener('pointerup', (e) => { if (drag && drag.moved < 5 && drag.b === 0) { const p = groundAt(e); if (p) { last = p; fx?.explode(p.x, p.z, 1); } } drag = null; });
cv.addEventListener('wheel', (e) => { V.d = Math.min(900, Math.max(12, V.d * Math.exp(e.deltaY * 0.001))); e.preventDefault(); }, { passive: false });
const nextView = () => setView(VIEWS[(vi = (vi + 1) % VIEWS.length)]);
document.getElementById('view').onclick = nextView; document.getElementById('boom').onclick = () => fx?.explode(V.x, V.z, 1); document.getElementById('smoke').onclick = () => fx?.grenade(last.x, last.z);
addEventListener('keydown', (e) => { if (e.key === 'v') nextView(); if (e.key === 'n') fx?.grenade(last.x, last.z); });
const fit = () => { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); post?.resize(w, h, renderer.getPixelRatio()); }; addEventListener('resize', fit); fit();

let t = 0, prev = performance.now(), frames = 0, acc = 0;
const step = (dt) => { t += dt; ground.uniforms.uTime.value = t; trees?.windTick?.(t); river.waterTick(t); fx?.update(dt, t); };
for (const e of (q.get('boom') || '').split(';').filter(Boolean)) { const [x, z, at, s] = e.split(',').map(Number); (window.__booms ||= []).push({ x, z, at: at || 0, s: s || 1 }); }
for (const e of (q.get('gren') || '').split(';').filter(Boolean)) { const [x, z, at] = e.split(',').map(Number); (window.__booms ||= []).push({ x, z, at: at || 0, g: 1 }); }
const warm = +(q.get('t') || 0); let tw = 0; const due = () => { for (const b of window.__booms || []) if (!b.done && tw >= b.at) { b.done = 1; b.g ? fx?.grenade(b.x, b.z) : fx?.explode(b.x, b.z, b.s); } };
for (; tw < warm; tw += 1 / 30) { due(); step(1 / 30); ground.tracks.flush(); } due();
const follow = q.get('follow');
const frame = (now) => { if (follow && fx) { const g = follow === 'men' ? fx.men[2].group : fx.mover.group; V.x = g.position.x; V.z = g.position.z; } const dt = q.get('freeze') ? 0 : Math.max(0, Math.min(0.05, (now - prev) / 1000)); prev = now; step(dt); window.__ostCam ? window.__ostCam(cam) : place(); ground.tracks.flush(); /* __ostCam: a picture tool sets its own camera (tools/faction-scenes/ost-shots.mjs) */ post ? post.render(t) : renderer.render(scene, cam);
  acc += dt; if (++frames >= 30) { info.textContent = `${Math.round(frames / acc)} Bilder/s · ${renderer.info.render.triangles.toLocaleString('de-DE')} Dreiecke`; frames = 0; acc = 0; } window.__ostReady = true; requestAnimationFrame(frame); };
window.__ost = { V, setView, fx, ground, scene, cam, town, post, mats, renderer, sun }; requestAnimationFrame(frame);

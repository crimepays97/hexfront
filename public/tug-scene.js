// tug-scene.js - the picture of the mode "Tauziehen": the lane with its backdrop (a map of the editor), the two head quarters (flat roofed houses of the game,
// marked in the team colour), the workers behind them, the marks on the lane and the fire trenches (tug-look*.js). Looks only, nothing here touches the rules. The stage is the one of the map editor (map-view3d.js, unit-stage.js).
import * as THREE from 'three';
import { createMapScene } from './map-view3d.js';
import { CELL, keyOf, newMap, houseOf, paint } from './map-data.js';
import { houseMesh } from './map-models.js';
import { WS, f2w } from './models3d.js';
import { buildWorkerShow } from './yard-crew.js';
import { current } from './colors.js';
import { PERF } from './perf.js';
import { TUG, tugRules } from './tug-cards.js';
import { PAD, backdrop, riverCells } from './tug-look.js';
import { createEveningLight, createLane, createTrenches, createBattle, createKeeps } from './tug-look-fx.js';
import { createField } from './tug-field.js';
import { createLines } from './tug-lines.js';
import { SMOKE_CUT } from './real-fx.js';
import { dressMap } from './tug-field-map.js';

const WORKER_SCALE = 2.88; // as the units (render3d.js USC)
const FACTIONS = ['aegis', 'krasny']; // the look of the two sides (AI's choice)
/** The house of a side as an item of a map: one storey, so that its roof is flat and free for the emplacements. */
const hqItem = (team, w, ch) => ({ a: 'house22', x: team ? w - TUG.hqX : TUG.hqX, y: ch / 2, r: 0, s: 6, fl: 1 });
/** The map of the scene: larger than the lane (tug-look.js), the lane lies in it PAD.x from the left and PAD.top from the back. */
function lane(rules, ch) {
  const map = newMap(rules.w + 2 * PAD.x, PAD.top + ch + PAD.bottom); // no road on the lane: its ruts in every cell ruled it like lined paper
  if (!PERF.on) for (const [c, r] of riverCells(rules.w, CELL)) paint(map, 'water', 'water', keyOf(c, r));
  map.items = backdrop(rules.w, ch, rules.trench, PERF.on).map(([a, x, y, r, fl], i) => ({ a, x: x + PAD.x, y: y + PAD.top, r, s: 101 + i * 7, ...(fl ? { fl } : {}) }));
  dressMap(map, rules.w, ch, PAD, PERF.on, rules.damBreak?.at);
  return map;
}

/** The rim in the team colour round the roof and the flag at its back corner. */
function teamMarks(house, team, top, own) {
  const g = new THREE.Group(), mat = new THREE.MeshLambertMaterial({ color: own ? current.own : current.enemy, side: THREE.DoubleSide });
  const box = (w, h, d, x, y, z, m = mat) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w * WS, h * WS, d * WS), m); o.position.set(x * WS, y * WS, z * WS); o.castShadow = true; g.add(o); return o; };
  const { hw, hh } = house;
  for (const s of [-1, 1]) { box(2 * hw + 6, 9, 7, 0, top - 14, s * hh); box(7, 9, 2 * hh + 6, s * hw, top - 14, 0); }
  const pole = new THREE.MeshLambertMaterial({ color: 0x2b261f }), x = (team ? 1 : -1) * (hw - 8), z = -hh + 8;
  box(4, 130, 4, x, top + 65, z, pole);
  box(56, 34, 2, x + (team ? -30 : 30), top + 110, z);
  return { g, mats: [mat, pole] };
}

/** The height of the flat roof of a house mesh, in field units: what stands higher than most of its roof (parapet, props) does not count. */
function roofOf(mesh, c) {
  mesh.updateMatrixWorld(true);
  const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), from = new THREE.Vector3(), hits = [];
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
    ray.set(from.set(i * c.hw * 0.3 * WS, 50, j * c.hh * 0.3 * WS), down);
    const h = ray.intersectObject(mesh.levels[0].object, true)[0];
    if (h) hits.push(h.point.y / WS);
  }
  hits.sort((a, b) => a - b);
  return hits.length ? hits[hits.length >> 1] : 100;
}

/** me: the seat of this browser; its house and trench wear the own colour. v2: the long lane of the new rules (b.tug.v2). */
export function createTugScene(me = 0, v2 = false) {
  const rules = tugRules(v2), ch = rules.ch ?? TUG.ch, map = lane(rules, ch), scene = createMapScene(() => map);
  scene.root.position.set(-PAD.x * WS, 0, -PAD.top * WS); // the lane of the map lies where the lane of the match is
  const own = new THREE.Group(); own.position.set(PAD.x * WS, 0, PAD.top * WS); scene.root.add(own); // everything in here stands in the field units of the match
  const ground = createLane(rules.w, ch), trenches = createTrenches(rules.trench, me), light = createEveningLight();
  own.add(ground.group, trenches.group);
  // the light and the haze of the evening, for as long as the scene is in the picture
  let ctx = null;
  const { attach, detach, frame } = scene;
  scene.attach = (c) => { SMOKE_CUT.on = true; attach(c); ctx = c; light.on(c.scene); };
  scene.detach = () => { SMOKE_CUT.on = false; light.off(); ctx = null; detach(); };
  scene.frame = (st, now) => { frame(st, now); if (ctx) light.haze(ctx.scene, ctx.dist()); };
  const marks = [], roof = [0, 0], base = [];
  const houses = [0, 1].map((team) => {
    const c = houseOf(hqItem(team, rules.w, ch)), body = houseMesh(c), top = roofOf(body, c), m = teamMarks(c, team, top, team === me), g = new THREE.Group();
    g.add(body, m.g); g.position.copy(f2w(c.x, c.y)); own.add(g);
    marks.push(...m.mats); roof[team] = top; base[team] = { hw: c.hw, hh: c.hh, top };
    return g;
  });
  const battle = createBattle(me), keeps = createKeeps(me, base, battle.burst);
  const field = createField(rules, rules.w, ch), lines = createLines(rules, rules.w, ch, me);
  own.add(battle.group, keeps.group, field.group, lines.group);
  const crews = [[], []];
  /** n workers of a side stand behind their house (two files of three). */
  function workers(team, n) {
    const list = crews[team], dir = team ? -1 : 1;
    while (list.length < n) {
      const i = list.length, w = buildWorkerShow(FACTIONS[team]), x = (team ? rules.w - TUG.hqX : TUG.hqX) - dir * (135 + Math.floor(i / 3) * 75), y = ch / 2 - 110 + (i % 3) * 110;
      w.group.scale.setScalar(WORKER_SCALE); w.group.position.copy(f2w(x, y)); w.group.rotation.y = team ? 0 : Math.PI; // the rock lies away from the house
      w.lag = i * 730; // not all pickaxes at once
      own.add(w.group); list.push(w);
    }
  }
  return {
    scene, map, roof,
    workers,
    /** Before each picture: the workers swing, a fallen house sinks into itself, the trenches and the marks follow the match. fallen: [bool, bool]; b: the match, may be missing. */
    frame(now, dt, fallen, b) {
      ground.frame(b); trenches.frame(b, dt, ctx?.camera); field.frame(b, dt); lines.frame(b, dt);
      for (const list of crews) for (const w of list) w.pose(now + w.lag);
      scene.root.traverse((o) => { if (o.isLineSegments) o.visible = false; }); // grid and rim belong to the editor
      houses.forEach((h, team) => { h.scale.y = fallen[team] ? Math.max(0.22, h.scale.y - dt * 0.6) : 1; });
      battle.frame(b, dt, ctx?.camera);
      keeps.frame(b, dt, fallen, houses.map((h) => h.scale.y));
      roof.forEach((_, team) => { roof[team] = base[team].top + keeps.lift(team); });
    },
    dispose() {
      light.off();
      own.remove(ground.group, trenches.group, battle.group, keeps.group, field.group, lines.group); lines.dispose(); ground.dispose(); trenches.dispose(); battle.dispose(); keeps.dispose(); field.dispose();
      own.traverse((o) => o.geometry?.dispose());
      for (const m of marks) m.dispose();
      scene.root.remove(own); scene.dispose();
    },
  };
}

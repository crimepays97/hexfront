// tug-scene.js - the picture of the mode "Tauziehen": the lane with its backdrop (a map of the editor), the two head quarters (flat roofed houses of the game,
// marked in the team colour) and the workers behind them. Looks only, nothing here touches the rules. The stage is the one of the map editor (map-view3d.js, unit-stage.js).
import * as THREE from 'three';
import { createMapScene } from './map-view3d.js';
import { CELL, keyOf, newMap, houseOf, paint } from './map-data.js';
import { houseMesh } from './map-models.js';
import { WS, f2w } from './models3d.js';
import { buildWorkerShow } from './yard-crew.js';
import { current } from './colors.js';
import { TUG } from './tug-cards.js';

const WORKER_SCALE = 2.88; // as the units (render3d.js USC)
const FACTIONS = ['aegis', 'krasny']; // the look of the two sides (AI's choice)
/** The house of a side as an item of a map: one storey, so that its roof is flat and free for the emplacements. */
const hqItem = (team) => ({ a: 'house22', x: team ? TUG.w - TUG.hqX : TUG.hqX, y: TUG.ch / 2, r: 0, s: 6, fl: 1 });
/** What stands behind (negative y: away from the camera) and beside the lane: [asset, x, y, turn, storeys]. */
const BACKDROP = [
  ['house21', 250, -330, 0, 1], ['palm', 470, -200], ['house11', 640, -390, 0, 1], ['crateStack', 760, -130], ['house22', 960, -440, 0, 2], ['datePalm', 1120, -210], ['dryShrub', 1260, -110],
  ['house32', 1450, -520, 0, 1], ['palm', 1620, -240], ['house11', 1800, -330, 0, 2], ['barrels', 1930, -130], ['house21', 2150, -420, 0, 1], ['datePalm', 2330, -220], ['house11', 2520, -300, 0, 1],
  ['grove', -260, -250], ['grove', 2960, -270], ['palm', -330, 80], ['palm', 3030, 90], ['house22', -80, -560, 0, 1], ['house22', 2780, -560, 0, 1], ['house32', 700, -760, 0, 2], ['house22', 2000, -780, 0, 2],
  ...[['rocks', 420, 140], ['bush', 900, 200], ['carWreck', 1380, 160], ['rocks', 1900, 220], ['dryShrub', 2350, 140], ['agave', 120, 190], ['palm', -250, 60], ['palm', 2950, 80]].map(([a, x, y]) => [a, x, TUG.ch + y]), // in front of the lane
];

function lane() {
  const map = newMap(TUG.w, TUG.ch);
  for (let c = 0; c < TUG.w / CELL; c++) for (let r = 1; r < TUG.ch / CELL - 1; r++) paint(map, 'road', 'dirt', keyOf(c, r)); // the beaten way of the lane
  map.items = BACKDROP.map(([a, x, y, r = 0, fl], i) => ({ a, x, y, r, s: 101 + i * 7, ...(fl ? { fl } : {}) }));
  return map;
}

/** The rim in the team colour round the roof and the flag at its back corner. */
function teamMarks(house, team, top) {
  const g = new THREE.Group(), mat = new THREE.MeshLambertMaterial({ color: team ? current.enemy : current.own, side: THREE.DoubleSide });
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

export function createTugScene() {
  const map = lane(), scene = createMapScene(() => map);
  const own = new THREE.Group(); scene.root.add(own);
  const marks = [], roof = [0, 0];
  const houses = [0, 1].map((team) => {
    const c = houseOf(hqItem(team)), body = houseMesh(c), top = roofOf(body, c), m = teamMarks(c, team, top), g = new THREE.Group();
    g.add(body, m.g); g.position.copy(f2w(c.x, c.y)); own.add(g);
    marks.push(...m.mats); roof[team] = top;
    return g;
  });
  const crews = [[], []];
  /** n workers of a side stand behind their house (two files of three). */
  function workers(team, n) {
    const list = crews[team], dir = team ? -1 : 1;
    while (list.length < n) {
      const i = list.length, w = buildWorkerShow(FACTIONS[team]), x = (team ? TUG.w - TUG.hqX : TUG.hqX) - dir * (135 + Math.floor(i / 3) * 75), y = TUG.ch / 2 - 110 + (i % 3) * 110;
      w.group.scale.setScalar(WORKER_SCALE); w.group.position.copy(f2w(x, y)); w.group.rotation.y = team ? 0 : Math.PI; // the rock lies away from the house
      w.lag = i * 730; // not all pickaxes at once
      own.add(w.group); list.push(w);
    }
  }
  return {
    scene, map, roof,
    workers,
    /** Before each picture: the workers swing, a fallen house sinks into itself. fallen: [bool, bool]. */
    frame(now, dt, fallen) {
      for (const list of crews) for (const w of list) w.pose(now + w.lag);
      scene.root.traverse((o) => { if (o.isLineSegments) o.visible = false; }); // grid and rim belong to the editor
      houses.forEach((h, team) => { h.scale.y = fallen[team] ? Math.max(0.22, h.scale.y - dt * 0.6) : 1; });
    },
    dispose() {
      own.traverse((o) => o.geometry?.dispose());
      for (const m of marks) m.dispose();
      scene.root.remove(own); scene.dispose();
    },
  };
}

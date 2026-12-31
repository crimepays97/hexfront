// map-vostokgorod.mjs - writes the copy of the map "Vostokgorod" for the map editor (public/maps/vostokgorod.json, Bene 31.12.2026). Tool only, no part of the game.
//   node tools/map-vostokgorod.mjs [address of the running dev server]
// The town is built once in a browser by its own code (ost/district.js) into nothing; while that runs, every tree, car and piece of furniture is noted where it is set, and the painted
// ground is read off. So the copy has each thing at its place. The map itself (maps/vostokgorod.js) stays as it is: the community map of that name plays it.
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
import { ASSETS } from '../public/map-assets.js';
import { cleanMap, newMap, keyOf } from '../public/map-data.js';
import { turnPoint } from '../public/map-town.js';
import { GROUNDS, GP, BLOCK, SPAN, pack } from '../public/map-ground.js';
import { PLAN, RIVER, BRIDGES, riverX, inRiver, MASTS } from '../public/ost/plan.js';
import { W, H, AVENUE, toField, fromField } from '../public/maps/vostokgorod.js';

const B = process.argv[2] ?? 'http://127.0.0.1:8797', NOTED = ['lamp', 'bench', 'kiosk', 'busStop', 'bins', 'playground', 'column', 'hydrant', 'container', 'drums', 'crates', 'blocks', 'rubble', 'hedgehog', 'car', 'tree', 'bush'];
const br = await chromium.launch({ channel: 'chrome', headless: true }), p = await br.newPage(); p.on('pageerror', (e) => console.log('page:', e.message));
await p.route(/\/ost\/(props|trees|cars)\.js/, async (r) => {
  const a = await r.fetch(); let t = await a.text();
  t = t.replace(/export function (\w+)\((.*?)\) \{/g, (m, n, args) => (NOTED.includes(n) ? `${m} if (window.__note) { window.__note(${JSON.stringify(n)}, ${args.replace(/ = [^,]+/g, '')}); return; }` : m));
  await r.fulfill({ response: a, body: t });
});
await p.goto(B + '/ost-lab.html'); await p.waitForTimeout(1500); // (any page with the import map)
const got = await p.evaluate(async ([w, h, gp]) => {
  const [d, g, tr, pr, tex, mm] = await Promise.all(['district', 'ground', 'trees', 'props', 'tex', 'mats'].map((n) => import(`/ost/${n}.js`))); await tex.loadPhotos(mm.PHOTOS);
  const any = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? function* () {} : any), apply: () => any, set: () => true }), list = [];
  window.__note = (n, K, ...a) => { a = a.filter((q) => typeof q !== 'function' && q !== any && !(q && q.G)); list.push([n, ...a.map((q) => (typeof q === 'number' || typeof q === 'string' ? q : q && typeof q === 'object' && !Array.isArray(q) && !q.rect ? { type: q.type, state: q.state } : null))]); };
  const rd = { getRenderTarget: () => null, setRenderTarget() {}, setClearColor() {}, clear() {}, render() {}, capabilities: { getMaxAnisotropy: () => 1 } };
  const ground = g.createGround(rd), kit = await import('/ost/kit.js'), build = await import('/ost/build.js'), mats = mm.makeMats(), C = build.makeCtx(new kit.Kit(), mats);
  d.buildDistrict(C, ground, pr, tr, 7, { near: true });
  const at = ground.G.reader(), cols = Math.ceil(w / gp), rows = Math.ceil(h / gp), out = []; // asphalt, slabs, mud, gravel at every point of the painted ground of the editor
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) out.push(at((i + 0.5) * gp / 34 - 450, (j + 0.5) * gp / 34 - 318).slice(0, 4).map((v) => Math.round(Math.max(0, Math.min(1, v)) * 9)).join(''));
  return { list, cols, rows, ground: out.join('') };
}, [W, H, GP]);
await br.close();

const map = newMap(1000, 1000); map.w = W; map.h = H; map.name = 'Vostokgorod'; const deg = (t) => ((Math.round((-t * 180) / Math.PI) % 360) + 360) % 360, count = {};
const put = (a, x, y, r, s) => { map.items.push({ a, x: Math.round(x), y: Math.round(y), r, s }); count[a] = (count[a] ?? 0) + 1; };
// ---- the buildings: the very ones of the plan (kind, length, front and dice) ----
for (const q of PLAN) {
  const key = (o) => JSON.stringify([o.sections, o.look, o.roof, o.mural, o.len, o.n].map((v) => v ?? null)), a = Object.values(ASSETS).find((e) => e.east?.kind === q.kind && key(e.east.o) === key(q.kind === 'k5' ? { look: 'panel', ...q.o } : q.o)); if (!a) throw new Error('no piece for ' + JSON.stringify(q));
  const r = deg(q.turn), [ox, oy] = turnPoint(a.east.parts[0][0], a.east.parts[0][1], r), [x, y] = toField(q.x, q.z); put(a.id, x - ox, y - oy, r, q.o.seed - 1);
}
for (const [x, z] of MASTS) put('radioMast', ...toField(x, z), 0, 0);
// ---- what stands between them (nothing in the river, nothing on a bridge) ----
const ARGS = { lamp: 'eastLamp', bench: 'eastBench', kiosk: 'eastKiosk', busStop: 'eastBusStop', bins: 'eastBins', playground: 'eastPlayground', column: 'eastColumn', hydrant: 'eastHydrant', container: 'eastContainer', drums: 'eastDrums', crates: 'eastCrates', blocks: 'eastBlocks', rubble: 'eastRubble', hedgehog: 'hedgehog', bush: 'eastBush' };
const TREE = { poplar: 'eastPoplar', birch: 'eastBirch', linden: 'eastLinden', sapling: 'eastSapling', dead: 'eastDeadTree' }, CAR = { sedan: 'eastSedan', wagon: 'eastWagon', mini: 'eastMini', hatch: 'eastHatch', van: 'eastVan', truck: 'eastTruck' };
got.list.forEach(([n, ...a], i) => {
  const nums = a.filter((v) => typeof v === 'number'), [x, z] = nums, o = a.find((v) => v && typeof v === 'object') ?? {}, [fx, fy] = toField(x, z); if (inRiver(x, z, 0.5, true) || fx < 30 || fy < 30 || fx > W - 30 || fy > H - 30) return;
  if (n === 'tree') return put(TREE[a.find((v) => typeof v === 'string')], fx, fy, 0, i);
  if (n === 'car') return put(o.state === 'burnt' ? (o.type === 'truck' ? 'eastTruckBurnt' : 'eastCarBurnt') : o.state === 'flat' && o.type === 'sedan' ? 'eastCarFlat' : o.state === 'blocks' ? 'eastCarBlocks' : CAR[o.type ?? 'sedan'], fx, fy, deg(nums[2] ?? 0), i);
  put(ARGS[n], fx, fy, ['column', 'hydrant', 'drums', 'rubble', 'bush'].includes(n) ? 0 : deg(nums[2] ?? 0), i);
});
// ---- the river with its three bridges ----
const KIND = { beam: 'stone', steel: 'steel', stone: 'stone' };
for (let c = 0; c < W / 100; c++) for (let r = 0; r < H / 100; r++) { const [x, z] = fromField(c * 100 + 50, r * 100 + 50); if (Math.abs(x - riverX(z)) >= RIVER.bank) continue; map.layers.water[keyOf(c, r)] = 'water'; const b = BRIDGES.find((q) => Math.abs(z - q.z) < q.hw); if (b) map.layers.bridge[keyOf(c, r)] = KIND[b.kind]; }
// ---- the streets that carry the traffic as roads of the editor, all other paving as painted ground ----
map.roads = [[3, 0, AVENUE, W, AVENUE], [2, -251, 0, -251, H], [2, 219, 0, 219, H], [2, 0, -150, W, -150], [2, -251, 41, 169, 41]].map(([n, a, b, c, d], i) => ({ k: 'aegis', n, p: i === 1 || i === 2 ? [[toField(a, 0)[0], 0], [toField(c, 0)[0], H]] : i === 4 ? [toField(a, b), toField(c, d)] : [[0, toField(0, b)[1]], [W, toField(0, d)[1]]] })).map((q) => ({ ...q, p: q.p.map((e) => e.map(Math.round)) }));
const mat = Object.fromEntries(GROUNDS.map((q) => [q.key, q.id])), N = BLOCK * BLOCK; map.ground = {};
const soft = (x, y, s) => { const u = x / s, v = y / s, i = Math.floor(u), j = Math.floor(v), e = (t) => t * t * (3 - 2 * t), h = (a, b) => { let k = Math.imul(a, 374761393) ^ Math.imul(b, 668265263); k = Math.imul(k ^ (k >>> 13), 1274126177); return ((k ^ (k >>> 16)) >>> 0) / 4294967296; }, a = e(u - i), b = e(v - j); return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; };
for (let c = 0; c * SPAN < W; c++) for (let r = 0; r * SPAN < H; r++) {
  const a = new Uint8Array(4 * N);
  for (let j = 0; j < BLOCK; j++) for (let i = 0; i < BLOCK; i++) {
    const u = c * BLOCK + i, v = r * BLOCK + j, k = j * BLOCK + i; if (u >= got.cols || v >= got.rows) continue;
    const at = (v * got.cols + u) * 4, [as, sl, mu, gr] = [0, 1, 2, 3].map((q) => +got.ground[at + q]), x = u * GP, y = v * GP, wood = soft(x, y, 2600) * 0.6 + soft(x + 9000, y, 700) * 0.4, leaves = Math.round(Math.max(0, Math.min(1, (wood - 0.35) / 0.4)) * 3) * 14; // sparse meadow that runs out softly into fallen leaves
    const top = as >= 5 ? mat.asphalt : sl >= 5 ? mat.slabs : gr >= 5 ? mat.gravel : mu >= 5 ? mat.earth : 0; if (top) { a[k] = top; a[2 * N + k] = 63; } else { const l = [[mat.meadow, 63 - leaves], [mat.forest, leaves]].filter((q) => q[1]).sort((p, q) => p[0] - q[0]); l.forEach(([m, s], q) => { a[q * N + k] = m; a[(q + 2) * N + k] = s; }); }
  }
  map.ground[keyOf(c, r)] = pack(a);
}
map.bases = [0, 1].map(() => ({ y: toField(0, AVENUE)[1], w: 3000 }));
const out = cleanMap(map), text = JSON.stringify(out); writeFileSync('public/maps/vostokgorod.json', text);
console.log(`${text.length} bytes, ${out.w} x ${out.h}, ${out.items.length} of ${map.items.length} pieces`, JSON.stringify(count));

// ost/district.js - the town "Ost", laid out the way such towns were planned: an avenue with the shop and the bus stop, rows of five-storey houses with their entrances
// to the yard lane and their balconies to the green, the school, towers at the back, and behind the last road what kept it all running: the boiler house, the garages, the
// works, the pipes. A river divides it (river.js); the hospital has the south of the west bank to itself. Distances are the real ones (yards of 40 m, lanes of 5 m, the avenue 14 m).
import { rng } from './kit.js';
import { buildK5, buildP9, buildTower, buildOld, buildShop, buildSchool, buildBoiler, buildGarages, buildSubstation, buildHospital, buildFactory } from './build.js';
import { PLAN, TOWN, RIVER, BRIDGES, riverX, inRiver, footOf } from './plan.js';
import { buildRiver } from './river.js';

/** The drawing of each kind of building in the plan. */
export const BUILD = { k5: buildK5, p9: buildP9, tower: buildTower, old: buildOld, shop: buildShop, school: buildSchool, boiler: buildBoiler, garage: buildGarages, sub: buildSubstation, hospital: buildHospital, factory: buildFactory };

/** o.ctxOf(p, i): the context building i of the plan is drawn into (the game keeps every house on its own, to let it fall); o.near: none of them is far away. */
export function buildDistrict(C, ground, props, trees, seed = 7, o = {}) {
  const { G } = ground, { K } = C, r = rng(seed), B = [];
  const l2w = (b, lx, lz) => [b.x + lx * Math.cos(b.turn) + lz * Math.sin(b.turn), b.z - lx * Math.sin(b.turn) + lz * Math.cos(b.turn)];
  // ---- roads ----
  const pot = (x, z, n, spread) => { for (let i = 0; i < n; i++) { const px = x + (r() - 0.5) * spread[0], pz = z + (r() - 0.5) * spread[1], pr = 0.7 + r() * 1.8; if (inRiver(px, pz, 6, true)) continue; G.blob('asphalt', px, pz, pr, -0.95).blob('gravel', px, pz, pr, 0.8).blob('wet', px, pz, pr * 1.1, 0.75 + r() * 0.3); } };
  const cracks = (x, z, w, d, n) => G.over(x, z, 0, (c) => { for (let i = 0; i < n; i++) { let px = (r() - 0.5) * w, pz = (r() - 0.5) * d, a = r() * 6.28; c.strokeStyle = `rgba(12,12,11,${0.35 + r() * 0.4})`; c.lineWidth = 0.05 + r() * 0.08; c.beginPath(); c.moveTo(px, pz); for (let j = 0; j < 4 + r() * 7; j++) { a += (r() - 0.5) * 1.3; px += Math.cos(a) * (0.6 + r() * 2); pz += Math.sin(a) * (0.6 + r() * 2); c.lineTo(px, pz); } c.stroke(); } for (let i = 0; i < n / 3; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '30,30,32' : '86,84,82'},${0.25 + r() * 0.3})`; c.fillRect((r() - 0.5) * w, (r() - 0.5) * d, 1 + r() * 5, 1 + r() * 3); } });
  // the avenue: 14 m of asphalt, a strip of grass with poplars, a pavement of slabs
  G.rect('asphalt', 0, 130, TOWN, 14).rect('slabs', 0, 119, TOWN, 3.6).rect('slabs', 0, 141, TOWN, 3.6); cracks(0, 130, TOWN - 20, 13, 350); pot(0, 130, 46, [TOWN - 40, 12]);
  G.over(0, 130, 0, (c) => { c.fillStyle = 'rgba(190,188,178,.34)'; for (let x = 2 - TOWN / 2; x < TOWN / 2 - 2; x += 9) if (r() > 0.25) { c.fillRect(x, -0.08, 4, 0.16); } c.fillStyle = 'rgba(190,188,178,.22)'; c.fillRect(-TOWN / 2, -6.6, TOWN, 0.14); c.fillRect(-TOWN / 2, 6.5, TOWN, 0.14); for (const zx of [-233, -70, 62, 200]) for (let i = 0; i < 8; i++) if (r() > 0.2) c.fillRect(zx, -6 + i * 1.6, 3.6, 0.8); });
  K.box('curb', 0, 0, 122.9, TOWN, 0.15, 0.2, { s: 3 }); K.box('curb', 0, 0, 137.1, TOWN, 0.15, 0.2, { s: 3 });
  // the two cross streets and the back road
  for (const x of [-251, 219]) { G.rect('asphalt', x, 0, 8, TOWN).rect('slabs', x - 5.6, 0, 2.4, TOWN, { amount: 0.9 }); cracks(x, 0, 7, TOWN - 20, 200); pot(x, 0, 30, [6, TOWN - 40]); }
  G.rect('asphalt', 0, -150, TOWN, 7); cracks(0, -150, TOWN - 20, 6, 200); pot(0, -150, 40, [TOWN - 40, 6]);
  // the street over the steel bridge, from cross street to cross street
  const road = (x0, z0, x1, z1, w, n = 3) => { const x = (x0 + x1) / 2, z = (z0 + z1) / 2, L = Math.abs(x1 - x0) || w, D = Math.abs(z1 - z0) || w; G.rect('asphalt', x, z, L, D, { amount: 0.95, soft: 0.2 }); cracks(x, z, L, D, (L + D) / n); pot(x, z, (L + D) / 14, [L, D]); };
  road(-251, 41, 169, 41, 6.4); G.rect('asphalt', 0, 40, 94, 11.4); G.rect('slabs', 0, 156.6 - 13, 94, 1.4, { amount: 0.9 }); // (the decks of the bridges are paved from side to side)
  G.rect('asphalt', 0, -150, 94, 12.4).rect('slabs', 0, 121.9, 94, 2.5).rect('slabs', 0, 138.1, 94, 2.5);
  // yard lanes, 5 m, patched and broken at the edges
  const lane = (x0, z0, x1, z1) => road(x0, z0, x1, z1, 5);
  lane(-251, 79, -59, 79); lane(-251, 3, -59, 3); lane(-59, -150, -59, 130); lane(-159, -150, -159, -103); lane(-214, -103, -59, -103); lane(-251, -234, -100, -234);
  lane(51, -150, 51, 130); lane(51, 79, 219, 79); lane(169, -150, 169, 79); lane(80, 137, 80, 233); lane(80, 233, 219, 233);
  // the promenades along the river: slabs above the bank, the length of the town
  for (const s of [-1, 1]) for (let z = -232; z < 318; z += 6) if (!BRIDGES.some((b) => Math.abs(z + 3 - b.z) < b.hw + 3)) { const xa = riverX(z), xb = riverX(z + 6); G.rect('slabs', (xa + xb) / 2 + s * (RIVER.bank + 2.3), z + 3, Math.hypot(xb - xa, 6) + 0.6, 4, { turn: Math.atan2(-6, xb - xa), amount: 0.96, soft: 0.1 }); }
  // ---- the houses ----
  const all = PLAN.map((p, i) => { const HC = o.ctxOf ? o.ctxOf(p, i) : C; HC.flat = !!p.o.far && !o.near; const b = BUILD[p.kind](HC, p.x, p.z, p.turn, p.o); HC.flat = false; return b; }), of = (kind) => all.filter((b, i) => PLAN[i].kind === kind);
  for (const [i, b] of all.entries()) {
    if (!['k5', 'p9', 'tower', 'old'].includes(PLAN[i].kind)) continue; B.push(b); const front = b.kind === 'old' ? 4 : 5.5;
    G.rect('asphalt', ...l2w(b, 0, -b.d / 2 - front / 2), b.w + 3, front, { turn: b.turn, amount: 0.85, soft: 0.4 }); // the strip before the entrances
    G.rect('slabs', b.x, b.z, b.w + 2.2, b.d + 2.2, { turn: b.turn, amount: 0.8, soft: 0.2 }); G.foot(b.x, b.z, b.w, b.d, b.turn);
    G.rect('leaves', ...l2w(b, 0, b.d / 2 + 5), b.w, 9, { turn: b.turn, amount: 0.35, soft: 3 });
  }
  const feet = (b, k = 0.5) => { const p = PLAN[all.indexOf(b)]; for (const [x, z, w, d] of footOf(p)) G.foot(x, z, w, d, 0, k); };
  // ---- the school and its ground ----
  const school = of('school')[0]; B.push(school); feet(school);
  G.rect('slabs', 113, -40, 30, 20, { soft: 0.3 }).rect('asphalt', 113, -24, 62, 12, { amount: 0.9, soft: 0.5 }).rect('gravel', 113, 8, 62, 34, { amount: 0.85, soft: 1.2 }).rect('mud', 113, 8, 50, 24, { amount: 0.5, soft: 4 });
  G.blob('wet', 99, 4, 7, 0.75).blob('wet', 127, 14, 5, 0.8).blob('wet', 113, -22, 4, 0.7); cracks(113, -30, 60, 26, 60);
  G.over(113, 8, 0, (c) => { c.strokeStyle = 'rgba(200,196,184,.22)'; c.lineWidth = 0.12; c.strokeRect(-27, -14, 54, 28); c.beginPath(); c.moveTo(0, -14); c.lineTo(0, 14); c.stroke(); c.beginPath(); c.arc(0, 0, 5, 0, 7); c.stroke(); });
  // ---- the shop across the avenue, with the car park a shop of that size was given ----
  const shop = of('shop')[0]; B.push(shop); feet(shop);
  G.rect('asphalt', -159, 159, 96, 32, { amount: 0.96, soft: 0.3 }).rect('slabs', -159, 174.4, 50, 5.2).rect('asphalt', -159, 211, 60, 16, { amount: 0.9, soft: 0.5 }).rect('asphalt', -221, 190, 58, 6, { amount: 0.9, soft: 0.4 }); cracks(-159, 159, 94, 30, 150); pot(-159, 159, 12, [90, 28]);
  G.over(-159, 159, 0, (c) => { c.fillStyle = 'rgba(196,192,180,.3)'; for (const z0 of [-14.5, 3.5]) for (let i = 0; i <= 34; i++) if (r() > 0.18) { c.fillRect(-45 + i * 2.65, z0, 0.12, 5); c.fillRect(-45 + i * 2.65, z0 + 6, 0.12, 5); } for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(10,10,12,${0.2 + r() * 0.35})`; c.beginPath(); c.ellipse(-44 + r() * 88, -13 + r() * 26, 0.4 + r() * 1.1, 0.3 + r() * 0.7, r() * 3, 0, 7); c.fill(); } });
  // ---- the grounds of the hospital: the drive from the avenue, the forecourt with its turning circle, the bay of the ambulances, the car park, the paths of the garden, the landing place ----
  const hospital = of('hospital')[0]; B.push(hospital); feet(hospital);
  road(-94, 130, -94, 250, 7, 2); G.rect('slabs', -88.8, 183, 2.2, 94, { amount: 0.9, soft: 0.1 }); // drive and footpath
  G.rect('asphalt', -120, 243, 74, 19, { amount: 0.96, soft: 0.3 }).rect('asphalt', -128, 257, 22, 14, { amount: 0.95, soft: 0.3 }).rect('asphalt', -101, 252, 32, 10, { amount: 0.97, soft: 0.2 }).rect('asphalt', -182, 250, 36, 36, { amount: 0.95, soft: 0.4 }).rect('slabs', -128, 263.5, 40, 5, { amount: 0.95 }); cracks(-125, 246, 80, 26, 110); cracks(-182, 250, 34, 34, 60); pot(-130, 244, 9, [80, 16]);
  G.rect('asphalt', -128, 243, 9, 7, { amount: -1 }).rect('leaves', -128, 243, 8, 6, { amount: 0.4, soft: 1 }); // the green in the middle of the turning circle
  G.over(-182, 250, 0, (c) => { c.fillStyle = 'rgba(196,192,180,.36)'; for (const z0 of [-17, 11.5]) for (let i = 0; i <= 13; i++) if (r() > 0.12) c.fillRect(-17 + i * 2.6, z0, 0.12, 5); });
  G.over(-101, 250, 0, (c) => { c.strokeStyle = 'rgba(214,190,92,.5)'; c.lineWidth = 0.18; c.strokeRect(-9, -2.6, 18, 7.4); for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(-9 + i * 2, 4.8); c.lineTo(-7 + i * 2, -2.6); c.stroke(); } c.font = 'bold 2.2px Arial'; c.textAlign = 'center'; c.fillStyle = 'rgba(214,208,190,.55)'; c.save(); c.scale(-1, -1); c.fillText('СКОРАЯ', 0, 5.4); c.restore(); });
  road(-79, 243, -72, 286, 5, 2); G.rect('asphalt', -82, 247, 22, 12, { amount: 0.95, soft: 0.2 }); // on to the landing place
  G.rect('slabs', -62, 299, 30, 30, { amount: 1, soft: 0.1 }); G.over(-62, 299, 0, (c) => { c.fillStyle = 'rgba(66,66,64,.72)'; c.beginPath(); c.arc(0, 0, 13, 0, 7); c.fill(); c.strokeStyle = 'rgba(222,216,196,.72)'; c.lineWidth = 0.55; c.beginPath(); c.arc(0, 0, 11.6, 0, 7); c.stroke(); c.strokeStyle = 'rgba(206,176,70,.6)'; c.lineWidth = 0.35; c.beginPath(); c.arc(0, 0, 12.7, 0, 7); c.stroke(); c.fillStyle = 'rgba(226,220,202,.78)'; c.fillRect(-3.1, -4, 1.3, 8); c.fillRect(1.8, -4, 1.3, 8); c.fillRect(-1.9, -0.65, 3.8, 1.3); for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(${r() < 0.6 ? '60,60,58' : '24,24,22'},${0.1 + r() * 0.3})`; c.beginPath(); c.ellipse((r() - 0.5) * 24, (r() - 0.5) * 24, 0.3 + r() * 1.4, 0.2 + r() * 0.6, r() * 3, 0, 7); c.fill(); } }); cracks(-62, 299, 26, 26, 26);
  G.rect('asphalt', -150, 303, 30, 14, { amount: 0.92, soft: 0.4 }).rect('asphalt', -186, 288, 6, 44, { amount: 0.92, soft: 0.3 }).rect('asphalt', -168, 309, 40, 5, { amount: 0.92, soft: 0.3 }); // the yard for deliveries behind the house
  const path = (pts, w) => { for (let i = 0; i < pts.length - 1; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[i + 1]; G.rect('slabs', (x0 + x1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0) + w, w, { turn: Math.atan2(-(z1 - z0), x1 - x0), amount: 0.85, soft: 0.25 }); } };
  path([[-88, 160], [-68, 172], [-68, 214], [-86, 228]], 2.4); path([[-88, 196], [-68, 194], [-46, 188]], 2.4); path([[-68, 214], [-46, 226]], 2.4); G.blob('gravel', -68, 194, 7, 0.9); // the garden between the drive and the river
  // ---- behind the back road: heat, garages ----
  const boiler = of('boiler')[0]; B.push(boiler); for (const [px, pz, pw, pd] of boiler.parts) G.foot(boiler.x + px, boiler.z + pz, pw, pd, 0, 0.7);
  G.rect('gravel', 129, -190, 76, 62, { amount: 0.9, soft: 2 }).rect('mud', 129, -186, 60, 46, { amount: 0.55, soft: 6 }).rect('asphalt', 125, -164, 9, 22, { amount: 0.9, soft: 0.4 });
  G.over(99, -212, 0, (c) => { c.filter = 'blur(4px)'; c.fillStyle = 'rgba(8,8,9,.9)'; c.beginPath(); c.ellipse(0, 0, 11, 7, 0.3, 0, 7); c.fill(); c.beginPath(); c.ellipse(9, 5, 6, 4, 0, 0, 7); c.fill(); c.filter = 'none'; });
  for (const g of of('garage')) { B.push(g); G.foot(g.x, g.z, g.w, g.d, g.turn, 0.6); }
  G.rect('gravel', -147, -186, 80, 54, { amount: 0.92, soft: 1.5 }).rect('gravel', -82, -184, 14, 40, { amount: 0.85, soft: 1.5 }).rect('mud', -151, -184, 66, 9, { amount: 0.7, soft: 2 }).blob('wet', -165, -184, 5, 0.85).blob('wet', -133, -183, 3.5, 0.9).blob('wet', -111, -185, 4, 0.8).rect('asphalt', -121, -158, 6, 10, { amount: 0.9, soft: 0.4 }).rect('gravel', -98, -184, 26, 6, { amount: 0.9, soft: 0.8 });
  for (const s of of('sub')) { B.push(s); G.foot(s.x, s.z, s.w, s.d, s.turn, 0.6); G.rect('slabs', s.x, s.z, s.w + 3, s.d + 3, { turn: s.turn, amount: 0.7, soft: 0.5 }); }
  // ---- the works: the yard before the hall, the gate at the cross street, the quay, the siding ----
  const factory = of('factory')[0]; B.push(factory); feet(factory, 0.7);
  G.rect('asphalt', 120, -252, 124, 24, { amount: 0.95, soft: 0.4 }).rect('asphalt', 194, -258, 44, 8, { amount: 0.95, soft: 0.3 }).rect('gravel', 124, -278, 150, 72, { amount: 0.75, soft: 2 }).rect('mud', 66, -280, 24, 50, { amount: 0.6, soft: 5 }); cracks(122, -252, 120, 22, 120); pot(122, -252, 12, [110, 18]);
  G.rect('gravel', 134, -311, 172, 5, { amount: 1, soft: 0.6 }); G.over(130, -254, 0, (c) => { for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(10,9,8,${0.15 + r() * 0.35})`; c.beginPath(); c.ellipse((r() - 0.5) * 110, (r() - 0.5) * 18, 0.6 + r() * 2.4, 0.4 + r() * 1.1, r() * 3, 0, 7); c.fill(); } });
  // ---- the yards: paths people wore, leaves, standing water ----
  G.trail([[-231, 78], [-209, 60], [-177, 46], [-151, 38]], 1.3, 1).trail([[-101, 76], [-89, 62], [-70, 60], [-60, 46]], 1.2, 2).trail([[-170, 38], [-165, 30]], 1, 3).trail([[59, 76], [79, 60], [91, 44]], 1.2, 4)
    .trail([[-221, 0], [-201, -28], [-205, -56]], 1.2, 5).trail([[-141, -8], [-151, -40], [-177, -60]], 1.1, 6).trail([[-61, -100], [-91, -112], [-105, -118]], 1.1, 7).trail([[89, 116], [99, 110]], 1.5, 8).trail([[-247, 118], [-231, 108]], 1.4, 9)
    .trail([[60, 145], [68, 170], [84, 186], [104, 198]], 1.3, 10).trail([[175, -146], [179, -120], [187, -112]], 1.1, 11).trail([[-60, 214], [-54, 250], [-60, 282]], 1.2, 12).trail([[230, -120], [252, -60], [262, 20], [270, 64]], 1.4, 13).trail([[-262, -120], [-290, -40], [-318, 10]], 1.4, 14).trail([[196, 200], [230, 214], [262, 226]], 1.2, 15).trail([[-262, 176], [-292, 180]], 1.3, 16);
  for (let i = 0; i < 150; i++) { const x = -330 + r() * 640, z = -300 + r() * 620; G.blob('leaves', x, z, 3 + r() * 7, 0.35 + r() * 0.5); if (r() < 0.25) G.blob('wet', x, z, 2 + r() * 4, 0.5 + r() * 0.4); }
  for (let i = 0; i < 90; i++) G.blob('mud', -410 + r() * 820, -410 + r() * 820, 3 + r() * 9, 0.3 + r() * 0.4);
  // fields beyond the last houses: ploughed strips, a track through them
  G.rect('mud', 0, -390, TOWN, 60, { amount: 0.5, soft: 12 }).trail([[-420, -346], [-300, -350], [-180, -344], [-60, -348]], 2.4, 20).trail([[60, -348], [200, -352], [420, -346]], 2.4, 21);
  buildRiver(C);
  G.land([...B.flatMap((b) => footOf(PLAN[all.indexOf(b)]))]);
  props?.dress({ C, G, K, B, r, l2w, school, shop, boiler }); trees?.plant({ C, G, K, B, r });
  return { B, school, shop, boiler, hospital, factory };
}

// unit-stage.js - the firing demonstration of the units overview (Bene 22.12.2026): one unit alone in an empty room, fighting by the real rules of the game (rt.js, sim.js).
// Nothing here is played by hand: the simulation runs with an enemy that is not drawn, never dies and never shoots; its events drive the same pictures and sounds as in a match (game.js `effect`).
import { HELIS } from './heli-sway.js';
import { createRt, rtApply, rtStep, spawnOf, RT, TACTICS } from './rt.js';
import { SPW } from './spawn-truck.js';
import { REK, WIKI_CARDS, FORT_CARDS, UNIT_FACTION } from './rt-cards.js';
import { duelStep, gunner } from './duel-sim.js';
import { XP } from './xp.js';
import { VIP_W } from './vip.js';
import { fitFx } from './fits.js';
import { isSite } from './site-info.js';
import { simUnit, statsFor, UNITS, WEAPONS, FORT_KINDS, FORT_LV } from './sim.js';

/** Emplacements that shoot; the others (wire, camp, tunnel) have nothing to show. */
export const STAGE_FORTS = FORT_CARDS.filter((k) => UNITS[k].d > 0);
/** What stands in the show room without a fight (site-model.js): the buildings, and the emplacements without a weapon. */
export const STILL = ['camp', 'tun', 'wire'], still = (key) => isSite(key) || STILL.includes(key);
export const stageable = (key) => still(key) || WIKI_CARDS.includes(key) || STAGE_FORTS.includes(key) || TACTICS.includes(key) || key === 'worker';
/** The tactical strikes (Bene 22.12.2026): a real strike on enemies who stand still (EMP: who march through). loop: seconds, r: radius of the picture in field units, up: how high its middle lies, foes: [card, dx, dy] round the target. */
const crowd = [...Array.from({ length: 14 }, (_, i) => ['ak', Math.round(Math.cos(i * 2.4) * 48 * Math.sqrt(i + 1)), Math.round(Math.sin(i * 2.4) * 48 * Math.sqrt(i + 1))]), ['tgr', 120, -190], ['tgr', -170, 160]];
export const STAGE_TAC = {
  strike: { loop: 12.5, r: 560, up: 190, foes: crowd },
  emp: { loop: 17, r: 620, up: 40, march: 1, foes: [['kol', 700, -130], ['kol', 830, 120], ['tgr', 960, -10], ['ak', 640, 0], ['ak', 700, 60], ['ak', 760, -50], ['ak', 820, 20]] },
  gunship: { loop: 26, r: 1050, up: 560, near: 950, foes: [...crowd, ['kol', 260, 40], ['kol', -280, -60]] },
  para: { loop: 24, r: 900, up: 520, foes: [['ak', 620, -120], ['ak', 680, 20], ['ak', 640, 150]] },
  recon: { loop: 14, r: 1750, up: 40, foes: [['kol', 700, -330], ['tgr', -760, 420], ['ak', 420, 380], ['ak', 480, 420], ['ak', -520, -460], ['ak', -460, -500]] },
  drive: { loop: 14, r: 800, up: 60, foes: [...crowd.slice(0, 14), ['tgr', 220, -260]] },
  mines: { loop: 20, r: 620, up: 40, march: 1, foes: [['ak', 560, 0], ['ak', 600, 90], ['ak', 640, -90], ['ak', 700, 30], ['ak', 740, 140], ['ak', 760, -140], ['tgr', 900, -40], ['tgr', 980, 160]] },
  nuke: { loop: 27, r: 2300, up: 800, foes: [...crowd, ...Array.from({ length: 26 }, (_, i) => ['ak', Math.round(Math.cos(i * 0.9) * (1200 + i * 45)), Math.round(Math.sin(i * 0.9) * (1200 + i * 45))]), ['mas', 1300, 350], ['mas', -1250, -300], ['kol', 1500, -500]] },
};
/** What differs from "stands in the middle and fires at a target in front of it". d: distance of the target, loop: seconds after which the show starts afresh
 *  (units that drive or run away), foe: 'men' = visible soldiers who can die (only for the unit that needs them), ally: a damaged vehicle of its own side to be healed, yaw: where the camera stands (default: behind and beside it), pin: it stays where it is (it would walk off to a house or to its army). */
export const STAGE = {
  bos: { pin: 1 }, prs: { pin: 1 }, oba: { pin: 1 }, com: { pin: 1 }, dar: { d: 1000, loop: 26 },
  bik: { d: 700, loop: 9, foe: 'men' },
  flak: { d: 700, foe: 'air' },
  nar: { d: 700, loop: 14 }, smu: { d: 500, loop: 9 }, bmb: { d: 900, loop: 9, yaw: 0.75 },
  med: { ally: 1, pin: 1, loop: 15, yaw: -0.35 }, rad: { loop: 30 }, spw: { pin: 1, loop: 30 },
};
const FOE = { t: 'med' }; // armoured, so every weapon may aim at it, and without a gun of its own

export const SHOW = {
  fit: null, /* the workshop (unit-stage-view.js): { card: code of its modules } */ b: null, key: '', acc: 0, me: null, foes: [], pinned: [], n: 0, due: false, view: { yaw: 0, pitch: 0, zoom: 1, held: false, px: 0, py: 0 }, // view: how the visitor looks at it
  resetView(key) { const d = key === 'duel'; if (STAGE_TAC[key]) { Object.assign(SHOW.view, { yaw: -0.35, pitch: key === 'nuke' ? 0.2 : 0.42, zoom: 1, held: false, px: 0, py: 0 }); return; } Object.assign(SHOW.view, { yaw: d ? 0 : STAGE[key]?.yaw ?? -0.5, pitch: d ? 0.62 : 0.24, zoom: 1, held: false, px: 0, py: 0 }); },
  duel: null, onOver: null, // the duel simulator (duel-view.js): { f: the fight of duel-sim.js, running, speed, tail: seconds it still runs after the decision }
  scene: null, // the surroundings of the fight instead of the empty room: a map of the editor (map-view3d.js, R.room)
  startDuel(f) { SHOW.stop(); SHOW.duel = { f, running: false, speed: 1, tail: 2.5 }; SHOW.b = f.b; SHOW.key = 'duel'; SHOW.acc = 0; SHOW.n++; },
  /** A strike on enemies in the empty room; the fight goes by the real rules, only the enemies neither move (except under the EMP) nor shoot. */
  startTac(key) {
    const c = STAGE_TAC[key], x = RT.w / 2, y = RT.h / 2, b = createRt(11 + SHOW.n, { factions: [null, null], city: false, houses: false });
    b.units = []; b.gnss = [true, true]; b.money = [9e9, 9e9]; b.oil = [9e5, 9e5];
    SHOW.foes = c.foes.map(([k, dx, dy]) => { const u = simUnit(b, { id: b.nid++, ...spawnOf(k), team: 1, x: x + dx, y: y + dy }, 1.4); u.card = k; b.units.push(u); return u; });
    SHOW.pinned = c.march ? [] : SHOW.foes; for (const f of SHOW.foes) { f.px = f.x; f.py = f.y; }
    SHOW.me = SHOW.foes[0]; SHOW.b = b; SHOW.key = key; SHOW.acc = 0; SHOW.n++; SHOW.due = false; SHOW.frame = { x, y, r: c.r, up: c.up };
    rtApply(b, 0, key === 'gunship' ? { type: key } : { type: key, x, y });
    if (c.near) b.gunships[0].near = c.near; // it circles inside the picture; looks only
    return b;
  },
  frame: null, // the piece of field the camera shows during a strike
  /** The worker (Bene 27.12.2026): no unit of the rules, he breaks a rock by himself; the picture draws him (render3d.js roomLook). */
  startWorker() {
    const b = createRt(11 + SHOW.n, { factions: [null, null], city: false, houses: false }); b.units = [];
    SHOW.me = { worker: true, fac: SHOW.fac ?? null }; SHOW.foes = []; SHOW.pinned = []; SHOW.b = b; SHOW.key = 'worker'; SHOW.acc = 0; SHOW.n++; SHOW.due = false;
    return b;
  },
  startSite(key) {
    SHOW.startWorker(); SHOW.me = { site: key, fac: SHOW.fac ?? null, lv: SHOW.lv || 1 }; SHOW.key = key;
    return SHOW.b;
  },
  start(key) {
    SHOW.frame = null; if (STAGE_TAC[key]) return SHOW.startTac(key); if (key === 'worker') return SHOW.startWorker(); if (still(key)) return SHOW.startSite(key);
    const fac = UNIT_FACTION[key] ?? (FORT_CARDS.includes(key) ? SHOW.fac ?? null : null), cfg = STAGE[key] ?? {}, x = RT.w / 2, y = RT.h / 2;
    const b = createRt(11 + SHOW.n, { factions: [fac, null], city: false, houses: false });
    b.units = []; b.gnss = [true, true]; b.oilLv = [3, 3];
    b.research[0].spot = 1; // the numbers of the new Classic (FORT_STATS_ALT, GUN_ALT, HP_ALT)
    const put = (u) => { const v = simUnit(b, { id: b.nid++, ...u }, 1.4); b.units.push(v); return v; };
    const men = (key === 'rek' ? REK.off : [[0, 0]]).map(([ox, oy]) => { const u = put({ ...spawnOf(key), team: 0, x: x + ox, y: y + oy }); u.card = key; return u; });
    if (FORT_KINDS.has(key) && SHOW.lv > 1) for (const u of men) { u.lv = SHOW.lv; u.mh *= FORT_LV[SHOW.lv].hp; u.hp = u.mh; } // the chosen upgrade fights with its own numbers
    if (!FORT_KINDS.has(key) && SHOW.lv > 1 && ![...VIP_W, 'med', 'rad', 'spw'].includes(key)) for (const u of men) { u.xl = SHOW.lv; u.mh *= 1 + XP.hp * (SHOW.lv - 1); u.hp = u.mh; b.stat[u.id] = { dmg: 0, kills: 0, lv: SHOW.lv }; } // a unit of level II or III
    const ft = SHOW.fit?.[key], fx = ft && fitFx(ft); if (fx) { b.research[0].fit = { [key]: ft }; for (const u of men) { u.ft = ft; u.mh = Math.round(u.mh * fx.hp); u.hp = u.mh; } } // the workshop: the unit as it is fitted out there
    if (key === 'spw') { men[0].stn = 1; men[0].stt = 90 + SPW.up; } // shown while it is set up
    SHOW.me = men[0]; SHOW.foes = []; SHOW.pinned = cfg.pin ? [men[0]] : [];
    for (const u of men) if (HELIS.has(u.t)) u.calm = true; // no jolt of the whole airframe on every shot: that close it reads as a shaking camera
    const d = cfg.d ?? stageRange(b, men[0]);
    if (cfg.ally) { const a = put({ t: 'kol', team: 0, x: x + 190, y: y - 95 }); a.hp = a.mh * 0.42; SHOW.pinned.push(a); const h = put({ t: 'hmr', team: 0, x: x + 200, y: y + 60 }); h.hp = h.mh * 0.42; SHOW.pinned.push(h); } // two patients: it heals two at once
    else if (cfg.foe === 'men') for (const [ox, oy] of [[0, 0], [60, 45], [110, -40]]) SHOW.foes.push(put({ t: 'sol', w: 'ak', team: 1, x: x + d + ox, y: y + oy }));
    else if (key !== 'rad' && key !== 'spw') SHOW.foes.push(put({ ...(cfg.foe === 'air' ? { t: 'dro' } : FOE), team: 1, x: x + d, y })); // 'air': only aircraft can be aimed at
    for (const p of SHOW.pinned) { p.px = p.x; p.py = p.y; }
    for (const f of SHOW.foes) { f.px = f.x; f.py = f.y; f.unseen = cfg.foe !== 'men'; }
    SHOW.b = b; SHOW.key = key; SHOW.acc = 0; SHOW.n++; SHOW.due = false;
    return b;
  },
  stop() { SHOW.b = null; SHOW.duel = null; SHOW.due = false; SHOW.me = null; SHOW.foes = []; SHOW.pinned = []; SHOW.key = ''; SHOW.frame = null; },
  stepDuel(dt, ev) {
    const d = SHOW.duel;
    if (!d.running) return ev;
    SHOW.acc = Math.min(SHOW.acc + dt * d.speed, 0.2 * d.speed);
    for (; SHOW.acc >= 1 / 60 && d.running; SHOW.acc -= 1 / 60) {
      const was = d.f.over; (d.f.step ?? duelStep)(d.f, ev);
      if (d.f.over && !was) SHOW.onOver?.();
      if (d.f.over && (d.tail -= 1 / 60) <= 0) { d.running = false; SHOW.acc = 0; }
    }
    return ev;
  },
  /** Plays `dt` real seconds on and returns the events. */
  step(dt) {
    const b = SHOW.b, ev = [];
    if (!b) return ev;
    if (SHOW.me?.worker || SHOW.me?.site) return ev;
    if (SHOW.duel) return SHOW.stepDuel(dt, ev);
    SHOW.acc = Math.min(SHOW.acc + dt, 0.2);
    for (; SHOW.acc >= 1 / 60; SHOW.acc -= 1 / 60) {
      for (const t of [0, 1]) { b.money[t] = 9e9; b.oil[t] = 9e5; }
      if (SHOW.frame) { for (const f of SHOW.foes) f.cd = 1e9; if (SHOW.key === 'gunship') gunner(b, 0, SHOW.foes.filter((f) => !f.dead)); } else
      for (const f of SHOW.foes) { f.cd = 1e9; f.x = f.px; f.y = f.py; if (f.unseen) f.hp = f.mh; }
      for (const u of b.units) { u.bx = u.x; u.by = u.y; u.ba = u.ang; }
      rtStep(b, ev);
      for (const p of SHOW.pinned) { if (SHOW.frame && p.dead) continue; p.x = p.px; p.y = p.py; p.vx = p.vy = 0; p.a = 0; }
    }
    between(b.units, SHOW.acc * 60);
    if (SHOW.frame) { if (b.tick > 60 * STAGE_TAC[SHOW.key].loop) SHOW.due = true; return ev; }
    const loop = STAGE[SHOW.key]?.loop;
    if (b.over || SHOW.me.dead || SHOW.me.home || b.tick > 60 * (loop ?? 300)) SHOW.due = true; // game.js clears the field and starts it again (`roomSync`)
    return ev;
  },
};
/** The simulation takes 60 steps a second, a picture falls between two of them: on some pictures none has passed, on others two. Whatever
 *  moves is drawn between its last two places (`lag`, only in this room), or it would stutter against the gliding camera (a bomber, above all). */
function between(units, f) {
  for (const u of units) {
    if (u.bx === undefined || Math.hypot(u.x - u.bx, u.y - u.by) > 80) { u.lag = undefined; continue; } // new, or set down somewhere else
    const k = 1 - Math.max(0, Math.min(1, f));
    u.lag = { x: (u.bx - u.x) * k, y: (u.by - u.y) * k, a: Math.atan2(Math.sin(u.ba - u.ang), Math.cos(u.ba - u.ang)) * k };
  }
}
/** Within reach, beyond the minimum range, and near enough for the shot and the hit to be in one picture. */
function stageRange(b, u) {
  const s = statsFor(b, u), min = UNITS[u.t].min ?? WEAPONS[u.w]?.min ?? 0;
  return Math.max(min + 60, Math.min(s.r * 0.8, u.t === 'sol' ? 330 : 520));
}

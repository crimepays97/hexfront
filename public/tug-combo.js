// tug-combo.js - the numbers in the field of "Tauziehen": the damage, many losses close together summed into one number. Looks only. A fixed handful
// of sprites, each with one canvas of its own: nothing is made per event, a canvas is drawn anew only when its number changes (at most ten times a
// second each). The points on the screen (plates, numbers at the kill, series banner, sounds) are tug-combo-hud.js; it gets the run of the own side
// from b.tug.combo[team] = { n } when the match carries it, else it is counted here.
// The numbers at the kills come from the death events (e.kill = { team, pts, mult, x, y }, handed in through killFeed); they are used only as far as
// they fit into the real gain of b.tug.score[team]. What they do not explain (no events, events replayed after a late order) stands as one number
// without a factor where that side killed last.
import * as THREE from 'three';
import { WS } from './models3d.js';
import { PERF } from './perf.js';
import { createComboSfx } from './tug-combo-sfx.js';
import { createComboHud, killFeed } from './tug-combo-hud.js';

const WINDOW = 180; // ticks of 3 s a run of kills holds
// damage: sprites, buckets that gather, how near and how long losses add up (field units, s), from how much on a number shows, how long it stays
const HURTS = 8, BUCKETS = 24, NEAR = 240, GATHER = 0.7, MIN = 200, STAY = 1.1;
const FONT = 'Impact, "Arial Narrow", "Arial Black", sans-serif';

function sheet(w, h, order) {
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, depthWrite: false, fog: false, toneMapped: false, transparent: true }));
  sprite.center.set(0.5, 0.5); sprite.renderOrder = order; sprite.visible = false;
  return { g: canvas.getContext('2d'), tex, sprite };
}

/** colors: per team; at(x, y, z): the world place of a field point (one shared vector is fine). */
export function createCombo(colors, at, _impact, me = 0, project = null) {
  const group = new THREE.Group(), hud = createComboHud(colors, me, createComboSfx());
  const hurts = Array.from({ length: HURTS }, () => ({ ...sheet(128, 64, 14), of: null, shown: 0, drawn: 0, age: 0 }));
  const buckets = Array.from({ length: BUCKETS }, () => ({ team: 0, x: 0, y: 0, sum: 0, born: -9, last: -9, live: false, mark: null }));
  for (const m of hurts) group.add(m.sprite);
  const own = [0, 1].map(() => ({ n: 0, until: -1 })), place = [null, null];
  let now = 0, last = null; // { tick, score }
  const screen = (p) => { if (!p || !project) return null; const v = project(p.x, p.y, 120); return v && [v.x, v.y]; };
  /** The numbers that are new in this picture; after a jump in time none. Their sum per side is never more than what the score gained. */
  function news(b) {
    const score = b.tug.score, kills = killFeed.splice(0), out = [];
    if (score && last && b.tick >= last.tick && b.tick - last.tick < 120) for (let team = 0; team < 2; team++) {
      let rest = score[team] - last.score[team];
      if (!(rest > 0)) continue;
      let own = kills.filter((k) => k.team === team && k.pts > 0);
      if (own.reduce((s, k) => s + k.pts, 0) > rest) own = []; // ticks computed a second time: the events do not fit the score
      for (const k of own) { rest -= k.pts; out.push({ team, points: k.pts, mult: k.mult > 1 ? k.mult : 1, at: screen(k) }); }
      if (rest > 0 && place[team]) out.push({ team, points: rest, mult: 1, at: screen(place[team]) });
    }
    last = { tick: b.tick, score: score ? [score[0], score[1]] : [0, 0] };
    return out;
  }

  function drawHurt(m) {
    const { g } = m, b = m.of, text = String(Math.round(m.shown / 10) * 10);
    g.clearRect(0, 0, 128, 64);
    g.font = `44px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = 9; g.strokeStyle = '#0e0b08'; g.strokeText(text, 64, 34, 116);
    g.fillStyle = `#${colors[b.team].clone().lerp(new THREE.Color(0xfff2d0), 0.6).getHexString()}`; g.fillText(text, 64, 34, 116);
    m.tex.needsUpdate = true;
  }

  return {
    group,
    /** A man or a machine of side 1 - team fell to side team. */
    kill(team, x, y, tick) {
      const c = own[team];
      c.n = tick < c.until ? c.n + 1 : 1; c.until = tick + WINDOW;
      (place[team] ??= { x: 0, y: 0 }); place[team].x = x; place[team].y = y;
    },
    /** A unit of side team lost hit points there. */
    loss(team, x, y, amount) {
      let free = buckets[0];
      for (const b of buckets) {
        if (b.live && b.team === team && now - b.born < GATHER && Math.abs(b.x - x) < NEAR && Math.abs(b.y - y) < NEAR) { b.sum += amount; b.last = now; return; }
        if (free.live && (!b.live || b.sum < free.sum)) free = b;
      }
      if (free.live && free.sum >= amount) return;
      if (free.mark) { free.mark.of = null; free.mark.sprite.visible = false; }
      Object.assign(free, { team, x, y, sum: amount, born: now, last: now, live: true, mark: null });
    },
    forget() {
      for (const c of own) { c.n = 0; c.until = -1; }
      place.fill(null); last = null; killFeed.length = 0; hud.forget();
      for (const b of buckets) { b.live = false; b.mark = null; }
      for (const m of hurts) { m.of = null; m.sprite.visible = false; }
    },
    /** clock: seconds of the picture; air: how bright the hour of the day is. */
    frame(b, clock, dt, air) {
      now = clock;
      const light = Math.max(0.6, air), calm = PERF.on;
      hud.frame(b.tug.score, (b.tug.combo?.[me] ?? own[me]).n, news(b), calm);
      // the damage: a bucket that is heavy enough gets a number; the lightest one shown gives way
      const most = calm ? 4 : HURTS, least = calm ? 2 * MIN : MIN;
      for (const bk of buckets) {
        if (!bk.live) continue;
        if (clock - bk.last > STAY) { bk.live = false; if (bk.mark) { bk.mark.of = null; bk.mark.sprite.visible = false; bk.mark = null; } continue; }
        if (bk.mark || bk.sum < least) continue;
        let slot = null;
        for (let i = 0; i < most; i++) { const h = hurts[i]; if (!h.of) { slot = h; break; } if (h.of.sum < bk.sum && (!slot || h.of.sum < slot.of.sum)) slot = h; }
        if (!slot) continue;
        if (slot.of) slot.of.mark = null;
        slot.of = bk; bk.mark = slot; slot.shown = 0; slot.drawn = -1; slot.age = 0;
      }
      for (const m of hurts) {
        const bk = m.of;
        if (!bk) continue;
        m.age += dt;
        if (m.shown !== bk.sum && clock - m.drawn >= 0.1) { m.shown = bk.sum; m.drawn = clock; drawHurt(m); }
        const tall = (62 + Math.min(34, bk.sum / 60)) * WS * (1 + (calm ? 0.3 : 0.9) * Math.max(0, 1 - m.age / 0.12));
        m.sprite.visible = true;
        m.sprite.position.copy(at(bk.x, bk.y, 70 + Math.min(m.age, 1.6) * 45));
        m.sprite.scale.set(tall * 2, tall, 1);
        m.sprite.material.opacity = Math.min(1, (STAY - (clock - bk.last)) / 0.3);
        m.sprite.material.color.setScalar(light + (calm ? 0 : 1.5 * Math.max(0, 1 - m.age / 0.15)));
      }
    },
    dispose() {
      hud.dispose();
      for (const m of hurts) { m.tex.dispose(); m.sprite.material.dispose(); }
    },
  };
}

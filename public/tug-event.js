// tug-event.js - the supply crate in the middle of the lane, the assault of a side and the drums at the houses of "Tauziehen". Looks and sound only.
// b.tug.crate = null | { x, y, at, hold: [0..1, 0..1], by, takenAt, prize: {de,en} } and b.tug.rush = [untilTick0, untilTick1] come from the rules; without them
// nothing shows. All shapes are made once per match and only moved; the dust and the flashes come out of the pools of tug-look-fx.js; the DOM is written
// only on change. The first picture (and the one after a jump in time) shows the state as it is, without entry animations.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { WS } from './models3d.js';
import { HB, UNITS } from './sim.js';
import { TUG } from './tug-cards.js';
import { PERF } from './perf.js';
import { createEventSfx } from './tug-event-sfx.js';

const FALL = 2.4, HIGH = 520, OPEN_SHOW = 4.5, SINK = 1.4, BANNER = 3.2, FLAGS = 60, LOOT = 12, SCALE = 0.56;
const clamp = (v) => Math.max(0, Math.min(1, v));

const CSS = `
#tug .tev{position:absolute;inset:0;z-index:2;pointer-events:none;overflow:hidden;font-family:Impact,"Arial Narrow","Arial Black",sans-serif;text-transform:uppercase;letter-spacing:.08em;color:#f4ead0}
#tug .tev-plate{position:absolute;left:0;top:0;width:150px;padding:3px 6px 6px;background:#0e0b08e6;border:2px solid #6d706b;border-bottom-color:#0b0907;text-align:center;font-size:13px;visibility:hidden}
#tug .tev-plate i{display:block;height:7px;margin-top:3px;background:#2a2620;overflow:hidden}
#tug .tev-plate b{display:block;height:100%;background:var(--c);transform-origin:0 50%;transform:scaleX(0)}
#tug .tev-mid{position:absolute;left:0;right:0;top:18%;display:flex;flex-direction:column;align-items:center;gap:10px}
#tug .tev-card{visibility:hidden;text-align:center;line-height:1.05;-webkit-text-stroke:.09em #0e0b08;paint-order:stroke fill;text-shadow:.05em .07em 0 #0e0b08;color:var(--c)}
#tug .tev-card small{display:block;font-size:.34em;letter-spacing:.3em;color:#f4ead0}
#tug .tev-prize{font-size:clamp(40px,5vw,84px);max-width:80%}
#tug .tev-prize.tev-foe{font-size:clamp(34px,4vw,66px)}
#tug .tev-rush{font-size:clamp(30px,3.4vw,58px);padding:0 18px;border-top:4px solid var(--c);border-bottom:4px solid var(--c);background:linear-gradient(90deg,#0000,#0e0b08b0 20% 80%,#0000)}
`;

const paint = (geo, color) => {
  const g = geo.index ? geo.toNonIndexed() : geo, c = new THREE.Color(color), a = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) c.toArray(a, i);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv');
  if (g !== geo) geo.dispose();
  return g;
};
const merge = (parts) => { const g = mergeGeometries(parts); for (const p of parts) p.dispose(); return g; };
const box = (w, h, d, x, y, z, color) => paint(new THREE.BoxGeometry(w * WS, h * WS, d * WS).translate(x * WS, y * WS, z * WS), color);
const rod = (ax, ay, az, bx, by, bz, r, color) => {
  const a = new THREE.Vector3(ax, ay, az), b = new THREE.Vector3(bx, by, bz), dir = b.clone().sub(a), len = dir.length();
  const g = new THREE.CylinderGeometry(r * WS, r * WS, len * WS, 5);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
  g.translate((ax + bx) / 2 * WS, (ay + by) / 2 * WS, (az + bz) / 2 * WS);
  return paint(g, color);
};

/** colors: per team (THREE.Color); fx: { place(x,y,z), project(x,y,z), glow(...), dust(...) } of createBattle. */
export function createTugEvent(colors, me, fx, sfx = createEventSfx()) {
  const group = new THREE.Group(), owned = [];
  group.name = 'tug-event';
  const keep = (o) => { owned.push(o); return o; };
  const solid = keep(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  const cloth = [0, 1].map((t) => keep(new THREE.MeshLambertMaterial({ color: colors[t], side: THREE.DoubleSide })));
  const mesh = (geo, mat, into) => { const m = new THREE.Mesh(keep(geo), mat); m.castShadow = true; into.add(m); return m; };

  // ----- the crate: body, lid on a hinge, the chute, what flies out, and per side a mast whose pennant climbs with the hold
  const crate = new THREE.Group(), body = new THREE.Group(); crate.visible = false; crate.add(body); group.add(crate);
  const OLIVE = 0x5d6238, DARK = 0x2b2a20, IRON = 0x54565a, STENCIL = 0xd9cfb8;
  mesh(merge([box(150, 8, 100, 0, 4, 0, DARK), box(140, 66, 8, 0, 41, 45, OLIVE), box(140, 66, 8, 0, 41, -45, OLIVE), box(8, 66, 82, 66, 41, 0, OLIVE), box(8, 66, 82, -66, 41, 0, OLIVE),
    ...[-46, 46].map((x) => box(14, 72, 104, x, 41, 0, IRON)), box(46, 26, 2, 0, 42, 50, STENCIL), box(34, 7, 3, 0, 42, 51, DARK)]), solid, body);
  const lid = new THREE.Group(); lid.position.set(0, 74 * WS, -49 * WS); body.add(lid);
  mesh(merge([box(150, 14, 102, 0, 7, 49, 0x6a7040), ...[-46, 46].map((x) => box(14, 17, 106, x, 7, 49, IRON))]), solid, lid);
  const chute = new THREE.Group(); crate.add(chute);
  const dome = new THREE.SphereGeometry(170 * WS, 12, 5, 0, Math.PI * 2, 0, Math.PI * 0.42).scale(1, 0.72, 1).translate(0, 250 * WS, 0);
  mesh(merge([paint(dome, 0x8d865f), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => rod(sx * 55, 75, sz * 35, sx * 115, 280, sz * 115, 2, DARK))]), solid, chute);
  const lootGeo = merge([box(30, 16, 14, 0, 0, 0, 0x8a7a3c), box(8, 18, 16, 0, 0, 0, DARK)]), loot = new THREE.InstancedMesh(keep(lootGeo), solid, LOOT);
  loot.frustumCulled = false; loot.count = 0; crate.add(loot);
  const flagGeo = keep(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 80, -24, 0, 0, -50, 0].map((v) => v * WS), 3)));
  flagGeo.computeVertexNormals();
  const pennants = [0, 1].map((team) => {
    const x = team ? 135 : -135;
    mesh(merge([rod(x, 0, 0, x, 210, 0, 5, DARK), box(26, 8, 26, x, 4, 0, IRON)]), solid, body);
    const p = new THREE.Mesh(flagGeo, cloth[team]); p.position.x = x * WS; p.scale.x = team ? 1 : -1; body.add(p);
    return p;
  });

  // ----- the assault: a pennant on every storming unit and a streak of colour behind it
  const many = (geo, mat) => {
    const m = new THREE.InstancedMesh(keep(geo), mat, FLAGS);
    m.frustumCulled = false; for (let i = 0; i < FLAGS; i++) m.setColorAt(i, colors[0]); m.count = 0; group.add(m); return m;
  };
  const poles = many(new THREE.CylinderGeometry(2 * WS, 2 * WS, 62 * WS, 5).translate(0, -31 * WS, 0), keep(new THREE.MeshLambertMaterial({ color: 0x2b2a20 })));
  const banners = many(flagGeo.clone().scale(0.6, 0.7, 1), keep(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: false })));
  const fadeGeo = new THREE.PlaneGeometry(1, 1, 4, 1).rotateX(-Math.PI / 2).translate(-0.5, 0, 0), rgba = new Float32Array(fadeGeo.attributes.position.count * 4);
  for (let i = 0; i < rgba.length / 4; i++) rgba.set([1, 1, 1, (1 + fadeGeo.attributes.position.getX(i)) * 0.6], i * 4);
  fadeGeo.setAttribute('color', new THREE.BufferAttribute(rgba, 4));
  const streaks = many(fadeGeo, keep(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })));
  streaks.renderOrder = 5;

  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
  let el = null, ui = null, size = null, cur = null, last = -1, clock = 0, level = 0, moved = 0, still = false; // still: the match is held (pause, drawing): the drums rest
  const rush = [false, false], rockets = [null, null];
  let prizeFor = 0, rushFor = 0;
  const resize = () => { size = null; };
  globalThis.addEventListener?.('resize', resize);
  const rnd = (k = 1) => (Math.random() - 0.5) * 2 * k;

  function dom() {
    if (el) return true;
    const root = globalThis.document?.getElementById('tug');
    if (!root) return false;
    el = document.createElement('div'); el.className = 'tev'; el.setAttribute('aria-live', 'polite');
    const de = root.lang !== 'en';
    el.innerHTML = `<style>${CSS}</style><div class="tev-plate">${de ? 'Nachschub' : 'Supply drop'}${[0, 1].map((t) => `<i style="--c:#${colors[t].getHexString()}"><b></b></i>`).join('')}</div>`
      + '<div class="tev-mid"><div class="tev-card tev-prize"><small></small><span></span></div><div class="tev-card tev-rush"></div></div>';
    root.append(el);
    const q = (s) => el.querySelector(s);
    ui = { de, plate: q('.tev-plate'), bars: [...el.querySelectorAll('.tev-plate b')], prize: q('.tev-prize'), small: q('.tev-prize small'), text: q('.tev-prize span'), rush: q('.tev-rush'), seen: {} };
    return true;
  }
  /** Writes a style or text only when it has changed. */
  const put = (key, value, write) => { if (ui.seen[key] !== value) { ui.seen[key] = value; write(value); } };
  function card(key, node, left, total) {
    put(`${key}v`, left > 0 ? 'visible' : 'hidden', (v) => { node.style.visibility = v; });
    if (left <= 0) return;
    const age = total - left, k = PERF.on ? 1 : 1 + 0.9 * Math.max(0, 1 - age / 0.14) ** 2;
    put(`${key}t`, `scale(${k.toFixed(2)})`, (v) => { node.style.transform = v; });
    put(`${key}o`, Math.min(1, left / 0.4).toFixed(2), (v) => { node.style.opacity = v; });
  }
  const dustRing = (x, y, n, speed) => {
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; fx.dust(x + Math.cos(a) * 40, y + Math.sin(a) * 30, 14, Math.cos(a) * speed, 30 + Math.random() * 50, Math.sin(a) * speed * 0.7, 40, 120, 0.9 + Math.random() * 0.5, i % 2 ? 0x9a7b52 : 0x6e563a, 0, 0.85); }
  };

  function takeCrate(b, fresh) {
    const c = b.tug.crate;
    if (c && Number.isFinite(c.x) && Number.isFinite(c.y)) {
      const key = `${c.at}|${c.x}|${c.y}`;
      if (cur?.key !== key) {
        const landed = fresh || !(b.tick - c.at < FALL * 60);
        cur = { key, x: c.x, y: c.y, at: c.at ?? b.tick, hold: [0, 0], by: null, takenAt: null, prize: null, landed, opened: false };
        prizeFor = 0;
      }
      cur.hold = [clamp(c.hold?.[0] || 0), clamp(c.hold?.[1] || 0)];
      if (c.takenAt > 0) { cur.takenAt = c.takenAt; cur.by = c.by; cur.prize = c.prize; }
    } else if (cur && cur.takenAt === null) cur = null; // gone without being taken; a taken one plays to its end
    if (!cur || cur.takenAt === null || cur.opened) return;
    cur.opened = true;
    if (fresh || b.tick - cur.takenAt > 90) return; // long open already: only the state
    cur.burst = true; sfx.prize(); prizeFor = BANNER;
    fx.glow(cur.x, cur.y, 60, 0, 0, 0, 200, 70, 0.4, 0xffd890, 0, 0.9);
    for (let i = 0; i < (PERF.on ? 8 : 30); i++) fx.glow(cur.x + rnd(30), cur.y + rnd(20), 50, rnd(260), 320 + Math.random() * 420, rnd(200), 30, 5, 0.6 + Math.random() * 0.6, 0xffc860, 900);
    dustRing(cur.x, cur.y, PERF.on ? 5 : 10, 130);
    if (dom()) {
      const lang = ui.de ? 'de' : 'en';
      put('small', ui.de ? (cur.by === me ? 'Nachschub erobert' : 'Gegner holt Nachschub') : cur.by === me ? 'Supply secured' : 'Enemy takes the supply', (v) => { ui.small.textContent = v; });
      put('text', cur.prize?.[lang] ?? cur.prize?.de ?? '', (v) => { ui.text.textContent = v; });
      ui.prize.classList.toggle('tev-foe', cur.by !== me);
      put('pc', `#${colors[cur.by === 1 ? 1 : 0].getHexString()}`, (v) => { ui.prize.style.setProperty('--c', v); });
    }
  }

  function drawCrate(b) {
    let shown = !!cur, plate = false;
    if (cur) {
      const open = cur.takenAt === null ? -1 : Math.max(0, (b.tick - cur.takenAt) / 60);
      if (open > OPEN_SHOW + SINK) shown = false;
      else {
        const t = Math.max(0, (b.tick - cur.at) / 60), falling = !cur.landed && open < 0 && t < FALL;
        const h = falling ? HIGH * (1 - t / FALL) : 0;
        if (!cur.landed && !falling) { cur.landed = true; cur.hitAt = clock; sfx.thud(); dustRing(cur.x, cur.y, PERF.on ? 8 : 18, 220); }
        const sink = open > OPEN_SHOW ? (open - OPEN_SHOW) / SINK : 0;
        crate.position.copy(fx.place(cur.x, cur.y, 3 - 260 * sink)); crate.position.y += h * WS;
        crate.scale.setScalar(SCALE);
        const sway = falling ? Math.sin(t * 3.4) * 0.13 * (1 - t / FALL) : 0, hit = clock - (cur.hitAt ?? -9);
        body.rotation.z = sway; chute.rotation.z = sway * 1.6;
        body.scale.y = hit < 0.25 ? 1 - 0.25 * Math.sin((hit / 0.25) * Math.PI) : 1;
        // after the landing the chute collapses to one side and is gone
        const fold = falling ? 0 : clamp(hit / 0.8);
        chute.visible = falling || hit < 0.9;
        chute.scale.set(1 + 0.4 * fold, 1 - 0.95 * fold, 1 + 0.4 * fold); chute.position.x = 150 * fold * WS;
        lid.rotation.x = open < 0 ? 0 : -2.1 * (open < 0.22 ? open / 0.22 : 1 + 0.18 * Math.exp(-(open - 0.22) * 7) * Math.sin((open - 0.22) * 22));
        const flying = cur.burst && open >= 0 && open < 2.2;
        loot.count = flying ? (PERF.on ? 5 : LOOT) : 0;
        for (let i = 0; i < loot.count; i++) {
          const a = i * 2.4, v = 130 + (i % 4) * 55, up = 420 + (i % 5) * 70, ground = 14, fly = Math.min(open, (up + Math.sqrt(up * up + 2600 * (70 - ground))) / 1300);
          P.set(Math.cos(a) * v * fly * WS, (70 + up * fly - 650 * fly * fly) * WS, Math.sin(a) * v * 0.7 * fly * WS);
          loot.setMatrixAt(i, M.compose(P, Q.setFromEuler(E.set(fly * (6 + i), a, fly * 4)), S.set(1, 1, 1)));
        }
        if (flying) loot.instanceMatrix.needsUpdate = true;
        pennants.forEach((p, team) => { const v = open >= 0 ? (team === cur.by ? 1 : 0) : cur.hold[team]; p.visible = !falling && v > 0.01; p.position.y = (70 + 138 * v) * WS; p.rotation.y = Math.sin(clock * 5 + team * 2) * 0.25; });
        plate = !falling && open < 0;
      }
    }
    crate.visible = shown;
    if (!cur || !dom()) { if (ui) put('plate', 'hidden', (v) => { ui.plate.style.visibility = v; }); return; }
    let at = null;
    if (plate && fx.camera()) {
      size ??= (document.getElementById('cv') ?? document.documentElement).getBoundingClientRect();
      const p = fx.project(cur.x, cur.y, 180);
      if (p.z > -1 && p.z < 1 && Math.abs(p.x) < 1 && Math.abs(p.y) < 1) at = `translate(${Math.round(size.left + ((p.x + 1) / 2) * size.width - 75)}px,${Math.round(size.top + ((1 - p.y) / 2) * size.height - 20)}px)`;
    }
    put('plate', at ? 'visible' : 'hidden', (v) => { ui.plate.style.visibility = v; });
    if (!at) return;
    put('at', at, (v) => { ui.plate.style.transform = v; });
    ui.bars.forEach((n, team) => put(`bar${team}`, `scaleX(${cur.hold[team].toFixed(2)})`, (v) => { n.style.transform = v; }));
  }

  function assault(b, dt, fresh) {
    const w = b.w ?? TUG.w, ch = b.ch ?? TUG.ch;
    for (let team = 0; team < 2; team++) {
      const on = b.tick < (b.tug.rush?.[team] ?? 0);
      if (on && !rush[team] && !fresh) {
        sfx.horn(team !== me); rockets[team] = { t: 0 }; rushFor = BANNER;
        if (dom()) {
          const foe = team !== me;
          put('rush', ui.de ? (foe ? 'Feindlicher Sturmangriff!' : 'Sturmangriff!') : foe ? 'Enemy assault!' : 'Assault!', (v) => { ui.rush.textContent = v; });
          put('rc', `#${colors[team].getHexString()}`, (v) => { ui.rush.style.setProperty('--c', v); });
        }
      }
      rush[team] = on;
      // the signal flare over the house of the side
      const r = rockets[team];
      if (!r) continue;
      const x = team ? w - TUG.hqX - 120 : TUG.hqX + 120, y = ch / 2;
      r.t += dt;
      if (r.t < 1) fx.glow(x + rnd(5), y, 200 + 750 * r.t * (2 - r.t), 0, -60, 0, 50, 8, 0.5, 0xffc070);
      else {
        fx.glow(x, y, 950, 0, -40, 0, 420, 250, 1.8, colors[team], 0, 1);
        fx.glow(x, y, 950, 0, -40, 0, 140, 60, 1.6, 0xfff0d0, 0, 1);
        for (let i = 0; i < (PERF.on ? 6 : 18); i++) fx.glow(x, y, 950, rnd(330), rnd(330), rnd(200), 40, 6, 0.9 + Math.random() * 0.7, colors[team], 260);
        rockets[team] = null;
      }
    }
    let n = 0, puffs = 0;
    if (rush[0] || rush[1]) for (const u of b.units) {
      if (n >= FLAGS) break;
      if (u.dead || u.born === undefined || !rush[u.team] || UNITS[u.t].air) continue;
      const dir = u.team ? -1 : 1, rad = HB[u.t] ?? 24, top = (u.t === 'sol' ? 74 : rad * 2.4 + 40) + 48;
      const flagged = u.id % 3 === 0 ? 1 : 0; // a flag on every third man: a sign, not a forest
      banners.setMatrixAt(n, M.compose(fx.place(u.x - dir * 8, u.y, top), Q.setFromEuler(E.set(0, Math.sin(clock * 9 + u.id) * 0.3 + (dir > 0 ? Math.PI : 0), 0)), S.setScalar(flagged)));
      poles.setMatrixAt(n, M.compose(fx.place(u.x - dir * 8, u.y, top), Q.identity(), S.setScalar(flagged)));
      const long = (rad * 3 + 90) * (PERF.on ? 0.6 : 1);
      streaks.setMatrixAt(n, M.compose(fx.place(u.x - dir * rad * 0.5, u.y, 6), Q.setFromEuler(E.set(0, dir > 0 ? 0 : Math.PI, 0)), S.set(long * WS, 1, rad * 1.5 * WS)));
      banners.setColorAt(n, colors[u.team]); streaks.setColorAt(n, colors[u.team]);
      if (!PERF.on && puffs < 6 && Math.random() < dt * 4) { puffs++; fx.dust(u.x - dir * (rad + 20), u.y + rnd(16), 16, -dir * (40 + Math.random() * 60), 30 + Math.random() * 40, rnd(30), 34, 120, 0.8, 0xb49468, 0, 0.7); }
      n++;
    }
    for (const m of [poles, banners, streaks]) { m.count = n; if (n) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
  }

  /** lead: per team how far the foremost stand from their own end (-1: none). */
  function drums(b, dt, lead) {
    const w = b.w ?? TUG.w, len = w - 2 * TUG.hqX, far = Math.min(1500, len * 0.38), near = 300;
    let want = 0;
    for (const l of lead) {
      let n = 0, sum = 0;
      for (const p of l) if (p >= 0) { n++; sum += p; }
      if (n) want = Math.max(want, clamp((far - (w - TUG.hqX - sum / n)) / (far - near)));
    }
    if (want > 0) want = 0.08 + 0.92 * want;
    level += (want - level) * (1 - Math.exp(-dt * (want > level ? 0.9 : 0.6)));
    sfx.drums(b.over || still ? 0 : level);
  }

  function forget() {
    cur = null; last = -1; level = 0; still = false; prizeFor = rushFor = 0;
    rush.fill(false); rockets.fill(null); crate.visible = false; loot.count = 0;
    for (const m of [poles, banners, streaks]) m.count = 0;
    el?.remove(); el = ui = null; sfx.stop();
  }

  return {
    group, forget,
    frame(b, dt, lead) {
      const fresh = last < 0 || b.tick < last || b.tick - last > 120;
      const now = performance.now();
      if (b.tick !== last) moved = now;
      still = now - moved > 300; // real time: a held match is drawn with dt = 0
      last = b.tick; clock += dt;
      takeCrate(b, fresh); drawCrate(b); assault(b, dt, fresh); drums(b, dt, lead);
      prizeFor = Math.max(0, prizeFor - dt); rushFor = Math.max(0, rushFor - dt);
      if (ui) { card('p', ui.prize, b.over ? 0 : prizeFor, BANNER); card('r', ui.rush, b.over ? 0 : rushFor, BANNER); }
    },
    dispose() {
      globalThis.removeEventListener?.('resize', resize);
      el?.remove(); el = ui = null; sfx.dispose();
      for (const o of owned) o.dispose();
      for (const m of [loot, poles, banners, streaks]) m.dispose();
    },
  };
}

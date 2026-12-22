// highlight.js - after the briefing: the most consequential moment of the match, shown again the way an analyst would: where it was on
// the map, what happened seen from straight above, the core of it close up in slow motion, then the account. The match is rebuilt
// from its seed and log (the same deterministic sim), so this is what really happened. The picture is the untextured model view
// (sim-view.js); fire, impacts and losses are drawn on a canvas over it. game.js lets the field follow `playhead`.
import { FH } from './field-view.js';
import { createRt, rtAdvance, RT, SCORE } from './rt.js';
import { mulberry32 } from './sim.js';
import { cardName, cardPrice } from './rt-cards.js';
import { CSS } from './tally.js';

const TXT = {
  de: { title: 'SCHLÜSSELMOMENT', op: 'Rekonstruktion aus dem Gefechtsprotokoll', load: 'Protokoll wird rekonstruiert', shots: ['Lokalisierung', 'Draufsicht · Echtzeit', 'Nahaufnahme · Zeitlupe', 'Bilanz'], skip: 'Überspringen (Esc)', time: 'Spielzeit', sector: 'Sektor', feed: 'Verlustmeldungen', col: ['Zeit', 'Objekt', 'Wert'], lost: 'VERLUST', account: 'Schadensbilanz', total: 'Verlorener Wert', finding: (s, v, n) => `Befund: schwerster Schlagabtausch der Partie in Sektor ${s}: ${n} Verluste, ${v}`, house: 'Gebäude zerstört', none: 'keine Verluste' },
  en: { title: 'KEY MOMENT', op: 'Reconstructed from the battle log', load: 'Reconstructing the log', shots: ['Locating', 'Top view · real time', 'Close-up · slow motion', 'Account'], skip: 'Skip (Esc)', time: 'Match time', sector: 'Sector', feed: 'Loss reports', col: ['Time', 'Object', 'Value'], lost: 'LOSS', account: 'Damage account', total: 'Value lost', finding: (s, v, n) => `Finding: the heaviest exchange of the match in sector ${s}: ${n} losses, ${v}`, house: 'Building destroyed', none: 'no losses' },
};
const WINDOW = 8 * 60, RADIUS = 900, STEP = 6, SLICE = 6; // the moment: 8 s of the match within this circle
const INK = '#dbe6ee', CYAN = '#6fd0ff', ALERT = '#ff5c4d', AMBER = '#ffbe55';
const MONO = "'Cascadia Mono',Consolas,'SF Mono',Menlo,monospace";
const keyOf = (u) => (u.t === 'sol' ? u.w : u.t);
const worth = (u) => (keyOf(u) ? cardPrice(keyOf(u)) || 200_000 : 0);
const pause = () => new Promise((r) => setTimeout(r, 0));

/** The match again up to `tick`, in slices of about SLICE ms so that the page stays alive (a chunk of 1200 ticks froze it for over half a second: measured 578 ms with 83 units); `on` gets the events of each half second. */
async function rebuild(seed, log, tick, on, factions, copies) {
  let b = null;
  const c = copies && [...copies].reverse().find((k) => k.tick <= tick); // the match was noted while it ran: start from the last copy before the moment
  if (c) { b = structuredClone(c.b); b.rng = mulberry32(0); b.rng.set(c.rng); } else b = createRt(seed, factions); // factions = { factions, tactics }
  b.log = log.map((e) => ({ ...e }));
  let ev = [], t0 = performance.now();
  while (b.tick < tick && !b.over) {
    rtAdvance(b, Math.min(tick, b.tick + STEP), ev);
    if (on && (b.tick % 30 < STEP || b.tick >= tick)) { on(ev, b.tick); ev = []; } // the events are stamped to half a second
    else if (!on) ev = [];
    if (performance.now() - t0 > SLICE) { await pause(); t0 = performance.now(); }
  }
  if (on && ev.length) on(ev, b.tick);
  return b;
}

/** The heaviest moment of the match and the two battles that show it (one from its start, one from just before its core). Null: nothing happened. */
export async function prepareHighlight(seed, log, end, factions, rec) {
  const losses = [];
  if (rec && rec.losses) { // the deaths were noted while the match ran: no second run of the whole match (a 20 minute match took about 3 runs = half a minute; the stamps stay at half a second)
    for (const l of rec.losses) { const u = { t: l.t, w: l.w }; if (worth(u)) losses.push({ tick: Math.min(Math.ceil(l.tick / 30) * 30, end + 1), x: l.x, y: l.y, team: l.team, val: worth(u), key: keyOf(u) }); }
  } else await rebuild(seed, log, end + 1, (ev, tick) => {
    for (const e of ev) if (e.k === 'death' && !e.u.abandoned && worth(e.u)) losses.push({ tick, x: e.u.x, y: e.u.y, team: e.u.team, val: worth(e.u), key: keyOf(e.u) });
  }, factions);
  if (!losses.length) return null;
  let best = null;
  for (const a of losses) {
    const near = losses.filter((l) => l.tick >= a.tick && l.tick < a.tick + WINDOW && Math.hypot(l.x - a.x, l.y - a.y) < RADIUS);
    const both = near.some((l) => l.team === 0) && near.some((l) => l.team === 1) ? 1.3 : 1; // a fight both ways says more than a slaughter
    const score = near.reduce((s, l) => s + l.val, 0) * both;
    if (!best || score > best.score) best = { score, near };
  }
  const list = best.near, value = list.reduce((s, l) => s + l.val, 0);
  const x = list.reduce((s, l) => s + l.x * l.val, 0) / value, y = list.reduce((s, l) => s + l.y * l.val, 0) / value;
  const from = Math.max(1, list[0].tick - 3 * 60), to = Math.min(end, list[list.length - 1].tick + 2 * 60);
  // the core: where the value falls fastest (2.5 s)
  let core = list[0], top = 0;
  for (const a of list) { const v = list.filter((l) => l.tick >= a.tick && l.tick < a.tick + 150).reduce((s, l) => s + l.val, 0); if (v > top) { top = v; core = a; } }
  const close = list.filter((l) => l.tick >= core.tick && l.tick < core.tick + 150);
  const cx = close.reduce((s, l) => s + l.x * l.val, 0) / top, cy = close.reduce((s, l) => s + l.y * l.val, 0) / top;
  const coreFrom = Math.max(1, core.tick - 75);
  return { x, y, cx, cy, from, to: Math.max(to, from + 5 * 60), coreFrom, coreTo: coreFrom + 4 * 60, list, value, wide: await rebuild(seed, log, from, undefined, factions, rec && rec.copies), near: await rebuild(seed, log, coreFrom, undefined, factions, rec && rec.copies) };
}

/** o: { lang, names, colors, prepared (promise), field: { show(battle), seek(tick), clear() }, camera: { focus, orbit, yaw, project }, sim, sound, onDone } */
export function runHighlight(o) {
  const t = TXT[o.lang] || TXT.en;
  const money = (v) => (v >= 1e6 ? `${(v / 1e6).toLocaleString(o.lang, { maximumFractionDigits: 2 })} ${o.lang === 'de' ? 'Mio $' : 'M $'}` : `${Math.round(v / 1000)} K $`);
  const clockOf = (tick) => `${String(Math.floor(tick / 3600)).padStart(2, '0')}:${String(Math.floor(tick / 60) % 60).padStart(2, '0')}`;
  const name = (key) => cardName(key, o.lang).replace(/­/g, '');

  const style = document.createElement('style');
  style.textContent = CSS + `
#bfFeed.hl{display:block}
#bfShot{left:50%;bottom:16px;transform:translateX(-50%);width:min(720px,calc(100vw - 32px));padding:10px 18px 12px}
#bfShot .hd{display:flex;justify-content:space-between;align-items:center;gap:12px}
#bfShot button{font-size:11px;color:#71838f;background:none;border:1px solid rgba(150,180,200,.22);padding:2px 10px;cursor:pointer}
#bfShot button:hover{color:${INK};border-color:${CYAN}}
#bfShot .step{display:flex;gap:6px;margin-top:8px}
#bfShot .step div{flex:1;font-size:10px;letter-spacing:.12em;color:#71838f;padding-top:5px;border-top:2px solid rgba(150,180,200,.2)}
#bfShot .step div.on{color:${INK};border-color:${CYAN}}
#bfShot table{width:100%;border-collapse:collapse;margin-top:8px}
#bfShot td{font-size:13px;padding:2px 0;border-bottom:1px solid rgba(150,180,200,.1);vertical-align:top}
#bfShot td:first-child{width:28%}
#bfShot td:last-child{text-align:right;width:18%}
#bfShot .verdict{margin-top:8px;font-size:12px;text-align:center;color:${CYAN}}`;
  const cv = document.createElement('canvas');
  cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:45;pointer-events:none';
  const panel = (id, html) => { const e = document.createElement('div'); e.id = id; e.className = 'bf'; e.innerHTML = html; return e; };
  const head = panel('bfHead', `<span class="cap">${t.op}</span><b>${t.title}</b><div class="cap mono" data-meta></div><div class="st" data-st></div>`);
  const feed = panel('bfFeed', `<div class="cap">${t.feed}</div><table><thead><tr>${t.col.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody></tbody></table>`);
  feed.classList.add('hl');
  const foot = panel('bfShot', `<div class="hd"><span class="cap" data-title></span><button type="button">${t.skip}</button></div><div class="step">${t.shots.map((s) => `<div class="cap">${s}</div>`).join('')}</div><div data-sum></div>`);
  document.head.append(style); document.body.append(cv, head, feed, foot); document.body.classList.add('briefing');
  const g = cv.getContext('2d'), q = (e, s) => e.querySelector(s), body = q(feed, 'tbody');

  let hl = null, over = false, raf = 0, last = null, clock = 0, shot = -1, shotAt = 0, head_ = 0;
  let marks = [], rings = [], beams = [];
  const LEN = [2.8, 0, 0, 4.5]; // seconds; shots 1 and 2 last as long as their piece of the match
  const SPEED = [0, 1, 0.4, 0];

  function stop() {
    if (over) return;
    over = true; cancelAnimationFrame(raf); o.field.clear(); o.sim(0);
    for (const e of [cv, head, feed, foot, style]) e.remove();
    document.body.classList.remove('briefing'); removeEventListener('keydown', key, true);
  }
  function finish() { if (over) return; stop(); o.onDone(); }
  const key = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(); } };
  addEventListener('keydown', key, true);
  q(foot, 'button').onclick = finish;

  const sector = (x) => 'ABC'[Math.min(2, Math.floor((3 * (o.winner === 0 ? x : RT.w - x)) / RT.w))] ?? 'A';
  function enter(i) {
    shot = i; shotAt = clock;
    foot.querySelectorAll('.step div').forEach((d, k) => d.classList.toggle('on', k === i));
    q(head, '[data-st]').textContent = t.shots[i];
    marks = []; rings = []; beams = [];
    if (i === 0) { o.field.show(hl.wide); head_ = hl.from; o.camera.orbit(o.camera.yaw, 1.53); o.camera.focus(RT.w / 2, FH / 2, 1); o.sound('reveal', 1); }
    if (i === 1) { o.camera.focus(hl.x, hl.y, 4.2); o.sound('count', 1); }
    if (i === 2) { body.innerHTML = ''; o.field.show(hl.near); head_ = hl.coreFrom; o.camera.focus(hl.cx, hl.cy, 7); o.camera.orbit(o.camera.yaw - 0.75, 0.46); o.sound('bonus', 1); }
    if (i === 3) {
      o.camera.orbit(o.camera.yaw, 1.45); o.camera.focus(hl.x, hl.y, 4.2); o.sound('total', 1);
      marks = hl.list.map((l) => ({ ...l, at: clock }));
      const rows = [0, 1].map((team) => {
        const mine = hl.list.filter((l) => l.team === team), count = {};
        for (const l of mine) count[l.key] = (count[l.key] || 0) + 1;
        const what = Object.entries(count).sort((a, b) => cardPrice(b[0]) - cardPrice(a[0])).map(([k, n]) => `${n} × ${name(k)}`).join(', ') || t.none;
        return `<tr><td style="color:${o.colors[team]}"></td><td>${what}</td><td class="mono">${money(mine.reduce((s, l) => s + l.val, 0))}</td></tr>`;
      }).join('');
      q(foot, '[data-sum]').innerHTML = `<table>${rows}</table><div class="verdict">${t.finding(sector(hl.x), money(hl.value), hl.list.length)}</div>`;
      q(foot, '[data-sum]').querySelectorAll('tr td:first-child').forEach((td, k) => { td.textContent = o.names[k]; });
    }
  }

  /** The events of the replayed steps (game.js hands them on). */
  function events(ev) {
    if (!hl) return;
    for (const e of ev) {
      if (e.k === 'death' && worth(e.u) && !e.u.abandoned) {
        const l = { x: e.u.x, y: e.u.y, team: e.u.team, key: keyOf(e.u), val: worth(e.u), at: clock };
        marks.push(l); o.sound('through', 1);
        const tr = document.createElement('tr');
        tr.innerHTML = `<td class="mono">${clockOf(head_)}</td><td><i style="background:${o.colors[l.team]}"></i></td><td class="mono">${money(l.val)}</td>`;
        tr.children[1].append(name(l.key));
        body.prepend(tr);
        while (body.children.length > 9) body.lastChild.remove();
      } else if (e.k === 'nukehit') rings.push({ x: e.x, y: e.y, r: 900, at: clock });
      else if (e.k === 'gunhit') rings.push({ x: e.x, y: e.y, r: e.gun ? 260 : 90, at: clock });
      else if (e.k === 'impact' || e.k === 'nade' || e.k === 'javhit' || e.k === 'airhit' || (e.k === 'hit' && e.big) || e.k === 'bld') rings.push({ x: e.x, y: e.y, r: e.k === 'impact' ? 250 : e.k === 'javhit' ? 200 : e.r || 90, at: clock });
      else if (e.k === 'flame' || e.k === 'zap') beams.push({ x: e.x, y: e.y, x2: e.x2, y2: e.y2, at: clock, flame: e.k === 'flame' });
    }
  }

  const P = (x, y, z = 0) => o.camera.project(x, y, z);
  function seg(a, c, colour, width, dash = []) { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(c[0], c[1]); g.strokeStyle = colour; g.lineWidth = width; g.setLineDash(dash); g.stroke(); g.setLineDash([]); }
  function circle(x, y, r, colour, width, dash = []) {
    g.beginPath();
    for (let i = 0; i <= 48; i++) { const a = (i / 48) * Math.PI * 2, p = P(x + Math.cos(a) * r, y + Math.sin(a) * r, 3); if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }
    g.strokeStyle = colour; g.lineWidth = width; g.setLineDash(dash); g.stroke(); g.setLineDash([]);
  }
  function write(str, x, y, colour, size = 11, align = 'left') {
    g.font = `500 ${size}px ${MONO}`; g.textAlign = align; g.textBaseline = 'middle';
    const w = g.measureText(str).width + 10, left = align === 'center' ? x - w / 2 : x - 5;
    g.fillStyle = 'rgba(7,11,15,.82)'; g.fillRect(left, y - size * 0.75, w, size * 1.5);
    g.fillStyle = colour; g.fillText(str, x, y + 0.5);
  }
  function overlay(b) {
    const age = clock - shotAt;
    if (shot === 0) { // the whole table, a cross that closes in on the place
      const k = Math.min(1, age / 1.5), e = 1 - (1 - k) ** 3, c = P(hl.x, hl.y), w = innerWidth, h = innerHeight;
      const x = w / 2 + (c[0] - w / 2) * e, y = h / 2 + (c[1] - h / 2) * e;
      seg([x, 0], [x, h], 'rgba(111,208,255,.45)', 1); seg([0, y], [w, y], 'rgba(111,208,255,.45)', 1);
      for (const d of [RT.w / 3, (2 * RT.w) / 3]) seg(P(d, 0), P(d, FH), 'rgba(219,230,238,.35)', 1, [2, 5]);
      SCORE.thirds.forEach((_, i) => { const p = P((RT.w * (i + 0.5)) / 3, 0); write(`${t.sector} ${sector((RT.w * (i + 0.5)) / 3)}`, p[0], p[1] - 14, INK, 11, 'center'); });
      if (k >= 1) { circle(hl.x, hl.y, RADIUS * (1 + 0.25 * Math.max(0, 1 - (age - 1.5) * 3)), ALERT, 2); write(`${t.sector} ${sector(hl.x)} · ${Math.round(hl.x)} / ${Math.round(hl.y)}`, c[0], c[1] - 60, ALERT, 13, 'center'); }
      return;
    }
    if (shot === 1) {
      circle(hl.x, hl.y, RADIUS, 'rgba(255,92,77,.55)', 1, [8, 6]);
      const taken = []; // who is who: every unit in the circle is framed, named where there is room
      for (const u of b.units) {
        if (u.dead || u.home || !keyOf(u) || Math.hypot(u.x - hl.x, u.y - hl.y) > RADIUS) continue;
        const p = P(u.x, u.y, 20);
        g.strokeStyle = o.colors[u.team]; g.lineWidth = 1; g.strokeRect(p[0] - 11, p[1] - 11, 22, 22);
        if (taken.some((t2) => Math.abs(t2[0] - p[0]) < 96 && Math.abs(t2[1] - p[1]) < 18)) continue;
        taken.push(p);
        write(name(keyOf(u)), p[0], p[1] + 22, INK, 10, 'center');
      }
    }
    for (const s of b.bullets) { // fire: each round a short line in the colour of who fired it
      const p = P(s.x, s.y, s.z ?? 10), from = P(s.x - s.vx * 0.05, s.y - s.vy * 0.05, s.z ?? 10);
      seg(from, p, s.big || s.rk ? AMBER : o.colors[s.team] ?? INK, s.big || s.rk ? 2.5 : 1.2);
    }
    for (const m of b.missiles) { const p = P(m.x, m.y, 40); circle(m.x, m.y, 14, AMBER, 1.5); seg(P(m.x, m.y), p, 'rgba(255,190,85,.6)', 1, [3, 3]); }
    for (const s of b.shells) circle(s.x1, s.y1, 60, AMBER, 1, [4, 4]); // where a shell will come down
    beams = beams.filter((s) => clock - s.at < 0.2);
    for (const s of beams) seg(P(s.x, s.y, 14), P(s.x2, s.y2, 14), s.flame ? ALERT : INK, s.flame ? 4 : 1);
    rings = rings.filter((r) => clock - r.at < 0.9);
    for (const r of rings) { const k = (clock - r.at) / 0.9; circle(r.x, r.y, r.r * (0.3 + 0.7 * Math.sqrt(k)), `rgba(255,190,85,${1 - k})`, 2); }
    for (const l of marks) {
      const a = clock - l.at, p = P(l.x, l.y, 10), k = Math.min(1, a / 0.25), r = 7 + 16 * (1 - k);
      seg([p[0] - r, p[1] - r], [p[0] + r, p[1] + r], ALERT, 2.5); seg([p[0] + r, p[1] - r], [p[0] - r, p[1] + r], ALERT, 2.5);
      g.strokeStyle = o.colors[l.team]; g.lineWidth = 1; g.strokeRect(p[0] - r - 4, p[1] - r - 4, 2 * r + 8, 2 * r + 8);
      if (a < 1.6 && shot !== 3) write(`${t.lost} · ${name(l.key)}`, p[0], p[1] - r - 16, ALERT, shot === 2 ? 13 : 11, 'center');
    }
  }

  function frame(ms) {
    if (over) return;
    const dt = last === null ? 0 : Math.min(0.1, (ms - last) / 1000);
    last = ms;
    const d = Math.min(devicePixelRatio || 1, 2), w = innerWidth, h = innerHeight;
    if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
    o.sim(1);
    if (hl) {
      clock += dt;
      const age = clock - shotAt, end = shot === 1 ? hl.to : hl.coreTo;
      if (SPEED[shot]) { head_ = Math.min(end, head_ + dt * 60 * SPEED[shot]); o.field.seek(Math.floor(head_)); }
      if (shot === 2) o.camera.orbit(o.camera.yaw + dt * 0.09);
      q(head, '[data-meta]').textContent = `${t.time} ${clockOf(head_)} · ${t.sector} ${sector(hl.x)}`;
      if (SPEED[shot] ? head_ >= end && age > 1 : age >= LEN[shot]) { if (shot === 3) return finish(); enter(shot + 1); }
      overlay(shot === 2 ? hl.near : hl.wide);
    }
    raf = requestAnimationFrame(frame);
  }
  q(head, '[data-st]').textContent = t.load;
  raf = requestAnimationFrame(frame);
  o.prepared.then((found) => { if (over) return; if (!found) return finish(); hl = found; enter(0); }).catch((e) => { console.error(e); finish(); });
  return { stop, events };
}

// gunship.js - aboard one's own gunship: the table as the uncovered model of the briefing, seen from the plane circling it.
// Left click fires, right click zooms in on a spot and out again, 1/2 (or the wheel) picks the gun. Orders go through the
// match like every other one; this file only draws and asks.
import { FH } from './field-view.js';
import { RT } from './rt.js';
import { DT, GUNSHIP, NUKE, UNITS } from './sim.js';
import { cardName } from './rt-cards.js';
import { CSS } from './tally.js';
import { shipAt } from './gunship-fx.js';
import { planeZ } from './plane-height.js';

const INK = '#dbe6ee', CYAN = '#6fd0ff', AMBER = '#ffbe55', ALERT = '#ff5c4d', MONO = 'ui-monospace, "Cascadia Mono", Consolas, monospace';
const TXT = {
  de: { op: 'Luftunterstützung', title: 'GUNSHIP', left: 'auf Station', gun: ['Leichtes Geschütz', 'Schweres Geschütz'], hint: 'Linksklick feuern · Rechtsklick zoomen · 1 / 2 Geschütz', ready: 'bereit', load: 'lädt', down: 'Ausschaltung', in: 'Gunship im Anflug' },
  en: { op: 'Air support', title: 'GUNSHIP', left: 'on station', gun: ['Light gun', 'Heavy gun'], hint: 'Left click fire · right click zoom · 1 / 2 gun', ready: 'ready', load: 'reloading', down: 'Kill', in: 'Gunship inbound' },
};

/** o: { lang, colors: [c0, c1], team, battle(), ship() (own gunship or undefined), camera: { focus, orbit, project, pick, reset }, sim, fire(gun, x, y), sound } */
export function createGunshipView(o) {
  const t = TXT[o.lang] || TXT.en;
  const name = (u) => { const k = u.card || (u.t === 'sol' ? u.w : u.t); try { return cardName(k, o.lang).replace(/­/g, ''); } catch { return k; } };
  const style = document.createElement('style');
  style.textContent = CSS + `
#gsPad{position:fixed;inset:0;z-index:44;cursor:crosshair}
#gsGuns{left:50%;bottom:16px;transform:translateX(-50%);width:min(560px,calc(100vw - 32px));padding:10px 14px 12px}
#gsGuns .row{display:flex;gap:10px}
#gsGuns button{flex:1;text-align:left;padding:7px 10px;color:#71838f;background:none;border:1px solid rgba(150,180,200,.22);cursor:pointer}
#gsGuns button.on{color:${INK};border-color:${CYAN}}
#gsGuns button b{display:block;font-size:13px}
#gsGuns button span{font-size:10px;letter-spacing:.14em;text-transform:uppercase}
#gsGuns button i{display:block;height:3px;margin-top:5px;background:${CYAN};width:100%;transform-origin:left}
#gsGuns .cap{display:block;text-align:center;margin-top:8px}`;
  const pad = document.createElement('div'); pad.id = 'gsPad';
  const cv = document.createElement('canvas');
  cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:45;pointer-events:none';
  const panel = (id, html) => { const e = document.createElement('div'); e.id = id; e.className = 'bf'; e.innerHTML = html; return e; };
  const head = panel('bfHead', `<span class="cap">${t.op}</span><b>${t.title}</b><div class="cap mono" data-meta></div><div class="st">${t.left}</div>`);
  const guns = panel('gsGuns', `<div class="row">${t.gun.map((n, i) => `<button type="button" data-gun="${i}"><b>${i + 1} · ${n}</b><span></span><i></i></button>`).join('')}</div><span class="cap">${t.hint}</span>`);
  const g = cv.getContext('2d');
  let on = false, gun = 0, zoom = null, mouse = [innerWidth / 2, innerHeight / 2], marks = [], sent = [], last = [-1e9, -1e9];

  function choose(i) { gun = i; guns.querySelectorAll('button').forEach((b, k) => b.classList.toggle('on', k === i)); }
  guns.addEventListener('click', (e) => { const b = e.target.closest('[data-gun]'); if (b) choose(+b.dataset.gun); });
  pad.addEventListener('pointermove', (e) => { mouse = [e.clientX, e.clientY]; });
  pad.addEventListener('contextmenu', (e) => e.preventDefault());
  pad.addEventListener('wheel', (e) => { e.preventDefault(); choose(e.deltaY > 0 ? 1 : 0); }, { passive: false });
  pad.addEventListener('pointerdown', (e) => {
    e.preventDefault(); mouse = [e.clientX, e.clientY];
    const p = o.camera.pick(e.clientX, e.clientY);
    if (e.button === 2) { zoom = zoom ? null : p; o.sound('count', zoom ? 1 : 0.5); return; }
    if (e.button !== 0 || !p || p[0] < 0 || p[0] > RT.w || p[1] < 0 || p[1] > FH) return;
    const b = o.battle(), def = GUNSHIP.guns[gun];
    if (b.tick - last[gun] < def.every) return;
    if (!o.fire(gun, p[0], p[1])) return;
    last[gun] = b.tick;
    sent.push({ x: p[0], y: p[1], gun, tick: b.tick });
  });
  const key = (e) => {
    if (e.key === '1' || e.key === '2') { choose(+e.key - 1); e.preventDefault(); e.stopPropagation(); }
  };

  function open() {
    on = true; gun = 0; zoom = null; marks = []; sent = []; last = [-1e9, -1e9];
    document.head.append(style); document.body.append(pad, cv, head, guns); document.body.classList.add('briefing');
    addEventListener('keydown', key, true);
    choose(0); o.sim(1); o.sound('reveal', 1);
  }
  function close() {
    if (!on) return;
    on = false;
    for (const e of [pad, cv, head, guns, style]) e.remove();
    document.body.classList.remove('briefing'); removeEventListener('keydown', key, true);
    o.sim(0); o.camera.reset();
  }

  /** The events of the match's steps (game.js hands them on). */
  function events(ev) {
    if (!on) return;
    for (const e of ev) if (e.k === 'death' && e.u.team !== o.team && !e.u.empty) { marks.push({ x: e.u.x, y: e.u.y, at: performance.now(), name: name(e.u) }); o.sound('through', 1); }
  }

  const P = (x, y, z = 0) => o.camera.project(x, y, z);
  function seg(a, c, colour, width) { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(c[0], c[1]); g.strokeStyle = colour; g.lineWidth = width; g.stroke(); }
  function circle(x, y, r, colour, width, dash = []) {
    g.beginPath();
    for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2, p = P(x + Math.cos(a) * r, y + Math.sin(a) * r, 3); if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }
    g.strokeStyle = colour; g.lineWidth = width; g.setLineDash(dash); g.stroke(); g.setLineDash([]);
  }
  function write(str, x, y, colour, size = 11) {
    g.font = `500 ${size}px ${MONO}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const w = g.measureText(str).width + 10;
    g.fillStyle = 'rgba(7,11,15,.82)'; g.fillRect(x - w / 2, y - size * 0.75, w, size * 1.5);
    g.fillStyle = colour; g.fillText(str, x, y + 0.5);
  }

  function draw(b, ship) {
    const d = Math.min(devicePixelRatio || 1, 2), w = innerWidth, h = innerHeight;
    if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
    for (const u of b.units) { // every unit framed in its team's colour
      if (u.dead || u.home) continue;
      const p = P(u.x, u.y, UNITS[u.t].air ? planeZ(u.id) ?? 100 : 20), r = zoom ? 14 : 7;
      g.strokeStyle = o.colors[u.team]; g.lineWidth = u.team === o.team ? 1 : 1.6; g.strokeRect(p[0] - r, p[1] - r, 2 * r, 2 * r);
      if (zoom && u.team !== o.team && Math.hypot(p[0] - mouse[0], p[1] - mouse[1]) < 90) write(name(u), p[0], p[1] + r + 10, INK, 10);
    }
    for (const n of b.nukes) { // ground an atom bomb has contaminated (or is about to)
      const age = (b.tick - n.tick) * DT;
      if (age < NUKE.delay + NUKE.secs) circle(n.x, n.y, NUKE.r, age < NUKE.delay ? ALERT : '#9be84a', 2, [10, 6]);
    }
    for (const s of b.bullets) seg(P(s.x - s.vx * 0.05, s.y - s.vy * 0.05, s.z ?? 10), P(s.x, s.y, s.z ?? 10), o.colors[s.team] ?? INK, 1.2);
    for (const s of b.bombs.slice(b.bomb)) { // own shells on their way: from the plane to the ground
      if (s.gun === undefined || s.team !== o.team || b.tick < s.from) continue;
      const k = Math.min(1, (b.tick - s.from) / (s.tick - s.from)), a = shipAt(ship, s.from), at = (q) => [a.x + (s.x - a.x) * q, a.y + (s.y - a.y) * q, a.z * (1 - q)];
      const tail = at(Math.max(0, k - 0.18)), head_ = at(k);
      // the plane is where the viewer sits: the first part of the way would cross the whole picture
      if (k > 0.45) seg(P(...tail), P(...head_), AMBER, s.gun ? 4 : 1.6);
      circle(s.x, s.y, s.r, `rgba(255,190,85,${0.35 + 0.5 * k})`, s.gun ? 2 : 1, [5, 4]);
    }
    sent = sent.filter((s) => b.tick - s.tick < 36); // ordered, not yet in the air
    for (const s of sent) circle(s.x, s.y, GUNSHIP.guns[s.gun].r, 'rgba(255,190,85,.5)', 1, [3, 5]);
    const now = performance.now();
    marks = marks.filter((m) => now - m.at < 1800);
    for (const m of marks) {
      const p = P(m.x, m.y, 10), r = 8 + 16 * Math.max(0, 1 - (now - m.at) / 250);
      seg([p[0] - r, p[1] - r], [p[0] + r, p[1] + r], ALERT, 2.5); seg([p[0] + r, p[1] - r], [p[0] - r, p[1] + r], ALERT, 2.5);
      write(`${t.down} · ${m.name}`, p[0], p[1] - r - 12, ALERT);
    }
    // the sight: the area of the chosen gun on the ground, hair lines across the picture
    const aim = o.camera.pick(mouse[0], mouse[1]), def = GUNSHIP.guns[gun], ready = b.tick - last[gun] >= def.every, col = ready ? INK : '#71838f';
    const [mx, my] = mouse;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) seg([mx + dx * 14, my + dy * 14], [mx + dx * 60, my + dy * 60], col, 1);
    if (aim) circle(aim[0], aim[1], gun ? def.r : def.spread + def.r, col, gun ? 2 : 1);
    if (aim) write(`${Math.round(aim[0])} / ${Math.round(aim[1])}`, mx + 62, my - 12, col, 10);
    seg([w / 2 - 30, h / 2], [w / 2 - 12, h / 2], 'rgba(219,230,238,.35)', 1); seg([w / 2 + 12, h / 2], [w / 2 + 30, h / 2], 'rgba(219,230,238,.35)', 1);
  }

  /** Once per frame: opens with the own gunship, follows it and closes when it leaves. */
  function frame() {
    const b = o.battle(), ship = b && !b.over ? o.ship() : null;
    if (!ship) return close();
    if (!on) open();
    const at = shipAt(ship, b.tick);
    o.camera.orbit(Math.atan2(Math.cos(at.a), Math.sin(at.a)), zoom ? 0.85 : 0.72); // look in from where the plane is
    if (zoom) o.camera.focus(zoom[0], zoom[1], 4.6); else o.camera.focus(RT.w / 2, FH / 2, 1.25);
    head.querySelector('[data-meta]').textContent = `T-${String(Math.max(0, Math.ceil((ship.until - b.tick) * DT))).padStart(2, '0')} s`;
    guns.querySelectorAll('button').forEach((el, i) => {
      const k = Math.min(1, (b.tick - last[i]) / GUNSHIP.guns[i].every);
      el.querySelector('span').textContent = k >= 1 ? t.ready : t.load; el.querySelector('i').style.transform = `scaleX(${k})`;
    });
    draw(b, ship);
  }
  return { frame, events, close, get on() { return on; } };
}

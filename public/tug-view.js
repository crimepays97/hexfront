// tug-view.js - the page of the mode "Tauziehen" over the main menu: the stage of the menu (unit-stage.js) plays the local match (tug-match.js) with the real models,
// sounds and effects; a fixed slanted camera that only slides sideways; the life bars of the two houses. The controls are in tug-hud.js, the picture of the lane in tug-scene.js.
import { SHOW } from './unit-stage.js';
import { current } from './colors.js';
import { TUG } from './tug-cards.js';
import { newTugMatch } from './tug-match.js';
import { createTugScene } from './tug-scene.js';
import { chooseLoadout } from './tug-loadout.js';
import { createHud } from './tug-hud.js';
import { createTugTutorial, tutorialMatch } from './tug-tutorial.js';

const PITCH = (35 * Math.PI) / 180, FOV = 28; // elevation of the camera, field of view of the renderer
const HALF = 1550; // half of what the picture is wide at least: the lane, both houses and the workers behind them
const PAN = 100; // how far the camera slides to either side
const UPRIGHT = { half: 920, pitch: (55 * Math.PI) / 180, back: -900 }; // upright: half of the width of the lane in view, a steeper look, the middle of the picture moved towards the own house (above the controls)
const T = { de: { title: 'Tauziehen', own: 'Dein Haus', foe: 'Gegnerisches Haus' }, en: { title: 'Tug of war', own: 'Your house', foe: 'Enemy house' } };

/** Opens the mode; done() after closing. `tutorial`: the guided match of tug-tutorial.js, without the choice of cards. */
export function openTug(lang, done, { tutorial = false } = {}) {
  const l = lang === 'de' ? 'de' : 'en', t = T[l], num = (v) => Math.max(0, Math.ceil(v)).toLocaleString(l === 'de' ? 'de-DE' : 'en-US');
  const view = SHOW.view;
  let M = null, stage = null, hud = null, paused = false, alive = true, pan = 0, drag = null, last = performance.now(), loadout = null, lesson = null;
  const keys = new Set();

  const el = document.createElement('div'); el.id = 'tug'; el.lang = l; el.tabIndex = -1; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', t.title);
  el.style.cssText = 'position:fixed;inset:0;z-index:95;touch-action:none;outline:0;user-select:none;color:#ece6d8;font:14px/1.3 Bahnschrift,\'Segoe UI\',system-ui,sans-serif';
  // the life of the two houses, floating over their roofs
  const bars = [0, 1].map((team) => {
    const b = document.createElement('div'); b.className = 'tug-life'; b.dataset.team = team; b.title = team ? t.foe : t.own; b.hidden = true;
    b.style.cssText = 'position:absolute;left:0;top:0;width:clamp(84px,10vw,170px);text-align:center;pointer-events:none;text-shadow:0 1px 2px #000;font-variant-numeric:tabular-nums;font-size:clamp(11px,1vw,14px)';
    b.innerHTML = '<span></span><i style="display:block;height:clamp(6px,0.7vw,10px);background:#14110dcc;border:1px solid #000a;border-radius:2px;overflow:hidden"><b style="display:block;height:100%;transform-origin:0 0"></b></i>';
    el.append(b); return b;
  });

  const upright = () => innerHeight > innerWidth; // a phone held upright: the lane runs upwards, the own house at the bottom
  const aim = () => {
    const aspect = innerWidth / innerHeight, up = upright();
    Object.assign(view, { x: TUG.w / 2 + (up ? UPRIGHT.back : pan), y: TUG.ch / 2 + (up ? 0 : 40), yaw: up ? -Math.PI / 2 : 0, pitch: up ? UPRIGHT.pitch : PITCH, shift: 0, d: (up ? UPRIGHT.half : HALF) / (Math.tan((FOV * Math.PI) / 360) * aspect), lim: [-PAN, TUG.w + PAN, -TUG.ch, 2 * TUG.ch] });
    delete view.grab;
  };

  function start() {
    M = tutorial ? tutorialMatch() : newTugMatch({ seed: (Math.random() * 1e9) | 0, loadouts: [loadout] });
    stage = createTugScene();
    SHOW.scene = stage.scene; SHOW.startDuel(M.f); SHOW.duel.aimed = true;
    paused = false; pan = 0; aim();
    document.body.classList.add('stage');
    hud = createHud(el, M, { lang: l, pause: (on) => { paused = on ?? !paused; return paused; }, again, close });
    el.focus({ preventScroll: true });
    if (tutorial) lesson = createTugTutorial(el, M, { lang: l, again, close });
  }
  function end() {
    if (!M) return;
    lesson?.dispose(); lesson = null;
    hud.dispose(); hud = null;
    SHOW.stop(); document.body.classList.remove('stage');
    const old = stage; M = null; stage = null; for (const b of bars) b.hidden = true;
    requestAnimationFrame(() => requestAnimationFrame(() => { if (SHOW.scene === old.scene) SHOW.scene = null; old.dispose(); })); // the renderer lets go of it first
  }
  function again() { end(); requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => { if (alive) start(); }))); }
  function close() {
    if (!alive) return;
    alive = false; end(); removeEventListener('keyup', up); el.remove(); done?.();
  }

  function life() {
    const houses = M.b.tug.hq.map((id) => M.b.units.find((u) => u.id === id));
    bars.forEach((o, team) => {
      const u = houses[team], at = stage.scene.px(u.x, u.y, stage.roof[team] + 175);
      o.hidden = !at; if (!at) return;
      const text = `${num(u.hp)} / ${num(u.mh)}`; if (o.firstChild.textContent !== text) o.firstChild.textContent = text;
      const fill = o.lastChild.firstChild; fill.style.background = team ? current.enemy : current.own; fill.style.transform = `scaleX(${Math.max(0, u.hp / u.mh)})`;
      o.style.transform = `translate(${Math.round(Math.max(4, Math.min(innerWidth - o.offsetWidth - 4, at[0] - o.offsetWidth / 2)))}px,${Math.round(Math.max(2, at[1] - o.offsetHeight))}px)`;
    });
    return houses.map((u) => u.hp <= 0);
  }

  function step() {
    if (!alive) return; requestAnimationFrame(step);
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (!M || SHOW.b !== M.b) return;
    const side = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
    pan = Math.max(-PAN, Math.min(PAN, pan + side * 1400 * dt));
    aim();
    const held = lesson?.frame() || paused; // the tutorial holds the match while it explains
    SHOW.duel.running = !held;
    for (const team of [0, 1]) stage.workers(team, M.b.workers[team]);
    const fallen = life();
    stage.frame(now, held ? 0 : dt, fallen);
    if (M.f.over) for (const u of M.b.units) if (u.safe && fallen[u.team]) u.rz = Math.max(12, u.rz - dt * 45); // the match is over: they sink with their house
    hud.frame();
  }

  // only sideways: no turning, no zoom
  el.addEventListener('pointerdown', (e) => { if (e.target !== el || e.button !== 0) return; el.setPointerCapture(e.pointerId); drag = e.clientX; el.focus({ preventScroll: true }); });
  el.addEventListener('pointermove', (e) => { if (drag === null || upright()) return; pan = Math.max(-PAN, Math.min(PAN, pan - (e.clientX - drag) * ((2 * HALF) / innerWidth))); drag = e.clientX; });
  el.addEventListener('pointerup', () => { drag = null; });
  el.addEventListener('pointercancel', () => { drag = null; });
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('wheel', (e) => e.preventDefault(), { passive: false });
  el.addEventListener('keydown', (e) => {
    e.stopPropagation(); if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (['a', 'd', 'arrowleft', 'arrowright'].includes(k)) { keys.add(k); e.preventDefault(); }
  });
  const up = (e) => keys.delete(e.key.toLowerCase()); addEventListener('keyup', up);

  document.body.append(el); step();
  if (tutorial) start(); else chooseLoadout(el, l).then((list) => { if (!alive) return; if (!list) return close(); loadout = list; start(); });
  if (typeof window !== 'undefined') window.__tug = { // for developers and tests
    get M() { return M; }, view, get stage() { return stage; }, close,
    /** Plays `seconds` of the match at once, without being shown. */
    skip(seconds) { for (let i = 0; M && i < seconds * 60 && !M.f.over; i++) M.f.step(M.f, []); },
  };
}

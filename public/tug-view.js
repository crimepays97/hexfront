// tug-view.js - the page of the mode "Tauziehen" over the main menu: the stage of the menu (unit-stage.js) plays the local match (tug-match.js) with the real models,
// sounds and effects; a fixed slanted camera that only slides sideways; the life bars of the two houses. The controls are in tug-hud.js, the picture of the lane in tug-scene.js.
import { SHOW } from './unit-stage.js';
import { UNITS } from './sim.js';
import { current } from './colors.js';
import { TUG, TUG_CH, tugRules } from './tug-cards.js';
import { createTugMap } from './tug-map.js';
import { newTugMatch } from './tug-match.js';
import { createTugScene } from './tug-scene.js';
import { chooseLoadout, chooseLevel } from './tug-loadout.js';
import { createDraftView } from './tug-draft-ui.js';
import { newDraft, draftPick, draftTimeout, draftRounds, draftDecks, draftStrikes, autoPick, DRAFT_ROUNDS } from './tug-draft.js';
import { createHud } from './tug-hud.js';
import { playDraw, skipDraw, eventIcon, eventColor } from './tug-draw.js';
import { EVENT_WORDS, TUG_DRAW_MS, eventOf } from './tug-events.js';
import { KEEP_WORDS, keepName } from './tug-labels.js';
import { createTugTutorial, tutorialMatch } from './tug-tutorial.js';
import { newTugNet, createTugRoom, hasTugSeat } from './tug-net.js';
import { newGhostMatch } from './tug-ghost.js';
import { setFoeColor } from './colors.js';
import { loadMe } from './account.js';
import { smoothGate } from './map-loading.js';
import { pairLine } from './tug-recap.js';
import { ownAvatar, ownZoom } from './avatars.js';
import { guardMatch } from './leave-guard.js';
import { overFrame } from './tug-over-ui.js';

const PITCH = (35 * Math.PI) / 180, FOV = 28; // elevation of the camera, field of view of the renderer
const HALF = TUG.w / 2 + 200; // half of what the picture is wide at least: the lane, both houses and the workers behind them
const PAN = 100; // how far the camera slides to either side
// the long lane of the new rules (b.tug.v2): the camera follows the front and can be moved and zoomed
const NEAR = 2200; // half of the width in view at zoom 1: the units are as large as on the old lane
const UPRIGHT = { half: 920, pitch: (55 * Math.PI) / 180, back: -900 }; // upright: half of the width of the lane in view, a steeper look, the middle of the picture moved towards the own house (above the controls)
const T = {
  de: { title: 'Tauziehen', dam: 'Damm brechen (H)', damTip: 'Einmal je Partie: die Welle trifft gegnerische Bodentruppen ab dem Damm und wirft sie zurück', own: 'Dein Haus', foe: 'Gegnerisches Haus', you: 'Du', cpu: 'Computer', ghost: 'Geist', fire: 'Brandgraben zünden', fireTip: 'Brennt 4 s und trifft gegnerische Bodeneinheiten im Streifen (Taste G). 75 s nach dem Zünden wieder bereit.', wait: (s) => `Brandgraben ${s} s`, follow: 'Front folgen (Taste F)', whole: 'Ganze Bahn (Taste V)', map: 'Übersicht der Bahn: klicken oder ziehen zum Hinschauen', burning: 'Brennt!', ready: 'Brandgraben bereit',
    foeName: 'Gegner', connecting: 'Verbinde …', waiting: 'Warte auf deinen Gegner', send: 'Schick deinem Gegner diesen Link:', copy: 'Link kopieren', copied: 'Kopiert', found: (n) => `Gegner gefunden: ${n}`, go: 'Bereit', waitReady: 'Warte auf den Gegner …', building: 'Spielfeld wird aufgebaut …', full: 'Diese Partie ist schon voll', closed: 'Tauziehen zu zweit ist hier nicht offen', menu: 'Zum Hauptmenü', lost: 'Verbindung weg, neuer Versuch …', foeGone: 'Gegner nicht verbunden', unrated: 'Nicht gewertet', why: { diverged: 'die Spielstände sind auseinandergelaufen', version: 'verschiedene Spielversionen, bitte nach der Partie neu laden' }, fail: 'Es konnte keine Partie angelegt werden' },
  en: { title: 'Tug of war', dam: 'Break the dam (H)', damTip: 'Once a match: the wave hits enemy ground units from the dam on and throws them back', own: 'Your house', foe: 'Enemy house', you: 'You', cpu: 'Computer', ghost: 'Ghost', fire: 'Light the fire trench', fireTip: 'Burns for 4 s and hits enemy ground units in the strip (key G). Ready again 75 s after lighting.', wait: (s) => `Fire trench ${s} s`, follow: 'Follow the front (key F)', whole: 'Whole lane (key V)', map: 'Overview of the lane: click or drag to look there', burning: 'Burning!', ready: 'Fire trench ready',
    foeName: 'Opponent', connecting: 'Connecting …', waiting: 'Waiting for your opponent', send: 'Send your opponent this link:', copy: 'Copy link', copied: 'Copied', found: (n) => `Opponent found: ${n}`, go: 'Ready', waitReady: 'Waiting for your opponent …', building: 'Building the field …', full: 'This match is already full', closed: 'Tug of war for two is not open here', menu: 'Main menu', lost: 'Connection lost, trying again …', foeGone: 'Opponent not connected', unrated: 'Not rated', why: { diverged: 'the two matches drifted apart', version: 'different game versions, please reload after the match' }, fail: 'The match could not be created' },
};

const GAP = 4;
/** Where the signs go: none is cut by the edge of the screen and none lies on another or on a panel of the HUD (`blocked`).
 *  items in the order of their rank: { x, y, w, h (top left and size), fixed (never moved) }. Gives [x, y] or null (no room: not shown) for each. */
export function placeSigns(items, width, height, blocked = []) {
  const taken = [...blocked];
  return items.map(({ x, y, w, h, fixed }) => {
    const hit = (top) => taken.find((r) => x < r.x + r.w + GAP && r.x < x + w + GAP && top < r.y + r.h + GAP && r.y < top + h + GAP);
    const inside = (top) => x >= 0 && x + w <= width && top >= 0 && top + h <= height;
    // first where it belongs, then stacked above and below what is in the way
    for (const dir of fixed ? [0] : [-1, 1]) {
      let top = y;
      for (let i = 0; i < 4 && inside(top); i++) {
        const other = hit(top);
        if (!other) { taken.push({ x, y: top, w, h }); return [x, top]; }
        if (!dir) break;
        top = Math.round(dir < 0 ? other.y - h - GAP : other.y + other.h + GAP);
      }
    }
    return null;
  });
}

/** Closes the page that is open (a ghost match opens its own). */
let closeOpen = null;

/** Opens the mode; done() after closing. `tutorial`: the guided match of tug-tutorial.js, without the choice of cards.
 *  `online`: against a person by invite link; `room`: the game of that link (none: a new one is made). */
export function openTug(lang, done, { tutorial = false, room = null, online = !!room, ghost = null } = {}) { // ghost: { game, ghost } of tug-ghost.js
  if (ghost && document.getElementById('tug')) closeOpen?.();
  const l = lang === 'de' ? 'de' : 'en', t = T[l], num = (v) => Math.max(0, Math.ceil(v)).toLocaleString(l === 'de' ? 'de-DE' : 'en-US');
  const view = SHOW.view;
  let M = null, stage = null, hud = null, paused = false, alive = true, pan = 0, drag = null, last = performance.now(), loadout = null, level = 'medium', lesson = null, shownSeed = null, copied = false, built = false, builtSeat = 0, version = 0;
  const me = () => M?.seat ?? 0;
  const long = () => !!M?.b?.tug.v2;
  const cam = { x: TUG.w / 2, zoom: 1, follow: true }, touches = new Map();
  // the drawing of the event waits for the loading screen: the ring (loader.js) is gone, and against a person the field also draws without a jolt
  const ring = () => !!document.getElementById('spinload'), steady = smoothGate();
  let builtAt = 0, drawHeld = false; // drawHeld: the draft against the computer waits for the ring
  const newRules = !online && !tutorial && !ghost; // the new rules against the computer, open on live since V788 (online the room says so: tug.v2)
  const keys = new Set();

  const el = document.createElement('div'); el.id = 'tug'; if (online) el.className = 'tg-online'; el.lang = l; el.tabIndex = -1; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', t.title);
  el.style.cssText = 'position:fixed;inset:0;z-index:95;touch-action:none;outline:0;user-select:none;color:#ece6d8;font:14px/1.3 Bahnschrift,\'Segoe UI\',system-ui,sans-serif';
  // the life of the two houses, floating over their roofs
  el.style.setProperty('--tg-own', current.own); el.style.setProperty('--tg-foe', current.enemy);
  const bars = [0, 1].map((team) => {
    const b = document.createElement('div'); b.className = 'tug-life'; b.dataset.team = team; b.title = team ? t.foe : t.own; b.hidden = true;
    b.style.cssText = 'position:absolute;left:0;top:0;width:clamp(84px,10vw,170px);text-align:center;pointer-events:none;text-shadow:0 1px 2px #000;font-variant-numeric:tabular-nums;font-size:clamp(11px,1vw,14px)';
    b.innerHTML = '<small></small><span></span><i style="display:block;height:clamp(6px,0.7vw,10px);background:#14110dcc;border:1px solid #000a;border-radius:2px;overflow:hidden"><b style="display:block;height:100%;transform-origin:0 0"></b></i>';
    const works = document.createElement('div'); works.className = 'tg-works'; works.hidden = true; b.insertBefore(works, b.lastChild); // the fortifications: stage and direction
    b.firstChild.textContent = team ? t.cpu : t.you; b.firstChild.style.cssText = 'display:block;font-weight:700;font-size:clamp(13px,1.3vw,20px)';
    el.append(b); return b;
  });
  // the event of the match: drawn before it starts (new rules only), then a small badge
  let draw = null, drawnSeed = null;
  const badge = document.createElement('div'); badge.className = 'tg-badge'; badge.hidden = true; el.append(badge);
  function showBadge() {
    const id = M?.b?.tug.event, on = !!id && !!stage && !draw?.alive;
    badge.hidden = !on;
    if (!on || badge.dataset.ev === id) return;
    const [name, text] = EVENT_WORDS[l][id];
    badge.dataset.ev = id; badge.style.setProperty('--ev', eventColor(id)); badge.title = text; badge.innerHTML = eventIcon(id) + name;
  }
  // the fire trenches: a button over the own tank, a countdown over the enemy's
  let tanks = [];
  const flood = () => { if (M?.b?.tug.dam && !paused && !M.f.over) window.hexfront?.sound?.ui?.(M.act(me(), { type: 'flood' }) ? 'lack' : 'build'); };
  let gate = null;
  const ignite = () => { if (M?.b && !paused && !M.f.over) window.hexfront?.sound?.ui?.(M.act(me(), { type: 'ignite' }) ? 'lack' : 'build'); };
  function dress() { // who is "you": labels, colours and the button follow the seat
    const own = me(), foe = (online && M.session.names[1 - own]) || (online ? t.foeName : ghost ? t.ghost : t.cpu);
    bars.forEach((b, team) => { b.title = team === own ? t.own : t.foe; b.firstChild.textContent = team === own ? t.you : foe; });
    for (const n of tanks) n.remove();
    gate?.remove(); gate = document.createElement('button'); gate.type = 'button'; gate.className = 'tg-tank tg-hot'; gate.dataset.dam = '1'; gate.hidden = true; gate.title = t.damTip; gate.textContent = t.dam; gate.addEventListener('click', flood); el.append(gate);
    tanks = [0, 1].map((team) => {
      const mine = team === own, n = document.createElement(mine ? 'button' : 'span'); if (mine) { n.type = 'button'; n.title = t.fireTip; n.addEventListener('click', ignite); }
      n.className = 'tg-tank'; n.dataset.team = team; n.hidden = true; el.append(n); return n;
    });
  }

  const upright = () => innerHeight > innerWidth; // a phone held upright: the lane runs upwards, the own house at the bottom
  const aim = () => {
    const aspect = innerWidth / innerHeight, up = upright(), side = me() ? -1 : 1; // upright: the own house lies at the bottom for both seats
    if (long()) return aimLong(aspect, up, side);
    Object.assign(view, { x: TUG.w / 2 + (up ? side * UPRIGHT.back : pan), y: TUG.ch / 2 + (up ? 0 : 40), yaw: up ? (-side * Math.PI) / 2 : 0, pitch: up ? UPRIGHT.pitch : PITCH, shift: 0, d: (up ? UPRIGHT.half : HALF) / (Math.tan((FOV * Math.PI) / 360) * aspect), lim: [-PAN, TUG.w + PAN, -TUG.ch, 2 * TUG.ch] });
    delete view.grab;
  };

  /** The widest half a view can have: the whole lane. */
  const widest = () => (upright() ? 2 : (M.b.w / 2 + 200) / NEAR);
  const zoomBy = (k) => { cam.zoom = Math.max(0.55, Math.min(widest(), cam.zoom * k)); };
  const lookAt = (x) => { cam.x = Math.max(0, Math.min(M.b.w, x)); cam.follow = false; };
  const overview = () => { const all = cam.zoom < widest() - 0.01; cam.zoom = all ? widest() : 1; cam.follow = !all; if (all) cam.x = M.b.w / 2; };
  /** The middle between the two foremost ground units; nobody out yet: the own house. */
  function front() {
    let a = -Infinity, c = Infinity;
    for (const u of M.b.units) {
      if (u.dead || u.born === undefined || UNITS[u.t].air) continue;
      if (u.team === 0) a = Math.max(a, u.x); else c = Math.min(c, u.x);
    }
    if (a === -Infinity && c === Infinity) return me() ? M.b.w : 0;
    return ((a === -Infinity ? 0 : a) + (c === Infinity ? M.b.w : c)) / 2;
  }
  function aimLong(aspect, up, side) {
    const half = (up ? UPRIGHT.half * (M.b.ch / TUG_CH) : NEAR) * cam.zoom, w = M.b.w;
    // the range of an emplacement is shown on the own house, wherever the camera was
    const at = SHOW.duel?.aim ? (me() ? w - TUG.hqX : TUG.hqX) : cam.x;
    const edge = half - 200, x = up ? Math.max(200, Math.min(w - 200, at)) + side * UPRIGHT.back : edge * 2 >= w ? w / 2 : Math.max(edge, Math.min(w - edge, at));
    Object.assign(view, { x, y: TUG.ch / 2 + (up ? 0 : 40), yaw: up ? (-side * Math.PI) / 2 : 0, pitch: up ? UPRIGHT.pitch : PITCH, shift: 0, d: half / (Math.tan((FOV * Math.PI) / 360) * aspect), lim: [-PAN, w + PAN, -TUG.ch, 2 * TUG.ch] });
    delete view.grab;
  }
  let lanemap = null;

  // ----- the card draft (test system) -----
  let dv = null, local = null, deckDraw = null; // local: the draft against the computer; deckDraw: the drawing of the event before a draft
  let closing = false, netDraft = null; // closing: the last round is being revealed; netDraft: the last state of the room's draft
  const drafting = () => ({ lang: l, foe: online ? M.session.names[1 - me()] || t.foeName : t.cpu, side: me(), instant: skipDraw() });
  function dropDraft() { dv?.dispose(); dv = null; deckDraw?.dispose(); deckDraw = null; local = null; closing = false; netDraft = null; drawHeld = false; }
  /** Shows the state d: the drawing of the event first, then the screen of the pairs. now: the clock d.from / d.until are measured with. */
  function draftFrame(d, seed, now, pick, mine, leave) {
    if (!dv) {
      const gone = (now - d.from) / 1000, id = d.event;
      if (!deckDraw && !skipDraw() && d.picks.length === 0 && gone < TUG_DRAW_MS / 1000 - 0.3) deckDraw = playDraw(el, { id, lang: l, elapsed: Math.max(0, gone), next: l === 'de' ? 'Kartenwahl in' : 'Draft in', done: () => el.focus({ preventScroll: true }) });
      if (deckDraw?.alive) return;
      dv = createDraftView(el, { ...drafting(), seed, event: id, onPick: pick, onLeave: leave });
    }
    dv.update({ picks: d.picks, mine, left: (d.until - now) / 1000 });
  }
  function draftLocal() {
    drawHeld = ring(); if (drawHeld) return; // step() calls again
    const seed = (Math.random() * 1e9) | 0, event = eventOf(seed);
    local = newDraft(seed, event, Date.now(), skipDraw() ? 0 : TUG_DRAW_MS);
    el.focus({ preventScroll: true });
  }
  /** One picture of the draft against the computer; it chooses at the same time as the player. */
  function localFrame() {
    const d = local, foePick = (s) => draftPick(s, 1, s.picks.length, autoPick(s.seed ^ 0x5eed, 1, s.picks.length), Date.now()) ?? s;
    if (!d.done) local = draftTimeout(d, Date.now()) ?? (d.now[1] === null ? foePick(d) : d);
    if (local.done) {
      if (closing) return;
      const rounds = draftRounds(local.seed, local.event), decks = draftDecks(rounds, local.picks), strikes = draftStrikes(rounds, local.picks), seed = local.seed;
      const go = () => { dropDraft(); start({ seed, decks, strikes }); };
      closing = true;
      if (dv) dv.finish(local.picks, go); else go(); // the match starts once the last pair has been shown
      return;
    }
    draftFrame(local, local.seed, Date.now(), (round, i) => { if (local) local = draftPick(local, 0, round, i, Date.now()) ?? local; }, local.now[0], close);
  }
  /** One picture of the draft against a person: the room counts the rounds. */
  function onlineFrame() {
    const s = M.session, d = s.ph === 'pick' ? M.draft : null;
    if (!d) {
      if (closing) return;
      if (s.ph === 'play' && dv && netDraft?.picks.length === DRAFT_ROUNDS - 1 && M.strikes) return lastReveal();
      if (dv || deckDraw) dropDraft();
      return;
    }
    if (s.pickSeed === null) return;
    netDraft = { ...d, seed: s.pickSeed };
    drawnSeed = s.pickSeed; // the drawing is not shown once more at the start
    draftFrame(d, s.pickSeed, Date.now() + s.off, (round, i) => M.draftPick(round, i), d.mine, null);
  }

  /** The room has begun the match (its countdown waits for this): the last round is revealed. The room names the two strikes, from them the choices follow. */
  function lastReveal() {
    const pairs = draftRounds(netDraft.seed, netDraft.event)[DRAFT_ROUNDS - 1], mine = me(), [own, gift] = M.strikes[mine], last = [];
    last[mine] = pairs[mine].indexOf(own); last[1 - mine] = 1 - pairs[1 - mine].indexOf(gift);
    closing = true;
    dv.finish([...netDraft.picks, last], dropDraft);
  }

  function start(drafted) {
    if (!drafted && newRules) return draftLocal();
    M = ghost ? newGhostMatch(ghost.game, ghost.ghost) : tutorial ? tutorialMatch() : newTugMatch({ seed: drafted?.seed ?? (Math.random() * 1e9) | 0, loadouts: drafted?.decks ?? [loadout], level, report: true, v2: newRules, strikes: drafted?.strikes ?? null });
    dress(); build(); controls();
    el.focus({ preventScroll: true });
    if (tutorial) lesson = createTugTutorial(el, M, { lang: l, again, close,
      draft: (onPick) => createDraftView(el, { lang: l, seed: 7, event: null, side: 0, foe: t.cpu, onPick }),
      look: (x) => { if (x === null) cam.follow = true; else lookAt(x); } });
    else if (M.b.tug.event && !drafted && !skipDraw()) draw = playDraw(el, { id: M.b.tug.event, lang: l, done: () => el.focus({ preventScroll: true }) }); // the match is held until it is over (step)
  }
  /** The scene and the match on the stage. */
  function build() {
    TUG.ch = M.b.ch; // the picture (tug-scene.js, the camera) takes the width of this match; the rules never read it
    stage = createTugScene(me(), long()); builtSeat = me();
    SHOW.scene = stage.scene; SHOW.startDuel(M.f); SHOW.duel.aimed = true;
    paused = false; pan = 0;
    Object.assign(cam, { x: me() ? M.b.w : 0, zoom: 1, follow: true });
    el.classList.toggle('tg-long', long());
    lanemap?.dispose(); lanemap = long() ? createTugMap(el, t, { match: () => M, me, upright, lookAt, overview, follow: () => { cam.follow = true; }, state: () => ({ x: view.x, half: (upright() ? UPRIGHT.half : NEAR) * cam.zoom, follow: cam.follow }) }) : null;
    aim();
    document.body.classList.add('stage');
  }
  function controls() { el.classList.toggle('tg-deck16', M.b.tug.lo[me()].length > 11); /* the decks of a draft arrive after the stage */ hud = createHud(el, M, { lang: l, pause: (on) => { paused = !online && (on ?? !paused); return paused; }, again, close, cards, level }); }
  /** Takes the match off the stage; the connection of an online match stays. */
  function clear() {
    dropDraft();
    lesson?.dispose(); lesson = null;
    hud?.dispose(); hud = null;
    lanemap?.dispose(); lanemap = null; touches.clear();
    draw?.dispose(); draw = null; drawnSeed = null; badge.hidden = true;
    if (!stage) return;
    SHOW.stop(); document.body.classList.remove('stage');
    const old = stage; stage = null; shownSeed = null; built = false; for (const b of [...bars, ...tanks]) b.hidden = true;
    requestAnimationFrame(() => requestAnimationFrame(() => { if (SHOW.scene === old.scene) SHOW.scene = null; old.dispose(); })); // the renderer lets go of it first
  }
  function end() {
    dropDraft();
    if (!M) return;
    M.leave?.(); // a match left before its end still counts for the balance numbers
    clear(); M = null;
  }
  function again() { end(); requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => { if (alive) start(); }))); }
  /** Back to the choice of cards and strength. */
  function cards() { end(); choose(); }
  async function choose() {
    if (online) return connect(); // against a person the cards are drafted in the room
    if (!alive) return;
    if (ghost) return close(); // the cards of a ghost match are those of the record
    if (newRules) { const lv = await chooseLevel(el, l); if (!alive) return; if (!lv) return close(); level = lv; return start(); }
    const pick = await chooseLoadout(el, l);
    if (!alive) return; if (!pick) return close();
    loadout = pick.list; level = pick.level; start();
  }

  // ----- against a person: the window before and between the matches -----
  let win = null, winKey = '';
  const note = document.createElement('p'); note.className = 'tg-net'; note.setAttribute('role', 'status'); note.hidden = true; el.append(note);
  const count = document.createElement('p'); count.className = 'tg-count'; count.hidden = true; el.append(count);
  function screen(title, text, buttons = [], link = '') {
    const key = [title, text, link, ...buttons.map((b) => b[1])].join('|');
    if (key === winKey) return;
    winKey = key; win?.remove();
    win = document.createElement('div'); win.className = 'tg-screen tg-netwin';
    win.innerHTML = `<div class="tg-box"><h2></h2><p></p>${link ? '<input class="tg-link" readonly>' : ''}<footer></footer></div>`;
    win.querySelector('h2').textContent = title; win.querySelector('p').textContent = text;
    if (link) { const i = win.querySelector('input'); i.value = link; i.setAttribute('aria-label', t.send); i.addEventListener('focus', () => i.select()); i.addEventListener('keydown', (e) => e.stopPropagation()); }
    for (const [act, label, fn, hot] of buttons) {
      const b = document.createElement('button'); b.type = 'button'; b.dataset.net = act; b.textContent = label; if (hot) b.className = 'tg-hot';
      b.addEventListener('click', fn); win.querySelector('footer').append(b);
    }
    el.append(win);
    (win.querySelector('button') ?? el).focus({ preventScroll: true });
  }
  const unscreen = () => { if (win) { win.remove(); win = null; winKey = ''; el.focus({ preventScroll: true }); } };
  async function connect() {
    screen(t.connecting, '');
    const acc = await loadMe();
    version = acc?.version ?? 0;
    room ??= await createTugRoom();
    if (!alive) return;
    if (!room) return screen(t.fail, '', [['menu', t.menu, close]]);
    const q = new URLSearchParams(location.search); q.set('m', 'tug');
    history.replaceState(null, '', `${location.pathname}?${q}#${room}`);
    let name = ''; try { name = localStorage.getItem('wf_name') || ''; } catch { /* private window */ }
    M = newTugNet({ room, cards: loadout, name, color: current.own, pic: ownAvatar(), picz: ownZoom(), version, onChange: refresh });
    refresh();
  }
  const link = () => `${location.origin}${location.pathname}?m=tug#${room}`;
  const copy = () => { navigator.clipboard?.writeText(link()).then(() => { copied = true; refresh(); }, () => win?.querySelector('input')?.select()); };
  /** Shows what the room says: waiting, ready, loading or the match. */
  function refresh() {
    if (!alive || !online || !M) return;
    const s = M.session, seat = M.seat, menu = ['menu', t.menu, close];
    if (M.fatal) { clear(); return screen(t.closed, '', [menu]); }
    if (!M.joined) return screen(t.connecting, '', [menu]);
    if (seat === null) { clear(); return screen(t.full, '', [menu]); }
    if (stage && builtSeat !== seat) clear(); // the sides were changed for the rematch: the field is built for the other end
    const pair = pairLine(M.pair, s.names, seat, l);
    if (s.ph === 'lobby') {
      clear();
      const foe = s.names[1 - seat];
      if (foe === null) return screen(t.waiting, t.send, [['copy', copied ? t.copied : t.copy, copy, true], menu], link());
      return screen(t.found(foe || t.foeName), [pair, s.ready[seat] ? t.waitReady : ''].filter(Boolean).join(' · '), s.ready[seat] ? [menu] : [['ready', t.go, () => M.ready(), true], menu]);
    }
    if (s.ph === 'pick') {
      if (!built) {
        clear(); built = true; builtAt = performance.now(); steady.reset();
        setFoeColor(M.colors?.[1 - seat]); M.preview(); dress(); build(); SHOW.duel.running = false;
      } // `loaded` follows from step(), once the loading screen is gone
      if (M.draft) return unscreen(); // the draft has its own screen (onlineFrame)
      return screen(t.building, pair);
    }
    if ((s.ph !== 'play' && s.ph !== 'over') || !M.b) return;
    unscreen();
    if (shownSeed === s.seed) return;
    if (!stage) { setFoeColor(M.colors?.[1 - seat]); dress(); build(); } else dress();
    hud?.dispose(); controls(); shownSeed = s.seed; aim();
    el.focus({ preventScroll: true });
  }
  /** Countdown, connection and "not rated", every picture. */
  function status() {
    if (!online || !M) return;
    const s = M.session, c = s.ph === 'play' ? s.countdown() : null;
    // the room starts the clock when the drawing is over: its card counts down itself (a reload in the match shows none)
    const id = M.b?.tug.event, left = c ?? 0;
    if (id && stage && left > 0.3 && drawnSeed !== s.seed && !skipDraw()) { drawnSeed = s.seed; draw?.dispose(); draw = playDraw(el, { id, lang: l, elapsed: Math.max(0, TUG_DRAW_MS / 1000 - left), done: () => el.focus({ preventScroll: true }) }); }
    if (draw?.alive && s.ph !== 'play') { draw.dispose(); draw = null; }
    count.hidden = c === null || !!draw?.alive || closing; if (c !== null) count.textContent = String(Math.ceil(c));
    const texts = [];
    if (M.joined && !M.connected) texts.push(t.lost);
    else if (s.ph === 'play' && s.online[1 - M.seat] === false) texts.push(t.foeGone);
    if (M.unrated) texts.push(`${t.unrated}: ${t.why[M.why] ?? ''}`.replace(/: $/, ''));
    const text = texts.join(' · ');
    note.hidden = !text; if (note.textContent !== text) note.textContent = text;
  }
  function close() {
    if (!alive) return;
    alive = false; TUG.ch = TUG_CH; unguard(); end(); removeEventListener('keyup', up); el.remove(); done?.();
    if (online) { setFoeColor(null); location.assign(location.pathname); } // a fresh page: the menu, without the room in the address
  }

  /** Under the life of a house: how far it is built and in which direction, a build, the seal, a hit of a wall breaker. */
  function works(n, k) {
    n.hidden = !k || (!k.level && !k.done); if (n.hidden) return;
    const w = KEEP_WORDS[l], tick = M.b.tick, stage = k.level + (k.done ? 1 : 0);
    const state = k.done ? `${l === 'de' ? 'Bau' : 'Building'} ${Math.ceil((k.done - tick) / 60)} s` : k.seal > tick ? (l === 'de' ? 'Versiegelt' : 'Sealed') : k.stun > tick ? (l === 'de' ? 'Lahmgelegt' : 'Stunned') : '';
    const text = `${'◆'.repeat(k.level)}${'◇'.repeat(4 - k.level)} ${k.dir ? w[k.dir][0] + ' · ' : ''}${keepName(stage, k.dir, l)}${state ? ' · ' + state : ''}`;
    if (n.textContent !== text) n.textContent = text;
    n.dataset.dir = k.dir ?? ''; n.classList.toggle('tg-sealed', k.seal > tick); n.classList.toggle('tg-stunned', k.stun > tick);
  }

  function life() {
    const own = me(), houses = M.b.tug.hq.map((id) => M.b.units.find((u) => u.id === id));
    bars.forEach((o, team) => {
      const u = houses[team], at = stage.scene.px(u.x, u.y, stage.roof[team] + 175);
      o.hidden = !at; if (!at) return;
      const text = `${num(u.hp)} / ${num(u.mh)}`; if (o.children[1].textContent !== text) o.children[1].textContent = text;
      works(o.querySelector('.tg-works'), M.b.tug.keep?.[team]);
      const fill = o.lastChild.firstChild; fill.style.background = team === own ? current.own : current.enemy; fill.style.transform = `scaleX(${Math.max(0, u.hp / u.mh)})`;
      // a house out of the picture has no bar: it would hang over empty ground
      o.anchor = at[0] >= 0 && at[0] <= innerWidth && at[1] >= 0 && at[1] <= innerHeight ? [at[0], at[1], true] : null;
    });
    return houses.map((u) => u.hp <= 0);
  }

  // new rules: the last seconds of a unit (the plates of wire and mines are tug-plates.js)
  const pool = [];
  function marks() {
    let n = 0;
    if (M.b.tug.v2 && M.f.over === null) {
      const tick = M.b.tick;
      for (const u of M.b.units) {
        if (n >= 60 || u.dead || !(u.die - tick <= 600)) continue;
        const at = stage.scene.px(u.x, u.y, 60); if (!at) continue;
        let node = pool[n];
        if (!node) { node = pool[n] = document.createElement('span'); node.className = 'tg-tank'; node.dataset.timer = '1'; el.append(node); }
        n++; node.hidden = false; node.anchor = [at[0], at[1], false];
        const text = `⏳${Math.max(1, Math.ceil((u.die - tick) / 60))}`; if (node.textContent !== text) node.textContent = text;
      }
    }
    for (let i = n; i < pool.length; i++) pool[i].hidden = true;
  }

  function fire() {
    const { x, tankY } = tugRules(M.b.tug.v2).trench, tick = M.b.tick, own = me();
    if (gate) {
      const d = M.b.tug.dam?.[own], at = d && stage.scene.px(own ? M.b.w - tugRules(true).damBreak.at : tugRules(true).damBreak.at, tankY, 90);
      gate.hidden = !at || d.at !== null || M.f.over !== null || (tick >= TUG.overtime);
      if (!gate.hidden) gate.anchor = [at[0], at[1], true];
    }
    tanks.forEach((n, team) => {
      const s = M.b.tug.trench[team], at = stage.scene.px(x[team], tankY, 90);
      n.hidden = !at || M.f.over !== null || (M.b.tug.v2 && tick >= TUG.overtime); if (n.hidden) return;
      const burning = tick < s.until, wait = Math.ceil((s.ready - tick) / 60);
      const text = burning ? t.burning : wait > 0 ? t.wait(wait) : team !== own ? t.ready : t.fire;
      if (n.textContent !== text) n.textContent = text;
      n.classList.toggle('tg-hot', team === own && !burning && wait <= 0);
      n.classList.toggle('tg-burning', burning);
      n.anchor = [at[0], at[1], team === own]; // only the own button stays in reach at the edge
    });
  }

  // the signs of the field and the bars of the houses are placed once a picture, after all have been written. A size is measured only when
  // the text of a sign changes, and all of them before the first sign moves: a measure between the moves makes the browser lay out the page anew
  const sizes = new WeakMap();
  let panels = [], panelsAt = 0, panelsFor = '';
  function settle(now) {
    const goal = el.querySelector('.tg-goal'), say = el.querySelector('.tg-say'), shown = `${innerWidth} ${innerHeight} ${goal?.hidden} ${goal?.textContent.length} ${say?.hidden}`;
    if (now - panelsAt > 500 || shown !== panelsFor) { // a hint that comes up is in the way at once, not half a second later
      panelsAt = now; panelsFor = shown;
      panels = [...el.querySelectorAll('.tg-top,.tg-top button,.tg-frame,.tg-takt,.tg-goal,.tg-say,.tg-map,.tg-front,.tg-bottom,.tg-badge,.tg-net,.tch-plate')].map((n) => n.getBoundingClientRect()).filter((r) => r.width && r.height).map((r) => ({ x: r.x, y: r.y, w: r.width, h: r.height }));
    }
    const signs = [];
    for (const n of el.querySelectorAll('.tug-life,.tg-tank')) {
      if (n.hidden) continue;
      if (n.anchor === null) { n.style.visibility = 'hidden'; continue; }
      const key = `${innerWidth} ${n.className} ${n.textContent}`;
      let size = sizes.get(n);
      if (size?.key !== key) sizes.set(n, size = { key, w: n.offsetWidth, h: n.offsetHeight });
      const { w, h } = size;
      let x, y;
      if (n.anchor) {
        const [cx, bottom, held] = n.anchor;
        x = cx - w / 2; if (held) x = Math.max(4, Math.min(innerWidth - w - 4, x));
        y = Math.max(2, bottom - h);
      } else { // the plates of tug-plates.js place themselves
        const m = /translate\((-?[\d.]+)px,\s*(-?[\d.]+)px\)/.exec(n.style.transform); if (!m) continue;
        x = +m[1]; y = +m[2];
      }
      const rank = n.classList.contains('tug-life') ? 0 : n.tagName === 'BUTTON' ? 1 : n.dataset.timer ? 3 : 2;
      signs.push({ n, rank, x: Math.round(x), y: Math.round(y), w, h, fixed: rank === 3 });
    }
    signs.sort((a, b) => a.rank - b.rank);
    placeSigns(signs, innerWidth, innerHeight, panels).forEach((at, i) => {
      const { n } = signs[i], show = at ? '' : 'hidden';
      if (n.style.visibility !== show) n.style.visibility = show;
      if (at) n.style.transform = `translate(${at[0]}px,${at[1]}px)`;
    });
  }

  function step() {
    if (!alive) return; requestAnimationFrame(step);
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
    status();
    if (drawHeld) draftLocal();
    if (online && built && M?.connected && M.session.ph === 'pick') { // the field warms up first (1.5 s at least); the room starts the drawing when both have said so, at the latest after its own limit
      steady.feed(now);
      if (now - builtAt > 1500 && !ring() && steady.ok()) M.loaded();
    }
    if (local) return localFrame();
    if (online && M?.session) onlineFrame();
    if (!M || !M.b || !stage || SHOW.b !== M.b) return;
    const side = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
    pan = Math.max(-PAN, Math.min(PAN, pan + side * 1400 * dt));
    if (long()) {
      if (side) lookAt(cam.x + side * (upright() && me() ? -1 : 1) * 3000 * dt);
      else if (cam.follow) cam.x += (front() - cam.x) * Math.min(1, dt * 1.5);
    }
    aim();
    showBadge();
    const held = lesson?.frame() || paused || (!online && draw?.alive); // the tutorial holds the match while it explains, the drawing while it runs
    SHOW.duel.running = !held;
    for (const team of [0, 1]) stage.workers(team, M.b.workers[team]);
    const fallen = life();
    stage.frame(now, held ? 0 : dt, fallen, M.b);
    fire();
    marks();
    lanemap?.frame();
    if (M.f.over) for (const u of M.b.units) if (u.safe && fallen[u.team]) u.rz = Math.max(12, u.rz - dt * 45); // the match is over: they sink with their house
    hud?.frame();
    settle(now);
    if (!lesson) overFrame(el, M, me(), l);
  }

  // only sideways, never turning; the long lane (b.tug.v2) can also be zoomed: wheel or two fingers
  const spread = () => { const [a, b] = [...touches.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  el.addEventListener('pointerdown', (e) => {
    if (e.target !== el || e.button !== 0) return; el.setPointerCapture(e.pointerId); el.focus({ preventScroll: true });
    touches.set(e.pointerId, [e.clientX, e.clientY]); drag = [e.clientX, e.clientY];
  });
  el.addEventListener('pointermove', (e) => {
    if (!touches.has(e.pointerId)) return;
    const two = touches.size === 2, was = two ? spread() : 0;
    touches.set(e.pointerId, [e.clientX, e.clientY]);
    if (two) { if (long() && was) zoomBy(was / Math.max(1, spread())); return; }
    const up = upright(), dx = e.clientX - drag[0], dy = e.clientY - drag[1]; drag = [e.clientX, e.clientY];
    if (long()) { // the ground follows the finger; upright the lane runs up the screen
      const d = up ? dy * (me() ? -1 : 1) * ((2 * UPRIGHT.half * (M.b.ch / TUG_CH) * cam.zoom) / innerWidth) : -dx * ((2 * NEAR * cam.zoom) / innerWidth);
      if (d) lookAt(view.x - (up ? (me() ? -1 : 1) * UPRIGHT.back : 0) + d);
    } else if (!up) pan = Math.max(-PAN, Math.min(PAN, pan - dx * ((2 * HALF) / innerWidth)));
  });
  const lift = (e) => { touches.delete(e.pointerId); drag = touches.size ? [...touches.values()][0] : null; };
  el.addEventListener('pointerup', lift);
  el.addEventListener('pointercancel', lift);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('wheel', (e) => { e.preventDefault(); if (long() && !e.target.closest('.tg-screen')) zoomBy(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
  el.addEventListener('keydown', (e) => {
    e.stopPropagation(); if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (e.key === 'Escape' && online && !hud) { close(); return; }
    if (k === 'g') { if (!e.repeat) ignite(); e.preventDefault(); return; }
    if (k === 'h') { if (!e.repeat) flood(); e.preventDefault(); return; }
    if (long() && (k === 'f' || k === 'v')) { if (k === 'f') cam.follow = true; else if (!e.repeat) overview(); e.preventDefault(); return; }
    if (['a', 'd', 'arrowleft', 'arrowright'].includes(k)) { keys.add(k); e.preventDefault(); }
  });
  const up = (e) => keys.delete(e.key.toLowerCase()); addEventListener('keyup', up);

  const unguard = guardMatch(() => !!M?.b && !M.f.over && !M.f.quit && !lesson?.ended && (!M.online || (M.session.ph === 'play' && M.seat != null))); // Ctrl+W by mistake; online only with a seat and a running match
  document.body.append(el); step();
  closeOpen = close;
  if (tutorial || ghost) start();
  else if (room && hasTugSeat(room)) connect(); // back after a reload: the room knows the cards of the seat
  else choose();
  if (typeof window !== 'undefined') window.__tug = { // for developers and tests
    get M() { return M; }, view, get stage() { return stage; }, close,
    /** Plays `seconds` of the match at once, without being shown. */
    skip(seconds) { for (let i = 0; M && !online && i < seconds * 60 && !M.f.over; i++) M.f.step(M.f, []); },
  };
}

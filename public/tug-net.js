// tug-net.js - a match of "Tauziehen" against a person: the socket to the room, the session of rt-session.js and the same shape as newTugMatch (tug-match.js):
// f, b, act, leave, plus `seat`. The room only relays: both browsers run the same match from seed and log; this file sends orders, check sums and the end.
import { createSession } from './rt-session.js';
import { createRt, rtPreview } from './rt.js';
import { tugCheck, tugSummary } from './tug.js';
import { tugSum } from './tug-sum.js';
import { TUG } from './tug-cards.js';
import { SHOW } from './unit-stage.js';

const BUNDLE = 450; // ms: a held button sends its repeats as one order with `n`
const SUM_AFTER = 300; // ticks: a check sum goes out this long after its tick
const QUIET = 120; // ticks: catching up over more than this plays no sounds

/** A new game for an invite link; null when the server makes none. (tug-view.js itself talks to nobody: the tutorial is counted nowhere.) */
export async function createTugRoom() {
  try { return (await (await fetch('/api/games', { method: 'POST' })).json()).id ?? null; } catch { return null; }
}
/** This browser already holds a seat in the game. */
export function hasTugSeat(room) {
  try { return !!localStorage.getItem('wf_token:' + room); } catch { return false; }
}

/** The match of the session `s` as tools/tug-replay.mjs reads it; null while there is none or the state is still being computed (late order, rebuild). No names, no token. */
export function tugRecord(s, v) {
  const b = s.b;
  if (!b?.tug || s.late !== null || (b.tick < s.seen && !b.over)) return null;
  return { kind: 'tug-replay', v, seed: s.seed, loadouts: s.tug.loadouts, v2: s.tug.v2, strikes: s.tug.strikes, log: b.log, tick: b.tick, winner: b.winner, final: tugSum(b), sums: b.sums ?? [] };
}

/** room: the id of the game; cards: the own 11; version: of /api/me when the page was loaded; onChange(): something the page shows has changed; onError(code). */
export function newTugNet({ room, cards, name, color, pic, picz, version, onChange, onError }) {
  const s = createSession(() => Date.now(), null), tokenKey = 'wf_token:' + room;
  let ws = null, gone = false, tries = 0, retry = 0, clocks = [], sentSum = 0, sentOver = false, sentLoaded = false, pending = [], flushAt = 0, flushT = 0, stepped = 0, seed = null, lastPh = '';
  const bundles = new Map();
  const store = { get: () => { try { return localStorage.getItem(tokenKey) || undefined; } catch { return undefined; } }, set: (v) => { try { localStorage.setItem(tokenKey, v); } catch { /* private window */ } } };

  const sounds = (b) => [0, 1].map(() => ({ left: Object.fromEntries([...b.tug.lo.flat(), ...Object.keys(TUG.forts)].map((k) => [k, 1])), used: {} })); // the stage loads the sounds of these
  const f = { b: null, over: null, men: [], tac: [{ left: {}, used: {} }, { left: {}, used: {} }], step: (fight, ev) => step(ev) };
  const M = {
    draft: null, // the card draft of the coming match, as the room tells it (game-room.ts)
    draftPick: (round, i) => send({ type: 'draft', round, i }),
    online: true, f, pair: null, v2: false, seat: null, session: s, joined: false, connected: false, fatal: '', draw: false, unrated: false, why: '', resyncs: 0,
    get b() { return f.b; },
    pending: () => [...pending, ...bundles.values()],
    /** The field behind the loading screen, before the room has started the match. */
    preview() { show(createRt(s.pickSeed ?? 1, { tug: { loadouts: [cards ?? null, cards], v2: M.v2 }, factions: [null, null], tactics: [null, null] })); return f.b; },
    ready: () => send({ type: 'ready' }),
    loaded() { if (!sentLoaded) { sentLoaded = true; send({ type: 'loaded' }); } },
    resign: () => send({ type: 'resign' }),
    restart: () => send({ type: 'restart' }),
    act(team, a, repeat) {
      if (f.over || s.ph !== 'play' || !s.b) return 'over';
      if (team !== M.seat) return 'bad';
      const err = tugCheck(rtPreview(s.b, team, M.pending()), team, a);
      if (err) return err;
      if (repeat && a.type === 'queue') {
        const k = a.key + a.d, n = (bundles.get(k)?.n ?? 0) + (a.n ?? 1);
        bundles.set(k, { type: 'queue', key: a.key, d: a.d, n });
        const wait = flushAt + BUNDLE - Date.now();
        if (wait <= 0) flush(); else flushT ||= setTimeout(flush, wait);
      } else { flush(); order(a); }
      return null;
    },
    leave() {
      if (gone) return;
      gone = true; clearTimeout(retry); clearTimeout(flushT); clearInterval(timer); clearInterval(clock); clocks.forEach(clearTimeout);
      document.removeEventListener('visibilitychange', visible); removeEventListener('pagehide', bye);
      removeEventListener('keydown', exportKey); if (globalThis.tugExport === save) delete globalThis.tugExport;
      try { ws?.close(); } catch { /* already closed */ }
    },
  };

  function send(m) { if (ws?.readyState === 1) { ws.send(JSON.stringify(m)); return true; } return false; }
  function order(a) { if (send({ type: 'action', action: a })) pending.push(a); }
  function flush() {
    clearTimeout(flushT); flushT = 0;
    if (!bundles.size) return;
    flushAt = Date.now();
    for (const a of bundles.values()) order(a.n > 1 ? a : { type: 'queue', key: a.key, d: a.d });
    bundles.clear();
  }
  function show(b) {
    if (f.b === b) return;
    f.b = b;
    if (b) f.tac = sounds(b);
    if (SHOW.duel?.f === f && b) SHOW.b = b; // unit-stage.js holds the reference
  }
  /** Brings the match to the clock of the server and tells the room what is due. */
  function step(ev = []) {
    stepped = performance.now();
    if (!s.b) return;
    show(s.b);
    s.advance(s.target() - s.b.tick > QUIET ? [] : ev);
    show(s.b); // a late order rebuilds the state
    ending(); report();
  }
  function ending() {
    const b = s.b;
    const over = s.ph === 'over' ? { winner: M.draw ? null : s.winner, t: (s.endTick || b?.tick || 0) / 60 } : b?.over ? { winner: b.winner, t: b.tick / 60 } : null;
    if (!!over !== !!f.over || over?.winner !== f.over?.winner) f.over = over;
  }
  function report() {
    const b = s.b;
    if (!b || s.ph !== 'play') return;
    const caught = s.target() - b.tick <= QUIET;
    let due = null;
    for (const x of b.sums ?? []) if (x.tick > sentSum && b.tick >= x.tick + SUM_AFTER) due = x;
    if (due && send({ type: 'sum', tick: due.tick, hash: due.hash, n: b.log.filter((e) => e.tick < due.tick).length, v: version })) sentSum = due.tick;
    if (b.over && caught && !sentOver) sentOver = send({ type: 'over', ...(b.winner === null ? { draw: true } : { winner: b.winner }), tick: b.tick, ...(M.seat === 0 || M.seat === 1 ? { tugStats: tugSummary(b, M.seat) } : {}) }); // tugStats: only the own seat
  }

  /* the clock of the server, as in game.js: five short questions, later one every 20 s */
  function clockAsk() { clocks.forEach(clearTimeout); clocks = [0, 250, 500, 900, 1400].map((d) => setTimeout(() => send({ type: 'clock', t: Date.now() }), d)); }
  const clock = setInterval(() => { if (s.ph === 'play') send({ type: 'clock', t: Date.now() }); }, 20_000);
  /* a tab in the background draws no pictures: its own timer keeps computing, reporting and summing */
  const timer = setInterval(() => { if (performance.now() - stepped > 200) { step([]); if (document.hidden) onChange?.(); } }, 250);

  function message(e) {
    const m = JSON.parse(e.data);
    if (m.type === 'clock') return s.clock(m.t, m.now);
    if (m.type === 'joined') {
      if (!m.tug) { M.leave(); return location.replace(location.pathname + '#' + room); } // not a room of this mode: the game itself takes it
      tries = 0; M.joined = true; M.seat = s.seat = m.seat; f.seat = m.seat ?? undefined; // game.js colours the units by it
      if (m.token) store.set(m.token);
      clockAsk();
    } else if (m.type === 'state') {
      const st = m.state;
      M.pair = st.tug?.pair ?? null; M.v2 = !!st.tug?.v2; M.draft = st.tug?.draft ?? null; M.strikes = st.tug?.strikes ?? null;
      if (M.seat !== null && (st.seat === 0 || st.seat === 1) && st.seat !== M.seat) { M.seat = f.seat = st.seat; pending = []; bundles.clear(); } // a rematch changes the sides
      M.draw = !!st.draw; M.unrated = !!st.unrated; M.why = st.unratedWhy ?? ''; M.colors = st.colors ?? [];
      if (st.ph !== 'lobby' && st.ph !== 'pick' && st.seed !== seed) { seed = st.seed; sentSum = 0; sentOver = false; pending = []; bundles.clear(); f.over = null; }
      if (st.ph === 'lobby' || st.ph === 'pick') { f.over = null; if (lastPh !== st.ph) sentLoaded = false; if (st.ph === 'lobby') { seed = null; f.b = null; } }
      s.setState(st);
      if (s.b) { show(s.b); ending(); }
      if (st.ph === 'play' && lastPh !== 'play') clockAsk();
      lastPh = st.ph;
    } else if (m.type === 'act') {
      s.push(m.entry);
      if (m.entry.team === M.seat) { const i = pending.findIndex((a) => a.type === m.entry.a.type && a.key === m.entry.a.key); if (i >= 0) pending.splice(i, 1); }
    } else if (m.type === 'resync') {
      pending = []; M.resyncs++;
      s.resync?.(); if (s.b) show(s.b);
    } else if (m.type === 'error') {
      pending = []; bundles.clear();
      if (m.code === 'closed') M.fatal = m.code;
      onError?.(m.code);
    }
    onChange?.();
  }

  function connect() {
    if (gone) return;
    ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/games/${room}/ws`);
    ws.onopen = () => { M.connected = true; send({ type: 'join', name, color, pic: pic || undefined, picz: picz && picz !== 1 ? picz : undefined, token: store.get(), tug: true, draft: true, cards: cards ?? undefined }); onChange?.(); };
    ws.onmessage = message;
    ws.onclose = () => { M.connected = false; pending = []; bundles.clear(); sentOver = false; sentLoaded = false; if (!gone && !M.fatal) redial(); onChange?.(); };
  }
  /* as in game.js: 2 s, then twice as long each time up to 60 s; a hidden tab waits until it is visible again */
  let waiting = false;
  function visible() { if (!document.hidden && waiting) { waiting = false; connect(); } }
  function redial() {
    clearTimeout(retry);
    retry = setTimeout(() => { if (document.hidden) waiting = true; else connect(); }, Math.min(60_000, 2000 * 2 ** tries++));
  }
  const bye = () => M.leave();
  /* test system only: Shift+E (or tugExport() in the console) saves the match as JSON for tools/tug-replay.mjs */
  function save() {
    const rec = tugRecord(s, version);
    if (!rec) return false;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(rec)], { type: 'application/json' }));
    a.download = `tug-${rec.seed}-${rec.tick}-seat${M.seat}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    return true;
  }
  function exportKey(e) { if (e.code === 'KeyE' && e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey && !e.repeat && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) save(); }
  fetch('/api/me').then((r) => r.json()).then((me) => { if (!gone && me.cheats) { globalThis.tugExport = save; addEventListener('keydown', exportKey); } }).catch(() => {});
  document.addEventListener('visibilitychange', visible); addEventListener('pagehide', bye);
  connect();
  return M;
}

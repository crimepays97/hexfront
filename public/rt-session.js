// Client side of the real-time match: builds the match from the server's state (seed, start time, log), keeps the server clock,
// and advances the same deterministic simulation (rt.js) the other browser runs. No network code here (game.js owns the socket).
import { clockTick, createRt, rtAdvance } from "./rt.js";
import { mulberry32 } from "./sim.js";

/** The client plays this many ticks behind the server clock, so an action stamped by the server never arrives for a tick already played. */
export const DELAY_TICKS = 6;
/** Clock: the server time is measured with short questions (game.js, clockAsk); the answer that was fastest of the last CLOCKS counts. An order that came too late moves the browser back by as
 *  much (at most LAG_MAX ticks); without another one it creeps forward again, one tick every LAG_EASE ms. */
export const CLOCKS = 8, LAG_MAX = 24, LAG_EASE = 5000;
/** At most this many ticks are simulated per call; the rest is caught up on the next calls (a tab in the background). */
export const MAX_STEPS = 240;
/** A copy of the match state is kept every SNAP ticks (at most KEEP of them), so a late action rebuilds from the last copy before it instead of from tick 0. */
export const SNAP = 120, KEEP = 60;
/** For the key moment after the match (highlight.js): the deaths are noted while the match runs (in steps of REC_STEP ticks) and a copy is kept every HSNAP ticks, so the end needs no second run of the whole match. */
export const REC_STEP = 6, HSNAP = 900;
/** Once a minute of match time the state is also saved in the browser (snap-store.js), so a reload of the page goes on from there instead of from tick 0. */
export const SAVE = 3600;
/** A reload waits at most this long for the saved state (ms). */
const LOAD_WAIT = 2000;
/** The actions a state of `tick` can depend on: a saved state is only used while these are still the same. */
const logKey = (log, tick) => JSON.stringify(log.filter((e) => e.tick <= tick));

export function createSession(now = () => Date.now(), store = null) {
  const s = {
    clocks: [], lag: 0, lagAt: 0,
    waitLoad: false, pickSeed: null, b: null, seed: null, startAt: 0, off: 0, ph: "lobby", seat: null, names: [null, null], bots: [false, false], botLv: [null, null], online: [false, false],
    winner: null, endTick: 0, resyncs: 0, pausedAt: 0, pauseMax: 0, speed: 1, speedAt: 0, speedTick: 0, votes: [1, 1], ready: [false, false], again: [false, false], avatars: [null, null], accounts: [false, false], cards: null, replaying: false, replayAt: 0, loading: false, saved: 0,
    /** Takes a `state` message of the server. */
    setState(st) {
      s.ph = st.ph; s.seat = st.seat; s.names = st.names; s.bots = st.bots; s.botLv = st.botLv || [null, null]; s.online = st.online; s.winner = st.winner; s.endTick = st.endTick;
      if (!s.clocks.length) s.off = st.now - now(); // only until the clock is measured: a state is often handled seconds after it came, while the field is built
      s.facs = st.factions || [null, null]; // what the seats chose (lobby) or play with (match)
      s.series = st.series || null; // series: matches won today by each seat
      s.pausedAt = st.pausedAt || 0; s.pauseMax = st.pauseMax || 0;
      s.speed = st.speed || 1; s.speedAt = st.speedAt || 0; s.speedTick = st.speedTick || 0; s.votes = st.votes || [1, 1];
      s.again = st.again || [false, false]; s.ready = st.ready || [false, false]; s.avatars = st.avatars || [null, null]; s.accounts = st.accounts || [false, false]; s.cards = st.cards || null; /* the record of each signed-in player (match-info.js) */
      if (st.ph !== "over") { s.replaying = false; s.film(null); }
      s.waitLoad = !!st.loading; // the server waits for the browsers to build the field (not the same as `loading`, the restore of a saved state)
      s.pickEnd = st.pickEnd || 0; s.botFac = st.botFac || null; s.picked = st.picked || [false, false]; s.draft = st.draft || null;
      s.tacEnd = st.tacEnd || 0; s.tacPicked = st.tacPicked || [false, false]; s.tacChosen = st.tacChosen || null; s.tacs = st.tactics || [null, null];
      if (st.ph === "lobby" || st.ph === "pick" || st.ph === "tac") { s.b = null; s.seed = null; s.pickSeed = st.ph === "lobby" ? null : st.seed ?? null; return; } // pickSeed: the town of this match is built behind the loading screen before the pick
      if (!s.b || s.seed !== st.seed) {
        s.seed = st.seed; s.startAt = st.startAt;
        s.factions = st.factions; s.tactics = st.tactics; s.probe = !!st.probe; s.alt = !!st.alt; // probe: the rules of Classic (probe.js), fixed for this match
        s.b = createRt(st.seed, { factions: s.factions, tactics: s.tactics, probe: s.probe, alt: s.alt });
        s.b.log = st.log.map((e) => ({ ...e }));
        s.saved = 0;
        if (store && st.ph === "play") s.load(s.b);
      } else if (st.log.length > s.b.log.length) {
        for (const e of st.log.slice(s.b.log.length)) s.push(e);
      }
      s.startAt = st.startAt; // a pause moves the start on
    },
    /** The answer of the server to a question sent at t0 (own clock): half of the way there and back lies between them. */
    clock(t0, server) {
      const t1 = now(), trip = t1 - t0;
      if (!(trip >= 0) || !Number.isFinite(server)) return;
      s.clocks.push({ trip, off: server - t0 - trip / 2 });
      if (s.clocks.length > CLOCKS) s.clocks.shift();
      s.off = s.clocks.reduce((a, c) => (c.trip < a.trip ? c : a)).off;
    },
    /** Looks for a saved state of this match; until it is there, the fresh state `fresh` is not advanced. */
    load(fresh) {
      s.loading = true;
      const done = () => { if (s.loading === fresh) { s.loading = false; clearTimeout(timer); } };
      const timer = setTimeout(done, LOAD_WAIT);
      s.loading = fresh;
      store.get().then((rec) => { if (s.loading === fresh) s.restore(rec, fresh); }).catch(() => {}).finally(done);
    },
    /** Takes a saved state in place of the fresh one, if it belongs to this match and its actions are unchanged. */
    restore(rec, fresh) {
      if (!rec || rec.seed !== s.seed || s.b !== fresh || fresh.tick !== 0 || rec.tick > s.target() || rec.log !== logKey(fresh.log, rec.tick)) return false;
      const b = structuredClone(rec.b);
      b.rng = mulberry32(0); b.rng.set(rec.rng); b.log = fresh.log;
      s.b = b; s.saved = Math.floor(rec.tick / SAVE);
      s.snaps = [{ tick: rec.tick, b: rec.b, rng: rec.rng }]; s.snapsOf = b;
      s.resyncs++;
      return true;
    },
    /** Saves the state in the browser once per minute of match time. */
    save() {
      const b = s.b;
      if (!store || !b || s.real || s.replaying || b.over || Math.floor(b.tick / SAVE) <= s.saved) return;
      s.saved = Math.floor(b.tick / SAVE);
      // the copy is made now: the store writes later, when the match has moved on
      store.put({ seed: s.seed, tick: b.tick, b: structuredClone({ ...b, log: null, rng: null }), rng: b.rng.get(), log: logKey(b.log, b.tick) })?.catch(() => {});
    },
    /** Plays an ended match again from the start (only watching, only in this browser). */
    startReplay() {
      if (s.ph !== "over" || !s.seed || !s.b) return false;
      const log = s.b.log.map((e) => ({ ...e }));
      s.b = createRt(s.seed, { factions: s.factions, tactics: s.tactics, probe: s.probe, alt: s.alt });
      s.b.log = log;
      s.replaying = true;
      s.replayAt = now() + 800;
      return true;
    },
    /** Shows another state of this match on the field and plays it to `seek` ticks (the key moment after the briefing); null: back. */
    film(b) {
      if (b) { s.real ??= s.b; s.b = b; s.playhead = b.tick; }
      else if (s.real) { s.b = s.real; s.real = null; }
    },
    seek(tick) { s.playhead = tick; },
    /** Takes an `act` message: one more logged action. If its tick was already played here, the match is rebuilt from the full log. */
    push(entry) {
      const b = s.b;
      if (!b) return;
      b.log.push({ ...entry });
      if (entry.tick < b.tick) { s.lag = Math.min(LAG_MAX, s.lag + b.tick - entry.tick); s.lagAt = now(); s.rebuild(entry.tick); }
    },
    rebuild(from = 0) {
      const old = s.b, log = s.b.log, tick = s.b.tick, snaps = s.snaps && s.snapsOf === s.b ? s.snaps : [];
      let at = null;
      for (let i = snaps.length - 1; i >= 0; i--) if (snaps[i].tick <= from) { at = snaps[i]; break; }
      const keep = at ? snaps.slice(0, snaps.indexOf(at) + 1) : [];
      if (at) { s.b = structuredClone(at.b); s.b.rng = mulberry32(0); s.b.rng.set(at.rng); } else { s.b = createRt(s.seed, { factions: s.factions, tactics: s.tactics, probe: s.probe, alt: s.alt }); }
      s.b.log = log;
      s.snaps = keep; s.snapsOf = s.b;
      s.resyncs++;
      if (s.rec && s.recOf === old) { const at0 = at ? at.tick : 0; s.rec.losses = s.rec.losses.filter((l) => l.tick <= at0); s.rec.copies = s.rec.copies.filter((c) => c.tick <= at0); s.recOf = s.b; } // what happened after the copy is played again below
      s.play(s.b, tick, []);
    },
    /** Advances `b` to `to` in short steps and notes the deaths and a copy now and then (only for a match followed from tick 0; otherwise it is a plain advance). */
    play(b, to, ev) {
      if (s.recOf !== b) { if (b.tick === 0 && !s.real && !s.replaying) { s.rec = { losses: [], copies: [] }; s.recOf = b; } else { rtAdvance(b, to, ev); return; } }
      const rec = s.rec;
      while (b.tick < to && !b.over) {
        const part = [];
        rtAdvance(b, Math.min(to, b.tick + REC_STEP), part);
        for (const e of part) { ev.push(e); if (e.k === "death" && !e.u.abandoned) rec.losses.push({ tick: b.tick, t: e.u.t, w: e.u.w, x: e.u.x, y: e.u.y, team: e.u.team }); }
        const last = rec.copies[rec.copies.length - 1];
        if (b.tick >= HSNAP && (!last || b.tick - last.tick >= HSNAP)) rec.copies.push({ tick: b.tick, b: structuredClone({ ...b, log: null, rng: null }), rng: b.rng.get() });
      }
    },
    /** The notes of the running match, when they cover it from tick 0 (else null: the key moment then rebuilds everything). */
    record(b) { return b && s.recOf === b && s.rec ? s.rec : null; },
    /** Keeps a copy of the state now and then (never while another state is on the field). */
    snap() {
      const b = s.b;
      if (!b || s.real || s.replaying) return;
      if (s.snapsOf !== b) { s.snaps = []; s.snapsOf = b; }
      const last = s.snaps[s.snaps.length - 1];
      if (last && b.tick - last.tick < SNAP) return;
      if (b.tick < SNAP) return;
      const copy = structuredClone({ ...b, log: null, rng: null });
      s.snaps.push({ tick: b.tick, b: copy, rng: b.rng.get() });
      if (s.snaps.length > KEEP) s.snaps.shift();
    },
    /** The tick the match should be at now (negative during the countdown). */
    /** The tick the match should be at now; it stands still while the match is paused. */
    target() { if (s.replaying) return Math.floor(((now() - s.replayAt) / 1000) * 60); return Math.floor(clockTick(s, s.pausedAt || now() + s.off)) - DELAY_TICKS - s.lag; },
    /** Seconds the pause still lasts (null: no pause, Infinity: until resumed). */
    pauseLeft() { return !s.pausedAt ? null : s.pauseMax ? Math.max(0, (s.pausedAt + s.pauseMax - (now() + s.off)) / 1000) : Infinity; },
    /** Seconds until tick 0, or null when it has begun. */
    countdown() { if (s.replaying) return null; const c = (s.startAt - (now() + s.off)) / 1000; return s.b && c > 0 ? c : null; },
    /** Runs the match to the target tick; returns the events of the steps (spawns, shots, deaths, win). */
    advance(ev = []) {
      const b = s.b;
      // a browser that is a few ticks behind when the server says the match is over plays on to the end, so it sees the same final state
      const toEnd = s.ph === "over" && !s.replaying && !!b && b.tick > 0 && b.tick < s.endTick && s.endTick - b.tick <= 120;
      if (s.loading) return ev;
      if (!b || (s.ph !== "play" && !s.replaying && !toEnd && !s.real)) return ev;
      if (toEnd) { s.play(b, s.endTick + 1, ev); return ev; }
      if (s.real) { rtAdvance(b, s.playhead, ev); return ev; }
      if (s.lag && now() - s.lagAt > LAG_EASE) { s.lag--; s.lagAt = now(); }
      s.play(b, Math.min(s.target(), b.tick + MAX_STEPS), ev);
      s.snap();
      s.save();
      return ev;
    },
  };
  return s;
}

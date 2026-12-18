// Level layer for every sound (Paket docs/packages/sound-mixer.md). Each sound key owns ONE gain node in front of the master
// (`keyBus`), so a trim in dB, mute/solo and the peak meter of the sound page all live in one place and the game's own numbers
// (`.85`, `1.75` …) stay untouched. At 0 dB with no meter and no mute the bus IS the master: behaviour is exactly as before.
// Keys are channel ids of sound-registry.js: 'sfx:m16' (field sounds, sfx()), 'ui:hover' (interface, uiSnd()), 'ev:tick' (events with their own function).
import { byChannel, GROUPS } from './sound-registry.js';
const groupOf = (k) => byChannel[k]?.group ?? 'events';

export const TRIM_MIN = -24, TRIM_MAX = 12;
const clamp = (v) => Math.max(TRIM_MIN, Math.min(TRIM_MAX, +v || 0));
const db = (x) => Math.pow(10, x / 20);

const L = { trim: {}, group: {}, master: 0, mute: new Set(), solo: new Set(), meter: false };
const buses = new Map(); // key -> { ac, node, an, buf, hold }

/** Effective gain of a key in dB: master + group + own trim; null when it is muted (or another channel is solo). */
export function effectiveDb(k) {
  if (L.mute.has(k)) return null;
  if (L.solo.size && !L.solo.has(k)) return null;
  return L.master + (L.group[groupOf(k)] ?? 0) + (L.trim[k] ?? 0);
}
const gainOf = (k) => { const e = effectiveDb(k); return e === null ? 0 : db(e); };

function refresh() { for (const [k, b] of buses) b.node.gain.value = gainOf(k); }

/** The node a sound of this key plays into (the master itself while nothing is changed and nothing is measured). */
export function keyBus(AC, MG, k) {
  if (!AC || !MG) return null;
  const g = gainOf(k), plain = g === 1 && !L.meter;
  let b = buses.get(k);
  if (b && b.ac !== AC) { buses.delete(k); b = null; }
  if (!b) {
    if (plain) return MG;
    const node = AC.createGain();
    node.connect(MG);
    b = { ac: AC, node, an: null, buf: null, hold: -Infinity };
    buses.set(k, b);
  }
  if (L.meter && !b.an) { b.an = AC.createAnalyser(); b.an.fftSize = 1024; b.buf = new Float32Array(1024); b.node.connect(b.an); }
  b.node.gain.value = g;
  return b.node;
}

export function setLevels(next = {}) {
  L.trim = {}; for (const [k, v] of Object.entries(next.trim || {})) L.trim[k] = clamp(v);
  L.group = {}; for (const [k, v] of Object.entries(next.group || {})) L.group[k] = clamp(v);
  L.master = clamp(next.master || 0);
  refresh();
}
export const getLevels = () => ({ trim: { ...L.trim }, group: { ...L.group }, master: L.master });
export function setTrim(k, v) { if (k === '__master') L.master = clamp(v); else if (k.startsWith('group:')) L.group[k.slice(6)] = clamp(v); else L.trim[k] = clamp(v); refresh(); }
export function setMute(k, on) { on ? L.mute.add(k) : L.mute.delete(k); refresh(); }
export function setSolo(k, on) { on ? L.solo.add(k) : L.solo.delete(k); refresh(); }
export const muted = () => [...L.mute], soloed = () => [...L.solo];
export function setMeter(on) { L.meter = !!on; if (!on) for (const b of buses.values()) { b.an = null; b.buf = null; } }

/** Peak of one key since the last call, in dBFS (-Infinity: silent); the hold value keeps the highest since `resetPeaks`. */
export function peak(k) {
  const b = buses.get(k);
  if (!b || !b.an) return { now: -Infinity, hold: b ? b.hold : -Infinity };
  b.an.getFloatTimeDomainData(b.buf);
  let m = 0; for (let i = 0; i < b.buf.length; i++) { const a = Math.abs(b.buf[i]); if (a > m) m = a; }
  const now = m > 0 ? 20 * Math.log10(m) : -Infinity;
  if (now > b.hold) b.hold = now;
  return { now, hold: b.hold };
}
export function resetPeaks() { for (const b of buses.values()) b.hold = -Infinity; }

/** The levels saved on the test system (GET /api/sound-levels) load at the start and every 60 s; a failure leaves everything at 0 dB. */
export function initLevels(url = '/api/sound-levels') {
  // Baseline: the levels committed with the game (public/sound-levels.json, written by tools/sound-bake.mjs); on every system.
  fetch('/sound-levels.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((j) => { if (j && !window.__soundEdit) setLevels(j); }).catch(() => {});
  // Test system only: the levels saved on /sound overlay the baseline at once (the live server answers { live: true }, which is ignored).
  const pull = () => fetch(url, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((j) => { if (j && j.levels && !j.live && !window.__soundEdit) setLevels(j.levels); }).catch(() => {});
  pull(); setInterval(pull, 60000);
}
export { GROUPS };

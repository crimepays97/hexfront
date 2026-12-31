// radio-sfx.js - three short signals, recordings of Bene's (31.12.2026), unchanged: public/audio/radio-fork.mp3 when one of the two highest researches
// of a branch is started (the ones you have to decide between, `fork` in research-tree.js), public/audio/research-start.mp3 when any lower research is
// started, public/audio/radio-gnss.mp3 when the GNSS licence is taken, public/audio/gnss-off.mp3 when it is cancelled or lost (out of money). And his soft click for the mouse over a unit card of the match: public/audio/card-hover.mp3.
const BUF = {}, LOADING = {}, LEAD = {}, NORM = {}, FILES = { fork: '/audio/radio-fork.mp3', gnss: '/audio/radio-gnss.mp3', res: '/audio/research-start.mp3', card: '/audio/card-hover.mp3', off: '/audio/gnss-off.mp3' };
/** The sound keys of game.js (uiSnd) and the recording each one plays. */
export const SIGNALS = { forkgo: 'fork', gnssgo: 'gnss', resgo: 'res', gnssoff: 'off' };

/** Where a recording begins to sound (seconds: the files start with up to 0.13 s of silence, a click must not come late) and the factor that brings its loudest
 * point to 0.6 (one of them peaks at 0.11, another at 0.78). Pure, for the test. */
export function trim(d, rate) {
  let pk = 0; for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > pk) pk = v; }
  if (pk < 1e-4) return [0, 1];
  let i = 0; while (i < d.length && Math.abs(d[i]) < pk * 0.04) i++;
  return [Math.max(0, i / rate - 0.004), Math.min(6, 0.6 / pk)];
}

/** Starts loading one recording, or both without a name (called when the audio starts). */
export function preloadRadio(ac, k) {
  if (!k) return Promise.all(Object.keys(FILES).map((n) => preloadRadio(ac, n)));
  LOADING[k] ??= fetch(FILES[k]).then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { [LEAD[k], NORM[k]] = trim(b.getChannelData(0), b.sampleRate); return (BUF[k] = b); }).catch(() => { LOADING[k] = null; return null; });
  return LOADING[k];
}

/** Plays the signal `k` ('fork', 'gnss', 'off' or 'res') into `dest`; while the file is still loading it plays as soon as it is there, unless the click is long over by then. */
export function radioSignal(ac, dest, k, gain = 0.8) {
  const asked = ac.currentTime;
  const play = () => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = BUF[k]; g.gain.value = gain * NORM[k]; s.connect(g); g.connect(dest); s.start(0, LEAD[k]); };
  if (BUF[k]) play(); else preloadRadio(ac, k).then((b) => { if (b && ac.currentTime - asked < 0.8) play(); });
}
/** Which sound an order makes that is one of these, else null: the start of a research (with a fork: the radio signal, else the short hit), the GNSS licence switched on or off. `fork` says whether the research is one of the two tops of a branch. */
export const radioFor = (a, fork) => (a.type === 'research' ? (fork ? 'forkgo' : 'resgo') : a.type === 'gnss' ? (a.on ? 'gnssgo' : 'gnssoff') : null);
/** The soft click over a unit card: plays at once if the recording is there and says so; if not, it starts loading and returns false (the caller ticks as before). */
export function cardHover(ac, dest, gain = 0.22) {
  if (!BUF.card) { preloadRadio(ac, 'card'); return false; }
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = BUF.card; g.gain.value = gain * NORM.card; s.connect(g); g.connect(dest); s.start(0, LEAD.card); return true;
}

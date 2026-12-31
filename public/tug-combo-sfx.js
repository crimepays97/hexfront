// tug-combo-sfx.js - the four strikes of the combo marks of "Tauziehen" (steps 0..3: from 2, 5, 10, 20 kills), all made here with WebAudio: a hard
// metal knock, a field drum, a double drum on an anvil, a gun with a horn. Plays into the game's own AudioContext at the level of the effects
// slider (wf_vol_fx, 0 = silent); never two at once: a higher step cuts the running one off, anything else waits its turn. Between them a short
// count click that rises with the run, at most one every 70 ms.

const LEN = [0.22, 0.42, 0.7, 1.15], noises = new WeakMap();
function noiseOf(ac) {
  let b = noises.get(ac);
  if (!b) {
    b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = b.getChannelData(0); let s = 7;
    for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823.5 - 1; }
    noises.set(ac, b);
  }
  return b;
}
function env(ac, dest, t, peak, attack, len) {
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  g.connect(dest); return g;
}
function tone(ac, dest, t, type, from, to, peak, len, attack = 0.004, low = 0) {
  const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  let into = env(ac, dest, t, peak, attack, len);
  if (low) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = low; f.connect(into); into = f; }
  o.connect(into); o.start(t); o.stop(t + len + 0.02);
}
function burst(ac, dest, t, type, freq, q, peak, len) {
  const s = ac.createBufferSource(), f = ac.createBiquadFilter();
  s.buffer = noiseOf(ac); f.type = type; f.frequency.value = freq; f.Q.value = q;
  s.connect(f); f.connect(env(ac, dest, t, peak, 0.002, len)); s.start(t, 0.11); s.stop(t + len + 0.02);
}
/** struck iron: partials that do not fit each other */
const iron = (ac, dest, t, base, peak, len) => [1, 2.76, 5.4].forEach((k, i) => tone(ac, dest, t, 'square', base * k, base * k * 0.99, peak / (i + 1), len / (i * 0.5 + 1), 0.002, 5200));
const drum = (ac, dest, t, peak, len) => { tone(ac, dest, t, 'sine', 165, 48, peak, len); burst(ac, dest, t, 'lowpass', 900, 0.7, peak * 0.7, len * 0.6); };

/** The strike of one step into dest from time t; returns its length in seconds. */
export function strike(ac, dest, step, t) {
  if (step === 0) { burst(ac, dest, t, 'bandpass', 2100, 2.5, 0.5, 0.07); tone(ac, dest, t, 'sine', 140, 62, 0.4, 0.18); iron(ac, dest, t, 390, 0.05, 0.12); }
  else if (step === 1) { drum(ac, dest, t, 0.55, 0.3); burst(ac, dest, t, 'bandpass', 1700, 0.9, 0.35, 0.16); iron(ac, dest, t, 262, 0.08, 0.3); tone(ac, dest, t, 'sawtooth', 98, 96, 0.14, 0.4, 0.02, 900); }
  else if (step === 2) {
    drum(ac, dest, t, 0.5, 0.28); drum(ac, dest, t + 0.13, 0.6, 0.55); burst(ac, dest, t + 0.13, 'highpass', 1500, 0.7, 0.26, 0.24); iron(ac, dest, t + 0.13, 196, 0.11, 0.55);
    for (const f of [98, 147]) tone(ac, dest, t + 0.13, 'sawtooth', f, f * 0.98, 0.11, 0.55, 0.03, 1100);
  } else {
    drum(ac, dest, t, 0.42, 0.2); tone(ac, dest, t + 0.09, 'sine', 92, 30, 0.6, 1.0); burst(ac, dest, t + 0.09, 'lowpass', 1400, 0.5, 0.45, 0.75); burst(ac, dest, t + 0.09, 'highpass', 2400, 0.7, 0.2, 0.18);
    iron(ac, dest, t + 0.09, 147, 0.09, 0.8);
    for (const f of [73.4, 110, 146.8, 147.9]) tone(ac, dest, t + 0.12, 'sawtooth', f * 0.97, f, 0.085, 1.0, 0.09, 1300);
  }
  return LEN[step];
}

const volume = () => {
  try { const v = parseFloat(localStorage.getItem('wf_vol_fx')); if (v >= 0 && v <= 1) return v; } catch { /* private window */ }
  return 1;
};

/** ctx: the AudioContext of the game (its own page hook, game.js SNDHOOK); without one the marks are silent. */
export function createComboSfx(ctx = () => window.hexfront?.sound?.ctx) {
  let playing = null, clicked = null; // { out, step, until }; { ac, t }
  return {
    tick(n) {
      const ac = ctx(), vol = volume();
      if (!ac || !vol || (ac.state !== 'running' && !ac.startRendering)) return false;
      const t = ac.currentTime + 0.005;
      if (clicked?.ac === ac && t - clicked.t < 0.07) return false;
      clicked = { ac, t };
      const f = 420 * 2 ** (Math.min(n, 40) / 20);
      tone(ac, ac.destination, t, 'square', f * 1.5, f, 0.07 * vol, 0.045, 0.001, 3800);
      return true;
    },
    play(step) {
      const ac = ctx(), vol = volume();
      if (!ac || !vol || (ac.state !== 'running' && !ac.startRendering)) return false;
      let t = ac.currentTime + 0.005;
      if (playing && playing.ac === ac && t < playing.until) {
        if (step <= playing.step) return false;
        playing.out.gain.setTargetAtTime(0, t, 0.01); t += 0.045;
      }
      const out = ac.createGain(); out.gain.value = 0.62 * vol; out.connect(ac.destination);
      playing = { ac, out, step, until: t + strike(ac, out, step, t) };
      return true;
    },
  };
}

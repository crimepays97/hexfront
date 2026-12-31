// tug-draw.js - the drawing of the event before a match of "Tauziehen": a reel of the ten cards that slows down, a moment of suspense, the card turns up.
// Only looks and sound. The whole picture is a function of the time since the start, so a late joiner and the lab page (tug-draw-lab.html) show the same.
import { EVENT_IDS, EVENT_WORDS, TUG_DRAW, TUG_DRAW_MS } from './tug-events.js';

const T = { de: { head: 'Ereignis der Partie', soon: 'Gezogen wird …', go: (n) => `Los in ${n}`, both: 'gilt für beide Seiten' }, en: { head: 'Event of this match', soon: 'Drawing …', go: (n) => `Start in ${n}`, both: 'applies to both sides' } };

/* own drawings, 100 x 100, one colour (currentColor) */
const P = (d) => `<path d="${d}"/>`;
const ICONS = {
  fog: P('M28 46a17 17 0 0 1 32-9 13 13 0 0 1 20 11 11 11 0 0 1-2 22H28a12 12 0 0 1 0-24z') + '<g fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"><path d="M14 80h44M68 80h18M26 92h52"/></g>',
  tanks: P('M32 36h26l7 13H28z M58 40h34v6H61z M14 52h66l8 10H8z') + '<rect x="10" y="64" width="76" height="20" rx="10"/><g fill="#1a140a"><circle cx="21" cy="74" r="5"/><circle cx="37" cy="74" r="5"/><circle cx="53" cy="74" r="5"/><circle cx="69" cy="74" r="5"/></g>',
  nofly: P('M14 32h72v6H14z M46 38h8v10h-8z M36 46h22c14 0 22 10 22 20H42c-10 0-14-8-6-20z M38 54H14l-6-14h9l5 8h16z M38 74h40v5H38z') + '<g fill="none" stroke="#ff5a46" stroke-width="6"><circle cx="50" cy="55" r="45"/><path d="M18 23l12 12M72 77l10 10"/></g>',
  gold: '<g><ellipse cx="36" cy="76" rx="24" ry="9"/><ellipse cx="36" cy="64" rx="24" ry="9"/><ellipse cx="36" cy="52" rx="24" ry="9"/><circle cx="66" cy="42" r="24" stroke="#1a140a" stroke-width="4"/></g><path fill="#1a140a" d="M64 28h5v4c5 0 8 3 8 7h-6c0-4-10-4-10 0 0 5 16 1 16 11 0 4-3 7-8 8v4h-5v-4c-5 0-9-3-9-8h6c0 5 12 4 12 0 0-5-16-2-16-11 0-4 3-7 7-7z"/>',
  march: P('M8 24h22l26 26-26 26H8l26-26z M40 24h22l30 26-30 26H40l28-26z') ,
  supply: P('M6 34h50v36H6z M60 44h18l14 14v12H60z') + '<g stroke="#1a140a" stroke-width="4"><circle cx="24" cy="74" r="10"/><circle cx="74" cy="74" r="10"/></g><path fill="#1a140a" d="M34 38L20 56h10l-4 14 18-21H33l7-11z"/>',
  tough: P('M50 8l36 12v26c0 24-16 38-36 46C30 84 14 70 14 46V20z') + '<path fill="#1a140a" d="M42 30h16v14h14v16H58v14H42V60H28V44h14z"/>',
  uprising: '<g><rect x="22" y="16" width="14" height="36" rx="7"/><rect x="39" y="14" width="14" height="38" rx="7"/><rect x="56" y="15" width="14" height="37" rx="7"/><rect x="73" y="19" width="13" height="33" rx="6.5"/><path d="M22 44h64v14q0 14-14 20v4H34v-4q-12-8-12-20z"/><path d="M32 82h42v14H32z"/><rect x="12" y="46" width="52" height="16" rx="8" stroke="#1a140a" stroke-width="4"/></g>',
  boom: P('M50 4l9 24 22-16-6 26 23 4-20 14 18 20-26-4 2 26-18-20-14 22-4-27-26 8 16-21L4 49l26-7-14-24 25 11z') + '<circle cx="50" cy="52" r="13" fill="#1a140a"/>',
  rapid: P('M40 14h28q18 4 26 11-8 7-26 11H40z M30 39h28q18 4 26 11-8 7-26 11H30z M40 64h28q18 4 26 11-8 7-26 11H40z') + '<g stroke="currentColor" stroke-width="6" stroke-linecap="round" fill="none"><path d="M8 25h20M4 50h16M12 75h18"/></g>',
};
const COLORS = { fog: '#9fc6d8', tanks: '#a8c46a', nofly: '#e9e2d0', gold: '#ffd54a', march: '#6fe0b0', supply: '#6fb8ff', tough: '#ff8f6b', uprising: '#ff6a5a', boom: '#ff9d2e', rapid: '#d69bff' };

export const eventIcon = (id) => `<svg viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">${ICONS[id]}</svg>`;
export const eventColor = (id) => COLORS[id];

const N = EVENT_IDS.length, LOOPS = 4;
const clamp = (v) => Math.max(0, Math.min(1, v));
/** Where the reel stands at `t` seconds, in cards; `end` is the drawn one. Fast, slower and slower, hangs just before it, snaps in. */
export function reelAt(t, end) {
  const roll = TUG_DRAW.roll / 1000, slow = roll - 0.65, snap = roll - 0.16;
  if (t < slow) return (end - 0.62) * (1 - (1 - clamp(t / slow)) ** 3.2);
  if (t < snap) return end - 0.62 + 0.16 * clamp((t - slow) / (snap - slow));
  if (t >= roll) return end;
  const x = (t - snap) / (roll - snap);
  return end - 0.46 + 0.46 * x + Math.sin(x * Math.PI) * 0.07;
}

/** Sounds, made here: ticks of the reel, the rise before the stop, the fanfare. Volume: the effects slider (wf_vol_fx). */
function sounds() {
  let vol = 1;
  try { const v = parseFloat(localStorage.getItem('wf_vol_fx')); if (Number.isFinite(v)) vol = Math.max(0, Math.min(1, v)); } catch { /* private window */ }
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx || !vol) return null;
  let ac;
  try { ac = new Ctx(); ac.resume?.().catch(() => {}); } catch { return null; }
  const tone = (freq, at, len, gain, type = 'triangle', to = freq) => {
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain * vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + 0.02);
  };
  return {
    tick: (k) => tone(900 + 500 * k, 0, 0.05, 0.16, 'square', 500),
    rise: () => tone(180, 0, 0.62, 0.12, 'sawtooth', 720),
    fanfare() {
      tone(150, 0, 0.5, 0.5, 'sine', 40);
      for (const [f, at, len] of [[523, 0, 0.18], [659, 0.11, 0.18], [784, 0.22, 0.18], [1047, 0.34, 0.9], [784, 0.34, 0.9], [659, 0.34, 0.9]]) { tone(f, at, len, 0.17); tone(f * 2, at, len, 0.04, 'sine'); }
    },
    close: () => { ac.close?.().catch(() => {}); },
  };
}

/** Sparks of the reveal: the same ones for the same moment. */
function sparks(g, w, h, t, color) {
  g.clearRect(0, 0, w, h);
  if (t < 0 || t > 2.4) return;
  for (let i = 0; i < 150; i++) {
    const r = (n) => (Math.sin((i + 1) * n) * 43758.5453) % 1, a = Math.abs(r(12.9898)) * Math.PI * 2, v = 0.2 + Math.abs(r(78.233)) * 0.75, life = 0.8 + Math.abs(r(39.425)) * 1.5;
    if (t > life) continue;
    const d = (s) => v * (1 - Math.exp(-2.6 * s)) * h * 0.85, x = (s) => w / 2 + Math.cos(a) * d(s), y = (s) => h * 0.47 + Math.sin(a) * d(s) + 0.09 * h * s * s;
    g.globalAlpha = 1 - t / life; g.strokeStyle = i % 3 ? color : '#fff3c4'; g.lineWidth = 2 + (i % 4);
    g.beginPath(); g.moveTo(x(Math.max(0, t - 0.06)), y(Math.max(0, t - 0.06))); g.lineTo(x(t), y(t)); g.stroke();
  }
  g.globalAlpha = 1;
}

/**
 * Plays the drawing of `id` over `parent`. elapsed: seconds that have passed already (online: the room has started the clock);
 * freeze: show exactly this second and stay (lab page); done(): called when the countdown is over.
 */
export function playDraw(parent, { id, lang = 'de', elapsed = 0, freeze, done, next }) { // next: what the countdown runs to, instead of the start
  const l = lang === 'de' ? 'de' : 'en', t = T[l], words = EVENT_WORDS[l], end = LOOPS * N + EVENT_IDS.indexOf(id);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.createElement('div'); root.className = 'tg-draw'; root.tabIndex = -1; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', t.head);
  root.style.setProperty('--ev', COLORS[id]);
  const card = (k) => `<div class="tgd-card" style="--ev:${COLORS[k]}">${eventIcon(k)}<b>${words[k][0]}</b></div>`;
  root.innerHTML = `<div class="tgd-rays"></div><h2>${t.head}</h2><div class="tgd-reel">${EVENT_IDS.map(card).join('')}<i class="tgd-mark"></i></div>`
    + `<div class="tgd-win">${eventIcon(id)}<h3>${words[id][0]}</h3><p>${words[id][1]}</p><small>${t.both}</small></div><p class="tgd-count" role="status"></p><canvas></canvas><div class="tgd-flash"></div>`;
  parent.append(root);
  const q = (s) => root.querySelector(s), cards = [...root.querySelectorAll('.tgd-card')], reel = q('.tgd-reel'), win = q('.tgd-win'), rays = q('.tgd-rays'), flash = q('.tgd-flash'), count = q('.tgd-count'), canvas = q('canvas'), g = canvas.getContext('2d');
  const keys = (e) => e.stopPropagation(); // no order slips through to the controls behind
  root.addEventListener('keydown', keys);
  root.focus({ preventScroll: true });
  const snd = freeze === undefined ? sounds() : null, roll = TUG_DRAW.roll / 1000, total = TUG_DRAW_MS / 1000;
  const t0 = performance.now() - elapsed * 1000;
  let raf = 0, last = Math.round(reelAt(elapsed, end)), rose = elapsed > roll - 0.65, won = elapsed >= roll, alive = true;

  function render(s) {
    const p = reelAt(s, end), after = s - roll, out = clamp(after / 0.18), w = root.clientWidth, h = root.clientHeight;
    const gap = Math.min(250, w * 0.24);
    cards.forEach((c, i) => {
      const d = ((((i - p) % N) + N + N / 2) % N) - N / 2, a = Math.abs(d), seen = a < 3.4;
      c.style.visibility = seen ? 'visible' : 'hidden';
      if (!seen) return;
      c.style.transform = `translateX(${d * gap}px) translateZ(${-a * 90}px) rotateY(${Math.max(-50, Math.min(50, -d * 20))}deg) scale(${a < 0.5 ? 1.12 - a * 0.2 : 1})`;
      c.style.opacity = String(clamp(1.15 - a * 0.3));
      c.classList.toggle('tgd-on', a < 0.5);
    });
    reel.style.opacity = String(1 - out);
    const tense = s > roll - 0.65 && s < roll && !still;
    reel.style.transform = tense ? `translate(${Math.sin(s * 95) * 3}px,${Math.sin(s * 71) * 2}px)` : '';
    // the card turns up large
    const k = clamp(after / 0.42), back = 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2;
    const shake = !still && after > 0 && after < 0.5 ? (0.5 - after) * 22 : 0;
    win.style.opacity = String(after > 0 ? clamp(after / 0.08) : 0);
    win.style.transform = `translate(-50%,-50%) translate(${Math.sin(after * 80) * shake}px,${Math.cos(after * 63) * shake}px) perspective(900px) rotateY(${still ? 0 : (1 - k) * 100}deg) scale(${still ? 1 : 0.55 + 0.45 * back})`;
    rays.style.opacity = String(after > 0 ? clamp(after / 0.3) * (after < 1.4 ? 1 : Math.max(0.45, 1 - (after - 1.4) * 0.5)) : 0);
    rays.style.transform = `translate(-50%,-50%) rotate(${still ? 0 : after * 14}deg)`;
    flash.style.opacity = String(!still && after >= 0 && after < 0.45 ? 0.95 * (1 - after / 0.45) ** 2 : 0);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    sparks(g, w, h, still ? -1 : after, COLORS[id]);
    const text = after < 0 ? t.soon : next ? `${next} ${Math.max(1, Math.ceil(total - s))}` : t.go(Math.max(1, Math.ceil(total - s)));
    if (count.textContent !== text) count.textContent = text;
    return p;
  }
  function frame() {
    if (!alive) return;
    const s = (performance.now() - t0) / 1000, p = render(s);
    if (snd && s < roll) {
      if (Math.round(p) !== last) { last = Math.round(p); snd.tick(clamp(s / roll)); }
      if (!rose && s > roll - 0.65) { rose = true; snd.rise(); }
    }
    if (snd && !won && s >= roll) { won = true; snd.fanfare(); }
    if (s >= total) { dispose(); done?.(); return; }
    raf = requestAnimationFrame(frame);
  }
  function dispose() {
    if (!alive) return;
    alive = false; cancelAnimationFrame(raf); root.remove();
    setTimeout(() => snd?.close(), 1500);
  }
  if (freeze === undefined) frame(); else render(freeze);
  return { dispose, get alive() { return alive; } };
}
/** Automated browsers skip the drawing (the tests), unless the address says ?draw. */
export const skipDraw = () => !!navigator.webdriver && !new URLSearchParams(location.search).has('draw');

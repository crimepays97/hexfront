// tug-combo-hud.js - the combo counter of "Tauziehen" on the screen: per side a stencilled "×N" that slams in from two kills on and counts up, and
// under it the points of the side on a steel counting work: one reel per digit, they spin and lock one after the other, then the plate is struck
// (a big jump strikes harder and flashes). The own side stands where the own house is in the picture (seat 0 left, seat 1 right) and is larger.
// A plain DOM layer in #tug with its own styles. Cheap: the DOM is written only when something changes, only transform and opacity move,
// nothing is measured.
const CSS = `
#tug .tch{position:absolute;inset:0;pointer-events:none;overflow:hidden;font-family:Impact,"Arial Narrow","Arial Black",sans-serif;font-variant-numeric:tabular-nums;line-height:1}
#tug .tch-side{position:absolute;top:108px;display:flex;flex-direction:column-reverse;align-items:flex-start;--c:#fff;--fs:clamp(62px,8vw,128px)}
#tug .tch-l{left:clamp(8px,2vw,32px)}
#tug .tch-r{right:clamp(8px,2vw,32px);align-items:flex-end}
#tug .tch-foe{--fs:clamp(36px,4.4vw,70px)}
#tug .tch-pts{order:1;position:relative;z-index:1;display:flex;flex-direction:column;align-items:flex-start;gap:3px;padding:6px 9px 8px;--d:clamp(38px,3.4vw,60px);
  background:linear-gradient(#3b3d3c,#191a19 45%,#24251f);border:2px solid #0b0907;border-top-color:#6d706b;border-bottom:4px solid var(--c);box-shadow:0 3px 8px #0009;transform-origin:0 0;white-space:nowrap}
#tug .tch-r .tch-pts{align-items:flex-end;transform-origin:100% 0}
#tug .tch-foe .tch-pts{--d:clamp(24px,2vw,34px);padding:4px 6px 5px}
#tug .tch-pts small{font-size:12px;letter-spacing:.2em;color:#d9cfb8}
#tug .tch-reels{display:flex;gap:2px;padding:2px;background:#050403}
#tug .tch-cell{position:relative;width:calc(var(--d) * .66);height:var(--d);overflow:hidden;background:#d9cfb8;font-size:calc(var(--d) * .8);color:#17130e;text-align:center}
#tug .tch-cell::after{content:"";position:absolute;inset:0;background:linear-gradient(#000d,#0000 30%,#0000 68%,#000d),linear-gradient(#0000 49%,#17130e66 49% 52%,#0000 52%)}
#tug .tch-strip{display:block;will-change:transform}
#tug .tch-strip span{display:block;height:var(--d);line-height:var(--d)}
#tug .tch-cell.tch-zero{filter:brightness(.55)}
#tug .tch-flash{position:absolute;inset:-2px;background:#ffd27a;opacity:0;pointer-events:none}
#tug .tch-gain{position:absolute;top:100%;left:0;margin-top:8px;font-size:clamp(18px,1.9vw,30px);color:#ffb52e;text-shadow:2px 2px 0 #0e0b08}
#tug .tch-r .tch-gain{left:auto;right:0}
#tug .tch-combo{order:0;margin-top:34px;height:calc(var(--fs) + 34px);display:flex;flex-direction:column;justify-content:flex-end;align-items:inherit;visibility:hidden;transform-origin:0 100%;margin-bottom:-2px}
#tug .tch-r .tch-combo{transform-origin:100% 100%}
#tug .tch-num{display:block;font-size:var(--fs);color:var(--c);-webkit-text-stroke:.09em #0e0b08;paint-order:stroke fill;text-shadow:.05em .06em 0 #0e0b08;padding:0 .08em;margin-bottom:-.11em;transform-origin:30% 70%;transform:rotate(-4deg);
  -webkit-mask:linear-gradient(#000 0 49%,transparent 49% 53%,#000 53%);mask:linear-gradient(#000 0 49%,transparent 49% 53%,#000 53%)}
#tug .tch-r .tch-num{transform:rotate(4deg);transform-origin:70% 70%}
#tug .tch-tag{display:flex;align-items:center;gap:4px;padding:3px 8px;background:#0e0b08;color:#f4ead0;font-size:clamp(11px,1.2vw,17px);letter-spacing:.2em}
#tug .tch-tag i{width:14px;height:.55em;background:#ffb52e;transform:skewX(-20deg);display:none}
#tug .tch-time{width:100%;height:4px;margin:2px 0 4px;background:var(--c);transform-origin:0 50%}
#tug .tch-r .tch-time{transform-origin:100% 50%}
#tug .tch-s2 .tch-tag{color:#ffb52e} #tug .tch-s3 .tch-tag{background:#ff6a14;color:#0e0b08} #tug .tch-s3 .tch-tag i{background:#0e0b08}
#tug .tch-s2 .tch-num{text-shadow:.05em .06em 0 #0e0b08,0 0 .18em #ffb52e} #tug .tch-s3 .tch-num{text-shadow:.05em .06em 0 #0e0b08,0 0 .25em #ff6a14}
@media (orientation:portrait) and (max-width:700px){#tug .tch-side{top:178px}#tug .tch-r{right:54px}#tug .tch-pts{padding:4px 7px}#tug .tch-pts small{display:none}}
`;
const HOLD = 0.8, PER_STEP = 0.055; // s: the end value stays that long; time between two counted numbers
const DIGITS = 3, SPIN = 0.42, LOCK = 0.13, BIG = 5; // reels at least; s until the first locks; s from one lock to the next; points at once that are a big jump
const spaced = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
// a reel: the ten digits three times over, so it can turn a full round before it locks
const STRIP = Array.from({ length: 30 }, (_, i) => `<span>${i % 10}</span>`).join('');
const turn = (k) => `translateY(calc(var(--d) * ${-k}))`;

/** colors: per team (THREE.Color); me: the own team; sfx: createComboSfx(). */
export function createComboHud(colors, me, sfx) {
  let el = null, sides = null;

  function build(root) {
    el = document.createElement('div'); el.className = 'tch'; el.setAttribute('aria-hidden', 'true');
    const de = root.lang !== 'en';
    el.innerHTML = `<style>${CSS}</style>` + [me, 1 - me].map((team, i) => `<div class="tch-side ${i ? 'tch-foe' : 'tch-own'} ${team ? 'tch-r' : 'tch-l'}" style="--c:#${colors[team].getHexString()}">`
      + `<div class="tch-pts"><small>${i ? (de ? 'GEGNER' : 'ENEMY') : de ? 'PUNKTE' : 'SCORE'}</small><div class="tch-reels"></div><span class="tch-gain"></span><div class="tch-flash"></div></div>`
      + `<div class="tch-combo"><span class="tch-num"></span><span class="tch-tag">${de ? 'KOMBO' : 'COMBO'}<i></i><i></i><i></i></span><div class="tch-time"></div></div></div>`).join('');
    sides = [];
    [...el.querySelectorAll('.tch-side')].forEach((node, i) => {
      const q = (s) => node.querySelector(s);
      const s = sides[i ? 1 - me : me] = { own: !i, node, pts: q('.tch-pts'), reels: q('.tch-reels'), cells: [], flash: q('.tch-flash'), gain: q('.tch-gain'), combo: q('.tch-combo'), num: q('.tch-num'), bars: [...node.querySelectorAll('.tch-tag i')], time: q('.tch-time'),
        n: 0, step: -1, wait: 0, hold: 0, on: false, span: 1, left: -1, score: 0, shown: 0, busy: 0, jump: 0, from: 0, base: 0, seen: 0 };
      reels(s, DIGITS); settle(s, 0);
    });
  }

  function reels(s, n) {
    while (s.cells.length < n) {
      const cell = document.createElement('span'); cell.className = 'tch-cell'; cell.innerHTML = `<span class="tch-strip">${STRIP}</span>`;
      s.reels.prepend(cell); s.cells.unshift({ cell, strip: cell.firstChild, d: 0 });
    }
  }
  /** Puts value on the reels at once; the leading zeros stay dim. */
  function settle(s, value) {
    const text = String(value).padStart(DIGITS, '0'); reels(s, text.length);
    const lead = s.cells.length - String(value).length;
    s.cells.forEach((c, i) => {
      for (const a of c.strip.getAnimations?.() ?? []) a.cancel();
      c.d = +(text.padStart(s.cells.length, '0')[i]); c.strip.style.transform = turn(c.d); c.cell.classList.toggle('tch-zero', i < lead);
    });
    s.shown = value; s.busy = 0;
  }
  /** The reels spin and lock from the left to the right; the strike follows in side() when the last one stands. */
  function spin(s, value, calm) {
    const jump = value - s.shown, old = s.cells.map((c) => c.d), before = s.cells.length;
    settle(s, value); // the end stands already, the pictures on the way are animation
    const moving = [];
    s.cells.forEach((c, i) => { const from = old[i - (s.cells.length - before)] ?? 0; if (!c.cell.classList.contains('tch-zero')) moving.push([c, from]); });
    let last = 0;
    moving.forEach(([c, from], i) => {
      const dur = calm ? 0.2 : SPIN + i * LOCK, to = c.d, end = (calm ? 0 : 10) + from + ((to - from + 10) % 10);
      c.strip.animate?.([{ transform: turn(from) }, { transform: turn(end + 0.28), offset: 0.86 }, { transform: turn(end) }], { duration: dur * 1000, easing: 'cubic-bezier(.3,.1,.35,1)' });
      last = Math.max(last, dur);
    });
    s.busy = last; s.jump = jump;
    sfx.roll(last, calm ? 0 : moving.length, SPIN, LOCK, s.own ? 1 : 0.45);
  }
  function strikePlate(s, calm) {
    const big = s.jump >= BIG;
    punch(s.pts, calm ? 1.06 : big ? 1.34 : 1.14, big ? 300 : 170);
    if (!calm) s.flash.animate?.([{ opacity: big ? 0.9 : 0.35 }, { opacity: 0 }], { duration: big ? 520 : 200, easing: 'ease-out' });
    if (big && !calm) s.node.animate?.([0, 1, -1, 0.6, -0.3, 0].map((k) => ({ translate: `${k * 9}px ${-k * 5}px` })), { duration: 300 });
    sfx.land(big, s.own ? 1 : 0.45);
  }

  const punch = (node, from, ms) => node.animate?.([{ transform: `scale(${from})` }, { transform: 'scale(.88)', offset: 0.55 }, { transform: 'scale(1)' }], { duration: ms, easing: 'ease-in' });

  function end(s) {
    s.on = false; s.n = 0; s.step = -1; s.gain.textContent = '';
    s.combo.style.visibility = 'hidden';
  }

  function side(s, c, tick, score, dt, calm) {
    // the points before this run: s.score is still the one of the last picture here
    if (!c.n) s.base = score; else if (!s.seen || c.n < s.seen) s.base = s.score;
    s.seen = c.n;
    const live = c.n >= 2 && tick < c.until;
    if (live) {
      if (s.on && c.n < s.n) end(s); // a new run
      const fresh = !s.on;
      if (fresh) { s.on = true; s.combo.style.visibility = 'visible'; s.combo.style.opacity = ''; s.wait = 0; }
      s.hold = HOLD; s.wait -= dt; s.from = s.base;
      if (fresh || (c.n > s.n && s.wait <= 0)) {
        s.n = fresh ? 2 : s.n + Math.ceil((c.n - s.n) / 8); s.wait = PER_STEP; s.span = Math.max(1, c.until - tick);
        s.num.textContent = `×${s.n}`;
        const step = Math.max(c.step, 0), slam = fresh || step > s.step;
        if (step !== s.step) {
          s.step = step; s.combo.className = `tch-combo tch-s${step}`;
          s.bars.forEach((bar, i) => { bar.style.display = i < step ? 'block' : 'none'; });
        }
        if (slam) {
          sfx.play(step);
          punch(s.combo, calm ? 1.4 : 2.2 + 0.3 * step, 230);
          if (!calm) s.node.animate?.([0, 1, -1, 0.6, -0.4, 0].map((k) => ({ translate: `${k * (5 + 3 * step)}px ${-k * (3 + 2 * step)}px` })), { duration: 260, delay: 110 });
        } else {
          if (s.own) sfx.tick(s.n);
          punch(s.num, (calm ? 1.15 : 1.3 + 0.07 * step), 130);
        }
      }
      // the time the run still has, in forty steps
      const left = Math.round(Math.min(1, (c.until - tick) / s.span) * 40);
      if (left !== s.left) { s.left = left; s.time.style.transform = `scaleX(${left / 40})`; }
    } else if (s.on) {
      if (s.hold === HOLD) { s.num.textContent = `×${Math.max(s.n, c.n)}`; s.time.style.transform = 'scaleX(0)'; s.left = 0; }
      s.hold -= dt;
      if (s.hold <= 0) end(s);
      else if (s.hold < 0.3) s.combo.style.opacity = (s.hold / 0.3).toFixed(1);
    }
    if (score !== s.score) {
      s.score = score;
      s.gain.textContent = s.on && score > s.from ? `+${spaced(score - s.from)}` : '';
      if (score < s.shown) settle(s, score);
    }
    if (s.busy > 0) { s.busy -= dt; if (s.busy <= 0) strikePlate(s, calm); } else if (s.score > s.shown) spin(s, s.score, calm);
  }

  return {
    /** runs: per team { n, step, until, points (of the newest kill that began it) }; scores: per team. */
    frame(tick, runs, scores, dt, calm) {
      if (!el?.isConnected) {
        const root = document.getElementById('tug');
        if (!root) return;
        if (!el) build(root);
        root.append(el);
      }
      for (let team = 0; team < 2; team++) side(sides[team], runs[team], tick, scores[team], dt, calm);
    },
    forget() {
      if (!sides) return;
      for (const s of sides) { end(s); s.score = s.from = s.base = s.seen = 0; settle(s, 0); }
    },
    dispose() { sfx.stop?.(); el?.remove(); el = null; sides = null; },
  };
}

// tug-combo-hud.js - the combo counter of "Tauziehen" on the screen: per side a stencilled "×N" that slams in from two kills on and counts up, and
// under it the points of the side, which only grow in a match and roll up. A plain DOM layer in #tug with its own styles, the own side on the left
// and larger. Cheap: the DOM is written only when something changes, only transform and opacity move, nothing is measured.
const CSS = `
#tug .tch{position:absolute;inset:0;pointer-events:none;overflow:hidden;font-family:Impact,"Arial Narrow","Arial Black",sans-serif;font-variant-numeric:tabular-nums;line-height:1}
#tug .tch-side{position:absolute;top:108px;display:flex;flex-direction:column-reverse;align-items:flex-start;--c:#fff;--fs:clamp(62px,8vw,128px)}
#tug .tch-own{left:clamp(8px,2vw,32px)}
#tug .tch-foe{right:clamp(8px,2vw,32px);align-items:flex-end;--fs:clamp(36px,4.4vw,70px)}
#tug .tch-pts{order:1;display:flex;align-items:baseline;gap:8px;padding:5px 10px;background:rgba(14,11,8,.84);border-left:5px solid var(--c);transform-origin:0 50%;white-space:nowrap}
#tug .tch-foe .tch-pts{border-left:0;border-right:5px solid var(--c);transform-origin:100% 50%}
#tug .tch-pts small{font-size:11px;letter-spacing:.16em;color:#d9cfb8}
#tug .tch-pts b{font-weight:400;font-size:clamp(20px,2.4vw,36px);color:#f4ead0}
#tug .tch-foe .tch-pts b{font-size:clamp(16px,1.6vw,24px)}
#tug .tch-gain{font-size:clamp(13px,1.3vw,19px);color:#ffb52e}
#tug .tch-combo{order:0;height:calc(var(--fs) + 34px);display:flex;flex-direction:column;justify-content:flex-end;align-items:inherit;visibility:hidden;transform-origin:0 100%;margin-bottom:-2px}
#tug .tch-foe .tch-combo{transform-origin:100% 100%}
#tug .tch-num{display:block;font-size:var(--fs);color:var(--c);-webkit-text-stroke:.09em #0e0b08;paint-order:stroke fill;text-shadow:.05em .06em 0 #0e0b08;padding:0 .08em;margin-bottom:-.11em;transform-origin:30% 70%;transform:rotate(-4deg);
  -webkit-mask:linear-gradient(#000 0 49%,transparent 49% 53%,#000 53%);mask:linear-gradient(#000 0 49%,transparent 49% 53%,#000 53%)}
#tug .tch-foe .tch-num{transform:rotate(4deg);transform-origin:70% 70%}
#tug .tch-tag{display:flex;align-items:center;gap:4px;padding:3px 8px;background:#0e0b08;color:#f4ead0;font-size:clamp(11px,1.2vw,17px);letter-spacing:.2em}
#tug .tch-tag i{width:14px;height:.55em;background:#ffb52e;transform:skewX(-20deg);display:none}
#tug .tch-time{width:100%;height:4px;margin:2px 0 4px;background:var(--c);transform-origin:0 50%}
#tug .tch-foe .tch-time{transform-origin:100% 50%}
#tug .tch-s2 .tch-tag{color:#ffb52e} #tug .tch-s3 .tch-tag{background:#ff6a14;color:#0e0b08} #tug .tch-s3 .tch-tag i{background:#0e0b08}
#tug .tch-s2 .tch-num{text-shadow:.05em .06em 0 #0e0b08,0 0 .18em #ffb52e} #tug .tch-s3 .tch-num{text-shadow:.05em .06em 0 #0e0b08,0 0 .25em #ff6a14}
@media (orientation:portrait) and (max-width:700px){#tug .tch-side{top:178px}#tug .tch-foe{right:54px}#tug .tch-pts{gap:5px;padding:4px 7px}#tug .tch-pts small{display:none}}
`;
const HOLD = 0.8, PER_STEP = 0.055; // s: the end value stays that long; time between two counted numbers
const spaced = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

/** colors: per team (THREE.Color); me: the own team; sfx: createComboSfx(). */
export function createComboHud(colors, me, sfx) {
  let el = null, sides = null;

  function build(root) {
    el = document.createElement('div'); el.className = 'tch'; el.setAttribute('aria-hidden', 'true');
    const de = root.lang !== 'en';
    el.innerHTML = `<style>${CSS}</style>` + [me, 1 - me].map((team, i) => `<div class="tch-side ${i ? 'tch-foe' : 'tch-own'}" style="--c:#${colors[team].getHexString()}">`
      + `<div class="tch-pts"><small>${i ? (de ? 'GEGNER' : 'ENEMY') : de ? 'PUNKTE' : 'SCORE'}</small><b>0</b><span class="tch-gain"></span></div>`
      + `<div class="tch-combo"><span class="tch-num"></span><span class="tch-tag">${de ? 'KOMBO' : 'COMBO'}<i></i><i></i><i></i></span><div class="tch-time"></div></div></div>`).join('');
    sides = [];
    [...el.querySelectorAll('.tch-side')].forEach((node, i) => {
      const q = (s) => node.querySelector(s);
      sides[i ? 1 - me : me] = { own: !i, node, pts: q('.tch-pts'), total: q('.tch-pts b'), gain: q('.tch-gain'), combo: q('.tch-combo'), num: q('.tch-num'), bars: [...node.querySelectorAll('.tch-tag i')], time: q('.tch-time'),
        n: 0, step: -1, wait: 0, hold: 0, on: false, span: 1, left: -1, score: 0, roll: 0, from: 0, pop: 0 };
    });
  }

  const punch = (node, from, ms) => node.animate?.([{ transform: `scale(${from})` }, { transform: 'scale(.88)', offset: 0.55 }, { transform: 'scale(1)' }], { duration: ms, easing: 'ease-in' });

  function end(s) {
    s.on = false; s.n = 0; s.step = -1; s.gain.textContent = '';
    s.combo.style.visibility = 'hidden';
  }

  function side(s, c, tick, score, dt, calm) {
    const live = c.n >= 2 && tick < c.until;
    if (live) {
      if (s.on && c.n < s.n) end(s); // a new run
      const fresh = !s.on;
      if (fresh) { s.on = true; s.from = score - c.points; s.combo.style.visibility = 'visible'; s.combo.style.opacity = ''; s.wait = 0; }
      s.hold = HOLD; s.wait -= dt;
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
      if (score > s.score && s.pop <= 0) { punch(s.pts, calm ? 1.08 : 1.14 + 0.07 * Math.max(0, s.step), 160); s.pop = 0.1; }
      if (score < s.score) s.roll = score;
      s.score = score;
      s.gain.textContent = s.on && score > s.from ? `+${spaced(score - s.from)}` : '';
    }
    s.pop -= dt;
    if (s.roll !== s.score) {
      s.roll = Math.min(s.score, s.roll + Math.max(1, Math.round(Math.max(350, (s.score - s.roll) * 5) * dt)));
      s.total.textContent = spaced(s.roll);
    } else if (s.score === 0 && s.total.textContent !== '0') s.total.textContent = '0';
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
      for (const s of sides) { end(s); s.score = s.roll = s.from = 0; s.total.textContent = '0'; }
    },
    dispose() { el?.remove(); el = null; sides = null; },
  };
}

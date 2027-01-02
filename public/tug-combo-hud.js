// tug-combo-hud.js - the points of "Tauziehen" on the screen: per side a score plate (the own one large, on the side of the own house), the number that
// pops at the kill and flies into its corner (with a "×" stamp from a factor over 1), and the banner of a series of the own side. Behaviour only, the
// look is tug-pop-look.js. Cheap: a fixed pool of nodes, the DOM is written only when something changes, only transform and opacity move, the size of
// the layer and the height of the bottom bar are measured only when they change. Only numbers of the match are shown: none is made up.
import { CSS, plateHtml, popHtml, bannerHtml, trailHtml, seriesText } from './tug-pop-look.js';

/** The kills of the death events not yet shown ({ team, pts, mult, x, y }): unit-stage.js fills it, tug-combo.js empties it each picture. */
export const killFeed = [];
const POOL = 10, SERIES = 5, SHOW = 1600, BIG = 400; // numbers at once; kills from which the banner stands; ms it stays; points that are a big one
// the stencil paint of a word is a second copy of its text (CSS attr(data-t))
const ink = (node, text) => { node.textContent = text; node.dataset.t = text; };
const spaced = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const shift = (x, y, k = 1) => `translate(${x.toFixed(0)}px,${y.toFixed(0)}px) scale(${k})`;

/** colors: per team (THREE.Color); me: the own team; sfx: createComboSfx(). */
export function createComboHud(colors, me, sfx) {
  let el = null, watch = null, plates = null, pool = null, banner = null, bannerFx = null, de = true, width = 0, height = 0, bar = 0;
  const run = { last: null, base: null, score: null };

  function measure() {
    const root = el.parentNode, bottom = root?.querySelector('.tg-bottom');
    width = el.clientWidth; height = el.clientHeight; bar = bottom?.offsetHeight ?? 0;
    for (const p of plates) if (p.node.offsetWidth) p.at = [p.node.offsetLeft + p.node.offsetWidth / 2, p.node.offsetTop + p.node.offsetHeight / 2];
    if (bottom && !watch.bottom) watch.observe((watch.bottom = bottom));
  }
  function build(root) {
    el = document.createElement('div'); el.className = 'tch'; el.setAttribute('aria-hidden', 'true');
    de = root.lang !== 'en';
    const hex = (team) => `#${colors[team].getHexString()}`;
    el.innerHTML = `<style>${CSS}</style>`
      + [0, 1].map((team) => `<div class="tch-plate ${team ? 'tch-r' : 'tch-l'}${team === me ? '' : ' tch-foe'}" style="--c:${hex(team)}">${plateHtml(team === me ? (de ? 'PUNKTE' : 'SCORE') : de ? 'GEGNER' : 'ENEMY')}</div>`).join('')
      + trailHtml.repeat(POOL) + `<div class="tch-banner">${bannerHtml}</div>` + `<div class="tch-pop">${popHtml}</div>`.repeat(POOL);
    plates = [...el.querySelectorAll('.tch-plate')].map((node) => ({ node, num: node.querySelector('span'), score: 0, shown: null, pending: 0, at: [0, 0] }));
    const trails = el.querySelectorAll('.tch-trail');
    pool = [...el.querySelectorAll('.tch-pop')].map((node, i) => ({ trail: trails[i], node, bits: node.querySelector('.tch-bits'), num: node.querySelector('.tch-num'), sub: node.querySelector('.tch-sub'), x: node.querySelector('.tch-x'), use: null }));
    banner = el.querySelector('.tch-banner');
  }

  function write(p, value) {
    if (value !== p.shown) p.num.textContent = spaced((p.shown = value));
  }
  /** The plate shows the score less what is still on its way to it; never less than it showed before, unless the score itself fell. */
  const settle = (p) => write(p, p.score < p.shown ? p.score : Math.max(p.shown ?? 0, p.score - Math.max(0, p.pending)));
  const hop = (p, calm) => p.node.animate?.([{ transform: 'scale(1)' }, { transform: `scale(${calm ? 1.05 : 1.22}) translateY(${calm ? 0 : -4}px)`, offset: 0.35 }, { transform: 'scale(1)' }], { duration: 240 });

  function fill(u) {
    const { points, mult, team } = u.use, value = points / mult;
    ink(u.num, `+${spaced(points)}`);
    u.x.textContent = mult > 1 ? `×${mult}` : ''; u.x.style.display = mult > 1 ? '' : 'none';
    ink(u.sub, mult > 1 && Number.isInteger(value) ? `${value} × ${mult}` : ''); u.sub.style.display = u.sub.textContent ? '' : 'none';
    u.node.className = `tch-pop${team !== me ? ' tch-foe-pop' : points >= BIG ? ' tch-big' : ''}`;
  }
  /** at: [x, y] in the layer. With all nodes busy the points are added to the newest number of that side, else they go straight to the plate. */
  function pop(team, points, mult, at, calm) {
    const plate = plates[team], big = points >= BIG;
    let u = pool.find((q) => !q.use);
    if (!u) {
      const same = pool.filter((q) => q.use.team === team).sort((a, b) => b.use.born - a.use.born)[0];
      if (!same) return;
      same.use.points += points; same.use.mult = 1; plate.pending += points; fill(same);
      return;
    }
    u.use = { team, points, mult, born: performance.now() };
    plate.pending += points; fill(u);
    u.node.style.setProperty('--c', `#${colors[team].getHexString()}`);
    const pad = big ? 260 : 70, x = Math.max(pad, Math.min(width - pad, at[0])), y = Math.max(110, Math.min(height - bar - 60, at[1])), [tx, ty] = plate.at;
    const still = big ? 850 : 500, fly = 420, all = still + fly;
    // it flies on an arc, and a dashed tracer of the same arc lights up behind it (own side, not in the performance mode)
    const dx = tx - x, dy = ty - y, far = Math.hypot(dx, dy), arc = calm ? 0 : Math.min(120, far * 0.18);
    u.node.style.visibility = 'visible';
    const move = u.node.animate([
      { transform: shift(x, y, calm ? 1 : 2), opacity: 0 },
      { transform: shift(x, y, 1), opacity: 1, offset: 100 / all },
      { transform: shift(x, y - 14, 1), opacity: 1, offset: still / all, easing: 'cubic-bezier(.4,0,1,1)' },
      { transform: shift((x + tx) / 2, (y + ty) / 2 - arc, 0.7), opacity: 1, offset: (still + fly * 0.62) / all },
      { transform: shift(tx, ty, 0.45), opacity: 0.9 },
    ], { duration: all, fill: 'forwards' });
    if (!calm) {
      u.bits.animate([{ transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(1)', opacity: 1, offset: 0.55 }, { transform: 'scale(1.18)', opacity: 0 }], { duration: big ? 900 : 480, easing: 'ease-out' });
      if (team === me && far > 80) {
        const [lx, ly, rx, ry] = dx < 0 ? [tx, ty, x, y] : [x, y, tx, ty], at = `translate(${lx.toFixed(0)}px,${(ly - arc).toFixed(0)}px)`;
        const turn = `translateY(${arc.toFixed(0)}px) rotate(${Math.atan2(ry - ly, rx - lx).toFixed(3)}rad) translateY(${(-arc).toFixed(0)}px)`;
        u.trail.style.width = `${far.toFixed(0)}px`; u.trail.style.height = `${arc.toFixed(0)}px`; u.trail.style.borderTopWidth = big ? '6px' : '3px';
        u.trail.animate([{ transform: `${at} ${turn}`, opacity: 0 }, { transform: `${at} ${turn}`, opacity: 0.95, offset: 0.35 }, { transform: `${at} ${turn}`, opacity: 0 }], { duration: fly + 260, delay: still - 60 });
      }
    }
    if (mult > 1) u.x.animate([{ transform: 'scale(3) rotate(-30deg)', opacity: 0 }, { transform: 'scale(1) rotate(-10deg)', opacity: 1 }], { duration: 140, delay: 160, easing: 'ease-in', fill: 'both' });
    move.onfinish = () => {
      if (!u.use) return;
      plate.pending -= u.use.points; u.use = null;
      u.node.style.visibility = 'hidden'; move.cancel();
      for (const a of u.x.getAnimations()) a.cancel();
      settle(plate); hop(plate, calm);
    };
    sfx.pop(big, team === me ? 1 : 0.4);
  }

  function series(n, sum, calm) {
    ink(banner.querySelector('.tch-serie'), seriesText(de, n)); ink(banner.querySelector('.tch-sum'), `+${spaced(sum)}`);
    if (!calm) banner.querySelector('.tch-bits').animate([{ transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(1)', opacity: 1, offset: 0.5 }, { transform: 'scale(1.2)', opacity: 0 }], { duration: 1000, easing: 'ease-out' });
    let x = width / 2, y = height * 0.3, lift = 30;
    const frame = el.parentNode.classList.contains('cu-tug') && el.parentNode.querySelector('.tg-frame');
    if (frame) { // PC: one line beside the top box, never over the field; below the corner buttons if the window is narrow
      const r = frame.getBoundingClientRect(), o = el.getBoundingClientRect(), b = banner.querySelector('.tch-bn').getBoundingClientRect(), k = r.width / 770;
      x = r.right - o.left + 14 + b.width / 2;
      y = r.top - o.top + (x + b.width / 2 > width - 200 * k ? 96 : 34) * k; lift = 8;
      x = Math.min(x, width - b.width / 2 - 8);
    }
    bannerFx?.cancel(); banner.style.visibility = 'visible';
    bannerFx = banner.animate([
      { transform: shift(x, y, calm || frame ? 1 : 1.9), opacity: 0 },
      { transform: shift(x, y, 0.94), opacity: 1, offset: 0.09 },
      { transform: shift(x, y, 1), opacity: 1, offset: 0.14 },
      { transform: shift(x, y, 1), opacity: 1, offset: 0.82 },
      { transform: shift(x, y - lift, 1), opacity: 0 },
    ], { duration: SHOW, fill: 'forwards' });
    bannerFx.onfinish = () => { banner.style.visibility = 'hidden'; };
    sfx.series(n);
  }

  function clear() {
    for (const u of pool ?? []) { u.use = null; u.node.style.visibility = 'hidden'; for (const a of [...(u.node.getAnimations?.({ subtree: true }) ?? []), ...(u.trail.getAnimations?.() ?? [])]) a.cancel(); }
    for (const p of plates ?? []) { p.score = p.pending = 0; p.shown = null; }
    bannerFx?.cancel(); if (banner) { banner.style.visibility = 'hidden'; for (const a of banner.getAnimations?.({ subtree: true }) ?? []) a.cancel(); }
    run.last = run.base = run.score = null;
  }

  return {
    /** scores: the points per side, undefined when the match carries none (then nothing shows); n: the kills of the own series;
     *  pops: [{ team, points, mult, at: [ndcX, ndcY] | null }] that are new in this picture. */
    frame(scores, n, pops, calm) {
      if (!el?.isConnected) {
        const root = document.getElementById('tug');
        if (!root || !scores) return;
        if (!el) build(root);
        root.append(el);
        watch?.disconnect(); watch = new ResizeObserver(measure); watch.observe(el); measure();
      }
      if (!scores) return;
      // the layer stands behind the signs of the field (same z-index, so the later one paints on top): a sign made after it must not cover a plate
      if (el.nextElementSibling) el.parentNode.append(el);
      for (const q of pops) pop(q.team, q.points, q.mult, q.at ? [((q.at[0] + 1) / 2) * width, ((1 - q.at[1]) / 2) * height] : [width / 2, height / 2], calm);
      for (let team = 0; team < 2; team++) {
        const p = plates[team];
        if (p.score !== scores[team] || p.shown === null) { if (scores[team] < p.score) p.pending = 0; p.score = scores[team]; settle(p); }
      }
      // the sum of a series is counted from the score before its first kill; a series that ran before we looked gets no banner
      if (run.last !== null && n !== run.last) {
        if (run.last === 0 || n < run.last) run.base = run.score;
        if (n >= SERIES && n > run.last && run.base !== null) series(n, scores[me] - run.base, calm);
      }
      run.last = n; run.score = scores[me];
    },
    forget: clear,
    dispose() { clear(); watch?.disconnect(); watch = null; sfx.stop?.(); el?.remove(); el = null; plates = pool = banner = null; },
  };
}

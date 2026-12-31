// tug-map.js - the overview of the long lane of "Tauziehen" (new rules, b.tug.v2): a strip with both houses, the trenches, every unit as a dot and the part the
// camera shows; a click or a drag on it looks there. Beside it: follow the front again, show the whole lane. Looks and camera only, nothing here touches the rules.
import { UNITS } from './sim.js';
import { current } from './colors.js';
import { TUG, tugRules } from './tug-cards.js';

const W = 720, H = 36; // the pixels of the canvas; CSS scales it to the window

/** match(): the running match; me(): the own seat; state(): { x, half, follow } of the camera. */
export function createTugMap(el, t, { match, me, upright, lookAt, follow, overview, state }) {
  const root = document.createElement('div'); root.className = 'tg-map';
  root.innerHTML = `<canvas width="${W}" height="${H}" role="img"></canvas><button type="button" data-map="follow">⌖</button><button type="button" data-map="all">⤢</button>`;
  const canvas = root.querySelector('canvas'), g = canvas.getContext('2d'), [lock, all] = root.querySelectorAll('button');
  canvas.setAttribute('aria-label', t.map); canvas.title = t.map;
  lock.title = t.follow; lock.setAttribute('aria-label', t.follow); all.title = t.whole; all.setAttribute('aria-label', t.whole);
  lock.addEventListener('click', () => { follow(); el.focus({ preventScroll: true }); });
  all.addEventListener('click', () => { overview(); el.focus({ preventScroll: true }); });
  // upright the own end is on the left for both seats, as on the tug bar
  const mirror = () => me() === 1 && upright();
  const look = (e) => {
    const r = canvas.getBoundingClientRect(), p = (e.clientX - r.left) / r.width;
    lookAt((mirror() ? 1 - p : p) * match().b.w);
  };
  canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); look(e); });
  canvas.addEventListener('pointermove', (e) => { if (canvas.hasPointerCapture(e.pointerId)) look(e); });
  el.append(root);
  return {
    frame() {
      const b = match().b, k = W / b.w, flip = mirror(), X = (x) => (flip ? W - x * k : x * k), own = me(), colour = (team) => (team === own ? current.own : current.enemy);
      g.clearRect(0, 0, W, H);
      const { x, half } = tugRules(true).trench;
      for (const team of [0, 1]) {
        g.fillStyle = b.tick < b.tug.trench[team].until ? '#ff8a3c' : '#ffffff1c';
        g.fillRect(X(x[team]) - half * k, 3, 2 * half * k, H - 6);
      }
      for (const u of b.units) {
        if (u.dead || u.born === undefined) continue;
        g.fillStyle = colour(u.team);
        const s = UNITS[u.t].armor ? 5 : 3;
        g.fillRect(X(u.x) - s / 2, 3 + (Math.max(0, Math.min(TUG.ch, u.y)) / TUG.ch) * (H - 6) - s / 2, s, s);
      }
      for (const team of [0, 1]) { g.fillStyle = colour(team); g.fillRect(X(team ? b.w - TUG.hqX : TUG.hqX) - 6, H / 2 - 9, 12, 18); }
      const cam = state();
      g.strokeStyle = '#ffe9b4'; g.lineWidth = 2;
      g.strokeRect(Math.max(1, X(cam.x) - cam.half * k), 1, Math.min(W - 2, 2 * cam.half * k), H - 2);
      lock.setAttribute('aria-pressed', String(cam.follow));
    },
    dispose() { root.remove(); },
  };
}

// tug-combo.js - the marks in the field for mass hits and combos of "Tauziehen": "×7" in the colour of the side that killed, where the last one fell.
// Looks only. A fixed handful of sprites, each with one canvas of its own: nothing is made per event, the text is drawn anew only when the number
// changes (at most ten times a second). b.tug.combo[team] = { n, level, until } rules when the match carries it; without it the mark counts itself.
import * as THREE from 'three';
import { WS } from './models3d.js';

const WINDOW = 180, SHOWN = 2, FADE = 30, PER_SIDE = 2; // ticks of 3 s; the smallest number shown; ticks of fading out; a new combo starts while the old one fades
const STEPS = [5, 10, 20], HIGH = [120, 165, 215, 270]; // from how many on a step, and how tall the mark is in field units
const W = 256, H = 128;
const stepOf = (n) => STEPS.filter((s) => n >= s).length;

/** colors: per team; at(x, y, z): the world place of a field point (one shared vector is fine). */
export function createCombo(colors, at) {
  const group = new THREE.Group();
  const marks = [0, 1].map((team) => Array.from({ length: PER_SIDE }, () => {
    const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
    const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, depthWrite: false, fog: false, toneMapped: false, transparent: true }));
    sprite.center.set(0.5, 0); sprite.renderOrder = 12; sprite.visible = false; group.add(sprite);
    return { team, g: canvas.getContext('2d'), tex, sprite, n: 0, step: 0, drawn: 0, at: -1, x: 0, y: 0, until: 0, pop: 0 };
  }));
  const own = [0, 1].map(() => ({ n: 0, until: -1 })), newest = [0, 0], place = [null, null];

  function draw(m) {
    const { g } = m, text = `×${m.n}`;
    g.clearRect(0, 0, W, H);
    g.font = '900 104px "Arial Black", "Segoe UI", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = 22; g.strokeStyle = '#14100c'; g.strokeText(text, W / 2, H / 2 + 4, W - 24);
    g.lineWidth = 8; g.strokeStyle = '#ffffff'; g.strokeText(text, W / 2, H / 2 + 4, W - 24);
    g.fillStyle = `#${colors[m.team].getHexString()}`; g.fillText(text, W / 2, H / 2 + 4, W - 24);
    m.tex.needsUpdate = true;
  }

  return {
    group,
    /** A man or a machine of side 1 - team fell to side team. */
    kill(team, x, y, tick) {
      const c = own[team];
      c.n = tick < c.until ? c.n + 1 : 1; c.until = tick + WINDOW;
      (place[team] ??= { x: 0, y: 0 }); place[team].x = x; place[team].y = y;
    },
    forget() {
      for (const c of own) { c.n = 0; c.until = -1; }
      place.fill(null);
      for (const side of marks) for (const m of side) { m.sprite.visible = false; m.n = 0; m.until = 0; }
    },
    /** clock: seconds of the picture; air: how bright the hour of the day is. */
    frame(b, clock, dt, air) {
      for (let team = 0; team < 2; team++) {
        const given = b.tug.combo?.[team], c = given ?? own[team], p = place[team];
        let m = marks[team][newest[team]];
        if (p && c.n >= SHOWN && b.tick < c.until) {
          if (m.sprite.visible && c.n < m.n) m = marks[team][newest[team] = (newest[team] + 1) % PER_SIDE]; // a new combo: the old one stays where it was and fades
          if (!m.sprite.visible) { m.n = 0; m.step = 0; m.drawn = -1; m.pop = 1; }
          m.x = p.x + (team ? 80 : -80); m.y = p.y; m.until = c.until; m.sprite.visible = true;
          if (c.n !== m.n && clock - m.drawn >= 0.1) {
            // level: 0..3 counts the steps; a larger value is read as the number the step begins at (assumption, the match does not say yet)
            const step = Math.max(0, Math.min(3, given?.level === undefined ? stepOf(c.n) : given.level > 3 ? stepOf(given.level) : given.level));
            m.pop = Math.max(m.pop, step > m.step ? 1 : 0.35);
            m.n = c.n; m.step = step; m.drawn = clock; draw(m);
          }
        }
        for (const q of marks[team]) {
          if (!q.sprite.visible) continue;
          if (q !== m) q.until = Math.min(q.until, b.tick + FADE);
          const left = q.until - b.tick;
          if (left <= 0) { q.sprite.visible = false; continue; }
          q.pop = Math.max(0, q.pop - dt * 3.5);
          const tall = HIGH[q.step] * WS * (1 + 0.6 * q.pop * q.pop);
          q.sprite.position.copy(at(q.x, q.y, 110)); q.sprite.scale.set((tall * W) / H, tall, 1);
          q.sprite.material.opacity = Math.min(1, left / FADE); q.sprite.material.color.setScalar(Math.max(0.6, air));
        }
      }
    },
    dispose() {
      for (const side of marks) for (const m of side) { m.tex.dispose(); m.sprite.material.dispose(); }
    },
  };
}

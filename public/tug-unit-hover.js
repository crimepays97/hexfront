// tug-unit-hover.js - the life bar of the unit under the mouse in "Tauziehen", own and enemy: team colour, "now / full", it follows the unit and goes
// with the mouse or the death. Looks only. Cheap: one small DOM box, moved by transform and written only when something changes; the units are
// only searched a few times a second (and after the mouse moved), in between only the one under the mouse is projected.
import { HB, UNITS } from './sim.js';
import { WS } from './models3d.js';

const CSS = `
#tug .tuh{position:absolute;left:0;top:0;z-index:2;width:96px;pointer-events:none;text-align:center;visibility:hidden;font:700 12px/1.2 Bahnschrift,'Segoe UI',sans-serif;font-variant-numeric:tabular-nums;color:#f4ead0;text-shadow:0 1px 2px #000,0 0 3px #000}
#tug .tuh span{padding:0 4px;background:#0e0b08d0}
#tug .tuh i{display:block;position:relative;height:9px;margin-top:2px;background:#14110d;border:2px solid #0b0907;outline:1px solid var(--c);overflow:hidden}
#tug .tuh b{position:absolute;inset:0;background:var(--c);transform-origin:0 50%}
#tug .tuh s{position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 calc(25% - 1px),#0b0907cc calc(25% - 1px) 25%)}
`;
const AGAIN = 6; // pictures between two searches under a resting mouse
const AIR_Z = 0.5 / WS; // the extra flying height of aircraft (render3d.js HELI_UP), in field units

/** colors: per team (THREE.Color); project(x, y, z): field point to normalised device coordinates of the camera. */
export function createUnitHover(colors, project) {
  let el = null, fill = null, num = null, found = null, wait = 0, seen = '', shown = false, size = null;
  const mouse = { x: 0, y: 0, on: false, moved: false };
  const move = (e) => {
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.moved = true;
    mouse.on = e.pointerType === 'mouse' && !e.buttons && e.target?.id === 'tug'; // only over the field, not over bars and windows
  };
  const out = (e) => { if (!e.relatedTarget) { mouse.on = false; mouse.moved = true; } };
  const resize = () => { size = null; };
  addEventListener('pointermove', move, { passive: true }); addEventListener('pointerout', out, { passive: true }); addEventListener('resize', resize);

  const screen = (x, y, z) => {
    size ??= (document.getElementById('cv') ?? document.documentElement).getBoundingClientRect(); // measured once per window size
    const p = project(x, y, z);
    return p.z > 1 || p.z < -1 ? null : [size.left + ((p.x + 1) / 2) * size.width, size.top + ((1 - p.y) / 2) * size.height];
  };
  const height = (u) => (UNITS[u.t].air ? AIR_Z : 0);
  const tall = (u) => (u.t === 'sol' ? 74 : (HB[u.t] ?? 28) * 2.4 + 50);
  const fits = (u) => !u.dead && u.hp > 0 && u.mh > 0 && (u.born !== undefined || u.roof !== undefined || u.t === 'mg');

  function search(units) {
    let best = null, near = 1;
    for (const u of units) {
      if (!fits(u)) continue;
      const z = height(u), a = screen(u.x, u.y, z);
      if (!a || Math.abs(a[0] - mouse.x) > 160 || Math.abs(a[1] - mouse.y) > 220) continue;
      const b = screen(u.x, u.y, z + tall(u) * 0.8), side = screen(u.x + (HB[u.t] ?? 28) * 1.8, u.y, z);
      if (!b || !side) continue;
      const r = Math.max(14, Math.abs(side[0] - a[0])), dx = b[0] - a[0], dy = b[1] - a[1];
      const t = Math.max(0, Math.min(1, ((mouse.x - a[0]) * dx + (mouse.y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
      const d = Math.hypot(mouse.x - a[0] - t * dx, mouse.y - a[1] - t * dy) / r;
      if (d <= near) { near = d; best = u.id; }
    }
    return best;
  }

  function hide() { if (shown) { shown = false; el.style.visibility = 'hidden'; } }

  return {
    frame(b) {
      if (!el?.isConnected) {
        const root = document.getElementById('tug');
        if (!root) return;
        if (!el) {
          el = document.createElement('div'); el.className = 'tuh'; el.setAttribute('aria-hidden', 'true');
          el.innerHTML = '<span></span><i><b></b><s></s></i><style></style>';
          el.lastChild.textContent = CSS;
          num = el.firstChild; fill = el.querySelector('b');
        }
        root.append(el);
      }
      if (!mouse.on) { found = null; hide(); return; }
      let u = found === null ? null : b.units.find((q) => q.id === found);
      if (mouse.moved || --wait <= 0 || (u && !fits(u))) {
        mouse.moved = false; wait = AGAIN; found = search(b.units);
        u = found === null ? null : b.units.find((q) => q.id === found);
      }
      const at = u && fits(u) ? screen(u.x, u.y, height(u) + tall(u)) : null;
      if (!at) { hide(); return; }
      const hp = Math.ceil(u.hp), key = `${u.id}|${hp}|${u.mh}`;
      if (key !== seen) {
        seen = key;
        el.style.setProperty('--c', `#${colors[u.team].getHexString()}`);
        num.textContent = `${hp} / ${Math.round(u.mh)}`;
        fill.style.transform = `scaleX(${Math.max(0, Math.min(1, u.hp / u.mh)).toFixed(3)})`;
      }
      el.style.transform = `translate(${Math.round(at[0] - 48)}px,${Math.round(at[1] - 30)}px)`;
      if (!shown) { shown = true; el.style.visibility = 'visible'; }
    },
    forget() { found = null; seen = ''; if (el) hide(); },
    dispose() {
      removeEventListener('pointermove', move); removeEventListener('pointerout', out); removeEventListener('resize', resize);
      el?.remove(); el = null; shown = false;
    },
  };
}

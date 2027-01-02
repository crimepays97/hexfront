// tug-hud-pc.js - the surface of a match of "Tauziehen" on a PC (tug-hud-pc.css): the same plates and sheet as the Classic.
// Only adds what the layout needs (the frame on top with pictures and names, the names on the tiles); every button stays the one of tug-hud.js.
import { UI } from './ui-scale.js';
import { cuSizes } from './classic-layout.js';
const ONE_ROW = 2560; // narrower windows stack the cards in two rows
const PC = '(hover:hover) and (pointer:fine) and (min-height:521px) and (min-width:900px)';

export function createTugPc(el, root, M, { own, foe, name, art, fit }) {
  const media = matchMedia(PC);
  const frame = document.createElement('div'); frame.className = 'tg-frame';
  frame.innerHTML = `<div class="tg-plate"></div><span class="tg-por me"></span><span class="tg-nm me"></span><span class="tg-nm foe"></span><span class="tg-por foe"></span>`;
  for (const p of frame.querySelectorAll('.tg-por')) p.innerHTML = art;
  fit(frame);
  frame.querySelector('.tg-nm.me').textContent = own;
  frame.querySelector('.tg-nm.foe').textContent = foe;
  root.prepend(frame);
  for (const b of root.querySelectorAll('[data-buy]')) {
    const label = document.createElement('span'); label.className = 'tg-name'; label.textContent = name(b.dataset.buy); b.append(label);
  }
  // tile columns of the two-row bar; in one row each card is a column
  let pairs = 0, singles = 0;
  for (const set of root.querySelectorAll('.tg-set')) { pairs += +set.style.getPropertyValue('--cols') || 0; singles += set.querySelectorAll('.tg-card').length; }
  const tiers = root.querySelectorAll('.tg-set').length;
  const house = root.querySelectorAll('.tg-house button').length, strikes = root.querySelectorAll('[data-blast]').length;
  const apply = () => {
    const on = media.matches;
    el.classList.toggle('cu-tug', on); document.body.classList.toggle('cu-tug', on);
    const one = on && innerWidth >= ONE_ROW;
    el.classList.toggle('cu-one', one);
    if (!on) { root.style.removeProperty('--cw'); return; }
    // times the size the player chose (ui-scale.js); larger only where there is room
    const base = one ? Math.max(1, Math.min(innerWidth / ONE_ROW, innerHeight / 975)) : Math.min(1.2, innerWidth / 1600, innerHeight / 590);
    const room = one ? Math.min(innerWidth / ONE_ROW, innerHeight / 975) : Math.min(innerWidth / 1600, innerHeight / 590);
    const z = Math.max(Math.min(1, UI.k) * base, Math.min(UI.k * base, room));
    const s = document.documentElement.style;
    s.setProperty('--cu-z', z.toFixed(3)); s.setProperty('--cu-cz', cuSizes(innerWidth, innerHeight, UI.k).cuz.toFixed(3));
    // width left for the tiles between the window of the unit and the two big buttons; a larger deck takes narrower tiles
    const cards = one ? singles + house + strikes : pairs + (house ? 1 : 0) + (strikes ? 1 : 0);
    const groups = tiers + (house ? 1 : 0) + (strikes ? 1 : 0);
    const free = innerWidth / z - (one ? 672 : 616) - groups * 35;
    root.style.setProperty('--cw', `${Math.min(82, Math.floor(free / cards) - 3)}px`);
  };
  apply(); addEventListener('resize', apply);
  return {
    dispose() { removeEventListener('resize', apply); el.classList.remove('cu-tug', 'cu-one'); document.body.classList.remove('cu-tug'); },
  };
}

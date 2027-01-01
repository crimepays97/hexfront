// tug-hud-pc.js - the surface of a match of "Tauziehen" on a PC (tug-hud-pc.css): the same plates and sheet as the Classic.
// Only adds what the layout needs (the frame on top with pictures and names, the names on the tiles); every button stays the one of tug-hud.js.
import { UI } from './ui-scale.js';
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
  let cols = 0;
  for (const s of root.querySelectorAll('.tg-set')) cols += +s.style.getPropertyValue('--cols') || 0;
  // the bar is drawn for 1600 px: 8 columns of 82 px; a larger deck takes narrower tiles
  if (cols > 8) root.style.setProperty('--cw', `${Math.floor(660 / cols)}px`);
  const apply = () => {
    const on = media.matches;
    el.classList.toggle('cu-tug', on); document.body.classList.toggle('cu-tug', on);
    const z = Math.min(1.6, innerWidth / 1600, innerHeight / 590); // times the size the player chose; the bar fills the width already, so larger only where there is room
    if (on) document.documentElement.style.setProperty('--cu-z', Math.max(Math.min(1, UI.k) * z, Math.min(UI.k * z, innerWidth / 1600, innerHeight / 590)).toFixed(3));
  };
  apply(); addEventListener('resize', apply);
  return {
    dispose() { removeEventListener('resize', apply); el.classList.remove('cu-tug'); document.body.classList.remove('cu-tug'); },
  };
}

// start-pc.js - the start screen on a PC: title, list on the left, account and music top right (styles: start-pc.css). Phones keep the bar of menu-bar.css.
import { dressWindow } from './start-pre.js';

export const PC_QUERY = '(hover:hover) and (pointer:fine) and (min-height:521px)';

const media = (d) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${d}</svg>`;
const RADIO = [
  ['.rd-b0', media('<path d="M6 5h2.4v14H6zM19 5v14L9 12z"/>'), 'Voriger Titel', 'Previous track'],
  ['.rd-p', media('<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/>'), 'Anhalten', 'Pause'],
  ['.rd-n', media('<path d="M15.6 5H18v14h-2.4zM5 5v14l10-7z"/>'), 'Nächster Titel', 'Next track'],
];

const PLAY = media('<path d="M7 4.500v15L19.500 12z"/>');

/** Moves the menu of start.js into the list on the left. Returns nothing on a phone. */
export function dressStart(el, lang) {
  if (!matchMedia(PC_QUERY).matches) return;
  el.classList.add('st-pc');
  const list = document.createElement('div'), main = document.createElement('div'), side = document.createElement('div');
  list.id = 'stLst'; main.className = 'st-main'; side.className = 'st-side2';
  main.append(...el.querySelectorAll('.mb-nav > .mb-t'));
  side.append(...el.querySelectorAll('.mb-fl > .mb-f'), ...el.querySelectorAll('.mb-fr > *'));
  list.append(el.querySelector('.mb-brand'), main, side);
  el.prepend(list); // first in the page: the keyboard starts at "find opponent"
  dressWindow(el, lang);
  // previous, pause, next beside the speaker: they press the buttons of the music panel (game.js), which loads after the menu
  const tools = document.getElementById('tools');
  if (!tools) return;
  const row = document.createElement('span');
  row.className = 'st-radio';
  for (const [sel, icon, de, en] of RADIO) {
    const b = document.createElement('button');
    b.type = 'button';
    b.title = lang === 'de' ? de : en;
    b.setAttribute('aria-label', b.title);
    b.innerHTML = icon;
    b.addEventListener('click', () => document.querySelector('#radio ' + sel)?.click());
    row.append(b);
  }
  tools.prepend(row);
  // the middle one shows what a click does: pause, or play while the music is stopped
  const mid = row.children[1], state = () => {
    const off = !!document.querySelector('#radio .rd-p')?.dataset.paused;
    mid.innerHTML = off ? PLAY : RADIO[1][1];
    mid.title = off ? (lang === 'de' ? 'Abspielen' : 'Play') : lang === 'de' ? RADIO[1][2] : RADIO[1][3];
    mid.setAttribute('aria-label', mid.title);
  };
  state();
  addEventListener('wf-radio', state);
  new MutationObserver((_, o) => { if (!el.isConnected) { o.disconnect(); removeEventListener('wf-radio', state); row.remove(); } }).observe(document.body, { childList: true });
}

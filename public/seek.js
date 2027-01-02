// seek.js - the window in the middle of the screen while an opponent is looked for, a friend is invited or a game against a bot is set up (Bene 02.01.2027): the menu fades out in 0.2 s, its slideshow
// runs on blurred behind the window (styles: waiting.css). Opened by start.js, kept up to date and closed by game.js. Esc or the button goes back to the menu.
import { onlineCount } from './online.js';
const T = {
  de: { match: 'Gegnersuche', invite: 'Freund einladen', ranked: 'Ranked', free: 'Unranked', wait: 'Warte auf deinen Gegner', link: 'Einladungslink', copy: 'Kopieren', copied: 'Kopiert ✓', cancel: 'Abbrechen', bot: 'Gegen Bot', set: 'Spiel wird vorbereitet', on1: 'Nur du bist gerade online', onN: (n) => `${n} Spieler online` },
  en: { match: 'Finding opponent', invite: 'Invite a friend', ranked: 'Ranked', free: 'Unranked', wait: 'Waiting for your opponent', link: 'Invite link', copy: 'Copy', copied: 'Copied ✓', cancel: 'Cancel', bot: 'Versus bot', set: 'Setting up the match', on1: 'Only you are online right now', onN: (n) => `${n} players online` },
};
const LEAST = 1500; // ms the window stays at least: the sound of the start is heard, and with an opponent at once (a bot, someone waiting) it does not only flash up
export const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** The other player is there (or the match runs already): the window has done its work. st: a state of the room (game-room.ts). */
export const foundIn = (st) => st.ph !== 'lobby' || st.seat === null || st.seat === undefined || st.names.every((n, i) => n || st.bots?.[i]);

/** menu: #start; o: { mode: 'match' | 'invite' | 'bot', ranked, level: shown strength of the bot, map: shown name or '', lang }.
 *  Returns { bot, onCancel, link(url), left(): ms it still has to stay, done() }. */
export function openSeek(menu, o) {
  const t = T[o.lang] || T.de, inv = o.mode === 'invite', bot = o.mode === 'bot', t0 = performance.now();
  const el = document.createElement('div');
  el.id = 'seek'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'skT');
  el.innerHTML = `<div class="sek-b"><div class="sek-r" aria-hidden="true"><i></i></div><h2 id="skT">${inv ? t.invite : bot ? t.bot : t.match}</h2><div class="sek-s"></div>` +
    (inv ? `<label class="sek-l" for="skUrl">${t.link}</label><div class="sek-i"><input id="skUrl" readonly spellcheck="false"><button type="button" class="sek-c" disabled>${t.copy}</button></div><div class="sek-w">${t.wait}</div>` : bot ? `<div class="sek-w">${t.set}</div>` : '<div class="sek-t" role="timer">0:00</div>') +
    `<div class="sek-o" hidden></div><button type="button" class="sek-x">${t.cancel}<kbd>Esc</kbd></button></div>`;
  el.querySelector('.sek-s').textContent = [inv ? '' : bot ? o.level : o.ranked ? t.ranked : t.free, o.map].filter(Boolean).join(' · '); // the name of a community map is text of a player
  const url = el.querySelector('#skUrl'), copy = el.querySelector('.sek-c'), time = el.querySelector('.sek-t'), on = el.querySelector('.sek-o');
  let gone = false, back = 0;
  const seek = {
    bot,
    left: () => Math.max(0, LEAST - (performance.now() - t0)),
    onCancel: () => location.assign(location.pathname + location.search),
    link(u) { if (url) { url.value = u; copy.disabled = false; } },
    done() { if (gone) return; gone = true; clearInterval(iv); removeEventListener('keydown', key, true); menu.remove(); el.remove(); },
  };
  const cancel = () => { if (gone) return; el.querySelector('.sek-x').disabled = true; seek.onCancel(); };
  const key = (e) => { // before every other key of the page: nothing behind the window hears a key
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); cancel(); return; }
    if (!el.contains(e.target)) e.stopImmediatePropagation();
    if (e.key === 'Tab') { const k = [...el.querySelectorAll('button:not(:disabled), input')], i = k.indexOf(document.activeElement); k[(i + (e.shiftKey ? -1 : 1) + k.length) % k.length].focus(); e.preventDefault(); }
  };
  const paint = () => { if (time) time.textContent = clock((performance.now() - t0) / 1000); if (bot) return; const n = onlineCount(); on.hidden = n === null; if (n !== null) on.textContent = n > 1 ? t.onN(n) : t.on1; };
  const iv = setInterval(paint, 250);
  el.querySelector('.sek-x').addEventListener('click', cancel);
  url?.addEventListener('focus', () => url.select());
  copy?.addEventListener('click', () => {
    const ok = () => { copy.textContent = t.copied; clearTimeout(back); back = setTimeout(() => { copy.textContent = t.copy; }, 1600); };
    const hand = () => window.prompt(t.link, url.value);
    if (navigator.clipboard) navigator.clipboard.writeText(url.value).then(ok, hand); else hand();
  });
  addEventListener('keydown', key, true);
  menu.classList.add('st-seek'); menu.inert = true; // the slideshow stays in it
  document.body.append(el);
  paint(); el.querySelector('.sek-x').focus({ preventScroll: true });
  return seek;
}

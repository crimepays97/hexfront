// start.js - Startbildschirm vor dem Spiel (nur ohne Einladungs-Hash; game.js boot() ruft window.HFStart()).
// Antwort: {mode:'match'} | {mode:'invite'} | {mode:'bot', level:'easy'|'medium'|'hard'|'veryhard'}. Nur Deutsch und Englisch.
import { skin, setSkin } from './skin.js';
const TEXT = {
  de: { pre: 'Winning Son Studios presents', find: 'Gegner suchen', findD: 'Zufälliger Spieler', inv: 'Einladungslink', invD: 'Link an Freunde schicken', bot: 'Gegen Bot', botD: 'Allein spielen und testen', easy: 'leicht', medium: 'mittel', hard: 'schwer', veryhard: 'sehr schwer', soon: 'bald', skin: 'Design', holo: 'Hologramm', desert: 'Wüste' },
  en: { pre: 'Winning Son Studios presents', find: 'Find opponent', findD: 'Random player', inv: 'Invite link', invD: 'Send a link to a friend', bot: 'Versus bot', botD: 'Play alone and test', easy: 'easy', medium: 'medium', hard: 'hard', veryhard: 'very hard', soon: 'soon', skin: 'Design', holo: 'Hologram', desert: 'Desert' },
};
const lang = () => {
  try { const v = localStorage.getItem('wf_lang'); if (v === 'de' || v === 'en') return v; } catch (e) {}
  return (navigator.language || '').toLowerCase().startsWith('de') ? 'de' : 'en';
};
const ICON = {
  find: '<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5 21 21M11 7v8M7 11h8"/>',
  inv: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  bot: '<rect x="5" y="8" width="14" height="11" rx="1"/><path d="M12 8V4M9 13h.01M15 13h.01M9 16h6M3 12v3M21 12v3"/>',
};
const svg = (k) => `<svg class="st-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square" aria-hidden="true">${ICON[k]}</svg>`;
const corners = '<i class="c c1"></i><i class="c c2"></i><i class="c c3"></i><i class="c c4"></i>';

window.HFStart = function () {
  // Automated browsers (webdriver) go straight to a new game, as before, unless the URL has ?start.
  if (navigator.webdriver && !/[?&]start\b/.test(location.search)) return Promise.resolve({ mode: 'invite' });
  const L = TEXT[lang()];
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.id = 'start';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', "No Man's Table");
    el.innerHTML =
      `<div class="st-h"><div class="st-pre">${L.pre}</div><h1 class="st-t">No Man's Table</h1></div>` +
      '<div class="st-g">' +
      `<button type="button" class="st-c" data-mode="match">${corners}${svg('find')}<span class="st-n">${L.find}</span><span class="st-d">${L.findD}</span></button>` +
      `<button type="button" class="st-c" data-mode="invite">${corners}${svg('inv')}<span class="st-n">${L.inv}</span><span class="st-d">${L.invD}</span></button>` +
      `<div class="st-c st-box">${corners}${svg('bot')}<span class="st-n">${L.bot}</span><span class="st-d">${L.botD}</span>` +
      `<div class="st-l"><button type="button" class="st-b" data-mode="bot" data-level="easy">${L.easy}</button>` +
      `<button type="button" class="st-b" data-mode="bot" data-level="medium">${L.medium}</button>` +
      `<button type="button" class="st-b" data-mode="bot" data-level="hard">${L.hard}</button>` +
      `<button type="button" class="st-b" data-mode="bot" data-level="veryhard">${L.veryhard}</button></div></div>` +
      `<div class="st-skin" role="group" aria-label="${L.skin}"><span class="st-sl">${L.skin}</span>` +
      `<button type="button" class="st-b" data-skin="holo">${L.holo}</button><button type="button" class="st-b" data-skin="desert">${L.desert}</button></div>` +
      '</div>';
    document.body.appendChild(el);
    const paintSkin = () => el.querySelectorAll('[data-skin]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.skin === skin())));
    paintSkin();
    const keys = () => [...el.querySelectorAll('button:not(:disabled)')];
    keys()[0].focus();
    const pick = (b) => {
      el.removeEventListener('keydown', onKey);
      el.remove();
      resolve({ mode: b.dataset.mode, level: b.dataset.level });
    };
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button:not(:disabled)');
      if (b && b.dataset.skin) { setSkin(b.dataset.skin); paintSkin(); }
      else if (b && b.dataset.mode) pick(b);
    });
    function onKey(e) {
      const k = keys();
      const i = k.indexOf(document.activeElement);
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { k[(i + 1) % k.length].focus(); e.preventDefault(); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { k[(i - 1 + k.length) % k.length].focus(); e.preventDefault(); }
      else if (e.key === 'Tab') { // keep focus inside
        k[(i + (e.shiftKey ? -1 : 1) + k.length) % k.length].focus(); e.preventDefault();
      } else if (e.key >= '1' && e.key <= '3' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const b = [k[0], k[1], k[2]][Number(e.key) - 1]; // 1 search, 2 invite, 3 bot (easy)
        if (b) pick(b);
      }
    }
    el.addEventListener('keydown', onKey);
  });
};

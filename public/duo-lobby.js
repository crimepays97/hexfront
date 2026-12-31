// duo-lobby.js - the lobby of a match two against two (V586): two teams side by side, two places each. Whoever sits here can take another free place,
// fill a free place with a bot, share the invite link and say ready. Only the DOM; the connection lives in game.js, the rules of the places in src/game-room.ts.
import { zoomStyle } from './avatars.js';
const LEVELS = ['easy', 'medium', 'hard', 'veryhard'];
const T = {
  de: { title: '2 gegen 2', mine: 'Dein Team', theirs: 'Gegner', you: 'Du', free: 'Freier Platz', move: 'Hierher wechseln', add: 'Bot dazu', out: 'Entfernen', left: 'Links in der Basis', right: 'Rechts in der Basis',
    bot: 'Bot', ready: 'Bereit', wait: 'noch nicht bereit', off: 'getrennt', go: 'Bereit', gone: 'Bereit ✓', need: (n) => `Noch ${n} ${n === 1 ? 'Platz' : 'Plätze'} frei: Link schicken oder mit einem Bot füllen.`, all: 'Es geht los, sobald alle bereit sind.',
    link: 'Einladungslink', copy: 'Kopieren', copied: 'Kopiert ✓', menu: 'Hauptmenü', easy: 'Leicht', medium: 'Mittel', hard: 'Schwer', veryhard: 'Sehr schwer' },
  en: { title: '2 vs 2', mine: 'Your team', theirs: 'Enemies', you: 'You', free: 'Free place', move: 'Move here', add: 'Add bot', out: 'Remove', left: 'Left in the base', right: 'Right in the base',
    bot: 'Bot', ready: 'Ready', wait: 'not ready yet', off: 'disconnected', go: 'Ready', gone: 'Ready ✓', need: (n) => `${n} ${n === 1 ? 'place' : 'places'} still free: send the link or add a bot.`, all: 'The match starts once everybody is ready.',
    link: 'Invite link', copy: 'Copy', copied: 'Copied ✓', menu: 'Main menu', easy: 'Easy', medium: 'Medium', hard: 'Hard', veryhard: 'Very hard' },
};
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

let el = null, key = '', cur = null, copied = 0, level = 'medium';

/** The places in the order they are shown: the own side first, on each side the left half of the base first. */
export const lobbyOrder = (me) => { const s = me & 1; return [[s, s + 2], [1 - s, 3 - s]]; };
/** A place nobody holds: empty, or its player has left. */
export const freePlace = (m, i) => !m.names[i] || (!m.bots[i] && !m.online[i]);

function place(m, t, i) {
  const half = i < 2 ? t.left : t.right;
  if (freePlace(m, i)) return `<div class="dl-p free"><div class="wx-av"><span>+</span></div><div class="dl-m"><b>${t.free}</b><small>${half}</small></div><div class="dl-a"><button type="button" class="wx-bt wx-q" data-seat="${i}">${t.move}</button>`
    + `<span class="dl-b"><select data-level aria-label="${t.bot}">${LEVELS.map((l) => `<option value="${l}"${l === level ? ' selected' : ''}>${t[l]}</option>`).join('')}</select><button type="button" class="wx-bt wx-q" data-bot="${i}">${t.add}</button></span></div></div>`;
  const av = m.avatars?.[i], me = i === m.me, bot = m.bots[i], ready = bot || m.ready[i];
  return `<div class="dl-p${me ? ' me' : ''}"><div class="wx-av">${av ? `<img src="${esc(av)}" alt="" style="${zoomStyle(av, true)}">` : `<span>${esc([...m.names[i]][0].toUpperCase())}</span>`}</div><div class="dl-m"><b>${esc(m.names[i])}</b><small>${half}${me ? ' · ' + t.you : ''}</small></div>`
    + `<div class="dl-a"><span class="dl-r${ready ? ' on' : ''}">${ready ? '✓ ' + t.ready : t.wait}</span>${bot ? `<button type="button" class="wx-bt wx-q" data-unbot="${i}">${t.out}</button>` : ''}</div></div>`;
}

/** m: { show, lang, me, names, bots, online, ready, avatars, url, own, foe, onReady, onBot(seat, level), onUnbot(seat), onSeat(to), onCopy, onMenu } */
export function duoUpdate(m) {
  cur = m;
  if (!m.show) { if (el) { el.remove(); el = null; key = ''; } return; }
  const t = T[m.lang] || T.de;
  if (!el) {
    el = document.createElement('div'); el.id = 'duolobby'; el.className = 'wx'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', t.title);
    document.body.appendChild(el);
    el.addEventListener('change', (e) => { if (e.target.matches('[data-level]')) level = e.target.value; });
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.seat) cur.onSeat(Number(b.dataset.seat));
      else if (b.dataset.bot) { const s = b.parentElement.querySelector('select'); level = s.value; cur.onBot(Number(b.dataset.bot), level); }
      else if (b.dataset.unbot) cur.onUnbot(Number(b.dataset.unbot));
      else if (b.id === 'dlGo') cur.onReady();
      else if (b.id === 'dlMenu') cur.onMenu();
      else if (b.id === 'dlCopy') { cur.onCopy(); copied = performance.now() + 1500; b.textContent = (T[cur.lang] || T.de).copied; setTimeout(() => { key = ''; if (el) duoUpdate(cur); }, 1600); }
    });
  }
  const k = JSON.stringify([m.lang, m.me, m.names, m.bots, m.online, m.ready, m.avatars, m.url, m.own, m.foe]);
  if (k === key) return;
  if (key && document.activeElement?.matches?.('#duolobby select')) return; // an open list must not be redrawn under the pointer
  key = k;
  const [mine, foes] = lobbyOrder(m.me), open = [0, 1, 2, 3].filter((i) => freePlace(m, i)).length, ok = !!m.ready[m.me];
  const team = (list, name, col) => `<section style="--tc:${col}"><h3>${name}</h3>${list.map((i) => place(m, t, i)).join('')}</section>`;
  el.innerHTML = `<div class="wx-b dl"><div class="wx-t">${t.title}</div><div class="dl-t">${team(mine, t.mine, m.own)}<div class="wx-vs">VS</div>${team(foes, t.theirs, m.foe)}</div>`
    + `<label class="wx-l" for="dlUrl">${t.link}</label><div class="wx-inv"><input id="dlUrl" readonly spellcheck="false" value="${esc(m.url)}"><button type="button" id="dlCopy" class="wx-bt">${performance.now() < copied ? t.copied : t.copy}</button></div>`
    + `<div class="wx-s" role="status">${open ? t.need(open) : t.all}</div><div class="dl-f"><button type="button" id="dlMenu" class="wx-bt wx-q">${t.menu}</button><button type="button" id="dlGo" class="wx-bt wx-pr"${open || ok ? ' disabled' : ''}>${ok ? t.gone : t.go}</button></div></div>`;
}

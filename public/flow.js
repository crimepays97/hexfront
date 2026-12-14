// flow.js - Bildschirme vor und nach dem Match: Bereit-Bildschirm (links ich, rechts Gegner) und das Fenster "Spiel schon zu Ende".
// Die Logik (Server-Nachrichten, Replay) liegt in game.js; hier steht nur das DOM. Nur Deutsch und Englisch.
const T = {
  de: { ready: 'Bereit', wait: 'Warte auf', youReady: 'Du bist bereit', foeReady: 'ist bereit', foeNot: 'noch nicht bereit', foeOff: 'ist nicht mehr da', vs: 'VS', head: 'Gegner gefunden', you: 'Du', endT: 'Das Spiel ist schon zu Ende', endS: 'Dieses Match wurde bereits gespielt.', menu: 'Zurück zum Hauptmenü', replay: 'Replay ansehen', replayDone: 'Replay zu Ende', replayHud: 'Replay', win: 'Sieger', spiel: 'Spieler' },
  en: { ready: 'Ready', wait: 'Waiting for', youReady: 'You are ready', foeReady: 'is ready', foeNot: 'not ready yet', foeOff: 'has left', vs: 'VS', head: 'Opponent found', you: 'You', endT: 'This game is already over', endS: 'This match has already been played.', menu: 'Back to main menu', replay: 'Watch replay', replayDone: 'Replay finished', replayHud: 'Replay', win: 'Winner', spiel: 'Player' },
};
const $ = (id) => document.getElementById(id);
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const initial = (n) => esc((n || '?').trim().charAt(0).toUpperCase() || '?');

let vsEl = null, endEl = null, vsKey = '', hud = null;

function side(cls, name, avatar, ready, label) {
  const pic = avatar ? `<img src="${esc(avatar)}" alt="">` : `<span>${initial(name)}</span>`;
  return `<div class="vs-s ${cls}${ready ? ' rdy' : ''}"><div class="vs-av">${pic}</div><div class="vs-n">${esc(name) || esc(label)}</div><div class="vs-st">${esc(ready.text || '')}</div></div>`;
}

/** m: { show, lang, meName, foeName, meAvatar, foeAvatar, meReady, foeReady, foeOnline, onReady } - sichtbar nur mit show. */
export function vsUpdate(m) {
  if (!m.show) { if (vsEl) { vsEl.remove(); vsEl = null; vsKey = ''; } return; }
  const t = T[m.lang] || T.de;
  const key = [m.lang, m.meName, m.foeName, m.meAvatar, m.foeAvatar, m.meReady, m.foeReady, m.foeOnline].join('|');
  if (!vsEl) {
    vsEl = document.createElement('div');
    vsEl.id = 'vs';
    vsEl.setAttribute('role', 'dialog');
    vsEl.setAttribute('aria-modal', 'true');
    document.body.appendChild(vsEl);
    vsEl.addEventListener('click', (e) => { if (e.target.closest('#vsGo') && !e.target.closest('#vsGo').disabled) m.onReady(); });
    vsKey = '';
  }
  vsEl.__ready = m.onReady;
  if (key === vsKey) return;
  vsKey = key;
  const foeText = !m.foeOnline ? t.foeOff : m.foeReady ? t.foeReady : t.foeNot;
  const meText = m.meReady ? t.youReady : '';
  const mk = (cls, name, av, rdy, text, label) => {
    const pic = av ? `<img src="${esc(av)}" alt="">` : `<span>${initial(name)}</span>`;
    return `<div class="vs-s ${cls}${rdy ? ' rdy' : ''}"><div class="vs-av">${pic}</div><div class="vs-n">${esc(name) || esc(label)}</div><div class="vs-st">${esc(text)}</div></div>`;
  };
  vsEl.innerHTML =
    `<div class="vs-h">${t.head}</div><div class="vs-row">` +
    mk('me', m.meName, m.meAvatar, m.meReady, meText, t.you) +
    `<div class="vs-x">${t.vs}</div>` +
    mk('foe', m.foeName, m.foeAvatar, m.foeReady, foeText, t.spiel) +
    `</div><button type="button" id="vsGo" class="vs-go"${m.meReady ? ' disabled' : ''}>${m.meReady ? `${t.wait} ${esc(m.foeName) || t.spiel} …` : t.ready}</button>`;
  const go = $('vsGo');
  if (go && !m.meReady) go.focus();
}

/** Fenster fuer eine alte Adresse eines beendeten Spiels (und nach dem Replay). */
export function endedShow({ lang, replayDone, winner, onMenu, onReplay }) {
  const t = T[lang] || T.de;
  if (!endEl) { endEl = document.createElement('div'); endEl.id = 'ended'; endEl.setAttribute('role', 'dialog'); endEl.setAttribute('aria-modal', 'true'); document.body.appendChild(endEl); }
  endEl.innerHTML = `<div class="en-b"><div class="en-t">${replayDone ? t.replayDone : t.endT}</div><div class="en-s">${replayDone ? (winner ? `${t.win}: ${esc(winner)}` : '') : t.endS}</div><div class="en-r"><button type="button" class="en-bt" id="enMenu">${t.menu}</button><button type="button" class="en-bt en-pr" id="enRep">${t.replay}</button></div></div>`;
  $('enMenu').onclick = onMenu;
  $('enRep').onclick = () => { endedHide(); onReplay(); };
  $('enRep').focus();
}
export function endedHide() { if (endEl) { endEl.remove(); endEl = null; } }
export const endedOpen = () => !!endEl;

/** Kleine Anzeige oben waehrend des Replays. */
export function replayHud(on, lang, onMenu) {
  const t = T[lang] || T.de;
  if (!on) { if (hud) { hud.remove(); hud = null; } return; }
  if (hud) return;
  hud = document.createElement('div');
  hud.id = 'replayhud';
  hud.innerHTML = `<b>${t.replayHud}</b><button type="button">${t.menu}</button>`;
  hud.querySelector('button').onclick = onMenu;
  document.body.appendChild(hud);
}

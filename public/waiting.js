// waiting.js - Eintritts-Fenster in der Mitte des Bildschirms (ersetzt das alte Tablet unten rechts, 14.12.2026):
//   gateUpdate  - Namensabfrage fuer Mitspieler, die ueber einen Einladungslink kommen und noch keinen Namen haben
//   waitUpdate  - "Warte auf Mitspieler" mit Einladungslink und Kopieren-Knopf (du sitzt, der zweite Platz ist frei)
//   spectUpdate - schmale Leiste oben fuer Zuschauer (wer spielt, wer gewonnen hat) mit Hauptmenue
// Die Logik (Verbinden, Kopieren) liegt in game.js; hier steht nur das DOM. Optik wie flow.js/flow.css. Nur Deutsch und Englisch.
import { onlineCount } from './online.js';
import { zoomStyle } from './avatars.js';
const T = {
  de: { gateT: 'Wie heißt du?', gateS: 'Der Name steht im Spiel und in der Statistik.', name: 'Name', go: 'Los geht’s', waitT: 'Warte auf Mitspieler', you: 'Du', foe: 'Gegner', foeWait: 'wartet …', link: 'Einladungslink', copy: 'Kopieren', copied: 'Kopiert ✓', hint: 'Schick den Link deinem Mitspieler – er sitzt dann dir gegenüber.', menu: 'Hauptmenü', cancel: 'Suche abbrechen · Hauptmenü', watch: (a, b) => `Zuschauer · ${a} gegen ${b}`, over: (w) => `Spiel vorbei · ${w} hat gewonnen`, over0: 'Spiel vorbei', on1: 'Nur du bist gerade online', onN: (n) => `${n} Spieler online` },
  en: { gateT: 'What is your name?', gateS: 'Your name shows in the game and in the statistics.', name: 'Name', go: 'Start', waitT: 'Waiting for opponent', you: 'You', foe: 'Enemy', foeWait: 'waiting …', link: 'Invite link', copy: 'Copy', copied: 'Copied ✓', hint: 'Send the link to your opponent – they take the seat opposite you.', menu: 'Main menu', cancel: 'Cancel search · main menu', watch: (a, b) => `Spectating · ${a} vs ${b}`, over: (w) => `Game over · ${w} won`, over0: 'Game over', on1: 'Only you are online right now', onN: (n) => `${n} players online` },
};
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const initial = (n) => esc((n || '?').trim().charAt(0).toUpperCase() || '?');

let gateEl = null, waitEl = null, spectEl = null, waitKey = '', spectKey = '', copiedUntil = 0, shownSince = 0;

/** m: { show, lang, onDone(name), onMenu } */
export function gateUpdate(m) {
  if (!m.show) { if (gateEl) { gateEl.remove(); gateEl = null; } return; }
  if (gateEl) return;
  const t = T[m.lang] || T.de;
  gateEl = document.createElement('div');
  gateEl.id = 'wgate'; gateEl.className = 'wx'; gateEl.setAttribute('role', 'dialog'); gateEl.setAttribute('aria-modal', 'true');
  gateEl.innerHTML = `<div class="wx-b"><div class="wx-t">${t.gateT}</div><div class="wx-s">${t.gateS}</div><input id="wgName" maxlength="24" autocomplete="nickname" placeholder="${t.name}" aria-label="${t.name}"><button type="button" id="wgGo" class="wx-bt wx-pr">${t.go}</button><button type="button" id="wgMenu" class="wx-bt wx-q">${t.menu}</button></div>`;
  document.body.appendChild(gateEl);
  const inp = gateEl.querySelector('#wgName');
  const done = () => { const n = inp.value.trim().slice(0, 24); if (!n) { inp.focus(); return; } m.onDone(n); };
  gateEl.querySelector('#wgGo').onclick = done;
  gateEl.querySelector('#wgMenu').onclick = m.onMenu;
  inp.onkeydown = (e) => { if (e.key === 'Enter') done(); };
  inp.focus();
}

/** m: { show, lang, meName, meAvatar, url, pic, onCopy, onMenu } - erscheint erst nach 0,7 s, damit ein Bot-Spiel nicht kurz aufblitzt. pic: das Bild der gewaehlten Karte
 *  liegt deckend dahinter (Bene 01.01.2027: auf Citadel stand hier die Sandwelt), dann sofort. */
export function waitUpdate(m) {
  if (!m.show) { if (waitEl) { waitEl.remove(); waitEl = null; waitKey = ''; } shownSince = 0; return; }
  const now = performance.now();
  if (!shownSince) shownSince = now;
  if (!waitEl && !m.pic && now - shownSince < 700) return;
  const t = T[m.lang] || T.de;
  if (!waitEl) {
    waitEl = document.createElement('div');
    waitEl.id = 'wwait'; waitEl.className = 'wx'; waitEl.setAttribute('role', 'dialog'); waitEl.setAttribute('aria-modal', 'true');
    document.body.appendChild(waitEl);
    waitEl.addEventListener('click', (e) => {
      if (e.target.closest('#wwMenu')) { m.onMenu(); return; }
      if (!e.target.closest('#wwCopy')) return;
      m.onCopy();
      copiedUntil = performance.now() + 1500;
      const b = waitEl.querySelector('#wwCopy'); b.textContent = (T[m.lang] || T.de).copied;
      setTimeout(() => { if (waitEl && performance.now() >= copiedUntil) waitEl.querySelector('#wwCopy').textContent = (T[m.lang] || T.de).copy; }, 1600);
    });
    waitKey = '';
  }
  if ((waitEl.dataset.pic ?? '') !== (m.pic || '')) { waitEl.dataset.pic = m.pic || ''; waitEl.classList.toggle('map', !!m.pic); waitEl.style.setProperty('--wx-pic', m.pic ? `url("${m.pic}")` : 'none'); }
  const key = [m.lang, m.meName, m.meAvatar, m.url].join('|');
  const on = waitEl.querySelector('#wwOn'), n = onlineCount();
  if (on) { on.hidden = n === null; if (n !== null) on.textContent = n > 1 ? t.onN(n) : t.on1; }
  if (key === waitKey) return;
  waitKey = key;
  const pic = m.meAvatar ? `<img src="${esc(m.meAvatar)}" alt="" style="${zoomStyle(m.meAvatar, true)}">` : `<span>${initial(m.meName)}</span>`;
  waitEl.innerHTML =
    `<div class="wx-b wide"><div class="wx-h">${t.waitT}</div><div class="wx-row">` +
    `<div class="wx-s2 me"><div class="wx-av">${pic}</div><div class="wx-n">${esc(m.meName) || t.you}</div><div class="wx-st">${t.you}</div></div>` +
    `<div class="wx-vs">VS</div>` +
    `<div class="wx-s2 foe"><div class="wx-av"><span>?</span></div><div class="wx-n">${t.foe}</div><div class="wx-st wait">${t.foeWait}</div></div></div>` +
    `<label class="wx-l" for="wwUrl">${t.link}</label><div class="wx-inv"><input id="wwUrl" readonly spellcheck="false" value="${esc(m.url)}"><button type="button" id="wwCopy" class="wx-bt wx-pr">${t.copy}</button></div>` +
    `<div class="wx-s">${t.hint}</div><div class="wx-on" id="wwOn" hidden></div><button type="button" id="wwMenu" class="wx-bt wx-q">${t.cancel}</button></div>`;
  waitEl.querySelector('#wwUrl').addEventListener('focus', (e) => e.target.select());
  const on2 = waitEl.querySelector('#wwOn');
  if (n !== null) { on2.hidden = false; on2.textContent = n > 1 ? t.onN(n) : t.on1; }
}

/** m: { show, lang, names:[a,b], over, winnerName, onMenu } */
export function spectUpdate(m) {
  if (!m.show) { if (spectEl) { spectEl.remove(); spectEl = null; spectKey = ''; } return; }
  const t = T[m.lang] || T.de;
  const key = [m.lang, m.names[0], m.names[1], m.over, m.winnerName].join('|');
  if (!spectEl) {
    spectEl = document.createElement('div'); spectEl.id = 'wspect';
    document.body.appendChild(spectEl);
    spectEl.addEventListener('click', (e) => { if (e.target.closest('button')) m.onMenu(); });
  }
  if (key === spectKey) return;
  spectKey = key;
  const a = m.names[0] || t.you, b = m.names[1] || t.foe;
  const text = m.over ? (m.winnerName ? t.over(m.winnerName) : t.over0) : t.watch(a, b);
  spectEl.innerHTML = `<b>${esc(text)}</b><button type="button">${t.menu}</button>`;
}

// flow.js - Bildschirme vor und nach dem Match: Bereit-Bildschirm (links ich, rechts Gegner) und das Fenster "Spiel schon zu Ende".
// Die Logik (Server-Nachrichten, Replay) liegt in game.js; hier steht nur das DOM. Nur Deutsch und Englisch.
import { zoomStyle } from './avatars.js';
const T = {
  de: { ready: 'Bereit', wait: 'Warte auf', youReady: 'Du bist bereit', foeReady: 'ist bereit', foeNot: 'noch nicht bereit', foeOff: 'ist nicht mehr da', vs: 'VS', head: 'Gegner gefunden', tag: 'BEREIT', you: 'Du', endT: 'Das Spiel ist schon zu Ende', endS: 'Dieses Match wurde bereits gespielt.', menu: 'Zurück zum Hauptmenü', replay: 'Replay ansehen', replayDone: 'Replay zu Ende', replayHud: 'Replay', win: 'Sieger', spiel: 'Spieler' },
  en: { ready: 'Ready', wait: 'Waiting for', youReady: 'You are ready', foeReady: 'is ready', foeNot: 'not ready yet', foeOff: 'has left', vs: 'VS', head: 'Opponent found', tag: 'READY', you: 'You', endT: 'This game is already over', endS: 'This match has already been played.', menu: 'Back to main menu', replay: 'Watch replay', replayDone: 'Replay finished', replayHud: 'Replay', win: 'Winner', spiel: 'Player' },
};
const $ = (id) => document.getElementById(id);
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const initial = (n) => esc((n || '?').trim().charAt(0).toUpperCase() || '?');

let vsEl = null, endEl = null, vsKey = '', hud = null;
const LAUNCH_MS = 4000; // upper limit for the "both accepted" animation (flow.css, vs-clash / vs-flash, about 1.4 s; a busy browser may start it late)

function side(cls, name, avatar, ready, label) {
  const pic = avatar ? `<img src="${esc(avatar)}" alt="" style="${zoomStyle(avatar, true)}">` : `<span>${initial(name)}</span>`;
  return `<div class="vs-s ${cls}${ready ? ' rdy' : ''}"><div class="vs-av">${pic}</div><div class="vs-n">${esc(name) || esc(label)}</div><div class="vs-st">${esc(ready.text || '')}</div></div>`;
}

/** m: { show, lang, meName, foeName, meAvatar, foeAvatar, meReady, foeReady, foeOnline, onReady } - sichtbar nur mit show.
 *  The cards are built once per pair of players; a change of readiness only switches classes and texts, so the entrance animation does not restart
 *  and the "accepted" animations (ring, stamp, both-ready launch, Ben 19.12.2026) play exactly once. */
export function vsUpdate(m) {
  if (!m.show) {
    if (!vsEl) return;
    // the match starts: when this player has accepted (the opponent has, too), the launch animation plays out first, then the screen goes
    if ((vsEl.__clicked || vsEl.classList.contains('both')) && !vsEl.classList.contains('foe-left')) {
      vsEl.classList.add('both');
      vsEl.querySelectorAll('.vs-s').forEach((c) => c.classList.add('rdy'));
      if (!vsEl.__leave) { // gone when the flash has played (a busy browser may start the animation late), at the latest after LAUNCH_MS
        const el = vsEl, gone = () => { el.remove(); if (vsEl === el) { vsEl = null; vsKey = ''; } };
        // the flash fades out (class leaving) while the screen behind it (the faction pick) fades in: the pick stays hidden until then (Bene 22.12.2026)
        const done = () => { if (el.__out) return; clearTimeout(el.__leave); el.__out = setTimeout(gone, 560); el.classList.add('leaving'); };
        el.__leave = setTimeout(done, LAUNCH_MS);
        el.querySelector('.vs-flash')?.addEventListener('animationend', () => setTimeout(done, 120), { once: true });
      }
      return;
    }
    vsEl.remove(); vsEl = null; vsKey = ''; return;
  }
  const t = T[m.lang] || T.de;
  const key = [m.lang, m.meName, m.foeName, m.meAvatar, m.foeAvatar].join('|');
  if (vsEl && vsEl.__leave) { clearTimeout(vsEl.__leave); vsEl.remove(); vsEl = null; vsKey = ''; } // a new pairing while the old screen was still leaving
  if (!vsEl) {
    vsEl = document.createElement('div');
    vsEl.id = 'vs';
    vsEl.setAttribute('role', 'dialog');
    vsEl.setAttribute('aria-modal', 'true');
    document.body.appendChild(vsEl);
    const el = vsEl; // the light flash that carries over into the faction pick begins: its sound (Bene 23.12.2026)
    el.addEventListener('animationstart', (e) => { if (e.animationName === 'vs-flash') el.__flash?.(); });
    vsEl.addEventListener('click', (e) => { const g = e.target.closest('#vsGo'); if (g && !g.disabled) { vsEl.__clicked = true; vsEl.__ready(); } });
    vsKey = '';
  }
  vsEl.__ready = m.onReady;
  vsEl.__flash = m.onFlash;
  if (key !== vsKey) {
    vsKey = key;
    const mk = (cls, name, av, label) => {
      const pic = av ? `<img src="${esc(av)}" alt="" style="${zoomStyle(av, true)}">` : `<span>${initial(name)}</span>`;
      return `<div class="vs-s ${cls}"><i class="vs-edge"></i><div class="vs-av"><svg class="vs-ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47" pathLength="100"/></svg>${pic}</div>` +
        `<div class="vs-n">${esc(name) || esc(label)}</div><div class="vs-st"></div><div class="vs-tag" aria-hidden="true">${esc(t.tag)}</div></div>`;
    };
    vsEl.innerHTML =
      `<i class="vs-sweep"></i><i class="vs-flash"></i><div class="vs-h">${t.head}</div><div class="vs-row">` +
      mk('me', m.meName, m.meAvatar, t.you) +
      `<div class="vs-x"><span>${t.vs}</span><i class="vs-shock"></i><i class="vs-shock b"></i></div>` +
      mk('foe', m.foeName, m.foeAvatar, t.spiel) +
      `</div><button type="button" id="vsGo" class="vs-go"></button>`;
  }
  const setSide = (cls, ready, text) => { const e = vsEl.querySelector('.vs-s.' + cls); e.classList.toggle('rdy', !!ready); e.querySelector('.vs-st').textContent = text; };
  setSide('me', m.meReady, m.meReady ? t.youReady : '');
  setSide('foe', m.foeReady, !m.foeOnline ? t.foeOff : m.foeReady ? t.foeReady : t.foeNot);
  vsEl.querySelector('.vs-s.foe').classList.toggle('off', !m.foeOnline);
  const was = vsEl.classList.contains('both');
  vsEl.classList.toggle('both', !!(m.meReady && m.foeReady));
  if (!was && vsEl.classList.contains('both') && globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) vsEl.__flash?.(); // no animations: no flash to wait for
  vsEl.classList.toggle('foe-left', !m.foeOnline);
  const go = $('vsGo');
  go.disabled = !!m.meReady;
  go.textContent = m.meReady ? `${t.wait} ${m.foeName || t.spiel} …` : t.ready;
  if (!m.meReady && document.activeElement !== go) go.focus();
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

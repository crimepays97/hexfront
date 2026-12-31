// tug-over-ui.js - "Tauziehen", new rules: four numbers and the note about saving on the end screen of the hud (.tg-screen.tg-end).
import { tugSummary } from './tug.js';
import { api, span } from './tug-stats-ui.js';

const W = {
  de: { time: 'so lange ging es', kills: 'Gegner besiegt', lost: 'eigene Truppen verloren', house: 'dein Haus am Ende', sec: (s) => `${s} Sekunden`,
    saved: 'Diese Partie wird gespeichert, andere Angemeldete können gegen deinen Geist spielen.', hidden: 'Deine Partien werden anderen nicht gezeigt.', hide: 'Nicht zeigen', fail: 'Das hat nicht geklappt.' },
  en: { time: 'match length', kills: 'enemies defeated', lost: 'own troops lost', house: 'your house at the end', sec: (s) => `${s} seconds`,
    saved: 'This match is saved, other signed-in players can play against your ghost.', hidden: 'Your matches are not shown to others.', hide: 'Do not show', fail: 'That did not work.' },
};

/** The four numbers of the match as seen from `team`: [value, label]. */
export function overNumbers(b, team, l) {
  const t = W[l], secs = Math.floor(b.tick / 60), house = b.units.find((u) => u.id === b.tug.hq[team]);
  return [[secs < 60 ? t.sec(secs) : span(secs, l), t.time], [tugSummary(b, team).kills.toLocaleString(l), t.kills],
    [tugSummary(b, 1 - team).kills.toLocaleString(l), t.lost], [`${Math.max(0, Math.ceil((100 * house.hp) / house.mh))} %`, t.house]];
}

/** Called every frame: adds the numbers once the end screen is up. The note only for a signed-in player (the others get 401). */
export function overFrame(el, M, team, l) {
  const screen = el.querySelector('.tg-screen.tg-end');
  if (!screen || screen.hidden || screen.querySelector('.tm-over') || !screen.querySelector('[data-hud="menu"]')) return;
  const t = W[l], box = screen.querySelector('.tg-box');
  const tiles = document.createElement('div'); tiles.className = 'tm-over';
  tiles.innerHTML = overNumbers(M.b, team, l).map(([v, label]) => `<div class="tm-tile"><b>${v}</b><small>${label}</small></div>`).join('');
  box.querySelector('.tg-recap').before(tiles);
  screen.classList.add('tm-on');
  if (M.ghost) return; // a ghost match is counted nowhere and never saved
  api('/api/tug/optout').then(({ hidden }) => {
    if (!tiles.isConnected) return;
    const note = document.createElement('div'); note.className = 'tm-note'; note.innerHTML = '<span role="status"></span>';
    const text = note.firstChild; text.textContent = hidden ? t.hidden : t.saved;
    if (!hidden) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = t.hide; note.append(b);
      b.addEventListener('click', () => api('/api/tug/optout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"hidden":true}' })
        .then(() => { text.textContent = t.hidden; b.remove(); }, () => { text.textContent = t.fail; }));
    }
    box.append(note);
  }, () => {});
}

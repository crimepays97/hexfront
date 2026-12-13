// tablet-head.js - Kopf des Tablets: nur noch der Toast #msg (von game.js geschrieben, nach ca. 3 s geleert).
// Echtzeit-Umbau: Namen, Einheiten, Tick-Leiste und Status liegen in der Konsole (console.js, Texte console-view.js). statusOf() entfaellt; T (alte Rundentexte) bleibt nur, weil test/army-status.test.ts sie liest.
export const T = {
  de: { workers: 'Arbeiter', round: (r) => `RUNDE ${r}`, lobby: 'wartet auf Mitspieler', placing: 'Gegner stellt auf', oppReady: 'Gegner ist bereit', meReady: 'du bist bereit', fight: 'Kampf läuft', wait: 'warte auf Ergebnis', offline: '⚠ Gegner ist offline', spect: 'Zuschauer', won: 'du hast gewonnen', lost: 'du hast verloren', over: 'Spiel vorbei', you: 'Du', foe: 'Gegner' },
  en: { workers: 'Workers', round: (r) => `ROUND ${r}`, lobby: 'waiting for opponent', placing: 'Opponent deploys', oppReady: 'Opponent is ready', meReady: 'you are ready', fight: 'Battle running', wait: 'waiting for result', offline: '⚠ Opponent is offline', spect: 'Spectating', won: 'you won', lost: 'you lost', over: 'Game over', you: 'You', foe: 'Enemy' },
};

export default {
  id: 'head',
  mount() {
    // not inside the tablet: that is hidden during the match, and with it every hint ("not enough money", "at most 80 units")
    const el = document.createElement('div'); el.id = 'msg'; el.setAttribute('role', 'status');
    (document.getElementById('hud') || document.body).append(el);
  },
  update() {}, // only the toast #msg stays here (game.js writes it)
};

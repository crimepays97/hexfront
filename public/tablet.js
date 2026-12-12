// tablet.js - Geruest der Tablet-Oberflaeche. Regionen tragen data-region in index.html:
// tablet, head (#thead), tabs (#dock), content (#tbody), foot (#tfoot), tools (#tools).
// Jeder Bildschirm liegt in einer eigenen Datei tablet-<name>.js und hat mount() (einmal, baut DOM mit den
// festen Ids) und update(m) (bei jeder Aenderung des Modells m, das game.js in ui() baut).
// Den Fuss (die vier Tasten und die Geldanzeige als Rueckfall fuer den Modus flat) baut dieses Modul selbst.
import head from './tablet-head.js';
import lobby from './tablet-lobby.js';
import battle from './tablet-battle.js';
import context from './tablet-context.js';
import system from './tablet-system.js';
export const screens = { head, lobby, battle, context, system };
export const region = (name) => document.querySelector('[data-region="' + name + '"]');
globalThis.__tabletScreens = screens;

const T = {
  de: { ready: 'Bereit', readyOn: 'Bereit ✓', speed: 'Tempo', undo: 'Rückgängig', newGame: 'Neues Spiel', money: 'Geld' },
  en: { ready: 'Ready', readyOn: 'Ready ✓', speed: 'Speed', undo: 'Undo', newGame: 'New game', money: 'Money' },
  zh: { ready: '准备', readyOn: '已准备 ✓', speed: '速度', undo: '撤销', newGame: '新游戏', money: '资金' },
};

// Die Tasten sind im Modus wide unsichtbare Zwillinge der 3D-Tasten (per Tastatur erreichbar), im Modus flat die echten Tasten.
const foot = {
  mount() {
    const f = document.getElementById('tfoot');
    f.innerHTML = '<div id="moneyRow"><canvas id="moneyCv" width="150" height="36"></canvas><span id="moneyLbl"></span></div>' +
      '<div id="keys"><button id="undo" class="key" data-key="undo" disabled></button><button id="nw" class="key" data-key="new" disabled></button>' +
      '<button id="spdKey" class="key" data-key="speed" disabled></button><button id="go" class="key" data-key="ready" disabled></button></div>';
  },
  update(m) {
    const t = T[m.lang] || T.de, k = m.keys;
    const set = (id, text, state, locked) => {
      const el = document.getElementById(id);
      if (el.textContent !== text) el.textContent = text;
      el.dataset.state = state;
      el.disabled = locked;
    };
    set('go', m.ready ? t.readyOn : t.ready, k.ready, k.ready === 'locked');
    set('undo', t.undo, k.undo, k.undo === 'locked');
    set('nw', t.newGame, k.new, k.new === 'locked');
    set('spdKey', t.speed + ' ' + m.speedVotes + '/2', k.speed, k.speed === 'locked');
    document.getElementById('moneyLbl').textContent = t.money;
  },
};

export function mount() {
  for (const s of Object.values(screens)) s.mount();
  foot.mount();
}
export function update(m) {
  document.getElementById('tablet').dataset.screen = m.screen;
  for (const s of Object.values(screens)) s.update(m);
  foot.update(m);
}
mount();

// tablet-battle.js - KAMPF-, WARTEN- und ERGEBNIS-Bildschirm des Tablets (Rundenband und Endbildschirm #fin liegen seit 12.12.2026 in banner.js, Vollbild).
// Ids bleiben wie vorher: #skip #sp #rep. Die Logik liegt in game.js.
import { icon } from './tablet-icons.js';
const T = {
  de: { hint: 'Einheit anklicken oder Rahmen aufziehen: Rückzug oder Aussteigen', fight: (r) => `Kampf · Runde ${r}`, replay: 'Wiederholung', units: 'Einheiten', you: 'Du', foe: 'Gegner', time: 'Kampfzeit', tempo: 'Tempo', of: (n) => `${n} von 2`, dbl: 'Doppelte Geschwindigkeit', wait: 'Kampf vorbei – warte auf das Ergebnis …', over: 'Spiel beendet', show: 'Ergebnis anzeigen', rep: 'Kampf wiederholen' },
  en: { hint: 'Click a unit or drag a frame: retreat or bail out', fight: (r) => `Battle · Round ${r}`, replay: 'Replay', units: 'Units', you: 'You', foe: 'Enemy', time: 'Battle time', tempo: 'Speed', of: (n) => `${n} of 2`, dbl: 'Double speed', wait: 'Battle over – waiting for the result …', over: 'Game over', show: 'Show result', rep: 'Replay battle' },
};
const $ = (id) => document.getElementById(id);
const setText = (id, text) => { const el = $(id); if (el && el.textContent !== text) el.textContent = text; };

export default {
  id: 'battle',
  mount() {
    const body = $('tbody');
    const add = (html) => { const d = document.createElement('div'); d.innerHTML = html; body.appendChild(d.firstElementChild); };
    add('<div id="scrBattle" class="scr">' +
      '<div class="btitle"><span id="batT"></span><span id="batTime"></span></div>' +
      '<div class="bar"><i id="batBar"></i></div>' +
      '<div class="counts"><span class="me"><b id="cntMeL"></b> <span id="cntMe"></span></span><span class="foe"><b id="cntFoeL"></b> <span id="cntFoe"></span></span></div>' +
      '<div id="batHint"></div>' +
      '<div class="bact"><button id="skip"></button><button id="sp" hidden></button></div></div>');
    add('<div id="scrWait" class="scr"><div id="waitT"></div></div>');
    add('<div id="scrOver" class="scr"><div id="finClosed" hidden><div id="overT"></div><button id="finShow"></button></div></div>');
    $('dact').insertAdjacentHTML('beforeend', '<button id="rep" hidden></button>');
  },
  update(m) {
    const t = T[m.lang] || T.de;
    setText('batT', m.replay ? `${t.replay} · ${t.fight(m.rnd)}` : t.fight(m.rnd));
    const s = Math.floor(m.bat.t), mm = Math.floor(s / 60);
    setText('batTime', `${t.time} ${mm}:${String(s % 60).padStart(2, '0')}`);
    $('batBar').style.width = Math.min(100, (m.bat.t / m.bat.max) * 100).toFixed(1) + '%';
    setText('cntMeL', `${t.you}`);
    setText('cntFoeL', `${t.foe}`);
    setText('cntMe', `${m.bat.alive[m.me]} ${t.units}`);
    setText('cntFoe', `${m.bat.alive[1 - m.me]} ${t.units}`);
    setText('batHint', t.hint); // the speed vote lives on the TEMPO key of the console, not here (menu plan U9)
    setText('waitT', t.wait);
    setText('overT', t.over);
    setText('finShow', t.show);
    $('finClosed').hidden = !(m.ph === 'over' && m.finClosed);
    const rb = $('rep'); if (rb.title !== t.rep) { rb.title = t.rep; rb.setAttribute('aria-label', t.rep); } if (!rb.firstChild) rb.innerHTML = icon('repeat', { size: 16 }); // replay: symbol only, the tooltip says what it is
  },
};

// tablet-system.js - Werkzeugleiste #tools oben rechts links neben dem "?" (DOM, nicht 3D):
// Sprache (kleines Menue DE/EN), Optionen (Lautstaerke, Grafik), Ton (#sn). #find und #inv bleiben unsichtbar im DOM: game.js haengt die Handler daran (die Lobby-Karte "Kopieren" klickt #inv), sie stehen nicht mehr in der Leiste.
// Die Handler haengt game.js an die Ids; hier steht nur das DOM und die kurzen Beschriftungen (mit Tooltip).
const T = {
  de: { opt: 'Optionen', music: 'Musik', fx: 'Effekte', res: 'Auflösung', shadows: 'Schatten', day: 'Tag und Nacht', cUi: 'UI-Farbe', cOwn: 'Eigene Farbe', cEnemy: 'Gegnerfarbe', cBright: 'Helligkeit', cReset: 'Zurücksetzen', cFix: 'Immer als Gegnerfarbe verwenden', lang: 'Sprache', sn: 'Ton', on: 'an', off: 'aus' },
  en: { opt: 'Options', music: 'Music', fx: 'Effects', res: 'Resolution', shadows: 'Shadows', day: 'Day and night', cUi: 'UI colour', cOwn: 'Own colour', cEnemy: 'Enemy colour', cBright: 'Brightness', cReset: 'Reset', cFix: 'Always use as enemy colour', lang: 'Language', sn: 'Sound', on: 'on', off: 'off' },
};
import { uiIcon } from './ui-icons.js';
export const LANGS = [['de', 'Deutsch'], ['en', 'English']];
const $ = (id) => document.getElementById(id);

export default {
  id: 'system',
  mount() {
    $('tools').innerHTML =
      '<div id="langBox"><button id="langBtn" aria-haspopup="true"></button><div id="langMenu" hidden>' +
      LANGS.map(([c, n]) => `<button data-l="${c}">${n}</button>`).join('') + '</div></div>' +
      '<div id="optBox"><button id="optBtn" aria-haspopup="true">' + uiIcon('settings', 18) + '</button><div id="optMenu" hidden>' +
      '<label><span data-t="music"></span><input id="volMusic" type="range" min="0" max="100" step="5"></label>' +
      '<label><span data-t="fx"></span><input id="volFx" type="range" min="0" max="100" step="5"></label>' +
      '<label><span data-t="res"></span><select id="gfxRes"><option value="1">100 %</option><option value="0.75">75 %</option><option value="0.5">50 %</option></select></label>' +
      '<label><span data-t="shadows"></span><input id="gfxShadows" type="checkbox"></label>' +
      '<label><span data-t="day"></span><input id="gfxDay" type="checkbox"></label>' +
      [['ui', 'cUi'], ['enemy', 'cEnemy']].map(([k, t]) => `<div class="colRow"><span data-t="${t}"></span><button class="sw" data-k="${k}" aria-haspopup="true"></button></div>`).join('') +
      '<div id="colPop" hidden><canvas id="colWheel" width="132" height="132"></canvas><label id="colVal"><span data-t="cBright"></span><input id="colV" type="range" min="30" max="100" step="1"></label><label id="colFixRow" hidden><input id="colFix" type="checkbox"><span data-t="cFix"></span></label><button id="colReset" data-t="cReset"></button></div></div></div>' +
      '<button id="cheat" hidden title="Test: +1.000.000 $">+1 Mio $</button><button id="cheatm" hidden title="Test: −1.000.000 $">−1 Mio $</button><button id="spd" hidden></button><button id="sn"></button><button id="find" hidden></button><button id="inv" hidden></button>';
  },
  update(m) {
    const t = T[m.lang] || T.de;
    const set = (id, text, title) => { const el = $(id); if (el.textContent !== text) el.textContent = text; el.title = title; };
    set('langBtn', m.lang.toUpperCase() + ' ▾', t.lang);
    { const b = $('sn'), k = m.mute ? '0' : '1'; if (b.dataset.k !== k) { b.dataset.k = k; b.innerHTML = uiIcon('sound', 17) + (m.mute ? '<svg class="ui-i ui-mute" viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M4 4l16 16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' : ''); } b.title = t.sn; }
    $('optBtn').title = t.opt;
    for (const s of $('optMenu').querySelectorAll('[data-t]')) if (s.textContent !== t[s.dataset.t]) s.textContent = t[s.dataset.t];
    for (const b of $('langMenu').children) b.classList.toggle('sel', b.dataset.l === m.lang);
  },
};

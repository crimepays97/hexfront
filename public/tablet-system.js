// tablet-system.js - Werkzeugleiste #tools oben rechts links neben dem "?" (DOM, nicht 3D):
// Sprache (kleines Menue DE/EN), Optionen (Lautstaerke, Grafik), Ton (#sn), Gegner suchen (#find), Einladungslink kopieren (#inv).
// Die Handler haengt game.js an die Ids; hier steht nur das DOM und die kurzen Beschriftungen (mit Tooltip).
const T = {
  de: { opt: 'Optionen', music: 'Musik', fx: 'Effekte', res: 'Auflösung', shadows: 'Schatten', cUi: 'UI-Farbe', cOwn: 'Eigene Farbe', cEnemy: 'Gegnerfarbe', cBright: 'Helligkeit', cReset: 'Zurücksetzen', lang: 'Sprache', sn: 'Ton', find: 'Gegner suchen', inv: 'Einladungslink kopieren', findS: 'Suchen', invS: 'Link', on: 'an', off: 'aus' },
  en: { opt: 'Options', music: 'Music', fx: 'Effects', res: 'Resolution', shadows: 'Shadows', cUi: 'UI colour', cOwn: 'Own colour', cEnemy: 'Enemy colour', cBright: 'Brightness', cReset: 'Reset', lang: 'Language', sn: 'Sound', find: 'Find opponent', inv: 'Copy invite link', findS: 'Find', invS: 'Link', on: 'on', off: 'off' },
};
export const LANGS = [['de', 'Deutsch'], ['en', 'English']];
const $ = (id) => document.getElementById(id);

export default {
  id: 'system',
  mount() {
    $('tools').innerHTML =
      '<div id="langBox"><button id="langBtn" aria-haspopup="true"></button><div id="langMenu" hidden>' +
      LANGS.map(([c, n]) => `<button data-l="${c}">${n}</button>`).join('') + '</div></div>' +
      '<div id="optBox"><button id="optBtn" aria-haspopup="true">⚙</button><div id="optMenu" hidden>' +
      '<label><span data-t="music"></span><input id="volMusic" type="range" min="0" max="100" step="5"></label>' +
      '<label><span data-t="fx"></span><input id="volFx" type="range" min="0" max="100" step="5"></label>' +
      '<label><span data-t="res"></span><select id="gfxRes"><option value="1">100 %</option><option value="0.75">75 %</option><option value="0.5">50 %</option></select></label>' +
      '<label><span data-t="shadows"></span><input id="gfxShadows" type="checkbox"></label>' +
      [['ui', 'cUi'], ['own', 'cOwn'], ['enemy', 'cEnemy']].map(([k, t]) => `<div class="colRow"><span data-t="${t}"></span><button class="sw" data-k="${k}" aria-haspopup="true"></button></div>`).join('') +
      '<div id="colPop" hidden><canvas id="colWheel" width="132" height="132"></canvas><label id="colVal"><span data-t="cBright"></span><input id="colV" type="range" min="30" max="100" step="1"></label><button id="colReset" data-t="cReset"></button></div></div></div>' +
      '<button id="sn"></button><button id="find" hidden></button><button id="inv"></button>';
  },
  update(m) {
    const t = T[m.lang] || T.de;
    const set = (id, text, title) => { const el = $(id); if (el.textContent !== text) el.textContent = text; el.title = title; };
    set('langBtn', m.lang.toUpperCase() + ' ▾', t.lang);
    set('sn', '♪ ' + (m.mute ? t.off : t.on), t.sn + ': ' + (m.mute ? t.off : t.on));
    $('optBtn').title = t.opt;
    for (const s of $('optMenu').querySelectorAll('[data-t]')) if (s.textContent !== t[s.dataset.t]) s.textContent = t[s.dataset.t];
    set('find', t.findS, t.find);
    set('inv', t.invS, t.inv);
    for (const b of $('langMenu').children) b.classList.toggle('sel', b.dataset.l === m.lang);
  },
};

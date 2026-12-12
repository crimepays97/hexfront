// tablet-system.js - Werkzeugleiste #tools oben rechts links neben dem "?" (DOM, nicht 3D):
// Sprache (kleines Menue DE/EN/ZH), Ton (#sn), Gegner suchen (#find), Einladungslink kopieren (#inv).
// Die Handler haengt game.js an die Ids; hier steht nur das DOM und die kurzen Beschriftungen (mit Tooltip).
const T = {
  de: { lang: 'Sprache', sn: 'Ton', find: 'Gegner suchen', inv: 'Einladungslink kopieren', findS: 'Suchen', invS: 'Link', on: 'an', off: 'aus' },
  en: { lang: 'Language', sn: 'Sound', find: 'Find opponent', inv: 'Copy invite link', findS: 'Find', invS: 'Link', on: 'on', off: 'off' },
  zh: { lang: '语言', sn: '声音', find: '寻找对手', inv: '复制邀请链接', findS: '寻找', invS: '链接', on: '开', off: '关' },
};
export const LANGS = [['de', 'Deutsch'], ['en', 'English'], ['zh', '中文（普通话）']];
const $ = (id) => document.getElementById(id);

export default {
  id: 'system',
  mount() {
    $('tools').innerHTML =
      '<div id="langBox"><button id="langBtn" aria-haspopup="true"></button><div id="langMenu" hidden>' +
      LANGS.map(([c, n]) => `<button data-l="${c}">${n}</button>`).join('') + '</div></div>' +
      '<button id="sn"></button><button id="find" hidden></button><button id="inv"></button>';
  },
  update(m) {
    const t = T[m.lang] || T.de;
    const set = (id, text, title) => { const el = $(id); if (el.textContent !== text) el.textContent = text; el.title = title; };
    set('langBtn', m.lang.toUpperCase() + ' ▾', t.lang);
    set('sn', '♪ ' + (m.mute ? t.off : t.on), t.sn + ': ' + (m.mute ? t.off : t.on));
    set('find', t.findS, t.find);
    set('inv', t.invS, t.inv);
    for (const b of $('langMenu').children) b.classList.toggle('sel', b.dataset.l === m.lang);
  },
};

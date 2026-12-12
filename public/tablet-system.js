// tablet-system.js - Werkzeugleiste #tools oben rechts links neben dem "?" (DOM, nicht 3D):
// Sprache (kleines Menue DE/EN/ZH), Optionen (Lautstaerke, Grafik), Ton (#sn), Gegner suchen (#find), Einladungslink kopieren (#inv).
// Die Handler haengt game.js an die Ids; hier steht nur das DOM und die kurzen Beschriftungen (mit Tooltip).
const T = {
  de: { opt: 'Optionen', music: 'Musik', fx: 'Effekte', res: 'Auflösung', shadows: 'Schatten', lang: 'Sprache', sn: 'Ton', find: 'Gegner suchen', inv: 'Einladungslink kopieren', findS: 'Suchen', invS: 'Link', on: 'an', off: 'aus' },
  en: { opt: 'Options', music: 'Music', fx: 'Effects', res: 'Resolution', shadows: 'Shadows', lang: 'Language', sn: 'Sound', find: 'Find opponent', inv: 'Copy invite link', findS: 'Find', invS: 'Link', on: 'on', off: 'off' },
  zh: { opt: '选项', music: '音乐', fx: '音效', res: '分辨率', shadows: '阴影', lang: '语言', sn: '声音', find: '寻找对手', inv: '复制邀请链接', findS: '寻找', invS: '链接', on: '开', off: '关' },
};
export const LANGS = [['de', 'Deutsch'], ['en', 'English'], ['zh', '中文（普通话）']];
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
      '<label><span data-t="shadows"></span><input id="gfxShadows" type="checkbox"></label></div></div>' +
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

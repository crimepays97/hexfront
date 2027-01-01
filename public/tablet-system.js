// tablet-system.js - Werkzeugleiste #tools oben rechts links neben dem "?" (DOM, nicht 3D):
// Sprache (kleines Menue DE/EN), Optionen (Lautstaerke, Grafik), Ton (#sn). #find und #inv bleiben unsichtbar im DOM: game.js haengt die Handler daran (die Lobby-Karte "Kopieren" klickt #inv), sie stehen nicht mehr in der Leiste.
// Die Handler haengt game.js an die Ids; hier steht nur das DOM und die kurzen Beschriftungen (mit Tooltip).
import { UI_MIN, UI_MAX, UI_STEP } from './ui-scale.js';
const T = {
  de: { uiSize: 'UI-Größe', tabGfx: 'Grafik', tabSnd: 'Sound', tabKeys: 'Tastenbelegung', tabPlay: 'Gameplay', level: 'Grafik-Stufe', scenery: 'Szenerie-Stil', scStd: 'Standard', sc2050: '2050', scFlat: 'Flat White', scOut: 'Außenposten', chat: 'Text-Chat', blood: 'Blut anzeigen', help: 'Hilfe', close: 'Schließen', opt: 'Optionen', music: 'Musik', fx: 'Effekte', res: 'Auflösung', shadows: 'Schatten', dof: 'Tiefenschärfe', smaa: 'Kantenglättung (SMAA)', grade: 'Farbstimmung (Dusk)', floorGlow: 'Schimmer unter Einheiten', day: 'Tag und Nacht', uiStyle: 'Hell/Dunkel', uiAuto: 'Automatik', uiLight: 'Hell', uiDark: 'Dunkel', cUi: 'UI-Farbe', cOwn: 'Eigene Farbe', cEnemy: 'Gegnerfarbe', cBright: 'Helligkeit', cReset: 'Zurücksetzen', cFix: 'Immer als Gegnerfarbe verwenden', lang: 'Sprache', sn: 'Ton', on: 'an', off: 'aus' },
  en: { uiSize: 'UI size', tabGfx: 'Graphics', tabSnd: 'Sound', tabKeys: 'Key bindings', tabPlay: 'Gameplay', level: 'Graphics level', scenery: 'Scenery style', scStd: 'Standard', sc2050: '2050', scFlat: 'Flat White', scOut: 'Outpost', chat: 'Text chat', blood: 'Show blood', help: 'Help', close: 'Close', opt: 'Options', music: 'Music', fx: 'Effects', res: 'Resolution', shadows: 'Shadows', dof: 'Depth of field', smaa: 'Edge smoothing (SMAA)', grade: 'Colour grading (Dusk)', floorGlow: 'Shimmer under units', day: 'Day and night', uiStyle: 'Light/dark', uiAuto: 'Automatic', uiLight: 'Light', uiDark: 'Dark', cUi: 'UI colour', cOwn: 'Own colour', cEnemy: 'Enemy colour', cBright: 'Brightness', cReset: 'Reset', cFix: 'Always use as enemy colour', lang: 'Language', sn: 'Sound', on: 'on', off: 'off' },
};
import { uiIcon } from './ui-icons.js';
export const LANGS = [['de', 'Deutsch'], ['en', 'English']];
const $ = (id) => document.getElementById(id);

export default {
  id: 'system',
  mount() {
    $('tools').innerHTML =
      '<div id="optBox"><button id="optBtn" aria-haspopup="dialog"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="square"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button></div>' + // three thick lines (Bene 23.12.2026)
      '<button id="cheat" hidden title="Test: +1.000.000 $">+1 Mio $</button><button id="cheatm" hidden title="Test: −1.000.000 $">−1 Mio $</button><button id="spd" hidden></button><button id="sn"></button><button id="find" hidden></button><button id="inv" hidden></button>';
    const tab = (k, t) => '<button type="button" role="tab" data-ow="' + k + '" data-t="' + t + '"></button>';
    const slider = (id, t) => '<label class="ow-row"><span data-t="' + t + '"></span><input id="' + id + '" type="range" min="0" max="100" step="5"></label>';
    const check = (id, t) => '<label class="ow-row"><span data-t="' + t + '"></span><input id="' + id + '" type="checkbox"></label>';
    const win = document.createElement('div'), pct = (v) => Math.round(v * 100);
    win.id = 'optwin'; win.hidden = true; win.setAttribute('role', 'dialog'); win.setAttribute('aria-modal', 'true');
    win.innerHTML = '<div class="ow-box"><header><h2 data-t="opt"></h2><button type="button" class="ow-x" data-ow="close">✕</button></header>' +
      '<nav class="ow-tabs" role="tablist">' + tab('gfx', 'tabGfx') + tab('snd', 'tabSnd') + tab('keys', 'tabKeys') + tab('play', 'tabPlay') + '</nav><div class="ow-body">' +
      '<section data-p="gfx"><div class="ow-row"><span data-t="level"></span><span id="optGfx"></span></div>' +
      '<label class="ow-row"><span data-t="scenery"></span><select id="gfxScenery"><option value="standard" data-t="scStd"></option><option value="2050" data-t="sc2050"></option><option value="flat" data-t="scFlat"></option><option value="outpost" data-t="scOut"></option></select></label>' + // the look of houses, scenery and ground (map-theme.js; Bene 28.12.2026)
      '<label class="ow-row" id="optUiRow"><span data-t="uiStyle"></span><select id="optUiStyle"><option value="auto" data-t="uiAuto"></option><option value="light" data-t="uiLight"></option><option value="dark" data-t="uiDark"></option></select></label>' + // the new Classic on a PC: light or dark (classic-daynight.js)
      '<label class="ow-row"><span data-t="res"></span><select id="gfxRes"><option value="1">100 %</option><option value="0.75">75 %</option><option value="0.5">50 %</option></select></label>' +
      check('gfxShadows', 'shadows') + check('gfxDof', 'dof') + check('gfxSmaa', 'smaa') + check('gfxGrade', 'grade') + check('gfxFloorGlow', 'floorGlow') + '<div class="ow-row" id="optBench"></div></section>' +
      '<section data-p="snd" hidden>' + slider('volFx', 'fx') + slider('volMusic', 'music') + '</section>' +
      '<section data-p="keys" hidden><div id="optKeys"></div></section>' +
      '<section data-p="play" hidden><div class="ow-row"><span data-t="lang"></span><div id="langBox"><div id="langMenu">' + LANGS.map(([c, n]) => '<button type="button" data-l="' + c + '">' + n + '</button>').join('') + '</div></div></div>' +
      '<label class="ow-row" id="optUiSizeRow"><span data-t="uiSize"></span><span class="ow-val"><output id="optUiSizeN" for="optUiSize"></output><input id="optUiSize" type="range" min="' + pct(UI_MIN) + '" max="' + pct(UI_MAX) + '" step="' + pct(UI_STEP) + '"></span></label>' + // everything of the interface, menu and match (ui-scale.js)
      check('optChat', 'chat') + check('optBlood', 'blood') + check('gfxDay', 'day') +
      [['ui', 'cUi'], ['enemy', 'cEnemy']].map(([k, t]) => '<div class="colRow ow-row"><span data-t="' + t + '"></span><button class="sw" data-k="' + k + '" aria-haspopup="true"></button></div>').join('') +
      '<div id="colPop" hidden><canvas id="colWheel" width="132" height="132"></canvas><label id="colVal"><span data-t="cBright"></span><input id="colV" type="range" min="30" max="100" step="1"></label><label id="colFixRow" hidden><input id="colFix" type="checkbox"><span data-t="cFix"></span></label><button id="colReset" data-t="cReset"></button></div>' +
      '<div id="optDev"></div><div class="ow-row"><button type="button" class="ow-btn" data-ow="help" data-t="help"></button></div></section></div></div>';
    document.body.appendChild(win);
  },
  update(m) {
    const t = T[m.lang] || T.de;
    const set = (id, text, title) => { const el = $(id); if (el.textContent !== text) el.textContent = text; el.title = title; };
    { const b = $('sn'), k = m.mute ? '0' : '1'; if (b.dataset.k !== k) { b.dataset.k = k; b.innerHTML = uiIcon('sound', 17) + (m.mute ? '<svg class="ui-i ui-mute" viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M4 4l16 16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' : ''); } b.title = t.sn; }
    $('optBtn').title = t.opt;
    for (const s of $('optwin').querySelectorAll('[data-t]')) if (s.textContent !== t[s.dataset.t]) s.textContent = t[s.dataset.t];
    for (const b of $('langMenu').children) b.classList.toggle('sel', b.dataset.l === m.lang);
  },
};

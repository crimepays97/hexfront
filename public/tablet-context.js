// tablet-context.js - Kontext-Ansicht auf dem Tablet statt der losen Fenster #info (Einheit/Fahrzeug) und #mod (Kaserne/Fabrik).
// #info behaelt die Struktur aus zwei Kindern (Werte, Knoepfe) und die data-a-Attribute; den Inhalt liefern unitInfo,
// barracksMenu und factoryMenu aus base.js (von game.js aufgerufen). Zurueck: Knopf #ctxBack, Esc, Rechtsklick im Feld.
const T = {
  de: { back: '‹ Zurück', gone: 'Einheit ist nicht mehr im Kampf.' },
  en: { back: '‹ Back', gone: 'The unit is no longer in the battle.' },
  zh: { back: '‹ 返回', gone: '该单位已不在战斗中。' },
};
const $ = (id) => document.getElementById(id);

export default {
  id: 'context',
  mount() {
    const d = document.createElement('div');
    d.id = 'ctx';
    d.className = 'scr';
    d.innerHTML = '<div id="ctxBar"><button id="ctxBack"></button></div><div id="ctxBody"><div id="info" hidden></div><div id="mod" hidden></div></div>';
    $('tbody').appendChild(d);
  },
  update(m) {
    const t = T[m.lang] || T.de;
    const b = $('ctxBack');
    if (b.textContent !== t.back) b.textContent = t.back;
  },
};

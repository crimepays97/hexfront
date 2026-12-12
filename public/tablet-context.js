// tablet-context.js - Kontext-Ansicht auf dem Tablet fuer #mod (Kaserne/Fabrik/Wirtschaft). Die Einheiten-Info ist seit 12.12.2026 ein
// Hologramm-Panel ueber der Einheit (#uholo, unit-holo.js). Inhalt liefern barracksMenu, factoryMenu, ecoMenu aus base.js.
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
    d.innerHTML = '<div id="ctxBar"><button id="ctxBack"></button></div><div id="ctxBody"><div id="mod" hidden></div></div>';
    $('tbody').appendChild(d);
  },
  update(m) {
    const t = T[m.lang] || T.de;
    const b = $('ctxBack');
    if (b.textContent !== t.back) b.textContent = t.back;
  },
};

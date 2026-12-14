// tablet-battle.js - ENDE-Bildschirm des Tablets (Echtzeit-Umbau; Datei heisst aus Gruenden der Importe weiter so).
// Kampf-, Warten- und Rundenanzeige entfallen: im Screen 'play' ist das Tablet ausgeblendet. Hier bleibt nur 'over':
// Sieg/Niederlage gross, Gegnername, "Nochmal spielen" und "Hauptmenue". Die Knoepfe reichen den Klick an #finAgain / #finMenu weiter
// (diese Ids gehoeren dem Endbildschirm #fin in banner.js, an ihnen haengt game.js die Handler; keine doppelten Ids).
import { overModel } from './console-view.js';
const $ = (id) => document.getElementById(id);
const setText = (id, text) => { const el = $(id); if (el && el.textContent !== text) el.textContent = text; };

export default {
  id: 'over',
  mount() {
    const body = $('tbody');
    const d = document.createElement('div');
    d.innerHTML = '<div id="scrOver" class="scr" data-kind="over"><div id="ovT" role="status"></div><div id="ovFoe"></div><div class="ovb"><button id="ovAgain"></button><button id="ovStats"></button><button id="ovMenu"></button></div></div>';
    body.appendChild(d.firstElementChild);
    // finShow stays as a hidden stub only while game.js still binds its handler ($('finShow').onclick); safe to remove with that line.
    const stub = document.createElement('button'); stub.id = 'finShow'; stub.hidden = true; body.appendChild(stub);
    $('ovAgain').addEventListener('click', () => $('finAgain')?.click());
    $('ovStats').addEventListener('click', () => window.dispatchEvent(new Event('hf-end-stats')));
    $('ovMenu').addEventListener('click', () => $('finMenu')?.click());
  },
  update(rt) {
    const o = overModel(rt);
    setText('ovT', o.title); setText('ovFoe', o.foe); setText('ovAgain', o.again); setText('ovStats', rt.lang === 'de' ? 'Statistik' : 'Statistics'); setText('ovMenu', o.menu);
    const s = $('scrOver'); if (s.dataset.kind !== o.kind) s.dataset.kind = o.kind;
  },
};

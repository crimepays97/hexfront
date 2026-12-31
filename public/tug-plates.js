// tug-plates.js - the plates on the field for the barbed wire and the minefields of "Tauziehen" (new rules), built like the buttons of the fire trenches.
// tug-view.js still writes plain labels for both; they are hidden here (hud.frame() runs after its marks()). Cleaner: drop them there one day.
import { tugRules } from './tug-cards.js';
import { SHOW } from './unit-stage.js';

const W = {
  de: { pull: 'Draht ziehen', drop: 'Draht entfernen', wire: 'Stacheldraht', gone: 'Draht ist weg', mines: 'Minen', ready: 'Minen bereit', old: /^(Stacheldraht|Minen)\b/,
    tip: (s) => `Stacheldraht · Bremst alle am Boden, auch deine eigenen. · Nach dem Ziehen oder Entfernen ${s} s gesperrt.` },
  en: { pull: 'Put up wire', drop: 'Remove wire', wire: 'Barbed wire', gone: 'Wire is down', mines: 'Mines', ready: 'Mines ready', old: /^(Barbed wire|Mines)\b/,
    tip: (s) => `Barbed wire · Slows everyone on the ground, your own troops too. · Locked for ${s} s after putting it up or away.` },
};

/** What the plate of a wire says and how it looks; `fence` = b.tug.fence[team], `own`: the button of this player, `key`: its key. */
export function wirePlate(fence, tick, own, lang, key = '') {
  const t = W[lang], wait = Math.max(0, Math.ceil((fence.lockUntil - tick) / 60));
  if (wait) return { text: `${t.wire} ${wait} s`, hot: false };
  if (!own) return { text: fence.up ? t.wire : t.gone, hot: false };
  return { text: `${fence.up ? t.drop : t.pull}${key ? ` (${key})` : ''}`, hot: true };
}
/** The plate of a minefield: the own one is yellow while it is ready. */
export function minePlate(mine, tick, own, lang) {
  const t = W[lang], wait = Math.max(0, Math.ceil((mine.ready - tick) / 60));
  return wait ? { text: `${t.mines} ${wait} s`, hot: false } : { text: t.ready, hot: own };
}

/** host: the layer of the HUD; view: the element of the mode (the labels of tug-view.js lie in it); wire(): the player presses his button. */
export function createPlates(host, view, { team, lang, wire, key }) {
  const nodes = {};
  const node = (id, button) => {
    if (nodes[id]) return nodes[id];
    const n = document.createElement(button ? 'button' : 'span'); n.className = 'tg-tank'; n.dataset.plate = id;
    if (button) { n.type = 'button'; n.title = W[lang].tip(tugRules(true).wire.cool / 60); n.addEventListener('click', wire); }
    host.append(n); return (nodes[id] = n);
  };
  function put(n, x, y, z, { text, hot }, on) {
    const at = on && SHOW.scene?.px(x, y, z);
    n.hidden = !at; if (!at) return;
    if (n.textContent !== text) n.textContent = text;
    n.classList.toggle('tg-hot', hot);
    const x0 = at[0] - n.offsetWidth / 2, left = n.tagName === 'BUTTON' ? Math.max(4, Math.min(innerWidth - n.offsetWidth - 4, x0)) : x0; // only the button stays in reach, like the trench button
    n.style.transform = `translate(${Math.round(left)}px,${Math.round(Math.max(2, at[1] - n.offsetHeight))}px)`;
  }
  return {
    frame(b, over) {
      if (!b.tug.v2 || !b.tug.fence || !b.tug.mines) return;
      for (const n of view.querySelectorAll(':scope > span.tg-tank:not([data-team])')) if (W[lang].old.test(n.textContent)) n.hidden = true;
      const { mineField, wire: at, trench, overtime } = tugRules(true);
      for (const side of [0, 1]) {
        const own = side === team, from = (v) => (side ? b.w - v : v);
        put(node(`wire${side}`, own), from(at.at), trench.tankY, 40, wirePlate(b.tug.fence[side], b.tick, own, lang, own ? key() : ''), !over);
        put(node(`mine${side}`, false), from(mineField.at), trench.tankY, 90, minePlate(b.tug.mines[side], b.tick, own, lang), !over && b.tick < overtime);
      }
    },
  };
}

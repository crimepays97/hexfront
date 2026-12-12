// unit-holo.js - Einheiten-Info (Werte + Befehle) als Hologramm-Panel ueber der angeklickten Einheit.
// #uholo > button.uh-x (schliessen) + div.uh-body (zwei Kinder: Werte, Knoepfe; Inhalt von unitInfo in base.js) + i.uh-tail (Zeiger).
// game.js fuellt den Body (nur bei geaendertem HTML) und ruft place() jedes Bild auf; die Knoepfe tragen die alten data-a-Attribute.
const W = 260; // maximale Breite in css px
const GAP = 14; // Abstand Panel - Einheit

export function mountHolo(onClose) {
  const d = document.createElement('div');
  d.id = 'uholo';
  d.hidden = true;
  d.innerHTML = '<button class="uh-x" type="button" aria-label="X">×</button><div class="uh-body"><div></div><div></div></div><i class="uh-tail"></i>';
  d.querySelector('.uh-x').onclick = (e) => { e.stopPropagation(); onClose(); };
  document.body.appendChild(d);
  return d;
}

// p = Bildschirmpunkt der Einheit (css px), vw/vh = Fenster. Oben, sonst unten; an den Raendern eingeklemmt.
export function placeHolo(el, p, vw, vh) {
  const w = Math.min(W, vw - 12), h = el.offsetHeight;
  const m = 6;
  const above = p[1] - GAP - h >= m;
  const top = above ? p[1] - GAP - h : Math.min(vh - h - m, p[1] + GAP + 14);
  const left = Math.max(m, Math.min(vw - w - m, p[0] - w / 2));
  const tx = Math.max(12, Math.min(w - 12, p[0] - left));
  el.style.width = w + 'px';
  el.style.left = Math.round(left) + 'px';
  el.style.top = Math.round(Math.max(m, top)) + 'px';
  el.style.setProperty('--tx', Math.round(tx) + 'px');
  el.classList.toggle('below', !above);
}

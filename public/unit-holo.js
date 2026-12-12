// unit-holo.js - Einheiten-Info (Werte + Befehle) als Hologramm-Panel ueber der angeklickten Einheit.
// #uholo > button.uh-x (schliessen) + div.uh-body (zwei Kinder: Werte, Knoepfe; Inhalt von unitInfo in base.js) + i.uh-tail (Zeiger).
// game.js fuellt den Body (nur bei geaendertem HTML) und ruft place() jedes Bild auf; die Knoepfe tragen die alten data-a-Attribute.
// Ruhe im Kampf: Das Panel haengt an einem weich gefilterten Anker (Zeitkonstante TAU) und steht still, solange die Maus
// darueber ist oder gedrueckt wird; danach gleitet es nach. Der Zeiger zeigt immer auf die echte Einheit.
const W = 300; // maximale Breite in css px
const GAP = 16; // Abstand Panel - Einheit
const TAU = 150; // ms, Zeitkonstante der Glaettung

const st = new WeakMap(); // el -> { key, ax, ay, t, hover, down, above }

export function mountHolo(onClose) {
  const d = document.createElement('div');
  d.id = 'uholo';
  d.hidden = true;
  d.innerHTML = '<button class="uh-x" type="button" aria-label="X">×</button><div class="uh-body"><div></div><div></div></div><i class="uh-tail"></i>';
  d.querySelector('.uh-x').onclick = (e) => { e.stopPropagation(); onClose(); };
  const s = { key: undefined, ax: 0, ay: 0, t: 0, hover: false, down: false, above: true };
  st.set(d, s);
  d.addEventListener('pointerenter', () => { s.hover = true; });
  d.addEventListener('pointerleave', () => { s.hover = false; });
  d.addEventListener('pointerdown', () => { s.down = true; });
  addEventListener('pointerup', () => { s.down = false; });
  addEventListener('pointercancel', () => { s.down = false; });
  document.body.appendChild(d);
  return d;
}

// p = Bildschirmpunkt der Einheit (css px), vw/vh = Fenster, key = Einheit (bei Wechsel springt der Anker). Oben, sonst unten; an den Raendern eingeklemmt.
export function placeHolo(el, p, vw, vh, key) {
  const s = st.get(el) || { key: undefined, ax: 0, ay: 0, t: 0, hover: false, down: false, above: true };
  st.set(el, s);
  const now = performance.now();
  const fresh = s.key !== key || now - s.t > 250; // neue Einheit oder Panel war weg: sofort hin
  const frozen = !fresh && (s.hover || s.down);
  const dt = Math.min(100, now - s.t);
  s.t = now;
  if (fresh) { s.key = key; s.ax = p[0]; s.ay = p[1]; } else if (!frozen) { const k = 1 - Math.exp(-dt / TAU); s.ax += (p[0] - s.ax) * k; s.ay += (p[1] - s.ay) * k; }
  const w = Math.min(W, vw - 12), h = el.offsetHeight;
  const m = 6;
  if (!frozen || fresh) {
    // Hysterese: nur wechseln, wenn die andere Seite deutlich besser passt
    const fitsAbove = s.ay - GAP - h >= m, fitsAbove2 = s.ay - GAP - h >= m + 24;
    s.above = fresh ? fitsAbove : (s.above ? fitsAbove : fitsAbove2);
    const top = s.above ? s.ay - GAP - h : Math.min(vh - h - m, s.ay + GAP + 14);
    const left = Math.max(m, Math.min(vw - w - m, s.ax - w / 2));
    el.style.width = w + 'px';
    el.style.left = Math.round(left) + 'px';
    el.style.top = Math.round(Math.max(m, top)) + 'px';
    el.classList.toggle('below', !s.above);
  }
  // Der Zeiger zeigt auf die echte Einheit (an der Panelkante eingeklemmt), auch wenn das Panel steht.
  const left = parseFloat(el.style.left) || 0;
  el.style.setProperty('--tx', Math.round(Math.max(14, Math.min(w - 14, p[0] - left))) + 'px');
}

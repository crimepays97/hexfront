// flag-designer.js - "Flaggen-Designer", opened from the foot of the "Kommandozentrale" (units-menu.js; Bene 18.12.2026): a canvas of the proportions of the flags in the game (620 x 400), geometric shapes in up to
// 20 layers (place, size, turn, slant, colour, opacity), 5 places to save, and one of them is the flag used in matches (flag-design.js, flag-skin.js).
import { forbiddenIn } from './flag-check.js';
import { FLAG_W, FLAG_H, MAX_LAYERS, SLOTS, SHAPES, SHAPE_IDS, newDesign, newLayer, cleanLayer, drawDesign, loadStore, saveStore } from './flag-design.js';

const T = {
  de: { title: 'Flaggen-Designer', close: 'Schließen', shapes: 'Formen', layers: 'Ebenen', add: 'Hinzufügen', bg: 'Hintergrund', slots: 'Speicherplätze', save: 'Speichern', load: 'Laden', del: 'Löschen', use: 'Im Spiel verwenden', using: 'Wird im Spiel verwendet', none: 'Keine eigene Flagge im Spiel', empty: 'leer', slot: 'Platz', up: 'Nach vorn', down: 'Nach hinten', dup: 'Doppeln', rm: 'Ebene löschen', clear: 'Neu', undo: 'Rückgängig (Strg+Z)', redo: 'Wiederholen (Strg+Y)', reset: 'Doppelklick: Standardwert', full: 'Höchstens 20 Ebenen.', banned: 'Dieses Motiv ist verboten (verfassungsfeindliches Symbol: {s}). Die Flagge wird nicht gespeichert und nicht im Spiel gezeigt.', hint: 'Form wählen, dann auf der Fläche ziehen. Ebene 1 liegt unten.', x: 'Links/Rechts', y: 'Oben/Unten', w: 'Breite', h: 'Höhe', rot: 'Drehung', k: 'Verzerrung', o: 'Deckkraft', col: 'Farbe', pick: 'Wähle oder füge eine Form hinzu.', saved: 'Gespeichert in Platz', preview: 'Vorschau auf Fahne' },
  en: { title: 'Flag designer', close: 'Close', shapes: 'Shapes', layers: 'Layers', add: 'Add', bg: 'Background', slots: 'Save slots', save: 'Save', load: 'Load', del: 'Delete', use: 'Use in match', using: 'Used in matches', none: 'No custom flag in matches', empty: 'empty', slot: 'Slot', up: 'Forward', down: 'Backward', dup: 'Duplicate', rm: 'Delete layer', clear: 'New', undo: 'Undo (Ctrl+Z)', redo: 'Redo (Ctrl+Y)', reset: 'Double-click: default', full: 'At most 20 layers.', banned: 'This motif is not allowed (unconstitutional symbol: {s}). The flag is not saved and not shown in matches.', hint: 'Pick a shape, then drag on the canvas. Layer 1 is at the bottom.', x: 'Left/Right', y: 'Up/Down', w: 'Width', h: 'Height', rot: 'Rotation', k: 'Skew', o: 'Opacity', col: 'Colour', pick: 'Pick or add a shape.', saved: 'Saved in slot', preview: 'On a flagpole' },
};

export function openFlagDesigner(lang, back) {
  const l = lang === 'de' ? 'de' : 'en', t = T[l];
  const store = loadStore();
  let d = JSON.parse(JSON.stringify(store.sel >= 0 ? store.slots[store.sel] : newDesign())), cur = d.l.length ? d.l.length - 1 : -1, slot = store.sel >= 0 ? store.sel : 0, shape = 'star5', note = '';
  const el = document.createElement('div');
  el.id = 'fdz'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', t.title);
  el.innerHTML = `<header><button type="button" class="fz-x">✕ ${t.close}</button><h2>${t.title}</h2></header><div class="fz-body">
    <section class="fz-l"><h3>${t.shapes}</h3><div class="fz-sh"></div><h3>${t.layers} <small class="fz-n"></small></h3><div class="fz-ly"></div>
      <div class="fz-row"><button type="button" data-a="up">${t.up}</button><button type="button" data-a="down">${t.down}</button><button type="button" data-a="dup">${t.dup}</button><button type="button" data-a="rm">${t.rm}</button></div></section>
    <section class="fz-m"><p class="fz-hint">${t.hint}</p><div class="fz-cv"><canvas width="${FLAG_W}" height="${FLAG_H}"></canvas></div>
      <div class="fz-pv"><canvas width="${FLAG_W / 2}" height="${FLAG_H / 2}" class="fz-pc"></canvas></div><div class="fz-note"></div></section>
    <section class="fz-r"><h3>${t.bg}</h3><label class="fz-c"><input type="color" data-bg>${t.col}</label><div class="fz-ed"></div>
      <h3>${t.slots}</h3><div class="fz-sl"></div><div class="fz-row"><button type="button" data-a="save">${t.save}</button><button type="button" data-a="use">${t.use}</button><button type="button" data-a="clear">${t.clear}</button></div></section></div>`;
  el.querySelector('header').insertAdjacentHTML('beforeend', `<span class="fz-hs"><button type="button" data-a="undo" title="${t.undo}">↶ ${t.undo.split(" (")[0]}</button><button type="button" data-a="redo" title="${t.redo}">↷ ${t.redo.split(" (")[0]}</button></span>`);
  document.body.appendChild(el);
  const $ = (s) => el.querySelector(s), cv = $('.fz-cv canvas'), g = cv.getContext('2d'), pc = $('.fz-pc'), pg = pc.getContext('2d');
  const thumb = (dz, w = 96, h = 62) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.scale(w / FLAG_W, h / FLAG_H); drawDesign(x, dz); return c; };
  const banned = () => { const s = d.l.length ? forbiddenIn(d) : null; el.classList.toggle('fz-bad', !!s); if (s) { note = t.banned.replace('{s}', s[l]); $('.fz-note').textContent = note; } return !!s; };
  const paint = () => {
    drawDesign(g, d);
    if (cur >= 0 && d.l[cur]) { const [s, x, y, w, h, rot, k] = d.l[cur]; g.save(); g.translate(x * FLAG_W, y * FLAG_H); g.rotate((rot * Math.PI) / 180); g.transform(1, 0, Math.tan((k * Math.PI) / 180), 1, 0, 0); g.scale(w * FLAG_W, h * FLAG_H); g.lineWidth = 2 / Math.max(w * FLAG_W, h * FLAG_H); g.setLineDash([0.04, 0.03]); g.strokeStyle = '#fff'; g.strokeRect(-0.5, -0.5, 1, 1); g.restore(); }
    pg.clearRect(0, 0, pc.width, pc.height); pg.fillStyle = '#6b6b66'; pg.fillRect(0, 0, 12, pc.height); pg.save(); pg.translate(12, 8); pg.scale((pc.width - 24) / FLAG_W, (pc.height - 40) / FLAG_H); drawDesign(pg, d); pg.restore();
  };
  const ranges = [['x', 'x', 1, -0.2, 1.2, 0.005, 1], ['y', 'y', 2, -0.2, 1.2, 0.005, 1], ['w', 'w', 3, 0.02, 2, 0.005, 1], ['h', 'h', 4, 0.02, 2, 0.005, 1], ['rot', 'rot', 5, -180, 180, 1, 1], ['k', 'k', 6, -60, 60, 1, 1], ['o', 'o', 8, 0.1, 1, 0.01, 1]];
  const drawUi = () => {
    $('.fz-sh').innerHTML = SHAPE_IDS.map((id) => `<button type="button" data-sh="${id}" class="${id === shape ? 'on' : ''}" title="${SHAPES[id][l === 'de' ? 0 : 1]}"><canvas width="40" height="40"></canvas></button>`).join('');
    $('.fz-sh').querySelectorAll('button').forEach((b) => { const x = b.firstChild.getContext('2d'); x.translate(20, 20); x.scale(30, 30); SHAPES[b.dataset.sh][2](x); x.fillStyle = '#dfe8ef'; x.fill('evenodd'); });
    $('.fz-n').textContent = `${d.l.length}/${MAX_LAYERS}`;
    $('.fz-ly').innerHTML = d.l.map((a, i) => `<button type="button" data-ly="${i}" class="${i === cur ? 'on' : ''}"><i style="background:${a[7]}"></i>${i + 1} · ${SHAPES[a[0]][l === 'de' ? 0 : 1]}</button>`).reverse().join('');
    $('[data-bg]').value = d.b;
    const a = d.l[cur];
    $('.fz-ed').innerHTML = a ? `<h3>${SHAPES[a[0]][l === 'de' ? 0 : 1]}</h3><label class="fz-c"><input type="color" data-f="7" value="${a[7]}">${t.col}</label>` + ranges.map(([k, , i, lo, hi, st]) => `<label class="fz-s"><span>${t[k]}</span><input type="range" data-f="${i}" min="${lo}" max="${hi}" step="${st}" value="${a[i]}"></label>`).join('') : `<p class="fz-hint">${t.pick}</p>`;
    $('.fz-sl').innerHTML = store.slots.map((s, i) => `<button type="button" data-sl="${i}" class="${i === slot ? 'on' : ''}"><span class="fz-th"></span><b>${t.slot} ${i + 1}</b><em>${i === store.sel ? t.using : s ? '' : t.empty}</em></button>`).join('');
    $('.fz-sl').querySelectorAll('button').forEach((b) => { const s = store.slots[+b.dataset.sl]; if (s) b.querySelector('.fz-th').appendChild(thumb(s)); });
    $('.fz-note').textContent = note || (store.sel < 0 ? t.none : `${t.using}: ${t.slot} ${store.sel + 1}`);
    paint(); banned();
  };
  const add = (id) => { if (d.l.length >= MAX_LAYERS) { note = t.full; return drawUi(); } snap(); note = ''; d.l.push(newLayer(id, ['#e8c33a', '#d8403a', '#f2f2f2', '#2f78ff', '#3aa655'][d.l.length % 5])); cur = d.l.length - 1; drawUi(); };
  // undo / redo: a copy of (design, chosen layer) before every change; a slider drag or a colour pick is one step
  const past = [], future = [], copy = () => JSON.stringify({ d, cur });
  const snap = () => { const s = copy(); if (past[past.length - 1] !== s) { past.push(s); if (past.length > 100) past.shift(); } future.length = 0; };
  const restore = (s) => { const o = JSON.parse(s); d = o.d; cur = o.cur; };
  const undo = () => { if (!past.length) return; future.push(copy()); restore(past.pop()); drawUi(); };
  const redo = () => { if (!future.length) return; past.push(copy()); restore(future.pop()); drawUi(); };
  let gesture = false;
  const DEF = (a) => [null, 0.5, 0.5, a[0] === 'rect' ? 0.5 : 0.3, a[0] === 'rect' ? 0.35 : 0.46, 0, 0, null, 1];
  const act = {
    undo, redo,
    up() { if (cur >= 0 && cur < d.l.length - 1) { [d.l[cur], d.l[cur + 1]] = [d.l[cur + 1], d.l[cur]]; cur++; } },
    down() { if (cur > 0) { [d.l[cur], d.l[cur - 1]] = [d.l[cur - 1], d.l[cur]]; cur--; } },
    dup() { if (cur >= 0 && d.l.length < MAX_LAYERS) { const c = cleanLayer([...d.l[cur]]); c[1] += 0.03; c[2] += 0.03; d.l.splice(cur + 1, 0, c); cur++; } },
    rm() { if (cur >= 0) { d.l.splice(cur, 1); cur = Math.min(cur, d.l.length - 1); } },
    clear() { d = newDesign(); cur = -1; },
    save() { if (banned()) return; store.slots[slot] = JSON.parse(JSON.stringify(d)); saveStore(store); note = `${t.saved} ${slot + 1}`; },
    use() { if (banned()) return; store.slots[slot] = JSON.parse(JSON.stringify(d)); store.sel = store.sel === slot ? -1 : slot; saveStore(store); note = ''; },
  };
  const close = () => { el.remove(); document.removeEventListener('keydown', onKey, true); back?.(); };
  const onKey = (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); close(); }
    else if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'z' || e.key === 'Z' || e.key === 'y' || e.key === 'Y')) { e.preventDefault(); e.stopPropagation(); (e.key.toLowerCase() === 'y' || e.shiftKey ? redo : undo)(); }
  };
  document.addEventListener('keydown', onKey, true);
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('fz-x')) return close();
    if (b.dataset.sh) { shape = b.dataset.sh; return add(shape); }
    if (b.dataset.ly) { cur = +b.dataset.ly; return drawUi(); }
    if (b.dataset.sl) { slot = +b.dataset.sl; const s = store.slots[slot]; if (s) { snap(); d = JSON.parse(JSON.stringify(s)); cur = d.l.length - 1; } note = ''; return drawUi(); }
    if (b.dataset.a) { if (!['undo', 'redo', 'save', 'use'].includes(b.dataset.a)) snap(); act[b.dataset.a](); if (b.dataset.a !== 'undo' && b.dataset.a !== 'redo') drawUi(); }
  });
  el.addEventListener('input', (e) => {
    const i = e.target;
    if (!gesture) { snap(); gesture = true; }
    if (i.dataset.bg !== undefined) { d.b = i.value; return paint(); }
    if (i.dataset.f && d.l[cur]) { const n = +i.dataset.f; d.l[cur][n] = n === 7 ? i.value : +i.value; const li = el.querySelector('.fz-ly .on i'); if (li && n === 7) li.style.background = i.value; paint(); }
  });
  el.addEventListener('change', () => { gesture = false; banned(); });
  el.addEventListener('dblclick', (e) => { // a slider goes back to its default
    const i = e.target; if (i.type !== 'range' || !d.l[cur]) return;
    const n = +i.dataset.f, v = DEF(d.l[cur])[n]; snap(); d.l[cur][n] = v; i.value = v; paint();
  });
  // drag on the canvas: moves the chosen layer; a click picks the top layer under the pointer
  const pos = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * FLAG_W, ((e.clientY - r.top) / r.height) * FLAG_H]; };
  const hit = (px, py) => {
    for (let i = d.l.length - 1; i >= 0; i--) {
      const [s, x, y, w, h, rot, k] = d.l[i]; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.translate(x * FLAG_W, y * FLAG_H); g.rotate((rot * Math.PI) / 180); g.transform(1, 0, Math.tan((k * Math.PI) / 180), 1, 0, 0); g.scale(w * FLAG_W, h * FLAG_H);
      SHAPES[s][2](g); const inn = g.isPointInPath(px, py, 'evenodd'); g.restore(); if (inn) return i;
    }
    return -1;
  };
  let drag = null;
  cv.addEventListener('pointerdown', (e) => {
    const [px, py] = pos(e), h = hit(px, py);
    if (h >= 0) cur = h; if (cur < 0 || !d.l[cur]) return drawUi();
    snap(); drag = { px, py, x: d.l[cur][1], y: d.l[cur][2] }; cv.setPointerCapture(e.pointerId); drawUi();
  });
  cv.addEventListener('pointermove', (e) => { if (!drag) return; const [px, py] = pos(e); const a = d.l[cur]; a[1] = Math.round((drag.x + (px - drag.px) / FLAG_W) * 1000) / 1000; a[2] = Math.round((drag.y + (py - drag.py) / FLAG_H) * 1000) / 1000; const sx = el.querySelector('[data-f="1"]'), sy = el.querySelector('[data-f="2"]'); if (sx) sx.value = a[1]; if (sy) sy.value = a[2]; paint(); });
  cv.addEventListener('pointerup', () => { drag = null; });
  drawUi();
  return el;
}

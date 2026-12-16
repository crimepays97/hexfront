// color-picker.js - colour wheel in the options menu (gear): one small swatch per colour (UI, own, enemy);
// a click on a swatch opens the wheel under the rows. Angle = hue, distance from the centre = saturation, slider = brightness.
// The UI colour only uses hue and saturation (the theme keeps its own lightness), so its slider stays hidden.
import { current, DEFAULTS, setColor, resetColor, toHsv, fromHsv, onChange, isEnemyFixed, fixEnemy } from './colors.js';

const $ = (id) => document.getElementById(id);
const SIZE = 132, C = SIZE / 2, R = C - 6;
const UI_V = toHsv(DEFAULTS.ui).v;

/** Wheel image for one brightness (cached: only the slider changes it). */
const wheels = new Map();
function wheel(ctx, v) {
  const key = Math.round(v * 100);
  if (wheels.has(key)) return wheels.get(key);
  const img = ctx.createImageData(SIZE, SIZE), d = img.data;
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const dx = x + 0.5 - C, dy = y + 0.5 - C, r = Math.hypot(dx, dy), i = (y * SIZE + x) * 4;
    if (r > R) { d[i + 3] = 0; continue; }
    let h = (Math.atan2(dy, dx) * 180) / Math.PI;
    if (h < 0) h += 360;
    const hex = fromHsv(h, r / R, v);
    d[i] = parseInt(hex.slice(1, 3), 16); d[i + 1] = parseInt(hex.slice(3, 5), 16); d[i + 2] = parseInt(hex.slice(5, 7), 16);
    d[i + 3] = r > R - 1 ? Math.round(255 * (R - r + 1)) : 255; // soft edge
  }
  wheels.set(key, img);
  return img;
}

export function mountColorPickers(store) {
  const cv = $('colWheel'), ctx = cv.getContext('2d'), pop = $('colPop'), slider = $('colV'), valRow = $('colVal');
  const swatches = [...document.querySelectorAll('#optMenu .sw')];
  let kind = null, hsv = { h: 0, s: 0, v: 1 }, queued = false;

  const draw = () => {
    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.putImageData(wheel(ctx, hsv.v), 0, 0);
    const a = (hsv.h * Math.PI) / 180, x = C + Math.cos(a) * hsv.s * R, y = C + Math.sin(a) * hsv.s * R;
    ctx.lineWidth = 3; ctx.strokeStyle = '#000'; ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.stroke();
    ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.stroke();
  };
  const sync = () => {
    for (const b of swatches) { b.style.background = current[b.dataset.k]; b.classList.toggle('on', b.dataset.k === kind && !pop.hidden); }
  };
  const open = (k) => {
    kind = k;
    hsv = toHsv(current[k]);
    if (k === 'ui') hsv.v = UI_V;
    valRow.hidden = k === 'ui';
    $('colFixRow').hidden = k !== 'enemy';
    $('colFix').checked = isEnemyFixed();
    slider.value = String(Math.round(hsv.v * 100));
    pop.hidden = false;
    draw(); sync();
  };
  // apply at most once per frame: the field and the bases are rebuilt for the team colours
  const apply = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; if (kind) setColor(kind, fromHsv(hsv.h, hsv.s, hsv.v), store); });
  };
  const pick = (e) => {
    const r = cv.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * SIZE - C, y = ((e.clientY - r.top) / r.height) * SIZE - C;
    let h = (Math.atan2(y, x) * 180) / Math.PI;
    if (h < 0) h += 360;
    hsv.h = h; hsv.s = Math.min(1, Math.hypot(x, y) / R);
    draw(); apply();
  };

  for (const b of swatches) b.onclick = (e) => { e.stopPropagation(); if (!pop.hidden && kind === b.dataset.k) { pop.hidden = true; sync(); } else open(b.dataset.k); };
  cv.onpointerdown = (e) => { cv.setPointerCapture(e.pointerId); pick(e); };
  cv.onpointermove = (e) => { if (cv.hasPointerCapture(e.pointerId)) pick(e); };
  slider.oninput = () => { hsv.v = Number(slider.value) / 100; draw(); apply(); };
  $('colReset').onclick = () => { if (!kind) return; resetColor(kind, store); open(kind); };
  $('colFix').onchange = () => fixEnemy($('colFix').checked, store);
  onChange(sync);
  sync();
}

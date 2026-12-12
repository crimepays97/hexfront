// Tablet instruments: seven-segment money display and the state machines of the four desk keys.
// Pure functions, no DOM; drawSegments only touches the 2D context it is given.
// Cap and thresholds must match src/game/rules.ts (START_MONEY 10_000_000, cheapest item 10_000).

export const MONEY_CAP = 999_999_999; // 999.999 MIO
export const LOW_MONEY = 10_000; // below the cheapest item: shown red
export const SPEED_NEEDED = 2;

/** Splits a money value into 6 digits (3 before, 3 after the point) and a unit. TSD shows single dollars, MIO shows thousands. null -> display off. */
export function splitMoney(value) {
  if (value === null || value === undefined || Number.isNaN(value)) return { digits: 'aus', unit: null };
  const v = Math.min(Math.max(Math.floor(value), 0), MONEY_CAP);
  const mio = v >= 1_000_000;
  const n = mio ? Math.floor(v / 1_000) : v; // thousandths of the unit, truncated
  const s = String(n).padStart(6, '0');
  return { digits: `${s.slice(0, 3)}.${s.slice(3)}`, unit: mio ? 'MIO' : 'TSD' };
}

// Segments a-g as in the usual layout: a top, b top right, c bottom right, d bottom, e bottom left, f top left, g middle.
export const SEGMENTS = {
  0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg',
};

const ON = '#3dff5e'; // LED clock look: bright green on a dark green panel
const OFF = 'rgba(61,255,94,0.07)';
const PANEL = '#04160a';
const SLANT = 0.16; // italic lean of the digits
const RED_ON = '#f55';
const RED_OFF = 'rgba(255,85,85,0.10)';

function segPath(ctx, seg, x, y, w, h, t) {
  const m = h / 2;
  const hz = (yy) => { ctx.moveTo(x + t, yy); ctx.lineTo(x + w - t, yy); };
  const g = t * 0.6;
  ctx.beginPath();
  const bar = (x0, y0, x1, y1) => {
    // thin hexagon-ish bar
    const horiz = y0 === y1;
    if (horiz) {
      ctx.moveTo(x0, y0); ctx.lineTo(x0 + g, y0 - g); ctx.lineTo(x1 - g, y0 - g);
      ctx.lineTo(x1, y0); ctx.lineTo(x1 - g, y0 + g); ctx.lineTo(x0 + g, y0 + g);
    } else {
      ctx.moveTo(x0, y0); ctx.lineTo(x0 + g, y0 + g); ctx.lineTo(x0 + g, y1 - g);
      ctx.lineTo(x0, y1); ctx.lineTo(x0 - g, y1 - g); ctx.lineTo(x0 - g, y0 + g);
    }
    ctx.closePath();
  };
  void hz;
  const l = x + t, r = x + w - t, top = y + t, mid = y + m, bot = y + h - t;
  if (seg === 'a') bar(l + g, top, r - g, top);
  if (seg === 'g') bar(l + g, mid, r - g, mid);
  if (seg === 'd') bar(l + g, bot, r - g, bot);
  if (seg === 'f') bar(l, top + g, l, mid - g);
  if (seg === 'b') bar(r, top + g, r, mid - g);
  if (seg === 'e') bar(l, mid + g, l, bot - g);
  if (seg === 'c') bar(r, mid + g, r, bot - g);
  ctx.fill();
}

function drawChar(ctx, ch, x, y, w, h, on, off) {
  const t = Math.max(2, w * 0.12);
  const lit = SEGMENTS[ch] || '';
  for (const s of 'abcdefg') {
    const isLit = lit.includes(s);
    ctx.fillStyle = isLit ? on : off;
    ctx.shadowColor = on; ctx.shadowBlur = isLit ? Math.max(3, w * 0.25) : 0;
    segPath(ctx, s, x, y, w, h, t);
  }
}

/** Draws 6 seven-segment digits with decimal point and two small unit fields TSD / MIO. */
export function drawSegments(ctx, w, h, value, opts = {}) {
  const { digits, unit } = splitMoney(value);
  const isOff = unit === null;
  const red = !isOff && value < LOW_MONEY;
  const on = opts.on || (red ? RED_ON : ON);
  const off = opts.off || (red ? RED_OFF : OFF);
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = PANEL; // dark panel like an LED clock
  const pr = Math.min(h * 0.12, 14);
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(0, 0, w, h, pr); else ctx.rect(0, 0, w, h);
  ctx.fill();
  const unitW = w * 0.17;
  const areaW = w - unitW - w * 0.08 - h * 0.8 * SLANT;
  const cw = areaW / 7.2; // one extra cell on the left for the dollar sign
  const gap = cw * 0.12;
  const dh = h * 0.72;
  const y = (h - dh) / 2;
  let x = w * 0.04;
  ctx.save();
  ctx.translate(0, y + dh); ctx.transform(1, 0, -SLANT, 1, 0, 0); ctx.translate(0, -(y + dh)); // lean the digits
  { // dollar sign in LED style: an S of segments with a bar through it
    const lw = cw - gap, t = Math.max(2, lw * 0.12);
    drawChar(ctx, '5', x, y, lw, dh, isOff ? off : on, off);
    ctx.fillStyle = isOff ? off : on;
    ctx.shadowColor = on; ctx.shadowBlur = isOff ? 0 : Math.max(3, lw * 0.25);
    ctx.fillRect(x + lw / 2 - t / 2, y - dh * 0.07, t, dh * 1.14);
    x += cw * 1.05;
  }
  const chars = isOff ? ['', '', '', '', '', ''] : digits.replace('.', '').split('');
  chars.forEach((c, i) => {
    drawChar(ctx, c, x, y, cw - gap, dh, on, off);
    x += cw;
    if (i === 2) {
      ctx.fillStyle = isOff ? off : on;
      ctx.beginPath();
      ctx.arc(x - gap * 0.2, y + dh - cw * 0.08, Math.max(2, cw * 0.08), 0, Math.PI * 2);
      ctx.fill();
      x += cw * 0.3;
    }
  });
  ctx.restore();
  ctx.shadowBlur = 0;
  const ux = w - unitW;
  const uh = h * 0.3;
  ['TSD', 'MIO'].forEach((u, i) => {
    const lit = unit === u;
    ctx.fillStyle = lit ? on : off;
    ctx.font = `bold ${Math.floor(uh * 0.7)}px monospace`;
    ctx.textBaseline = 'middle';
    ctx.fillText(u, ux, h * (i ? 0.68 : 0.32));
  });
}

/** BEREIT key: locked | armed | down | waiting | both. */
export function readyKeyState({ seat, ph, ready, oppReady, oppOnline, units }) {
  if (seat === null || seat === undefined || ph !== 'dep') return 'locked';
  if (!ready) return units >= 1 ? 'armed' : 'locked';
  if (oppReady) return 'both';
  return oppOnline ? 'down' : 'waiting';
}

/** TEMPO key: state locked | armed | pressed | active, counter text 'n von 2'. */
export function speedKeyState({ seat, ph, votes, mine }) {
  const n = Math.min(Math.max(votes || 0, 0), SPEED_NEEDED);
  const label = `${n} von ${SPEED_NEEDED}`;
  if (seat === null || seat === undefined || ph !== 'bat') return { state: 'locked', votes: n, label };
  if (n >= SPEED_NEEDED) return { state: 'active', votes: n, label };
  return { state: mine ? 'pressed' : 'armed', votes: n, label };
}

/** RUECKGAENGIG key: locked | armed. */
export function undoKeyState({ seat, ph, canUndo, ready }) {
  if (seat === null || seat === undefined || ph !== 'dep' || ready || !canUndo) return 'locked';
  return 'armed';
}

/** NEUES SPIEL key: locked | armed. */
export function newGameKeyState({ seat, ph }) {
  return seat !== null && seat !== undefined && ph === 'over' ? 'armed' : 'locked';
}

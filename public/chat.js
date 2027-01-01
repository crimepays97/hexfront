// chat.js - the text chat with the opponent (Bene 31.12.2026): a small, almost transparent window at the left edge. Enter opens it, Enter sends, Esc closes.
// Only drawn while another human is in the match; the server (game-room.ts, `chat`) checks length and pace, keeps nothing and sends each line to everyone in the room.
export const CHAT = { max: 160, keep: 40, show: 12_000, fade: 700, gap: 800 }; // show: ms a line stays readable while the window is closed
const T = { de: { hint: 'Enter: Chat', name: 'Chat' }, en: { hint: 'Enter: chat', name: 'Chat' } };

/** Where the window stands, in px. money, cards: the boxes of the money panel and of the own situation cards ({ left, right, top, bottom }) or null. */
export function chatSpot(money, cards, w, h) {
  const IN = 34, GAP = 8, base = money && money.top > 120 ? money.top - GAP : h - 260, left = Math.max(GAP, Math.min(money?.left ?? GAP, w - 308));
  const over = cards && cards.left < left + 300 && cards.right > left, room = base - IN - (over ? cards.bottom + GAP : 56);
  if (!over || room >= 64) return { left: Math.round(left), bottom: Math.round(h - base), log: Math.round(Math.max(24, Math.min(150, room))) };
  return { left: Math.round(cards.right + GAP), bottom: Math.round(h - base), log: Math.round(Math.max(24, Math.min(150, base - IN - 150))) };
}

/** opts.on(): may the window be there now; opts.send(text): false when it could not go out; opts.color(seat); opts.lang(); opts.heard(): a line of someone else came; opts.free(): Enter is not bound to a card. */
export function createChat(opts, doc = document) {
  const el = doc.createElement('div'); el.id = 'chat'; el.hidden = true;
  const log = doc.createElement('div'); log.className = 'ch-log'; log.setAttribute('role', 'log'); log.setAttribute('aria-live', 'polite');
  const inp = doc.createElement('input'); inp.type = 'text'; inp.maxLength = CHAT.max; inp.autocomplete = 'off'; inp.enterKeyHint = 'send';
  el.append(log, inp); doc.body.append(el);
  let sentAt = 0;
  const close = () => { inp.blur(); };
  inp.addEventListener('focus', () => { el.classList.add('ch-open'); inp.placeholder = ''; log.scrollTop = log.scrollHeight; });
  inp.addEventListener('blur', () => { el.classList.remove('ch-open'); update(); log.scrollTop = log.scrollHeight; });
  inp.addEventListener('keydown', (e) => {
    e.stopPropagation(); // letters are text here, not keys of the game
    if (e.isComposing) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const text = inp.value.trim(), now = Date.now();
    if (!text) { close(); return; }
    if (now - sentAt < CHAT.gap || opts.send(text) === false) return; // too quick, or no connection: the text stays
    sentAt = now; inp.value = ''; close();
  });
  addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.repeat || e.isComposing || e.ctrlKey || e.metaKey || e.altKey || el.hidden || !opts.free()) return;
    const t = e.target;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable || (t.tagName === 'BUTTON' && t.matches(':focus-visible'))) return; // a button chosen with the keyboard is pressed by Enter
    e.preventDefault(); e.stopImmediatePropagation(); inp.focus();
  }, true);
  /** Always above the money panel, wherever the player has put it, and never on the situation cards (situation-ui.js .sitdock, from the top down at the same edge): under them while
   *  there is room, else beside them. On the result page at the bottom left. */
  function place() {
    if (el.hidden) return;
    const end = !!doc.getElementById('svEnd'), rect = (e) => { const r = e?.getBoundingClientRect(); return r && r.width > 0 && r.height > 0 ? r : null; };
    el.classList.toggle('ch-end', end);
    const p = end ? null : chatSpot(rect(doc.getElementById('cMain')), rect(doc.querySelector('.sitdock.sd-me')), innerWidth, innerHeight);
    const z = +getComputedStyle(el).zoom || 1;
    el.style.left = p ? `${p.left / z}px` : ''; el.style.bottom = p ? `${p.bottom / z}px` : ''; log.style.maxHeight = p ? `${Math.min(150, p.log / z)}px` : '';
  }
  setInterval(place, 400); addEventListener('resize', place);
  function update() {
    const on = !!opts.on(), t = T[opts.lang()] ?? T.de;
    if (el.hidden === on) { el.hidden = !on; if (on) place(); else close(); }
    if (doc.activeElement !== inp && inp.placeholder !== t.hint) inp.placeholder = t.hint;
    if (inp.getAttribute('aria-label') !== t.name) inp.setAttribute('aria-label', t.name);
  }
  /** One line from the server. */
  function add({ seat, name, text }, mine) {
    if (!opts.on()) return;
    const row = doc.createElement('p'), who = doc.createElement('b');
    who.textContent = name; who.style.color = `color-mix(in srgb, ${opts.color(seat)} 60%, #fff)`; row.append(who, ' ', String(text)); // text nodes only: nothing a player writes becomes markup
    log.append(row); while (log.children.length > CHAT.keep) log.firstChild.remove();
    log.scrollTop = log.scrollHeight;
    setTimeout(() => { row.classList.add('ch-old'); if (doc.activeElement !== inp) log.scrollTop = log.scrollHeight; }, CHAT.show);
    if (!mine) opts.heard?.();
  }
  return { el, add, update };
}

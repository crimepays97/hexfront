// pick.js - Fraktionswahl nach "Bereit" (Server-Phase "pick"): ein Overlay über dem sichtbaren Spielfeld, 30 s Zeit.
// Wer bis dahin nicht gewählt hat, bekommt vom Server eine zufällige Fraktion; dann beginnt das Spiel.
import { VIP, vipText } from './vip.js';
import { BOSS } from './sim.js';
import { bossShare } from './houses.js';
import { FACTION_IDS, PLAYABLE_IDS, FACTION_SOON, FACTIONS, LORE, DIFF_TXT, loreHtml, logoSvg } from './factions.js';

const T = {
  de: { bot: 'Bot spielt', lot: 'Zufall', style: 'Spielstil', eco: 'Wirtschaft', army: 'Einheiten', head: 'Wähle deine Fraktion', sub: 'Sie bestimmt, wie du dieses Spiel spielst.', go: 'Wählen', soon: 'Folgt noch', lock: 'Bald verfügbar', perks: 'Vorteile', units: 'Spezialeinheiten', res: 'Eigene Ressource', bld: 'Eigene Gebäude', wait: 'Gewählt. Warte auf den Gegner …', rnd: 'Ohne Wahl entscheidet das Los.', s: 's', col: 'Deine Farbe', own: 'Eigene Mischung', first: 'Erst die Farbe wählen, dann die Fraktion. Im Spiel bleibt sie fest.', turn: 'Du bist dran', theirs: (n) => `${n} wählt …`, drawnYou: 'Ausgelost: Du wählst zuerst.', drawnFoe: (n) => `Ausgelost: ${n} wählt zuerst.`, both: 'Beide Fraktionen stehen', next: 'Gleich geht es weiter.', taken: (n) => `Wahl von ${n}`, foe: 'Gegner' },
  en: { bot: 'Bot plays', lot: 'Random', style: 'Playstyle', eco: 'Economy', army: 'Units', head: 'Choose your faction', sub: 'It decides how you play this game.', go: 'Choose', soon: 'Still to come', lock: 'Coming soon', perks: 'Advantages', units: 'Special units', res: 'Own resource', bld: 'Own buildings', wait: 'Chosen. Waiting for the opponent …', rnd: 'Without a choice, lots are drawn.', s: 's', col: 'Your colour', own: 'Custom mix', first: 'Choose the colour first, then the faction. It stays fixed during the game.', turn: 'Your turn', theirs: (n) => `${n} is choosing …`, drawnYou: 'Drawn by lot: you choose first.', drawnFoe: (n) => `Drawn by lot: ${n} chooses first.`, both: 'Both factions are set', next: 'The game goes on in a moment.', taken: (n) => `${n}'s choice`, foe: 'Opponent' },
};
/** Where the new "Classic" (room with `alt`) counts differently: these economy lines replace the ones above (test/pick-texts.test.ts). */
export const ALT_ECO = {
  krasny: {
    de: ['Ölverkaufspreis: 400 %, Grundeinkommen 1.000 $/s', 'Arbeiter steigern Ölproduktion', 'Exklusiv: Bohrturm Lvl. 7', 'Gazprom-Aktien: Einkommen je Bohrturmstufe'],
    en: ['Oil selling price: 400%, base income 1,000 $/s', 'Workers raise oil production', 'Exclusive: oil tower level 7', 'Gazprom shares: income per oil tower level'],
  },
  cartel: {
    de: ['Keine Arbeiter, Grundeinkommen 500 $/s', 'Erpresser kassieren 200 $/s in gehaltenen Häusern', 'Kartellboss im Haus: +10 bis 30 % Einkommen', 'Exklusiv: Drogenlabor'],
    en: ['No workers, base income 500 $/s', 'Extortioners collect 200 $/s in held houses', 'Cartel boss in a house: +10 to 30% income', 'Exclusive: drug lab'],
  },
};
/** In the new "Classic" every faction has a VIP (vip.js); La Familia names hers among the economy lines above. */
export const vipLine = (id, lang) => (lang === 'de' ? `${vipText(id, lang).who} im Haus: +${bossShare(BOSS.income, lang, 'any')} % Einkommen` : `${vipText(id, lang).who} in a house: +${bossShare(BOSS.income, lang, 'any')}% income`);
export const PICK_SECONDS = 30;
const PICK_LOW = 5; // the last seconds without a choice
/** May this seat choose now? Without a draft always; in a ranked draft only on its own turn. */
export const myTurn = (o) => !o.draft || (!o.draft.done && o.draft.turn === o.seat);
// the own colour is chosen here, before the game, and nowhere else; the last one used is preselected
export const PICK_COLORS = ['#2f78ff', '#ff3b3b', '#22aa44', '#ffaa00', '#a855f7', '#00c2c7', '#ff66b3', '#f4f4f4'];
let el = null, timer = 0, shown = '', last = null;
const PHI_Y = 0.381966; // Bene 23.12.2026: the centre of each faction logo lies on the golden section (38.2 % of the card height from the top)
/** Stretches the cards down to the window and pushes the logos down (the text rows follow) until their centre sits at PHI_Y of the card height; if the text does not fit, nothing is moved. */
function goldenLogos() {
  if (!el) return;
  const cards = [...el.querySelectorAll('.fc-b')], logos = cards.map((c) => c.querySelector('.fc-logo')).filter(Boolean);
  if (!cards.length || !logos.length) return;
  const reset = () => { cards.forEach((c) => { c.style.height = ''; }); logos.forEach((l) => { l.style.marginTop = ''; }); };
  reset();
  if (!matchMedia('(min-width:1101px)').matches) return;
  const top = cards[0].getBoundingClientRect().top, need = cards[0].getBoundingClientRect().height;
  const w = el.querySelector('.pk-w'), room = w ? w.offsetHeight + parseFloat(getComputedStyle(el).rowGap || 0) : 0; // the hint line under the cards keeps its place
  const H = el.clientHeight - top - parseFloat(getComputedStyle(el).paddingBottom) - room;
  const lh = logos[0].getBoundingClientRect().height, pad = parseFloat(getComputedStyle(cards[0]).paddingTop) || 0;
  const m = PHI_Y * H - lh / 2 - pad;
  if (m <= 0) return;
  cards.forEach((c) => { c.style.height = H + 'px'; });
  logos.forEach((l) => { l.style.marginTop = m + 'px'; });
  const at = () => { const r = cards[0].getBoundingClientRect(), g = logos[0].getBoundingClientRect(); return g.top + g.height / 2 - r.top; };
  const off = at() - PHI_Y * cards[0].getBoundingClientRect().height; // measured, not computed: borders and rounding
  if (Math.abs(off) > 0.5) logos.forEach((l) => { l.style.marginTop = Math.max(0, m - off) + 'px'; });
  if (cards[0].scrollHeight > H + 1 || el.scrollHeight > el.clientHeight + 1) reset(); // no room: leave everything as it was
  void need;
}

// one tall card per faction with everything on it: the choice is a way of playing, not a badge
// What a card tells (Bene 22.12.2026, V591): the playstyle in two blocks, economy and units. The numbers are checked against the game in test/pick-texts.test.ts.
export const STYLE = {
  aegis: {
    de: { eco: ['Mikrochips für Panzer, Luftwaffe und Javelin nötig', 'Eigene Chipfabrik liefert nur die Hälfte'], army: ['Solider Allrounder mit Panzern und Luftwaffe', 'Exklusiv: Sanitäts-LKW und Nordstar'] },
    en: { eco: ['Microchips needed for tanks, aircraft and Javelin', 'Own chip factory delivers only half'], army: ['Solid all-rounder with tanks and aircraft', 'Exclusive: medic truck and Nordstar'] },
  },
  cartel: {
    de: { eco: ['Keine Arbeiter, dafür +2.000 $/s Grundeinkommen', 'Erpresser kassieren 250 $/s in gehaltenen Häusern', 'Kartellboss im Haus: +20 % Einkommen', 'Exklusiv: Drogenlabor'], army: ['Schnell und billig, auf Stadtkontrolle angewiesen', 'Bestochenes Militär: Panzer und Hubschrauber'] },
    en: { eco: ['No workers, but +2,000 $/s base income', 'Extortioners collect 250 $/s in held houses', 'Cartel boss in a house: +20% income', 'Exclusive: drug lab'], army: ['Fast and cheap, dependent on holding the town', 'Bribed military: tanks and helicopter'] },
  },
  krasny: {
    de: { eco: ['Ölverkaufspreis: 2.000 %', 'Arbeiter steigern Ölproduktion', 'Exklusiv: Bohrturm Lvl. 7', 'Gazprom-Aktien: Einkommen je Bohrturmstufe'], army: ['Rohe Feuerkraft, schwere Fahrzeuge, auf starke Ölproduktion angewiesen', 'Billige Infanterie'] },
    en: { eco: ['Oil selling price: 2,000%', 'Workers raise oil production', 'Exclusive: oil tower level 7', 'Gazprom shares: income per oil tower level'], army: ['Raw firepower, heavy vehicles, dependent on strong oil production', 'Cheap infantry'] },
  },
  freedom: {
    de: { eco: ['Zwei Arbeiter gratis zum Start', 'Schrott aus Wracks statt Mikrochips', 'Exklusiv: Anwerbekampagne, Einheiten 15 % billiger'], army: ['Guerillakrieg mit improvisierten Fahrzeugen', 'Exklusiv: Tunnel quer durchs Feld'] },
    en: { eco: ['Two free workers at the start', 'Scrap from wrecks instead of microchips', 'Exclusive: recruitment drive, units 15% cheaper'], army: ['Guerrilla war with improvised vehicles', 'Exclusive: tunnels across the field'] },
  },
};
const card = (id, lang, i, alt) => {
  const F = FACTIONS[id], t = F[lang], x = T[lang];
  const sec = (head, body) => (body ? `<span class="fc-s"><em>${head}</em>${body}</span>` : '<span class="fc-s fc-empty"></span>'); // an empty one keeps its row: the same lines of all cards lie side by side
  const lock = FACTION_SOON.includes(id), st = STYLE[id]?.[lang] && { ...STYLE[id][lang], ...(alt && ALT_ECO[id] ? { eco: ALT_ECO[id][lang] } : {}), ...(alt && id !== 'cartel' && VIP[id] ? { army: [...STYLE[id][lang].army, vipLine(id, lang)] } : {}) }, list = (a) => `<span class="fc-l fc-ul">${a.map((v) => `<span>${v}</span>`).join('')}</span>`;
  const lore = LORE[id], dots = lore?.diff ? `<span class="fc-diff" title="${DIFF_TXT[lang][lore.diff]}">${[1, 2, 3].map((n) => `<i class="${n <= lore.diff ? 'on' : ''}"></i>`).join('')}<em>${DIFF_TXT[lang][lore.diff]}</em></span>` : '<span class="fc-diff"></span>';
  return `<button type="button" class="fc-b${lock ? ' fc-lock' : ''}" role="radio" data-fac="${id}"${lock ? ' disabled' : ''} style="--fc:${F.color}">${lock ? `<span class="fc-ribbon">${x.lock}</span>` : ''}${logoSvg(id)}<span class="fc-n">${t.name}</span>${dots}` +
    (st ? sec(x.style, `<b class="fc-k">${x.eco}:</b>${list(st.eco)}`) + sec(x.army, list(st.army)) : sec(x.style, `<span class="fc-soon">${x.soon}</span>`) + sec('', '')) +
    `<span class="fc-go">${lock ? x.lock : `${x.go} <kbd>${i + 1}</kbd>`}</span></button>`;
};

function close() {
  if (el) el.remove();
  removeEventListener('resize', goldenLogos); el = null; clearInterval(timer); timer = 0; shown = ''; last = null;
}

/** o: { show, lang, endAt (local ms), chosen: id | null, color (own, hex), onPick(id), onColor(hex), draft: { first, turn, done } | null (ranked), seat, foe: id | null, foeName, foeColor } */
export function pickUpdate(o) {
  if (!o.show) { close(); return; }
  last = o;
  const lang = o.lang === 'en' ? 'en' : 'de', x = T[lang];
  if (!el) {
    if (navigator.webdriver && !/[?&]pick\b/.test(location.search)) { if (!o.chosen && myTurn(o)) o.onPick(PLAYABLE_IDS[0]); return; } // automated browsers choose at once
    el = document.createElement('div');
    el.id = 'pick';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', x.head);
    el.innerHTML =
      `<div class="pk-top"><div class="fc-h"><b>${x.head}</b><span>${x.sub}</span></div><div class="pk-bar"><i></i></div><div class="pk-s">${PICK_SECONDS}</div></div>` +
      `<div class="pk-bot" role="radiogroup" aria-label="${x.bot}"${o.bot ? '' : ' hidden'}><b>${x.bot}</b><button type="button" role="radio" class="pk-bf" data-bf="">${x.lot}</button>${PLAYABLE_IDS.map((id) => `<button type="button" role="radio" class="pk-bf" data-bf="${id}" style="--fc:${id === 'cartel' ? '#e4e6ea' : FACTIONS[id].color}">${logoSvg(id)}<span>${FACTIONS[id][lang].name}</span></button>`).join('')}</div>` +
      `<div class="pk-col" role="group" aria-label="${x.col}"><b>${x.col}</b>${PICK_COLORS.map((c) => `<button type="button" class="pk-c" data-col="${c}" style="background:${c}" aria-label="${c}"></button>`).join('')}<input type="color" class="pk-own" title="${x.own}" aria-label="${x.own}"></div>` +
      `<div class="fc-row" role="radiogroup" aria-label="${x.head}" style="--n:${PLAYABLE_IDS.length}">${PLAYABLE_IDS.map((id, i) => card(id, lang, i, o.alt)).join('')}</div>` +
      '<div class="pk-w"></div>';
    document.body.appendChild(el);
    requestAnimationFrame(goldenLogos); [300, 900, 2000].forEach((ms) => setTimeout(goldenLogos, ms)); addEventListener('resize', goldenLogos); document.fonts?.ready.then(goldenLogos); // again while the card fades in
    el.addEventListener('mouseover', (e) => { const b = e.target.closest('[data-fac]'); if (b && !b.contains(e.relatedTarget) && !last.chosen && myTurn(last)) last.onHover?.(b.dataset.fac); }); // once per card entered, not for every child
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-fac]:not(:disabled)'); if (b && !last.chosen && myTurn(last)) { last.onPick(b.dataset.fac); } });
    el.addEventListener('click', (e) => { const c = e.target.closest('[data-col]:not(:disabled)'); if (c && !last.chosen) last.onColor(c.dataset.col); });
    el.addEventListener('click', (e) => { const f = e.target.closest('[data-bf]:not(:disabled)'); if (f && !last.chosen) last.onBotFac?.(f.dataset.bf || null); }); // against a bot: its faction, before the own choice
    el.querySelector('.pk-own').addEventListener('change', (e) => { if (!last.chosen) last.onColor(e.target.value); }); // 'change', not 'input': the field is repainted once per choice
    let sec = 0;
    const tick = () => {
      const left = Math.max(0, (last.endAt - Date.now()) / 1000), s = Math.ceil(left);
      if (s !== sec) { sec = s; if (s > 0 && s <= PICK_LOW && !last.chosen && !last.draft?.done && myTurn(last)) last.onLow?.(); } // the clock ticks as the number jumps
      el.querySelector('.pk-s').textContent = Math.ceil(left) + ' ' + x.s;
      el.querySelector('.pk-bar i').style.transform = `scaleX(${Math.min(1, left / (last.draft?.done ? 3 : PICK_SECONDS))})`;
    };
    timer = setInterval(tick, 100); tick();
    addEventListener('keydown', onKey);
  }
  const d = o.draft, mine = myTurn(o);
  const k = (o.chosen || '') + '|' + lang + '|' + o.color + '|' + (o.bot ? o.botFac || 'lot' : '') + '|' + (d ? `${d.first}${d.turn}${d.done ? 1 : 0}|${o.foe || ''}|${o.foeName}|${o.foeColor}` : '');
  if (k !== shown) {
    shown = k;
    el.querySelectorAll('[data-fac]').forEach((b) => { b.setAttribute('aria-checked', String(b.dataset.fac === o.chosen)); b.disabled = !!o.chosen || !mine || FACTION_SOON.includes(b.dataset.fac); });
    // ranked draft: whose turn it is, who was drawn to go first, and the card the opponent has taken
    el.classList.toggle('pk-draft', !!d);
    el.classList.toggle('pk-mine', !!d && mine && !o.chosen);
    const foeName = o.foeName || x.foe;
    if (d) {
      el.querySelector('.fc-h b').textContent = d.done ? x.both : mine && !o.chosen ? x.turn : x.theirs(foeName);
      el.querySelector('.fc-h span').textContent = d.done ? x.next : d.first === o.seat ? x.drawnYou : x.drawnFoe(foeName);
    }
    el.querySelectorAll('[data-fac]').forEach((b) => {
      const theirs = !!d && b.dataset.fac === o.foe;
      b.classList.toggle('pk-foe', theirs);
      let tag = b.querySelector('.pk-tag');
      if (!theirs) { tag?.remove(); return; }
      if (!tag) { tag = document.createElement('span'); tag.className = 'pk-tag'; b.appendChild(tag); }
      tag.textContent = x.taken(foeName); tag.style.setProperty('--foe', o.foeColor); // textContent: the name comes from the other player
    });
    el.querySelector('.pk-bot').hidden = !o.bot;
    el.querySelectorAll('[data-bf]').forEach((b) => { b.setAttribute('aria-checked', String(b.dataset.bf === (o.botFac || ''))); b.disabled = !!o.chosen; });
    el.querySelectorAll('[data-col]').forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset.col === o.color)); b.disabled = !!o.chosen; });
    const own = el.querySelector('.pk-own'); own.value = o.color; own.disabled = !!o.chosen; own.classList.toggle('on', !PICK_COLORS.includes(o.color));
    el.querySelector('.pk-w').textContent = d?.done ? '' : o.chosen ? x.wait : d && !mine ? x.theirs(foeName) : `${x.first} ${x.rnd}`;
  }
}

function onKey(e) {
  if (!el) { removeEventListener('keydown', onKey); return; }
  if (e.ctrlKey || e.metaKey || e.altKey || last.chosen || !myTurn(last)) return;
  const i = Number(e.key) - 1;
  if (i >= 0 && i < PLAYABLE_IDS.length && !FACTION_SOON.includes(PLAYABLE_IDS[i])) { e.preventDefault(); e.stopPropagation(); last.onPick(PLAYABLE_IDS[i]); }
}

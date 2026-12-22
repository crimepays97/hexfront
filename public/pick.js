// pick.js - Fraktionswahl nach "Bereit" (Server-Phase "pick"): ein Overlay über dem sichtbaren Spielfeld, 30 s Zeit.
// Wer bis dahin nicht gewählt hat, bekommt vom Server eine zufällige Fraktion; dann beginnt das Spiel.
import { icon } from './tablet-icons.js';
import { FACTION_IDS, PLAYABLE_IDS, FACTION_SOON, FACTIONS, LORE, DIFF_TXT, loreHtml, logoSvg } from './factions.js';

const T = {
  de: { uniq: 'Das macht uns aus', head: 'Wähle deine Fraktion', sub: 'Sie bestimmt, wie du dieses Spiel spielst.', go: 'Wählen', soon: 'Folgt noch', lock: 'Bald verfügbar', perks: 'Vorteile', units: 'Spezialeinheiten', res: 'Eigene Ressource', bld: 'Eigene Gebäude', wait: 'Gewählt. Warte auf den Gegner …', rnd: 'Ohne Wahl entscheidet das Los.', s: 's', col: 'Deine Farbe', own: 'Eigene Mischung', first: 'Erst die Farbe wählen, dann die Fraktion. Im Spiel bleibt sie fest.' },
  en: { uniq: 'What sets us apart', head: 'Choose your faction', sub: 'It decides how you play this game.', go: 'Choose', soon: 'Still to come', lock: 'Coming soon', perks: 'Advantages', units: 'Special units', res: 'Own resource', bld: 'Own buildings', wait: 'Chosen. Waiting for the opponent …', rnd: 'Without a choice, lots are drawn.', s: 's', col: 'Your colour', own: 'Custom mix', first: 'Choose the colour first, then the faction. It stays fixed during the game.' },
};
export const PICK_SECONDS = 30;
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
// what a card shows: the advantages of the Rebels are left out (Bene 19.12.2026); the symbols of the own resource and the own building
const NO_PERKS = new Set(['freedom']), RES_ICON = { aegis: 'chip', cartel: 'diamond', freedom: 'scrap' }, BLD_ICON = { cartel: 'bunker', freedom: 'tunnel' };

// what makes a faction unique (Bene 22.12.2026, V544): the card shows only this, no lore text; "Kopf|Text" = bold lead + text
const UNIQUE = {
  aegis: {
    de: ['+10 % Lebenspunkte|für alle Einheiten', 'Mikrochips|eigene Ressource: Panzer, Cobra, Mastodon und Bomber brauchen sie', 'Sanitäts-LKW|heilt alle Einheiten in der Nähe, 20 HP/s', 'Luftwaffe|Mosquito, Cobra und der Bomber mit Bombenteppich', 'Schwere Technik|Kampfpanzer und Mastodon, die stärkste Kanone des Spiels', 'Javelin & Scharfschütze|stark gegen Fahrzeuge, mehr Reichweite'],
    en: ['+10 % hit points|for all units', 'Microchips|own resource: tanks, Cobra, Mastodon and bomber need them', 'Medic truck|heals all units nearby, 20 HP/s', 'Air force|Mosquito, Cobra and the carpet-bombing bomber', 'Heavy armour|battle tank and Mastodon, the biggest gun in the game', 'Javelin & sniper|strong against vehicles, longer range'],
  },
  cartel: {
    de: ['Keine Arbeiter|dafür +2.000 $/s Grundeinkommen', 'Erpresser|kassieren 500 $/s in gehaltenen Häusern', 'Kartellboss|zieht ins Haus: +20 % Einkommen, +15 % Feuerrate', 'Schmuggler|rennt durch und zahlt 100.000 $ bar', 'Drogenlabor|15.000 $/s für 2 Mio. $', 'Bestochenes Militär|Búfalo, Matador und Halcón; dazu Biker und Narco-Pickup'],
    en: ['No workers|but +2,000 $/s base income', 'Extortioners|collect 500 $/s in held houses', 'Cartel boss|moves into a house: +20 % income, +15 % fire rate', 'Smuggler|runs through and pays 100,000 $ cash', 'Drug lab|15,000 $/s for 2M $', 'Bribed military|Búfalo, Matador and Halcón; plus bikers and the Narco pickup'],
  },
  krasny: {
    de: ['Öl treibt alles an|Fahrzeuge verbrauchen Öl, ohne Öl stehen sie', 'Bohrturm Stufe 1 zum Start|Stufe 7 mit 80 Öl/s nur hier', 'Jede Bohrturmstufe|bringt zusätzlich Geld pro Sekunde', 'K2-Volga|Scud mit 2000 Reichweite, auf Wunsch mit Atomsprengkopf', 'Babushka|Raketensalve, Zar-Panzer, Lobster-Flammpanzer', 'Rekruten-Trupp|drei Mann je Karte'],
    en: ['Oil drives everything|vehicles burn oil, without it they stop', 'Derrick level 1 at start|level 7 with 80 oil/s only here', 'Every derrick level|also adds money per second', 'K2-Volga|Scud with 2000 range, with a nuclear warhead on demand', 'Babushka|rocket salvos, Zar tank, Lobster flame tank', 'Recruit squad|three men per card'],
  },
  freedom: {
    de: ['Zwei Arbeiter gratis|und +100 Reichweite für alle Einheiten', 'Schrott|eigene Ressource: Einheiten plündern Wracks', 'Tunnel|Eingang, Ausgang überall im Feld, Infanterie läuft doppelt so schnell', 'Großer Tunnelausgang|neuer Spawn-Punkt mitten im Feld', 'Improvisierte Fahrzeuge|Technical, Panzerkarre, Planierpanzer, DIY-Hubschrauber', 'Berittene, Molotow, Panzerfaust|und 20 % billiger durch die Anwerbekampagne'],
    en: ['Two free workers|and +100 range for all units', 'Scrap|own resource: units loot wrecks', 'Tunnels|entrance, exit anywhere on the field, infantry runs twice as fast', 'Big tunnel exit|a new spawn point in the middle of the field', 'Improvised vehicles|technical, armoured wreck-cart, bulldozer tank, DIY helicopter', 'Riders, Molotov, Panzerfaust|and 20 % cheaper through the recruitment drive'],
  },
};
const card = (id, lang, i) => {
  const F = FACTIONS[id], t = F[lang], x = T[lang];
  const open = (v) => /^(Platzhalter|Placeholder)/.test(v), one = (v) => (open(v) ? `<span class="fc-soon">${x.soon}</span>` : `<span>${v}</span>`);
  const sec = (head, body) => (body ? `<span class="fc-s"><em>${head}</em>${body}</span>` : '<span class="fc-s fc-empty"></span>'); // an empty one keeps its row: the same lines of all cards lie side by side
  const named = (v, ic) => (open(v) ? one(v) : v ? `<span class="fc-i">${ic ? icon(ic, { size: 18 }) : ''}${v}</span>` : '');
  const lock = FACTION_SOON.includes(id);
  const lore = LORE[id], dots = lore?.diff ? `<span class="fc-diff" title="${DIFF_TXT[lang][lore.diff]}">${[1, 2, 3].map((n) => `<i class="${n <= lore.diff ? 'on' : ''}"></i>`).join('')}<em>${DIFF_TXT[lang][lore.diff]}</em></span>` : '<span class="fc-diff"></span>';
  return `<button type="button" class="fc-b${lock ? ' fc-lock' : ''}" role="radio" data-fac="${id}"${lock ? ' disabled' : ''} style="--fc:${F.color}">${lock ? `<span class="fc-ribbon">${x.lock}</span>` : ''}${logoSvg(id)}<span class="fc-n">${t.name}</span>${dots}` +
    sec(x.uniq, UNIQUE[id] ? `<span class="fc-l fc-u">${UNIQUE[id][lang].map((s) => { const [h, r] = s.split('|'); return `<span><b>${h}</b> ${r}</span>`; }).join('')}</span>` : `<span class="fc-soon">${x.soon}</span>`) +
    `<span class="fc-go">${lock ? x.lock : `${x.go} <kbd>${i + 1}</kbd>`}</span></button>`;
};

function close() {
  if (el) el.remove();
  removeEventListener('resize', goldenLogos); el = null; clearInterval(timer); timer = 0; shown = ''; last = null;
}

/** o: { show, lang, endAt (local ms), chosen: id | null, color (own, hex), onPick(id), onColor(hex) } */
export function pickUpdate(o) {
  if (!o.show) { close(); return; }
  last = o;
  const lang = o.lang === 'en' ? 'en' : 'de', x = T[lang];
  if (!el) {
    if (navigator.webdriver && !/[?&]pick\b/.test(location.search)) { if (!o.chosen) o.onPick(PLAYABLE_IDS[0]); return; } // automated browsers choose at once
    el = document.createElement('div');
    el.id = 'pick';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', x.head);
    el.innerHTML =
      `<div class="pk-top"><div class="fc-h"><b>${x.head}</b><span>${x.sub}</span></div><div class="pk-bar"><i></i></div><div class="pk-s">${PICK_SECONDS}</div></div>` +
      `<div class="pk-col" role="group" aria-label="${x.col}"><b>${x.col}</b>${PICK_COLORS.map((c) => `<button type="button" class="pk-c" data-col="${c}" style="background:${c}" aria-label="${c}"></button>`).join('')}<input type="color" class="pk-own" title="${x.own}" aria-label="${x.own}"></div>` +
      `<div class="fc-row" role="radiogroup" aria-label="${x.head}" style="--n:${PLAYABLE_IDS.length}">${PLAYABLE_IDS.map((id, i) => card(id, lang, i)).join('')}</div>` +
      '<div class="pk-w"></div>';
    document.body.appendChild(el);
    requestAnimationFrame(goldenLogos); [300, 900, 2000].forEach((ms) => setTimeout(goldenLogos, ms)); addEventListener('resize', goldenLogos); document.fonts?.ready.then(goldenLogos); // again while the card fades in
    el.addEventListener('mouseover', (e) => { const b = e.target.closest('[data-fac]'); if (b && !b.contains(e.relatedTarget) && !last.chosen) last.onHover?.(b.dataset.fac); }); // once per card entered, not for every child
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-fac]:not(:disabled)'); if (b && !last.chosen) { last.onPick(b.dataset.fac); } });
    el.addEventListener('click', (e) => { const c = e.target.closest('[data-col]:not(:disabled)'); if (c && !last.chosen) last.onColor(c.dataset.col); });
    el.querySelector('.pk-own').addEventListener('change', (e) => { if (!last.chosen) last.onColor(e.target.value); }); // 'change', not 'input': the field is repainted once per choice
    const tick = () => {
      const left = Math.max(0, (last.endAt - Date.now()) / 1000);
      el.querySelector('.pk-s').textContent = Math.ceil(left) + ' ' + x.s;
      el.querySelector('.pk-bar i').style.transform = `scaleX(${Math.min(1, left / PICK_SECONDS)})`;
    };
    timer = setInterval(tick, 100); tick();
    addEventListener('keydown', onKey);
  }
  const k = (o.chosen || '') + '|' + lang + '|' + o.color;
  if (k !== shown) {
    shown = k;
    el.querySelectorAll('[data-fac]').forEach((b) => { b.setAttribute('aria-checked', String(b.dataset.fac === o.chosen)); b.disabled = !!o.chosen || FACTION_SOON.includes(b.dataset.fac); });
    el.querySelectorAll('[data-col]').forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset.col === o.color)); b.disabled = !!o.chosen; });
    const own = el.querySelector('.pk-own'); own.value = o.color; own.disabled = !!o.chosen; own.classList.toggle('on', !PICK_COLORS.includes(o.color));
    el.querySelector('.pk-w').textContent = o.chosen ? x.wait : `${x.first} ${x.rnd}`;
  }
}

function onKey(e) {
  if (!el) { removeEventListener('keydown', onKey); return; }
  if (e.ctrlKey || e.metaKey || e.altKey || last.chosen) return;
  const i = Number(e.key) - 1;
  if (i >= 0 && i < PLAYABLE_IDS.length && !FACTION_SOON.includes(PLAYABLE_IDS[i])) { e.preventDefault(); e.stopPropagation(); last.onPick(PLAYABLE_IDS[i]); }
}

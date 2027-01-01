// stat-icons.js - the small line symbols next to every unit number (card window, unit overview, window of a clicked unit).
// One shared set of 22 symbols (16 x 16, square joins, stroke in currentColor): statIcon('hp') gives an inline SVG that takes the colour of its text.
// Approved by Ben 21.12.2026 (sheet: stat-icons.html in the work folder). Words: de + en only.
const PATHS = {
  hp: 'M6 2h4v4h4v4h-4v4H6v-4H2V6h4z',
  armor: 'M8 1.5 13.5 3.5v4.3c0 3.1-2.3 5.4-5.5 6.7C4.8 13.2 2.5 10.9 2.5 7.8V3.5z',
  pen: 'M5.5 14.5h5 M6 14.5V8h4v6.5 M6 8c0-2.8 1.1-4.8 2-6.5.9 1.7 2 3.7 2 6.5 M6 11h4', // cartridge (Bene 23.12.2026, Durchschlag)
  dmg: 'M8 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10z M8 1v4 M8 11v4 M1 8h4 M11 8h4', // crosshair (Ben 21.12.2026)
  cd: 'M6 1.5h4 M8 1.5v2 M8 14.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11z M8 9V6',
  range: 'M2 13.5C3.5 6 10 3.5 13.5 11 M13.5 11l-3.1-.9 M13.5 11l.6-3.2', // arrow flying in an arc (Ben 21.12.2026)
  minr: 'M2 13.5C3.5 6 10 3.5 13.5 11 M13.5 11l-3.1-.9 M13.5 11l.6-3.2 M1 9.6h5', // the same arc with a cross stroke near the start
  speed: 'M2.5 3l5 5-5 5 M8.5 3l5 5-5 5',
  rate: 'M2 14V7l1.5-4L5 7v7z M6.5 14V7L8 3l1.5 4v7z M11 14V7l1.5-4L14 7v7z', // three cartridges: fire rate (Bene 23.12.2026, V661)
  oil: 'M8 1.5c2.8 3.2 4.5 5.4 4.5 7.5a4.5 4.5 0 0 1-9 0c0-2.1 1.7-4.3 4.5-7.5z',
  ground: 'M2 13.5h12 M3.5 13.5l.7-3h7.6l.7 3 M5.5 10.5V8h4.5v2.5 M10 9h4',
  air: 'M8 1.5l1.3 4.7 4.7 3.3v1.5l-4.7-1.5-.5 3 1.7 1.3v1L8 14l-2.5.8v-1l1.7-1.3-.5-3L2 11V9.5l4.7-3.3z',
  veh: 'M2 6.5h8.5l3 3v3H2z M4.5 14a1.3 1.3 0 1 0 0-.01 M11 14a1.3 1.3 0 1 0 0-.01 M7 6.5V4h-3',
  splash: 'M8 0.8L9.7 5.06L12.5 5.4L11 8L14.41 11.7L9.75 11.03L8 12.8L6.4 10.77L2.28 11.3L4.7 8L3.15 5.2L6.45 5.32z', // ragged burst, not a ray wreath (Ben 21.12.2026)
  reload: 'M13 8a5 5 0 1 1-1.5-3.6 M13.5 2v3.5H10',
  chips: 'M4.5 4.5h7v7h-7z M6.5 1.5v3 M9.5 1.5v3 M6.5 11.5v3 M9.5 11.5v3 M1.5 6.5h3 M1.5 9.5h3 M11.5 6.5h3 M11.5 9.5h3',
  scrap: 'M8 1.5l5.2 3v6L8 13.5l-5.2-3v-6z M8 9.8a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6z',
  money: 'M8 1v14 M11 4.6C10.3 3.6 9.3 3.1 8 3.1c-1.8 0-3 .9-3 2.4S6.2 7.6 8 8s3 1 3 2.5-1.2 2.4-3 2.4c-1.4 0-2.4-.6-3.1-1.6', // dollar (Bene 23.12.2026, research cards)
  kills: 'M2.5 6.5L8 2.5l5.5 4 M2.5 11L8 7l5.5 4',
  life: 'M4.5 1.5h7 M4.5 14.5h7 M5 1.5v2.7L8 8l-3 3.8v2.7 M11 1.5v2.7L8 8l3 3.8v2.7',
  heal: 'M8 14.5a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13z M7 4.5h2V7h2.5v2H9v2.5H7V9H4.5V7H7z',
  radar: 'M8 14.5a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13z M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M8 8l4-4',
  place: 'M2 2h5v5H2z M9 2h5v5H9z M2 9h5v5H2z M9 9h5v5H9z',
  house: 'M2 8L8 2.5 14 8 M3.8 7v6.5h8.4V7 M6.6 13.5V9.6h2.8v3.9', // research cards: per held house
  cap: 'M3 2.5h10 M8 14V5 M4.3 8.6L8 5l3.7 3.6', // research cards: at most
  men: 'M5.5 7a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4z M1.5 13.5c0-2.6 1.8-4.3 4-4.3s4 1.7 4 4.3 M11 7.3a1.9 1.9 0 1 0 0-3.8 1.9 1.9 0 0 0 0 3.8z M10.8 9.3c2.2 0 3.7 1.6 3.7 4.2', // research cards: men per card
  len: 'M2 3v10 M14 3v10 M4.5 8h7 M6.5 5.7L4.2 8l2.3 2.3 M9.5 5.7L11.8 8l-2.3 2.3',
  // the workshop (fits.js, Bene 31.12.2026): wrench, eye, eye struck through, heart with a cross
  fit: 'M10.2 2a3.6 3.6 0 0 0-3.3 5L2 11.9 4.1 14l4.9-4.9a3.6 3.6 0 0 0 5-3.3l-2.2 2.2-2-.6-.6-2z',
  sight: 'M1.5 8c2-3.3 4.2-5 6.5-5s4.5 1.7 6.5 5c-2 3.3-4.2 5-6.5 5s-4.5-1.7-6.5-5z M8 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  hide: 'M1.5 8c2-3.3 4.2-5 6.5-5s4.5 1.7 6.5 5c-2 3.3-4.2 5-6.5 5s-4.5-1.7-6.5-5z M8 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4z M3 13.5L13 2.5',
  regen: 'M8 13.5C4 11 2 8.6 2 6.2A3.2 3.2 0 0 1 8 4.6a3.2 3.2 0 0 1 6 1.6c0 2.4-2 4.8-6 7.3z M8 6.3v3.6 M6.2 8.1h3.6',
};
export const STAT_ICON_KEYS = Object.keys(PATHS);

/** Inline SVG of one symbol; '' for an unknown key. Size in px, colour = the text colour around it. The armour shield alone is filled, in shimmering silver (.si-armor in card-tip.css, Bene 26.12.2026). */
export function statIcon(key, size = 13) {
  const p = PATHS[key];
  return p ? `<svg class="si${key === 'armor' ? ' si-armor' : ''}" viewBox="0 0 16 16" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="miter" stroke-linecap="butt" aria-hidden="true"><path d="${p}"/></svg>` : '';
}

// Name + half-sentence per symbol (de, en). The words stay only where a window cannot be reached with the mouse (card window above the bar, hover window of the unit overview).
const HINTS = {
  hp: ['Leben', 'Life', 'Wie viel Schaden die Einheit aushält.', 'How much damage the unit can take.'],
  armor: ['Panzerung', 'Armor', 'Nimmt jedem Treffer einen festen Betrag ab.', 'Takes a fixed amount off every hit.'],
  pen: ['Durchschlag', 'Penetration', 'Hebt so viel Panzerung des Ziels auf.', 'Cancels that much of the target\'s armor.'],
  dmg: ['Schaden', 'Damage', 'Schaden pro Treffer bzw. Schuss.', 'Damage per hit or shot.'],
  cd: ['Feuerpause', 'Cooldown', 'Zeit zwischen zwei Schüssen.', 'Time between two shots.'],
  range: ['Reichweite', 'Range', 'So weit kann die Einheit schießen.', 'How far the unit can shoot.'],
  minr: ['Mindestreichweite', 'Minimum range', 'Näher als das kann sie nicht treffen.', 'It cannot hit anything closer than this.'],
  speed: ['Tempo', 'Speed', 'Wie schnell sie sich bewegt.', 'How fast it moves.'],
  rate: ['Feuerrate', 'Fire rate', 'Schüsse je Sekunde.', 'Shots per second.'],
  oil: ['Öl', 'Oil', 'Verbrauch bzw. Vorrat an Öl.', 'Oil use or oil stock.'],
  ground: ['Bodenziele', 'Ground targets', 'Greift nur Bodeneinheiten an.', 'Attacks ground units only.'],
  air: ['Luftziele', 'Air targets', 'Greift nur Luftziele an.', 'Attacks air targets only.'],
  veh: ['Fahrzeuge', 'Vehicles', 'Trifft Bodenfahrzeuge.', 'Hits ground vehicles.'],
  splash: ['Flächenschaden', 'Splash damage', 'Trifft auch alles um den Einschlag.', 'Also hits everything around the impact.'],
  reload: ['Nachladen', 'Reload', 'Dauer, bis wieder geschossen werden kann.', 'Time until it can fire again.'],
  chips: ['Mikrochips', 'Microchips', 'Kosten zusätzlich zum Preis.', 'Cost on top of the price.'],
  scrap: ['Schrott', 'Scrap', 'Kosten zusätzlich zum Preis.', 'Cost on top of the price.'],
  money: ['Geld', 'Money', 'Der Preis in Dollar.', 'The price in dollars.'],
  kills: ['Abschüsse', 'Kills', 'Zerstörte Gegner dieser Einheit.', 'Enemies this unit has destroyed.'],
  life: ['Lebenszeit', 'Time left', 'Danach verschwindet die Einheit.', 'Then the unit disappears.'],
  heal: ['Heilung', 'Healing', 'Heilt Einheiten in der Nähe.', 'Heals units nearby.'],
  radar: ['Radar', 'Radar', 'Deckt Gegner in der Umgebung auf.', 'Reveals enemies around it.'],
  place: ['Platz', 'Space', 'Belegte Felder.', 'Tiles taken up.'],
  house: ['Haus', 'House', 'Je gehaltenem Haus.', 'Per held house.'],
  cap: ['Höchstens', 'At most', 'Obergrenze.', 'Upper limit.'],
  men: ['Mann', 'Men', 'Soldaten je Karte.', 'Soldiers per card.'],
  len: ['Länge', 'Length', 'Wie lang es sein darf.', 'How long it may be.'],
  fit: ['Werkstatt', 'Workshop', 'Die Module, die du dieser Einheit gegeben hast.', 'The modules you gave this unit.'],
  sight: ['Sicht', 'Sight', 'Wie weit sie Gegner im Nebel aufdeckt.', 'How far it uncovers enemies in the fog.'],
  hide: ['Sichtbarkeit', 'Visibility', 'Gegner entdecken sie erst aus kürzerer Entfernung.', 'Enemies only spot it from a shorter distance.'],
  regen: ['Regeneration', 'Regeneration', 'Heilt sich, solange sie einige Sekunden nicht getroffen wurde.', 'Mends itself while it has not been hit for a few seconds.'],
};
const escA = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** The symbol alone, as a hover target: the hint window shows `label` (else the standard name) and a half-sentence. lang 'de' | 'en'. */
export function statTag(key, lang, label) {
  const h = HINTS[key], de = lang === 'de';
  if (!h) return statIcon(key);
  const name = label || h[de ? 0 : 1];
  return `<span class="si-t" data-si-n="${escA(name)}" data-si-d="${escA(h[de ? 2 : 3])}" role="img" aria-label="${escA(name)}">${statIcon(key)}</span>`;
}

let hintEl = null, hintAnchor = null, hintTimer = 0, hintOn = false;
const hintHide = () => { clearTimeout(hintTimer); hintAnchor = null; if (hintEl) hintEl.hidden = true; };
const hintWatch = () => { if (!hintEl || hintEl.hidden) return; if (!hintAnchor?.isConnected) return hintHide(); requestAnimationFrame(hintWatch); }; // follows only while open; ends with it
function hintShow(a) {
  hintAnchor = a;
  if (!hintEl) { hintEl = document.createElement('div'); hintEl.id = 'si-hint'; hintEl.hidden = true; hintEl.setAttribute('role', 'tooltip'); document.body.append(hintEl); }
  const d = a.dataset.siD;
  hintEl.innerHTML = `<div class="sh-n"></div>${d ? '<div class="sh-d"></div>' : ''}`;
  hintEl.firstChild.textContent = a.dataset.siN;
  if (d) hintEl.lastChild.textContent = d;
  hintEl.hidden = false;
  const r = a.getBoundingClientRect(), z = +getComputedStyle(hintEl).zoom || 1, w = hintEl.offsetWidth * z, h = hintEl.offsetHeight * z;
  // Sideways first (right of the symbol, in the unit window right of the whole window; else left), so the hint never covers a heading or the numbers; above/below only when neither side fits.
  const rb = (a.closest('#unitbox') || a).getBoundingClientRect(), gap = 8, vy = (y) => Math.max(6, Math.min(innerHeight - h - 6, y));
  let x, y = vy(r.top + r.height / 2 - h / 2);
  if (rb.right + gap + w <= innerWidth - 6) x = rb.right + gap;
  else if (rb.left - gap - w >= 6) x = rb.left - gap - w;
  else { x = Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2)); y = r.top - h - gap < 6 ? Math.min(innerHeight - h - 6, r.bottom + gap) : r.top - h - gap; }
  hintEl.style.left = x / z + 'px';
  hintEl.style.top = y / z + 'px';
  requestAnimationFrame(hintWatch);
}

/** One delegated listener set for every statTag symbol on the page (call once; later calls do nothing). Shows after 200 ms beside the symbol (right, else left), stays put, is kept on screen. */
export function initStatHint() {
  if (hintOn || typeof document === 'undefined') return;
  hintOn = true;
  const over = (e) => {
    const a = e.target.closest?.('.si-t');
    if (a === hintAnchor && a) return;
    hintHide();
    if (a) hintTimer = setTimeout(() => { if (a.isConnected) hintShow(a); }, 200);
  };
  document.addEventListener('mouseover', over);
  document.addEventListener('focusin', over);
  document.addEventListener('focusout', hintHide);
  document.addEventListener('scroll', hintHide, true);
  document.addEventListener('pointerdown', hintHide, true);
  document.addEventListener('mouseleave', hintHide);
}

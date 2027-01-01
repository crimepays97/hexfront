// console-view.js - reine Anzeige-Modelle fuer Konsole und Tablet im Echtzeit-Spiel (kein DOM, kein Canvas, direkt testbar).
// game.js reicht pro Aenderung ein Zustandsobjekt rt an tablet.js update(rt); dieses Modul macht daraus Texte und Zahlen:
// rt = { lang, screen: gate|lobby|play|over|spect, seat, me, names[2], online[2], money, rate, bonus, foeBonus, tickIn, tickSecs,
//        countdown, alive[2], won, winner, mute, inviteUrl, flat }
import { SCRAP } from './sim.js';
export const TEXT = {
  de: { money: 'GELD', income: 'EINNAHMEN/S.', bonus: '+10 %', units: 'Kampfkraft', town: 'Punkte', townTip: 'Punkte: alle 20 Sekunden bringt jedes gehaltene kleine Haus 1 Punkt, ein großes (ab 3 Stockwerken) 2, Industrie 3 (über 50 % der Häuser +10 %, über 80 % +20 %), dazu Einheiten, die bis zur Basis durchkommen. Ziel: die Punkte aller Häuser mal 40, gerundet. Wer es zuerst erreicht, gewinnt.', townWarn: '', houses: 'Häuser', housesTip: 'Häuser unter deiner Kontrolle · noch frei · beim Gegner. Die Zahlen stimmen immer, auch im Nebel; welche Häuser es sind, siehst du nur dort, wo gerade eine Einheit hinsieht.', timeAria: 'Restzeit', playedAria: 'Spielzeit', oil: 'Öl', chips: 'Chips', scrap: 'Schrott', tick: (s) => `Tick in ${s} s`, start: (s) => `Start in ${s}`, you: 'Du', foe: 'Gegner',
    lobby: 'wartet auf Mitspieler', spect: 'Zuschauer', won: 'du hast gewonnen', lost: 'du hast verloren', over: 'Spiel vorbei', online: 'online', offline: 'offline',
    bonusTip: 'hält die Stadt: +10 % Einkommen', halfTip: 'über die Hälfte der Häuser: +10 % Einkommen', squareTip: 'Stadtplatz und über die Hälfte der Häuser: je +10 % Einkommen', incomeAria: 'Einnahmen pro Sekunde', moneyAria: 'Geld',
    ovWon: 'SIEG', ovLost: 'NIEDERLAGE', ovOver: 'SPIEL VORBEI', ovVs: (n) => `gegen ${n}`, again: 'Nochmal spielen', menu: 'Hauptmenü' },
  en: { money: 'CASH', income: 'INCOME/S.', bonus: '+10 %', units: 'Strength', town: 'Points', townTip: 'Points: every 20 seconds each small house you hold pays 1 point, a large one (3 storeys or more) 2, industry 3 (over 50 % of the houses +10 %, over 80 % +20 %), plus units that get through to the base. Target: the points of all houses times 40, rounded. The first to reach it wins.', townWarn: '', houses: 'Houses', housesTip: 'Houses under your control · still free · held by the enemy. The numbers are always right, fog or not; which houses they are you only see where a unit is looking right now.', timeAria: 'Time left', playedAria: 'Match time', oil: 'Oil', chips: 'Chips', scrap: 'Scrap', tick: (s) => `Tick in ${s} s`, start: (s) => `Start in ${s}`, you: 'You', foe: 'Enemy',
    lobby: 'waiting for opponent', spect: 'Spectating', won: 'you won', lost: 'you lost', over: 'Game over', online: 'online', offline: 'offline',
    bonusTip: 'holds the town: +10 % income', halfTip: 'more than half of the houses: +10 % income', squareTip: 'Town square and more than half of the houses: +10 % income each', incomeAria: 'Income per second', moneyAria: 'Cash',
    ovWon: 'VICTORY', ovLost: 'DEFEAT', ovOver: 'GAME OVER', ovVs: (n) => `vs ${n}`, again: 'Play again', menu: 'Main menu' },
};
export const txt = (lang) => TEXT[lang] || TEXT.de;
const clamp = (lo, v, hi) => Math.min(hi, Math.max(lo, v));
const num = (v, d = 0) => (Number.isFinite(v) ? v : d);

/** Name of a seat with fallback (empty name -> You/Enemy). */
export function nameOf(rt, seat) {
  const t = txt(rt.lang), n = (rt.names && rt.names[seat]) || '';
  return n || (seat === rt.me ? t.you : t.foe);
}

/** The two player rows of the console: me first, then the opponent. online: dot lit; bonus: that side holds the middle. */
export function playerRows(rt) {
  const me = rt.me === 1 ? 1 : 0, foe = 1 - me, on = rt.online || [false, false];
  return [
    { cls: 'me', name: nameOf(rt, me), online: !!on[me], bonus: false, fac: rt.facs?.[me] || null }, // my +10 % shows once, at the income box
    { cls: 'foe', name: nameOf(rt, foe), online: !!on[foe], bonus: !!rt.foeBonus, fac: rt.facs?.[foe] || null },
  ];
}

/** "Strength 12 : 9" (tier points) as parts: label, own count, enemy count (own first). */
export function unitsModel(rt) {
  const me = rt.me === 1 ? 1 : 0, a = rt.alive || [0, 0];
  return { label: txt(rt.lang).units, me: num(a[me]), foe: num(a[1 - me]) };
}

/** Top bar: time left, the balance of forces (my share 0..1) and the town points collected so far (1 per second for the side that holds the town; they decide at 0:00). */
export function scoreModel(rt) {
  const t = txt(rt.lang), me = rt.me === 1 ? 1 : 0, u = unitsModel(rt), tw = rt.town || [0, 0], hd = rt.alone === undefined ? rt.holder : rt.alone;
  const up = !!rt.alt, s = up ? Math.floor(num(rt.played)) : Math.max(0, Math.ceil(num(rt.timeLeft))), sum = u.me + u.foe;
  return {
    time: `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, timeAria: up ? t.playedAria : t.timeAria, urgent: !up && s <= 60, // the new "Classic" counts up, without a limit (Bene 01.01.2027)
    units: u.label, me: u.me, foe: u.foe, share: sum ? u.me / sum : 0.5, town: t.town, townTip: rt.alt ? t.townTip.replace(/ \([^()]*80 %[^()]*\)/, '') /* no bonus for many houses in the new "Classic" (houses.js) */ : t.townTip, tMe: Math.floor(num(tw[me])), tFoe: Math.floor(num(tw[1 - me])), target: num(rt.target) || 1000, housesL: t.houses, housesTip: t.housesTip, hMe: num(rt.houses?.[0]), hFoe: num(rt.houses?.[1]), hNone: Math.max(0, num(rt.houses?.[2]) - num(rt.houses?.[0]) - num(rt.houses?.[1])), hasHouses: !!(rt.houses && rt.houses[2] > 0), hold: hd === me ? 'me' : hd === 1 - me && (hd === 0 || hd === 1) ? 'foe' : '', contest: !!rt.contest, warn: t.townWarn,
  };
}

/** Oil (stock and balance per second) and microchips; null for spectators. */
export function resourceModel(rt) {
  if (rt.seat === null || rt.seat === undefined || rt.screen === 'lobby') return null;
  const t = txt(rt.lang), balance = Math.round((num(rt.oilIn) - num(rt.oilOut)) * 100) / 100;
  const b = balance ? `${balance > 0 ? '+' : '−'}${Math.abs(balance).toLocaleString(rt.lang === 'en' ? 'en' : 'de')}/s` : '';
  const sc = !!rt.freedom; // the Rebels: scrap instead of microchips
  const men = sc ? Math.max(0, Math.floor(num(rt.scrapMen))) : 0, cr = sc ? Math.round(men * SCRAP.passive * 100) / 100 : num(rt.chipIn), chipBal = cr ? `+${(Math.round(cr * 100) / 100).toLocaleString(rt.lang === 'en' ? 'en' : 'de')}/s` : '';
  return { label: t.oil, oilN: Math.floor(num(rt.oil)), oilRate: balance, chipN: Math.floor(num(sc ? rt.scrap : rt.chips)), chipKind: sc ? 'scrap' : 'chip', chipRate: Math.round(cr * 100) / 100, scrapMen: men, scrapPer: SCRAP.passive, oil: String(Math.floor(num(rt.oil))), balance: b, chips: String(Math.floor(num(rt.chips))), chipBal, chipsLabel: sc ? t.scrap : t.chips, showChips: num(rt.chipLv) > 0 || num(rt.chips) > 0, dry: !!rt.dry, cartel: !!rt.cartel, noChip: !!rt.cartel || !!rt.krasny, shardN: Math.floor(num(rt.shards)), shardRate: Math.round(num(rt.shardIn) * 100) / 100, shardLabel: rt.lang === 'en' ? 'Diamond shards' : 'Diamantensplitter' };
}

/** Income box: integer per second and whether the +10 % sign shows. Spectators have no money, so no rate either (null). */
export function incomeModel(rt) {
  const t = txt(rt.lang);
  if (rt.seat === null || rt.seat === undefined) return { value: null, label: t.income, bonus: false };
  return { value: Math.round(num(rt.rate)), label: t.income, bonus: !!rt.bonus, ...(rt.bonusPct ? { sign: `+${rt.bonusPct} %` } : {}), ...(rt.alt ? { tip: rt.square ? t.squareTip : t.halfTip } : {}) }; // below 0 while a running licence costs more than comes in
}

/** The money face counts in steps of 100 (Bene 29.12.2026), rounded down: it never shows more than there is. */
export const MONEY_STEP = 100;
/** Money face value, null for spectators (dark display). */
export const moneyValue = (rt) => (rt.seat === null || rt.seat === undefined ? null : Math.max(0, Math.floor(num(rt.money) / MONEY_STEP + 1e-6) * MONEY_STEP));

/** Money between two bookings (rt.js books every RT.payTicks ticks): the part of the income already earned since the last one, so that the figure counts on instead of jumping (Bene 29.12.2026). It follows from the tick, so it stands still with the match and never runs away from it. Only for the display: what can be bought is decided by the booked money. It moves on every 0.1 s of the match (6 ticks), so that every step is of the same size. */
export const moneyBetween = (money, perSec, tick, payTicks, dt) => money + perSec * (tick > 0 ? Math.floor((tick % payTicks) / 6) * 6 : 0) * dt;

/** Status line outside play (lobby wait, result, spectator). */
export function statusText(rt) {
  const t = txt(rt.lang);
  switch (rt.screen) {
    case 'lobby': return t.lobby;
    case 'spect': return t.spect;
    case 'over': return rt.winner === null || rt.winner === undefined ? t.over : rt.won ? t.won : t.lost;
    default: return '';
  }
}

/** Tick bar: mode countdown (before start), tick (play), idle (everything else, text = status). frac 0..1 fills the bar. */
export function tickModel(rt) {
  const t = txt(rt.lang);
  if (rt.countdown !== null && rt.countdown !== undefined) {
    const s = Math.max(0, Math.ceil(num(rt.countdown)));
    return { mode: 'countdown', text: t.start(s), frac: 0, secs: s };
  }
  if (rt.screen === 'play') {
    const total = num(rt.tickSecs, 20) || 20, left = clamp(0, num(rt.tickIn), total), s = Math.ceil(left);
    return { mode: 'tick', text: t.tick(s), frac: clamp(0, 1 - left / total, 1), secs: s };
  }
  return { mode: 'idle', text: statusText(rt), frac: 0, secs: 0 };
}

/** Lobby seats: my row and the opponent row with lamp class (here | wait | off). */
export function lobbyModel(rt) {
  const t = txt(rt.lang), me = rt.me === 1 ? 1 : 0, foe = 1 - me, on = rt.online || [false, false];
  const foeName = (rt.names && rt.names[foe]) || '', foeHere = !!foeName;
  return {
    meLabel: t.you, foeLabel: t.foe,
    meName: ((rt.names && rt.names[me]) || '') + (rt.seat === null || rt.seat === undefined ? '' : ' ✓'),
    foeName: foeHere ? (on[foe] ? `${foeName} ✓` : `${foeName} · ${t.offline}`) : '',
    foeCls: foeHere ? (on[foe] ? 'here' : 'off') : 'wait',
  };
}

/** End screen: kind won | lost | over, big title, opponent line. */
export function overModel(rt) {
  const t = txt(rt.lang), me = rt.me === 1 ? 1 : 0;
  const kind = rt.winner === null || rt.winner === undefined ? 'over' : rt.won ? 'won' : 'lost';
  return { kind, title: { won: t.ovWon, lost: t.ovLost, over: t.ovOver }[kind], foe: t.ovVs(nameOf(rt, 1 - me)), again: t.again, menu: t.menu };
}

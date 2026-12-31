// The sheet at the end of a match: numbers, where the money went, heroes, awards and hints for the next game.
import { UNITS } from './sim.js';

const NAMES = {
  de: { flak: 'Luftabwehrsystem', spr: 'Sprengläufer', bku: 'Uzi-Biker', nin: 'Ninja', sol: 'Infanterie', kol: 'Kampfpanzer', zar: 'Zar', rpg: 'RPG-Schütze', vol: 'K2-Volga', dar: 'DARIA-2', tgr: 'Tigr', hmr: 'HUM-R', apc: 'Búfalo', shm: 'Matador', hal: 'Halcón', nar: 'Narco-Pickup', bsv: 'Boss-SUV', bun: 'Boss-Unterschlupf', wrb: 'Rekrutierungshaus', vos: 'Vostok-7', mas: 'Mastodon', lob: 'Lobster', btr: 'BTR-97', rsn: 'Heckenschütze', fco: 'Francotirador', pkr: 'Panzerkarre', plz: 'Planierpanzer', bab: 'Babushka', mor: 'Artillerie', bmb: 'Nordstar', dro: 'Cobra', mg: 'MG-Nest', camp: 'Sammellager', mini: 'Mosquito', tec: 'Technical', bik: 'Macheten-Biker', med: 'Sanitäts-LKW', rad: 'Radar-LKW', spw: 'Spawn-LKW', pak: 'Panzerabwehr', strike: 'Luftschlag' },
  en: { flak: 'Air defense system', spr: 'Bomb runner', bku: 'Uzi biker', nin: 'Ninja', sol: 'Infantry', kol: 'Battle tank', zar: 'Zar', rpg: 'RPG trooper', vol: 'K2-Volga', dar: 'DARIA-2', tgr: 'Tigr', hmr: 'HUM-R', apc: 'Búfalo', shm: 'Matador', hal: 'Halcón', nar: 'Narco-Pickup', bsv: 'Boss-SUV', bun: 'Boss hideout', wrb: 'Recruiting house', vos: 'Vostok-7', mas: 'Mastodon', lob: 'Lobster', btr: 'BTR-97', rsn: 'Hedge sniper', fco: 'Francotirador', pkr: 'Armoured jalopy', plz: 'Dozer tank', bab: 'Babushka', mor: 'Artillery', bmb: 'Nordstar', dro: 'Cobra', mg: 'MG nest', camp: 'Rally camp', mini: 'Mosquito', tec: 'Technical', bik: 'Machete Biker', med: 'Field ambulance', rad: 'Radar truck', spw: 'Spawn truck', pak: 'Anti-tank post', strike: 'Air strike' },
};
const CATS = {
  de: { men: 'Rekruten', weapons: 'Waffen', vehicles: 'Fahrzeuge & Nester', workers: 'Arbeiter', buildings: 'Gebäude', research: 'Forschung', repair: 'Reparatur', strike: 'Luftschläge' },
  en: { men: 'Recruits', weapons: 'Weapons', vehicles: 'Vehicles & nests', workers: 'Workers', buildings: 'Buildings', research: 'Research', repair: 'Repairs', strike: 'Air strikes' },
};
// What helps against whatever hurt the most.
const COUNTER = {
  de: { mas: 'Cobra oder Infanterie in Masse', sol: 'MG-Nester, Mosquito oder eine Cobra', kol: 'Panzerfäuste (in Masse), Panzerabwehr-Stellungen oder Artillerie', mor: 'Mosquito (schnell) oder Cobra', dro: 'Javelin oder Mosquito', bmb: 'Javelin oder Mosquito', mg: 'Artillerie (schießt weiter)', tec: 'Sturmsoldaten (in Masse), Kampfpanzer oder MG-Nester', mini: 'Kampfpanzer oder Panzerfäuste', pak: 'Infanterie oder Artillerie', strike: 'weiter auseinander aufstellen' },
  en: { mas: 'a Cobra or infantry in numbers', sol: 'MG nests, Mosquitos or a Cobra', kol: 'panzerfausts in numbers, anti-tank posts or artillery', mor: 'Mosquitos (fast) or Cobras', dro: 'Javelins or Mosquitos', bmb: 'Javelins or Mosquitos', mg: 'artillery (longer range)', tec: 'riflemen in numbers, battle tanks or MG nests', mini: 'battle tanks or panzerfausts', pak: 'infantry or artillery', strike: 'spreading your units out' },
};
const T = {
  de: {
    you: 'Du', them: 'Gegner', foe: 'Gegner', nKills: 'ausgeschaltet', nDmg: 'Schaden', hp: 'Lebenspunkte über die Runden', sum: 'Bilanz', rounds: 'Runden', fight: 'Gefechtszeit', earned: 'Eingenommen', spent: 'Ausgegeben', dmg: 'Schaden verursacht', kills: 'Ausgeschaltet', lost: 'Verluste (Einheiten)', lostV: 'Verlustwert', eff: 'Vernichtet je 100 $ Ausgaben',
    money: 'Wohin dein Geld ging (Gegner in Klammern)', types: 'Waffengattungen (du)', type: 'Art', used: 'Im Feld', perK: 'Schaden je 100.000 $', heroes: 'Heldentafel', awards: 'Auszeichnungen', tips: 'Für die nächste Partie', battles: n => n + (n === 1 ? ' Gefecht' : ' Gefechte'),
    mvp: 'Held des Matches', fodder: 'Kanonenfutter', fodderT: (n, c) => c + ' × ' + n + ' verloren', veteran: 'Unverwüstlich', veteranT: (n, r) => n + ' stand in ' + r + ' Gefechten', hoard: 'Sparschwein', hoardT: m => 'Im Schnitt ' + m + ' $ ungenutzt ins Gefecht', idle: 'Friedensbewegung', idleT: n => n + (n === 1 ? ' Einheit hat' : ' Einheiten haben') + ' nie etwas getroffen', show: 'Teures Feuerwerk', showT: (k, m) => k + ' Ausgeschaltete für ' + m + ' $ Luftschläge', turn: 'Wendepunkt', turnT: (r, n) => 'Runde ' + r + ': ' + n + ' Lebenspunkte in einem Gefecht',
    tCounter: (name, p, c) => p + ' % des gegnerischen Schadens kamen von: ' + name + '. Gegenmittel: ' + c + '.', tBest: (name, v) => 'Dein bestes Geschäft: ' + name + ' mit ' + v + ' Schaden je 100.000 $.', tWorst: (name, v) => 'Schwächste Investition: ' + name + ' (' + v + ' Schaden je 100.000 $).', tHoard: 'Geld auf dem Konto kämpft nicht: Gib es vor dem Gefecht aus.', tRepair: 'Viel Geld ging in Reparaturen. Zurückziehen lohnt sich früher.', tEco: 'Ohne Arbeiter fehlt dir in langen Partien Einkommen.',
  },
  en: {
    you: 'You', them: 'Enemy', foe: 'enemy', nKills: 'taken out', nDmg: 'damage', hp: 'Base HP over the rounds', sum: 'Balance', rounds: 'Rounds', fight: 'Time in battle', earned: 'Earned', spent: 'Spent', dmg: 'Damage dealt', kills: 'Taken out', lost: 'Losses (units)', lostV: 'Value lost', eff: 'Destroyed per $100 spent',
    money: 'Where your money went (enemy in brackets)', types: 'Arms of service (yours)', type: 'Type', used: 'Fielded', perK: 'Damage per $100,000', heroes: 'Roll of honour', awards: 'Awards', tips: 'For the next match', battles: n => n + (n === 1 ? ' battle' : ' battles'),
    mvp: 'Hero of the match', fodder: 'Cannon fodder', fodderT: (n, c) => 'lost ' + c + ' × ' + n, veteran: 'Indestructible', veteranT: (n, r) => n + ' stood in ' + r + ' battles', hoard: 'Piggy bank', hoardT: m => 'went into battle with $' + m + ' unused on average', idle: 'Peace movement', idleT: n => n + (n === 1 ? ' unit never' : ' units never') + ' hit anything', show: 'Expensive fireworks', showT: (k, m) => k + ' taken out for $' + m + ' of air strikes', turn: 'Turning point', turnT: (r, n) => 'round ' + r + ': ' + n + ' HP in one battle',
    tCounter: (name, p, c) => p + ' % of the enemy damage came from: ' + name + '. Counter: ' + c + '.', tBest: (name, v) => 'Your best deal: ' + name + ' with ' + v + ' damage per $100,000.', tWorst: (name, v) => 'Weakest investment: ' + name + ' (' + v + ' damage per $100,000).', tHoard: 'Money in the bank does not fight: spend it before the battle.', tRepair: 'A lot went into repairs. Retreating earlier pays.', tEco: 'Without workers you fall behind in long matches.',
  },
};

const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const num = (n, lang) => Math.round(n).toLocaleString(lang === 'de' ? 'de-DE' : 'en-US');
/** What one unit of a record cost to put into the field (a strike is counted through the money spent on strikes). */
const unitCost = (r, weapons) => r.t === 'strike' ? 0 : r.t === 'sol' ? UNITS.sol.c + (weapons[(r.w || '').split('+')[0]]?.c || 0) : UNITS[r.t].c + (UNITS[r.t].crew || 0) * UNITS.sol.c;

/** All figures of the sheet, per team, independent of the display. */
export function analyse(stats, weapons) {
  const teams = [0, 1].map((team) => {
    const units = Object.entries(stats.units).filter(([, r]) => r.team === team).map(([id, r]) => ({ id, ...r }));
    const types = {};
    for (const r of units) {
      const x = (types[r.t] ??= { used: 0, dmg: 0, kills: 0, cost: 0 });
      if (r.t !== 'strike') x.used++;
      x.dmg += r.dmg; x.kills += r.kills; x.cost += unitCost(r, weapons);
    }
    if (types.strike) types.strike.cost = stats.spent[team].strike || 0;
    const lost = {};
    for (const rd of stats.rounds) for (const [t, n] of Object.entries(rd.lost[team])) lost[t] = (lost[t] || 0) + n;
    const spent = sum(stats.spent[team]);
    const destroyed = stats.rounds.reduce((a, rd) => a + rd.lostValue[1 - team], 0);
    return {
      units, types, lost, spent, destroyed,
      earned: stats.rounds.reduce((a, rd) => a + rd.income[team] + (rd.bonus?.[team] ?? 0), 0),
      dmg: units.reduce((a, r) => a + r.dmg, 0), kills: units.reduce((a, r) => a + r.kills, 0),
      lostUnits: sum(lost), lostValue: stats.rounds.reduce((a, rd) => a + rd.lostValue[team], 0),
      unspent: stats.rounds.length ? stats.rounds.reduce((a, rd) => a + rd.unspent[team], 0) / stats.rounds.length : 0,
      efficiency: spent ? Math.round((destroyed / spent) * 100) : 0,
    };
  });
  return { teams, secs: stats.rounds.reduce((a, r) => a + r.secs, 0) };
}

function chart(rounds, me, t, own, foe) {
  const pts = (team) => [100, ...rounds.map((r) => r.hp[team])];
  const n = Math.max(1, rounds.length), x = (i) => 30 + (i * 500) / n, y = (v) => 10 + (100 - v) * 0.9;
  const line = (team, color) => '<polyline fill="none" stroke="' + color + '" stroke-width="2.5" points="' + pts(team).map((v, i) => x(i) + ',' + y(v)).join(' ') + '"/>' + pts(team).map((v, i) => '<circle cx="' + x(i) + '" cy="' + y(v) + '" r="3.5" fill="' + color + '"><title>' + v + '</title></circle>').join('');
  const grid = [0, 50, 100].map((v) => '<line x1="30" x2="530" y1="' + y(v) + '" y2="' + y(v) + '" class="st-grid"/><text x="24" y="' + (y(v) + 4) + '" text-anchor="end">' + v + '</text>').join('');
  const ticks = pts(0).map((_, i) => '<text x="' + x(i) + '" y="118" text-anchor="middle">' + (i || '') + '</text>').join('');
  return '<svg viewBox="0 0 545 122" role="img" aria-label="' + t.hp + '">' + grid + ticks + line(me, own) + line(1 - me, foe) + '</svg>' +
    '<div class="st-legend"><span><i style="background:' + own + '"></i>' + t.you + '</span><span><i style="background:' + foe + '"></i>' + t.them + '</span></div>';
}

/** The sheet as HTML. `weapons` = WEAPONS of sim.js. */
export function statsSheet(stats, { me = 0, lang = 'de', weapons, own: ownCol = '#3b82f6', foe: foeCol = '#ef4444' }) {
  if (!stats || !stats.rounds.length) return '';
  const t = T[lang] || T.en, names = NAMES[lang] || NAMES.en, cats = CATS[lang] || CATS.en, n = (v) => num(v, lang);
  const { teams, secs } = analyse(stats, weapons);
  const A = teams[me], B = teams[1 - me];
  const label = (r) => r.name ? '„' + r.name + '“ (' + names[r.t] + ')' : names[r.t] + ' #' + r.id;
  const table = (head, rows) => '<table><thead><tr>' + head.map((h) => '<th>' + h + '</th>').join('') + '</tr></thead><tbody>' + rows.map((r) => '<tr>' + r.map((c) => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</tbody></table>';
  const section = (title, body) => body ? '<section><h3>' + title + '</h3>' + body + '</section>' : '';

  const balance = table(['', t.you, t.them], [
    [t.earned, n(A.earned), n(B.earned)], [t.spent, n(A.spent), n(B.spent)], [t.dmg, n(A.dmg), n(B.dmg)], [t.kills, A.kills, B.kills],
    [t.lost, A.lostUnits, B.lostUnits], [t.lostV, n(A.lostValue), n(B.lostValue)], [t.eff, A.efficiency + ' $', B.efficiency + ' $'],
  ]);

  const max = Math.max(1, ...Object.values(stats.spent[me]));
  const money = Object.entries(cats).filter(([k]) => stats.spent[me][k] || stats.spent[1 - me][k]).map(([k, name]) =>
    '<div class="st-bar"><span>' + name + '</span><div><i style="width:' + (((stats.spent[me][k] || 0) / max) * 100).toFixed(0) + '%"></i></div><b>' + n(stats.spent[me][k] || 0) + ' <small>(' + n(stats.spent[1 - me][k] || 0) + ')</small></b></div>').join('');

  const perK = (x) => x.cost ? Math.round((x.dmg / x.cost) * 100000) : 0;
  const own = Object.entries(A.types).sort((a, b) => b[1].dmg - a[1].dmg);
  const types = table([t.type, t.used, t.lost, t.dmg, t.kills, t.perK], own.map(([k, x]) => [names[k], x.used || '–', A.lost[k] || 0, n(x.dmg), x.kills, n(perK(x))]));

  const best = [...A.units, ...B.units].filter((r) => r.t !== 'strike' && r.dmg > 0).sort((a, b) => b.kills - a.kills || b.dmg - a.dmg);
  const heroes = best.slice(0, 5).map((r, i) => '<li class="' + (r.team === me ? 'own' : 'foe') + '"><b>' + (i ? i + 1 + '.' : '★ ' + t.mvp + ':') + '</b> ' + esc(label(r)) + (r.team === me ? '' : ' (' + t.foe + ')') + ' · ' + r.kills + ' ' + t.nKills + ' · ' + n(r.dmg) + ' ' + t.nDmg + ' · ' + t.battles(r.rounds) + '</li>').join('');

  const awards = [];
  const fodder = Object.entries(A.lost).sort((a, b) => b[1] - a[1])[0];
  if (fodder) awards.push([t.fodder, t.fodderT(names[fodder[0]], fodder[1])]);
  const veteran = [...A.units].filter((r) => r.t !== 'strike').sort((a, b) => b.rounds - a.rounds)[0];
  if (veteran && veteran.rounds > 1) awards.push([t.veteran, t.veteranT(esc(label(veteran)), veteran.rounds)]);
  if (A.unspent >= 100000) awards.push([t.hoard, t.hoardT(n(A.unspent))]);
  const idle = A.units.filter((r) => r.t !== 'strike' && !r.dmg).length;
  if (idle) awards.push([t.idle, t.idleT(idle)]);
  if (stats.spent[me].strike) awards.push([t.show, t.showT(A.types.strike?.kills || 0, n(stats.spent[me].strike))]);
  let swing = null, hp = [100, 100];
  for (const r of stats.rounds) { const d = hp[0] - r.hp[0] + hp[1] - r.hp[1]; if (!swing || d > swing.d) swing = { d, rnd: r.rnd }; hp = r.hp; }
  if (swing && swing.d > 0) awards.push([t.turn, t.turnT(swing.rnd, swing.d)]);

  const tips = [];
  const threat = Object.entries(B.types).sort((a, b) => b[1].dmg - a[1].dmg)[0];
  if (threat && B.dmg && threat[1].dmg / B.dmg >= 0.35) tips.push(t.tCounter(names[threat[0]], Math.round((threat[1].dmg / B.dmg) * 100), (COUNTER[lang] || COUNTER.en)[threat[0]]));
  const paid = own.filter(([, x]) => x.cost > 0).sort((a, b) => perK(b[1]) - perK(a[1]));
  if (paid.length > 1) {
    tips.push(t.tBest(names[paid[0][0]], n(perK(paid[0][1]))));
    tips.push(t.tWorst(names[paid[paid.length - 1][0]], n(perK(paid[paid.length - 1][1]))));
  }
  if (A.unspent >= 200000) tips.push(t.tHoard);
  if (A.spent && (stats.spent[me].repair || 0) / A.spent > 0.12) tips.push(t.tRepair);
  if (!stats.spent[me].workers && stats.rounds.length >= 5) tips.push(t.tEco);

  return '<div class="st-head">' + t.fight + ' ' + Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0') + '</div>' +
    section(t.hp, chart(stats.rounds, me, t, ownCol, foeCol)) + section(t.sum, balance) + section(t.awards, awards.length ? '<dl>' + awards.map(([a, b]) => '<dt>' + a + '</dt><dd>' + b + '</dd>').join('') + '</dl>' : '') +
    section(t.heroes, heroes ? '<ol>' + heroes + '</ol>' : '') + section(t.tips, tips.length ? '<ul>' + tips.map((x) => '<li>' + x + '</li>').join('') + '</ul>' : '') +
    section(t.money, money) + section(t.types, types);
}

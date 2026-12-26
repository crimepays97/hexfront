import { statTag, initStatHint } from './stat-icons.js';
// unit-stats.js - the small window next to a clicked unit: damage dealt, units destroyed, and a ring counting down its lifetime.
const T = {
  de: { hp: 'Leben', armor: 'Panzerung', pen: 'Durchschlag', range: 'Reichweite', dmg: 'Schaden', shot: 'Schaden pro Schuss', kills: 'Abschüsse', life: 'Lebenszeit', level: 'Stufe', shards: 'Diamantensplitter', owed: 'Abgeliefert, noch zu kassieren', stays: 'bleibt stehen', raze: 'Abreißen', leave: 'Stellung verlassen', up: (n) => `Ausbauen auf Stufe ${n}`, follow: 'Folgen', boss: 'Bossversteck besetzen', spawnOff: 'Als Spawn-Punkt wählen', spawnOn: 'Spawn-Punkt (aktiv)', baseOff: 'Aus der Basis spawnen', baseOn: 'Spawn an der Basis (aktiv)', setup: 'Hier aufbauen', pack: 'Abbauen' },
  en: { hp: 'Health', armor: 'Armor', pen: 'Penetration', range: 'Range', dmg: 'Damage dealt', shot: 'Damage per shot', kills: 'Kills', life: 'Time left', level: 'Level', shards: 'Diamond shards', owed: 'Delivered, still to collect', stays: 'stays', raze: 'Tear down', leave: 'Leave position', up: (n) => `Upgrade to level ${n}`, follow: 'Follow', boss: 'Occupy a hideout', spawnOff: 'Use as spawn point', spawnOn: 'Spawn point (active)', baseOff: 'Spawn at the base', baseOn: 'Spawning at the base (active)', setup: 'Set up here', pack: 'Pack up' },
};
let box = null, last = '', onLeave = null, onRaze = null, razeId = null, onFollow = null, onSpawn = null, onUp = null, onBoss = null, onTruck = null;
const CAM = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.5a2 2 0 0 1 2-2h2.2l1.4-2h6.8l1.4 2H19a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="12.5" r="3.6"/></svg>';
export const CAMERA_ICON = CAM;

/** Without a lifetime (the new "Classic", type-levels.js typeInfo) the ring shows the level of the unit's type, filled by the XP towards the next one. */
const rankRing = (r, t) => `<div class="ub-ring ub-lv" style="--deg:${r.next === null ? 360 : Math.round(360 * Math.min(1, r.xp / r.next))}deg" role="img" aria-label="${t.level} ${r.lv}"><b><i>${t.level}</i>${r.lv}</b></div>`;

let rename = null;
/** info: { name, id, raze (price back in $ when the unit is an own emplacement that may be torn down, else undefined), hp, mh (health now and at most), range, min (minimum range, 0 = none), dmg, kills, left, total (seconds; left null = never expires), x, y (screen point of the unit), lang } or null to close. */
export function unitStats(info, razeFn, followFn, spawnFn, upFn, bossFn, leaveFn, truckFn) { // info.leave: a man behind sandbags or HESCO, he can be sent on
  onLeave = leaveFn || null; onTruck = truckFn || null; rename = info?.rename || null; // rename(line): opens the field over the name line
  onUp = upFn || null; onBoss = bossFn || null; onRaze = razeFn || null; onFollow = followFn || null; onSpawn = spawnFn || null; razeId = info ? info.id : null;
  if (!info) { if (box) box.hidden = true; last = ''; return; }
  if (!box) {
    box = document.createElement('div'); box.id = 'unitbox'; document.body.append(box); initStatHint();
    box.addEventListener('click', (e) => { if (e.target.closest?.('[data-ren]')) rename?.(e.target.closest('.ub-name')); if (e.target.closest?.('[data-leave]') && onLeave && razeId != null) onLeave(razeId); const tk = e.target.closest?.('[data-truck]'); if (tk && onTruck && razeId != null) onTruck(razeId, tk.dataset.truck === 'setup'); if (e.target.closest?.('[data-boss]') && onBoss) onBoss(); if (e.target.closest?.('[data-follow]') && onFollow && razeId != null) onFollow(razeId); if (e.target.closest?.('[data-raze]') && onRaze && razeId != null) onRaze(razeId); if (e.target.closest?.('[data-up]:not([disabled])') && onUp && razeId != null) onUp(razeId); if (e.target.closest?.('[data-spawn="off"]') && onSpawn && razeId != null) onSpawn(razeId); if (e.target.closest?.('[data-spawn="base"]') && onSpawn) onSpawn(-1); });
  }
  const L = info.lang === 'de' ? 'de' : 'en', t = T[L], num = (n) => Math.round(n).toLocaleString(info.lang === 'de' ? 'de-DE' : 'en-US');
  const timed = info.left != null, secs = timed ? Math.max(0, Math.ceil(info.left)) : 0, deg = timed ? Math.round(360 * Math.max(0, info.left / info.total)) : 360;
  const html = `<div class="ub-name">${info.name}${info.rename ? `<button type="button" class="ub-ren" data-ren="1" title="${info.lang === 'de' ? 'Umbenennen' : 'Rename'}" aria-label="${info.lang === 'de' ? 'Umbenennen' : 'Rename'}">✎</button>` : ''}</div><div class="ub-body">${info.rank ? rankRing(info.rank, t) : `<div class="ub-ring" style="--deg:${deg}deg" role="img" aria-label="${t.life}: ${timed ? secs + ' s' : t.stays}"><b>${timed ? secs + ' s' : '∞'}</b></div>`}` +
    `<div class="ub-rows">${info.rank && info.rank.xp !== null ? `<div><span>XP ${info.lang === 'de' ? '(Typ)' : '(type)'}</span><b data-k="xp">${num(info.rank.xp)}${info.rank.next === null ? '' : ` / ${num(info.rank.next)}`}</b></div>` : ''}<div><span>${statTag('hp', L, t.hp)}</span><b data-k="hp">${num(Math.min(Math.ceil(Math.max(0, info.hp) - 1e-6), Math.round(info.mh)))} / ${num(info.mh)}</b></div><div><span>${statTag('armor', L, t.armor)}</span><b data-k="armor">${num(info.armor || 0)}</b></div><div><span>${statTag('pen', L, t.pen)}</span><b data-k="pen">${num(info.pen || 0)}</b></div><div><span>${statTag('range', L, t.range)}</span><b data-k="range">${info.min ? `${num(info.min)}–` : ''}${num(info.range)}</b></div><div><span>${statTag('dmg', L, t.dmg)}</span><b data-k="dmg">${num(info.dmg)}</b></div><div><span>${statTag('kills', L, t.kills)}</span><b data-k="kills">${num(info.kills)}</b></div></div></div>` +
    (info.shards ? `<div class="ub-rows"><div><span>${info.owed ? t.owed : t.shards}</span><b data-k="shards">${info.shards} · ${num(info.shards * (info.shardValue || 10000))} $</b></div></div>` : '') +
    (info.boss ? `<button type="button" class="ub-follow ub-up" data-boss="1"><span>${t.boss}</span></button>` : '') +
    (info.leave ? `<button type="button" class="ub-follow ub-up" data-leave="1"><span>${t.leave}</span></button>` : '') +
    (info.truck ? `<button type="button" class="ub-follow ub-up" data-truck="${info.truck}"><span>${t[info.truck]}</span></button>` : '') +
    (info.follow ? `<button type="button" class="ub-follow" data-follow="1">${CAM}<span>${t.follow}</span></button>` : '') +
    (info.spawn ? `<button type="button" class="ub-follow${info.spawn === 'on' ? ' on' : ''}" data-spawn="${info.spawn}"${info.spawn === 'on' ? ' disabled' : ''}><span>${info.spawn === 'on' ? t.spawnOn : t.spawnOff}</span></button><button type="button" class="ub-follow${info.base ? ' on' : ''}" data-spawn="${info.base ? 'baseon' : 'base'}"${info.base ? ' disabled' : ''}><span>${info.base ? t.baseOn : t.baseOff}</span></button>` : '') +
    (info.up ? `<button type="button" class="ub-follow ub-up" data-up="1"${info.up.can ? '' : ' disabled'}><span>${t.up(info.up.to)} · ${num(info.up.cost)} $</span></button>` : '') +
    (info.up?.gain ? `<div class="ub-rows">${info.up.gain.map(([k, a, b]) => `<div><span>${k === 'd' ? t.shot : t.range}</span><b>${num(a)} → ${num(b)}</b></div>`).join('')}</div>` : '') +
    (info.raze !== undefined ? `<button type="button" class="ub-raze" data-raze="1">${t.raze} · +${num(info.raze)} $</button>` : '');
  if (html !== last) { box.innerHTML = html; last = html; }
  box.hidden = false;
  const w = box.offsetWidth, h = box.offsetHeight;
  const left = (info.back && info.x - 34 - w > 4) || info.x + 34 + w > window.innerWidth ? info.x - 34 - w : info.x + 34; // back: keep the ground to the right free (the blocks he can be sent behind)
  box.style.left = Math.max(4, left) + 'px';
  box.style.top = Math.max(4, Math.min(window.innerHeight - h - 4, info.y - h / 2)) + 'px';
}

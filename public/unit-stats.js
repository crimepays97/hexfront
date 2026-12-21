import { statTag, initStatHint } from './stat-icons.js';
// unit-stats.js - the small window next to a clicked unit: damage dealt, units destroyed, and a ring counting down its lifetime.
const T = {
  de: { hp: 'Leben', armor: 'Panzerung', range: 'Reichweite', dmg: 'Schaden', kills: 'Abschüsse', life: 'Lebenszeit', shards: 'Diamantensplitter', stays: 'bleibt stehen', raze: 'Abreißen', up: (n) => `Ausbauen auf Stufe ${n}`, follow: 'Folgen', boss: 'Bossversteck besetzen', spawnOff: 'Als Spawn-Punkt wählen', spawnOn: 'Spawn-Punkt (aktiv)', baseOff: 'Aus der Basis spawnen', baseOn: 'Spawn an der Basis (aktiv)' },
  en: { hp: 'Health', armor: 'Armor', range: 'Range', dmg: 'Damage dealt', kills: 'Kills', life: 'Time left', shards: 'Diamond shards', stays: 'stays', raze: 'Tear down', up: (n) => `Upgrade to level ${n}`, follow: 'Follow', boss: 'Occupy a hideout', spawnOff: 'Use as spawn point', spawnOn: 'Spawn point (active)', baseOff: 'Spawn at the base', baseOn: 'Spawning at the base (active)' },
};
let box = null, last = '', onRaze = null, razeId = null, onFollow = null, onSpawn = null, onUp = null, onBoss = null;
const CAM = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.5a2 2 0 0 1 2-2h2.2l1.4-2h6.8l1.4 2H19a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="12.5" r="3.6"/></svg>';
export const CAMERA_ICON = CAM;

/** info: { name, id, raze (price back in $ when the unit is an own emplacement that may be torn down, else undefined), hp, mh (health now and at most), range, min (minimum range, 0 = none), dmg, kills, left, total (seconds; left null = never expires), x, y (screen point of the unit), lang } or null to close. */
export function unitStats(info, razeFn, followFn, spawnFn, upFn, bossFn) {
  onUp = upFn || null; onBoss = bossFn || null; onRaze = razeFn || null; onFollow = followFn || null; onSpawn = spawnFn || null; razeId = info ? info.id : null;
  if (!info) { if (box) box.hidden = true; last = ''; return; }
  if (!box) {
<<<<<<< HEAD
    box = document.createElement('div'); box.id = 'unitbox'; document.body.append(box);
    box.addEventListener('click', (e) => { if (e.target.closest?.('[data-boss]') && onBoss) onBoss(); if (e.target.closest?.('[data-follow]') && onFollow && razeId != null) onFollow(razeId); if (e.target.closest?.('[data-raze]') && onRaze && razeId != null) onRaze(razeId); if (e.target.closest?.('[data-up]:not([disabled])') && onUp && razeId != null) onUp(razeId); if (e.target.closest?.('[data-spawn="off"]') && onSpawn && razeId != null) onSpawn(razeId); if (e.target.closest?.('[data-spawn="base"]') && onSpawn) onSpawn(-1); });
=======
    box = document.createElement('div'); box.id = 'unitbox'; document.body.append(box); initStatHint();
    box.addEventListener('click', (e) => { if (e.target.closest?.('[data-follow]') && onFollow && razeId != null) onFollow(razeId); if (e.target.closest?.('[data-raze]') && onRaze && razeId != null) onRaze(razeId); if (e.target.closest?.('[data-up]:not([disabled])') && onUp && razeId != null) onUp(razeId); if (e.target.closest?.('[data-spawn="off"]') && onSpawn && razeId != null) onSpawn(razeId); if (e.target.closest?.('[data-spawn="base"]') && onSpawn) onSpawn(-1); });
>>>>>>> orch/stat-icons-only
  }
  const L = info.lang === 'de' ? 'de' : 'en', t = T[L], num = (n) => Math.round(n).toLocaleString(info.lang === 'de' ? 'de-DE' : 'en-US');
  const timed = info.left != null, secs = timed ? Math.max(0, Math.ceil(info.left)) : 0, deg = timed ? Math.round(360 * Math.max(0, info.left / info.total)) : 360;
  const html = `<div class="ub-name">${info.name}</div><div class="ub-body"><div class="ub-ring" style="--deg:${deg}deg" role="img" aria-label="${t.life}: ${timed ? secs + ' s' : t.stays}"><b>${timed ? secs + ' s' : '∞'}</b></div>` +
    `<div class="ub-rows"><div><span>${statTag('hp', L, t.hp)}</span><b data-k="hp">${num(Math.ceil(Math.max(0, info.hp)))} / ${num(info.mh)}</b></div><div><span>${statTag('armor', L, t.armor)}</span><b data-k="armor">${num(info.armor || 0)}</b></div><div><span>${statTag('range', L, t.range)}</span><b data-k="range">${info.min ? `${num(info.min)}–` : ''}${num(info.range)}</b></div><div><span>${statTag('dmg', L, t.dmg)}</span><b data-k="dmg">${num(info.dmg)}</b></div><div><span>${statTag('kills', L, t.kills)}</span><b data-k="kills">${num(info.kills)}</b></div></div></div>` +
    (info.shards ? `<div class="ub-rows"><div><span>${t.shards}</span><b data-k="shards">${info.shards} · ${num(info.shards * (info.shardValue || 10000))} $</b></div></div>` : '') +
    (info.boss ? `<button type="button" class="ub-follow ub-up" data-boss="1"><span>${t.boss}</span></button>` : '') +
    (info.follow ? `<button type="button" class="ub-follow" data-follow="1">${CAM}<span>${t.follow}</span></button>` : '') +
    (info.spawn ? `<button type="button" class="ub-follow${info.spawn === 'on' ? ' on' : ''}" data-spawn="${info.spawn}"${info.spawn === 'on' ? ' disabled' : ''}><span>${info.spawn === 'on' ? t.spawnOn : t.spawnOff}</span></button><button type="button" class="ub-follow${info.base ? ' on' : ''}" data-spawn="${info.base ? 'baseon' : 'base'}"${info.base ? ' disabled' : ''}><span>${info.base ? t.baseOn : t.baseOff}</span></button>` : '') +
    (info.up ? `<button type="button" class="ub-follow ub-up" data-up="1"${info.up.can ? '' : ' disabled'}><span>${t.up(info.up.to)} · ${num(info.up.cost)} $</span></button>` : '') +
    (info.raze !== undefined ? `<button type="button" class="ub-raze" data-raze="1">${t.raze} · +${num(info.raze)} $</button>` : '');
  if (html !== last) { box.innerHTML = html; last = html; }
  box.hidden = false;
  const w = box.offsetWidth, h = box.offsetHeight;
  const left = info.x + 34 + w > window.innerWidth ? info.x - 34 - w : info.x + 34;
  box.style.left = Math.max(4, left) + 'px';
  box.style.top = Math.max(4, Math.min(window.innerHeight - h - 4, info.y - h / 2)) + 'px';
}

// Battle simulation shared by the server (authoritative result) and the browser (animation).
// Deterministic: only +, -, *, / and sqrt plus the trig functions below, because
// Math.sin/cos/atan2/hypot may differ between JavaScript engines.

import { XP } from "./xp.js";
import { starVal } from "./research-star.js";
import { inside, nearest, toField } from "./tilt.js";
import { comboStats, fitFx, tugRush } from "./tug-gear.js"; // fitFx: the one of fits.js, smaller for gear drawn in "Tauziehen"
import { HELIS } from "./heli-sway.js";
import { EYE, HIGH, heightAt, highRange, highSight, paceAt, ridge } from "./map-height.js";
import { slopeBetween, cityAsk, cityBlast, cityBlocked, cityBlockedHigh, cityBox, cityFirst, cityFreeNear, cityHit, cityHouseWay, cityPace, cityPath, cityPush, cityReach, cityTight, cityTo, cityWay, cityWayTo, CITY_PACE, fogReach, townSight } from "./city.js";
import { escortPace } from "./tank-escort.js";
import { homeMid } from "./base-place.js";
import { defenseLine, tacBand, tacEdge, tacFoot, tacHash, tacOk, tacReach, tacRush, tacView, HOME_LINE, TAC, VIEW_COVER, VIEW_OK } from "./tactics.js";
import { decoNear, makeDecoIndex } from "./deco.js";
import { nearestOnSeg, wireEnds, wirePosts, WIRE } from "./wire.js";
import { WALL, isWall, wallIndex, wallSlot, outOfArc, leaveWall } from "./wall.js";
import { TUN } from "./tunnel.js";
import { garrisonPlace, garrisonPlan, UP as HUP } from "./house-up.js";
import { estateGoal, laneSide, own } from "./estate.js";
import { bossCarGoal, bossGoal, bossHomes, escortGoal, escortFar, bossIn, extortGoal, houseGap, houseGoal, houseHunt } from "./houses.js";
import { dropGoal } from "./probe.js";
import { atGoal, targetOf } from "./conquer.js";
import { areaBox } from "./take-area.js";
import { POST, postBlocks, postEyes, postGoal, roadDir, roadPace } from "./outpost.js";
import { SIT, sitHit, sitPen, sitSight } from "./situation.js";
import { REKGUN } from "./rek.js";
import { roleStats, tugKey, tugStats } from "./tug-stats.js";
import { eventRules, eventStats } from "./tug-events.js";
import { rideStep } from "./tac-new.js";
import { capacity as campCap, roleOf as campRole, slotPos as campSlot } from "./camp-form.js";

export const W = 2400; // field 1.5x the old 1600 x 900: more room, units keep their size
export const H = 5064; // (the match on the field may be wider: b.ch, FH below)
let FH = H; // width of the match being stepped (b.ch; two against two is wider), set at the start of stepBattle // // front line: 50 % wider than 3376 (docs/packages/feld-breiter.md)
export const DT = 1 / 60;
/** The Mosquito's minigun must spin up before it fires (Bene 18.12.2026): `warm` ticks (1.5 s) at the first shot and whenever more than `gap` ticks (3 s) passed since it last had a target in range. */
export const MINI = { warm: 90, gap: 180 };
export const MOUNT = { rider: 1 / 3 }; // of a mounted Guerillero's HP this part is the rider's: the horse (the other two thirds) is hit first
export const MARCH_ADD = 115; // real-time match: far from any enemy a unit moves this much faster (on top of its own speed) ...
export const MARCH_ADD_TOWN_SOL = 85; // soldiers: a little more, they stop at corners now (cityPace)
export const MARCH_ADD_TOWN = 50; // ... but inside the town only this much (streets and corners: no rushing through at full pace)
export const MARCH_GAP = 300; // ... until an enemy is within its own range plus this
export const marchGap = (u) => (u.w === "uzi" ? MARCH_GAP * 0.2 : WEAPONS[u.w]?.rush ? 0 : MARCH_GAP); // rush: the bomb runner and the ninja keep their marching speed up to the enemy // the Hoodlum brakes 80 % later (Bene 19.12.2026): only 60 instead of 300 before his range
export const SIGHT_PAD = 400; // real-time match: sight = range + 400 for everything on the ground, houses and enemies alike (Ben 18.12.2026, docs/packages/pathfinding-targeting.md)
export const SIGHT_PAD_AIR = 800; // aircraft see further: range + 800
export const sightOf = (u, a) => UNITS[u.t].see ?? a.r + (UNITS[u.t].air ? SIGHT_PAD_AIR : SIGHT_PAD); // `a` = statsFor(b, u); the one place that knows the sight (target(), houseGoal() and the picture read it)
export const MAX_SECONDS = 90; // longer ways need longer battles
export const Q = 1.15;
export const ART_FA = 0.09;
export const ART_EL = (78 * Math.PI) / 180;
export const TANK_G = 300;
/** Nobody may deploy this close to the middle line (a fifth of each half): the no-go zone. */
export const NO_GO = W / 10;
const ASS = 475;

// c = price in USD; crew = soldiers needed to operate; armor = small arms do little damage;
// bld = never advances; rs = speed when retreating (only needed where s is 0).
/** Hit body in the real-time game: the radius (field units) of the round body that collides with houses, emplacements and each other, and that
 *  bullets hit. Measured against the drawn models (USC 2.88): a man is 2 x rad, the rest is larger than that. Everything not listed: 2 x rad. */
export const HB = { bun: 60, wrb: 60, bsv: 28, nar: 26, tgr: 28, hmr: 28, apc: 28, vol: 44, dar: 40, bab: 26, btr: 30, pkr: 30, plz: 44, tun: 30, tux: 30, tex: 60, wire: 32, bag: 50, hes: 50, sol: 16, bik: 18, med: 34, rad: 34, spw: 34, tec: 30, mini: 32, kol: 44, zar: 44, shm: 44, mas: 41, lob: 43, mgx: 75, mg: 55, pak: 42, mor: 55, camp: 55 };
export const hbOf = (u, rt = true) => (rt ? HB[u.t] ?? UNITS[u.t].rad * 2 : UNITS[u.t].rad);
/** The ground a vehicle really takes, as [half length, half width] of its drawn hull (measured at USC 2.88, the gun barrel left out).
 *  Vehicles keep this much room among each other: close side by side, further apart one behind the other. */
export const BODY = { bsv: [74, 38], nar: [68, 34], med: [89, 43], rad: [89, 43], spw: [89, 43], tec: [77, 40], mini: [66, 46], kol: [82, 54], zar: [82, 54], shm: [82, 54], bab: [63, 36], dar: [84, 40], vol: [118, 56], tgr: [64, 36], hmr: [62, 38], apc: [64, 36], btr: [76, 44], pkr: [76, 44], plz: [82, 54], mas: [112, 65], lob: [108, 74] };
export const BODY_GAP = 20;
/** How two vehicles stand to each other: the hulls as rounded bars along their headings. Returns the free room between them
 *  (negative: they are inside each other) and the direction from a to c in which they part. */
export function hullRoom(a, c) {
  const bar = (u) => { const [l, w] = BODY[u.t], h = u.a ?? (u.team === 0 ? 0 : PI), s = l - w; return { x: u.x, y: u.y, dx: dcos(h) * s, dy: dsin(h) * s, w }; };
  const p = bar(a), q = bar(c);
  let best = 1e9, nx = 0, ny = 0;
  // from the two ends and the middle of one bar to the nearest point of the other, both ways round
  for (const [from, to, sign] of [[p, q, 1], [q, p, -1]]) for (const k of [-1, 0, 1]) {
    const x = from.x + from.dx * k, y = from.y + from.dy * k, ll = to.dx * to.dx + to.dy * to.dy;
    const t = ll ? Math.max(-1, Math.min(1, ((x - to.x) * to.dx + (y - to.y) * to.dy) / ll)) : 0;
    const ex = (to.x + to.dx * t - x) * sign, ey = (to.y + to.dy * t - y) * sign, d = len(ex, ey);
    if (d < best) { best = d; nx = ex; ny = ey; }
  }
  // bars that cross or lie on each other: part them sideways from the way of the first one
  const l = len(nx, ny);
  if (l < 1) { const h = a.a ?? 0, side = (c.x - a.x) * -dsin(h) + (c.y - a.y) * dcos(h) < 0 ? -1 : 1; nx = -dsin(h) * side; ny = dcos(h) * side; }
  else { nx /= l; ny /= l; }
  return { room: best - p.w - q.w, nx, ny };
}
export const UNITS = {
  sol: { c: 10000, hp: 100, d: 12, r: 238, s: 55, cd: 0.7, rad: 8 },
  kol: { kp: 1, fuel: 2, c: 500000, hp: 1250, d: 400, r: 1000, s: 70, cd: 3.5, rad: 14, noAir: 1, armor: 1, crew: 3 },
  // Zar (Tier III, Krasny Vektor only, after the T-90): the battle tank with 20 % more damage, a 15 % lower rate of fire (cd 3.5 / 0.85), 0.5 more oil, slower
  zar: { fuel: 8, c: 500000, hp: 1500, d: 480, r: 1000, s: 60, cd: 4.12, rad: 14, noAir: 1, armor: 1, crew: 3, wall: 44, long: 50 },
  // Mastodon: the heavy tank. One shot kills a battle tank; slow, thirsty, blind to aircraft. `huge`: needs the widest way through the town.
  // BTR-97 (Tier III, Krasny Vektor only): wheeled troop carrier. The heavy machine gun on the turret (d, r, cd) turns all round and leads: it picks the target and the way.
  // The men inside fire through the slits of both sides (BTR.side), only as support.
  btr: { fuel: 8, c: 420_000, hp: 1500, d: 13.3, r: 900, s: 60, cd: 0.1333, bs: 2109, rad: 16, noAir: 1, armor: 1, crew: 3, wall: 44, long: 50 },
  // Panzerkarre (Tier III, Rebels, Ben 17.12.2026): the Rebels' answer to the BTR-97, 150.000 cheaper (card 300.000) and it costs scrap instead of chips. Same turret gun and side guns, a little less armour.
  pkr: { fuel: 1, c: 270_000, hp: 1300, d: 30, r: 1100, s: 60, cd: 0.3, bs: 2109, rad: 16, noAir: 1, armor: 1, crew: 3, wall: 44, long: 50 },
  // Planierpanzer (Tier III, Rebels): the Rebels' answer to the Zar, 150.000 cheaper (card 380.000), costs scrap. Same damage per second, a little less armour.
  plz: { kp: 1, fuel: 1.5, c: 320_000, hp: 1100, d: 480, r: 1200, s: 60, cd: 4.12, rad: 14, noAir: 1, armor: 1, crew: 3, wall: 44, long: 50 },
  // Babushka (Tier III, Krasny Vektor only): a rocket truck. One salvo of `rockets.n` rockets, `gap` apart, fired from the right rail to the left, each
  // somewhere within `scatter` of the target, hurting everything on the ground within `splash`. Then it stands and loads for `load` s before it drives on.
  // K2-Volga (Tier IV, Krasny Vektor only, after the Scud on a MAZ-543): it stands, raises the missile (`scud.raise` s), fires every `cd` s at a target
  // between `min` and `r`, and drives on only with the missile laid down again. Full damage within `inner`, falling to `edge` x d at `splash`.
  vol: { fuel: 15, c: 1_170_000, hp: 900, d: 1000, r: 2500, min: 750, s: 40, cd: 12, rad: 16, noAir: 1, armor: 1, light: 1, crew: 3, wall: 50, long: 65, scud: { raise: 3, flight: 5, splash: 600, inner: 200, edge: 0.4, z: 40, back: 50 } },
  // Tigr (Tier II, Krasny Vektor only, after the GAZ Tigr): an all-round jeep with a machine gun on the roof, ground and air. Only the gun turns.
  // Narco-Pickup (tier II, Cartel, Bene 18.12.2026): a white double-cab pickup that drives like the Technical (drift into the fight, `drive`), only with three guns: the passenger (the main weapon: Hoodlum's Uzi, range 650)
  // fires at its target in every direction; two Hoodlums in the bed (`NAR`, `narGuns`) cover each side (100 degrees) and the rear. Price 250.000, 500 HP, speed 110, no chips. Oil use, hit size and light/armor flags are the AI's.
  nar: { fuel: 0.4, c: 300_000, hp: 750, d: 3.25, r: 650, s: 110, cd: 0.065, exact: 1, bs: 2109, spread: 0.13, rad: 12, noAir: 1, armor: 1, light: 1, wall: 32, long: 28 },
  // The Cartel boss's black SUV (not a card): carries the boss and his five guards to a house (`bossCarGoal`), where they all get out (`bossCarStep`). No gun. HP and speed are the AI's.
  // The Cartel boss's hideout (Bene 19.12.2026): the house he has moved into. 2000 HP (Ben 19.12.2026, was 5000: more than any tier IV unit has, and nobody has that much damage output), shoots nothing; enemies treat it like any enemy emplacement that is to be destroyed: the nearest target counts, and the house walls do not shield it (`shelter`, Bene 19.12.2026; before it was the last target and shut behind its own house). Boss dead when it falls.
  wrb: { c: 0, hp: 2000, d: 0, r: 0, s: 0, cd: 1, rad: 46, immobile: 1, shelter: 1, exit: 1, armor: 1, noAir: 1 }, // the recruiting house of La Familia (recruit-house.js); exit: units come out here
  bun: { c: 0, hp: 2000, d: 0, r: 0, s: 0, cd: 1, rad: 46, immobile: 1, shelter: 1, armor: 1, noAir: 1 },
  bsv: { keep: 1, fuel: 0.5, c: 0, hp: 800, d: 0, r: 0, s: 100, cd: 1, rad: 12, noAir: 1, armor: 1, light: 1, pass: 1, noEnd: 1, wall: 34, long: 32 },
  apc: { fuel: 1.2, c: 480000, hp: 1000, d: 8.1, r: 900, s: 80, cd: 0.1083, half: 1, bs: 2109, rad: 12, armor: 1, crew: 2 }, // the cartel APC (M113): tracked, roof MG against ground and air
  shm: { kp: 1, fuel: 1, c: 470000, hp: 1200, d: 350, r: 950, s: 60, cd: 3.5, rad: 14, noAir: 1, armor: 1, crew: 3, wall: 44, long: 50 }, // the cartel tank (M4 Sherman)
  hal: { fuel: 1.5, c: 580000, hp: 750, d: 20, r: 900, s: 130, cd: 0.5, burst: 30, rad: 7, air: 1, crew: 2, salvo: 3, gap: 0.1 }, // the cartel helicopter (H145M; range 900 since Bene 26.12.2026): like the Cobra, a salvo of three rounds
  tgr: { fuel: 3, c: 200_000, hp: 400, d: 10, r: 750, s: 90, cd: 0.1167, bs: 2109, rad: 12, armor: 1, light: 1, crew: 2 },
  // DARIA (Tier III, Terra Firma, draft: only in the unit wiki and the duel simulator, docs/features/daria-2.md): four Tomahawks one after the other, each follows its target.
  // look: sees only 1200 itself; first 2: vehicles and emplacements before soldiers. All numbers chosen by the AI.
  dar: { fuel: 8, c: 620_000, hp: 800, d: 500, r: 1700, min: 750, s: 50, cd: 1.5, rad: 14, armor: 1, light: 1, crew: 3, wall: 44, long: 60, look: 1200, first: 2, cruise: { n: 4, raise: 2.5, load: 14, splash: 50, inner: 20, edge: 0.4, speed: 2100 /* ground and air (Bene 22.12.2026) */, z: 40, back: 20 } },
  // HUM-R (Tier II, Terra Firma only, after an up-armoured Humvee with a remote weapon station, Bene 22.12.2026): the Tigr's numbers with 100 more health and half the oil; card 320,000.
  hmr: { fuel: 3, c: 330_000, hp: 500, d: 21.4, r: 800, s: 90, cd: 0.125, half: 1, bs: 2109, rad: 12, armor: 1, light: 1, crew: 2 },
  bab: { fuel: 8, c: 570_000, hp: 800, d: 50, r: 1550, s: 70, cd: 0.25, rad: 14, noAir: 1, armor: 1, light: 1, crew: 3, wall: 44, long: 50, rockets: { n: 16, gap: 0.25, load: 7.5, scatter: 250, splash: 100, flight: 1.3, z: 29, side: 9 } },
  // Lobster (Tier IV, Aegis only): a heavy flame tank, the Scorcher grown to a Goliath: the jet reaches 900 and burns for 10 every 0.1 s, also 50 % of it within 100 around the target
  lob: { fuel: 15, c: 960_000, hp: 3000, d: 10, r: 900, s: 60, cd: 0.1, rad: 20, flame: 1, blast: 100, splash: 0.5, noAir: 1, armor: 1, huge: 1, crew: 4, burn: 5 }, // burn: extra oil per second while the flame runs
  mas: { fuel: 5, c: 1560000, hp: 3600, d: 1300, r: 1100, s: 50, cd: 5.8, rad: 20, noAir: 1, armor: 1, huge: 1, crew: 4 },
  // Technical: a pickup with a light machine gun on its bed. Fast, unarmored in the fight; `armor` only lets the Javelin lock on to it, `light`: it cannot roll over houses and drives round them.
  tec: { fuel: 0.3, c: 130000, hp: 350, d: 7.6, r: 900, s: 110, cd: 0.0917, half: 1, bs: 2109, rad: 11, noAir: 1, armor: 1, light: 1, crew: 2 },
  // Guerilla biker (special unit of the cartel): a motorcycle with a machete, no firearm. It charges infantry (`foot`: it ignores everything else), gives it full
  // throttle at the end, passes close beside the target and cuts it down in one blow (d is a little over the HP of an infantryman with the Aegis bonus), then swings out
  // in an arc and goes for the next one (`bikeCharge`). `r` is only how far it sees to charge (sight = 4 x r); the blow is judged by BIKE.dF / dR around the blade line.
  bik: { fuel: 0.15, c: 100000, hp: 350, d: 115, r: 300, s: 130, cd: 0.1, rad: 9, noAir: 1, armor: 1, light: 1, bike: 1, passes: 1, foot: 1, see: 875, look: 656 }, // see: a set sight for picking the man to charge; he opens the throttle 25 % earlier than before (Bene 23.12.2026, V664: see 700 -> 875, look 525 -> 656)
  // Field ambulance (special unit of Aegis, docs/packages/spezialeinheiten-krasny-aegis-aurora.md): no weapon. Every own unit within r (vehicles and emplacements too) gets `heal` HP per second back
  // (`healStep`, never stacked). It follows the own army and stands in its middle (`supportStep`). `look`: how far it clears the fog (a truck sees little).
  med: { fuel: 0.4, c: 280000, hp: 450, d: 0, r: 700, s: 80, cd: 1, rad: 11, noAir: 1, armor: 1, light: 1, noEnd: 1, support: 1, heal: 20, targets: 2, look: 720 },
  // Radar truck (special unit of AURORA): no weapon. Its radar (public/radar.js) reaches r; a beam sweeps round and whatever enemy it crosses shows up as a ping for the owner, fog or not (drawing only).
  rad: { fuel: 0.2, c: 180000, hp: 350, d: 0, r: 1400, s: 80, cd: 1, rad: 11, noAir: 1, armor: 1, light: 1, noEnd: 1, support: 1, radar: 1, look: 720 },
  // Spawn truck (Bene 26.12.2026, only in the new "Classic", every faction but Nunca Voltar): no weapon. It follows the army and can be set up as a second spawn point (spawn-truck.js). r: the distance an enemy must keep.
  spw: { fuel: 0.5, c: 500000, hp: 400, pz: 5, d: 0, r: 900, s: 80, cd: 1, rad: 11, noAir: 1, armor: 1, light: 1, noEnd: 1, support: 1, back: 500, look: 720 }, // back: how far behind the army it drives
  // strike: bombs of an air strike do this much more damage (artillery cannot hide from the air).
  mor: { c: 400000, hp: 750, d: 120, r: 1750, min: 750, s: 0, rs: 18, cd: 5.33, rad: 13, sp: 55, spl: 250, splF: 0.25, noAir: 1, bld: 1, crew: 3 },
  // Gunship: a strafing burst (d) hits every soldier within `burst` of the target; machines get a rocket every rocketCd s.
  // The Rebels' DIY helicopter (tier III): flies like the Cobra (range, speed, oil), shoots like the Mosquito (3.75 every 0.05 s), 500 HP, one pilot; card 450,000.
  dhe: { fuel: 1.5, c: 310000, hp: 500, d: 3.75, r: 950, s: 130, cd: 0.05, bs: 3164, spread: 0.07, rad: 7, air: 1, crew: 1 },
  // Vostok-7 (Tier III, Krasny Vektor only, after the Mi-24): a gunship with a chin machine gun (10 every 0.1 s, ground and air, range 900) and two rocket pods:
  // every 5 s a volley of 4 rockets 0.15 s apart, alternately left and right, at the target in front of it (ground and air, range 900), each 125 with a splash of 100 (podStep).
  vos: { fuel: 10, c: 780000, hp: 900, d: 5, r: 900, s: 120, cd: 0.1, rad: 7, air: 1, crew: 2, pods: { n: 4, gap: 0.15, cd: 5, d: 125, splash: 100, inner: 30, edge: 0.4, speed: 1400, side: 11, out: 8, z: 60 } },
  dro: { fuel: 3, c: 600000, hp: 650, d: 20, r: 1000, s: 130, cd: 0.5, burst: 30, rad: 7, air: 1, crew: 2, salvo: 3, gap: 0.1 }, // a salvo of three rounds 0.1 s apart (20 each, 60 in all), then 0.5 s pause
  // Bomber (Tier IV, docs/packages/bomber.md; model: Boeing B-17): no gun. It lays a carpet of bombs from the first enemy it aims at (`bomberStep`), flies home to its own airfield,
  // lands on a free place, loads for BMB.load seconds and takes off again; with no place free it circles over the airfield. Never crosses the enemy's last line (`noEnd`).
  bmb: { fuel: 8, c: 1_970_000, hp: 1500, d: 0, r: 800, s: 350, cd: 3, rad: 20, air: 1, noEnd: 1, noAir: 1, crew: 3, bomber: 1, look: 720 },
  // "Tauziehen" only, test system: the biker with an Uzi. He drives attack runs past the enemy and fires on the way (narRun); a light vehicle without armour, ground targets only.
  bku: { c: 0, hp: 280, d: 3.25, r: 600, s: 130, cd: 0.065, exact: 1, bs: 2109, spread: 0.13, rad: 9, noAir: 1, armor: 1, light: 1, noEnd: 1, runs: 1, passes: 1 },
  // Mosquito minigun (Bene 18.12.2026): 15 rounds a second (every 4th tick, the pulse of the recording) with 5 damage = the old 20 x 3.75 = 75 a second; it must run up first (MINI).
  // Anti-infantry tank with a minigun: fast, shreds soldiers and light vehicles, almost nothing against a battle tank.
  mini: { fuel: 1.2, c: 480000, hp: 900, d: 5, r: 900, s: 85, cd: 1 / 15, bs: 3164, spread: 0.07, rad: 12, armor: 1, crew: 2 },
  mg: { c: 200000, hp: 600, d: 13, r: 900, s: 0, immobile: 1, cd: 0.125, exact: 1, bs: 2109, spread: 0.035, rad: 12, noAir: 1, bld: 1, crew: 2 },
  // Fortified MG nest: only the one every side starts with (it cannot be bought); 50 % more HP and 100 more range than the small nest.
  mgx: { c: 200000, hp: 900, d: 13, r: 1350, s: 0, immobile: 1, fixed: 1, cd: 0.2, bs: 2109, spread: 0.035, rad: 16, noAir: 1, bld: 1, crew: 2 },
  // Rally camp: a small supply depot that does not shoot. Own units that pass within r gather round it in a formation and hold the position (campHold).
  wire: { c: 40000, hp: 100, d: 0, r: 0, s: 0, immobile: 1, bld: 1, wire: 1, rad: 14, cd: 1 }, // barbed-wire barricade (wire.js): stops infantry, never shot at, rolled flat by heavy vehicles
  // Field works (wall.js): a block of sandbags and a HESCO block, joined to their neighbours; one man can take position behind each.
  bag: { c: 5000, hp: 500, d: 0, r: 0, s: 0, immobile: 1, bld: 1, block: 1, rad: 14, cd: 1 },
  hes: { c: 5000, hp: 1000, d: 0, r: 0, s: 0, immobile: 1, bld: 1, block: 1, rad: 14, cd: 1 },
  // Rebels' tunnel (tunnel.js): entrance (counts as the emplacement) and exit (the other end, camouflaged). Never shot at, no body; c = the price of the first 100 of length.
  tun: { c: 5000, hp: 100, d: 0, r: 0, s: 0, immobile: 1, bld: 1, tunnel: 1, rad: 14, cd: 1 }, // the entrance can be shot (100 HP): destroyed, the whole tunnel is gone (tunnelStep); the camouflaged exit cannot
  // The Rebels' large tunnel exit (Ben 17.12.2026): one per side, 500.000, once built it is where the own units appear (spawnQueue in rt.js); can be shot (1000 HP), never expires.
  tex: { c: 500000, hp: 1000, d: 0, r: 0, s: 0, immobile: 1, bld: 1, tunnel: 1, exit: 1, rad: 26, cd: 1 },
  tux: { c: 0, hp: 100, d: 0, r: 0, s: 0, immobile: 1, wire: 1, tunnel: 1, rad: 14, cd: 1 },
  camp: { c: 100000, hp: 500, d: 0, r: 650, s: 0, immobile: 1, bld: 1, camp: 1, rad: 14, cd: 1 },
  // Anti-tank emplacement: rockets (see pzf below for `rocketShot`, `ap`, `apLight`, `soft`).
  pak: { first: 1 /* takes a vehicle in range before any soldier (target) */, c: 250000, hp: 675, d: 200, r: 1100, s: 0, immobile: 1, cd: 2.4, spread: 0.015, rad: 12, bld: 1, crew: 2, rocketShot: 1, pfs: 1 /* shot and burst sound like the Panzerfaust (Bene 23.12.2026) */ },
  // Air defense system (Bene 31.12.2026): fast cannon that only aims at aircraft, one look per faction (model-flak.js).
  flak: { c: 250000, hp: 675, d: 30, r: 1200, s: 0, immobile: 1, cd: 0.2, aa: 1, bs: 2200, spread: 0.01, rad: 14, bld: 1, crew: 1, bz: 24, ml: 18 /* bz, ml: height and length of its raised barrels */ },
};
/** Panzerung (Ben 21.12.2026): every vehicle (ground and air) takes this many points less damage per hit, but at least 1 (`damage`). Tier II = 5, Tier III = 10, Tier IV = 20 (TIER in rt-cards.js; a test checks the two agree).
 *  Everything not listed has 0: soldiers, emplacements, buildings, Tier I vehicles (Biker, Radar truck). NOT the same as the flag `armor` (= "is a vehicle": Javelin, Panzerfaust, PaK lock on to it). Shown on the card as `armorVal` (`cardStats`).
 *  The AI's choices: the Boss SUV (no card) counts as Tier II = 5; the mounted Guerillero is a soldier on a horse = 0; the Biker is Tier I = 0. */
export const PANZERUNG = { nar: 5, tgr: 5, hmr: 5, tec: 5, med: 5, bsv: 5, kol: 10, zar: 10, btr: 10, pkr: 10, plz: 10, apc: 10, shm: 10, bab: 10, dar: 20, mini: 10, hal: 10, dhe: 10, vos: 10, dro: 10, vol: 20, lob: 20, mas: 20, bmb: 20 };
for (const k in PANZERUNG) UNITS[k].pz = PANZERUNG[k];
/** Oil per second only one faction burns with a shared unit: the spawn truck of Krasny Vektor 2, of Terra Magnum 0.5 (Bene 27.12.2026). */
const FUEL_OF = { krasny: { spw: 2 } };
/** Oil per second in the new "Classic" only (Bene 29.12.2026). */
export const FUEL_ALT = { bik: 0.25 }; // everywhere else 0.15
/** Oil per second of a unit; res: the research of its player (res.spot = new "Classic"). */
export const fuelOf = (key, fac, res) => (res?.spot ? FUEL_ALT[key] : undefined) ?? FUEL_OF[fac]?.[key] ?? UNITS[key]?.fuel ?? 0;
/** Armour of a soldier by weapon (Bene 23.12.2026): the Sicario takes 1 point less per hit. */
export const WEAPON_PZ = { sic: 1 };
/** The armour value of a unit type (0 when it has none). */
export const armorOf = (t) => UNITS[t]?.pz ?? WEAPON_PZ[t] ?? 0;
/** Pax Mafiosa (Bene 24.12.2026, V672): every unit of its side has PAX_ARMOR more Panzerung. Emplacements and buildings are no units (the AI's choice). t: unit type or card key. */
export const PAX_ARMOR = 5;
/** Field hospital (medic truck: healing x, range +) and combat medics (HP/s after `ticks` without a hit); the research cards read them. */
export const LAZ = { heal: 1.5, range: 100 }, SANIS = { hp: 3, ticks: 300 };
export const paxArmor = (research, t) => (research?.pax && !UNITS[t]?.immobile && !UNITS[t]?.bld ? PAX_ARMOR : 0);
/** Durchschlag (Bene 23.12.2026): the counterpart of Panzerung. A hit of a unit with `pen` takes only max(0, Panzerung - pen) off its damage, so 5 pen cancels 5 armour completely.
 *  Every unit has a value (`UNITS[k].pen`): Tier I and II 0, Tier III 10, Tier IV 20 (TIER in rt-cards.js; a test checks the two agree). The AI's choices: tactic strikes (air strike, gunship, nuke) and
 *  emplacements are no units with a tier = 0; a bomb counts as its bomber's. Shown on the card as `penVal` (`cardStats`). */
export const DURCHSCHLAG = { kol: 10, zar: 10, btr: 10, pkr: 10, plz: 10, apc: 10, shm: 10, bab: 10, dar: 20, mini: 10, hal: 10, dhe: 10, vos: 10, dro: 10, vol: 20, lob: 20, mas: 20, bmb: 20 };
for (const k in UNITS) UNITS[k].pen = DURCHSCHLAG[k] ?? 0;
export const penOf = (t) => UNITS[t]?.pen ?? 0;
const PEN_BY_ID = new WeakMap(); // per battle and tick: unit id -> the unit (looked up only when the target has Panzerung or in the new "Classic")
/** The Durchschlag behind a damage source: a unit's id, or a bomb ("bomb<team>:<bomber id>"); tactic strikes and anything else 0. */
function penetration(b, src) { const u = shooterBy(b, src); return u ? UNITS[u.t].pen + sitPen(b, u) + (u.ft ? fitFx(u.ft).pen : 0) + starOf(b, u, "pen") : 0; }
/** What the research star of its player gives this unit on a strand (new "Classic"; emplacements and buildings get nothing). */
const starOf = (b, u, key) => (b.research?.[own(u)]?.st && !UNITS[u.t]?.immobile && !UNITS[u.t]?.bld ? starVal(b.research[own(u)], key) : 0);
/** The unit behind a damage source, if there is one. */
function shooterBy(b, src) {
  const id = typeof src === "number" ? src : typeof src === "string" && src.startsWith("bomb") ? +src.slice(src.indexOf(":") + 1) : -1;
  if (!(id >= 0)) return undefined;
  let c = PEN_BY_ID.get(b);
  if (!c || c.t !== b.tick || c.n !== b.units.length) { c = { t: b.tick, n: b.units.length, m: new Map(b.units.map((u) => [u.id, u])) }; PEN_BY_ID.set(b, c); }
  return c.m.get(id);
}

/** Infantry weapons; they replace damage, range and reload time of "sol".
 *  c = price in the shop, make = cost of producing one in the own factory. */
export const WEAPONS = {
  // AK: cheap and hard hitting, but scatters at long range.
  // Panzerfaust: a slow rocket a little further than a tank gun. `ap` = share against heavy armor, `apLight` against light
  // armor, `soft` against everything without armor. Hits helicopters with full damage, MG nests 50 % harder.
  ak: { c: 50000, make: 15000, d: 15, r: 750, cd: 0.5, bs: 2109, spread: 0.09, s: 65 },
  // The Elite soldier of Krasny Vektor (tier II, after the Spetsnaz): a fast burst of three rounds of 20, 0.1 s apart, then a pause so that a burst comes every 1.5 s; ground and air.
  eli: { c: 200000, make: 60000, d: 28, r: 800, cd: 1.3, salvo: 3, gap: 0.1, bs: 2109, spread: 0.07, s: 70, hp: 180 },
  // The Cartel's Sicario (tier II, Bene 19.12.2026): AK-47, a fast burst of three 15-damage rounds every second (0.1 s apart), range 750, 150 HP, speed 85; besides he throws a C4 charge at an enemy vehicle every 6 s (c4Step: it sticks, goes off 1 s later for 300).
  sic: { c: 200000, make: 75000, d: 20, r: 750, cd: 0.8, salvo: 3, gap: 0.1, bs: 2109, spread: 0.07, s: 85, hp: 180 },
  // The Cartel's Smuggler (tier I): the courier of the smugglers' warehouse (house-up.js, smuggleStep in rt.js, `u.sm`); without a warehouse an ordinary man on foot.
  // The Cartel boss (tier II, 350.000, Bene 18.12.2026): armed like the Smuggler. Five Hoodlums (`esc`) always stand round him. He tries to move into a house his side holds; his guards surround it; after BOSS.secs in its area he has moved in
  // and while he lives (and the house stays ours) income is +BOSS.income and every unit of his side fires BOSS.fire faster. Only one at a time; the card leaves the order after its first spawn. HP, speed and no-chips are the AI's.
  bos: { c: 350000, make: 105000, d: 15, r: 600, cd: 0.5, bs: 2109, spread: 0.1, s: 65, hp: 450, boss: 1, noEnd: 1 },
  smu: { c: 40000, make: 12000, d: 10, r: 600, cd: 0.5, bs: 2109, spread: 0.1, s: 90, hp: 100, smug: 1 },
  // The Cartel's Protection racketeer (tier I): he walks to a house his side holds (one man to a house), stands in its zone and collects EXT.rate $/s while it stays ours; a pistol to keep off trouble.
  erp: { c: 50000, make: 15000, d: 10, r: 600, cd: 0.5, bs: 2109, spread: 0.1, s: 70, hp: 100, extort: 1 },
  gue: { c: 50000, make: 15000, d: 20, r: 800, cd: 0.4, bs: 2109, spread: 0.09, s: 65 }, // the Rebels' Guerillero (M2 carbine): 20 damage a shot, one shot every 0.4 s (Ben 17.12.2026)
  pzf: { c: 100000, make: 30000, d: 200, r: 800, cd: 5, spread: 0.02, rocketShot: 1, aa: 1, sting: 1, s: 50 }, // Stinger: aircraft only, a lock-on missile (see STINGER)
  // RPG soldier of Krasny Vektor: one rocket almost straight at anything on the ground, a small burst.
  rpg: { flat: 1, c: 65000, make: 22000, d: 200, r: 750, cd: 4.8, s: 60, hp: 150, jav: 1, core: 10, blast: 30, edge: 0.6 }, // ground and air (Bene 23.12.2026)
  // Gangster with an Uzi: fast on his feet and on the trigger, short range, fragile; ground targets only.
  // The Rebels' mounted Guerillero (tier II): the Guerillero on a horse. 300 HP in all, the horse's 200 are shot first; when they are gone the rider fights on at foot as a
  // normal Guerillero (`gue`: 100 HP, speed 65), see MOUNT. Rides at 110.
  gur: { c: 50000, make: 15000, d: 20, r: 800, cd: 0.4, bs: 2109, spread: 0.09, s: 121, hp: 300 }, // the same gun as the Guerillero; the horse 10 % faster (110 -> 121)
  grb: { c: 5000, make: 1500, d: 5, r: 600, cd: 0.3, bs: 2109, spread: 0.13, s: 65, hp: 100, noAir: 1 }, // the Rebels' tunnel digger: a pistol with the Hoodlum's range, walks like the assault trooper
  // Bene 23.12.2026: the rate of his new recording, 65 ms a shot, damage with it (50 a second as before). `exact`: see fire()
  uzi: { c: 5000, make: 1500, d: 3.25, r: 600, cd: 0.065, exact: 1, bs: 2109, spread: 0.13, s: 75, hp: 80, noAir: 1 },
  // Grenade launcher: lobbed grenade against ground units; everything within `blast` of the burst is hit (`core` in full).
  // The Rebels' Panzerfaust (tier II): the Javelin's rocket (dives on vehicles, emplacements and helicopters) with 250 damage and 900 range (Ben 22.12.2026: 300 before).
  rkt: { flat: 1, c: 195000, make: 57000, d: 250, r: 1000, cd: 8, s: 50, hp: 80, jav: 1, core: 17.5, blast: 50, edge: 0.6 }, // burst radius halved (Bene 23.12.2026); shoots at everything; the burst works like the Grenadier's, only bigger and with the full 250
  // The Rebels' Molotov thrower (tier I): the Grenadier's numbers, a burning bottle instead of a grenade.
  // The burst also lights a fire over the whole blast area (FIRE): it burns 5 s, every ground unit in it loses 15 HP per second (flat, no percent), fires do not stack.
  // Impact 30 (splash scales down with it: edge 60 % of 30), the fire does the real damage; the impact hurts the thrower's own side too (`ff`), the fire always does.
  mol: { c: 120000, make: 36000, d: 30, r: 600, cd: 3.0, s: 65, nade: 1, core: 60, blast: 150, edge: 0.6, noAir: 1, fire: 1, ff: 1 },
  gl: { c: 120000, make: 36000, d: 45, r: 800, cd: 3.0, s: 65, nade: 1, core: 60, blast: 150, edge: 0.6, noAir: 1 },
  // "Tauziehen" only, test system. Bomb runner: runs into the first enemy group and blows up (tug.js does the explosion, `boom`: fire() does nothing).
  spr: { c: 0, make: 0, d: 0, r: 40, cd: 1, s: 150, hp: 240, noAir: 1, boom: 1, rush: 1 },
  // "Tauziehen" only, test system. Ninja: cloaked, shows up just before he strikes, kills one infantryman with the blade (`blade`), then stays visible for NIN.seen ticks.
  nin: { c: 0, make: 0, d: 5000, r: 80, cd: 2.2, s: 140, hp: 40, noAir: 1, foot: 1, blade: 1, rush: 1 },
  // Javelin: fire-and-forget missile against vehicles, emplacements and helicopters; a heavy hit (450).
  jav: { c: 290000, make: 57000, d: 450, r: 1000, cd: 8, s: 50, hp: 80, jav: 1, armorOnly: 1, antiAir: 1 }, // antiAir: helicopters count although they are not armored
  // Shotgun: its carrier runs faster and has less HP; up close one hit kills any soldier.
  sg: { c: 60000, make: 18000, d: 25, r: 77, cd: 1.2, spread: 0, s: 88, hp: 65 },
  // Sniper rifle: very long range, slow, one shot drops a soldier. Good against unarmored and lightly armored targets
  // (`apLight`), next to nothing against heavy armor (`ap`), cannot reach aircraft.
  snp: { c: 110000, make: 33000, d: 150, r: 1375, cd: 5.5, bs: 3164, spread: 0.004, s: 50, hp: 80, noAir: 1 }, // Terra Firma's sniper: a little more range than the Ochotnik
  // The Rebels' sniper (tier I, Ben 17.12.2026): like the sniper, but a shot every 1.5 s for 50 damage (Ben 23.12.2026, before 60; 33 damage per second, `snp` 27); range and price are the AI's choice
  rsn: { c: 90000, make: 27000, d: 50, r: 1200, cd: 2, bs: 3164, spread: 0.004, s: 50, hp: 80, noAir: 1 },
  snk: { c: 110000, make: 33000, d: 170, r: 1250, cd: 5.5, bs: 3164, spread: 0.004, s: 50, hp: 80, noAir: 1 }, // Krasny Vektor's Ochotnik: a little more damage than the sniper
  fco: { c: 250000, make: 75000, d: 180, r: 1375, cd: 6, bs: 3164, spread: 0.004, s: 50, hp: 80, noAir: 1 }, // La Familia's Francotirador with a .50 rifle: like `snp`, but 180 damage every 6 s (Bene 26.12.2026)
  // Flamethrower: short range, tough carrier. Every 0.1 s `d` damage on the target and `splash` x d on every enemy soldier
  // within `blast` of it. Weak against emplacements (`soft`) and armor (`ap`), cannot reach aircraft.
  flame: { c: 40000, make: 33000, d: 5, r: 700, cd: 0.1, s: 60, hp: 200, flame: 1, blast: 60, splash: 0.5, noAir: 1, burn: 0.5 }, // burn: oil per second, only while he shoots
};
// the VIPs of the other factions in the new "Classic" (vip.js, Bene 01.01.2027): exactly the Cartel boss, a row of their own only for name, figure and weapon
for (const w of ["prs", "oba", "com"]) WEAPONS[w] = { ...WEAPONS.bos };
/** Upgrades that can be ordered for factory weapons; c is added to the production cost of each one. */
export const MODS = { scope: { c: 5000 }, rapid: { c: 5000 }, ap: { c: 10000 } };

/** A kit names a weapon with its upgrades, e.g. "ak+scope+ap" (upgrades in the order of MODS). */
export const kitOf = (base, mods) => [base, ...Object.keys(MODS).filter((m) => mods.includes(m))].join("+");
export function parseKit(kit) {
  if (typeof kit !== "string") return null;
  const [base, ...mods] = kit.split("+");
  return WEAPONS[base] && kit === kitOf(base, mods) ? { base, mods } : null;
}
export const makeCost = (kit) => {
  const k = parseKit(kit);
  return WEAPONS[k.base].make + k.mods.reduce((sum, m) => sum + MODS[m].c, 0);
};
function weaponStats(kit) {
  const k = parseKit(kit);
  if (!k) return null;
  const w = { ...WEAPONS[k.base] };
  if (k.mods.includes("scope")) {
    w.r *= 1.25;
    w.spread *= 0.6;
  }
  if (k.mods.includes("rapid")) w.cd *= 0.75;
  return w;
}
/** Air strike: bombs spread over a circle, a few seconds after the battle starts. */
// r is the whole area that gets hit: the bombs fall close enough to the middle for their blast to stay inside.
/** Repairing costs this share of the price for the HP that are missing (buying new costs the full price). */
export const REPAIR = 0.7;
/** When one side holds the field alone, it has this long to destroy the abandoned machines the other side left. */
export const CLEANUP_SECONDS = 12;
// one bomb (Bene 23.12.2026): 300 in the whole target circle. from/to: seconds after the order until it hits (so long the pilot's call and the approach last, strike-sfx.js);
// fall: how long the bomb falls; pre/past: the jet shows up `pre` s before the impact and is over the target `past` s after it (view only)
// 8 s since 01.01.2027 (Bene: a skilled player has to be able to get out; before: 5.5). Measured: from the middle of the circle every ground unit is out 1.1 to 2.6 s after the order to retreat (test/luftschlag-warnung.test.ts).
export const STRIKE = { r: 230, splash: 230, dmg: 300, bombs: 1, from: 8, to: 8, fall: 1.2, pre: 2.6, past: 0.2, cruise: 1800, height: 960, edge: 700, second: 1 }; // second: in the new Classic an air strike has two marks, the second bomb comes this many seconds after the first (Bene 31.12.2026)
/** The gunship: `secs` over the map, two guns fired by hand. A light burst is `rounds` small shells close together, the heavy gun one
 *  big one. `every`: ticks between two shots of a gun, `flight`: ticks from the shot to the impact. */
export const GUNSHIP = {
  secs: 30,
  guns: [
    { key: "light", every: 24, rounds: 5, spread: 45, r: 40, dmg: 45, house: 30, flight: 20, step: 4 },
    { key: "heavy", every: 180, rounds: 1, spread: 0, r: 200, dmg: 650, house: 700, flight: 48, step: 0 },
  ],
};
/** The shells of one shot of the gunship, as bombs (stepBattle drops them like those of an air strike). */
export function gunShells(team, gun, x, y, tick) {
  const g = GUNSHIP.guns[gun];
  return Array.from({ length: g.rounds }, (_, i) => {
    const rr = g.spread * Math.sqrt((i + 0.5) / g.rounds), a = i * 2.4 + tick * 0.37;
    return { tick: tick + g.flight + i * g.step, from: tick + i * g.step, team, gun, r: g.r, dmg: g.dmg, house: g.house, x: x + dcos(a) * rr * (g.rounds > 1), y: y + dsin(a) * rr * (g.rounds > 1) };
  });
}
/** The atom bomb: `delay` s from the order to the blast, `dmg` to everything within `r` (both sides, houses too); the ground stays
 *  contaminated for `secs` s and takes `hurt` of a unit's full health per second from whoever stands on it. */
export const BOSS = { queue: 10, secs: 10, income: 0.2, fire: 0.15, xp: 0.15, guards: 5, site: [0.5, 1, 1.5] }; // site (new Classic, Bene 01.01.2027): what his bonuses count in the rear, middle and front third of the own half's houses (houses.js bossSite; values chosen by the AI) // moving in takes 10 s; +20 % income; +15 % rate of fire for every unit, in the new Classic +15 % commander XP instead (Bene 29.12.2026)
export const EXT = { rate: 250, alt: 0.8 }; // alt: the part of it in the new Classic, 200 $/s (Bene 30.12.2026, before 100) // $/s per racketeer standing at a house of his side (Bene 19.12.2026: 250, so +1.000 every 4 s; was 200, 500, 600, 250)
export const FALLOUT = { secs: 12, hurt: 0.07 }; // the nuclear warhead of the K2-Volga (research 'warhead'): the ground within the splash radius stays contaminated for secs, as under the atom bomb
function falloutStep(b) {
  b.fallout = b.fallout.filter((s) => (b.tick - s.tick) * DT <= FALLOUT.secs);
  if (b.tick % 15) return;
  for (const s of b.fallout) for (const o of b.units) {
    if (o.dead || o.home || len(o.x - s.x, o.y - s.y) > s.r) continue;
    damage(b, o, o.mh * FALLOUT.hurt * 15 * DT, "nuke" + s.team, true);
  }
}
export const NUKE = { r: 900, delay: 5, dmg: 10000, secs: 20, hurt: 0.07, wave: { r: 4500, speed: 2250, dmg: 1100 } };
/** The front of the blast wave, `t` seconds after the impact (Bene 22.12.2026): it starts at the edge of the fire and runs out to NUKE.wave.r. */
export const nukeFront = (t) => NUKE.r + NUKE.wave.speed * t;
/** The wave brings down every house it reaches and hits every unit, on both sides, once for NUKE.wave.dmg, flat: no armour, no falloff (Bene 22.12.2026).
 *  Houses fall every 6th tick only: each fall makes the paths of the town be found again. No state of its own: the front follows from the tick. */
function nukeWave(b, s, since, ev) {
  const W = NUKE.wave, f = nukeFront(since * DT), last = f - W.speed * DT;
  if (last > W.r) return;
  const front = Math.min(f, W.r);
  const safe = b.alt ? bossHomes(b) : null; // new Classic (Bene 01.01.2027): the Cartel boss dies for good, so only the bomb itself reaches his hideout, never the wave
  if (since % 6 === 0 || f >= W.r) cityBlast(b, s.x, s.y, front, Infinity, ev, true, safe);
  for (const o of b.units) {
    if (o.dead || o.home || o.nw === s.tick * 4 + s.team) continue; // once per bomb: the bands of two ticks overlap
    const d = len(o.x - s.x, o.y - s.y);
    if (d > front || d < last - 10) continue; // 10: whoever runs towards the front must not slip through between two ticks
    o.nw = s.tick * 4 + s.team;
    if (safe && o.t === "bun") continue;
    damage(b, o, W.dmg, "nuke" + s.team, true);
    if (o.hp <= 0) o.blown = { x: s.x, y: s.y, nuke: 1 };
  }
}
function nukeStep(b, ev) {
  for (const s of b.nukes) {
    const since = b.tick - s.tick - Math.round(NUKE.delay / DT);
    if (since > 0) nukeWave(b, s, since, ev);
    if (since < 0 || since > Math.round(NUKE.secs / DT) || since % 15) continue;
    if (since === 0) { ev.push({ k: "nukehit", x: s.x, y: s.y, team: s.team }); cityBlast(b, s.x, s.y, NUKE.r, NUKE.dmg, ev, true); }
    for (const o of b.units) {
      if (o.dead || o.home || len(o.x - s.x, o.y - s.y) > NUKE.r) continue;
      damage(b, o, since === 0 ? NUKE.dmg : o.mh * NUKE.hurt * 15 * DT, "nuke" + s.team, since !== 0);
      if (since === 0 && o.hp <= 0) o.blown = { x: s.x, y: s.y, nuke: 1 };
    }
  }
}
/** A tank shell kills the soldier it hits; whoever stands close by takes this share of its damage. */
export const TANK_SPLASH = { r: 55, share: 0.04 };
export const MAS_SPLASH = { r: 70, share: 0.016 }; // Mastodon: 24 damage within 70 (battle tank: 16 within 55)
/** How far behind the middle of the technical its machine gun stands. */
export const TEC_GUN = 35;
/** The technical never slows down for an enemy: `reach` before its range it goes into one long drift that ends inside the range, side-on
 *  by `yaw` radians. `arc`: how far its path bends while sliding, `inside`: how far within the range it comes to rest, `accel`: pulling away. */
export const DRIFT = { reach: 150, inside: 50, yaw: 1.15, arc: 0.45, min: 120, still: 0.9, longest: 3, accel: 420, run0: 250, run1: 650 };
/** How much of a drift a run-up earns (0..1): none for a truck that has only just set off or stood still a moment ago, all of it after `run1` units of driving at speed. */
const driftWeight = (u, fast) => Math.min(Math.max(0, ((u.run ?? 0) - DRIFT.run0) / (DRIFT.run1 - DRIFT.run0)), Math.max(0, ((u.v ?? 0) - DRIFT.min) / (0.85 * fast - DRIFT.min)), 1);
/** Seconds a crew needs to get out of a vehicle it was told to leave. */
export const BAIL_SECONDS = 1.5;
/** Retreating and evacuating units move this much faster. */
export const RETREAT_BOOST = 1.2;

/** Attack values of a unit, taking an infantry weapon into account (undefined = unarmed). */
export function statsOf(t, w) {
  if (t !== "sol") return UNITS[t];
  let o = SOL_STATS.get(w); // one stable object per weapon kit: the caches below (SPEEDY, RANGED, RCACHE) are keyed by it; a fresh one per call made SPEEDY grow without end
  if (o === undefined) { const gun = weaponStats(w); SOL_STATS.set(w, (o = gun ? { ...UNITS.sol, ...gun } : { ...UNITS.sol, d: 0, r: 0 })); }
  return o;
}
const SOL_STATS = new Map();
/** EMP (tactics menu): strikes `delay` s after the order and lasts `secs`; units inside move at `slow` of their speed, lock-on weapons are dead. */
export const EMP = { r: 345, delay: 3, secs: 15, slow: 0.25 };
export function jammed(b, u) {
  for (const e of b.emps ?? []) {
    const age = (b.tick - e.tick) * DT;
    if (age >= EMP.delay && age < EMP.delay + EMP.secs && (u.x - e.x) * (u.x - e.x) + (u.y - e.y) * (u.y - e.y) <= EMP.r * EMP.r) return true;
  }
  return false;
}
/** statsOf with what the team of u has researched (research center, b.research). */
const SPEEDY = new Map();
/** statsOf with the speed of the faction of u (a few cached copies, no garbage per call). */
function withSpeed(d, k) {
  if (!d.s || k === 1) return d;
  let m = SPEEDY.get(d); if (!m) SPEEDY.set(d, (m = new Map()));
  let o = m.get(k); if (!o) m.set(k, (o = { ...d, s: d.s * k }));
  return o;
}
/** Scrap (the Rebels' own resource, Ben 17.12.2026): every ground vehicle leaves a wreck for 60 s with scrap in it (`scrapOf`: its price / `SCRAP.per`). Every Rebel unit with no enemy to fight walks to the nearest
 *  wreck of any side within `search` and takes `rate` scrap per second out of it while it is within `reach`. The numbers are the AI's choice. */
export const SCRAP = { hp: 10, rate: 100, reach: 160, search: 1400, passive: 0.1 };
export const scrapOf = (hp) => Math.max(1, Math.round(hp / SCRAP.hp)); // 1 scrap per 10 hit points of the vehicle (Ben 17.12.2026)
/** Vehicles that leave a wreck (60 s, scrap in it). */
/** Vehicles whose hull keeps its way while only the gun on the roof turns, all round: [height, length] of the muzzle over the vehicle's centre. */
export const TOPGUN = { tgr: [27, 17], apc: [27, 17], hmr: [30, 19] };
export const REPAIRABLE = new Set(["bsv", "nar", "tgr", "hmr", "vol", "bab", "dar", "btr", "pkr", "plz", "kol", "zar", "mas", "lob", "tec", "mini", "med", "rad", "spw", "bik", "bmb"]);
/** Fortification levels (research Befestigungen Stufe 2 and 3, docs/packages/befestigungs-level.md): factors on health (applied once to the standing emplacements, rt.js), damage, range and fire rate. */
export const FORT_LV = [null, { hp: 1, d: 1, r: 1, cd: 1 }, { hp: 1.35, d: 1.2, r: 1.08, cd: 1 }, { hp: 1.8, d: 1.45, r: 1.16, cd: 0.9 }];
export const FORT_KINDS = new Set(["mor", "mg", "pak", "flak"]);
/** MG nest and anti-tank gun: damage per shot and range of the upgraded stages are set values, not factors (Bene 23.12.2026: stage 2; stage 3 raised by
 *  the same order so that it is never the weaker one). Health and rate of fire still follow FORT_LV. */
export const FORT_STATS = { mg: { 2: { d: 20, r: 1000 }, 3: { d: 23, r: 1075, cd: 0.1094 } }, pak: { 2: { d: 350, r: 1200 }, 3: { d: 420, r: 1290 } }, flak: { 2: { d: 40, r: 1300, cd: 0.2 }, 3: { d: 50, r: 1400, cd: 0.2 } } };
/** Only in the new Classic (its players carry `spot` in their research): the shell of the upgraded howitzer (Bene 26.12.2026; everywhere else 144 and 174 by FORT_LV). */
export const FORT_STATS_ALT = { mor: { 2: { d: 250 }, 3: { d: 500 } /* 29.12.2026, before 200 and 350 */ } };
const FORTY = new Map(), FORTY_ALT = new Map();
function fortStats(d, lv, set, memo) {
  let m = memo.get(d); if (!m) memo.set(d, (m = new Map()));
  let o = m.get(lv);
  if (!o) { const f = FORT_LV[lv]; m.set(lv, (o = { ...d, d: d.d * f.d, r: Math.round(d.r * f.r), cd: d.cd * f.cd, ...set?.[lv] })); }
  return o;
}
/** Damage a shot only in the new Classic (`spot`, as above): the Guerillero, and the mounted one with the same gun (Bene 27.12.2026: 18; everywhere else 20). */
export const GUN_ALT = { gue: 15, gur: 15, snp: 100, snk: 100, flame: 7.5 }; // the two snipers: Bene 28.12.2026, everywhere else 150 and 170; the Scorcher: 29.12.2026, everywhere else 5
/** Health only in the new Classic, by weapon (a man) or type (a vehicle): the Scorcher (Bene 28.12.2026; everywhere else 200), elite soldier 180, Tigr 400, Vostok-7 900, Narco pickup 750 (29.12.2026). */
export const HP_ALT = { flame: 250, eli: 220, tgr: 600, vos: 800, nar: 700 };
/** Range only in the new Classic, in metres (34 units = 1 m), by card (Bene 01.01.2027); who is missing here keeps the range of UNITS / WEAPONS. Upgrades, research, roof and level add to it as before. */
export const RANGE_ALT = {
  ak: 30, rek: 30, gl: 30, snp: 100, snk: 100, fco: 100, rsn: 90, jav: 55, hmr: 35, tec: 35, tgr: 35, nar: 35, med: 40, mini: 50, kol: 50, dro: 50, dar: 120, mas: 65, bmb: 100,
  uzi: 25, erp: 25, smu: 25, bik: 10, sic: 35, bos: 25, apc: 50, shm: 50, hal: 50, btr: 50, zar: 55, bab: 120, vos: 50, lob: 60, vol: 200,
  gue: 30, grb: 20, mol: 25, gur: 35, rkt: 35, rpg: 35, pkr: 50, plz: 50, dhe: 50, mor: 120, mg: 50, pak: 60, flak: 60,
};
const cardOf = (u) => (u.card === "rek" ? "rek" : WEAPONS[u.w] ? (WEAPONS[u.w].boss ? "bos" : u.w) : u.t), gunOf = (k) => (k in REKS ? REKS[k] : WEAPONS[k] ?? UNITS[k]), REKS = { rek: REKGUN };
/** How much farther this unit reaches in the new Classic than its base number says. */
export const rangeUp = (u) => { const k = cardOf(u), m = RANGE_ALT[k]; return m ? m * 34 - gunOf(k).r : 0; };
/** Speeds only in the new Classic: every unit moves at a whole number of km/h (Bene 01.01.2027), rounded from UNITS / WEAPONS; 1 km/h = 34 / 3.6 units per second. A research that adds a fixed speed adds 1 km/h; what adds per cent (research, level, strategy) still counts exactly, on top of the whole number. */
const KMH = 34 / 3.6;
export const speedAlt = (s) => Math.round(s / KMH) * KMH;
const WHOLE = new WeakMap();
function wholeSpeed(d) {
  if (!d.s) return d;
  let o = WHOLE.get(d);
  if (!o) WHOLE.set(d, (o = { ...d, s: speedAlt(d.s) }));
  return o;
}
const RANGEUP = new WeakMap();
function farStats(d, up) {
  let o = RANGEUP.get(d);
  if (!o || o.r !== d.r + up) RANGEUP.set(d, (o = { ...d, r: d.r + up }));
  return o;
}
const STARRED = new WeakMap(); // stats object -> "range:speed" -> the same with the research star (kept stable, as RANGED)
function starStats(d, r, s) {
  if (!r && !s) return d;
  let m = STARRED.get(d); if (!m) STARRED.set(d, (m = new Map()));
  const k = r + ":" + s;
  let o = m.get(k); if (!o) m.set(k, (o = { ...d, r: d.r + r, s: d.s + s }));
  return o;
}
export const TANKS = new Set(["kol", "zar", "plz", "shm", "mini", "mas", "lob"]); // battle, clearance and minigun tanks; not the carriers (BTR-97, Panzerkarre, Búfalo)
/** Only in the new Classic: how much faster the shells and bullets of the tanks (TANKS) fly (Bene 30.12.2026); the Lobster's jet has no flight. */
export const SHOT_ALT = { all: 2.5, tank: 1.5, sniper: 1.25, lob: 2 }; // all: every bullet and tank shell, on top of the other two; lob: hand and rifle grenades, Molotovs (both doubled by Bene 30.12.2026). Not: the artillery (Bene), rockets and missiles, the PaK's rocket shot too
export const SNIPERS = new Set(["snp", "snk", "fco", "rsn"]);
/** How many times as fast the bullet or shell of this shooter flies. */
const shotUp = (b, u) => (b.research?.[own(u)]?.spot ? SHOT_ALT.all * (TANKS.has(u.t) ? SHOT_ALT.tank : SNIPERS.has(u.w) ? SHOT_ALT.sniper : 1) : 1);
const lobUp = (b, u) => (b.research?.[own(u)]?.spot ? SHOT_ALT.lob : 1);
const GUND = new WeakMap();
function gunStats(d, dmg) {
  let o = GUND.get(d);
  if (!o) GUND.set(d, (o = { ...d, d: dmg }));
  return o;
}
/** The recruits of Krasny Vektor carry the AK, but with their own range and rate of fire (Bene 17.12.2026). */
const REKD = new WeakMap();
function rekStats(d) {
  let o = REKD.get(d);
  if (!o) REKD.set(d, (o = { ...d, d: REKGUN.d, r: REKGUN.r, cd: REKGUN.cd }));
  return o;
}
/** Keeps a unit out of the houses. The long hulls (`long`: BTR-97, Babushka) are drawn far longer than their round hit area: their nose and tail
 *  are kept out as well. `wall` stays below the clearance of the path field (PADS in city.js). */
function pushWalls(city, u) {
  const d = UNITS[u.t];
  cityPush(city, u, d.wall ?? hbOf(u));
  if (!d.long) return;
  const a = u.a ?? (u.team === 1 ? PI : 0), dx = dcos(a) * d.long, dy = dsin(a) * d.long;
  for (const s of [1, -1]) {
    const x = u.x + s * dx, y = u.y + s * dy, p = { x, y };
    cityPush(city, p, WALL_END);
    u.x += p.x - x; u.y += p.y - y;
  }
}
const WALL_END = 40;
const RANGED = new WeakMap(); // stats object -> the same with an extra range of the side (no faction has one; only the balance tools set it) (kept stable so the research cache below still hits)
/** The numbers a unit fights with now; a man in position behind a block (wall.js) reaches farther. */
export function statsFor(b, u) {
  let d = statsNow(b, u);
  if (u.ft) d = fitStats(d, u.ft);
  if (b.tug?.combo) d = comboStats(b, u, d);
  if (u.xl > 1) d = { ...d, s: d.s * (1 + XP.spd * (u.xl - 1)) };
  if (u.wg > b.tick) d = { ...d, s: d.s * (1 + SIT.cards.keil.speed) }; // situation cards "Panzerkeil" and "Adlerauge"
  if (u.eg > b.tick) d = { ...d, r: d.r * (1 + SIT.cards.adler.range) };
  const rush = tacRush(b, u); if (rush > 1) d = { ...d, s: d.s * rush }; // strategy attack
  const more = tacReach(b, u); if (more) d = { ...d, r: d.r + more }; // strategy defensive stance
  if (b.tug?.event) d = eventStats(d, b.tug.event); // "Tauziehen": the event of the match
  return u.ic ? { ...d, r: d.r + WALL.range } : d;
}
/** The workshop (fits.js): the modules of a unit on its numbers. The secondary guns (side slits, the men in the bed, rocket pods) keep theirs. */
const FITTED = new WeakMap(); // stats object -> code -> the same with the fit (kept stable, as RANGED)
function fitStats(d, code) {
  const f = fitFx(code); if (!f || (f.dm === 1 && f.rof === 1 && f.rm === 1 && f.sm === 1)) return d;
  let m = FITTED.get(d); if (!m) FITTED.set(d, (m = new Map()));
  let o = m.get(code); if (!o) m.set(code, (o = { ...d, d: d.d * f.dm, cd: d.cd / f.rof, r: d.r > 0 ? d.r * f.rm : d.r, s: d.s * f.sm }));
  return o;
}
function statsNow(b, u) {
  let d = withSpeed(b.tug ? tugStats(statsOf(u.t, u.w), tugKey(u)) : statsOf(u.t, u.w), u.t === "bmb" ? 1 : (b.fac?.[own(u)]?.spd ?? 1)); // the bomber always flies at its own speed: no faction multiplier, no march bonus, no research
  if (b.research?.[own(u)]?.spot) d = wholeSpeed(d); // the new Classic: whole km/h
  if (b.tug?.v2) d = roleStats(d, tugKey(u)); // "Tauziehen", new rules: range and damage by the role of the card
  { const fr = b.fac?.[own(u)]?.range; if (fr && d.r > 0 && !UNITS[u.t]?.bld) { let x = RANGED.get(d); if (!x || x.r !== d.r + fr) RANGED.set(d, (x = { ...d, r: d.r + fr })); d = x; } } // b.fac[].range: what-if knob of tools/ only; a faction's range belongs in the base numbers of its units (Ben 23.12.2026)
  if (u.card === "rek") d = rekStats(d);
  if (GUN_ALT[u.w] && b.research?.[own(u)]?.spot) d = gunStats(d, GUN_ALT[u.w]);
  if (u.lv > 1 && FORT_KINDS.has(u.t)) {
    const alt = b.research?.[own(u)]?.spot && FORT_STATS_ALT[u.t];
    d = fortStats(d, u.lv, alt || FORT_STATS[u.t], alt ? FORTY_ALT : FORTY);
  }
  if (b.research?.[own(u)]?.spot) { const up = rangeUp(u); if (up) d = farStats(d, up); } // after the level of an emplacement: its extra range stays
  { const m = starOf(b, u, "rng"), k = starOf(b, u, "spd"); if (m || k) d = starStats(d, d.r > 0 ? m * 34 : 0, d.s ? k * KMH : 0); }
  if (u.roof !== undefined || u.gar !== undefined) d = { ...d, r: d.r + HUP.roofRange }; // high ground
  const r = b.research?.[own(u)];
  if (!r) return d;
  if (r.napalm && d.flame) d = { ...d, d: d.d * 1.25 };
  const ms = RSTAT[u.card ?? (u.t === "sol" ? u.w : u.t)];
  if (!ms || u.roof !== undefined || u.lv > 1) return d;
  let c = RCACHE.get(r); if (!c) RCACHE.set(r, (c = new Map()));
  const ck = u.card ?? (u.t === "sol" ? u.w : u.t), hit = c.get(ck);
  if (hit && hit.base === d) return hit.out;
  let o = d;
  for (const [rk, m] of ms) {
    if (!r[rk]) continue;
    o = { ...o, ...(m.set ?? null) };
    if (m.dm) o.d *= m.dm;
    if (m.cdm) o.cd *= m.cdm;
    if (m.sm) o.s *= m.sm;
    if (m.r) o.r += m.r;
    if (m.s) o.s += r.spot ? speedAlt(m.s) : m.s;
  }
  c.set(ck, { base: d, out: o });
  return o;
}
/** What the research of a team changes on the numbers of a unit, by unit key (card, weapon or type): [research, { dm: damage x, cdm: reload x, sm: speed x, r: range +, s: speed +, set: values }] (concept 18.12.2026). Cached per research object of the team. */
const RCACHE = new WeakMap();
/** Sizes of the caches that hold their keys strongly (SPEEDY, SOL_STATS, FORTY); a test checks they stay constant after warm-up (docs/regeln/). */
export const cacheSizes = () => ({ speedy: SPEEDY.size, sol: SOL_STATS.size, fort: FORTY.size });
const WALZE_UP = ["walze", { sm: 1.1 }], VOLK_UP = ["volk", { sm: 1.1 }];
const RSTAT = {
  ak: [["combat", { r: 100, s: 10 }]], gue: [["combat", { r: 100, s: 10 }], VOLK_UP, ["drill", { sm: 1.1, cdm: 1 / 1.15 }]], gur: [["combat", { r: 100, s: 10 }], ["kav", { sm: 1.1 }]], uzi: [["diy", { cdm: 1 / 1.2 }]], nar: [["killer", { set: { d: 15, cd: 0.25 }, r: 100 }]],
  jav: [["javblock", { dm: 1.25, r: 150 }]], zar: [WALZE_UP], btr: [WALZE_UP],
  lob: [["thermo", { set: { splash: 0.8, blast: 130 } }], WALZE_UP], bab: [WALZE_UP], smu: [["fracht", { s: 10 }]],
  rsn: [["schule", { r: 100, dm: 1.2 }]], mol: [VOLK_UP], rkt: [VOLK_UP], pkr: [["koenige", { dm: 1.1 }]], plz: [["koenige", { dm: 1.1 }]],
  eli: [["speznas", { set: { salvo: 4 } }]], snk: [["speznas", { set: { cd: 4.5 } }]],
};
/** For tools/wertquellen.mjs: the tables that change a unit's numbers (research, fortification level). */
export const statSources = () => ({ RSTAT, FORT_LV, FORT_STATS, FORT_STATS_ALT, GUN_ALT, HP_ALT, RANGE_ALT });
const PI = Math.PI;
const TAU = 2 * PI;

export function dsin(x) {
  x -= TAU * Math.floor((x + PI) / TAU); // [-PI, PI)
  if (x > PI / 2) x = PI - x;
  else if (x < -PI / 2) x = -PI - x;
  const q = x * x;
  return x * (1 - (q / 6) * (1 - (q / 20) * (1 - (q / 42) * (1 - (q / 72) * (1 - (q / 110) * (1 - (q / 156) * (1 - q / 210)))))));
}

export const dcos = (x) => dsin(x + PI / 2);

function datanUnit(z) {
  // Two argument halvings, then the series converges quickly.
  z = z / (1 + Math.sqrt(1 + z * z));
  z = z / (1 + Math.sqrt(1 + z * z));
  const q = z * z;
  return 4 * z * (1 - q * (1 / 3 - q * (1 / 5 - q * (1 / 7 - q * (1 / 9 - q * (1 / 11 - q / 13))))));
}

export function datan2(y, x) {
  if (x === 0 && y === 0) return 0;
  const ax = Math.abs(x);
  const ay = Math.abs(y);
  let a = ay <= ax ? datanUnit(ay / ax) : PI / 2 - datanUnit(ax / ay);
  if (x < 0) a = PI - a;
  return y < 0 ? -a : a;
}

const len = (x, y) => Math.sqrt(x * x + y * y);

export function mulberry32(a) {
  const f = function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.get = () => a; // the whole state is one number: a copy of the match keeps it and hands it back with set
  f.set = (v) => { a = v | 0; };
  return f;
}


/**
 * ros: [team0 units, team1 units]; lv is no longer read (there are no unit levels any more).
 * A unit is { id, t, team, x, y, w?, hp? (share 0..1), ret? (retreat at this share), crew?: [{ id, hp? }] }.
 * cmds: players' orders during the battle, [{ tick, team, id, c: "retreat" | "evac" }] sorted by tick.
 * Crews are always unarmed: once out of their machine they only run for the base.
 */
export function createBattle(ros, lv, seed, cmds = [], strikes = []) {
  // stat: damage and kills per attacker (unit id, or "strike0"/"strike1"); only counted, never read by the fight.
  const b = { lv, stat: {}, rng: mulberry32(seed), t: 0, tick: 0, cmds: [...cmds], next: 0, over: false, units: [], shells: [], bullets: [], nades: [], c4: [], missiles: [] };
  b.units = [...ros[0], ...ros[1]].map((r) => simUnit(b, r, b.rng() * 0.5));
  b.bombs = strikes.flatMap(strikeBombs).sort((p, q) => p.tick - q.tick);
  b.bomb = 0;
  checkEnd(b);
  return b;
}

/** The bombs of one air strike {team, x, y}: a spiral that covers the whole target circle; `tick` counts from the order. */
export function strikeBombs(s) {
  return Array.from({ length: STRIKE.bombs }, (_, i) => {
    const rr = (STRIKE.r - STRIKE.splash) * Math.sqrt((i + 0.5) / STRIKE.bombs);
    return {
      tick: Math.round((STRIKE.from + ((STRIKE.to - STRIKE.from) * i) / STRIKE.bombs) / DT),
      team: s.team, x: s.x + dcos(i * 2.4) * rr, y: s.y + dsin(i * 2.4) * rr,
    };
  });
}

/** Splash in the new "Classic" (Bene 27.12.2026): always half of the direct hit, for every weapon. The one unit a shot hits directly takes it in full,
 *  whoever else is within the radius takes SPLASH. The older modes keep their own shares (`old`). */
export const SPLASH = 0.5;
const splashOf = (b, o, hit, old) => (!b.alt ? old : o === hit ? 1 : SPLASH);
/** Whom a shot that lands on the ground hits directly: the nearest one within `core` of the impact (without a core: whoever it touches); null when it falls beside them. */
function directHit(b, x, y, core, ok) {
  if (!b.alt) return null;
  let hit = null, bd = Infinity;
  for (const o of b.units) {
    if (o.dead || o.home || UNITS[o.t].wire || o.ib || !ok(o)) continue;
    const d = len(o.x - x, o.y - y), r = UNITS[o.t].rad;
    if (d < bd && d <= Math.max(r, core + r * 0.5)) { bd = d; hit = o; }
  }
  return hit;
}

/** One bomb of an air strike: devastating for everything without armor. */
function explodeBomb(b, s, ev) {
  const gun = s.gun !== undefined, r = s.r ?? STRIKE.splash, dm = s.dmg ?? STRIKE.dmg;
  ev.push(gun ? { k: "gunhit", x: s.x, y: s.y, gun: s.gun, team: s.team, ...(s.sit ? { sit: 1 } : {}) } : { k: "bmbhit", x: s.x, y: s.y, r1: r * 0.6, r2: r, team: s.team, strike: 1 });
  cityBlast(b, s.x, s.y, r, s.house ?? dm, ev);
  const hit = directHit(b, s.x, s.y, 0, (o) => o.team !== s.team);
  for (const o of b.units) {
    if (o.team === s.team || o.dead || o.home || len(o.x - s.x, o.y - s.y) > r) continue;
    damage(b, o, dm * splashOf(b, o, hit, 1), (gun ? "gunship" : "strike") + s.team);
    o.lh = { x: s.x, y: s.y };
  }
}

/** (speed, 02.01.2027) Every field a unit gets sooner or later stands in this literal from the start, without a value. Added one by one while it fights, they gave 218 units 96 different
 *  shapes in the memory of the browser, and each `delete` made a slow dictionary of a unit: no read of a field in the whole rules could be made fast any more. One shape: 35 to 40 % less time a tick.
 *  So: a new field of a unit goes into this list, it is taken back with `= undefined` (never `delete`), and the literal stays below 128 fields (from there on the browser makes a dictionary of it).
 *  JSON, `?? `, `=== undefined` and the digest of a match do not see the difference. test/one-shape.test.ts */
export function simUnit(b, r, cd) {
  const mh = (r.hpMax ?? (b.research?.[own(r)]?.spot && HP_ALT[r.w ?? r.t] || statsOf(r.t, r.w).hp)) * (b.fac?.[own(r)]?.hp ?? 1); // hpMax: a unit with fewer HP than its type (the recruits of Krasny Vektor)
  const u = {
    id: r.id, t: r.t, team: r.team, x: r.x, y: r.y, w: r.w, hp: mh * (r.hp ?? 1), mh, cd,
    ret: r.ret || 0, crew: r.crew ? r.crew.map((c) => ({ ...c })) : [], empty: !!r.empty, dead: false, home: false, flee: false,
    card: undefined, gi: undefined, hid: undefined, vx: undefined, vy: undefined, tg: undefined, sk: undefined, hd: undefined, a: undefined, v: undefined, run: undefined, yaw: undefined, side: undefined, vfac: undefined, bid: undefined, left: undefined, wk: undefined, wait: undefined, esc: undefined, esi: undefined, born: undefined, sn: undefined, fa: undefined, ht: undefined, lh: undefined, dn: undefined, rc: undefined, cwt: undefined, pz: undefined, mv: undefined, wd: undefined, hg: undefined, mw: undefined, dt: undefined, ga: undefined, vo: undefined, vf: undefined, vw: undefined, hx: undefined, hy: undefined, hs: undefined, sv: undefined, deadAt: undefined, xpd: undefined, xp: undefined, xl: undefined, ax: undefined, ay: undefined, el: undefined, ta: undefined, al: undefined, lk: undefined, hgx: undefined, hgy: undefined, go: undefined, gv: undefined, wu: undefined, lt: undefined, spn: undefined, up: undefined, sal: undefined, loadT: undefined, load: undefined, sg: undefined, tac: undefined, tp: undefined, tc: undefined, ph: undefined, pu: undefined, pn: undefined, pw: undefined, at: undefined, cp: undefined, pk: undefined, cov: undefined, wbt: undefined, wbk: undefined, ic: undefined, cam: undefined, roof: undefined, gar: undefined, rz: undefined, lv: undefined, away: undefined, evac: undefined, bk: undefined, pat: undefined, hk: undefined, est: undefined, cons: undefined, nc: undefined, rf: undefined, hat: undefined, eg: undefined, wg: undefined, ft: undefined, loan: undefined,
  };
  if (r.own !== undefined) u.own = r.own; // two against two: the player it belongs to (estate.js)
  return u;
}

/** Still standing and fighting: not dead, not in the base and not on the way there. */
const holds = (u) => !u.dead && !u.home && !u.flee && !leaving(u);
/** The crew is getting out on order. */
const leaving = (u) => u.evac !== undefined;

/**
 * Who is left after the battle, per team: { id, hp: share 0..1, field: holds the field }.
 * Crews of intact vehicles are not listed (they stay aboard); crews that are getting out are.
 */
export function outcome(b) {
  return [0, 1].map((team) => {
    const list = [];
    for (const u of b.units) {
      if (u.team !== team || u.dead) continue;
      // Unmanned machines stay on the field.
      const empty = u.empty || u.evac !== undefined;
      if (empty) list.push({ id: u.id, hp: u.hp / u.mh, field: true, empty: true });
      else if (!leaving(u)) list.push({ id: u.id, hp: u.hp / u.mh, field: holds(u) });
      if (leaving(u)) for (const c of u.crew) list.push({ id: c.id, hp: c.hp ?? 1, field: false });
    }
    return list;
  });
}

/** Runs the battle to its end (no rendering). */
export function runBattle(b) {
  const events = [];
  while (!b.over) {
    stepBattle(b, events);
    events.length = 0;
  }
  return b;
}

function checkEnd(b) {
  if (b.rt) return; // real-time match (rt.js): it ends by a unit entering the enemy zone, never by the old rules
  const act = [false, false];
  const empty = [false, false];
  // Retreating units keep the battle going until they reach their base: they can still be caught.
  for (const u of b.units) if (!u.dead && !u.home) (u.empty ? empty : act)[u.team] = true;
  // timeout: both sides still stand when the time is up (the rules then decide by what is left).
  if (b.t > MAX_SECONDS) return void Object.assign(b, { over: true, timeout: act[0] && act[1] });
  if (act[0] && act[1]) return void (b.over = false);
  // One side holds the field alone: it gets a few seconds to destroy the machines the other side abandoned.
  if ((act[0] && empty[1]) || (act[1] && empty[0])) {
    b.clean ??= b.t;
    if (b.t - b.clean <= CLEANUP_SECONDS) return void (b.over = false);
  }
  b.over = true;
}

/**
 * Whom u attacks: the nearest enemy, no matter what it is. The first one that comes into range is locked in
 * until it is eliminated, so counters have to be placed by the player. A locked target that left the range is
 * given up as soon as another enemy is nearer or in range (emplacements always look again).
 */
// ---------- spatial grid: everybody only looks at the cells around them, instead of at every other unit ----------
/** `on: false` computes the old way, unit against unit (the tests compare both). */
export const GRID = { on: true };
const CELL = 200; // target search
const SLACK = 8; // units move a little after the grid was built
let foes = null; // per team, built at the start of a step of the real-time match

function makeGrid(size, w) {
  const cols = Math.ceil(w / size) + 1, rows = Math.ceil(FH / size) + 1;
  const col = (x) => Math.max(0, Math.min(cols - 1, Math.floor(x / size)));
  const row = (y) => Math.max(0, Math.min(rows - 1, Math.floor(y / size)));
  return { size, cols, rows, col, row, cells: new Array(cols * rows) };
}
const gridAdd = (g, x, y, v) => {
  const k = g.col(x) * g.rows + g.row(y);
  (g.cells[k] ?? (g.cells[k] = [])).push(v);
};

function addFoes(b) {
  for (; foes.n < b.units.length; foes.n++) {
    const e = b.units[foes.n];
    if (e.dead || e.home) continue;
    const t = foes[e.team];
    e.gi = foes.n; // place in b.units: among equally near enemies the earlier one wins, as before
    t.list.push(e);
    gridAdd(t.grid, e.x, e.y, e);
    if (e.x < t.x0) t.x0 = e.x;
    if (e.x > t.x1) t.x1 = e.x;
    if (e.y < t.y0) t.y0 = e.y;
    if (e.y > t.y1) t.y1 = e.y;
  }
}
function buildFoes(b) {
  const side = () => ({ list: [], grid: makeGrid(CELL, b.w), x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 });
  foes = [side(), side()];
  foes.n = 0;
  addFoes(b);
}

/** Calls `look` for every enemy that could be the nearest one within `reach`; `best2()` is the distance² found so far. */
function scan(b, u, reach, look, best2) {
  if (foes.n < b.units.length) addFoes(b); // a crew that has just bailed out
  const t = foes[1 - u.team];
  if (t.list.length <= 32) {
    for (const e of t.list) look(e);
    return;
  }
  const dx = Math.max(t.x0 - u.x, 0, u.x - t.x1), dy = Math.max(t.y0 - u.y, 0, u.y - t.y1);
  if (dx * dx + dy * dy > (reach + SLACK) * (reach + SLACK)) return; // the whole enemy army is out of reach
  const g = t.grid, cx = g.col(u.x), cy = g.row(u.y);
  const cell = (x, y) => {
    if (x < 0 || y < 0 || x >= g.cols || y >= g.rows) return;
    const c = g.cells[x * g.rows + y];
    if (c) for (const e of c) look(e);
  };
  const last = Math.max(g.cols, g.rows);
  for (let k = 0; k < last; k++) {
    if (!k) cell(cx, cy);
    else {
      for (let x = cx - k; x <= cx + k; x++) { cell(x, cy - k); cell(x, cy + k); }
      for (let y = cy - k + 1; y < cy + k; y++) { cell(cx - k, y); cell(cx + k, y); }
    }
    // everything not yet looked at is at least this far away
    const beyond = k * g.size - SLACK;
    if (beyond > 0 && (beyond > reach || best2() < beyond * beyond)) return;
  }
}

/** Is (x, y) inside a standing house or closer to one than `pad`? */
const inWall = (b, x, y, pad) => { for (const c of b.city) if (!c.dead && inside(c, x, y, pad)) return true; return false; };
/** The nearest free spot to (x, y), searched in rings of 20 from `from` outwards, `first` is the direction tried first (deterministic: 16 fixed angles). */
function freeSpot(b, u, x, y, from = 0, first = 0) {
  const pad = Math.max(14, hbOf(u) * 0.5);
  if (!b.city?.length || (!from && !inWall(b, x, y, pad))) return [x, y];
  for (let r = Math.max(20, from); r <= 400; r += 20) for (let k = 0; k < 16; k++) {
    const a = first + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 0.3927, px = x + dcos(a) * r, py = y + dsin(a) * r;
    if (px > 0 && py > 0 && py < b.ch && !inWall(b, px, py, pad) && !slopeBetween(b.city, x, y, px, py)) return [px, py];
  }
  return [x, y];
}

/** A unit that has not got anywhere for 8 s although it kept trying to walk (a corner, a jam, a wall of houses) turns round: for a few seconds it
 *  walks away from where it wanted to go, 50 degrees to one side (the side alternates), then it looks for its way again (path field, steering).
 *  Every failed try makes the turn longer (2.5 s, then 3.7 s, up to 9.7 s); free running forgets the failures again. */
function detour(b, u, vx, vy) {
  u.mv = b.tick;
  const s = len(vx, vy);
  if (s) { u.wd = [vx / s, vy / s]; }
  if (u.dt && b.tick < u.dt.until) return [u.dt.x * s, u.dt.y * s];
  return [vx, vy];
}
/** A man at a corner turns through a few quick glances while he creeps on: he looks round and clears it (the Hoodlum twitchier). */
function lookRound(b, u) {
  const z = u.pz, n = z.keys.length, seg = Math.min(0.999, (b.tick - z.t0) / z.dur) * (n + 1), i = Math.floor(seg), f = seg - i;
  const from = i === 0 ? 0 : z.keys[i - 1], to = i < n ? z.keys[i] : 0, k = Math.min(1, f / z.snap), e = k * k * (3 - 2 * k); // quick turn, then hold: a glance, not a sway
  u.lk = from + (to - from) * e + (u.w === "uzi" ? 0.06 * dsin(b.tick * 0.55 + u.id * 3) : 0); // how far he looks to the side: the head turns on its own (poseSoldier), the body keeps its heading
}
function unstick(b, u) {
  const d = UNITS[u.t];
  if (!b.rt || d.air || d.bld || d.immobile || u.dead || u.home) return;
  if (b.tick - (u.mv ?? -1e9) > 3 || u.empty || !u.wd) { u.wk = null; return; } // it is not trying to walk (fighting, waiting, fallen)
  if (!u.wk) { u.wk = { x: u.x, y: u.y, t: b.tick }; return; }
  if (b.tick - u.wk.t < 60) return; // look every second (docs/packages/pathfinding-targeting.md, stuck stages)
  const moved = len(u.x - u.wk.x, u.y - u.wk.y);
  u.wk.x = u.x; u.wk.y = u.y; u.wk.t = b.tick;
  if (moved >= 8) { u.sn = 0; if (moved > 30) u.dn = Math.max(0, (u.dn || 0) - 0.25); return; }
  if (u.dt && b.tick < u.dt.until) return; // already turning
  u.sn = (u.sn || 0) + 1; // seconds in the same place although it tries to walk
  if (u.sn === 1) { if (u.hg) u.hgx = { k: u.hg.k, until: b.tick + 1800 }; u.hg = null; return; } // stage 1 (1 s): drop the house goal, pick another house (the old one is barred for 30 s)
  if (u.sn === 2) { // stage 2 (2 s): a quarter turn to the freer side for 1.5 s
    const sx = -u.wd[1], sy = u.wd[0], free = (k) => { const px = u.x + sx * k * 140, py = u.y + sy * k * 140; return b.city?.length && cityBlocked(b.city, u.x, u.y, px, py, 18) ? 0 : 1; };
    const f1 = free(1), f2 = free(-1), side = f1 !== f2 ? (f1 ? 1 : -1) : ((u.id + (u.dn | 0)) % 2 ? 1 : -1);
    u.dt = { x: sx * side, y: sy * side, until: b.tick + 90 };
    return;
  }
  if (u.sn < 4) return;
  u.sn = 0; u.dn = (u.dn || 0) + 1; // stage 3 (4 s): back up about 150, then find the way again (each failure backs up longer)
  const a = datan2(-u.wd[1], -u.wd[0]) + ((u.id + u.dn) % 2 ? 0.35 : -0.35);
  u.dt = { x: dcos(a), y: dsin(a), until: b.tick + Math.round(90 + Math.min(u.dn, 6) * 40) };
  if (u.dn >= 2 && vehicle(u)) u.nc = b.tick + 600; // stage 4 (8 s): a vehicle tries the narrow paths for 10 s
  if (u.dn >= 3) { // stage 5 (12 s): the last way out, to the nearest free spot (at least 100 away, towards the enemy end first)
    const [fx, fy] = freeSpot(b, u, u.x, u.y, 100, u.team === 0 ? 0 : Math.PI);
    if (fx !== u.x || fy !== u.y) { u.x = fx; u.y = fy; u.vx = 0; u.vy = 0; u.dt = null; u.wk = null; u.dn = 2; }
  }
}

/** Real-time match: a walking unit bends round emplacements (and abandoned machines) in its way instead of pushing into them;
 *  the pushing apart in separate() alone left it stuck in front of them. Vehicles are in the way too when they stand, come towards
 *  it or are much slower: it sees that early and goes past at the side. Returns the new velocity, same speed. */
let blocks = [];
// Where the blocks stood when the list was made, as plain numbers (speed of steer, V789): every walker looks at every block in every tick, and
// reading the place off the unit itself was most of that cost with hundreds of them. The numbers only sort out blocks that are far from the
// window along the way; BLOCK_SLACK is how far a block may have moved since (one tick of driving and pushing is a few units). What is not
// sorted out is read from the unit as before, so the result is the same. NaN: always read from the unit (a body size of its own).
let BKX = new Float64Array(256), BKY = new Float64Array(256), BKH = new Float64Array(256);
const BLOCK_SLACK = 96;
// "Tauziehen" has thousands of walkers and hundreds of vehicles: there the obstacles lie in a grid, and a walker looks only at
// those in the window along its way, BLOCK_SIDE to each side. The list is walked in its old order.
const BLOCK_CELL = 256, BLOCK_SIDE = 520;
// Every other match (V846): the same grid finds the obstacles that push a walker aside (all of them lie nearer to its way than BLOCK_SIDE, bexact); the row of
// obstacles beside the way (`spans`) is only needed once something pushes, and is then read from the whole list as before. So the result is the old one, number for number.
let bgrid = null, BCAND = new Int32Array(256), bwide = 0, bexact = false;
function blockGrid(b) {
  bgrid = null; bexact = !b.tug;
  if (!GRID.on || blocks.length <= 48) return;
  bgrid = { cols: Math.ceil(b.w / BLOCK_CELL) + 1, rows: Math.ceil((b.ch ?? FH) / BLOCK_CELL) + 1, cells: [] };
  if (BCAND.length < blocks.length) BCAND = new Int32Array(blocks.length * 2);
  bwide = 0;
  for (let i = 0; i < blocks.length; i++) {
    const f = blocks[i], k = bcell(f.x, bgrid.cols) * bgrid.rows + bcell(f.y, bgrid.rows);
    (bgrid.cells[k] ?? (bgrid.cells[k] = [])).push(i);
    bwide = Math.max(bwide, f.hb ?? (HBT[f.t] ??= hbOf(f)));
  }
}
const bcell = (v, n) => Math.max(0, Math.min(n - 1, Math.floor(v / BLOCK_CELL)));
/** The obstacles around the way of (ux, uy) towards (dx, dy) (length 1), from `from` to `to` along it; returns their number, in BCAND. */
function blocksNear(ux, uy, dx, dy, from, to) {
  const x0 = ux + Math.min(dx * from, dx * to) - Math.abs(dy) * BLOCK_SIDE, x1 = ux + Math.max(dx * from, dx * to) + Math.abs(dy) * BLOCK_SIDE;
  const y0 = uy + Math.min(dy * from, dy * to) - Math.abs(dx) * BLOCK_SIDE, y1 = uy + Math.max(dy * from, dy * to) + Math.abs(dx) * BLOCK_SIDE;
  const G = bgrid;
  let m = 0;
  for (let x = bcell(x0, G.cols), xe = bcell(x1, G.cols); x <= xe; x++) for (let y = bcell(y0, G.rows), ye = bcell(y1, G.rows); y <= ye; y++) {
    const c = G.cells[x * G.rows + y];
    if (c) for (let q = 0; q < c.length; q++) BCAND[m++] = c[q];
  }
  BCAND.subarray(0, m).sort();
  return m;
}
function blockPlaces() {
  const n = blocks.length; if (BKX.length < n) { BKX = new Float64Array(n * 2); BKY = new Float64Array(n * 2); BKH = new Float64Array(n * 2); }
  for (let i = 0; i < n; i++) { const f = blocks[i], own = f.hb !== undefined && f.hb !== null; BKX[i] = own ? NaN : f.x; BKY[i] = f.y; BKH[i] = own ? NaN : (HBT[f.t] ??= hbOf(f)); }
}
const HBT = Object.create(null); // hit body by kind, filled on first use (speed of steer)
const VEH = Object.create(null); // is this kind a ground vehicle: asked many thousand times a tick
const vehicle = (u) => VEH[u.t] ?? (VEH[u.t] = !!UNITS[u.t].armor && !UNITS[u.t].air);
/** Brings a man up from the tunnel at (x, y). */
function surface(b, u, x, y, ev) {
  [u.x, u.y] = freeSpot(b, u, x, y); // never inside a wall: the nearest free spot (the digger comes up where he went in, the exit may lie between houses)
  x = u.x; y = u.y; u.vx = 0; u.vy = 0; u.tg = null; u.dg = undefined;
  b.units.push(u);
  ev.push({ k: "tunOut", x, y, team: u.team });
}
/** The Rebels' tunnels (tunnel.js, docs/packages/tunnel.md). A digger that comes within his range of an unfinished own entrance goes under at once and digs
 *  TUN.dig per second; when the length is dug every digger comes up at the exit. Own infantry near a FINISHED entrance, whose exit lies further towards the enemy,
 *  goes in, walks the tunnel at its own speed (as on the surface, boosts included) and comes up at the exit. Underground a man is out of b.units: nobody sees,
 *  shoots or counts him. Both ends can only be removed by tearing the tunnel down (then everybody inside comes up at the entrance). */
/** The own entrance that draws this man (TUN.pull): a digger to an unfinished one, other infantry to a finished one whose exit lies ahead; null when none. */
let tpeKey = null, tpeList = [];
function tunnelPull(b, u) {
  if (u.t !== "sol" || u.w === "gur" || u.gar !== undefined || u.cov !== undefined || u.flee || u.hp <= 0) return null;
  if (tpeKey?.b !== b || tpeKey.tick !== b.tick) { tpeKey = { b, tick: b.tick }; tpeList = b.units.filter((e) => e.t === "tun" && !e.dead && !e.home && !(e.cons > 0)); }
  let best = null, bd = TUN.pull * TUN.pull;
  for (const e of tpeList) {
    if (e.team !== u.team) continue;
    const dir = e.team === 0 ? 1 : -1, done = e.dug >= e.len;
    if (done ? (e.ex - e.x) * dir < TUN.ahead : u.w !== "grb") continue;
    const dx = e.x - u.x, dy = e.y - u.y, d2 = dx * dx + dy * dy;
    if (d2 < bd) { bd = d2; best = e; }
  }
  return best;
}
function tunnelStep(b, ev) {
  for (const x of b.units) if (x.t === "tux" && !x.home && !x.dead) { const en = b.units.find((q) => q.id === x.pair); if (!en || en.dead || en.home || en.hp <= 0) x.home = true; } // the entrance is shot down or torn down: the exit goes with it
  const under = (b.tun ??= []);
  const ends = b.units.filter((u) => u.t === "tun" && !u.dead && !u.home && u.hp > 0);
  if (!ends.length && !under.length) return;
  const dt = DT, take = new Set();
  for (const e of ends) {
    if (e.cons > 0) continue; // still being built
    const done = e.dug >= e.len, dir = e.team === 0 ? 1 : -1;
    for (const u of b.units) {
      if (u.team !== e.team || u.t !== "sol" || u.w === "gur" || u.dead || u.home || u.hp <= 0 || u.flee || u.gar !== undefined || u.cov !== undefined || u.tac >= TAC.GUARD || take.has(u)) continue;
      const dx = u.x - e.x, dy = u.y - e.y, d2 = dx * dx + dy * dy;
      if (!done) {
        if (u.w === "grb" && d2 <= TUN.touch * TUN.touch) { take.add(u); e.ghost = undefined; /* the digger is in: the entrance now counts as built */ under.push({ u, tun: e.id, mode: "dig", ox: u.x, oy: u.y }); ev.push({ k: "tunIn", x: u.x, y: u.y, team: u.team }); }
      } else if (d2 <= TUN.touch * TUN.touch && !u.tg && (e.ex - e.x) * dir >= TUN.ahead) {
        take.add(u);
        const d = statsFor(b, u);
        under.push({ u, tun: e.id, mode: "go", p: 0, v: (d.s || 65) * TUN.speed + MARCH_ADD, ox: e.x, oy: e.y });
        ev.push({ k: "tunIn", x: e.x, y: e.y, team: u.team });
      }
    }
  }
  if (take.size) b.units = b.units.filter((u) => !take.has(u));
  if (!under.length) return;
  const byId = new Map(ends.map((e) => [e.id, e]));
  const keep = [];
  const digging = new Map();
  for (const m of under) {
    const e = byId.get(m.tun);
    if (!e) {
      const q = b.units.find((o) => o.id === m.tun);
      if (m.mode === "dig" && !q?.home && !q?.torn) continue; // the entrance was shot down before the tunnel was through: the digger dies with it
      surface(b, m.u, m.ox, m.oy, ev); // the tunnel was torn down (or was finished): up where he went in
      continue;
    }
    if (m.mode === "dig") {
      if (e.dug >= e.len) { surface(b, m.u, e.ex + ((m.u.id * 37) % 7 - 3) * 10, e.ey + ((m.u.id * 53) % 7 - 3) * 10, ev); continue; }
      digging.set(e, (digging.get(e) ?? 0) + 1);
      keep.push(m);
    } else {
      m.p += m.v * dt;
      if (m.p >= e.len) surface(b, m.u, e.ex + ((m.u.id * 37) % 7 - 3) * 10, e.ey + ((m.u.id * 53) % 7 - 3) * 10, ev);
      else keep.push(m);
    }
  }
  for (const [e, n] of digging) {
    e.dug = Math.min(e.len, e.dug + n * TUN.dig * (b.research?.[own(e)]?.stuetz ? 1.5 : 1) * dt); // Stützbalken: 75 instead of 50 per second
    if (e.dug >= e.len) { const x = b.units.find((q) => q.id === e.pair); if (x) delete x.ghost; } // through: the exit counts as built
  }
  b.tun = keep;
}

/** A heavy vehicle (tank, assault gun, Mosquito): it rolls over barbed wire. Light ones (technical, motorbike, trucks) and infantry are stopped by it. */
const heavyVeh = (u) => { const d = UNITS[u.t]; return !!d.armor && !d.air && !d.light && !d.bike; };
/** Barbed wire stops every body that is not a heavy vehicle (it is pushed out of the wall, so it has to walk round); a heavy vehicle that touches it flattens it. */
function wireStep(b, ev) {
  const wires = b.units.filter((w) => w.t === "wire" && !w.dead && !w.home);
  if (!wires.length) return;
  for (const u of b.units) {
    if (u.dead || u.home || u.t === "wire" || u.hp <= 0) continue;
    const d = UNITS[u.t];
    if (d.air || d.bld || d.immobile || u.gar !== undefined || u.roof !== undefined) continue;
    const heavy = heavyVeh(u);
    for (const w of wires) {
      if (w.home) continue;
      const [e0, e1] = wireEnds(w.x, w.y, w.wa), q = nearestOnSeg(e0[0], e0[1], e1[0], e1[1], u.x, u.y), dx = u.x - q[0], dy = u.y - q[1], dd = Math.sqrt(dx * dx + dy * dy), reach = WIRE.thick + hbOf(u) * (heavy ? 0.6 : 0.5);
      if (dd >= reach) continue;
      if (heavy) { w.home = true; ev.push({ k: "expire", u: w }); continue; }
      const nx = dd > 0.01 ? dx / dd : -WIRE.dirs[w.wa & 3][1], ny = dd > 0.01 ? dy / dd : WIRE.dirs[w.wa & 3][0];
      u.x = q[0] + nx * reach; u.y = q[1] + ny * reach;
    }
  }
}
/** The decoration of the field (deco.js): palms, trees, groves, wells and boulders are solid and every vehicle drives round them; the rest (barrels, crates, tents, lanterns ...)
 *  is flattened by every vehicle except the motorbike (b.dc: id -> tick + 1). The list comes from the picture code through setDecoSource (the server never loads it). */
let decoSrc = null, deco = null, decoCity = null;
const NO_CITY = [];
export const setDecoSource = (fn) => { decoSrc = fn; decoCity = null; deco = null; };
function decoFor(b) {
  if (!b.rt || (!decoSrc && !b.city?.deco)) return null;
  const key = b.city || NO_CITY;
  if (decoCity !== key) { decoCity = key; const l = b.city?.deco ?? decoSrc(b.city) /* a map of the editor brings its own scenery */; deco = l ? (deco && deco.list === l ? deco : makeDecoIndex(l)) : null; }
  return deco;
}
/** The motorbike cannot flatten anything and its turns are wide at speed, so it does not get pushed round things like the others: it looks ahead and takes the heading nearest to the
 *  wanted one whose lane is free of scenery and houses (u.av: the side it is passing on, kept until the way is free). `reach`: no need to look further than that. */
const BIKE_SWERVE = [0.25, 0.5, 0.8, 1.15, 1.5, 1.9, 2.4];
function bikeWay(b, u, want, sp, reach = 1e9) {
  const circle = sp / Math.max(0.5, bikeRate(UNITS[u.t], sp)), L = Math.min(reach, Math.max(50 + sp * 0.7, circle * 1.1 + 40)), half = hbOf(u) * 0.6 + 6; // looks one turning circle ahead: fast, it needs the room to bend round in time
  const foes = []; // enemy vehicles in sight: the biker goes round them (their guns would kill it); the charge itself goes for infantry only
  if (b.units) { const sg = sightOf(u, statsFor(b, u)); for (const f of b.units) if (f.team !== u.team && !f.dead && !f.home && !f.ghost && !f.hid && UNITS[f.t].armor && len(f.x - u.x, f.y - u.y) < sg) foes.push(f); }
  const free = (h) => {
    const cx = dcos(h), cy = dsin(h), ey = u.y + cy * L;
    let ok = true;
    if (deco) {
      const look = (id, d) => {
        const dx = d.x - u.x, dy = d.y - u.y, along = dx * cx + dy * cy;
        if (along > 0 && along < L + d.r && Math.abs(dy * cx - dx * cy) < d.r + half) ok = false;
      };
      decoNear(deco, deco.solid, u.x + cx * L * 0.5, u.y + cy * L * 0.5, L * 0.5 + half, look);
      decoNear(deco, deco.soft, u.x + cx * L * 0.5, u.y + cy * L * 0.5, L * 0.5 + half, look);
    }
    for (const f of foes) { const dx = f.x - u.x, dy = f.y - u.y, along = dx * cx + dy * cy; if (along > -20 && along < L + 60 && Math.abs(dy * cx - dx * cy) < hbOf(f) + 90 + half) ok = false; }
    return ok && !(b.city && cityBlocked(b.city, u.x, u.y, u.x + cx * L, ey, hbOf(u) - 2)); // (less than his body: pressed against a wall he still finds the ways along it)
  };
  if (free(want)) { u.av = undefined; return want; }
  const side = u.av || (u.id % 2 ? 1 : -1);
  for (const off of BIKE_SWERVE) for (const k of [side, -side]) if (free(want + k * off)) { u.av = k; return want + k * off; }
  u.av = side;
  return want + side * 2.4; // boxed in: turn round on the spot
}
/** The speed it swerves at: slow enough for a tight turn. */
const bikeSlow = (u, sp) => sp; // on the march the biker never brakes for a swerve: it looks far enough ahead to take the bend at speed
const bikeSwing = (u, sp) => (u.av ? Math.min(sp, UNITS.bik.s * 0.8) : sp); // the tight turn of the strike manoeuvre
/** A ground vehicle looks ahead for houses like the motorbike does (`bikeWay`): its lane (one turning circle plus braking room ahead) is checked against the standing houses, and when a wall
 *  lies in it, it takes the nearest heading to the wanted one whose lane is free, in good time and on the same side as before (`u.vw`), and brakes a little while it bends (docs/packages/vehicle-lookahead.md).
 *  It used to drive straight at the wall until it touched it and was pushed off (`pushWalls`). `goal`: a lane never reaches past the goal itself (a house to take, the enemy). Returns [vx, vy]. */
const WALL_LOOK = 110; // how far ahead a vehicle that goes round a tree looks for walls
const VEH_SWERVE = [0.3, 0.6, 0.95, 1.3, 1.7];
const angDiff = (a, c) => { let x = a - c; while (x > PI) x -= 2 * PI; while (x < -PI) x += 2 * PI; return x; };
function houseAhead(b, u, vx, vy, sp, goal) {
  if (!((b.tick + u.id) % 3 === 0) && u.vo !== undefined) { // the look is renewed every third tick (a lane changes slowly), in between the last offset and braking factor hold
    const h = datan2(vy, vx) + u.vo, v = sp * u.vf;
    return [dcos(h) * v, dsin(h) * v];
  }
  const d = UNITS[u.t], pad = (d.wall ?? hbOf(u)) - 1;
  let L = Math.max(110, sp / TURN_MACHINE * 1.1 + sp * 0.5 + (d.long ?? 0));
  if (goal) L = Math.min(L, Math.max(0, len(goal.x - u.x, goal.y - u.y) - 20));
  u.vo = 0; u.vf = 1;
  if (L < 40) return [vx, vy];
  const h0 = datan2(vy, vx);
  const free = (h, l = L) => !cityBlocked(b.city, u.x, u.y, u.x + dcos(h) * l, u.y + dsin(h) * l, pad);
  let off = 0;
  if (!free(h0)) {
    const side = u.vw || (u.id % 2 ? 1 : -1);
    let found = false;
    for (const o of VEH_SWERVE) { for (const k of [side, -side]) if (free(h0 + k * o)) { u.vw = k; off = k * o; found = true; break; } if (found) break; }
    if (!found) { u.vw = side; u.vo = 0; u.vf = 1; return [vx, vy]; } // boxed in: slowly on, the push and the stuck stages do the rest
    u.vf = Math.abs(off) > 0.9 ? 0.6 : Math.abs(off) > 0.5 ? 0.8 : 1;
  } else u.vw = 0;
  u.vo = off;
  // the hull turns slowly: it goes on along its present heading for a while, so it brakes when that lane is not free yet (a wall in it within the braking room)
  if (u.hd !== undefined && Math.abs(angDiff(u.hd, h0 + off)) > 0.25 && !free(u.hd, Math.min(L, 60 + sp * 0.6))) u.vf = Math.min(u.vf, 0.45);
  const h = h0 + off, v = sp * u.vf;
  return [dcos(h) * v, dsin(h) * v];
}
/** roll(u, ...steer(b, u, ...detour(b, u, vx, vy), goal), dt), without spreading two lists into the calls for every moving unit in every tick. */
function walkOn(b, u, vx, vy, goal, dt) {
  if (vx * (u.team === 0 ? 1 : -1) > 0.3 * len(vx, vy)) { // on towards the enemy: a tank does not leave the soldiers of its wave behind (tank-escort.js)
    const pace = escortPace(b, u);
    if (pace < 0.1) { u.vx = 0; u.vy = 0; return u.a ?? (u.team === 0 ? 0 : PI); }
    vx *= pace; vy *= pace;
  }
  const d = detour(b, u, vx, vy), s = steer(b, u, d[0], d[1], goal); return roll(u, s[0], s[1], dt);
}
function steer(b, u, vx, vy, goal) {
  let sp = len(vx, vy);
  if (b.rt && sp && b.city?.length && vehicle(u) && !UNITS[u.t].bike && !UNITS[u.t].air && u.t !== "bsv") { // (the boss car keeps its own way to the house: the guards place themselves by where it stops)
    if (u.cwt !== b.tick) { [vx, vy] = houseAhead(b, u, vx, vy, sp, goal); sp = len(vx, vy); } else u.vo = undefined; // in the lanes of the town the path field already leads round the walls
    // a sharp turn is taken slowly: the turning circle (speed / turn rate) must be smaller than the distance to the point it turns towards, else the hull circles a waypoint (the ambulance in the lanes)
    if (sp && u.hd !== undefined && Math.abs(angDiff(u.hd, datan2(vy, vx))) > 0.7) { vx *= 0.5; vy *= 0.5; sp *= 0.5; }
    if (!sp) return [0, 0];
  }
  if (b.rt && sp && UNITS[u.t].bike) {
    if (u.thru > b.tick) return [vx * 0.5, vy * 0.5]; // it circled between the houses (goalStep): slowly along the path field, without looking for a way of its own
    const h = bikeWay(b, u, datan2(vy, vx), sp, goal ? len(goal.x - u.x, goal.y - u.y) : 1e9), v = bikeSlow(u, sp);
    return [dcos(h) * v, dsin(h) * v];
  }
  if (!b.rt || !sp || UNITS[u.t].air || (!blocks.length && !(deco && vehicle(u)))) return [vx, vy];
  const nx = -vy / sp, ny = vx / sp; // to the left of the way
  const big = !!UNITS[u.t].armor;
  let sx = 0, sy = 0;
  const spans = []; // how much of the width of the way each of them takes: [from, to], > 0 is left
  const hbU = hbOf(u), ux = u.x, uy = u.y, wide = big ? 45 : 0, far = 160 + (big ? sp * 1.6 : 0);
  const c1 = hbU + bwide + SPACING + 14 + wide; // the widest an obstacle can be for this walker
  const near = bgrid && (!bexact || c1 + BLOCK_SLACK < BLOCK_SIDE); // (a walker wider than the window to the side asks everyone)
  const m = near ? blocksNear(ux, uy, vx / sp, vy / sp, -c1 * 0.3 - BLOCK_SLACK, c1 + far + BLOCK_SLACK) : blocks.length;
  for (let k = 0; k < m; k++) {
    const i = near ? BCAND[k] : k;
    // (speed: every walker looks at every block in every tick, so the test that drops nearly all of them comes first; the same numbers as before, in the same order)
    const al0 = ((BKX[i] - ux) * vx + (BKY[i] - uy) * vy) / sp, c0 = hbU + BKH[i] + SPACING + 14 + wide;
    if (al0 < -c0 * 0.3 - BLOCK_SLACK || al0 > c0 + far + BLOCK_SLACK) continue; // far outside the window (see BKX)
    const f = blocks[i], dx = f.x - ux, dy = f.y - uy, c = hbU + (f.hb ?? (HBT[f.t] ??= hbOf(f))) + SPACING + 14 + wide; // a machine gives an emplacement a wider berth and starts bending away earlier (it turns in a wide arc)
    const along = (dx * vx + dy * vy) / sp;
    if (along < -c * 0.3 || along > c + far) continue;
    if (f === u || f === goal) continue;
    if (f.team === u.team && UNITS[f.t]?.block) continue; // own sandbags are climbed over
    if (f.wire && heavyVeh(u)) continue; // heavy vehicles drive straight over a barricade
    // a vehicle that drives ahead about as fast as this unit is no obstacle
    if (vehicle(f) && !f.empty && ((f.vx || 0) * vx + (f.vy || 0) * vy) / sp > 0.6 * sp) continue;
    const side = dx * nx + dy * ny; // > 0: it lies left of the way
    spans.push([side - c, side + c]);
    if (side >= c || side <= -c) continue;
    // away from it; next to a side line always towards the middle of the field, so nobody is squeezed against the edge
    let push = side > 0 ? -1 : side < 0 ? 1 : u.id % 2 ? 1 : -1;
    if (f.y < 2 * c) push = ny > 0 ? 1 : -1;
    else if (f.y > FH - 2 * c) push = ny > 0 ? -1 : 1;
    const w = ((c - Math.abs(side)) / c) * (along < c ? 2.5 : 1);
    sx += nx * push * w;
    sy += ny * push * w;
  }
  if (deco && vehicle(u) && !(u.thru > b.tick)) { // palms, trees, groves, wells, boulders: round them, a little to the side in good time
    const reach = 140 + sp * 1.2;
    const round = (id, d) => {
      const dx = d.x - u.x, dy = d.y - u.y, c = hbOf(u) * 0.7 + d.r + 16, along = (dx * vx + dy * vy) / sp;
      if (along < -c * 0.3 || along > c + reach) return;
      const side = dx * nx + dy * ny;
      if (side >= c || side <= -c) return;
      let push = side > 0 ? -1 : side < 0 ? 1 : (u.id + id) % 2 ? 1 : -1;
      if (d.y < 2 * c) push = ny > 0 ? 1 : -1; else if (d.y > FH - 2 * c) push = ny > 0 ? -1 : 1; // next to a side line towards the middle
      const w = ((c - Math.abs(side)) / c) * (along < c ? 2.5 : 1);
      sx += nx * push * w; sy += ny * push * w;
    };
    const ax = u.x + (vx / sp) * reach * 0.5, ay = u.y + (vy / sp) * reach * 0.5, ar = reach * 0.6 + 80;
    decoNear(deco, deco.solid, ax, ay, ar, round);
  }
  if (near && bexact && (sx || sy)) { // the whole row across the way, also those far to the side: everyone along the way, as the plain loop lists them
    spans.length = 0;
    for (let i = 0; i < blocks.length; i++) {
      const al0 = ((BKX[i] - ux) * vx + (BKY[i] - uy) * vy) / sp, c0 = hbU + BKH[i] + SPACING + 14 + wide;
      if (al0 < -c0 * 0.3 - BLOCK_SLACK || al0 > c0 + far + BLOCK_SLACK) continue;
      const f = blocks[i], dx = f.x - ux, dy = f.y - uy, c = hbU + (f.hb ?? (HBT[f.t] ??= hbOf(f))) + SPACING + 14 + wide, along = (dx * vx + dy * vy) / sp;
      if (along < -c * 0.3 || along > c + far) continue;
      if (f === u || f === goal) continue;
      if (f.team === u.team && UNITS[f.t]?.block) continue;
      if (f.wire && heavyVeh(u)) continue;
      if (vehicle(f) && !f.empty && ((f.vx || 0) * vx + (f.vy || 0) * vy) / sp > 0.6 * sp) continue;
      const side = dx * nx + dy * ny;
      spans.push([side - c, side + c]);
    }
  }
  // (also the ones beside the way: their gap is too small to slip through)
  // several side by side form one wall: their pushes would cancel out, so go round the nearer end of the whole row
  if (spans.length > 1 && (sx || sy)) {
    spans.sort((p, q) => p[0] - q[0]);
    let lo = -Infinity, hi = -Infinity, n = 0;
    for (const [a, z] of spans) {
      if (a > hi) { if (lo <= 0 && hi >= 0 && n) break; lo = a; hi = z; n = 1; }
      else { hi = Math.max(hi, z); n++; }
    }
    if (n > 1 && lo < 0 && hi > 0) {
      const inside = (s) => u.y + ny * s > 20 && u.y + ny * s < FH - 20;
      let end = hi < -lo || (hi === -lo && u.id % 2) ? hi : lo;
      if (!inside(end)) end = end === hi ? lo : hi;
      sx = nx * Math.sign(end) * 2.5;
      sy = ny * Math.sign(end) * 2.5;
    }
  }
  if (!sx && !sy) return [vx, vy];
  if (b.alt && big && b.city?.length) { // a tree or a machine must not push a vehicle into the wall beside it (it scraped along there for seconds): then round the other side, or straight on when that is walled in too
    const wall = (k) => { const px = vx / sp + sx * k, py = vy / sp + sy * k, pl = len(px, py) || 1; return cityBlocked(b.city, u.x, u.y, u.x + (px / pl) * WALL_LOOK, u.y + (py / pl) * WALL_LOOK, hbU - 2); };
    if (wall(1)) { if (wall(-1)) return [vx, vy]; sx = -sx; sy = -sy; }
  }
  const ox = vx / sp + sx, oy = vy / sp + sy, l = len(ox, oy) || 1;
  return [(ox / l) * sp, (oy / l) * sp];
}

/** Heavy enough to drive through houses (tanks); everybody else goes round them. */
/** Which path field of the town a unit follows: on foot, vehicle, or the huge one (PADS in city.js). */
const townClass = (t, u, b) => (u && u.nc > b.tick ? 0 : UNITS[t].huge ? 2 : UNITS[t].armor && !UNITS[t].bike ? 1 : 0); // the motorcycle takes the narrow paths like a man; a vehicle stuck for 8 s (u.nc, stage 4) may try the narrow paths for 10 s
/** Must the unit go round something on its way to p? A house in the straight line, or (a vehicle in the new Classic) a place too narrow to get through with ease (city.js cityTight).
 *  That second look holds for a quarter of a second, or until the goal moves; it is kept at the unit (u.tg), because a held answer is part of the state. */
function notStraight(b, u, p) {
  if (!b.city?.length) return false;
  if (cityBlocked(b.city, u.x, u.y, p.x, p.y, hbOf(u) + 3)) return true;
  const cls = b.alt && !UNITS[u.t].air ? townClass(u.t, u, b) : 0;
  if (!cls) return false;
  const k = u.tg;
  if (k && b.tick - k.t < 15 && Math.abs(k.x - p.x) + Math.abs(k.y - p.y) < 60) return k.on;
  const on = cityTight(b, cls, u.x, u.y, p.x, p.y);
  u.tg = { t: b.tick, x: p.x, y: p.y, on };
  return on;
}
/** Town: direct fire does not go through a house (lobbed grenades, shells, missiles and aircraft fire over them). */
// --- A map with heights (map-height.js, docs/features/gelaende-hoehen.md). b.city.$relief = { f, steps } comes with the map (map-town.js); a flat field has none and nothing below is asked. ---
/** Does the ground hide one place on it from another? Both ends at head height, so whoever sees is seen. */
function hillCut(b, ax, ay, bx, by) {
  const rel = b.city?.$relief; if (!rel || (b.alt && nextTo(ax, ay, bx, by))) return false;
  return ridge(rel.f, ax, ay, heightAt(rel.f, ax, ay) + EYE, bx, by, heightAt(rel.f, bx, by) + EYE);
}
/** So close to each other that no fold of the ground hides one from the other (only houses do). */
function nextTo(ax, ay, bx, by) { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy <= SEE_ALT.near * SEE_ALT.near; }
/** A straight shot or look over the ground: cut by a house or by a hill. */
const sightCut = (b, ax, ay, bx, by) => cityBlocked(b.city, ax, ay, bx, by) || hillCut(b, ax, ay, bx, by);
/** High ground: the factor on the range of a unit on the ground against this target on the ground (1 when it stands no higher). */
const highOver = (rel, u, e) => (UNITS[u.t].air || UNITS[e.t].air ? 1 : highRange(heightAt(rel.f, u.x, u.y) - heightAt(rel.f, e.x, e.y)));
/** Does it drive? (Its real kind: a vehicle that tries the narrow paths for a while, u.nc, still cannot climb.) */
const wheeled = (u) => { const d = UNITS[u.t]; return !!(d.huge || (d.armor && !d.bike)); };
let PACE = 1; // the part of its marching bonus the unit of the moment keeps on the slope it stands on (1 on every flat field)
/** Once per unit and tick: tells the walls of the town who walks (a steep slope stops vehicles only, city.js cityAsk) and slows a man on a steep slope, on stairs or a ladder. */
function onSlope(b, rel, u, d) {
  const veh = wheeled(u); cityAsk(veh); PACE = 1;
  if (veh || UNITS[u.t].air || !d.s) return d;
  const k = paceAt(rel, u.x, u.y); if (k === 1) return d;
  PACE = k; return { ...d, s: d.s * k, rs: d.rs && d.rs * k };
}
function shut(b, u, a, e) {
  if (u.roof !== undefined || u.gar !== undefined || e.gar !== undefined || e.roof !== undefined || UNITS[e.t].shelter) return false; // the hideout of the Cartel boss is on the roof of its house: it is seen and shot at like a roof emplacement // the roof sees over the houses and is seen
  if (!b.city || a.sp || a.rockets || a.cruise || a.nade || a.jav || a.sting || UNITS[u.t].air || UNITS[e.t].air) return false;
  return cityBlocked(b.city, u.x, u.y, e.x, e.y) || hillCut(b, u.x, u.y, e.x, e.y);
}

/** A sandbag or HESCO block nobody has taken position behind: no unit aims at it (Bene 28.12.2026). Whoever it stops for good (breachStep) may shoot it all the same. */
const bareWall = (e) => !!UNITS[e.t].block && !walls?.men.get(e.id)?.ic;
/** Blocks stop the enemy, so a wall right across the field has to give way: who has been walking against one for WALL.stop seconds shoots his way through (u.wbk: that block),
 *  as long as he touches it and has no other target. */
function breachStep(b) {
  const l = b.units.filter((w) => UNITS[w.t].block && !w.dead && !w.home && w.hp > 0);
  for (const u of b.units) {
    const d = UNITS[u.t];
    if (d.air || d.bld || d.immobile || (!l.length && !u.wbt)) continue;
    let at = null, bd = Infinity;
    if (!u.dead && !u.home && u.hp > 0) for (const w of l) {
      if (w.team === u.team) continue;
      const q = len(w.x - u.x, w.y - u.y);
      if (q < bd && q <= hbOf(w) + hbOf(u) + SPACING + 6) { bd = q; at = w; }
    }
    if (!at) { u.wbt = Math.max(0, (u.wbt || 0) - 1); u.wbk = undefined; continue; }
    if (b.tick - (u.mv ?? -1e9) <= 3) u.wbt = Math.min(WALL.stop * 60, (u.wbt || 0) + 1);
    if (u.wbk !== undefined || u.wbt >= WALL.stop * 60) u.wbk = at.id;
  }
}
function seek(b, u) {
  if ((b.tick + u.id) % SEEK_EVERY) {
    const s = u.sk;
    if (s === null) return null;
    if (s && !s.dead && s.hp > 0 && !s.home) return s;
  }
  return (u.sk = target(b, u));
}
const SEEK_MANY = 600, SEEK_EVERY = 4;
function target(b, u, only) { // only: is this one a target for it, too, that it can see from here (strikeBack)?
  const a = statsFor(b, u);
  const r2 = a.r * a.r, sight = sightOf(u, a);
  const dist2 = (e) => (e.x - u.x) * (e.x - u.x) + (e.y - u.y) * (e.y - u.y);
  const rel = b.city?.$relief ?? null, in2 = rel && !UNITS[u.t].air ? (e) => { const k = highOver(rel, u, e); return r2 * k * k; } : null; // high ground: it reaches a lower target a little farther
  const t = u.tg;
  const locked = t && !t.dead && !t.home && !t.empty && !t.hid && t.hp > 0 && !camoOf(b, t) && !outOfArc(u, t) && !bareWall(t) ? t : null;
  // real-time match: artillery cannot fire at anything closer than its minimum range
  const near = (e) => b.rt && a.min && dist2(e) < a.min * a.min;
  const first = UNITS[u.t].first; // 1: vehicles before soldiers, however near the soldier stands (anti-tank emplacement); 2: vehicles and emplacements (DARIA)
  const prime = (e) => UNITS[e.t].armor || (first === 2 && UNITS[e.t].bld);
  if (!only && locked && dist2(locked) <= (in2 ? in2(locked) : r2) && !near(locked) && !shut(b, u, a, locked) && !(first && !prime(locked))) return locked;
  let best = null;
  let bd = 1e18;
  const look = (e) => {
    if (dist2(e) > bd) return; // (speed) what follows only ever adds to the distance: it cannot be the nearest any more
    if (e.team === u.team || e.dead || e.home || e.hid || e.ghost || e.safe || UNITS[e.t].wire || e.ib) return; // safe: on a house in "Tauziehen"
    if ((e.away || e.est !== undefined) && (e.x < 0 || e.x > b.w)) return; // over its own airfield, behind the end line: out of reach
    const bare = bareWall(e);
    if (bare && u.wbk !== e.id) return;
    if (outOfArc(u, e)) return;
    const air = UNITS[e.t].air;
    if (e.roof !== undefined && !UNITS[u.t].air) return; // nobody on the ground shoots up at a roof emplacement; only aircraft do
    if (a.aa && !air) return;
    if (a.noAir && air) return;
    if (a.foot && e.t !== "sol") return; // the biker only goes for infantry
    if (a.armorOnly && !UNITS[e.t].armor && !UNITS[e.t].bld && !(a.antiAir && air)) return;
    if (near(e)) return;
    if (camoOf(b, e)) return; // Volksheer: the camouflaged Hedge sniper cannot be aimed at
    // an empty machine counts as twice as far, a sandbag or HESCO block too; a block that is only in the way comes after everything else
    const d = dist2(e) * (e.empty || UNITS[e.t].block ? 4 : 1) + (first && !(prime(e) && dist2(e) <= (in2 ? in2(e) : r2)) ? 1e12 : 0) + (bare ? 1e13 : 0); // 1e12: behind every prime target that is in range
    if ((d < bd || (d === bd && e.gi < best.gi)) && !shut(b, u, a, e)) {
      bd = d;
      best = e;
    }
  };
  if (only) { look(only); return best; }
  if (b.rt && foes) {
    // a fixed emplacement (the fortified nest) cannot turn and has no sight: it only knows what is in range
    scan(b, u, UNITS[u.t].fixed ? (in2 ? a.r * (1 + HIGH.rangeMax) : a.r) : sight, look, () => bd);
  } else for (const e of b.units) look(e);
  const inRange = best && dist2(best) <= (in2 ? in2(best) : r2);
  // real-time match: a unit only knows about enemies within its sight (range + 400, aircraft + 800); until then it marches on
  const seen = (e) => !b.rt || dist2(e) <= sight * sight;
  // a locked enemy that has left the range is only followed while nothing else is nearer: emplacements count like anyone else
  if (locked && !inRange && !UNITS[u.t].immobile && !a.bld && seen(locked) && !near(locked) && (!b.rt || dist2(locked) * (locked.empty ? 4 : 1) <= bd)) return locked;
  u.tg = inRange && !best.empty ? best : null;
  return best && (UNITS[u.t].fixed ? inRange : seen(best)) ? best : null;
}
/** Does a comrade of the unit's team see this enemy (in its own range, not behind a house, or from the air)? The tank itself is blind behind the wall. */
function spotted(b, u, e) {
  for (const o of b.units) {
    if (o === u || o.team !== u.team || o.dead || o.home || o.hp <= 0) continue;
    const r = (UNITS[o.t].r + (b.alt ? rangeUp(o) : 0)) * 1.2, dx = o.x - e.x, dy = o.y - e.y;
    if (dx * dx + dy * dy > r * r) continue;
    if (UNITS[o.t].air || !sightCut(b, o.x, o.y, e.x, e.y)) return true;
  }
  return false;
}

/** The tank in town: picks the house between it and a spotted enemy (looked up every 6 ticks), turns its gun on it and fires. Returns true while it does so. */
function houseShot(b, u, d, dt, ev) {
  if (u.empty) return false;
  if ((b.tick + u.id) % 6 === 0) {
    let bestD = d.r * d.r, hs = null;
    for (const e of b.units) {
      if (e.team === u.team || e.dead || e.home || e.hid || e.hp <= 0 || UNITS[e.t].air || bareWall(e)) continue;
      const dd = (e.x - u.x) * (e.x - u.x) + (e.y - u.y) * (e.y - u.y);
      if (dd >= bestD) continue;
      const c = cityFirst(b.city, u.x, u.y, e.x, e.y);
      if (!c || c.hp === Infinity || !spotted(b, u, e)) continue; // (Infinity: a building of an editor map that cannot be shot down)
      const [hx, hy] = nearest(c, u.x, u.y);
      if ((hx - u.x) * (hx - u.x) + (hy - u.y) * (hy - u.y) > d.r * d.r) continue;
      bestD = dd; hs = c.id;
    }
    if (hs === null) { // no enemy behind a house: then the house that carries an enemy emplacement on its roof (nobody on the ground can shoot up at it), the nearest in range
      let nd = d.r * d.r;
      for (const e of b.units) {
        if (e.roof === undefined || e.team === u.team || e.dead || e.home || e.hid || e.hp <= 0) continue;
        const c = b.city[e.roof]; if (!c || c.dead) continue;
        const [hx, hy] = nearest(c, u.x, u.y), dd = (hx - u.x) * (hx - u.x) + (hy - u.y) * (hy - u.y);
        if (dd < nd) { nd = dd; hs = c.id; }
      }
    }
    u.hs = hs;
  }
  const c = u.hs === undefined || u.hs === null ? null : b.city.find((h) => h.id === u.hs && !h.dead);
  if (!c) { u.hs = null; return false; }
  if (u.t === "mas") lay(u, c.x, c.y, dt, true); else aim(u, c, dt);
  if (u.cd <= 0 && u.al) {
    u.cd = d.cd; u.rc = 1;
    ev.push({ k: "fire", u });
    const [hx, hy] = nearest(c, u.x, u.y);
    ev.push({ k: "muzzle", x: u.x + dcos(u.ta) * 70, y: u.y + dsin(u.ta) * 70, z: 22, big: true, mas: u.t === "mas", a: u.ta, team: u.team });
    ev.push({ k: "hit", x: hx, y: hy, z: 20, big: true, tank: true, mas: u.t === "mas", zar: u.t === "zar" ? true : undefined, kp: d.kp, team: u.team });
    cityBlast(b, hx, hy, 8, d.d, ev);
  }
  return true;
}
function aim(u, e, dt) {
  u.ax = e.x;
  u.ay = e.y;
  u.el = 2.4;
  if (u.ta === undefined) u.ta = u.a !== undefined ? u.a : u.team === 1 ? PI : 0;
  let df = datan2(e.y - u.y, e.x - u.x) - u.ta;
  df = datan2(dsin(df), dcos(df));
  const m = 2.2 * dt;
  u.ta += Math.abs(df) <= m ? df : Math.sign(df) * m;
  u.al = Math.abs(df) < 0.06;
}
/** Mastodon: the gun sits in the hull and swings only `arc` to either side (20 degrees in all); a target beyond that makes the whole
 *  hull turn, slowly (`hull`, radians per second), until the target is well inside the arc again. `gun`: how fast the gun swings. */
export const MAS = { arc: (10 * PI) / 180, gun: 0.35, hull: 0.42, drive: 0.9 }; // drive: how fast it turns on the move
/** The Mosquito's turret (Bene 18.12.2026): the minigun swings 60 degrees in all (30 to either side) against the hull; beyond that the hull turns, at the normal turn rate. */
export const MINIG = { arc: (30 * PI) / 180, gun: 1.1, acc: 4, hull: 2.2 }; // gun: top swing speed (halved, Bene 18.12.2026), acc: how fast it picks up and slows down again (rad/s^2), so the swing starts and ends softly
const wrapA = (a) => datan2(dsin(a), dcos(a));
/** The Mosquito's gun swings to `goal` (against the hull) softly: speed builds up at `acc`, and it brakes early enough to arrive at rest (v = sqrt(2 a s)). */
function swing(u, goal, dt) {
  const G = MINIG, g = u.go ?? 0, err = goal - g, v = u.gv ?? 0;
  if (Math.abs(err) < 0.002 && Math.abs(v) < 0.06) { u.go = goal; u.gv = 0; return; }
  const want = Math.sign(err) * Math.min(G.gun, Math.sqrt(1.2 * G.acc * Math.abs(err))); // brakes a little softer than it speeds up, so it never overshoots
  u.gv = v + Math.max(-G.acc * dt, Math.min(G.acc * dt, want - v));
  u.go = g + u.gv * dt;
}
/** Lays the Mastodon's gun on (x, y); pivot: it may turn its hull for it (standing, the target in range). Sets u.go (gun against the hull), u.ta, u.al. */
function lay(u, x, y, dt, pivot) {
  const G = u.t === "mini" ? MINIG : MAS, want = datan2(y - u.y, x - u.x);
  if (u.t === "mini") u.hd = u.a ?? want; // the Mosquito drives too: the hull heading is its way
  else u.hd ??= u.a ?? want;
  let off = wrapA(want - u.hd);
  if (pivot && (u.pv || Math.abs(off) > G.arc)) {
    u.pv = Math.abs(off) > G.arc * 0.3; // keeps turning until the target sits near the middle of the arc
    const m = G.hull * dt;
    u.hd += Math.abs(off) <= m ? off : Math.sign(off) * m;
    u.a = u.hd;
    off = wrapA(want - u.hd);
  } else if (!pivot) u.pv = false;
  const goal = Math.max(-G.arc, Math.min(G.arc, off)), g = u.go ?? 0, m = G.gun * dt;
  if (u.t === "mini") swing(u, goal, dt); else u.go = Math.abs(goal - g) <= m ? goal : g + Math.sign(goal - g) * m;
  u.ta = u.hd + u.go;
  u.al = Math.abs(wrapA(want - u.ta)) < (u.t === "mini" ? 0.05 : 0.02);
}
/** Nothing to shoot at: the Mastodon's gun swings back to the middle. */
function rest(u, dt) {
  const g = u.go ?? 0, m = MAS.gun * dt;
  if (u.t === "mini") swing(u, 0, dt); else u.go = Math.abs(g) <= m ? 0 : g - Math.sign(g) * m;
  u.pv = false; u.al = false;
  if (u.a !== undefined) u.ta = u.a + u.go;
}

/** The Mosquito has a target in range: starts the run-up when it has had none for MINI.gap ticks (or never), the barrels turn from then on (`spn`, only drawn). */
function miniWarm(b, u, ev) {
  if (u.lt === undefined || b.tick - u.lt > MINI.gap) { u.wu = b.tick + MINI.warm; ev.push({ k: "spin", u }); }
  u.lt = b.tick;
  if (b.tick < u.wu) u.spn = 1;
}

/** Research 'volk' (Volksheer): the Rebels' Hedge sniper is camouflaged, nobody can aim at him, as long as he has not fired for CAMO s (Bene 19.12.2026). */
export const CAMO = 5;
/** The ninja of "Tauziehen" (ticks): `show` he is visible before the blow, `wind` the blow takes, `seen` he stays visible after it. */
export const NIN = { show: 30, wind: 0.3, seen: 120 };
/** Cloaked ninja: nobody aims at him; explosions, fire and trenches still hit him. */
const stealth = (b, u) => !!b.tug && !!WEAPONS[u.w]?.blade && !(b.tick < u.shown); // only soldiers have a weapon
/** True when the ninja may strike now; he first shows himself for a moment. */
function ambush(b, u) {
  if (u.cd > 0) return false;
  if (b.tick < u.shown) return true;
  u.shown = b.tick + NIN.show;
  u.cd = NIN.wind;
  return false;
}
export const camoOf = (b, u) => stealth(b, u) || u.t === "sol" && u.w === "rsn" && !!b.research?.[own(u)]?.volk && b.tick - (u.fa ?? -1e9) > CAMO * 60;
function fire(b, u, e, dist, ev) {
  const d = statsFor(b, u);
  u.fa = b.tick; // the tick of his last shot (camouflage)
  if (d.boom) return; // the bomb runner does not shoot: tug.js blows him up
  if (d.blade) { // the ninja's blade: one infantryman, then he is visible for a while
    u.cd = d.cd; u.shown = b.tick + NIN.seen;
    ev.push({ k: "swish", x: u.x, y: u.y, T: 0.2 }, { k: "chop", x: u.x, y: u.y, x2: e.x, y2: e.y, team: u.team, src: u.id, tg: e.id });
    damage(b, e, d.d, u.id);
    e.lh = { x: u.x, y: u.y };
    return;
  }
  if (d.scud || d.cruise) return; // the K2-Volga and DARIA fire in their own steps, with the missile raised
  if (d.rockets) { u.sal = { n: 0, t: 0, x: e.x, y: e.y, dm: d.d }; return; } // the salvo aims at where the target stands now (salvoStep)
  // `exact`: 65 ms is no whole number of 1/60 steps. What the last pause ran over is taken off the next one, so the rate is met to the tick on
  // average (and faster research still shows). Only while he keeps firing; after a break the full pause runs.
  u.cd = d.exact ? d.cd + (u.cd > -1.5 * DT ? u.cd : 0) : d.cd;
  if (d.half) { u.hx = u.hx ? 0 : 1; if (u.hx) u.cd -= DT; } // half a tick in the cooldown: 7 and 8 ticks in turn
  if (u.t === "mini" || u.t === "dhe" || u.t === "vos") u.cd -= DT / 2; // the minigun (the DIY helicopter's too): DIY heli and Vostok: exactly every 3rd tick, 20 rounds a second; the Mosquito (cd 1/15) every 4th, 15 a second
  if (d.salvo) { u.sv = (u.sv || d.salvo) - 1; if (u.sv > 0) u.cd = d.gap; } // rounds of a salvo come quickly, the pause after the last
  if (u.t === "sol" && d.salvo) u.cd -= DT / 2; // the Elite soldier's burst: exactly every 6th tick inside it, every 90th from burst to burst
  if ((WEAPONS[u.w] ?? UNITS[u.t]).burn) u.lit = b.tick + 8; // the flame burns oil: until just after the next jet is due (rt.js oilDemand)
  if (u.t === "mini") u.spn = 1; // the barrels keep turning a while after the last shot
  u.rc = u.t === "lob" ? 0 : 1; // recoil, only drawn (decays in stepBattle); a flame tank does not kick
  if (!d.flame) ev.push({ k: "fire", u });
  const dm = d.d;
  if (d.sp) {
    const ha = u.a !== undefined ? u.a : u.team === 1 ? PI : 0;
    const px = u.x - dcos(ha) * Q;
    const py = u.y - dsin(ha) * Q;
    const Lb = d.rad + 16;
    const ml = (d.rad * 0.5 + 1 + Lb * dcos(ART_EL)) * Q;
    const mx = px + dcos(u.ta) * ml;
    const my = py + dsin(u.ta) * ml;
    const sa = b.rng() * 6.283;
    const sr = Math.sqrt(b.rng()) * (6 + dist * 0.035);
    const tx = u.ax + dcos(sa) * sr;
    const ty = u.ay + dsin(sa) * sr;
    const T = len(tx - mx, ty - my) / ASS;
    u.rc = 1;
    b.shells.push({ x0: mx, y0: my, z0: (8 + Lb * dsin(ART_EL)) * Q, x1: tx, y1: ty, t: 0, T, dm, team: u.team, src: u.id });
    ev.push({ k: "mortar", u, x: mx, y: my, x1: tx, y1: ty, T });
  } else if (d.nade) {
    const sa = b.rng() * 6.283, sr = Math.sqrt(b.rng()) * (8 + dist * 0.03);
    const x1 = e.x + dcos(sa) * sr, y1 = e.y + dsin(sa) * sr;
    b.nades.push({ x0: u.x, y0: u.y, x1, y1, t: 0, T: (NADE_RISE + len(x1 - u.x, y1 - u.y) / NADE_SPEED) / lobUp(b, u), fire: d.fire ? 1 : 0, ff: d.ff ? 1 : 0, dm, core: d.core, blast: d.blast, edge: d.edge, team: u.team, src: u.id });
  } else if (d.jav) {
    b.missiles.push({ x: u.x, y: u.y, z: 14, t: 0, tg: e.id, dm, team: u.team, src: u.id, ...(u.w === "rpg" ? { rpg: 1 } : {}), ...(d.flat ? { flat: 1, d0: dist, core: d.core, blast: d.blast, edge: d.edge } : {}) });
    ev.push({ k: "javfire", x: u.x, y: u.y, rpg: u.w === "rpg" ? 1 : undefined });
  } else if (d.sting) {
    b.missiles.push({ x: u.x, y: u.y, z: 14, t: 0, v: STINGER.v0, sting: 1, tg: e.id, dm, team: u.team, src: u.id });
    ev.push({ k: "stfire", x: u.x, y: u.y });
  } else if (d.flame) {
    u.cd = d.cd - DT / 2; // exactly every 6th tick
    for (const o of b.units)
      if (o !== e && o.team !== u.team && !o.dead && !o.home && !UNITS[o.t].air && len(o.x - e.x, o.y - e.y) <= d.blast) {
        damage(b, o, dm * splashOf(b, o, e, d.splash), u.id);
        o.lh = { x: u.x, y: u.y };
      }
    damage(b, e, dm, u.id);
    e.lh = { x: u.x, y: u.y };
    ev.push({ k: "flame", x: u.x, y: u.y, x2: e.x, y2: e.y, team: u.team, id: u.id, tg: e.id, hot: u.t === "lob" });
  } else if (u.t === "sol" || u.t === "kol" || (u.t === "zar" || u.t === "shm") || u.t === "mas" || u.t === "mg" || u.t === "mgx" || u.t === "mini" || u.t === "dhe" || u.t === "tec" || u.t === "pak" || d.bz || u.t === "btr" || u.t === "pkr" || u.t === "plz" || TOPGUN[u.t] || u.t === "nar" || d.runs) {
    const ms = u.t === "mas", tk = u.t === "kol" || (u.t === "zar" || u.t === "shm") || u.t === "plz" || ms; // ms: the Mastodon, a tank gun in every way, only heavier and faster
    const rk = !!d.rocketShot;
    const BS = (ms ? 2800 : tk ? 2000 : rk ? 700 : d.bs ?? 1406) * (rk ? 1 : shotUp(b, u)); // bs: a weapon with its own muzzle velocity
    // every gun fires straight at the unit itself: the bullet follows it (tg) and always hits, no spread, no lead
    const ft = dist / BS;
    const an = datan2(e.y - u.y, e.x - u.x);
    const dh = u.t === "dhe", mt = u.t === "mini" || dh, up = mt && !!UNITS[e.t].air; // the MiG tank's minigun sits high on the turret and tips up at aircraft
    if (mt) u.up = up;
    const zm = ms ? 17 : tk ? 11 : dh ? 58 : up ? 48 : mt ? 37 : u.t === "tec" ? 52 : (u.t === "btr" || u.t === "pkr") ? 21 : TOPGUN[u.t] ? TOPGUN[u.t][0] : d.bz ?? (u.t === "nar" || d.runs ? 16 : 7);
    const ml = Math.min(ms ? 70 : tk ? 40 : mt ? 70 : u.t === "tec" ? 34 : (u.t === "btr" || u.t === "pkr") ? 24 : TOPGUN[u.t] ? TOPGUN[u.t][1] : u.t === "nar" ? 12 : d.ml ?? 10, dist * 0.5);
    // the technical's gun stands at the back of the bed, TEC_GUN behind the middle of the truck
    const back = u.t === "tec" ? TEC_GUN : 0, hd = (u.a ?? (u.team === 1 ? PI : 0)) + (u.yaw ?? 0);
    const mx = u.x - dcos(hd) * back + dcos(an) * ml;
    const my = u.y - dsin(hd) * back + dsin(an) * ml;
    b.bullets.push({
      x: mx, y: my, px: mx, py: my, vx: dcos(an) * BS, vy: dsin(an) * BS, team: u.team, src: u.id, dm,
      l: (d.r * 1.25) / BS, z: zm, zt: mt ? (up ? STINGER.air : 10) : u.t === "tec" ? 10 : d.bz ? STINGER.air : undefined, vz: tk ? (6 - zm) / ft + (TANK_G * ft) / 2 : 0, mas: ms,
      big: tk, rk, mini: mt, air: !!d.aa, ng: !!d.noAir, tl: (tk ? 22 : rk ? 30 : 12.6) / BS, tg: e.id, zar: u.t === "zar" ? true : undefined, kp: d.kp, ...(d.pfs ? { pfs: 1 } : {}),
    });
    ev.push({ k: "muzzle", x: mx, y: my, z: mt || ms || d.bz ? zm : 10, big: tk, mas: ms, a: an, team: u.team });
  } else {
    damage(b, e, dm, u.id);
    // blast around the target: everything on the ground, whatever it is
    if (d.burst)
      for (const o of b.units)
        if (o !== e && o.team !== u.team && !o.dead && !o.home && !UNITS[o.t].air && len(o.x - e.x, o.y - e.y) <= d.burst) damage(b, o, dm * splashOf(b, o, e, 1), u.id);
    e.lh = { x: u.x, y: u.y };
    ev.push({ k: "zap", x: u.x, y: u.y, x2: e.x, y2: e.y, team: u.team, t: u.t, src: u.id, tg: e.id });
  }
}

/** Takes HP and notes who dealt it; overkill does not count. */
/** Research that changes a hit: splinter protection (30 % less from air strike, nuke and mortars), air combat programme (+20 % of Mosquito and Cobra against aircraft). */
function researchHit(b, o, amount, src) {
  const r = b.research[own(o)];
  let sh;
  const shooter = () => (sh === undefined ? (sh = typeof src === "number" ? b.units.find((x) => x.id === src) ?? null : null) : sh);
  if (UNITS[o.t].air && typeof src === "number") { const s = shooter(); if (s && (s.t === "mini" || s.t === "dro") && b.research[own(s)]?.luftkampf) amount *= 1.2; }
  return amount;
}
/** One hit on a unit. `raw`: no armour (Panzerung) - for effects that are a share of the max HP or that burn over time (fallout, atom bomb ground, Molotov fire), never for a weapon hit. */
export { fire as shoot, roll }; // for the riders of the drive-by (tac-new.js)
export { damage as hurt }; // for the situation card "Sprengfalle" (houses.js)
function damage(b, o, amount, src, raw) {
  if (o.hp <= 0 || UNITS[o.t].wire || o.ghost || o.safe || o.ib) return; // ib: the artillery of a base cannot be hurt
  if (typeof src === "number" && !raw && (o.ic || isWall(o.t)) && shield(b, o, amount, src)) return;
  if (b.research) amount = researchHit(b, o, amount, src);
  const lv = b.stat[src]?.lv; if (lv) amount *= 1 + XP.dmg * (lv - 1); // levels of the new "Classic" (probe-army.js); only there is it ever set
  if (b.alt) { const by = shooterBy(b, src); if (by) amount *= 1 + starOf(b, by, "dmg"); } // research star: damage dealt
  if (b.alt && !raw) amount *= sitHit(b, o, shooterBy(b, src)); // situation cards "Leuchtraketen", "Blutrache"
  let pz = raw ? 0 : (o.wg > b.tick ? SIT.cards.keil.armor : 0) + (UNITS[o.t].pz ?? WEAPON_PZ[o.w] ?? 0) + paxArmor(b.research?.[own(o)], o.t) + (o.ft ? fitFx(o.ft).pz : 0) + starOf(b, o, "arm");
  if (pz) pz = Math.max(0, pz - penetration(b, src)); // Durchschlag of the shooter cancels Panzerung
  if (pz) amount = Math.max(Math.min(amount, 1), amount - pz); // Panzerung: pz less per hit, at least 1 (a hit that is below 1 anyway stays as it is) // nothing hurts a barricade (nor a tunnel end that is only a ghost): only a heavy vehicle takes it away
  if (b.tug) return void b.tug.hits.push([o.id, amount, src]); // "Tauziehen": applied together at the end of the tick (tug.js)

  const s = (b.stat[src] ??= { dmg: 0, kills: 0 });
  s.dmg += Math.min(o.hp, amount);
  o.hp -= amount;
  o.ht = b.tick; // the tick it was last hit (Kampfsanitäter)
  if (o.tac === TAC.TAKE && typeof src === "number") o.fb = src; // who shot at it: it turns on him (strikeBack)
  if (o.t === "bsv" && o.cargo && typeof src === "number" && !(o.hb ??= []).includes(src)) o.hb.push(src); // who shot the boss's car (they learn where he went)
  if (o.hp <= 0) o.killer = src; // a unit's id or the name of a tactic (kills pay nothing since Bene 18.12.2026)
  if (o.hp <= 0 && !isWall(o.t)) s.kills += 1 + (o.crew?.length ?? 0); // a block is no kill (no XP)
}
/** A man in position has his block for a shield: what a unit shoots at him from the front (the side the block faces) goes into the block until it is destroyed; the
 *  rest of the hit that destroys it is lost. Fire from behind, strikes from above and burning reach him. One blast hurts a block once: `bd` marks a direct hit,
 *  `br` one taken for the man (unit and tick). True: the hit is dealt with. */
function shield(b, o, amount, src) {
  const key = src + ":" + b.tick;
  if (isWall(o.t)) { if (o.br === key) return true; o.bd = key; return false; }
  const w = b.units.find((x) => x.id === o.cov), a = b.units.find((x) => x.id === src);
  if (!w || w.hp <= 0 || w.dead || (a && (a.x - w.x) * (o.team === 0 ? 1 : -1) <= 0)) return false;
  if (w.bd !== key) { damage(b, w, amount, src); w.br = key; delete w.bd; }
  return true;
}
/** A player's order; ignored if the unit can no longer follow it. */
function command(b, c, ev) {
  const u = b.units.find((o) => o.id === c.id && o.team === c.team);
  if (!u || u.dead || u.home || u.empty || leaving(u)) return;
  if (c.c === "evac" && u.t !== "sol") {
    u.evac = 0;
    ev.push({ k: "evac", u });
  } else if (c.c === "retreat" && !u.flee && !UNITS[u.t].immobile) {
    u.flee = true;
    ev.push({ k: "flee", u });
  }
}

/** The crew gets out next to its vehicle, which stays where it is. */
function bail(b, u, ev) {
  const back = u.team === 0 ? -1 : 1;
  u.crew.forEach((c, i) => {
    const s = simUnit(b, { id: c.id, hp: c.hp, t: "sol", team: u.team, own: u.own, x: u.x + back * (UNITS[u.t].rad + 8), y: u.y + (i - (u.crew.length - 1) / 2) * 18, ret: u.ret }, 0.5);
    if (u.wv !== undefined) s.wv = u.wv;
    if (u.born !== undefined) s.born = u.born; // the crew leaves together with its vehicle
    b.units.push(s);
    ev.push({ k: "bail", u: s });
  });
  u.crew = [];
  u.empty = true;
  u.evac = undefined;
}

function walkHome(u, speed, dt, ev) {
  speed *= RETREAT_BOOST;
  u.a = u.team === 0 ? PI : 0;
  u.vx = u.team === 0 ? -speed : speed;
  u.x += u.vx * dt;
  if (u.team === 0 ? u.x <= 30 : u.x >= W - 30) {
    u.home = true;
    u.vx = 0;
    ev.push({ k: "home", u });
  }
}

/** Fog of war: without the GNSS licence every unit sees FOG_SIGHT times its base range (Ben 23.12.2026: 1.75, before 2.4; in the town 1.75 x 0.75 x 0.8 = 1.05: an enemy is found just before he is in range). A unit without a gun sees SIGHT_BARE,
 *  nobody further than SIGHT_MAX; `look` in UNITS is a set sight in field units (DARIA, ambulance, radar truck, bomber: far below or without their own range). */
export const FOG_SIGHT = 1.75, SIGHT_BARE = 600, SIGHT_MAX = 2400;
/** Eye height of a unit on a roof (emplacement or garrison man), 0 for everyone else: from up there the view only stops at houses higher than the line of sight. */
export const roofEye = (u) => (u.roof !== undefined || u.gar !== undefined) && u.rz ? u.rz + 8 : 0;
const sightBase = (u, alt) => { const r = gunOf(cardOf(u)).r + (alt ? rangeUp(u) : 0); return r > 0 ? Math.min(SIGHT_MAX, FOG_SIGHT * r) : SIGHT_BARE; };
/** Helicopters (Bene 26.12.2026): everything within `r` of one is uncovered, houses hide nothing from it. `eye`: a height no house reaches (cityBlockedHigh). */
export const HELI_SIGHT = { r: 500, eye: 1e6 };
/** The new Classic (Bene 01.01.2027, no more "ghost fights"): whoever fires straight sees at least as far as he shoots, in the town too (the rules count 0.8 of the radius: 1.12 times his range).
 *  Artillery, rockets and a set sight (`look`) are left out: they still need somebody who sees for them. */
export const SEE_ALT = { range: 1.4, near: 340, shot: 180, keep: 90 }; // near: so close (10 m) no fold of the ground hides anybody; shot, keep: ticks (3 s, 1.5 s) an enemy stays known after his own shot and after he was last seen
const ownSight = (u) => { const w = gunOf(cardOf(u)); return w.look || w.min || w.rockets || !(w.r > 0) ? 0 : SEE_ALT.range * (w.r + rangeUp(u)); };
export const revealRadius = (u, city = [], cap = Infinity, alt = false) => Math.min(cap, Math.max(alt ? ownSight(u) : 0, townSight(city, u.x) * (UNITS[u.t].look ?? sightBase(u, alt))) * (u.ft ? fitFx(u.ft).sight : 1)); // ft: a scope, a drone, a thermal sight (fits.js) // cap: the situation card "Funkstille"
/** Looking round pays: while a soldier turns his head to the side (u.lk, set in lookRound), he sees further in the direction of the head: a second, forward clearing
 *  (centre GAZE.at r ahead, radius GAZE.r r, so up to 35 % further than normal). It grows with how far the head is turned. Screen (game.js) and rules (hideInFog) use the same. */
export const GAZE = { min: 0.25, full: 0.6, at: 0.55, r: 0.8 };
export function gazeEye(u, city = [], cap = Infinity, alt = false) { // alt: the new Classic with its own ranges (RANGE_ALT)
  const m = Math.abs(u.lk || 0);
  if (m < GAZE.min) return null;
  const k = Math.min(1, (m - GAZE.min) / (GAZE.full - GAZE.min)), r = revealRadius(u, city, cap, alt), ang = u.a - u.lk; // the head turns against the heading angle (see poseSoldier)
  return [u.x + dcos(ang) * GAZE.at * r * k, u.y + dsin(ang) * GAZE.at * r * k, GAZE.r * r * (0.5 + 0.5 * k)];
}
/** Does side t see the whole field? No fog in this match (b.clear), or the GNSS licence runs, the own or the partner's. (The great radio tower uncovers a great circle: outpost.js postEyes.) */
export const seesAll = (b, t) => !!(b.clear || b.gnss?.[t] || b.gnss?.[t + 2]);
/** Sets e.hid on every unit the other side cannot know of: it stands in the fog (from the edge of the town on the far side of the middle), deeper than the thin edge of the fog, and no
 *  unit of the other side sees it (near enough and no house in the line; in the town they see 25 % less far) (the fortified nest of the start reveals nothing). Screen and rules use the same radii. */
function hideInFog(b) {
  const eyes = [0, 1].map((t) => (seesAll(b, t) ? null : b.units.filter((u) => u.team === t && !u.dead && !u.home && u.t !== "mgx")));
  const reach = (b.fogD ??= fogReach(b.city ?? [], b.w));
  // every eye: [unit x, unit y, squared radius, centre x, centre y]; a head turned to the side adds a forward eye (the line of sight starts at the unit)
  const sight = eyes.map((l, t) => l && l.flatMap((u) => { const cap = sitSight(b, u.team), r = 0.8 * revealRadius(u, b.city, cap, b.alt), g = gazeEye(u, b.city, cap, b.alt), ez = roofEye(u), own = ez ? b.city?.[u.roof ?? u.gar] : null, air = UNITS[u.t].air ? 1 : 0, out = [[u.x, u.y, r * r, u.x, u.y, ez, own, air]]; if (g) out.push([u.x, u.y, 0.64 * g[2] * g[2], g[0], g[1], ez, own, air]); if (HELIS.has(u.t)) out.push([u.x, u.y, Math.min(cap, HELI_SIGHT.r) ** 2, u.x, u.y, HELI_SIGHT.eye, null]); return out; }).concat(postEyes(b, t, sitSight(b, t)).map((q) => [q.x, q.y, q.r * q.r, q.x, q.y, POST.eye, null]))); // beyond 0.8 r the fog is more than half as thick
  // (speed: "does any eye see it" does not depend on the order, so the eye that saw a unit last is asked first and after it only the eyes near enough; the answer is the old one)
  const town = !!b.city?.length, idx = sight.map((l, t) => (l ? eyeIndex(l, b.w, t, b.city?.$relief ? 1 + HIGH.sightMax : 1) : null));
  for (const e of b.units) {
    const list = sight[1 - e.team], into = (e.x - b.w / 2) * (e.team === 1 ? 1 : -1) + reach;
    if (!list || !(into > 80)) { e.hid = false; continue; }
    const X = idx[1 - e.team], ex = e.x, ey = e.y, walls = town && !UNITS[e.t].shelter; /* the hideout sits on the roof of its house: the house does not hide it (Bene 19.12.2026) */
    let seen = false;
    const hint = SEEN.get(e);
    if (hint !== undefined && hint < X.n && eyeSees(b, list, X, hint, e, ex, ey, walls)) seen = true;
    else if (!X.cells) { for (let i = 0; i < X.n; i++) if (eyeSees(b, list, X, i, e, ex, ey, walls)) { seen = true; SEEN.set(e, i); break; } }
    else {
      const c0 = X.col(ex - X.far), c1 = X.col(ex + X.far), r0 = X.row(ey - X.far), r1 = X.row(ey + X.far);
      scan: for (let c = c0; c <= c1; c++) for (let r = r0; r <= r1; r++) { const cl = X.cells[c * X.rows + r]; for (let q = 0; q < cl.length; q++) if (eyeSees(b, list, X, cl[q], e, ex, ey, walls)) { seen = true; SEEN.set(e, cl[q]); break scan; } }
    }
    if (b.alt) { // who has just fired is known to the other side, and nobody vanishes the moment a corner covers him (else a fight breaks off and starts again all the time)
      if (seen || (b.tick - e.fa <= SEE_ALT.shot && ownSight(e))) e.sn = b.tick; // (artillery and rockets stay hidden, they are to be found)
      seen = b.tick - e.sn <= SEE_ALT.keep;
    }
    e.hid = !seen;
  }
}
const SEEN = new WeakMap(); // unit -> the eye that saw it last (only a hint for the order of asking; never part of the state)
const EYE_CELL = 1024, EYE_PAD = 4096;
let EYEBUF = [null, null];
/** The eyes of one side as plain number rows, and from 32 eyes on sorted into a coarse grid by the centre of what they see. */
function eyeIndex(list, w, slot, grow = 1) { // grow: on a map with heights an eye sees lower ground farther (map-height.js highSight)
  const n = list.length;
  let X = EYEBUF[slot];
  if (!X || X.cap < n) X = EYEBUF[slot] = { cap: Math.max(64, n * 2), cx: new Float64Array(Math.max(64, n * 2)), cy: new Float64Array(Math.max(64, n * 2)), r2: new Float64Array(Math.max(64, n * 2)), grid: null };
  X.n = n;
  let far = 0;
  for (let i = 0; i < n; i++) { const q = list[i]; X.cx[i] = q[3]; X.cy[i] = q[4]; X.r2[i] = q[2]; if (q[2] > far) far = q[2]; }
  X.cells = null;
  if (n >= 32 && far < 1e12) {
    const cols = Math.ceil((w + 2 * EYE_PAD) / EYE_CELL) + 1, rows = Math.ceil((FH + 2 * EYE_PAD) / EYE_CELL) + 1;
    if (!X.grid || X.grid.cols !== cols || X.grid.rows !== rows) X.grid = { cols, rows, cells: Array.from({ length: cols * rows }, () => []) };
    const G = X.grid; for (const c of G.cells) c.length = 0;
    X.cols = cols; X.rows = rows; X.cells = G.cells; X.far = (Math.sqrt(far) + 2) * grow;
    X.col = (x) => Math.max(0, Math.min(cols - 1, Math.floor((x + EYE_PAD) / EYE_CELL)));
    X.row = (y) => Math.max(0, Math.min(rows - 1, Math.floor((y + EYE_PAD) / EYE_CELL)));
    for (let i = 0; i < n; i++) G.cells[X.col(X.cx[i]) * rows + X.row(X.cy[i])].push(i);
  }
  return X;
}
function eyeSees(b, list, X, i, e, ex, ey, walls) {
  const hide = e.ft ? fitFx(e.ft).hide : 1; // a cloak or a net (fits.js): seen only from this part of the distance
  const rel = b.city?.$relief;
  if (rel) return eyeSeesHigh(b, rel.f, list[i], X, i, e, ex, ey, walls, hide);
  if (!((X.cx[i] - ex) * (X.cx[i] - ex) + (X.cy[i] - ey) * (X.cy[i] - ey) <= X.r2[i] * hide * hide)) return false;
  if (!walls) return true;
  const s = list[i];
  return !(s[5] ? cityBlockedHigh(b.city, s[0], s[1], s[5], ex, ey, e.rz || 0, s[6]) : cityBlocked(b.city, s[0], s[1], ex, ey));
}

/** The same on a map with heights: an eye sees lower ground farther (highSight), and the ground between hides what stands behind a hill. s[5]: how high the eye is over its ground
 *  (a roof; 1e6: a mast, a helicopter: over everything), s[7]: an aircraft (no hill hides anything from it). Nothing on the ground hides an aircraft. */
function eyeSeesHigh(b, f, s, X, i, e, ex, ey, walls, hide) {
  const d2 = (X.cx[i] - ex) * (X.cx[i] - ex) + (X.cy[i] - ey) * (X.cy[i] - ey), far = X.r2[i] * hide * hide;
  if (!(d2 <= far * (1 + HIGH.sightMax) * (1 + HIGH.sightMax))) return false;
  const flies = !!UNITS[e.t].air, over = s[5] >= 1e6 || s[7] || flies, hz = heightAt(f, s[0], s[1]) + (s[5] && s[5] < 1e6 ? s[5] : 0), tz = heightAt(f, ex, ey), k = flies || s[7] ? 1 : highSight(hz - tz);
  if (!(d2 <= far * k * k)) return false;
  if (!walls) return true;
  if (!over && !(b.alt && nextTo(s[0], s[1], ex, ey)) && ridge(f, s[0], s[1], hz + EYE, ex, ey, tz + EYE)) return false;
  return !(s[5] ? cityBlockedHigh(b.city, s[0], s[1], s[5], ex, ey, e.rz || 0, s[6]) : cityBlocked(b.city, s[0], s[1], ex, ey));
}

/** Advances the battle by one tick and appends what happened (for effects) to ev. */
export function stepBattle(b, ev) {
  if (b.over) return;
  FH = b.ch ?? H;
  const dt = DT;
  b.t += dt;
  b.tick++;
  while (b.next < b.cmds.length && b.cmds[b.next].tick <= b.tick) command(b, b.cmds[b.next++], ev);
  while (b.bomb < b.bombs.length && b.bombs[b.bomb].tick <= b.tick) explodeBomb(b, b.bombs[b.bomb++], ev);
  if (b.nukes?.length) nukeStep(b, ev);
  if (b.fallout?.length) falloutStep(b);
  foes = null;
  AIRS = b.rt ? b.units.filter((o) => !o.dead && !o.home && o.hp > 0 && UNITS[o.t].air && !o.away) : []; // the aircraft in the air this tick (for `airAvoid`)
  if (GRID.on && b.rt) buildFoes(b);
  deco = b.rt ? decoFor(b) : null;
  blocks = b.rt ? b.units.filter((f) => !f.dead && !f.home && !f.safe && (!UNITS[f.t].tunnel && (UNITS[f.t].bld || UNITS[f.t].immobile || f.empty || vehicle(f)))).flatMap((f) => (f.t === "wire" ? wirePosts(f.x, f.y, f.wa).map((q) => ({ x: q.x, y: q.y, t: "wire", id: f.id, wire: 1 })) : [f])).concat(postBlocks(b)) : []; // a barricade is a row of posts for the steering
  blockPlaces();
  blockGrid(b);
  walls = b.units.some((u) => u.cov !== undefined) ? wallIndex(b.units) : null;
  if (b.rt) hideInFog(b);
  if (b.rt) { campPlan(b); garrisonPlan(b); }
  const rel = b.city?.$relief ?? null; // the heights of the map, or a flat field
  for (const u of b.units) {
    if (u.dead || u.home) continue;
    let d = statsFor(b, u);
    const jam = jammed(b, u);
    if (jam) { const es = EMP.slow; d = { ...d, s: d.s * es, rs: d.rs && d.rs * es }; }
    if (u.ride) { // a rider of the drive-by: only his own way (tac-new.js)
      if (u.hp > 0) { u.cd -= dt; u.rc = Math.max(0, (u.rc || 0) - dt * 5); rideStep(b, u, jam ? EMP.slow : 1, dt, ev); }
      continue;
    }
    if (rel) d = onSlope(b, rel, u, d);
    u.cd -= dt * (!b.cxp && bossIn(b, own(u)) ? 1 + BOSS.fire : 1) * (u.born === undefined ? 1 : tugRush(b, u.team)); // tugRush: the assault of "Tauziehen"; the Cartel boss at home: every unit fires faster (new Classic: more commander XP instead, type-levels.js)
    if (u.rc) u.rc = Math.max(0, u.rc - dt * 5);
    if (u.spn) u.spn = Math.max(0, u.spn - dt * 0.7); // the minigun's barrels run down in about 1.4 s
    u.vx = 0;
    u.vy = 0;
    if (u.w === "gur" && u.hp > 0 && u.hp <= u.mh * MOUNT.rider) { // the horse is dead: the rider stands up as a plain Guerillero (the killing blow went into the horse)
      u.mh *= MOUNT.rider; u.hp = u.mh; u.w = "gue"; u.cd = Math.max(u.cd, 0.4); u.tg = null;
      ev.push({ k: "dismount", x: u.x, y: u.y, team: u.team, id: u.id });
      d = statsFor(b, u);
    }
    if (b.rt && u.t === "sol" && !u.dead && !u.home && b.factions?.[own(u)] === "freedom") (b.scrap ??= [0, 0])[own(u)] += SCRAP.passive * (b.research?.[own(u)]?.recycling ? 2 : 1) * dt; // every Rebel infantryman on the field makes 0.1 scrap per second (Ben 17.12.2026)
    if (u.hp <= 0 || u.empty) continue;
    if (u.cons > 0) continue; // still being built (real-time match)
    if (UNITS[u.t].camp || UNITS[u.t].wire || UNITS[u.t].tunnel || UNITS[u.t].shelter) continue; // the rally camp, the barricade and the tunnel ends neither shoot nor move
    if (u.gar !== undefined && !garrisonPlace(b, u)) continue; // a man in a garrison stands on the roof
    if (u.t !== "sol") {
      if (leaving(u)) {
        u.evac += dt;
        if (u.evac >= BAIL_SECONDS) bail(b, u, ev);
        continue;
      }
    }
    if (!u.flee && u.cov === undefined && !UNITS[u.t].immobile && ((u.t === "sol" && !u.w) || (u.ret > 0 && u.hp <= u.ret * u.mh))) {
      u.flee = true;
      ev.push({ k: "flee", u });
    }
    if (u.flee) {
      walkHome(u, d.s || d.rs, dt, ev);
      continue;
    }
    let tm = u.tac ? (tacOk(u) ? u.tac : 0) : 0; // tactic mode (tactics.js, docs/packages/taktik-modi.md): 0 standard (nothing below changes), 1 defence, 2 attack
    if (u.tp && tm !== 1) u.tp = u.tc = u.ph = u.pu = u.pn = u.pw = u.at = undefined; // the defence places are only kept while defending
    // real-time match: with less than 1 oil in the storage motorized units stand (they still fight)
    if (tm === 4 && u.ht > (u.hat ?? -1)) tm = u.tac = 0; // strategy "hold": it stands (like a vehicle without oil: it shoots what is in range) until it is hit, then it fights as usual
    const stuck = !!(d.fuel && !u.loan && b.dry?.[own(u)]) || tm === 4 || u.gar !== undefined; // (the garrison stands, too)
    const dry = !!(d.fuel && !u.loan && b.dry?.[own(u)]);
    if (tm === TAC.FLEE) { fleeStep(b, u, d, dry, jam, dt); continue; }
    if ((u.t === "btr" || u.t === "pkr") && b.rt) sideGuns(b, u, dt, ev);
    if ((u.w === "rsn" && u.t === "sol") || WEAPONS[u.w]?.blade) { const c = camoOf(b, u) ? 1 : 0; if ((u.cam ?? 0) !== c) u.cam = c; } // the model shows the camouflage
    if (u.cov !== undefined && wallHold(b, u, d, jam, dt, ev)) continue; // on his way to a block, or in position behind it
    if (tm === TAC.GUARD) { guardStep(b, u, d, jam, dt, ev); continue; }
    if (u.t === "nar" && b.rt) narGuns(b, u, dt, ev);
    if (d.rockets && b.rt && salvoStep(b, u, d, dt, ev)) continue; // firing or loading: it stands
    if (d.pods && b.rt && u.hp > 0) u.pk ??= { n: 0, at: 0, next: 0, i: 0, id: 0 };
    if (d.cruise && b.rt && cruiseStep(b, u, d, dt, ev)) continue;
    if (d.scud && b.rt && scudStep(b, u, d, dt, ev)) continue; // aiming or laying the missile down: it stands
    let e = u.esc !== undefined && escortFar(b, u) ? null : b.tug && b.units.length > SEEK_MANY ? seek(b, u) : target(b, u); // a guard far from the boss ignores the enemy and goes back
    if (tm === TAC.TAKE && b.rt) { const foe = strikeBack(b, u); if (foe) { if (!(e && len(e.x - u.x, e.y - u.y) <= d.r)) e = foe; tm = 0; u.at = false; } } // conquer: as long as it deals with its attacker it fights as usual; an enemy in range comes first
    if (rel && e) { const k = highOver(rel, u, e); if (k > 1) d = { ...d, r: d.r * k }; } // high ground: against this target it reaches farther (target() chose it by the same rule)
    if (e && u.esc !== undefined && len(e.x - u.x, e.y - u.y) > d.r && !(u.ht !== undefined && b.tick - u.ht < 180)) e = null; // a guard only defends: he shoots what is in range, and goes after an enemy farther away only when he is under fire himself (Bene 19.12.2026)
    const rush = tacRush(b, u) * (jam ? EMP.slow : 1) * PACE, fast = d.bomber ? d.s : (d.s + MARCH_ADD * rush) * roadPace(b, u); // marching speed (the bomber has none: one speed, near a foe or not, Bene 17.12.2026); the EMP slows the bonus as well
    const townFast = d.s + townAdd(u) * rush; // the same in the town: the boost shrinks to MARCH_ADD_TOWN
    if (u.away && b.rt) { if (!stuck) bomberHome(b, u, d, dt, fast); continue; } // the bomber on its way home, loading or taking off
    if (b.rt && u.cp !== undefined && campHold(b, u, d, e, fast, stuck, dt)) continue; // member of a rally camp: holds its place
    if (b.rt && !e && !tm && scrapStep(b, u, d, fast, dt)) continue; // a Rebel with nothing to fight walks to the nearest wreck and takes its scrap
    if (b.rt && d.support) { if (!stuck) supportStep(b, u, d, fast, dt); continue; } // the ambulance and the radar truck never fight: they drive in the middle of the own army
    if (tm === 1 && b.rt && !stuck && (d.air || d.bike) && tacAirDef(b, u, d, e, fast, dt, ev)) continue; // defence: aircraft and the biker circle in front of the town edge
    if (u.t === "bik" && tm !== 5 && b.rt && !stuck && (e || u.bk) && bikeCharge(b, u, e, d, dt, ev)) continue; // the machete charge: its own way of closing in
    if ((u.t === "nar" || d.runs) && tm !== 1 && tm !== 5 && b.rt && !stuck && (e || u.nrn) && narRun(b, u, e, d, dt, ev)) continue; // the Narco pickup: attack runs past the enemy, the crew firing as it goes
    if (u.t === "bmb" && b.rt && (stuck || bomberStep(b, u, e || bomberHunt(b, u), d, dt, ev, fast))) continue; // the bombing run: its own way of closing in
    if (u.bsp && !e && !u.bk) u.bsp = undefined; // no enemy in sight: the next charge winds up from the marching speed again
    const slides = u.t === "tec" && (!tm ? drive(u, e, e ? len(e.x - u.x, e.y - u.y) : 0, stuck, d, fast, dt) : (drive(u, null, 0, stuck, d, fast, dt), false)); // with a tactic mode the technical does not drift (it only keeps its speed `v` and the run-up up to date); its gun is aimed by the mode code
    // real-time match: aircraft cannot take the base; at the line in front of it they patrol until an enemy is in range
    if (b.rt && d.noEnd) { // the biker, too, never crosses the last line: it patrols in front of it like the helicopter
      if (d.noEnd) { // the biker starts to turn in early, one turning circle before the line, so that it arrives on it already heading along it
        const sp = e && len(e.x - u.x, e.y - u.y) <= d.r + MARCH_GAP ? d.s : fast, R = sp / airRate(d, sp);
        if (u.team === 0 ? u.x >= b.w - b.airLine - R : u.x <= b.airLine + R) u.pat = true;
        if (u.pat && (!e || len(e.x - u.x, e.y - u.y) > d.r)) { if (!stuck) bikePatrol(b, u, d, sp, dt); continue; }
      } else if (u.team === 0 ? u.x >= b.w - b.airLine : u.x <= b.airLine) u.pat = true;
      if (!d.noEnd && u.pat && (!e || len(e.x - u.x, e.y - u.y) > d.r)) {
        if (!stuck) patrol(u, e && len(e.x - u.x, e.y - u.y) <= d.r + MARCH_GAP ? d.s : fast, dt);
        continue;
      }
    }
    // town: the tank shoots a house down when an enemy stands behind it that a comrade can see
    if (!e && tm !== 2 && tm !== 5 && (u.t === "kol" || (u.t === "zar" || u.t === "shm") || u.t === "plz" || u.t === "mas") && b.city?.length && b.rt && !stuck && houseShot(b, u, d, dt, ev)) continue;
    if (!e && (u.t === "mas" || u.t === "mini")) rest(u, dt);
    if (d.pass && b.rt) { if (e) u.ga = datan2(e.y - u.y, e.x - u.x); else u.ga = undefined; }
    let hold = false; // defence: an enemy in sight but out of range is waited for, not followed
    if (tm === 1 && b.rt && !d.bld) { const r = tacDefend(b, u, d, e, fast, townFast, stuck, dt); if (r === 1) continue; hold = r === 2; }
    if (tm === 5 && b.rt && !d.bld) { const r = goalStep(b, u, d, e, fast, townFast, stuck, dt); if (r === 1) continue; hold = r === 2; }
    if (u.sm && b.rt) { errand(b, u, d, e, fast, townFast, stuck, dt, ev); continue; }
    const run = d.pass || (d.boss && b.rt) || (tm === 2 && !d.bike); // the boss does not stop to fight: he walks to his house and fires on the way, and from where he stands at it; attack mode never stops either (the Smuggler without a warehouse fights like any man on foot)
    if (run && e && b.rt) { const sd = len(e.x - u.x, e.y - u.y); if (tm === 2) tacRunFire(b, u, d, e, sd, jam, dt, ev); else if (sd <= d.r && u.cd <= 0) fire(b, u, e, sd, ev); }
    if (!e || (run && b.rt)) {
      // real-time match: nobody in sight, so advance along the field towards the enemy base
      if (b.rt && !d.bld && !stuck) {
        const inR = tm === 2 && e && len(e.x - u.x, e.y - u.y) <= d.r, fs = inR ? d.s : fast, tf = inR ? d.s : townFast; // attack: with an enemy in range only the base speed, no marching bonus
        const sk = u.hk !== undefined ? b.units.find((o) => o.id === u.hk && !o.dead && o.hp > 0) : null; if (u.hk !== undefined && !sk) u.hk = undefined; /* the hideout of the Cartel boss: go there until it is in range, then the normal fight takes it */
        const hg = tunnelPull(b, u) ?? (sk ? (len(sk.x - u.x, sk.y - u.y) <= d.r * 0.85 ? { x: u.x, y: u.y, hold: true } : { x: sk.x, y: sk.y }) : null) ?? (u.est !== undefined ? estateGoal(b, u) : null) ?? (b.hz && !UNITS[u.t].air && !d.bike ? (u.t === "bsv" ? bossCarGoal(b, u) : d.extort ? extortGoal(b, u) : d.boss ? bossGoal(b, u) : u.esc !== undefined ? escortGoal(b, u) : null) ?? dropGoal(b, u) ?? houseGoal(b, u) ?? postGoal(b, u) : null); // a house this side does not hold yet: walk there and stay in its area until it is taken
        if (hg) {
          if (hg.hold) continue;
          const way = cityWay(b, u, townClass(u.t, u, b)), hx = hg.x - u.x, hy = hg.y - u.y, hl = len(hx, hy) || 1;
          let ux = hx / hl, uy = hy / hl;
          if (notStraight(b, u, hg)) { const tw = hg.to ? cityTo(b, u, townClass(u.t, u, b), hg.x, hg.y) : null, hw = tw ? (tw.hold ? null : tw) : typeof hg.k === "number" && !UNITS[u.t].air ? cityHouseWay(b, u, townClass(u.t, u, b), hg.k, u.t === "bsv") : null, w = hw ?? (way?.inside ? way : null); if (w) { const wx = w.x - u.x, wy = w.y - u.y, wl = len(wx, wy) || 1; ux = wx / wl; uy = wy / wl; } } // a wall in the line: the way round the houses TO the house (cityHouseWay), else the way to the enemy end
          const pace = way?.inside && !way.open && u.t === "sol" && tm !== 2 ? cityPace(b, u) : CITY_PACE, sp = (u.t === "tec" ? (way?.inside ? d.s : u.v) : way?.inside && !way.open ? tf * pace : fs) * (hg.slow ? 0.55 : 1); // slow: the careful walk round the house when an enemy stands in the same area
          u.a = walkOn(b, u, ux * sp, uy * sp, null, dt);
          if (tm !== 2 && u.t === "sol" && u.pz && b.tick < u.pz.until) lookRound(b, u);
          continue;
        }
        const way = !UNITS[u.t].air ? cityWay(b, u, townClass(u.t, u, b)) : null;
        if (way?.inside) {
          const dx = way.x - u.x, dy = way.y - u.y, l = len(dx, dy) || 1, pace = u.t === "sol" && tm !== 2 && !way.open ? cityPace(b, u) : CITY_PACE, sp = way.open ? (u.t === "tec" ? u.v : fs) : tf * pace;
          u.a = walkOn(b, u, (dx / l) * sp, (dy / l) * sp, null, dt);
          if (tm !== 2 && u.t === "sol" && u.pz && b.tick < u.pz.until) lookRound(b, u);
        } else { const go = roadDir(b, u) ?? [u.team === 0 ? 1 : -1, 0], sp = u.t === "tec" ? u.v : fs; u.a = walkOn(b, u, go[0] * sp, go[1] * sp, null, dt); }
      }
      continue;
    }
    const dx = e.x - u.x;
    const dy = e.y - u.y;
    const dist = len(dx, dy) || 1;
    const faces = !d.sp && !UNITS[u.t].fixed; // the fortified nest keeps facing the enemy end
    if (!faces || u.t === "btr" || u.t === "pkr" || TOPGUN[u.t]) aim(u, e, dt); // the BTR: only its turret turns to the target, the hull keeps the way (so the side guns are not turned away)
    else if (u.t === "mas" || u.t === "mini") lay(u, e.x, e.y, dt, dist <= d.r || stuck); // the gun swings only a little: beyond that the whole hull turns, slowly
    else if ((dist <= d.r || d.bld || stuck) && !slides && u.t !== "btr" && u.t !== "pkr" && !TOPGUN[u.t]) u.a = turn(u, datan2(dy, dx), dt); // standing: swings round to the target (not the technical in a fight: only its gun turns)
    if (dist <= d.r) {
      if (d.pods && b.rt) podStep(b, u, d, e, dist, ev);
      if (u.t === "mini" && b.rt) miniWarm(b, u, ev); // only in the real-time game (the old round mode has no run-up)
      if (d.blade ? ambush(b, u) : u.cd <= 0 && (u.t === "mas" || u.t === "mini" ? u.al : !d.sp || u.al) && (!d.rockets || facing(u, dx, dy)) && !(jam && (d.sting || d.jav)) && !(u.t === "mini" && b.rt && b.tick < u.wu)) fire(b, u, e, dist, ev);
    } else if (!d.bld && !stuck && !slides && !hold) {
      // town: a line to the target that grazes a wall cannot be walked (the man would be pushed off the corner for ever): follow the paths round the houses instead
      const town = b.city && !UNITS[u.t].air ? cityWay(b, u, townClass(u.t, u, b)) : null;
      let ux = dx / dist, uy = dy / dist;
      const det = (b.sand || b.mapId) && town?.inside && notStraight(b, u, e) ? cityTo(b, u, townClass(u.t, u, b), e.x, e.y) : null; // a map of the editor: to THIS enemy, over the bridge
      if (det) { const wx = det.x - u.x, wy = det.y - u.y, wl = len(wx, wy) || 1; ux = wx / wl; uy = wy / wl; } else if (town?.inside && cityBlocked(b.city, u.x, u.y, e.x, e.y, hbOf(u) + 3)) { const wx = town.x - u.x, wy = town.y - u.y, wl = len(wx, wy) || 1; ux = wx / wl; uy = wy / wl; }
      const pace = town?.inside && !town.open && u.t === "sol" && b.rt && dist > d.r + marchGap(u) ? cityPace(b, u) : CITY_PACE;
      const speed = u.t === "tec" && b.rt ? (town?.inside ? d.s : u.v) : b.rt && dist > d.r + marchGap(u) ? (town?.inside && !town.open ? townFast * pace : fast) : d.s;
      const h = walkOn(b, u, ux * speed, uy * speed, e, dt);
      if (faces) u.a = h;
      if (u.t === "sol" && u.pz && pace < CITY_PACE && b.tick < u.pz.until) lookRound(b, u);
    }
  }
  if (rel) { cityAsk(false); PACE = 1; } // nobody in particular walks now
  if (b.rt) healStep(b, dt);
  separate(b);
  if (b.alt) breachStep(b);
  if (deco) decoStep(b);
  if (b.rt) wireStep(b, ev);
  if (b.rt) tunnelStep(b, ev);
  if (b.city) for (const u of b.units) {
    if (u.dead || u.home || UNITS[u.t].air || UNITS[u.t].immobile || UNITS[u.t].bld || u.gar !== undefined) continue;
    if (rel) cityAsk(wheeled(u));
    pushWalls(b.city, u); // houses are solid for everyone, a tank too (it shoots them down, it does not roll over them); the body is smaller than the clearance of the path field (PADS in city.js), else a unit at a corner is pushed back for ever
  }
  if (b.rt) for (const u of b.units) { if (rel) cityAsk(wheeled(u)); unstick(b, u); if (u.lk && (!u.pz || b.tick >= u.pz.until)) u.lk = 0; }
  if (rel) cityAsk(false);
  for (const u of b.units) {
    if (u.home) continue;
    if (!u.ride) { // the riders of the drive-by come from outside the field
    if (!u.away && u.est === undefined && !u.haz) u.x = Math.max(28, Math.min((b.w ?? W) - 28, u.x));
    if (b.rt && !u.away && UNITS[u.t].noEnd) u.x = u.team === 0 ? Math.min(u.x, b.w - b.airLine) : Math.max(u.x, b.airLine);
    u.y = Math.max(5, Math.min(FH - 5, u.y));
    }
    if (u.hp <= 0 && !u.dead) {
      u.dead = true;
      u.deadAt = b.tick;
      if (REPAIRABLE.has(u.t)) u.sc = u.sd ? 0 : Math.round(scrapOf(u.mh / (u.rf ?? 1)) * (1 + (b.research?.[own(u)]?.recycling ? 0.25 : 0) + (b.research?.[own(u)]?.koenige ? 0.25 : 0))); // the wreck holds scrap (recycling +25 %, Schrottkönige +50 % together)
      ev.push({ k: "death", u });
    }
  }
  moveShells(b, dt, ev);
  moveBullets(b, dt, ev);
  moveNades(b, dt, ev);
  moveMissiles(b, dt, ev);
  moveDrops(b, dt, ev);
  moveRockets(b, dt, ev);
  checkEnd(b);
}
/** The nearest wreck with scrap in it, of any side, within SCRAP.search; null when there is none. */
function wreckFor(b, u) {
  let best = null, bd = SCRAP.search * SCRAP.search;
  for (const w of b.units) {
    if (!w.dead || w.home || !(w.sc > 0) || w.deadAt === undefined || w.blown?.nuke) continue;
    const dx = w.x - u.x, dy = w.y - u.y, q = dx * dx + dy * dy;
    if (q < bd) { bd = q; best = w; }
  }
  return best;
}
/** One step of a Rebel unit that has no enemy: walk to the wreck, then take SCRAP.rate scrap per second out of it (the units add up). Returns true while it is busy with a wreck. */
function scrapStep(b, u, d, fast, dt) {
  if (b.factions?.[own(u)] !== "freedom" || d.air || d.immobile || d.support || d.camp || d.wire || d.tunnel || d.fixed || u.t === "grb" || u.gar !== undefined || u.roof !== undefined || u.flee) return false;
  if (u.pw === undefined || b.tick % 30 === u.id % 30) { const w = wreckFor(b, u); u.pw = w ? w.id : 0; }
  if (!u.pw) return false;
  const w = b.units.find((o) => o.id === u.pw);
  if (!w || !w.dead || w.home || !(w.sc > 0)) { u.pw = 0; return false; }
  const dx = w.x - u.x, dy = w.y - u.y, dist = len(dx, dy) || 1;
  if (dist > SCRAP.reach) {
    let ux = dx / dist, uy = dy / dist;
    if (b.city?.length && cityBlocked(b.city, u.x, u.y, w.x, w.y, hbOf(u) + 3)) { const way = cityWay(b, u, 0); if (way) { const wx = way.x - u.x, wy = way.y - u.y, wl = len(wx, wy) || 1; ux = wx / wl; uy = wy / wl; } }
    u.a = walkOn(b, u, ux * fast, uy * fast, null, dt);
    return true;
  }
  u.a = turn(u, datan2(dy, dx), dt);
  u.rpr = b.tick; // the picture: sparks while it works
  const take = Math.min(w.sc, SCRAP.rate * dt);
  w.sc -= take;
  (b.scrap ??= [0, 0])[own(u)] += take;
  return true;
}

/** The technical's pickup: where its gun points (`ga`), its own speed (`v`) and the drift into a fight (`sk`, `yaw`).
 *  Returns true while the drift (or the fight after it) moves the truck, so the usual driving leaves it alone. */
function drive(u, e, dist, stuck, d, fast, dt) {
  if (e) u.ga = datan2(e.y - u.y, e.x - u.x);
  else u.ga = undefined;
  // how near the enemy has to be: a truck at speed starts early, a drift goes on, one that has come to rest holds its ground
  const limit = u.sk ? d.r + (u.sk.t < u.sk.T ? DRIFT.reach : 0) : d.r + (driftWeight(u, fast) > 0.2 ? DRIFT.reach : 0);
  if (!e || stuck || dist > limit) {
    u.sk = undefined;
    u.v = stuck ? 0 : Math.min(fast, (u.v ?? 0) + DRIFT.accel * dt); // drives on from the speed it still has
    u.run = stuck ? 0 : (u.run ?? 0) + u.v * dt; // the run-up: how far it has driven since it last stood or drifted
    if (u.yaw) u.yaw = Math.abs(u.yaw) < 0.02 ? 0 : u.yaw * (1 - 3 * dt); // and straightens up bit by bit
    return false;
  }
  if (!u.sk) {
    const w = driftWeight(u, fast), v0 = u.v > DRIFT.min ? u.v * (0.25 + 0.75 * w) : 0, way = Math.max(0, dist - d.r + DRIFT.inside);
    u.side = u.id % 2 ? 1 : -1;
    u.sk = { t: 0, T: v0 ? Math.max(DRIFT.still, Math.min(DRIFT.longest, way / (0.583 * v0))) : DRIFT.still, v0, dir: u.a ?? u.ga, y0: u.yaw ?? 0, w }; // a short run-up gives a shorter, smaller slide (none at all from standing)
    u.run = 0;
  }
  const k = u.sk;
  k.t += dt;
  const p = Math.min(1, k.t / k.T);
  // the tail swings out softly, a touch too far, and settles
  const swing = p * p * (3 - 2 * p) + 0.16 * p * p * dsin(PI * p);
  u.yaw = k.y0 + (u.side * DRIFT.yaw * k.w - k.y0) * swing;
  u.v = k.v0 * (1 - p * p * (2 - p)); // hardly slows at first, then bleeds off gently
  if (u.v > 0) {
    const h = k.dir - u.side * DRIFT.arc * k.w * p * (1 - p); // the path bows a little while it slides
    u.vx = dcos(h) * u.v; u.vy = dsin(h) * u.v;
    u.x += u.vx * dt; u.y += u.vy * dt;
  }
  return true;
}

/** The guerilla biker's charge (docs/packages/guerilla-biker.md). It heads for a point BIKE.pass to the left of the target, so the target passes on its right (the blade hand),
 *  at the end with full throttle. When the target is about to come abeam (forward distance hitF + speed * tHit) the swing starts (phase 'swing', k.t counts up): the machete is
 *  cocked back and sweeps out to the right; at k.t = tHit the blade is where the target is, and only then the blow is judged from the real positions: the target must be
 *  within dF ahead/behind and dR sideways of the blade line (one hit kills an infantryman). After tSwing the phase 'out' starts: it banks away to the left in an arc and,
 *  after outT s, picks its next target. Turn rate is limited, so the loops come out as real arcs. Returns true: the biker has moved.
 *  After a kill (Bene 23.12.2026, V663) it first rides on flat out until nobody he sees can reach him (phase 'flee', BIKE.fleeMin to fleeMax s), then banks round as above and heads
 *  back to the nearest infantryman his side sees (phase 'back'), however far behind him he now is; in defence mode he returns to his post instead.
 *  Lengths are field units (one model unit of the biker is 3.3). */
export const BIKE = { pass: 30, hitF: 15, tHit: 0.18, tSwing: 0.4, dF: 26, dR: 14, gas: 3.9, accel: 840, jerk: 1600, brake: 840, lined: 0.8, turn: 3.4, ease: 0.45, outT: 1.0, bank: 1.5, r0: 60, fleeMin: 0.6, fleeMax: 3, clear: 80, endRoom: 900, side: 300, hunt: 3000, backMax: 8 }; // accel doubled (V663), braking as before; V664: top speed 30 % higher (gas 3 -> 3.9) and the throttle opens in an S curve (jerk: how fast the acceleration itself builds up and dies down)
/** Turn rate (rad/s) of the biker at speed sp: the turning circle grows with the square of the speed (what the tyres can hold sideways stays the same),
 *  radius r0 at its base speed, 4 x as wide at twice that; never faster than BIKE.turn. */
/** The bomber (docs/packages/bomber.md). R: radius of its turning circle (turn rate = speed / R, so the circle grows with the speed), fall: seconds a bomb falls (it keeps the
 *  speed of the plane, so it lands speed x fall ahead of the release), h: release height, carpet bombs over `length` units, each doing `dmg` within `splash`,
 *  load: seconds on the ground, leg: how many turning circles it flies straight on before it swings round after a missed pass, relF / relR: how exact the release has to be. */
export const BMB = { R: 420, fall: 0.9, h: 70, carpet: 8, length: 1000, splash: 125, dmg: 500, load: 5, leg: 2.4, relF: 45, relR: 40 };
/** The landing places of an airfield, behind the own end line (`back`) and across (`side`, seen from the own end); the first stands from the start, each upgrade adds one.
 *  `hold`: the circle the bombers without a place fly. */
export const AIRFIELD = {
  pads: [-200, 150, 500, 850, 1200, 1550].map((side) => ({ back: 1220, side })),
  hold: { back: 1300, side: 500, r: 700 },
};
export const airPlace = (b, player, p) => ({ x: (player & 1) === 0 ? -p.back : b.w + p.back, y: homeMid(b, player, b.ch ?? H) + ((player & 1) === 0 ? 1 : -1) * laneSide(player, p.side, b.duo) }); // the airfield of this player
/** The side guns of the BTR: damage, range, rate of fire and half the angle each side covers (90 degrees in all). */
/** The Narco-Pickup's two bed gunners: each covers his side (100 degrees from `from` 40 to 140) and goes on round to the rear (to 180); Uzi shots. */
export const NAR = { pass: 110, gas: 1.6, accel: 240, past: 260, outT: 2, grace: 1.5,  d: 3.25, r: 650, cd: 0.065, from: (40 * PI) / 180, out: 14 };
export const NARK = { ...NAR, d: 15, r: 750, cd: 0.25 }; // the gunners of the pickup with the research 'killer' (Sicarios: 15 damage every 0.25 s, range 750)
export const BTR = { side: { d: 10, r: 700, cd: 0.15, half: PI / 4, out: 17 } };
/** One gun per side, each on the nearest enemy on the ground inside its own arc; it never turns or stops the carrier. */
function sideGuns(b, u, dt, ev) {
  const S = BTR.side, hd = u.a ?? (u.team === 1 ? PI : 0), reach = (S.r + (u.roof !== undefined ? HUP.roofRange : 0)) * (eventRules(b).range ?? 1), cone = dcos(S.half);
  u.sg ??= [0, 0];
  for (let k = 0; k < 2; k++) {
    u.sg[k] = Math.max(0, u.sg[k] - dt * tugRush(b, u.team));
    if (u.sg[k] > 1e-9) continue;
    const side = hd + (k ? -PI / 2 : PI / 2), nx = dcos(side), ny = dsin(side);
    let foe = null, best = reach;
    for (const o of b.units) {
      if (o.team === u.team || o.dead || o.home || o.hid || o.away || o.safe || UNITS[o.t].air || UNITS[o.t].wire || bareWall(o) || camoOf(b, o)) continue;
      const dx = o.x - u.x, dy = o.y - u.y;
      if (dx > best || dx < -best || dy > best || dy < -best) continue;
      const l = len(dx, dy);
      if (l > best || dx * nx + dy * ny < l * cone || (b.city && sightCut(b, u.x, u.y, o.x, o.y))) continue;
      foe = o; best = l;
    }
    u.sg[k] = S.cd * (eventRules(b).rate ?? 1) - DT / 2; // also with nothing in the arc: the next look is one shot later
    if (!foe) continue;
    const x = u.x + nx * S.out, y = u.y + ny * S.out, an = datan2(foe.y - y, foe.x - x), BS = 2109 * shotUp(b, u);
    b.bullets.push({ x, y, px: x, py: y, vx: dcos(an) * BS, vy: dsin(an) * BS, team: u.team, src: u.id, dm: S.d, l: (reach * 1.25) / BS, z: 20, ng: true, tl: 12.6 / BS, tg: foe.id });
    ev.push({ k: "muzzle", x, y, z: 20, a: an, side: true, team: u.team, src: u.id, i: k });
  }
}
/** The bed gunners of the Narco-Pickup: the left one takes the nearest enemy to the left and behind, the right one to the right and behind; `u.na[k]` is the angle he fires at (for the model). */
function narGuns(b, u, dt, ev) {
  const sk = b.research?.[own(u)]?.killer ? 1 : 0; // research 'killer': Sicarios in the pickup (the model shows them): 15 damage every 0.25 s, range 750
  if ((u.sk ?? 0) !== sk) u.sk = sk;
  const S = sk ? NARK : NAR, reach = (S.r + (b.research?.[own(u)]?.spot ? rangeUp(u) : 0) + starOf(b, u, "rng") * 34) * (eventRules(b).range ?? 1);
  u.sg ??= [0, 0];
  u.na ??= [undefined, undefined];
  for (let k = 0; k < 2; k++) {
    u.sg[k] -= dt * tugRush(b, u.team);
    if (u.sg[k] > 1e-9) continue;
    const over = u.sg[k] > -1.5 * DT ? u.sg[k] : 0; // the rate to the tick on average, as in fire()
    // 360 degrees (Bene 18.12.2026): each gunner picks his own target, independent of the other: he keeps his target while it is in range and in sight,
    // and otherwise takes the nearest one the other does not shoot at (with only one foe both shoot it)
    u.nt ??= [undefined, undefined];
    const ok = (o) => o && !camoOf(b, o) && !o.dead && !o.home && !o.hid && !o.away && !o.safe && o.team !== u.team && !UNITS[o.t].air && !UNITS[o.t].wire && !bareWall(o) && len(o.x - u.x, o.y - u.y) <= reach && !(b.city && sightCut(b, u.x, u.y, o.x, o.y));
    let foe = u.nt[k] !== undefined ? b.units.find((o) => o.id === u.nt[k]) : null;
    if (!ok(foe)) {
      foe = null;
      let best = 1e9, other = u.nt[1 - k];
      for (const o of b.units) {
        if (o.team === u.team || o.dead || o.home || o.hid || o.away || o.safe || UNITS[o.t].air || UNITS[o.t].wire || bareWall(o) || camoOf(b, o)) continue;
        const dx = o.x - u.x, dy = o.y - u.y;
        if (dx > reach || dx < -reach || dy > reach || dy < -reach) continue;
        const l = len(dx, dy);
        if (l > reach || (b.city && sightCut(b, u.x, u.y, o.x, o.y))) continue;
        const c = l + (o.id === other ? 200 : 0);
        if (c < best) { foe = o; best = c; }
      }
    }
    u.nt[k] = foe ? foe.id : undefined;
    u.sg[k] = S.cd * (eventRules(b).rate ?? 1) + over;
    if (!foe) { u.na[k] = undefined; continue; }
    const an = datan2(foe.y - u.y, foe.x - u.x), x = u.x + dcos(an) * S.out, y = u.y + dsin(an) * S.out, BS = 2109 * shotUp(b, u);
    u.na[k] = an;
    (u.ns ??= [0, 0])[k]++; // the model counts the shots for the recoil of each gunner
    b.bullets.push({ x, y, px: x, py: y, vx: dcos(an) * BS, vy: dsin(an) * BS, team: u.team, src: u.id, dm: S.d, l: (reach * 1.25) / BS, z: 16, ng: true, tl: 12.6 / BS, tg: foe.id });
    ev.push({ k: "muzzle", x, y, z: 16, a: an, side: true, team: u.team, src: u.id, i: k });
  }
}
/** A bomber on its way home, on the ground or taking off again. Returns true: it has moved (or stands). */
function bomberHome(b, u, d, dt, fast) {
  const k = u.bm;
  u.hd ??= u.a ?? (u.team === 0 ? 0 : PI);
  if (k.ph === "load") {
    k.t += dt;
    u.alt = 0;
    if (k.t >= BMB.load) { u.bm = { ph: "up", t: 0 }; u.pad = undefined; } // the place is free again as soon as it rolls
    return true;
  }
  if (k.ph === "up") { // climbs out towards the field
    k.t += dt;
    const out = u.team === 0 ? 0 : PI, sp = Math.min(d.s, 60 + k.t * 140);
    u.alt = Math.min(1, k.t / 1.5);
    u.a = roll(u, dcos(out) * sp, dsin(out) * sp, dt, 3);
    if (u.team === 0 ? u.x >= 120 : u.x <= b.w - 120) { u.bm = undefined; u.away = undefined; u.alt = undefined; }
    return true;
  }
  const hold = airPlace(b, own(u), AIRFIELD.hold);
  if (u.pad === undefined && len(hold.x - u.x, hold.y - u.y) < 1600) { // near home: take the first free place, if there is one
    const taken = new Set();
    for (const o of b.units) if (o !== u && own(o) === own(u) && !o.dead && !o.home && o.pad !== undefined) taken.add(o.pad);
    const n = 1 + (b.airLv?.[own(u)] ?? 0);
    for (let i = 0; i < n; i++) if (!taken.has(i)) { u.pad = i; break; }
  }
  if (u.pad !== undefined) { // down to the place: slower the closer it gets
    const p = airPlace(b, own(u), AIRFIELD.pads[u.pad]), dist = len(p.x - u.x, p.y - u.y), far = dist > 900;
    const sp = far ? fast : Math.max(70, Math.min(d.s, dist * 1.2));
    if (dist < 12 + sp * dt) { u.x = p.x; u.y = p.y; u.vx = u.vy = 0; u.alt = 0; u.bm = { ph: "load", t: 0 }; return true; }
    u.alt = Math.min(1, dist / 700);
    u.a = roll(u, ((p.x - u.x) / dist) * sp, ((p.y - u.y) / dist) * sp, dt, far ? sp / BMB.R : 6);
    return true;
  }
  // no place free (or still far away): to the field, and round over it
  const dx = u.x - hold.x, dy = u.y - hold.y, dist = len(dx, dy) || 1, R = AIRFIELD.hold.r;
  let want = datan2(-dy, -dx), sp = fast;
  if (dist < R * 1.6) { // round it: along the circle, pulled back onto it
    const nx = dx / dist, ny = dy / dist, pull = Math.max(-1, Math.min(1, (dist - R) / 300));
    want = datan2(nx - ny * pull, -ny - nx * pull); // datan2(y, x): tangent (-ny, nx) plus the way back (-nx, -ny) * pull
    sp = d.s;
  }
  u.alt = 1;
  u.a = roll(u, dcos(want) * sp, dsin(want) * sp, dt, sp / 300);
  return true;
}
/** Turn rate (rad/s) of an aircraft with a fixed turning circle (the bomber), else the biker's. */
const airRate = (d, sp) => (d.bomber ? sp / BMB.R : bikeRate(d, sp));
const bikeRate = (d, sp) => Math.min(BIKE.turn, (d.s * d.s) / (BIKE.r0 * Math.max(sp, 1)));
/** The bomber does not wait at the far line for the enemy to come: with nothing in sight it flies to the nearest enemy ground unit or emplacement that its side knows (not hidden
 *  in the fog, any distance). Looked up every 15 ticks. */
function bomberHunt(b, u) {
  if ((b.tick + u.id) % 15 === 0 || u.hunt === undefined) {
    let best = null, bd = 1e18;
    for (const o of b.units) {
      if (o.team === u.team || o.dead || o.home || o.hid || o.hp <= 0 || UNITS[o.t].air || UNITS[o.t].wire || o.empty || bareWall(o)) continue;
      const dd = (o.x - u.x) * (o.x - u.x) + (o.y - u.y) * (o.y - u.y);
      if (dd < bd) { bd = dd; best = o; }
    }
    u.hunt = best ? best.id : null;
  }
  if (u.hunt === null) return null;
  const t = b.units.find((o) => o.id === u.hunt);
  return t && !t.dead && !t.home && !t.hid && t.hp > 0 && !bareWall(t) ? t : (u.hunt = undefined, null);
}
/** One step of a bombing run. Phase 'out': it flies straight on after a drop (or after it flew past the target) for `leg` turning circles, so that the turn back ends far enough
 *  away to line up; near the edge of the field or the last line it swings in early. Otherwise it steers at the target at its turn rate; when the target is one bomb's flight ahead
 *  (speed x fall) and on the line of flight and the bomb bay is ready, the bomb goes. A target that is passed without a drop sends it round again. Returns true: it has moved. */
function bomberStep(b, u, e, d, dt, ev, fast) {
  let k = u.bm;
  if (k?.ph === "run") { // the carpet falls: straight on until the last bomb is out, then home
    k.t += dt;
    u.a = roll(u, dcos(u.hd) * d.s, dsin(u.hd) * d.s, dt, 0);
    if (k.t >= k.T) { u.bm = { ph: "home", t: 0 }; u.away = true; }
    return true;
  }
  if (!e && !k) return false;
  u.hd ??= u.a ?? (u.team === 0 ? 0 : PI);
  const sp = k?.ph === "out" || (e && len(e.x - u.x, e.y - u.y) <= d.r + MARCH_GAP) ? d.s : fast, rate = sp / BMB.R, hx = dcos(u.hd), hy = dsin(u.hd); // cruising speed far away, combat speed near the target (like every unit)
  let want = u.hd;
  const leg = () => ({ ph: "out", t: 0, T: (BMB.leg * BMB.R) / d.s, a0: u.hd, lx: e?.x ?? k?.lx, ly: e?.y ?? k?.ly });
  if (k && k.ph === "seek" && e) k = u.bm = undefined; // the target is in sight again
  if (k && k.ph === "out") {
    k.t += dt;
    if (e) { k.lx = e.x; k.ly = e.y; }
    want = k.a0;
    const px = u.x + hx * BMB.R * 1.3, py = u.y + hy * BMB.R * 1.3, lo = 60, hi = b.w - 60;
    const past = u.team === 0 ? px > b.w - b.airLine - 40 : px < b.airLine + 40;
    if (past || px < lo || px > hi || py < 60 || py > FH - 60) want = datan2(FH / 2 - u.y, b.w / 2 - u.x); // too close to an edge: swing in towards the middle
    else k.a0 = u.hd;
    if (k.t >= k.T) u.bm = k.lx === undefined ? undefined : { ph: "seek", t: 0, lx: k.lx, ly: k.ly };
  } else if (k) { // seek: back to where the target was last seen (it is out of sight after the long leg), until it shows again or the place is reached
    k.t += dt;
    want = datan2(k.ly - u.y, k.lx - u.x);
    if (len(k.lx - u.x, k.ly - u.y) < 2 * BMB.R || k.t > 40) u.bm = undefined;
  } else if (e) {
    const dx = e.x + (e.vx || 0) * BMB.fall - u.x, dy = e.y + (e.vy || 0) * BMB.fall - u.y, dist = len(dx, dy) || 1; // aims where the target will be when the bomb lands
    want = datan2(dy, dx);
    const f = dx * hx + dy * hy, r = -dx * hy + dy * hx; // target ahead (f) and to the right (r)
    if (u.cd <= 0 && Math.abs(f - sp * BMB.fall) <= BMB.relF && Math.abs(r) <= BMB.relR) {
      const x1 = u.x + hx * sp * BMB.fall, y1 = u.y + hy * sp * BMB.fall;
      // the carpet: the first bomb on the aimed enemy, the others evenly on from there; each leaves the plane when it is its turn
      const carpet = BMB.carpet, step = BMB.length / (carpet - 1), gap = step / d.s; // Luftherrschaft: 12 bombs
      for (let i = 0; i < carpet; i++) {
        const ox = hx * step * i, oy = hy * step * i;
        (b.drops ??= []).push({ x0: u.x + ox, y0: u.y + oy, x1: x1 + ox, y1: y1 + oy, t: -gap * i, T: BMB.fall, team: u.team, src: u.id });
      }
      u.cd = d.cd;
      u.rc = 1; // the bay doors (drawn)
      u.bm = { ph: "run", t: 0, T: gap * (carpet - 1) + 0.2 };
    } else if (dist < 1.9 * BMB.R && f < dist * 0.85) u.bm = leg(); // inside the circle it cannot turn into (or flew past): fly straight on, open the distance, come in again
  }
  u.a = roll(u, dcos(want) * sp, dsin(want) * sp, dt, rate);
  return true;
}
/** The bombs of the carpets: `t` below 0 still in the bay (lost if the plane goes down first), then falling; on landing `dmg` to every ground unit and emplacement within
 *  `splash` and to the houses. */
/** Is the hull turned to the point (dx, dy) from it? A rocket truck fires only straight ahead. */
const facing = (u, dx, dy) => dcos(u.a ?? (u.team === 1 ? PI : 0)) * dx + dsin(u.a ?? (u.team === 1 ? PI : 0)) * dy > 0.985 * len(dx, dy);
/** The running salvo and the loading after it; true while either holds the truck. */
function salvoStep(b, u, d, dt, ev) {
  const R = d.rockets, s = u.sal;
  if (s) {
    s.t -= dt;
    if (s.t <= 1e-9) {
      s.t += R.gap;
      const a = u.a ?? (u.team === 1 ? PI : 0), off = R.side * (1 - (2 * Math.floor(s.n / 2)) / (R.n / 2 - 1)); // rail by rail from the right (+) to the left
      const x0 = u.x - dsin(a) * off, y0 = u.y + dcos(a) * off, spread = R.scatter * Math.sqrt(b.rng()), an = b.rng() * TAU;
      const x1 = s.x + dcos(an) * spread, y1 = s.y + dsin(an) * spread;
      (b.rockets ??= []).push({ x1, y1, t: 0, T: R.flight, dm: s.dm, splash: R.splash, team: u.team, src: u.id, bab: 1 });
      ev.push({ k: "rkt", x0, y0, x1, y1, z0: R.z, T: R.flight, team: u.team, src: u.id });
      if (++s.n >= R.n) { u.sal = null; u.load = u.loadT = R.load; u.tg = undefined; } // empty: load, then look for the next target
    }
    return true;
  }
  if (u.load > 0) { u.load = Math.max(0, u.load - dt); return true; }
  return false;
}
/** The K2-Volga: with a target between `min` and `r` it stands and raises the missile; up and loaded it fires. True while it may not drive. */
/** The Vostok-7's rocket pods: a volley of `n` rockets `gap` apart every `cd` seconds while a target stands within range, left pod, right pod, left ... The rocket flies to where the target is
 * when it lands (`tg`), hits ground and air units in the splash (`all`). */
function podStep(b, u, d, e, dist, ev) {
  const P = d.pods, k = u.pk ?? (u.pk = { n: 0, at: 0, next: 0, i: 0, id: 0 });
  if (k.n === 0) {
    if (b.tick < k.next) return;
    k.n = P.n; k.i = 0; k.at = b.tick; k.id = e.id; k.next = b.tick + Math.round(P.cd * 60);
  }
  if (b.tick < k.at) return;
  const foe = k.id === e.id ? e : b.units.find((o) => o.id === k.id && !o.dead && o.hp > 0) ?? e;
  const a = u.a ?? (u.team === 1 ? PI : 0), off = (k.i % 2 ? -1 : 1) * P.side;
  const x0 = u.x + dcos(a) * P.out - dsin(a) * off, y0 = u.y + dsin(a) * P.out + dcos(a) * off, T = Math.max(0.2, len(foe.x - x0, foe.y - y0) / P.speed);
  (b.rockets ??= []).push({ x1: foe.x, y1: foe.y, tg: foe.id, t: 0, T, dm: P.d, splash: P.splash, inner: P.inner, edge: P.edge, all: 1, pod: 1, team: u.team, src: u.id });
  ev.push({ k: "rkt", x0, y0, x1: foe.x, y1: foe.y, z0: P.z, z1: UNITS[foe.t].air ? P.z : 6, flat: 1, pod: 1, T, team: u.team, src: u.id });
  u.rc = 1;
  k.i++; k.n--; k.at = b.tick + Math.round(P.gap * 60);
}
function scudStep(b, u, d, dt, ev) {
  const S = d.scud, e = u.gar === undefined ? target(b, u) : null, dist = e ? len(e.x - u.x, e.y - u.y) : 0;
  const nk = b.research?.[own(u)]?.warhead ? 1 : 0; // the research 'warhead': a nuclear head (the model shows it)
  if (u.nk !== nk) u.nk = nk;
  if (e && dist <= d.r && dist >= d.min) {
    u.er = Math.min(1, (u.er ?? 0) + dt / S.raise);
    if (u.er >= 1 && !(u.cd > 0)) {
      const a = u.a ?? (u.team === 1 ? PI : 0), x0 = u.x - dcos(a) * S.back, y0 = u.y - dsin(a) * S.back;
      u.cd = d.cd;
      (b.rockets ??= []).push({ x1: e.x, y1: e.y, t: 0, T: S.flight, dm: d.d, splash: S.splash, inner: S.inner, edge: S.edge, big: 1, nuke: nk, team: u.team, src: u.id });
      ev.push({ k: "rkt", x0, y0, x1: e.x, y1: e.y, z0: S.z, T: S.flight, big: 1, nuke: nk, team: u.team, src: u.id });
    }
    return true;
  }
  if (!(u.er > 0)) return false;
  u.er = Math.max(0, u.er - dt / S.raise);
  return true;
}
/** DARIA: with a target between `min` and `r` it stands, raises its canisters and fires one missile every `cd` seconds; each follows its target. Empty, it lies down and loads. True while it may not drive. */
function cruiseStep(b, u, d, dt, ev) {
  const M = d.cruise, lower = () => { u.er = Math.max(0, (u.er ?? 0) - dt / M.raise); };
  u.ms ??= M.n;
  if (u.load > 0) { u.load = Math.max(0, u.load - dt); lower(); if (!u.load) u.ms = M.n; return true; }
  const e = u.gar === undefined ? target(b, u) : null, dist = e ? len(e.x - u.x, e.y - u.y) : 0;
  if (e && dist <= d.r && dist >= d.min) {
    u.er = Math.min(1, (u.er ?? 0) + dt / M.raise);
    if (u.er >= 1 && !(u.cd > 0)) {
      const a = u.a ?? (u.team === 1 ? PI : 0), x0 = u.x - dcos(a) * M.back, y0 = u.y - dsin(a) * M.back, T = Math.max(0.2, dist / M.speed);
      u.cd = d.cd;
      (b.rockets ??= []).push({ x1: e.x, y1: e.y, tg: e.id, t: 0, T, dm: d.d, splash: M.splash, inner: M.inner, edge: M.edge, all: 1, cruise: 1, team: u.team, src: u.id });
      ev.push({ k: "rkt", x0, y0, x1: e.x, y1: e.y, z0: M.z, z1: UNITS[e.t].air ? UNITS.vos.pods.z : 6, T, cruise: 1, team: u.team, src: u.id });
      if (--u.ms <= 0) { u.load = u.loadT = M.load; u.tg = undefined; }
    }
    return true;
  }
  if (!(u.er > 0)) return false;
  lower();
  return true;
}
function moveRockets(b, dt, ev) {
  if (!b.rockets?.length) return;
  for (const s of b.rockets) {
    s.t += dt;
    if (s.t < s.T) continue;
    s.done = 1;
    if (s.tg !== undefined) { const f = b.units.find((o) => o.id === s.tg); if (f && !f.dead) { s.x1 = f.x; s.y1 = f.y; } } // a rocket of the Vostok-7 lands where its target is now
    ev.push({ k: "rkthit", x: s.x1, y: s.y1, r: s.splash, team: s.team, big: s.big, nuke: s.nuke, bab: s.bab, pod: s.pod, cruise: s.cruise });
    if (s.nuke) (b.fallout ??= []).push({ id: b.nid++, team: s.team, x: s.x1, y: s.y1, r: s.splash, tick: b.tick });
    cityBlast(b, s.x1, s.y1, s.splash, s.dm, ev);
    const hit = directHit(b, s.x1, s.y1, s.inner ?? 0, (o) => o.team !== s.team && (s.all || !UNITS[o.t].air));
    for (const o of b.units) {
      if (o.team === s.team || o.dead || o.home || (UNITS[o.t].air && !s.all) || UNITS[o.t].wire) continue;
      const gap = len(o.x - s.x1, o.y - s.y1) - UNITS[o.t].rad * 0.5;
      if (gap > s.splash) continue;
      damage(b, o, b.alt ? s.dm * splashOf(b, o, hit) : s.edge === undefined || gap <= s.inner ? s.dm : s.dm * (1 - ((1 - s.edge) * (gap - s.inner)) / (s.splash - s.inner)), s.src);
      o.lh = { x: s.x1, y: s.y1 };
      if (o.t === "sol" && o.hp <= 0) o.blown = { x: s.x1, y: s.y1 };
    }
  }
  b.rockets = b.rockets.filter((s) => !s.done);
}
function moveDrops(b, dt, ev) {
  if (!b.drops?.length) return;
  for (const s of b.drops) {
    s.t += dt;
    if (!s.out) {
      if (s.t < 0) continue;
      const p = b.units.find((o) => o.id === s.src);
      if (!p || p.dead || p.hp <= 0) { s.done = 1; continue; }
      s.out = 1;
      p.rc = 1;
      ev.push({ k: "bmbdrop", x: s.x0, y: s.y0, x1: s.x1, y1: s.y1, z0: BMB.h, T: BMB.fall, team: s.team, src: s.src });
    }
    if (s.t < s.T) continue;
    s.done = 1;
    ev.push({ k: "bmbhit", x: s.x1, y: s.y1, r1: BMB.splash * 0.6, r2: BMB.splash, team: s.team });
    cityBlast(b, s.x1, s.y1, BMB.splash, BMB.dmg, ev);
    const hit = directHit(b, s.x1, s.y1, 0, (o) => o.team !== s.team && !UNITS[o.t].air);
    for (const o of b.units) {
      if (o.team === s.team || o.dead || o.home || UNITS[o.t].air) continue;
      if (len(o.x - s.x1, o.y - s.y1) - UNITS[o.t].rad * 0.5 > BMB.splash) continue;
      damage(b, o, BMB.dmg * splashOf(b, o, hit, 1), "bomb" + s.team + ":" + s.src);
      o.lh = { x: s.x1, y: s.y1 };
      if (o.t === "sol" && o.hp <= 0) o.blown = { x: s.x1, y: s.y1 };
    }
  }
  b.drops = b.drops.filter((s) => !s.done);
}
/** The Narco pickup's attack run (Bene 18.12.2026, like the machete biker but at range and in all directions): with an enemy in sight it does not drift or brake, it speeds up so that the crew is at the
 *  target as fast as possible, drives past it with its line to one side, the passenger and the two gunners (narGuns) firing at everything in range as it goes. Past the target it swings round in a wide loop
 *  (`nrn` phase out) and starts the next run. Without an enemy it drives on like everyone (and takes houses). */
function narRun(b, u, e, d, dt, ev) {
  u.hd ??= u.a ?? (u.team === 0 ? 0 : PI);
  let k = u.nrn, want = u.hd, sp = u.bsp ?? d.s + MARCH_ADD;
  if (e) u.ga = datan2(e.y - u.y, e.x - u.x); else u.ga = undefined;
  if (e) { const sd = len(e.x - u.x, e.y - u.y); if (sd <= d.r && u.cd <= 0) fire(b, u, e, sd, ev); } // the passenger shoots on the run
  if (k && k.ph === "out") {
    k.t += dt;
    want = u.hd - 1; // always a bit further to the left: the turn rate makes the loop
    sp = Math.max(d.s, sp - NAR.accel * dt); // brakes into the loop: the turning circle shrinks with the speed
    if (k.t >= NAR.outT) { u.nrn = undefined; u.nre = b.tick; k = undefined; } // nre: when the loop ended (the next run is not cut short at once)
  } else if (e) {
    const dx = e.x - u.x, dy = e.y - u.y, dist = len(dx, dy) || 1, nx = -dy / dist, ny = dx / dist;
    const px = e.x - nx * NAR.pass - u.x, py = e.y - ny * NAR.pass - u.y; // aim point left of the target: it passes on the right (all three guns reach both sides)
    want = datan2(py, px);
    const top = d.s * NAR.gas;
    sp = u.bsp = Math.min(top, sp + NAR.accel * dt); // speeds up and keeps going
    const hx = dcos(u.hd), hy = dsin(u.hd), f = dx * hx + dy * hy;
    if (f < -20 && dist < NAR.past && b.tick - (u.nre ?? -1e9) > NAR.grace * 60) u.nrn = k = { ph: "out", t: 0, a0: u.hd }; // past it: the loop
  } else u.nrn = k = undefined;
  if (!k && !e) return false;
  if (b.city?.length && cityWay(b, u, townClass(u.t, u, b))?.inside) sp = Math.min(sp, d.s); // in the streets no full throttle: it keeps to the paths
  u.bsp = sp;
  want = bikeWay(b, u, want, sp, e ? Math.max(30, len(e.x - u.x, e.y - u.y) - 20) : 1e9);
  const v = detour(b, u, dcos(want) * sp, dsin(want) * sp);
  u.a = roll(u, v[0], v[1], dt, bikeRate(d, sp));
  return true;
}
/** Where the biker pushes away to after a kill: from every enemy his side sees that can still reach him (the deeper inside its range, the harder) and from the sides of the field.
 *  [x, y, hot]: the push, and whether anybody can still reach him. */
function bikeThreat(b, u) {
  let x = 0, y = 0, hot = false;
  for (const o of b.units) {
    if (o.team === u.team || o.dead || o.home || o.hid || o.away || o.hp <= 0) continue;
    const a = statsFor(b, o);
    if (!(a.d > 0 && a.r > 0) || a.foot || a.sting) continue; // unarmed, blades, and missiles for aircraft only
    const reach = a.r + BIKE.clear, dx = u.x - o.x, dy = u.y - o.y;
    if (dx > reach || dx < -reach || dy > reach || dy < -reach) continue;
    const l = len(dx, dy) || 1;
    if (l >= reach) continue;
    const w = (reach - l) / reach / l; hot = true; x += dx * w; y += dy * w;
  }
  const m = len(x, y); if (m > 1.5) { x *= 1.5 / m; y *= 1.5 / m; } // however many there are: the way he is going still counts
  if (u.y < BIKE.side) y += 2 * (1 - u.y / BIKE.side); else if (u.y > FH - BIKE.side) y -= 2 * (1 - (FH - u.y) / BIKE.side);
  return [x, y, hot];
}
/** The next man for a biker that has got away: the nearest enemy infantryman his side sees, also out of his own sight. */
function bikeNext(b, u) {
  let best = null, bd = BIKE.hunt;
  for (const o of b.units) {
    if (o.t !== "sol" || o.team === u.team || o.dead || o.home || o.hid || o.away || o.roof !== undefined || o.hp <= 0 || camoOf(b, o)) continue;
    const l = len(o.x - u.x, o.y - u.y); if (l < bd) { bd = l; best = o; }
  }
  return best;
}
/** Opening the throttle from `was` towards `top`: the acceleration builds up, holds at most BIKE.accel and dies down again as the top speed comes, so nothing jumps. */
function bikeGas(u, was, top, dt) {
  u.bac = Math.min(BIKE.accel, (u.bac ?? 0) + BIKE.jerk * dt, Math.max(BIKE.jerk * dt, Math.sqrt(2 * BIKE.jerk * (top - was))));
  return Math.min(top, was + u.bac * dt);
}
function bikeCharge(b, u, e, d, dt, ev) {
  u.hd ??= u.a ?? (u.team === 0 ? 0 : PI);
  let k = u.bk;
  let want = u.hd, sp = d.s;
  if (k && k.ph === "back") { // on the way back: the man he has in mind counts although he does not see him (a house in the line); the run-up and the swing are the usual ones
    k.t += dt;
    if (k.tg.dead || k.tg.home || k.tg.hid || k.t >= BIKE.backMax) u.bk = k = undefined; else e ??= k.tg;
  }
  if (k && k.ph === "out") {
    k.t += dt;
    want = k.a0 - BIKE.bank * Math.min(1, k.t / 0.5); // banks left, away from the blade side
    sp = d.s * (1 + (BIKE.gas - 1) * Math.max(0, 1 - k.t / BIKE.ease)); // the throttle comes back (brakes sooner than before: at 3 x speed the turning circle is wide, the biker must slow down to come back round)
    u.bsp = sp; u.bac = 0;
    if (k.t >= BIKE.outT) { const next = k.hunt && u.tac !== 1 ? bikeNext(b, u) : null; u.bk = next ? { ph: "back", t: 0, tg: next } : undefined; }
  } else if (k && k.ph === "flee") {
    k.t += dt;
    const [ax, ay, hot] = bikeThreat(b, u);
    want = datan2(dsin(u.hd) + ay, dcos(u.hd) + ax); // on the way he is going, bent away from whoever can reach him
    sp = u.bsp = bikeGas(u, u.bsp ?? d.s, d.s * BIKE.gas, dt);
    const room = u.team === 0 ? b.w - u.x : u.x, onward = dcos(u.hd) * (u.team === 0 ? 1 : -1) > 0; // never over the enemy's last line at this pace (it would use him up): there he brakes into the bank at once
    if (k.t >= BIKE.fleeMax || (k.t >= BIKE.fleeMin && !hot) || (room < BIKE.endRoom && onward)) u.bk = { ph: "out", t: 0, a0: u.hd, hunt: 1 };
  } else {
    if (e) {
      const dx = e.x - u.x, dy = e.y - u.y, dist = len(dx, dy) || 1, nx = -dy / dist, ny = dx / dist; // n: to the right of the line to the target
      const px = e.x - nx * BIKE.pass - u.x, py = e.y - ny * BIKE.pass - u.y; // the aim point lies to the left of the target, so the target ends up on the right
      want = datan2(py, px);
      const lined = dcos(want) * dcos(u.hd) + dsin(want) * dsin(u.hd) > BIKE.lined, top = d.s * (lined ? BIKE.gas : 1.3), was = u.bsp ?? d.s + MARCH_ADD;
      if (was < top) sp = u.bsp = bikeGas(u, was, top, dt); else { u.bac = 0; sp = u.bsp = Math.max(top, was - BIKE.brake * dt); } // an enemy in sight and lined up: full throttle; it brakes into a turn
      const hx = dcos(u.hd), hy = dsin(u.hd), f = dx * hx + dy * hy, r = -dx * hy + dy * hx; // target ahead (f) and to the right (r) of the bike
      if (!k || k.ph === "back") {
        if (dist < 130 && f <= BIKE.hitF + sp * BIKE.tHit && f > -20 && Math.abs(r - BIKE.pass) < 24) { u.bk = k = { ph: "swing", t: 0, tg: e.id, hit: 0 }; ev.push({ k: "swish", x: u.x, y: u.y, T: BIKE.tHit, team: u.team, src: u.id }); } // the blade goes back: heard before it arrives
        else if (f < -30 && dist < 120) u.bk = { ph: "out", t: 0, a0: u.hd }; // went past without a swing: round again
      }
      if (k && k.ph === "swing" && !k.hit && k.t + dt >= BIKE.tHit && e.id === k.tg) {
        k.hit = 1;
        if (e.hp > 0 && Math.abs(f - BIKE.hitF) <= BIKE.dF && Math.abs(r - BIKE.pass) <= BIKE.dR) {
          damage(b, e, d.d, u.id);
          if (e.hp <= 0) k.kill = 1;
          e.lh = { x: u.x, y: u.y, by: "bik" }; // `by`: the client names the killer from this (the biker has moved on by the time the death is drawn)
          ev.push({ k: "chop", x: u.x, y: u.y, x2: e.x, y2: e.y, team: u.team, src: u.id, tg: e.id });
        }
      }
    }
    if (k && k.ph === "swing") {
      k.t += dt;
      if (k.t >= BIKE.tSwing) u.bk = k.kill ? { ph: "flee", t: 0 } : { ph: "out", t: 0, a0: u.hd };
    }
  }
  // a house between him and the man: along the paths of the town, not at the wall
  if (e && b.city && (!u.bk || (u.bk.ph !== "swing" && u.bk.ph !== "flee")) && !(u.bk?.ph === "back" && (e.x - u.x) * (u.team === 0 ? 1 : -1) < 0) /* the town's paths lead forward, not back */ && cityBlocked(b.city, u.x, u.y, e.x, e.y, hbOf(u) + 3)) {
    const way = cityWay(b, u, townClass(u.t, u, b));
    if (way?.inside && u.bk?.ph !== "out") want = datan2(way.y - u.y, way.x - u.x);
  }
  // round the palms and the rest; in the swing only what is right in front of the wheel counts, so that the blow stays true
  want = bikeWay(b, u, want, sp, u.bk?.ph === "swing" ? 40 : e && u.bk?.ph !== "out" && u.bk?.ph !== "flee" ? Math.max(30, len(e.x - u.x, e.y - u.y) - 20) : 1e9);
  if (u.av && u.bk?.ph !== "flee") { sp = bikeSwing(u, sp); u.bsp = sp; } // only the strike manoeuvre (swing out, come back for the next strike) still slows down in a swerve
  const v = detour(b, u, dcos(want) * sp, dsin(want) * sp); // houses and walls: round them
  u.a = roll(u, v[0], v[1], dt, u.av ? BIKE.turn : bikeRate(d, sp));
  return true;
}

// nobody snaps round: the heading swings towards the wanted direction at a limited rate (radians per second)
const TURN_MAN = 3.5, TURN_MACHINE = 2.2;
function turn(u, want, dt, rate) {
  u.hd ??= u.a ?? want;
  let df = want - u.hd;
  while (df > PI) df -= 2 * PI;
  while (df < -PI) df += 2 * PI;
  const m = (rate ?? (u.t === "bmb" ? UNITS.bmb.s / BMB.R : u.t === "sol" ? TURN_MAN : u.t === "mas" ? MAS.drive : u.t === "bik" ? u.av ? BIKE.turn : bikeRate(UNITS.bik, Math.max(len(u.vx ?? 0, u.vy ?? 0), UNITS.bik.s)) : TURN_MACHINE)) * dt; // the biker: the faster he rides, the wider his circle
  u.hd = Math.abs(df) <= m ? want : u.hd + (df > 0 ? m : -m);
  return u.hd;
}
// moves a unit on towards the wanted velocity, turning into it little by little
/** Aircraft in the air this tick (set by stepBattle). */
let AIRS = [];
/** Air traffic (Bene 18.12.2026): aircraft see each other early and dodge in time, without a collision. Looks `AIR_AVOID.look` seconds ahead at every other aircraft in the air
 *  (also a friendly one) on the course it flies now; when the two would pass closer than `gap` it turns the wanted course away from it, the stronger the closer the pass and the
 *  sooner it comes. The rule of the road: with the other on the left it turns right, on the right it turns left, dead ahead both turn right, so the two turn apart. A bomber has
 *  a wide turning circle: its `look` and `gap` are bigger. Plain integer-free maths from the state (heading, nominal speed), so every machine gets the same. */
export const AIR_AVOID = { look: 6, gap: 70, gapBomber: 190, lookBomber: 9, maxTurn: 1.3 };
/** Not on the ground, not rolling out or landing on a place of the airfield. */
const inAir = (u) => u.alt !== 0 && u.pad === undefined && !(u.bm && (u.bm.ph === "load" || u.bm.ph === "up"));
function airAvoid(u, vx, vy) {
  const sp = len(vx, vy);
  if (sp < 1 || AIRS.length < 2 || !inAir(u)) return [vx, vy];
  const bm = !!UNITS[u.t].bomber, look = bm ? AIR_AVOID.lookBomber : AIR_AVOID.look;
  let worst = 0, side = 0, wt = 0;
  for (const o of AIRS) {
    if (o === u || !inAir(o)) continue;
    const od = UNITS[o.t], ob = !!od.bomber, ox = o.x - u.x, oy = o.y - u.y;
    const far = (sp + od.s) * Math.max(look, ob ? AIR_AVOID.lookBomber : 0) + 400;
    if (ox > far || ox < -far || oy > far || oy < -far) continue;
    const h = o.hd ?? o.a ?? 0, ovx = dcos(h) * od.s, ovy = dsin(h) * od.s, rx = ovx - vx, ry = ovy - vy, r2 = rx * rx + ry * ry;
    const gap = (bm || ob ? AIR_AVOID.gapBomber : AIR_AVOID.gap) + ((UNITS[u.t].rad ?? 7) + (od.rad ?? 7)) * 1.5;
    let t = r2 > 1e-6 ? -(ox * rx + oy * ry) / r2 : 0;
    t = Math.max(0, Math.min(look, t));
    const mx = ox + rx * t, my = oy + ry * t, miss = len(mx, my);
    if (miss >= gap) continue;
    const urg = (1 - miss / gap) * (1.2 - t / look); // closer pass and nearer in time: stronger
    if (urg > worst) { worst = urg; wt = t; side = vx * oy - vy * ox; } // cross > 0: the other is on the left
  }
  if (worst <= 0) return [vx, vy];
  const ang = Math.min(AIR_AVOID.maxTurn, 0.5 + worst * 1.2) * (side > 0 ? -1 : 1), c = dcos(ang), s = dsin(ang);
  return [vx * c - vy * s, vx * s + vy * c];
}
function roll(u, vx, vy, dt, rate) {
  if (AIRS.length > 1 && UNITS[u.t].air) [vx, vy] = airAvoid(u, vx, vy);
  const h = turn(u, datan2(vy, vx), dt, rate), sp = len(vx, vy);
  u.vx = dcos(h) * sp;
  u.vy = dsin(h) * sp;
  u.x += u.vx * dt;
  u.y += u.vy * dt;
  return h;
}

// ---- a man behind a sandbag or HESCO block (wall.js) ----
let walls = null; // the blocks of this tick, only when somebody is told to man one
/** He walks to his place, fires at what comes into range on the way, kneels down and stays: no march, no flight, no camp. false: his block is gone, he goes on as usual. */
function wallHold(b, u, d, jam, dt, ev) {
  const w = walls?.byId.get(u.cov);
  if (!w) { leaveWall(u); return false; }
  const s = wallSlot(w, walls), dx = s.x - u.x, dy = s.y - u.y, l = len(dx, dy), e = target(b, u), dist = e ? len(e.x - u.x, e.y - u.y) : Infinity;
  const shoot = () => shootNear(b, u, d, e, dist, jam, ev);
  if (!u.ic && l > 40) {
    const wall = notStraight(b, u, s) ? cityTo(b, u, townClass(u.t, u, b), s.x, s.y) : null, go = wall && !wall.hold ? wall : s;
    const gx = go.x - u.x, gy = go.y - u.y, gl = len(gx, gy) || 1, sp = d.s + MARCH_ADD * (jam ? EMP.slow : 1);
    u.a = walkOn(b, u, (gx / gl) * sp, (gy / gl) * sp, w, dt);
    shoot();
    return true;
  }
  const step = Math.min(l, d.s * dt);
  if (l > 0) { u.x += (dx / l) * step; u.y += (dy / l) * step; }
  if (!u.ic) {
    u.vx = l ? (dx / l) * d.s : 0; u.vy = l ? (dy / l) * d.s : 0;
    if (l - step <= 1) { u.ic = 1; u.cs = 1; u.wk = null; }
  }
  swingShoot(b, u, d, e, dist, u.team === 0 ? 0 : PI, jam, dt, ev);
  return true;
}
const shootNear = (b, u, d, e, dist, jam, ev) => { if (dist <= d.r && u.cd <= 0 && !(jam && (d.sting || d.jav))) fire(b, u, e, dist, ev); };
/** A kneeling man swings round to e (nobody: back to the angle `rest`) and fires once he looks at it. */
function swingShoot(b, u, d, e, dist, rest, jam, dt, ev) {
  const want = e ? datan2(e.y - u.y, e.x - u.x) : rest;
  u.a = turn(u, want, dt, e ? WALL.turn : WALL.idle);
  let off = Math.abs(want - u.a) % (2 * PI);
  if (off > PI) off = 2 * PI - off;
  if (e && off < 0.25) shootNear(b, u, d, e, dist, jam, ev);
}

// ---- the strategies defensive stance and retreat (new "Classic", Bene 28.12.2026; docs/features/strategien-716.md) ----
/** Defensive stance: he kneels where he is, aims the way he was heading (u.gd) and fires at what comes into range; he never moves and a hit does not end it. */
function guardStep(b, u, d, jam, dt, ev) {
  u.gd ??= u.a ?? (u.team === 0 ? 0 : PI);
  const q = target(b, u), dist = q ? len(q.x - u.x, q.y - u.y) : Infinity;
  swingShoot(b, u, d, dist <= d.r ? q : null, dist, u.gd, jam, dt, ev);
}
/** One step towards the own end, round the houses. */
function homeStep(b, u, sp, spTown, dt) {
  const dir = u.team === 0 ? -1 : 1, front = u.team === 0 ? 0 : PI;
  if (((u.team === 0 ? HOME_LINE : b.w - HOME_LINE) - u.x) * dir <= 0) { u.a = turn(u, front, dt); return; }
  const q = { x: u.x, y: u.y, t: u.t, id: u.id, team: 1 - u.team }, way = UNITS[u.t].air ? null : cityWay(b, q, townClass(u.t, u, b)); // the way of the other side leads to the own end
  if (q.cwt) u.cwt = q.cwt;
  let wx = dir, wy = 0;
  if (way?.inside) { const dx = way.x - u.x, dy = way.y - u.y, l = len(dx, dy) || 1; wx = dx / l; wy = dy / l; if (!way.open) sp = spTown; }
  unwedge(b, u, sp * 1.6);
  u.a = walkOn(b, u, wx * sp, wy * sp, null, dt);
}
/** What a charge or a drive-by leaves behind is dropped. */
const dropRuns = (u) => { if (u.bk) u.bk = undefined; if (u.nrn) u.nrn = undefined; };
const townAdd = (u) => (u.t === "sol" ? MARCH_ADD_TOWN_SOL : MARCH_ADD_TOWN); // the marching bonus inside the town
/** Retreat: it turns round and runs to the own end at marching speed; nothing on it fires until the player gives another strategy. */
function fleeStep(b, u, d, dry, jam, dt) {
  dropRuns(u);
  u.tg = null;
  if (u.na) u.na = [undefined, undefined];
  if (u.sal) { u.sal = null; u.load = u.loadT = d.rockets.load; } // a salvo that has begun is over
  if (u.load > 0) { u.load = Math.max(0, u.load - dt); if (!u.load && d.cruise) u.ms = d.cruise.n; }
  if (u.er > 0) u.er = Math.max(0, u.er - dt / (d.scud ?? d.cruise).raise);
  const add = jam ? EMP.slow : 1, fast = (d.s + MARCH_ADD * add) * roadPace(b, u);
  if (u.v !== undefined) drive(u, null, 0, dry, d, fast, dt);
  else if (d.pass && u.ga !== undefined) u.ga = undefined;
  if (!dry) homeStep(b, u, u.v ?? fast, Math.min(u.v ?? fast, d.s + townAdd(u) * add), dt);
}

// ---- rally camp (docs/packages/sammellager.md): own units that come within the camp's range gather round it in a formation and hold the position ----
export const CAMP = { leash: 650 }; // a sortie goes no further from the camp than this, then the unit returns to its place
const CAMP_ARRIVE = { sol: 30, air: 45, mas: 60, veh: 40 }; // a unit that comes this near its place stands there (a vehicle with a turning circle cannot hit a point)
let CAMPS = null; // id -> camp of this step (not part of the state)
let TAKENM = null; // town camp -> the covers in use this step (campPlan), for a man who changes his cover
let SETTLED = []; // the vehicles of the camps that stand on their places: the others walk round them
let CAMPBODY = []; // the camps themselves: everybody walks round those
const campMember = (u) => !u.dead && !u.home && !u.empty && !u.flee && !u.cons && u.hp > 0 && !leaving(u) && !UNITS[u.t].bld && !UNITS[u.t].immobile && !UNITS[u.t].support && !WEAPONS[u.w]?.boss && u.esc === undefined && u.cov === undefined && !u.tac; // (a unit with a tactic mode never joins a camp)
const inTown = (b, x) => { if (!b.city?.length) return false; const t = cityBox(b.city); return x > t.x0 - 40 && x < t.x1 + 40; }; // the town band across the whole field
function campFree(b, p) { // a place must lie on open ground: on the field, outside the town band and clear of houses
  if (p.x < 60 || p.x > (b.w ?? W) - 60 || p.y < 60 || p.y > (b.ch ?? H) - 60 || inTown(b, p.x)) return false;
  return !(b.city && cityHit(b.city, p.x, p.y, 50));
}
/** A camp in the town: a man (or machine) in its range takes cover instead of a row place: the free corner of a house that he can walk to in a straight line,
 *  within the range, spaced from the others; corners on the side facing his own base come first (the house stands between him and the enemy, he holds the angle
 *  along the street). { x, y } or null. */
const SPOT8 = [[1, 0], [0.7071, 0.7071], [0, 1], [-0.7071, 0.7071], [-1, 0], [-0.7071, -0.7071], [0, -1], [0.7071, -0.7071]]; // no sin/cos in the sim
function townSpot(b, c, u, taken) {
  const sol = u.t === "sol", pad = sol ? 22 : 56, R = UNITS[c.t].r * 0.9, dir = u.team === 0 ? 1 : -1, gap = sol ? 60 : 110;
  // candidates: the four corners of every house in range and (for men) the middle of each wall: more spots to spread over, and a man who enters at the edge of the range
  // still finds cover a good walk away instead of stopping where he stands (Ben 17.12.2026: units stopped too soon when they ran into the range)
  const reach = sol ? 520 : 340;
  const okAt = (x, y, needLine) => len(x - c.x, y - c.y) <= R && x >= 60 && x <= (b.w ?? W) - 60 && y >= 60 && y <= (b.ch ?? H) - 60 && !cityHit(b.city, x, y, pad - 2) && !taken.some((t) => len(t.x - x, t.y - y) < gap) && !(needLine && cityBlocked(b.city, u.x, u.y, x, y, 12));
  const search = (needLine) => {
    let best = null, bs = Infinity;
    for (const h of b.city) {
      if (h.dead || h.low || Math.abs(h.x - c.x) > R + h.hw || Math.abs(h.y - c.y) > R + h.hh) continue;
      const cand = [];
      const w = (h.cs === undefined ? h.hw : h.ow) + pad, t = (h.cs === undefined ? h.hh : h.oh) + pad; // the corners and sides of the house itself, also when it is turned
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) cand.push([...toField(h, sx * w, sy * t), sx, sy]);
      if (sol) for (const sg of [-1, 1]) { cand.push([...toField(h, sg * w, 0), sg, 0], [...toField(h, 0, sg * t), 0, sg]); }
      for (const [x, y, sx, sy] of cand) {
        const d = len(x - u.x, y - u.y);
        if (d > reach || !okAt(x, y, needLine)) continue;
        const score = d + (sx === -dir ? 0 : 140) + (((u.id * 7 + sx * 3 + sy * 5) & 15) + 16) % 16 * 3; // his own taste, the same everywhere
        if (score < bs) { bs = score; best = { x, y }; }
      }
    }
    return best;
  };
  let best = search(true) || search(false); // the walk round the houses is the unit's own (detour), so a spot behind a wall will do too
  if (best) return best;
  if (len(u.x - c.x, u.y - c.y) < 160 && !cityHit(b.city, u.x, u.y, pad) && !taken.some((t) => len(t.x - u.x, t.y - u.y) < gap)) return { x: u.x, y: u.y }; // deep inside already: he holds
  for (let k = 0; k < 24; k++) { // no cover at all: a spread-out spot inside the range, a walk in from where he came (his own direction and distance)
    const d = SPOT8[(u.id + k) & 7], rr = 150 + (((u.id >> 1) + (k >> 3)) % 4) * 90, x = c.x + d[0] * rr, y = c.y + d[1] * rr;
    if (okAt(x, y, false)) return { x, y };
  }
  return null;
}
function campLeave(u) { u.cs = 0; u.cp = undefined; u.sk = undefined; u.sx = undefined; u.sy = undefined; u.ar = 0; u.rtn = 0; u.cw = undefined; u.sd = 0; }
/** Once per step: who belongs to which camp. Own units inside a finished camp's range (and out of the town) join the nearest one and are given a fixed place;
 *  a fallen camp releases them. */
function campPlan(b) {
  const camps = b.units.filter((u) => UNITS[u.t].camp && !u.dead && !u.cons && u.hp > 0);
  CAMPS = null; SETTLED = []; CAMPBODY = [];
  if (!camps.length) { for (const u of b.units) if (u.cp !== undefined) campLeave(u); return; }
  CAMPS = new Map(camps.map((c) => [c.id, c])); CAMPBODY = camps; const TAKEN = new Map(); TAKENM = TAKEN; // town camp -> the covers in use
  const used = new Map(camps.map((c) => [c.id, new Map()])); // camp -> role -> Set of place numbers in use
  const fresh = [];
  for (const u of b.units) {
    if (u.cp !== undefined && !CAMPS.has(u.cp)) campLeave(u); // its camp has fallen: on to the enemy
    if (u.cp !== undefined && !campMember(u)) { campLeave(u); continue; }
    if (u.cp !== undefined && u.sk === -1) { (TAKEN.get(u.cp) ?? TAKEN.set(u.cp, []).get(u.cp)).push({ x: u.sx, y: u.sy }); continue; } // a man in cover in the town
    if (u.cp !== undefined) { const m = used.get(u.cp), r = campRole(u); (m.get(r) ?? m.set(r, new Set()).get(r)).add(u.sk); if (u.ar && u.t !== "sol" && !UNITS[u.t].air) SETTLED.push(u); continue; }
    if (!campMember(u)) continue;
    const tu = inTown(b, u.x); // a town camp takes the men in the town, a camp outside those outside it
    let best = null, bd = Infinity;
    for (const c of camps) { if (c.team !== u.team || u.cpOff === c.id || inTown(b, c.x) !== tu || (tu && UNITS[u.t].air)) continue; const dd = len(c.x - u.x, c.y - u.y); if (dd <= UNITS[c.t].r && dd < bd) { bd = dd; best = c; } }
    if (best) fresh.push([u, best]);
  }
  for (const [u, c] of fresh) {
    if (inTown(b, c.x)) { // in the town: cover behind a house corner
      const taken = TAKEN.get(c.id) ?? TAKEN.set(c.id, []).get(c.id), p = townSpot(b, c, u, taken);
      if (p) { taken.push(p); u.cp = c.id; u.sk = -1; u.sx = p.x; u.sy = p.y; u.ar = 0; u.rtn = 0; }
      continue;
    }
    // newcomers in the order of their ids: the smallest free place of their role that lies on open ground
    const role = campRole(u), m = used.get(c.id), set = m.get(role) ?? m.set(role, new Set()).get(role);
    for (let k = 0; k < campCap(role); k++) {
      if (set.has(k)) continue;
      const p = campSlot(c, role, k);
      if (!p || !campFree(b, p)) continue;
      set.add(k); u.cp = c.id; u.sk = k; u.sx = p.x; u.sy = p.y; u.ar = 0; u.rtn = 0;
      break;
    }
  }
}
/** A unit of a camp: fights as usual while an enemy is within reach of a sortie, otherwise it walks to its place and stands there facing the enemy. True = handled. */
function campHold(b, u, d, e, fast, stuck, dt) {
  const camp = CAMPS?.get(u.cp);
  if (!camp || u.sx === undefined) return false;
  if (inTown(b, u.x) && !inTown(b, camp.x)) { u.cpOff = camp.id; campLeave(u); return false; } // it went into the town (a sortie): no way back through the streets, it marches on as usual
  const ed = e ? len(e.x - u.x, e.y - u.y) : Infinity, away = len(u.x - camp.x, u.y - camp.y);
  if (!u.rtn && away > CAMP.leash) u.rtn = 1;
  if (!u.rtn && e && ed <= d.r + MARCH_GAP) { u.ar = 0; u.cs = 0; u.cw = undefined; return false; } // a sortie: the normal fight, in range it fires, beyond it it closes in
  if (stuck) return true; // no oil: it stands
  const dx = u.sx - u.x, dy = u.sy - u.y, l = len(dx, dy);
  // arrival radius: a vehicle drives a circle of about speed / turn rate (2.2 rad/s) round a point it cannot turn into, so it must be allowed to stop outside that
  const R = u.t === "sol" ? CAMP_ARRIVE.sol : d.air ? CAMP_ARRIVE.air : u.t === "mas" || u.t === "lob" ? CAMP_ARRIVE.mas : Math.max(CAMP_ARRIVE.veh, d.s / 2.2 + 8);
  if (l <= R || (u.ar === 1 && l <= R * 1.6) || (u.ar === 2 && l <= 200)) { // on its place (a push from a neighbour does not send it off again)
    if (l <= R) u.ar = 1; // else it keeps what it had: 1 = on the place, 2 = as near as the crowd lets it come
    u.rtn = 0; u.cw = undefined;
    if (u.t === "sol") campIdle(b, u, camp, dt);
    else u.a = turn(u, datan2(0, u.team === 0 ? 1 : -1), dt);
    return true;
  }
  u.ar = 0; u.cs = 0;
  // watchdog: near its place but not getting any nearer for 1.5 s (the neighbours stand in the way): this is where it stands now (otherwise the unstick of the sim sends it off for good)
  u.cw ??= { x: u.x, y: u.y, t: b.tick };
  if (b.tick - u.cw.t >= 90) {
    if (l < 170 && len(u.x - u.cw.x, u.y - u.cw.y) < 12) { u.ar = 2; u.rtn = 0; u.cw = undefined; return true; }
    u.cw.x = u.x; u.cw.y = u.y; u.cw.t = b.tick;
  }
  // far away at full march speed, the last stretch at the unit's own pace: a vehicle that comes in fast circles its place instead of stopping on it
  const sp = d.air ? (l > 250 ? fast : d.s) : l > 300 ? fast : d.s;
  // straight to its place, round houses and walls (detour) but not round the vehicles that stand in the formation (steer): a row of them made a unit swing
  // from side to side for ever; the push-apart of separate() lets it through
  let wx = dx / l, wy = dy / l;
  if (!d.air) { // it walks round the camp, and a vehicle also round a vehicle that stands in its way (the side is chosen once and kept for 1.5 s, so it does not swing from side to side)
    let hit = null, ahead = Math.min(l, 260), lat0 = 0;
    for (const f of u.t === "sol" ? CAMPBODY : [...CAMPBODY, ...SETTLED]) {
      if (f === u) continue;
      const fx = f.x - u.x, fy = f.y - u.y, along = fx * wx + fy * wy, lat = -fx * wy + fy * wx;
      if (along > 0 && along < ahead && Math.abs(lat) < hbOf(u) + hbOf(f) + 30) { hit = f; ahead = along; lat0 = lat; }
    }
    if (hit) {
      if (!u.sd || b.tick > u.sdt) u.sd = lat0 > 0 ? -1 : lat0 < 0 ? 1 : u.id % 2 ? 1 : -1;
      u.sdt = b.tick + 90;
      const nx = wx - wy * u.sd * 1.3, ny = wy + wx * u.sd * 1.3, nl = len(nx, ny);
      wx = nx / nl; wy = ny / nl;
    } else if (u.sd && b.tick > u.sdt) u.sd = 0;
  }
  u.a = roll(u, ...detour(b, u, wx * sp, wy * sp), dt);
  return true;
}

const ih = (a, c) => { let h = (Math.imul(a + 1, 73856093) ^ Math.imul(c + 7, 19349663)) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; return ((h ^ (h >>> 13)) >>> 0) / 4294967296; }; // 0..1, integer maths only
/** A man on his place in a camp is never stiff (Ben 17.12.2026). Time is cut into slots of 4 to 8 s (his own length and offset, so the camp never moves in step); in each slot
 *  he does one of five things: keeps watch over a sector of his own (the body turns, the flanks look outwards, in the town each man covers his corner), scans (the head
 *  runs through a few glances, as when clearing a corner: u.pz / lookRound, and it clears the ground, see GAZE), kneels (u.cs, drawn as the crouch), changes his place
 *  (a step of 46 to the side or forwards outside; in the town the next house corner) or just stands. Drawing aside (u.cs, u.lk) only the facing and the place
 *  are of the sim; no random numbers, only ids and the tick. */
function campIdle(b, u, camp, dt) {
  const L = 240 + Math.floor(ih(u.id, 1) * 240), t = b.tick + Math.floor(ih(u.id, 2) * L), n = Math.floor(t / L), ph = (t - n * L) / L, r = ih(u.id, n + 10);
  const kind = r < 0.3 ? 0 : r < 0.55 ? 1 : r < 0.72 ? 2 : r < 0.9 ? 3 : 4; // watch, scan, kneel, change place, stand
  const dir = u.team === 0 ? 1 : -1, town = u.sk === -1;
  const flank = town ? (((u.id * 7) % 9) - 4) * 0.1 : Math.max(-1, Math.min(1, (u.sy - camp.y) / 300)) * 0.5; // on the flanks the men look outwards
  const watch = kind === 0 || kind === 2 ? (ih(u.id, n + 20) * 2 - 1) * (town ? 1.1 : 0.8) : 0;
  u.a = turn(u, (u.team === 0 ? 0 : PI) + dir * flank + watch, dt, 1.8);
  u.cs = kind === 2 && ph > 0.08 && ph < 0.92 ? 1 : 0;
  const z = (u.pz ??= { until: -1, cyc: -1, n: 1, a0: 0, t0: 0, dur: 1, keys: [], snap: 0.4, creep: 0.05 });
  if (kind === 1 && ph < 0.4 && z.cyc !== n && b.tick >= z.until) { // a scan: three or four quick glances, left and right
    z.cyc = n;
    const g = 3 + Math.floor(ih(u.id, n + 40) * 2), side = ih(u.id, n + 50) < 0.5 ? -1 : 1;
    z.keys = []; for (let i = 0; i < g; i++) z.keys.push((i % 2 ? -side : side) * (0.5 + ih(u.id, n + 60 + i) * 0.6));
    z.dur = 100 + Math.floor(ih(u.id, n + 70) * 80); z.t0 = b.tick; z.until = b.tick + z.dur; z.snap = 0.3;
  }
  if (b.tick < z.until) lookRound(b, u);
  if (kind === 3 && ph < 0.06 && u.ci !== n) { // change the place
    u.ci = n;
    if (town) {
      const p = TAKENM && townSpot(b, camp, u, TAKENM.get(camp.id) ?? []);
      if (p && len(p.x - u.sx, p.y - u.sy) > 30) { u.sx = p.x; u.sy = p.y; u.ar = 0; u.cs = 0; }
    } else {
      u.hx ??= u.sx; u.hy ??= u.sy;
      const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]], s0 = Math.floor(ih(u.id, n + 30) * 4);
      for (let k = 0; k < 4; k++) {
        const d = dirs[(s0 + k) & 3], x = u.sx + d[0] * 46, y = u.sy + d[1] * 46;
        if (len(x - u.hx, y - u.hy) > 70 || !campFree(b, { x, y }) || len(x - camp.x, y - camp.y) > 480) continue;
        if (b.units.some((m) => m !== u && m.cp === u.cp && m.sx !== undefined && len(m.sx - x, m.sy - y) < 54)) continue;
        u.sx = x; u.sy = y; u.ar = 0; u.cs = 0; break;
      }
    }
  }
}

/** The ambulance and the radar truck (`support`): they drive to the middle of the own fighting ground units near them (all of them when none is near), a little behind it,
 *  and stand there. Never fight, never take the last line. */
function supportStep(b, u, d, fast, dt) {
  const dir = u.team === 0 ? 1 : -1, spw = d.back;
  if (u.stn) return; // the spawn truck is set up (spawn-truck.js): it stands
  let sx = 0, sy = 0, n = 0, ax = 0, ay = 0, an = 0;
  for (const f of b.units) {
    if (f === u || f.team !== u.team || f.dead || f.home || f.hp <= 0 || f.empty || f.cons > 0) continue;
    const fd = UNITS[f.t];
    if (fd.air || fd.bld || fd.immobile || fd.support || f.t === "bik") continue;
    if (spw && ((dir > 0 ? f.x : b.w - f.x) < 800 || f.esc !== undefined || f.gar !== undefined || f.roof !== undefined || WEAPONS[f.w]?.boss)) continue; // the spawn truck follows who has marched out, not the boss, his guards or a garrison
    ax += f.x; ay += f.y; an++;
    if (!spw && Math.abs(f.x - u.x) < 1300 && Math.abs(f.y - u.y) < 1300) { sx += f.x; sy += f.y; n++; }
  }
  if (!an) return;
  let rx = (n ? sx / n : ax / an) - dir * (spw ?? 110); // the spawn truck keeps well behind the fight
  if (spw && (rx - b.w / 2 + dir * 100) * dir > 0) rx = b.w / 2 - dir * 100; // and on the own half
  const ry = n ? sy / n : ay / an;
  // the goal follows the army slowly (a low-pass), so that it does not jump when single units come and go; and a stop has a wide gap before it drives again
  if (u.sgx === undefined) { u.sgx = rx; u.sgy = ry; } else { const k = Math.min(1, 0.5 * dt); u.sgx += (rx - u.sgx) * k; u.sgy += (ry - u.sgy) * k; }
  const gx = u.sgx, gy = u.sgy, dx = gx - u.x, dy = gy - u.y, l = len(dx, dy);
  if (l < 240) u.park = 1; else if (l > 520) u.park = 0;
  if (u.park) { u.a = turn(u, datan2(0, dir), dt); return; } // there: stands, facing the enemy
  let wx = dx / l, wy = dy / l;
  if (b.city?.length && cityBlocked(b.city, u.x, u.y, gx, gy, hbOf(u) + 3)) { // in the town: the street, not the straight line (the way leads towards the enemy end)
    const behind = (gx - u.x) * dir < 0;
    if (behind && l <= 300) { u.a = turn(u, datan2(0, dir), dt); return; } // the army is close behind: it waits for it, facing the enemy
    // the streets of the field only lead towards the enemy: when the army is further behind, it takes the way of the other side (towards its own end) instead of standing for ever (docs/packages/vehicle-lookahead.md)
    const t = cityWay(b, behind ? { x: u.x, y: u.y, t: u.t, team: 1 - u.team } : u, townClass(u.t, u, b));
    if (t?.inside) { const tx = t.x - u.x, ty = t.y - u.y, tl = len(tx, ty) || 1; wx = tx / tl; wy = ty / tl; }
  }
  const sp = l > 400 ? fast : d.s;
  u.a = walkOn(b, u, wx * sp, wy * sp, null, dt);
}

/** May the ambulance m heal u? Vehicles, aircraft and emplacements too; not itself, not what is still being built or in the base. */
const healable = (m, u, reach) => u && u !== m && !u.hq && u.team === m.team && !u.dead && !u.home && u.hp > 0 && u.hp < u.mh && !(u.cons > 0) && !u.empty && len(u.x - m.x, u.y - m.y) <= reach;
/** The ambulance heals up to `targets` wounded own units at once, `heal` HP per second each (Bene 01.01.2027, new Classic; the older modes still heal everybody in range).
 *  It stays with a unit until that is whole or out of range (`u.hl` = their ids, the client draws the beams from it), then takes the next: first who stands before it, there the worst wounded.
 *  Never stacked: what one ambulance heals the others leave alone (`u.hlt` marks the tick). */
function healStep(b, dt) {
  for (const u of b.units) { // Kampfsanitäter: infantry that has not been hit for 5 s regenerates 3 HP/s
    if (u.t !== "sol" || u.dead || u.home || u.hp >= u.mh || u.hp <= 0 || !b.research?.[own(u)]?.sanis || b.tick - (u.ht ?? -1e9) < SANIS.ticks) continue;
    u.hp = Math.min(u.mh, u.hp + SANIS.hp * dt);
  }
  const meds = b.units.filter((m) => UNITS[m.t].heal && !m.dead && !m.home && m.hp > 0 && !m.empty && !(m.cons > 0)), taken = new Set();
  if (!meds.length) return;
  const work = meds.map((m) => {
    const d = UNITS[m.t], r = b.research?.[own(m)], lz = r?.lazarett; // Feldlazarett: half as much again (30 instead of 20 HP/s), range +100
    return { m, max: r?.spot ? d.targets : Infinity, rate: d.heal * (lz ? LAZ.heal : 1), reach: d.r + (r?.spot ? rangeUp(m) : 0) + (lz ? LAZ.range : 0), list: [] };
  });
  for (const w of work) for (const id of w.m.hl ?? []) { // all keep what they have before anybody takes something new
    const u = b.units.find((o) => o.id === id);
    if (!taken.has(id) && healable(w.m, u, w.reach)) { taken.add(id); w.list.push(u); }
  }
  for (const { m, max, rate, reach, list } of work) {
    if (list.length < max) {
      const dir = m.team === 0 ? 1 : -1, back = (u) => ((u.x - m.x) * dir < 0 ? 1 : 0);
      const more = b.units.filter((u) => !taken.has(u.id) && healable(m, u, reach));
      if (more.length > max - list.length) more.sort((p, q) => back(p) - back(q) || p.hp / p.mh - q.hp / q.mh || p.id - q.id);
      for (const u of more.slice(0, max - list.length)) { taken.add(u.id); list.push(u); }
    }
    for (const u of list) { u.hp = Math.min(u.mh, u.hp + rate * dt); u.hlt = b.tick; }
    if (max < Infinity && list.length) m.hl = list.map((u) => u.id); else if (m.hl) delete m.hl;
  }
}

/** The biker's patrol in front of the last line: it rides up and down along it on a real turning circle (no corners), and where the field ends it turns round on the
 *  side of its own base, in a half circle, never over the line. */
function bikePatrol(b, u, d, sp, dt, lx) {
  const rate = airRate(d, sp), R = sp / rate, edge = 2 * R + 100;
  u.pd ??= u.y < FH / 2 ? 1 : -1;
  if (u.y > FH - edge) u.pd = -1;
  else if (u.y < edge) u.pd = 1;
  u.hd ??= u.a ?? (u.team === 0 ? 0 : PI);
  const lineX = lx ?? (u.team === 0 ? b.w - b.airLine - 20 : b.airLine + 20); // lane just in front of the line: after a half circle at the field's end he swings back on to it
  let want = datan2(u.pd * 2 * R, lineX - u.x), df = want - u.hd;
  while (df > PI) df -= 2 * PI;
  while (df < -PI) df += 2 * PI;
  if (Math.abs(df) > 2.4) want = u.team === 0 ? PI : 0; // about to turn right round: through the own side
  if (d.bike) { want = bikeWay(b, u, want, sp); if (u.av) sp = bikeSlow(u, sp); }
  u.a = roll(u, dcos(want) * sp, dsin(want) * sp, dt, u.av ? BIKE.turn : rate);
}

/** Flies up and down in front of the enemy base. */
function patrol(u, speed, dt) {
  u.pd ??= u.y < FH / 2 ? 1 : -1;
  if (u.y > FH - PATROL_EDGE) u.pd = -1;
  if (u.y < PATROL_EDGE) u.pd = 1;
  // two that meet head on would push each other back for ever: whoever made no headway turns round
  if (u.lastY !== undefined && Math.abs(u.y - u.lastY) < speed * dt * 0.3) u.pd = -u.pd;
  u.lastY = u.y;
  u.a = u.hd = (u.pd * PI) / 2;
  u.vy = u.pd * speed;
  u.y += u.vy * dt;
}
const PATROL_EDGE = 150;

// ---- tactic modes (tactics.js, docs/packages/taktik-modi.md): 1 defence = hold the front edge of the town, 2 attack = ignore the houses, straight at the enemy line ----
export const TACT = { pathPerTick: 4, arrive: 60, gap: 90, gapVeh: 170, tries: 64, window: 1400, bikeNear: 700, coverMin: 180, coverVar: 300, frontMin: 90, frontVar: 150 }; // pathPerTick: searches of a way round the houses per tick (the rest wait their turn); arrive: stands when this near its place; gap: least distance of two places (foot / vehicles); tries: candidate places per unit; window: first the places within this much of its own y; cover/front: ticks in cover (3-8 s) and looking out (1.5-4 s); bikeNear: the biker only charges what stands this far in front of the line
/** The place of a defender (`u.tp`, kept while it defends): not a line but an AREA behind the town edge (tacBand: infantry 230..430 behind it, tanks at the edge, rocket launchers well back, the whole width of the town).
 *  Candidates are scattered by a hash of the unit id; a place has to be free of houses, `gap` away from every other place, and SEE the open field (tacView >= VIEW_OK of 5 lines free: street mouths, house corners).
 *  Infantry also gets a cover place `u.tc` (<= 100 from it, hidden from the field, VIEW_COVER) and ducks there between looks (tacDefend). No random numbers: ids and positions in the state only. */
function tacSlot(b, u) {
  if (u.tp) return u.tp;
  const dir = u.team === 0 ? 1 : -1, edge = tacEdge(b, u.team), [b0, b1] = tacBand(u), foot = tacFoot(u), town = !!b.city?.length;
  const gap = foot ? TACT.gap : TACT.gapVeh, pad = foot ? 24 : UNITS[u.t].huge ? 70 : 50, Hh = b.ch ?? H, Ww = b.w ?? W;
  const cls = townClass(u.t, null, b), used = [];
  for (const o of b.units) if (o !== u && o.team === u.team && o.tac === 1 && !o.dead && !o.home) { if (o.tp) used.push(o.tp); if (o.tc) used.push(o.tc); }
  const free = (x, y, g) => x > 60 && x < Ww - 60 && y >= 80 && y <= Hh - 80 && !(town && (cityHit(b.city, x, y, pad) || !cityReach(b, cls, u.team, x, y))) && !used.some((p) => (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y) < g * g);
  const coverFor = (px, py) => { // a place next to it that does not see the field
    let best = null, bv = 9;
    for (let j = 0; j < 28; j++) {
      const an = tacHash(u.id, 500 + j) * 2 * PI, rr = 40 + tacHash(u.id, 600 + j) * 55, x = px + dcos(an) * rr, y = py + dsin(an) * rr;
      if (!free(x, y, 60)) continue;
      const v = tacView(b, x, y, u.team);
      if (v <= VIEW_COVER) return { x, y };
      if (v <= 2 && v < bv) { bv = v; best = { x, y }; }
    }
    return best;
  };
  let pick = null, pickV = -1, alt = null, altV = -1; // pick: a place with view AND (for infantry in a town) a cover place; alt: the best place with view
  for (const win of [TACT.window, 1e9]) {
    for (let i = 0; i < TACT.tries; i++) {
      const x = edge - dir * (b0 + tacHash(u.id, i * 2) * (b1 - b0)), r = tacHash(u.id, i * 2 + 1), y = win < 1e8 ? u.y + (r * 2 - 1) * win : 80 + r * (Hh - 160);
      if (!free(x, y, gap)) continue;
      const v = tacView(b, x, y, u.team);
      if (v < VIEW_OK) continue;
      if (v > altV) { alt = { x, y }; altV = v; }
      if (foot && town) { const c = coverFor(x, y); if (c) { pick = { x, y, c }; break; } }
      else if (!foot && v >= 4) { pick = { x, y }; break; }
    }
    if (pick) break;
    if (alt && win < 1e8 && !foot) break;
  }
  const p = pick ?? alt ?? cityFreeNear(b, townClass(u.t, null, b), edge - dir * (b0 + b1) / 2, Math.max(80, Math.min(Hh - 80, u.y)));
  if (pick?.c) u.tc = pick.c;
  return (u.tp = { x: p.x, y: p.y });
}
/** Defence on the ground. Returns 0: the normal fight (an enemy in range: it stands and fires), 1: handled (walks to its place or stands there), 2: at its place with an enemy in sight but out of range: it holds.
 *  Infantry with a cover place (`u.tc`) alternates: in cover (u.ph 0, 3-8 s) -> steps out to the look-out place (u.ph 1, 1.5-4 s) -> back; the lengths come from a hash of id and cycle count (`u.pn`), the clock (`u.pu`) starts on arrival.
 *  While it is out and an enemy is in range it keeps shooting and stays out. */
/** Strategy "conquer" (conquer.js): the unit's own place at its goal (kept in u.tq), away from the places of the others: on the square, round a post or the crate, along the walls of a house. */
const EDGE_ROOM = 78; // how far from the walls of a house the places reach (its area is HOUSE.zone wide)
function goalSlot(b, u, g) {
  if (u.tq) return u.tq;
  const foot = tacFoot(u), air = UNITS[u.t].air, cls = townClass(u.t, null, b), pad = foot ? 24 : 50, town = !!b.city?.length, used = [], ab = g.ar ? areaBox(g.ar) : null, out = ab ? 0 : g.k !== undefined ? EDGE_ROOM : g.r ? -g.r * 0.3 : -Math.min(foot ? 40 : 80, (g.x1 - g.x0) / 4, (g.y1 - g.y0) / 4);
  const x0 = ab ? ab[0] : g.x0 - out, y0 = ab ? ab[2] : g.y0 - out, w = ab ? ab[1] - ab[0] : g.x1 + out - x0, h = ab ? ab[3] - ab[2] : g.y1 + out - y0, solid = postBlocks(b); // ab: the map shapes the area of this goal itself (take-area.js)
  for (const o of b.units) if (o !== u && o.team === u.team && o.tq && o.to === u.to && !o.dead && !o.home) used.push(o.tq);
  for (const gap of foot ? [90, 60, 35, 0] : [170, 110, 60, 0]) for (let i = 0; i < 48; i++) {
    const x = x0 + tacHash(u.id, 1000 + (u.gr | 0) * 96 + i * 2) * w, y = y0 + tacHash(u.id, 1001 + (u.gr | 0) * 96 + i * 2) * h;
    if (!atGoal(b, g, x, y) || (g.k !== undefined && !ab && houseGap(b, g.k, x, y) > EDGE_ROOM)) continue;
    if (!air && ((town && (cityHit(b.city, x, y, pad) || !cityReach(b, cls, u.team, x, y))) || solid.some((q) => (q.x - x) * (q.x - x) + (q.y - y) * (q.y - y) < (q.hb + pad) * (q.hb + pad)))) continue;
    if (used.some((p) => (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y) < gap * gap)) continue;
    return (u.tq = { x, y });
  }
  const p = cityFreeNear(b, cls, g.x, g.y);
  return (u.tq = { x: p.x, y: p.y });
}
/** The direction to walk in: straight, round the houses by the field of the goal (the search of pathDir gives up on a way across the whole town), the last bit to its own place. */
function goalDir(b, u, g, s, way, ds, ux, uy) {
  if (ds > 600 && !UNITS[u.t].air && notStraight(b, u, s)) {
    const out = g.k !== undefined ? EDGE_ROOM : 0, w = cityWayTo(b, u, townClass(u.t, u, b), { id: g.id, x0: g.x0 - out, x1: g.x1 + out, y0: g.y0 - out, y1: g.y1 + out });
    if (w) { const wx = w.x - u.x, wy = w.y - u.y, wl = len(wx, wy) || 1; return [wx / wl, wy / wl]; }
  }
  return ds > 600 && way && !way.inside ? [ux, uy] : pathDir(b, u, s, way, ux, uy);
}
/** Less than `min` of way made in 4 s: wedged between trees, for 4 s they are no obstacle to it. */
function unwedge(b, u, min) {
  if (!u.gw || b.tick - u.gw.t > 300) u.gw = { t: b.tick, x: u.x, y: u.y }; // (300: it fought or stood in between)
  else if (b.tick - u.gw.t >= 240) { if (len(u.x - u.gw.x, u.y - u.gw.y) < min) u.thru = b.tick + 240; u.gw = { t: b.tick, x: u.x, y: u.y }; }
}
/** The house of a block this soldier goes for: one that is not his side's yet, shared out so that they take several at once; he keeps it until it is taken. */
function blockHouse(b, u, g) {
  const own = b.hz.own;
  if (u.qk !== undefined && u.qg === u.to && own[u.qk] !== u.team) return u.qk;
  let best = g.ks[0], score = Infinity;
  for (const k of g.ks) {
    if (own[k] === u.team) continue;
    let n = 0;
    for (const o of b.units) if (o !== u && o.team === u.team && o.to === u.to && o.qk === k && !o.dead && !o.home) n++;
    const q = b.hz.bb[k], s = n * 1e6 + len((q[0] + q[1]) / 2 - u.x, (q[2] + q[3]) / 2 - u.y);
    if (s < score) { score = s; best = k; }
  }
  u.qg = u.to; u.tq = undefined; u.at = false;
  return (u.qk = best);
}
/** Strategy "conquer" (Bene 01.01.2027): who is shot at on the way or at the goal breaks off and goes for the one who shot, until he is dead or gone; the goal stays (u.to) and it goes on by itself afterwards.
 *  Returns the attacker, or null. It keeps to one attacker (u.fo) before it takes the next (u.fb: the last who hit it). It gives up on one who no longer hits it for TAKE_BACK ticks, on one its side does not see, and on one it cannot shoot at. */
const TAKE_BACK = 480, TAKE_FAR = 2250; // farther away than this (snipers, artillery, rockets: 66 m; tanks reach up to 65 m) it is not worth leaving the goal for
function strikeBack(b, u) {
  if (u.fb === undefined && u.fo === undefined) return null;
  if (b.tick - (u.ht ?? -1e9) > TAKE_BACK) { u.fo = u.fb = undefined; return null; }
  const of = (id) => { const o = id === undefined ? null : b.units.find((x) => x.id === id); return o && o.hp > 0 && len(o.x - u.x, o.y - u.y) <= TAKE_FAR && target(b, u, o) ? o : null; };
  const o = of(u.fo) ?? of(u.fb);
  u.fo = o?.id;
  return o;
}
/** One step of it. An enemy in range is fought from where it stands; an enemy at the goal is gone for once the unit is there itself; nobody else is followed. 1 = done for this tick, 2 = stand and wait for the enemy in sight, 0 = the normal fight. */
function goalStep(b, u, d, e, fast, townFast, stuck, dt) {
  let g = targetOf(b, u.to);
  const air = UNITS[u.t].air;
  if (!g) return 0;
  if (g.ks && !air) g = targetOf(b, "h" + blockHouse(b, u, g));
  const on = atGoal(b, g, u.x, u.y);
  if (e && (len(e.x - u.x, e.y - u.y) <= d.r || (on && atGoal(b, g, e.x, e.y)))) { if (u.v !== undefined) u.ga = datan2(e.y - u.y, e.x - u.x); return 0; }
  if (stuck) return e ? 2 : 1;
  const hunt = !e && on && g.k !== undefined ? houseHunt(b, u, g.k) : null, s = hunt ?? goalSlot(b, u, g), dx = s.x - u.x, dy = s.y - u.y, ds = len(dx, dy);
  if (!hunt && (ds <= (u.at ? 100 : 45) ? on || air : g.k !== undefined && !air && (g.ar ? on : houseGap(b, g.k, u.x, u.y) <= EDGE_ROOM))) { // in its place (at a house wherever it comes to the wall, the first ones there would bar the way to a place behind them): a push of a neighbour does not send it walking again
    if (!u.at && !air && g.k !== undefined) u.tq = { x: u.x, y: u.y }; // this is its place now, the ones behind it look for another
    u.at = true;
    if (e) return 2;
    if (!air) u.a = turn(u, u.team === 0 ? 0 : PI, dt);
    return 1;
  }
  u.at = false;
  unwedge(b, u, d.bike ? 250 : 100);
  if (!hunt && !air && ds < 900) { // close, but no nearer to its place for 8 s: the ones who stand there bar the way, so it takes another place
    if (!u.gb || b.tick - u.gb.s > 300 || ds < u.gb.d - 60) u.gb = { t: b.tick, d: ds };
    else if (b.tick - u.gb.t > 480) { u.gb = null; u.tq = null; u.gr = (u.gr | 0) + 1; }
    if (u.gb) u.gb.s = b.tick;
  }
  const way = b.city?.length && !air ? cityWay(b, u, townClass(u.t, u, b)) : null, [ux, uy] = hunt ? [dx / (ds || 1), dy / (ds || 1)] : goalDir(b, u, g, s, way, ds, dx / (ds || 1), dy / (ds || 1));
  const sp = Math.min(ds > 200 ? (u.v !== undefined ? (way?.inside ? d.s : u.v) : way?.inside ? townFast : fast) : d.s * (hunt ? 0.55 : 1), ds / dt);
  u.a = walkOn(b, u, ux * sp, uy * sp, null, dt);
  return 1;
}
function tacDefend(b, u, d, e, fast, townFast, stuck, dt) {
  const s0 = tacSlot(b, u), peek = !!u.tc, inR = !!e && len(e.x - u.x, e.y - u.y) <= d.r;
  let s = s0;
  if (peek) {
    u.ph ??= 0;
    if (u.ph === 1 && inR && u.pu) u.pu = Math.max(u.pu, b.tick + 30); // out and shooting: stays out
    if (u.pu && b.tick >= u.pu) { u.ph = u.ph ? 0 : 1; u.pu = 0; u.pn = (u.pn | 0) + 1; u.at = false; }
    s = u.ph ? s0 : u.tc;
    if (!u.pu && len(s.x - u.x, s.y - u.y) <= TACT.arrive) u.pu = b.tick + (u.ph ? TACT.frontMin + Math.floor(tacHash(u.id, 900 + (u.pn | 0)) * TACT.frontVar) : TACT.coverMin + Math.floor(tacHash(u.id, 800 + (u.pn | 0)) * TACT.coverVar));
  }
  const dx = s.x - u.x, dy = s.y - u.y, ds = len(dx, dy), here = ds <= (u.at ? TACT.arrive + 40 : TACT.arrive); // (once there it stays there: a push of a neighbour does not send it walking again)
  u.at = here;
  if (inR && (!peek || u.ph === 1 || here)) { if (u.v !== undefined) u.ga = datan2(e.y - u.y, e.x - u.x); return 0; }
  if (stuck) return e ? 2 : 1;
  if (here) { // at its place: with an enemy in sight but out of range it holds and waits (the fight code turns it), otherwise turns to the enemy end
    if (e) return 2;
    if (!UNITS[u.t].air) u.a = turn(u, u.team === 0 ? 0 : PI, dt);
    return 1;
  }
  const way = b.city?.length && !UNITS[u.t].air ? cityWay(b, u, townClass(u.t, u, b)) : null;
  let ux = dx / ds, uy = dy / ds;
  [ux, uy] = pathDir(b, u, s, way, ux, uy);
  const sp = Math.min(ds > 200 ? (u.v !== undefined ? (way?.inside ? d.s : u.v) : way?.inside ? townFast : fast) : d.s, ds / dt);
  u.a = walkOn(b, u, ux * sp, uy * sp, null, dt);
  return 1;
}
/** The direction to walk in towards the place s: straight, or round the houses. */
function pathDir(b, u, s, way, ux, uy) {
  if (!UNITS[u.t].air && notStraight(b, u, s)) { // a house in the line: round it by the way to THIS place (A*, kept per place), not by the way to the enemy end
    const cls = townClass(u.t, u, b), pw = u.pw;
    if (!pw || pw.x !== s.x || pw.y !== s.y || pw.v !== (b.cityVer || 0) || b.tick - pw.t > 600) {
      // staggered: at most TACT.pathPerTick searches per tick (the units come in the order of the list = by id); the rest keep the old way (a house that fell only opens it) or, for a new place, go straight until their turn
      const q = b.pq?.t === b.tick ? b.pq : (b.pq = { t: b.tick, n: 0 });
      if (q.n < TACT.pathPerTick) { q.n++; u.pw = { x: s.x, y: s.y, v: b.cityVer || 0, t: b.tick, i: 0, pts: cityPath(b, cls, u.team, u.x, u.y, s.x, s.y) }; }
      else if (pw && (pw.x !== s.x || pw.y !== s.y)) u.pw = undefined;
    }
    const w = u.pw?.pts;
    if (w) {
      while (u.pw.i < w.length - 1 && len(w[u.pw.i][0] - u.x, w[u.pw.i][1] - u.y) < 40) u.pw.i++; // (the corners are already pulled straight with room to spare: no skipping ahead)
      const wx = w[u.pw.i][0] - u.x, wy = w[u.pw.i][1] - u.y, wl = len(wx, wy) || 1; ux = wx / wl; uy = wy / wl;
    } else if (way?.inside) { const wx = way.x - u.x, wy = way.y - u.y, wl = len(wx, wy) || 1; ux = wx / wl; uy = wy / wl; }
  }
  return [ux, uy];
}
/** A unit on an errand (`u.sm`, the Smuggler's round, set by rt.js): it walks to the place, shoots on the way at what comes in range and never stops for it; there it waits. */
function errand(b, u, d, e, fast, townFast, stuck, dt, ev) {
  if (e) { const sd = len(e.x - u.x, e.y - u.y); if (sd <= d.r && u.cd <= 0) fire(b, u, e, sd, ev); }
  if (stuck) return;
  const s = u.sm, dx = s.x - u.x, dy = s.y - u.y, ds = len(dx, dy);
  if (ds <= 20) { if (!e) u.a = turn(u, u.team === 0 ? 0 : PI, dt); return; }
  const way = b.city?.length ? cityWay(b, u, townClass(u.t, u, b)) : null;
  const [ux, uy] = pathDir(b, u, s, null, dx / ds, dy / ds), sp = Math.min(way?.inside ? townFast * CITY_PACE : fast, ds / dt);
  u.a = walkOn(b, u, ux * sp, uy * sp, null, dt);
}
/** Defence in the air (and the biker): circles in front of the town edge on the patrol lane of the line; shoots what comes in range but never follows it. Returns false for a biker that charges (enemy within `bikeNear` in front of the line, or already in a charge). */
function tacAirDef(b, u, d, e, fast, dt, ev) {
  const line = defenseLine(b, u.team), dir = u.team === 0 ? 1 : -1;
  if (d.bike && (u.bk || (e && (e.x - line) * dir <= TACT.bikeNear))) return false;
  const ed = e ? len(e.x - u.x, e.y - u.y) : 1e9, inR = ed <= d.r;
  if (inR) tacShoot(b, u, d, e, ed, false, dt, ev);
  bikePatrol(b, u, d, inR ? d.s : fast, dt, line);
  return true;
}
/** Attack: the shot at the target in range while moving on (nothing else here moves the unit): the turret follows the target, the hull keeps the way. */
function tacRunFire(b, u, d, e, dist, jam, dt, ev) {
  if (u.v !== undefined) u.ga = datan2(e.y - u.y, e.x - u.x); // the technical: where its gun points
  tacShoot(b, u, d, e, dist, jam, dt, ev);
}
const TAC_TURRET = new Set(["btr", "pkr", ...Object.keys(TOPGUN)]), TAC_LAY = new Set(["mas", "mini"]), TAC_WARM = new Set(["mini"]); // only the turret turns / the gun swings in an arc inside the hull / the minigun spins up (the same cases as in the standing fight above)
function tacShoot(b, u, d, e, dist, jam, dt, ev) {
  const dx = e.x - u.x, dy = e.y - u.y, faces = !d.sp && !UNITS[u.t].fixed;
  if (!faces || TAC_TURRET.has(u.t)) aim(u, e, dt);
  else if (TAC_LAY.has(u.t)) lay(u, e.x, e.y, dt, false); // the gun swings in its arc only; the hull keeps the way
  if (dist > d.r) return;
  if (d.pods && b.rt) podStep(b, u, d, e, dist, ev);
  if (TAC_WARM.has(u.t) && b.rt) miniWarm(b, u, ev);
  if (u.cd <= 0 && (TAC_LAY.has(u.t) ? u.al : !d.sp || u.al) && (!d.rockets || facing(u, dx, dy)) && !(jam && (d.sting || d.jav)) && !(TAC_WARM.has(u.t) && b.rt && b.tick < u.wu)) fire(b, u, e, dist, ev);
}

/** Room every unit keeps around itself in the real-time match, on top of its size, so that a wave does not stick together. */
export const SPACING = 22;

/** Pushes units apart: ground units among each other, in the real-time match aircraft among each other as well. */
/** Vehicles flatten the soft decoration they touch (not the motorbike, not the machines left empty) and are kept out of the solid pieces. */
function decoStep(b) {
  const dc = (b.dc ??= {});
  for (const u of b.units) {
    if (u.dead || u.home || u.empty || !vehicle(u)) continue;
    const hb = hbOf(u), crush = !UNITS[u.t].bike;
    if (crush) decoNear(deco, deco.soft, u.x, u.y, hb, (id, d) => {
      if (dc[id]) return;
      const dx = d.x - u.x, dy = d.y - u.y, rr = hb * 0.8 + d.r * 0.7;
      if (dx * dx + dy * dy < rr * rr) dc[id] = b.tick + 1;
    });
    const keepOut = (id, d) => { // steering keeps clear; this catches what slips through (a drifting technical, a charging biker, a vehicle that was squeezed)
      const dx = u.x - d.x, dy = u.y - d.y, rr = hb * 0.6 + d.r, l2 = dx * dx + dy * dy;
      if (l2 >= rr * rr) return;
      const l = Math.sqrt(l2) || 1, k = (rr - l) / l;
      u.x += dx * (l2 ? k : 0) + (l2 ? 0 : rr); u.y += dy * (l2 ? k : 0);
      // and slide along the piece in the direction it is heading, so that it does not stand pushed back head-on for ever
      const tx = -dy / l, ty = dx / l, fwd = tx * dcos(u.a || 0) + ty * dsin(u.a || 0), sg = fwd === 0 ? ((u.id + id) % 2 ? 1 : -1) : fwd > 0 ? 1 : -1, sl = Math.min(6, Math.max(1.5, (rr - l) * 1.2));
      u.x += tx * sg * sl; u.y += ty * sg * sl;
    };
    if (!(u.thru > b.tick)) decoNear(deco, deco.solid, u.x, u.y, hb, keepOut); // thru: goalStep
    if (!crush && !(u.thru > b.tick)) decoNear(deco, deco.soft, u.x, u.y, hb, keepOut); // the motorbike: the small pieces are obstacles for it
  }
}

function separate(b) {
  if (b.tug && b.tick % 2 && b.units.length > SHOVE_MANY) return; // "Tauziehen": a big crowd is pushed apart every second tick
  const alive = b.units.filter((u) => !u.dead && u.hp > 0 && !u.home && !u.safe && !UNITS[u.t].wire && !UNITS[u.t].tunnel); // a barricade is no body (wireStep)
  spread(alive.filter((u) => !UNITS[u.t].air), b.rt ? SPACING : 0, b.rt ? 2 : 1, b.w ?? W, !!b.tug, !!b.tug?.v2); // bodies are drawn twice as big in the real-time game
  if (b.rt) spread(alive.filter((u) => UNITS[u.t].air && !u.away), SPACING, 2, b.w);
}

const SHOVE_MANY = 900;
let NEARBUF = new Int32Array(1024), FARBUF = new Float64Array(1024);
function spread(g, gap, k = 1, w = W, fine = false, pass = false) {
  // real-time crowds: only neighbours can touch. The cell is wider than the widest pair, with room for the pushing.
  let near = null, grid = null, nn = 0;
  if (GRID.on && g.length > 48) {
    let cell = 288;
    if (fine && k === 2) {
      let wide = 0;
      for (let i = 0; i < g.length; i++) wide = Math.max(wide, hbOf(g[i]), BODY[g[i].t]?.[0] ?? 0);
      cell = Math.max(96, Math.min(288, 2 * wide + Math.max(gap, BODY_GAP) + 26)); // two of the widest still find each other
    }
    grid = makeGrid(cell, w);
    for (let i = 0; i < g.length; i++) gridAdd(grid, g[i].x, g[i].y, i);
    near = g.length > NEARBUF.length ? (NEARBUF = new Int32Array(g.length * 2)) : NEARBUF;
  }
  // (speed, real-time bodies only: how far apart two can be and still touch, per unit; a pair further apart than that is dropped by one cheap test. The numbers of every pair that touches are the old ones.)
  const far = k === 2 ? (g.length > FARBUF.length ? (FARBUF = new Float64Array(g.length * 2)) : FARBUF) : null;
  if (far) for (let i = 0; i < g.length; i++) far[i] = Math.max(hbOf(g[i]), BODY[g[i].t]?.[0] ?? 0) + Math.max(gap, BODY_GAP) / 2 + 1;
  for (let i = 0; i < g.length; i++) {
    if (grid) {
      nn = 0;
      const cx = grid.col(g[i].x), cy = grid.row(g[i].y);
      for (let x = Math.max(0, cx - 1); x <= Math.min(grid.cols - 1, cx + 1); x++)
        for (let y = Math.max(0, cy - 1); y <= Math.min(grid.rows - 1, cy + 1); y++) {
          const cl = grid.cells[x * grid.rows + y];
          if (cl) for (let q = 0; q < cl.length; q++) if (cl[q] > i) near[nn++] = cl[q];
        }
      near.subarray(0, nn).sort(); // the same order as before: it decides how a crowd settles (a typed array sorts by number)
    }
    const a = g[i];
    for (let n = 0, end = grid ? nn : g.length - i - 1; n < end; n++) {
      const ci = grid ? near[n] : i + 1 + n, c = g[ci];
      if (far) { const fx = c.x - a.x, fy = c.y - a.y, fr = far[i] + far[ci]; if (fx * fx + fy * fy > fr * fr) continue; }
      if ((UNITS[a.t].passes || UNITS[c.t].passes) && a.team !== c.team) continue; // the biker passes an enemy close by: nothing pushes them apart
      if (a.team === c.team && (UNITS[a.t].block || UNITS[c.t].block)) continue; // the own side climbs over its sandbags
      const m = k === 2 ? hbOf(a) + hbOf(c) + gap : (UNITS[a.t].rad + UNITS[c.t].rad) * k + gap;
      let dx = c.x - a.x;
      const dy = c.y - a.y;
      if (!dx && !dy) dx = 0.01; // two on one spot: give them a direction to part in
      const d = len(dx, dy);
      // two vehicles keep the room of their hulls, not of the round hit body
      const hull = k === 2 && BODY[a.t] && BODY[c.t] ? (d < BODY[a.t][0] + BODY[c.t][0] + BODY_GAP ? hullRoom(a, c) : null) : undefined;
      if (hull === undefined ? d >= m : !hull || hull.room >= BODY_GAP) continue;
      const ba = UNITS[a.t].bld || a.ic; // a man in position is not shoved off his place
      const bb = UNITS[c.t].bld || c.ic;
      let fa = ba ? 0 : bb ? 2 : 1;
      let fb = bb ? 0 : ba ? 2 : 1;
      let p = (m - d) / 2 / d, px = dx, py = dy;
      if (hull) { p = (BODY_GAP - hull.room) / 2; px = hull.nx; py = hull.ny; }
      // real-time match: nobody shoves a vehicle along. A man gives way to it, and of two vehicles the driving one gives way to the standing one.
      if (k === 2 && !ba && !bb) {
        const va = vehicle(a), vc = vehicle(c);
        if (va !== vc) { fa = va ? 0 : 2; fb = vc ? 0 : 2; }
        else if (!va && (a.tac === TAC.GUARD) !== (c.tac === TAC.GUARD)) { fa = a.tac === TAC.GUARD ? 0 : 2; fb = 2 - fa; } // a man in the defensive stance does not give way to another man
        else if (va) {
          const ma = !!(a.vx || a.vy), mc = !!(c.vx || c.vy);
          if (ma !== mc) {
            fa = ma ? 2 : 0; fb = mc ? 2 : 0;
            // "Tauziehen", new rules: the driving one of two own vehicles is pushed aside, not back, so it gets past the standing one
            if (pass && a.team === c.team) {
              const o = ma ? a : c, v = len(o.vx, o.vy), l = len(px, py), nx = -o.vy / v, ny = o.vx / v, side = px * nx + py * ny;
              const s = side > 0 ? 1 : side < 0 ? -1 : a.id % 2 ? 1 : -1;
              px = nx * s * l; py = ny * s * l;
            }
          }
        }
      }
      a.x -= px * p * fa;
      a.y -= py * p * fa;
      c.x += px * p * fb;
      c.y += py * p * fb;
    }
  }
}

function moveShells(b, dt, ev) {
  const big = eventRules(b).blast ?? 1, mor = big === 1 ? UNITS.mor : { ...UNITS.mor, sp: UNITS.mor.sp * big, spl: UNITS.mor.spl * big };
  for (const s of b.shells) {
    s.t += dt;
    if (s.t < s.T) continue;
    s.done = 1;
    ev.push({ k: "impact", x: s.x1, y: s.y1 });
    cityBlast(b, s.x1, s.y1, mor.sp, s.dm * 1.5, ev);
    const hit = directHit(b, s.x1, s.y1, mor.sp, (o) => o.team !== s.team && !UNITS[o.t].air);
    for (const o of b.units) {
      if (o.team === s.team || o.dead || o.home || UNITS[o.t].air) continue;
      const dd = len(o.x - s.x1, o.y - s.y1) - UNITS[o.t].rad * 0.5;
      if (dd > mor.spl) continue;
      damage(b, o, s.dm * splashOf(b, o, hit, dd <= mor.sp ? 1 : mor.splF), s.src);
      o.lh = { x: s.x1, y: s.y1 };
    }
  }
  b.shells = b.shells.filter((s) => !s.done);
}

export const FIRE = { secs: 5, dps: 15 }; // Molotov fire: how long it burns, share of a unit's max HP lost per second
export const NADE_SPEED = 787.5;
const NADE_RISE = 0.19; // seconds on top of the distance: the lob itself
/** A javelin climbs straight up, then dives onto its target. */
export const JAV = { climb: 0.9, up: 520, speed: 1200 };
/** The Panzerfaust's flight: no climb and dive like the Javelin, a nearly straight line with a slight arch. */
export const FLAT = { arch: 0.05, max: 45 };

function moveNades(b, dt, ev) {
  for (const s of b.nades) {
    s.t += dt;
    if (s.t < s.T) continue;
    s.done = 1;
    if (s.c4 !== undefined) { // the Sicario's C4 sticks to the vehicle it was thrown at and goes off C4.fuse s later (c4Step)
      (b.c4 ||= []).push({ tg: s.c4, at: b.tick + Math.round(C4.fuse * 60), dm: s.dm, team: s.team, src: s.src, x: s.x1, y: s.y1 });
      ev.push({ k: "c4", x: s.x1, y: s.y1, team: s.team, T: C4.fuse });
      continue;
    }
    ev.push({ k: "nade", x: s.x1, y: s.y1, r: s.blast, fire: s.fire ? 1 : undefined, gl: s.fire ? undefined : 1 }); // fire: the Molotov bottle, gl: the Grenadier's grenade (own impact sounds)
    if (s.fire) { (b.fires ||= []).push({ x: s.x1, y: s.y1, r: s.blast, until: b.tick + FIRE.secs * 60, team: s.team, src: s.src, dps: FIRE.dps }); ev.push({ k: "molfire", x: s.x1, y: s.y1, r: s.blast, T: FIRE.secs }); }
    cityBlast(b, s.x1, s.y1, s.core, s.dm * 4, ev);
    const hit = directHit(b, s.x1, s.y1, s.core, (o) => (o.team !== s.team || s.ff) && !UNITS[o.t].air);
    for (const o of b.units) {
      if ((o.team === s.team && !s.ff) || o.dead || o.home || UNITS[o.t].air) continue;
      const dd = len(o.x - s.x1, o.y - s.y1) - UNITS[o.t].rad * 0.5;
      if (dd > s.blast) continue;
      damage(b, o, s.dm * splashOf(b, o, hit, dd <= s.core ? 1 : s.edge), s.src);
      o.lh = { x: s.x1, y: s.y1 };
      // only for the picture: a soldier killed by the blast is thrown through the air (game.js)
      if (o.t === "sol" && o.hp <= 0) o.blown = { x: s.x1, y: s.y1 };
    }
  }
  b.nades = b.nades.filter((s) => !s.done);
  burnFires(b, dt);
  mineStep(b, ev);
  c4Step(b, ev);
}
/** The Sicario's C4 (Bene 19.12.2026): every C4.cd s he throws a charge at the nearest enemy vehicle within his range (C4.r); it sticks to it and is set off C4.fuse s later (the "button" is pressed by itself), 300 damage to that vehicle. */
export const C4 = { dm: 300, cd: 6, fuse: 1, r: 750, rad: 100 };
function c4Step(b, ev) {
  for (const u of b.units) {
    if (u.w !== "sic" || u.dead || u.home || u.ghost || (u.c4 ?? 0) > b.tick) continue;
    let best = null, bd = C4.r;
    for (const o of b.units) {
      const od = UNITS[o.t];
      if (o.team === u.team || o.dead || o.home || o.hid || o.ghost || o.empty || o.hp <= 0 || !od.armor || od.air || od.wire || od.immobile) continue;
      const dd = len(o.x - u.x, o.y - u.y);
      if (dd <= bd) { bd = dd; best = o; }
    }
    if (!best) continue;
    u.c4 = b.tick + Math.round(C4.cd * 60);
    b.nades.push({ x0: u.x, y0: u.y, x1: best.x, y1: best.y, t: 0, T: NADE_RISE + bd / NADE_SPEED, c4: best.id, dm: C4.dm, blast: 0, core: 0, edge: 0, team: u.team, src: u.id });
    ev.push({ k: "c4throw", u });
  }
  if (!b.c4?.length) return;
  for (const c of b.c4) {
    if (c.at > b.tick) continue;
    c.done = 1;
    const o = b.units.find((q) => q.id === c.tg);
    if (!o || o.dead || o.home) continue;
    ev.push({ k: "rkthit", x: o.x, y: o.y, r: C4.rad, team: c.team, c4: 1 });
    damage(b, o, c.dm, c.src);
  }
  b.c4 = b.c4.filter((c) => !c.done);
}
/** Sprengfallen (Rebels): an own vehicle wreck blows once, 300 damage to every enemy ground unit within 100, as soon as an enemy comes nearer than 100. */
export const MINE = { r: 100, dm: 300 };
function mineStep(b, ev) {
  if (!b.research || !b.research.some((r) => r?.spreng)) return;
  for (const w of b.units) {
    if (!w.dead || w.boom || w.home || !REPAIRABLE.has(w.t) || !b.research[own(w)]?.spreng) continue;
    if (!b.units.some((o) => o.team !== w.team && !o.dead && !o.home && o.hp > 0 && !UNITS[o.t].air && !UNITS[o.t].wire && len(o.x - w.x, o.y - w.y) < MINE.r)) continue;
    w.boom = true;
    ev.push({ k: "rkthit", x: w.x, y: w.y, r: MINE.r, team: w.team });
    for (const o of b.units) if (o.team !== w.team && !o.dead && !o.home && !UNITS[o.t].air && !UNITS[o.t].wire && len(o.x - w.x, o.y - w.y) < MINE.r + UNITS[o.t].rad * 0.5) damage(b, o, MINE.dm, "mine");
  }
}

/** Molotov fires: each ground unit standing in any fire loses FIRE.dps (15) HP per second, once however many fires cover it (no stacking). */
function burnFires(b, dt) {
  if (!b.fires?.length) return;
  b.fires = b.fires.filter((f) => f.until > b.tick);
  for (const o of b.units) {
    if (o.dead || o.home || UNITS[o.t].air) continue;
    let src = null, dps = FIRE.dps;
    for (const f of b.fires) if (len(o.x - f.x, o.y - f.y) - UNITS[o.t].rad * 0.5 <= f.r) { src = f.src; dps = f.dps ?? FIRE.dps; break; }
    if (src !== null) damage(b, o, dps * dt, src, true);
  }
}

// lock-on missile: leaves the tube slowly and climbs, then lights its motor and runs its target down. z = height over the field
const STINGER = { v0: 220, acc: 1300, max: 950, climb: 0.22, rise: 260, air: 75 };

function moveStinger(b, m, dt, ev) {
  const o = b.units.find((u) => u.id === m.tg && !u.dead && !u.home && u.hp > 0);
  if (o) { m.tx = o.x; m.ty = o.y; }
  m.v = Math.min(STINGER.max, m.v + STINGER.acc * dt);
  const dx = (m.tx ?? m.x) - m.x, dy = (m.ty ?? m.y) - m.y, dz = STINGER.air - m.z;
  const dist = Math.sqrt(dx * dx + dy * dy + dz * dz), step = m.v * dt;
  if (dist <= step + (o ? UNITS[o.t].rad : 0)) { // there: it bursts, and hurts if the target is still flying
    m.done = 1;
    ev.push({ k: "airhit", x: m.x + dx, y: m.y + dy });
    if (o) { damage(b, o, m.dm, m.src); o.lh = { x: m.x, y: m.y }; }
    return;
  }
  m.x += (dx / dist) * step;
  m.y += (dy / dist) * step;
  m.z += m.t < STINGER.climb ? STINGER.rise * dt : (dz / dist) * step;
}

function moveMissiles(b, dt, ev) {
  for (const m of b.missiles) {
    m.t += dt;
    if (m.sting) { moveStinger(b, m, dt, ev); continue; }
    if (!m.flat && m.t < JAV.climb) {
      m.z += (JAV.up / JAV.climb) * dt;
      continue;
    }
    let o = b.units.find((u) => u.id === m.tg && !u.dead);
    if (!o) {
      // the target is gone: take the nearest other vehicle, or burst where it is
      let bd = 1e18;
      for (const u of b.units) {
        if (u.team === m.team || u.dead || u.hid || (!UNITS[u.t].air && !UNITS[u.t].armor && !UNITS[u.t].bld && !m.flat)) continue;
        const dd = (u.x - m.x) * (u.x - m.x) + (u.y - m.y) * (u.y - m.y);
        if (dd < bd) { bd = dd; o = u; }
      }
      if (o) m.tg = o.id;
    }
    const flies = !!o && !!UNITS[o.t].air, tx = o ? o.x : m.x, ty = o ? o.y : m.y, tz = flies ? STINGER.air : 8;
    const dx = tx - m.x, dy = ty - m.y, dz = tz - m.z;
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const step = JAV.speed * dt;
    if (dist <= step) {
      m.done = 1;
      ev.push({ k: flies ? "airhit" : "javhit", x: tx, y: ty, rpg: m.rpg && o && o.t !== "sol" ? 1 : undefined }); // rpg: the RPG hit a vehicle or a building (the sound of the burst)
      if (!flies) cityBlast(b, tx, ty, 90, m.dm * 0.6, ev);
      if (o) damage(b, o, m.dm, m.src);
      if (m.blast) { // the burst of the Panzerfaust: the Grenadier's area damage, full in the core and less at the edge, on every enemy ground unit round the impact
        ev.push({ k: "nade", x: tx, y: ty, r: m.blast });
        cityBlast(b, tx, ty, m.core, m.dm * 4, ev);
        const hit = o ?? directHit(b, tx, ty, m.core, (q) => q.team !== m.team && !UNITS[q.t].air); // the rocket hit its target; with the target gone, whoever stands there
        for (const q of b.units) {
          if (q === o || q.team === m.team || q.dead || q.home || UNITS[q.t].air) continue;
          const dd = len(q.x - tx, q.y - ty) - UNITS[q.t].rad * 0.5;
          if (dd > m.blast) continue;
          damage(b, q, m.dm * splashOf(b, q, hit, dd <= m.core ? 1 : m.edge), m.src);
          q.lh = { x: tx, y: ty };
          if (q.t === "sol" && q.hp <= 0) q.blown = { x: tx, y: ty };
        }
      }
      continue;
    }
    m.x += (dx / dist) * step;
    m.y += (dy / dist) * step;
    if (m.flat) { // the Panzerfaust: almost a straight line to the target, only a slight arch (height FLAT.arch of the way, at most FLAT.max)
      const k = Math.min(1, Math.max(0, 1 - (dist - step) / Math.max(1, m.d0))), h = Math.min(FLAT.max, m.d0 * FLAT.arch);
      m.z = 14 + (tz - 14) * k + 4 * h * k * (1 - k);
    } else m.z += (dz / dist) * step;
  }
  b.missiles = b.missiles.filter((m) => !m.done);
}

/** Only for the picture: a soldier a tank shell kills is flung back (game.js). */
function thrown(o, x, y) {
  if (o.t === "sol" && o.hp <= 0) o.blown = { x, y, tank: 1 };
}

/** Blast of a tank shell around the point where it burst; `hit` already took the full shell. */
export function splash(b, s, x, y, hit, ev) { // exported for test/armor.test.ts
  const sp = s.mas && b.research?.[own(s)]?.stahl ? { ...MAS_SPLASH, r: MAS_SPLASH.r * 1.2 } : s.mas ? MAS_SPLASH : TANK_SPLASH; // Schwerer Stahl: +20 % splash radius
  const r = sp.r * (eventRules(b).blast ?? 1);
  if (ev) cityBlast(b, x, y, r + 20, s.dm, ev);
  for (const o of b.units) {
    if (o === hit || o.team === s.team || o.dead || o.home || UNITS[o.t].air || len(o.x - x, o.y - y) > r) continue;
    damage(b, o, s.dm * splashOf(b, o, hit, sp.share), s.src);
    o.lh = { x, y };
    thrown(o, x, y);
  }
}

/** Radius at which a bullet hits: the hit body of tanks and emplacements in the real-time game, else the old radius. */
function hitR(b, o) { return b.rt && (UNITS[o.t].bld || UNITS[o.t].armor) ? HB[o.t] * 0.8 || UNITS[o.t].rad : UNITS[o.t].rad; }
function moveBullets(b, dt, ev) {
  // bullets fly only a few units per step: look at the cells along that way, not at everybody
  let grid = null;
  const near = [];
  if (GRID.on && b.rt && b.bullets.length && b.units.length > 48) {
    grid = makeGrid(100, b.w);
    b.units.forEach((o, i) => { if (!o.dead && !o.home) gridAdd(grid, o.x, o.y, i); });
  }
  let byId = null; // for the bullets that follow their target (all guns)
  for (const s of b.bullets) {
    if (s.tg !== undefined) {
      byId ??= new Map(b.units.map((o) => [o.id, o]));
      const o = byId.get(s.tg);
      if (!o || o.dead || o.home || o.hp <= 0) { s.l = -1; continue; } // the target is gone: the bullet goes with it, it never hits anyone else
      {
        const dx = o.x - s.x, dy = o.y - s.y, dd = len(dx, dy), sp = len(s.vx, s.vy) || 1;
        const hr = hitR(b, o); // a big body (tank, nest) is hit on its surface, not at its middle
        if (dd <= sp * dt + hr) { // arrives this step: a sure hit
          const ix = hr > UNITS[o.t].rad + 1 && dd > 0 ? o.x - (dx / dd) * hr * 0.85 : o.x, iy = hr > UNITS[o.t].rad + 1 && dd > 0 ? o.y - (dy / dd) * hr * 0.85 : o.y;
          s.px = s.x; s.py = s.y; s.x = ix; s.y = iy; s.l = -1;
          damage(b, o, s.dm, s.src);
          o.lh = { x: o.x - s.vx, y: o.y - s.vy };
          if (s.big) { thrown(o, o.x, o.y); splash(b, s, o.x, o.y, o, ev); } // a tank shell still bursts around the target
          ev.push({ k: "hit", x: ix, y: iy, z: s.zt ?? 10, big: s.big || s.rk, tank: s.big, mas: s.mas, zar: s.zar, kp: s.kp, ...(s.pfs ? { pfs: 1 } : {}), team: s.team, sm: !s.big && !s.rk && !s.mas && !UNITS[o.t].armor ? 1 : undefined }); // sm: a small-calibre bullet in an unarmoured body (the sound of the hit)
          continue;
        }
        s.vx = (dx / dd) * sp; s.vy = (dy / dd) * sp;
        if (s.zt !== undefined) { const dz = (s.zt - s.z) * Math.min(1, (sp * dt) / dd); s.z += dz; s.vz = dz / dt; } // from the raised gun to the height of the target
        s.px = s.x; s.py = s.y; s.x += s.vx * dt; s.y += s.vy * dt;
        s.l = Math.max(s.l - dt, dt); // flies until it arrives
        continue;
      }
    }
    s.px = s.x;
    s.py = s.y;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.l -= dt;
    if (s.big) {
      s.vz -= TANK_G * dt;
      s.z += s.vz * dt;
      if (s.z <= 0) {
        s.l = -1;
        ev.push({ k: "ground", x: s.x, y: s.y });
        splash(b, s, s.x, s.y, null, ev);
        continue;
      }
    }
    const sx = s.x - s.px;
    const sy = s.y - s.py;
    const L2 = sx * sx + sy * sy || 1;
    if (grid) {
      near.length = 0;
      const pad = 24; // wider than the widest unit
      for (let x = grid.col(Math.min(s.px, s.x) - pad); x <= grid.col(Math.max(s.px, s.x) + pad); x++)
        for (let y = grid.row(Math.min(s.py, s.y) - pad); y <= grid.row(Math.max(s.py, s.y) + pad); y++)
          for (const i of grid.cells[x * grid.rows + y] ?? []) near.push(i);
      near.sort((p, q) => p - q); // the first unit in the list takes the hit, as before
    }
    for (let n = 0, end = grid ? near.length : b.units.length; n < end; n++) {
      const o = b.units[grid ? near[n] : n];
      if (o.dead || o.home || o.team === s.team || o.hp <= 0 || (s.ng && UNITS[o.t].air) || (s.air && !UNITS[o.t].air)) continue;
      const rr = hitR(b, o) + 1.5;
      let q = ((o.x - s.px) * sx + (o.y - s.py) * sy) / L2;
      q = q < 0 ? 0 : q > 1 ? 1 : q;
      const hx = s.px + sx * q;
      const hy = s.py + sy * q;
      if ((o.x - hx) * (o.x - hx) + (o.y - hy) * (o.y - hy) > rr * rr) continue;
      damage(b, o, s.dm, s.src);
      o.lh = { x: o.x - s.vx, y: o.y - s.vy };
      if (s.big) { thrown(o, hx, hy); splash(b, s, hx, hy, o, ev); }
      s.l = -1;
      ev.push({ k: "hit", x: hx, y: hy, big: s.big || s.rk, mas: s.mas, zar: s.zar, kp: s.kp, ...(s.pfs ? { pfs: 1 } : {}), team: s.team, sm: !s.big && !s.rk && !s.mas && !UNITS[o.t].armor ? 1 : undefined });
      break;
    }
  }
  b.bullets = b.bullets.filter((s) => s.l > 0);
}

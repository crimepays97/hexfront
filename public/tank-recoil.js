// tank-recoil.js - how a tank and the howitzer of an emplacement move when they fire (Bene 22.12.2026). Looks only, nothing the rules read.
// After the reference: the barrel is thrown back at once and glides forward again, rises to its loading angle, the empty case drops out of the
// back of the turret, then the barrel comes down on the target. On top of it the shot rocks the hull on its springs. The heavy ones
// (Zar, Mastodon) overdo it on purpose.
// Everything is a function of the time since the shot, read from the reload time u.cd: a paused game stands still, a fast one runs faster.

/** Per tank, in model units (45 = length of a battle tank) and radians: slide = way of the barrel, back = seconds until it is forward again,
 *  lift = loading angle, push = the hull thrown back, roll = seconds until it stands where it stood, tilt = rocking, w / z = its pace and damping,
 *  half = half the track on the ground (the hull rocks on its end and does not sink in), shell = [length, radius], out = speed of the case [back, up]. */
export const RECOIL = {
  kol: { slide: 7, back: 0.55, lift: 0.075, push: 2.6, roll: 0.7, tilt: 0.05, w: 10, z: 3.4, half: 15, shell: [6.5, 0.85], out: [24, 16] },
  shm: { slide: 5, back: 0.5, lift: 0.085, push: 2.8, roll: 0.7, tilt: 0.055, w: 10, z: 3.2, half: 14, shell: [5.5, 0.75], out: [22, 15] },
  plz: { slide: 7.5, back: 0.65, lift: 0.075, push: 3.2, roll: 0.8, tilt: 0.06, w: 9, z: 2.8, half: 15, shell: [6.5, 0.9], out: [24, 16] },
  zar: { slide: 10, back: 0.8, lift: 0.1, push: 8, roll: 1.15, tilt: 0.125, w: 7.6, z: 2.1, half: 16, shell: [8, 1.05], out: [28, 20] },
  mas: { slide: 15, back: 1.05, lift: 0.1, push: 15, roll: 1.6, tilt: 0.14, w: 6.4, z: 1.8, half: 20, shell: [10, 1.4], out: [52, 26] },
};
export const EJECT_AT = 0.95; // seconds after the shot
export const DONE = 2.8; // seconds: everything stands still again, before the fastest tank fires the next shot

const smooth = (x) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
/** The barrel: 0 = forward, 1 = all the way back. */
export const slideAt = (R, a) => (a <= 0 ? 0 : a < 0.07 ? Math.sin((a / 0.07) * Math.PI / 2) : 1 - smooth((a - 0.07) / R.back));
/** The loading angle, 0..1: up after the shot, held while loading, slowly down again. */
export const liftAt = (a) => smooth((a - 0.12) / 0.42) * (1 - smooth((a - 1.25) / 1.3));
/** The hull thrown back, 0..1, creeping forward again. */
export const pushAt = (R, a) => (a <= 0 ? 0 : a < 0.1 ? smooth(a / 0.1) : (1 - smooth((a - 0.1) / R.roll)));
/** The hull rocking on its springs, about -1..1: the end it fires over goes up first, then dips. */
export const tiltAt = (R, a) => (a <= 0 || a >= DONE ? 0 : (1 - Math.exp(-a * 26)) * Math.exp(-a * R.z) * Math.cos(R.w * Math.max(0, a - 0.08)) * (1 - smooth((a - DONE + 0.6) / 0.6)));

/** Seconds since the last shot of unit u, or -1. m (the model's entry) remembers the reload time as it was right after the shot. */
export function shotAge(m, u, full) {
  const cd = u.cd;
  if (cd === undefined) return -1;
  if (m.rcCd === undefined) m.rcTop = u.fa !== undefined && cd > 0 ? Math.max(full, cd) : 0; // first seen in the middle of a reload
  else if (cd > m.rcCd + 0.5) { m.rcTop = cd; m.rcOut = false; }
  m.rcCd = cd;
  return m.rcTop > 0 ? m.rcTop - cd : -1;
}

/** Poses barrel and hull; called by poseUnit after the hull has its level pose. S = size of a model unit, sc = scale of the group.
 *  d.piv = [x, height] of the trunnions in the turret group. Sets m.eject once, when the case is due. */
export function poseRecoil(m, d, u, full, S, sc, still) {
  const R = RECOIL[u.t], a = shotAge(m, u, full), gp = m.group;
  if (still || a < 0 || a >= DONE) { d.bg.position.set(0, 0, 0); d.bg.rotation.z = 0; return; }
  // barrel: turned about its trunnions, slid along its own axis
  const th = m.lod ? 0 : R.lift * liftAt(a), sl = m.lod ? 0 : R.slide * slideAt(R, a) * S, c = Math.cos(th), s = Math.sin(th), [px, py] = d.piv; // far stage: the parts are drawn from one baked template
  d.bg.rotation.z = th;
  d.bg.position.set(px - (px * c - py * s) - sl * c, py - (px * s + py * c) - sl * s, 0);
  // hull: away from the shot, whichever way the turret looks
  const ta = d.tg.rotation.y, p = R.push * pushAt(R, a) * S * sc, k = R.tilt * tiltAt(R, a);
  gp.translateX(-p * Math.cos(ta)); gp.translateZ(p * Math.sin(ta));
  gp.rotateZ(k * Math.cos(ta)); gp.rotateX(k * Math.sin(ta));
  gp.position.y += Math.abs(Math.sin(k)) * R.half * S * sc;
  if (a >= EJECT_AT && !m.rcOut) { m.rcOut = true; if (a < EJECT_AT + 0.4 && !m.lod) m.eject = true; }
}

/** The howitzer of the artillery emplacement (Bene 22.12.2026, after films of heavy guns): the barrel is back after 0.15 s, glides forward for a good
 *  second and a half, first quickly, then ever slower; the mounting is pressed into the ground and trembles, the crew ducks away. */
export const GUN = { slide: 8.5, snap: 0.15, back: 1.65, dip: 0.55, tilt: 0.045, shake: 0.03, w: 19, z: 3.6 };
/** 0 = barrel forward, 1 = all the way back. */
export const gunSlide = (a) => (a <= 0 ? 0 : a < GUN.snap ? Math.sin((a / GUN.snap) * Math.PI / 2) : 1 - smooth(Math.min(1, (a - GUN.snap) / GUN.back) ** 0.72));
/** The crew: 1 = ducked away from the blast. */
export const flinchAt = (a) => (a <= 0 ? 0 : smooth(a / 0.1) * (1 - smooth((a - 0.3) / 1)));
/** Poses the howitzer; its crew reads m.shot (seconds since the shot, -1 = none) in model-artillery.js. */
export function poseGun(m, d, u, full, S, still) {
  const a = shotAge(m, u, full), on = !still && a >= 0 && a < DONE; m.shot = still ? -1 : a;
  const k = on ? Math.exp(-a * GUN.z) * (1 - smooth((a - DONE + 0.6) / 0.6)) : 0, th = GUN.shake * k * Math.sin(a * GUN.w), sl = on ? GUN.slide * gunSlide(a) * S : 0;
  const c = Math.cos(th), s = Math.sin(th), [px, py] = d.piv, dx = d.ec * c - d.es * s, dy = d.ec * s + d.es * c; // the direction of the barrel, trembling about its trunnions
  d.bg.rotation.z = th;
  d.bg.position.set(px - (px * c - py * s) - sl * dx, py - (px * s + py * c) - sl * dy, 0);
  d.tg.rotation.z = GUN.tilt * k * Math.sin(a * GUN.w * 0.6);
  d.tg.position.y = -GUN.dip * S * k * (on ? smooth(a / 0.06) : 0);
}

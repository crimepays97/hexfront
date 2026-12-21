import { describe, it, expect } from "vitest";
import { RECOIL, GUN, DONE, EJECT_AT, slideAt, liftAt, pushAt, tiltAt, gunSlide, flinchAt, shotAge, poseRecoil, poseGun } from "../public/tank-recoil.js";
import { UNITS } from "../public/sim.js";

const group = () => { const o: any = { p: { x: 0, y: 0, z: 0 }, r: { x: 0, y: 0, z: 0 }, scale: { x: 1 } }; o.position = { ...o.p, set(x: number, y: number, z: number) { o.position.x = x; o.position.y = y; o.position.z = z; } }; o.rotation = { ...o.r }; o.translateX = (v: number) => { o.position.x += v; }; o.translateZ = (v: number) => { o.position.z += v; }; o.rotateZ = (v: number) => { o.rotation.z += v; }; o.rotateX = (v: number) => { o.rotation.x += v; }; return o; };

describe("recoil of tanks and howitzer (looks only)", () => {
  it("every cannon tank has an entry, and the motion ends before the next shot", () => {
    for (const k of ["kol", "zar", "shm", "plz", "mas"]) { expect((RECOIL as any)[k]).toBeTruthy(); expect(DONE).toBeLessThan((UNITS as any)[k].cd / 1.15); } // 1.15: the boss at home
    expect(DONE).toBeLessThan((UNITS as any).mor.cd * 0.9);
  });
  it("all curves are smooth, start at rest and end at rest", () => {
    const R: any = RECOIL, curves: [string, (a: number) => number][] = [["lift", liftAt], ["gun", gunSlide], ["flinch", flinchAt]];
    for (const k of Object.keys(R)) curves.push([k + " slide", (a) => slideAt(R[k], a)], [k + " push", (a) => pushAt(R[k], a)], [k + " tilt", (a) => tiltAt(R[k], a)]);
    for (const [name, f] of curves) {
      expect(Math.abs(f(0)), name).toBeLessThan(0.01); expect(Math.abs(f(DONE)), name).toBeLessThan(0.01);
      for (let a = 0; a < DONE; a += 0.002) expect(Math.abs(f(a + 0.002) - f(a)), name + " at " + a).toBeLessThan(0.06); // no jumps
    }
  });
  it("the heavy tanks overdo it", () => {
    const R: any = RECOIL;
    for (const h of ["zar", "mas"]) for (const l of ["kol", "shm", "plz"]) { expect(R[h].push).toBeGreaterThan(2 * R[l].push); expect(R[h].tilt).toBeGreaterThan(1.9 * R[l].tilt); }
  });
  it("starts with the shot, throws out one case, stands still again; nothing in performance mode", () => {
    const run = (still: boolean) => {
      const m: any = { group: group() }, d: any = { tg: group(), bg: group(), piv: [1, 1] }, u: any = { t: "mas", cd: 0 }; let ej = 0, far = 0;
      for (let i = 0; i < 300; i++) {
        if (i === 10) u.cd = 5.8; else if (u.cd > 0) u.cd -= 1 / 60;
        m.group.position.set(0, 0, 0); m.group.rotation.z = m.group.rotation.x = 0;
        poseRecoil(m, d, u, 5.8, 1, 1, still); far = Math.min(far, m.group.position.x); if (m.eject) { ej++; m.eject = false; expect(5.8 - u.cd).toBeGreaterThanOrEqual(EJECT_AT); }
        if (i < 10) expect(m.group.position.x).toBe(0);
      }
      expect(Math.abs(m.group.position.x) + Math.abs(d.bg.position.x) + Math.abs(d.bg.rotation.z)).toBeLessThan(1e-6);
      return [ej, far];
    };
    const [ej, far] = run(false); expect(ej).toBe(1); expect(far).toBeLessThan(-RECOIL.mas.push * 0.9);
    expect(run(true)).toEqual([0, 0]);
  });
  it("a unit that was built with a loaded reload time but never fired does not recoil", () => {
    expect(shotAge({}, { cd: 3 }, 5)).toBe(-1); expect(shotAge({}, { cd: 3, fa: 1 }, 5)).toBe(2);
  });
  it("the howitzer slides back along its steep barrel", () => {
    const m: any = {}, d: any = { tg: group(), bg: group(), piv: [2.5, 8.6], ec: Math.cos(1.36), es: Math.sin(1.36) };
    poseGun(m, d, { t: "mor", cd: 5.33 - GUN.snap, fa: 1 }, 5.33, 1, false);
    expect(d.bg.position.y).toBeLessThan(-GUN.slide * 0.9); expect(m.shot).toBeCloseTo(GUN.snap);
  });
});

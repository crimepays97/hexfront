import { describe, expect, it } from "vitest"
import { createRt, RT, rtAdvance } from "../public/rt.js"
import { cacheSizes, statsFor, UNITS } from "../public/sim.js"
import { PLAYABLE_IDS } from "../public/factions.js"
import { RESEARCH_KEYS } from "../public/research-tree.js"

// Grundregel-Test (docs/regeln/): feste Zufallssaat, jede spielbare Fraktion gegen jede, alle Forschungen an, einige tausend Takte.
// Prueft nur, was IMMER gelten muss: endliche Zahlen, Tempo/Reichweite/Schaden in Grenzen, und dass dieselbe Einheit zweimal
// hintereinander dieselbe Werte-Tabelle bekommt (ein neues Objekt je Aufruf liess frueher die Zwischenspeicher ohne Ende wachsen).
const MAX_SPEED = 1500, MAX_RANGE = 6000, MAX_DMG = 100000
const num = (v: unknown) => typeof v === "number" && Number.isFinite(v)

const run = (fa: string, fb: string, seed: number, ticks: number, research: boolean) => {
  const b: any = createRt(seed, { factions: [fa, fb] })
  b.money = [5e7, 5e7]; b.chips = [1e7, 1e7]; b.oil = [1e4, 1e4]
  if (research) for (const t of [0, 1]) for (const k of RESEARCH_KEYS) b.research[t][k] = true
  const seen: any[] = []
  for (const t of [0, 1]) b.queue[t] = { kol: 2, sol: 4 }
  for (let at = RT.ticks; at <= RT.ticks + ticks; at += 400) {
    rtAdvance(b, at)
    for (const t of [0, 1]) b.queue[t] = { kol: 1, sol: 2 }
    seen.push(b.units.length)
  }
  return { b, seen }
}

describe("Grundregeln der Simulation", () => {
  for (const research of [false, true]) {
    it(`Fraktionen gegeneinander, Forschung ${research ? "an" : "aus"}: Werte endlich und in Grenzen, stabile Werte-Tabellen`, () => {
      let checked = 0
      for (const [i, fa] of PLAYABLE_IDS.entries()) for (const fb of PLAYABLE_IDS.slice(i)) {
        const { b } = run(fa, fb, 11 + i, 1600, research)
        for (const u of b.units) {
          expect(num(u.x) && num(u.y) && num(u.hp), `${fa}/${fb} ${u.t}: Lage oder Leben ungueltig`).toBe(true)
          if (u.roof !== undefined || u.gar !== undefined) continue
          checked++
          const s = statsFor(b, u), again = statsFor(b, u)
          expect(s, `${fa}/${fb} ${u.t}: statsFor liefert je Aufruf ein neues Objekt`).toBe(again)
          if (!UNITS[u.t]?.bld) expect(s.s >= 0 && s.s <= MAX_SPEED, `${fa}/${fb} ${u.t}: Tempo ${s.s}`).toBe(true)
          expect(s.r >= 0 && s.r <= MAX_RANGE, `${fa}/${fb} ${u.t}: Reichweite ${s.r}`).toBe(true)
          expect(s.d >= 0 && s.d <= MAX_DMG, `${fa}/${fb} ${u.t}: Schaden ${s.d}`).toBe(true)
        }
        for (const m of b.money) expect(num(m), `${fa}/${fb}: Geld ungueltig`).toBe(true)
      }
      expect(checked, "der Test hat keine Einheiten gesehen").toBeGreaterThan(50)
    }, 60000)
  }

  it("bleibt bei gleicher Saat gleich (gleiche Ausgangslage, gleiches Ergebnis)", () => {
    const a = run("krasny", "cartel", 5, 800, true).b, c = run("krasny", "cartel", 5, 800, true).b
    expect(a.units.map((u: any) => [u.t, Math.round(u.x), Math.round(u.y), u.hp])).toEqual(c.units.map((u: any) => [u.t, Math.round(u.x), Math.round(u.y), u.hp]))
    expect(a.money).toEqual(c.money)
  }, 30000)

  it("Zwischenspeicher wachsen nach dem Warmlauf nicht mehr (Forschungs-Tempo, Fraktions-Tempo, Reichweite)", () => {
    // der Fehler von frueher: statsFor baute je Aufruf ein neues Soldatenobjekt, SPEEDY wuchs ohne Ende
    const warm = () => { for (const [i, fa] of PLAYABLE_IDS.entries()) for (const fb of PLAYABLE_IDS.slice(i)) run(fa, fb, 3 + i, 800, true) }
    warm()
    const before = cacheSizes()
    run("krasny", "cartel", 99, 3000, true); run("freedom", "aegis", 98, 3000, true); warm()
    expect(cacheSizes()).toEqual(before)
  }, 60000)

  it("Forschungs-Tempo veraendert den echten Tempo-Wert der Einheit (Schmuggler +10, Sturmsoldat +10, Walze +10 %)", () => {
    const b: any = createRt(1, { factions: ["cartel", "krasny"] })
    const smu = { t: "sol", w: "smu", team: 0 }, ak = { t: "sol", w: "ak", team: 0 }, zar = { t: "zar", team: 1 }
    const base = [smu, ak, zar].map((u) => statsFor(b, u).s)
    // wie im Spiel (rt.js, Forschung kaufen): das Forschungs-Objekt wird ERSETZT, nie veraendert; der Zwischenspeicher haengt an seiner Identitaet
    b.research = [{ ...b.research[0], fracht: true, combat: true }, { ...b.research[1], walze: true }]
    const up = [smu, ak, zar].map((u) => statsFor(b, u).s)
    expect(up[0]).toBe(base[0] + 10)
    expect(up[1]).toBe(base[1] + 10)
    expect(up[2]).toBeCloseTo(base[2] * 1.1, 6)
    expect(statsFor(b, smu)).toBe(statsFor(b, smu)) // dieselbe Tabelle bei jedem Aufruf: kein Zwischenspeicher-Wachstum
  })
})

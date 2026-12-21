import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

// Sonderfall-Zaehler (docs/regeln/neue-mechanik.md): zaehlt, wie oft das Spielverhalten nach einer bestimmten Einheit, Karte oder Fraktion
// fragt (`u.t === "kol"`, `u.card === "rek"`, `fac === "cartel"`). Diese Zahl darf nicht still wachsen: jede neue Abfrage ist ein Sonderfall
// mehr, der mit allen anderen zusammentreffen kann.
//
// Steigt die Zahl, schlaegt der Test an. Dann zuerst fragen, ob sich das Ziel ueber einen vorhandenen Grundwert oder eine Datentabelle
// erreichen laesst (Reihenfolge der Mittel). Bleibt der Sonderfall noetig: Begruendung und die drei unangenehmsten geprueften Faelle ins
// Paket schreiben, dann die Grenze unten auf die neue Zahl setzen (im selben Commit). Sinkt die Zahl, die Grenze mit senken.
// Gewollte, unterschiedliche Spielstile der Fraktionen sind kein Fehler; geprueft wird nur, dass sie sauber und mit Balance-Check gebaut sind.
const BUDGET: Record<string, number> = { "public/sim.js": 131, "public/rt.js": 11 }

const SPECIAL = /\b(?:u|a|b|d|x|e|o)\.(?:t|card|w) === "[a-z0-9]+"|(?:fac|faction|f)\w*\s*(?:===|==)\s*["'](?:aegis|cartel|krasny|freedom|aurora)["']|\.(?:t|card) === ["'][a-z0-9]+["']/g

describe("Sonderfall-Budget im Spielverhalten", () => {
  for (const [file, max] of Object.entries(BUDGET)) {
    it(`${file}: hoechstens ${max} Abfragen auf bestimmte Einheit/Karte/Fraktion`, () => {
      const n = (readFileSync(file, "utf8").match(SPECIAL) ?? []).length
      expect(n, `${n} Sonderfall-Abfragen, erlaubt ${max}: siehe Kommentar oben in test/spezialfall-budget.test.ts`).toBeLessThanOrEqual(max)
      expect(n, `nur ${n} gefunden, Grenze ${max} zu hoch: bitte senken`).toBeGreaterThanOrEqual(max - 5)
    })
  }
})

import { readFileSync } from "node:fs"
import { expect, it } from "vitest"
// @ts-ignore: Werkzeug ohne Typen
import { build } from "../tools/wertquellen.mjs"

// docs/regeln/wertquellen.md wird aus dem Code erzeugt. Kommt eine Quelle fuer einen Wert dazu (Fraktion, Forschung, Stufe),
// aendert sich der Text; dann `node tools/wertquellen.mjs` ausfuehren, die Stapelung pruefen (neue-mechanik.md, Punkt 4) und die Datei mit einchecken.
it("Stapel-Tabelle der Wertquellen passt zum Code", () => {
  const norm = (s: string) => s.replace(/\r\n/g, "\n")
  expect(norm(readFileSync("docs/regeln/wertquellen.md", "utf8")), "wertquellen.md veraltet: node tools/wertquellen.mjs").toBe(norm(build()))
})

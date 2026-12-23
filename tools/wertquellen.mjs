// Stapel-Tabelle der Wertquellen (docs/regeln/neue-mechanik.md, Punkt 4): erzeugt docs/regeln/wertquellen.md aus dem Code.
// Aufruf: node tools/wertquellen.mjs          (schreibt die Datei)
//         test/wertquellen.test.ts            (prueft, dass die Datei zum Code passt)
import { writeFileSync } from "node:fs"
import { statSources } from "../public/sim.js"
import { FACTION_IDS, facMods } from "../public/factions.js"

const fmt = (m) => Object.entries(m).map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : v}`).join(", ")

export function build() {
  const { RSTAT, FORT_LV, FORT_STATS } = statSources()
  const base = facMods(null)
  const out = [
    "# Wertquellen (erzeugt, nicht von Hand ändern)",
    "",
    "Erzeugt von `node tools/wertquellen.mjs` aus dem Code. Ein Test (`test/wertquellen.test.ts`) schlägt an, wenn diese Datei nicht mehr zum Code passt. Kommt eine Quelle für einen Wert dazu, erscheint sie hier und die Stapelung (Reihenfolge, Obergrenze) wird geprüft (`neue-mechanik.md`, Punkt 4).",
    "",
    "Reihenfolge, in der `statsFor` (public/sim.js) die Quellen auf einen Wert anwendet: Grundwerte (UNITS, WEAPONS) → Fraktions-Tempo → Fraktions-Reichweite → Rekruten → Befestigungsstufe → Dach/Garnison (Reichweite) → Napalm → Forschung (Tabelle unten).",
    "",
    "## Fraktion (facMods, Abweichung vom Standard)",
    "",
    "| Fraktion | Abweichungen |",
    "|---|---|",
    ...FACTION_IDS.map((f) => { const x = facMods(f), d = Object.fromEntries(Object.entries(x).filter(([k, v]) => v !== base[k])); return `| ${f} | ${fmt(d) || "keine"} |` }),
    "",
    "## Forschung (RSTAT: Einheit oder Karte → Forschung → Wirkung)",
    "",
    "`s` = Tempo plus, `sm` = Tempo mal, `r` = Reichweite plus, `dm` = Schaden mal, `cdm` = Wartezeit mal, `set` = setzt Werte.",
    "",
    "| Einheit/Karte | Forschung | Wirkung |",
    "|---|---|---|",
    ...Object.entries(RSTAT).flatMap(([u, list]) => list.map(([rk, m]) => `| ${u} | ${rk} | ${fmt(m)} |`)),
    "",
    "## Befestigungsstufe (FORT_LV, Faktoren auf Leben, Schaden, Reichweite, Wartezeit)",
    "",
    "| Stufe | Faktoren |",
    "|---|---|",
    ...FORT_LV.map((f, i) => (f ? `| ${i} | ${fmt(f)} |` : null)).filter(Boolean),
    "",
    "## Feste Werte je Stufe (FORT_STATS: ersetzen Schaden und Reichweite aus den Faktoren)",
    "",
    "| Stellung | Stufe | Werte |",
    "|---|---|---|",
    ...Object.entries(FORT_STATS).flatMap(([k, m]) => Object.entries(m).map(([lv, v]) => `| ${k} | ${lv} | ${fmt(v)} |`)),
    "",
  ]
  return out.join("\n")
}

if (process.argv[1] && process.argv[1].endsWith("wertquellen.mjs")) {
  writeFileSync(new URL("../docs/regeln/wertquellen.md", import.meta.url), build())
  console.log("docs/regeln/wertquellen.md geschrieben")
}

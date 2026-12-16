# Paket: Holo-Prototyp (three.js)

Branch: `proto/holo-three` (von `main`, Stand `0f064c7`). Nur lokal, nicht gepusht. Das laufende Spiel wird nicht angefasst.

## PIG

- **Problem:** Das Spiel ist 2,5D auf einem Canvas. Ein Hologramm-Look wie im Dejarik-Brett aus Star Wars (durchscheinend, leuchtend, freie Kamera) lässt sich so nur mühsam zeichnen.
- **Intent:** Sehen, ob three.js diesen Look trägt, bevor jemand die bestehende Darstellung ersetzt.
- **Goal:** Eine eigene Seite `public/holo.html` zeigt ein rundes Brett und acht Figuren aus Grundformen im Holo-Stil, mit freier Kamera und einem Demo-Kampf. Keine Verbindung zu Server, Regeln oder `sim.js`.

## Stand

- 12.12.2026: Gebaut und im Browser angesehen. three.js 0.170.0 kommt per Import-Map von unpkg, nichts im Repo heruntergeladen.
- Aufruf lokal: `npm run dev`, dann `http://localhost:8787/holo.html`. Tasten 1, 2, 3 oder die Knöpfe unten wechseln die Ansicht.

## Was der Prototyp zeigt

1. **Tisch:** Ein fester Hologramm-Tisch wie im Star-Wars-Bild: achteckig, dunkles Metall, acht Bedienblöcke mit bunten Tasten, in der Mitte ein leuchtender Projektor mit Kuppel. Von dort geht ein Lichtkegel nach oben.
2. **Insel:** Das Schlachtfeld ist eine kleine schwebende Insel, komplett Hologramm (Rand-Leuchten, Scanlinien, Flackern), mit Ringen und Sektoren als Brettmuster und einer zackigen Fels-Unterseite. Sie schwebt leicht auf und ab.
3. **Einheiten:** Die fünf Einheiten aus dem Spiel, aus Quadern und Zylindern nach den Maßen von `drawUnit` in `game.js`: Infanterie, Kampfpanzer, Artillerie-Stellung (Gebäude, steil geneigtes Rohr), Hubschrauber (schwebt, Rotor dreht), Flugabwehr (Radar dreht). Werte im Katalog stammen live aus `sim.js`.
4. **Basis-Gebäude:** Alles aus `mkbase`: Sandsackwälle, Bunker, vier Wachtürme, Hauptgebäude mit drehendem Radar, zwei Unterkünfte, zwei Hangars, Container, Tanks, Laternen, Fahne. Im Kampf als kompakte Version an den Inselrändern, in der Basis-Ansicht groß.
5. **Ansichten:** 1 Kampf (Demo mit Schüssen, Treffer-Blitz, Auflösen), 2 Einheiten (Katalog mit Kosten, HP, Schaden, Reichweite), 3 Basis (dreht sich langsam).

## Offen für eine echte Umsetzung

- three.js müsste mit einem Bündelwerkzeug (z. B. Vite) ins Projekt, damit Cloudflare es ohne CDN ausliefert.
- Die Darstellung des Spiels (`public/game.js`) müsste auf three.js umgestellt werden. Server, Regeln und `sim.js` bleiben unverändert.
- Echte Positionen aus der Simulation statt Demo-Schleife, Platzieren per Klick auf das Brett, Touch-Bedienung.
- Thema klären: Holo-Schach oder zweiter Darstellungsmodus neben dem Wüstenkrieg.

- 17.12.2026 entfernt: Prototyp-Dateien `holo.html`, `holo.js`, `holo-models.js` (Ben: Hologramm-Reste komplett raus; im Git-Verlauf wiederherstellbar).

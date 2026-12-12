# Paket: Holo-Prototyp (three.js)

Branch: `proto/holo-three` (von `main`, Stand `0f064c7`). Nur lokal, nicht gepusht. Das laufende Spiel wird nicht angefasst.

## PIG

- **Problem:** Das Spiel ist 2,5D auf einem Canvas. Ein Hologramm-Look wie im Dejarik-Brett aus Star Wars (durchscheinend, leuchtend, freie Kamera) lässt sich so nur mühsam zeichnen.
- **Intent:** Sehen, ob three.js diesen Look trägt, bevor jemand die bestehende Darstellung ersetzt.
- **Goal:** Eine eigene Seite `public/holo.html` zeigt ein rundes Brett und acht Figuren aus Grundformen im Holo-Stil, mit freier Kamera und einem Demo-Kampf. Keine Verbindung zu Server, Regeln oder `sim.js`.

## Stand

- 12.12.2026: Prototyp gebaut und im Browser angesehen. three.js 0.170.0 kommt per Import-Map von unpkg, nichts im Repo heruntergeladen.
- Aufruf lokal: `npm run dev`, dann `http://localhost:8787/holo.html`.

## Was der Prototyp zeigt

1. Brett mit 12 Sektoren, 4 Ringen, leuchtendem Rand und LEDs.
2. Vier Figurentypen aus Kugeln, Zylindern und Kegeln: Kämpfer, Spinne, Hoher, Blob. Ein Holo-Shader für alle (Rand-Leuchten, Scanlinien, Flackern).
3. Zwei Teams: Blau und Bernstein, vier gegen vier.
4. Demo-Kampf: Ein Angreifer stürmt vor, der Getroffene blitzt auf und verliert Trefferpunkte, bei null löst er sich auf. Leertaste startet neu.
5. Bloom (Leuchtränder) als Nachbearbeitung, Kamera mit Maus drehen und zoomen.

## Offen für eine echte Umsetzung

- three.js müsste mit einem Bündelwerkzeug (z. B. Vite) ins Projekt, damit Cloudflare es ohne CDN ausliefert.
- Die Darstellung des Spiels (`public/game.js`) müsste auf three.js umgestellt werden. Server, Regeln und `sim.js` bleiben unverändert.
- Echte Positionen aus der Simulation statt Demo-Schleife, Platzieren per Klick auf das Brett, Touch-Bedienung.
- Thema klären: Holo-Schach oder zweiter Darstellungsmodus neben dem Wüstenkrieg.

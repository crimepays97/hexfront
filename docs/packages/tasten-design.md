# Tasten-Design: Bedienfeld am Tischrand (Stand 12.12.2026)

Problem: Die vier Tasten (RUECKGAENGIG, NEUES SPIEL, TEMPO, BEREIT) und das Geld-Feld wirken billig:
bunte Vollflaechen, Segoe-UI-Fettschrift, vier fremde Farben, runde Pillenform.
Intent: Das Bedienfeld soll zum Tablet passen (Monospace, Cyan, dunkle Panels).
Goal: Eine Schrift, eine Farbfamilie, Zustand ueber Leuchten statt ueber Farbwechsel.
Code-Basis: `public/instruments3d.js` (`drawKey`, `STYLE`, `ARMED`, `DOWN`), `public/instruments.js` (`drawSegments`).

## 1. Referenzen (nur Recherche-Befund, keine Lizenzpruefung der Bilder)

1. https://trends.daisyui.com/trend/fui-hud/ : kondensierte Grossbuchstaben fuer Beschriftung, Zahlen monospaced, weite Laufweite nur bei kurzen Labels; Cyan = Daten, Amber = Warnung, Rot = kritisch.
2. https://21st.dev/community/components/isaiahbjork/hud-button : HUD-Tasten mit leuchtendem Rand, Eckenmarken und Status-Farbcode; uebernehmen: Rand leuchtet, Flaeche bleibt dunkel.
3. https://chrislemke.github.io/website_designs/examples/Sci_Fi_Interface.html : abgeschraegte Formen (clip-path), Neon-Rand, jede Taste ein "Befehl"; uebernehmen: Fase statt Rundung.
4. https://www.monotype.com/resources/expertise/do-sci-fi-fonts-work-real-world-future : offene Formen und genug Zeichenabstand schlagen Eurostile-Optik bei der Lesbarkeit; uebernehmen: Laufweite, keine zu duenne Schrift.
5. https://uxdesign.cc/getting-futura-right-in-ui-design-bda5bc17f2ee : Grossbuchstaben nur fuer kurze Labels, leicht erhoehte Laufweite.
6. https://gamedeveloper.com/design/what-to-steal-from-destiny-s-ui : Destiny verzichtet auf Zierrat und Textur, Klarheit geht vor; uebernehmen: keine Verlaeufe/Effekte ohne Aussage.
7. https://80.lv/articles/neon-genesis-evangelion-inspired-diegetic-hud-for-space-game/ : diegetische Anzeigen, die zur Szene gehoeren; passt zum Tisch-Bedienfeld.
8. https://fonts.google.com/specimen/Orbitron/about (und Rajdhani, Oxanium, Chakra Petch, Share Tech Mono bei Google Fonts) : Orbitron nur Ueberschrift und unter 16 px schwach; Share Tech Mono fuer Terminal-/Datenanzeigen; Chakra Petch eckig mit grosszuegiger Laufweite.
Nicht gefunden: belastbare Bildquelle zu Clone-Wars-Ratstisch-Konsolen und zu Halo-Tastenformen (Suchen lieferten nur Fan-Seiten). Dort gilt die Gestaltungsvorgabe unten als eigene Ableitung.

## 2. Vorgabe

### 2.1 Schrift
- **Eine Schrift: Share Tech Mono** (Google Fonts, Lizenz SIL OFL 1.1; Datei `ShareTechMono-Regular.ttf` nach `public/fonts/`, OFL.txt daneben). Grund: Monospace wie das Tablet (`Courier New`), aber kraeftiger und eckiger; Ziffern und Zaehler "1 von 2" laufen gleich breit; gut lesbar in Grossbuchstaben. Lizenz aus eigenem Wissen, vor dem Einchecken auf der Google-Fonts-Seite bestaetigen (Recherche lieferte keine Lizenzzeile).
- Nur ein Schnitt (Regular). Kein `bold` setzen, sonst synthetisches Fett (unsauber); Gewicht kommt ueber Glow.
- Laden: `new FontFace('HexKey', 'url(fonts/ShareTechMono-Regular.ttf)')`, `document.fonts.add`, nach `load()` alle Tasten neu zeichnen (`e.drawn = ''`, dann `redraw`).
- Kette ohne Download als Rueckfall: `'HexKey', ui-monospace, "Cascadia Mono", Consolas, "Courier New", "Microsoft YaHei", monospace`. Eine Kette fuer alle Tasten und das Geld-Feld; `"Segoe UI"`/`Arial` entfallen.
- Alternative bei Bedarf: Chakra Petch (OFL, fetter, eckiger); nur wenn Ben Share Tech Mono zu duenn findet.

### 2.2 Groessen und Abstand (Canvas 320x280 bzw. 512x300 bleiben)
- Beschriftung: Grossbuchstaben, `letterSpacing` 0.08 em (`g.letterSpacing`, Rueckfall: manuell je Zeichen).
- Einzeilig (TEMPO, BEREIT, UNDO, READY): Hoehe 0.20 h, Mitte bei 0.56 h (Platz oben fuer Symbol).
- Zweizeilig (NEUES / SPIEL, RUECK- / GAENGIG): je 0.16 h, Zeilenabstand 0.20 h, Block mittig bei 0.60 h.
- Symbol: 0.30 h hoch, Mitte bei 0.30 h; Randabstand der Schrift mind. 0.12 w.
- Tempo-Zaehler: eigene Zeile "1/2" in 0.14 h bei 0.84 h, Farbe wie Rand, dazu zwei Punkte (siehe 2.6) statt "n von 2" als Satz.
- Mindesthoehe Grossbuchstaben 0.14 h; nie kleiner skalieren als Zeilenbreite zulaesst, lieber Zeile umbrechen.

### 2.3 Tastenform
- Rechteck mit Fase (45 Grad) an den oberen Ecken, Fase 0.10 h; untere Ecken Fase 0.05 h. Keine runde Pille (`roundRect ... h * 0.12` entfaellt).
- Rahmen 0.025 h, Innenrahmen 0.04 h innen mit 35 % Deckkraft (Doppellinie wie Tablet-Panels).
- Eckenmarken: vier kurze L-Winkel (0.09 h Schenkel, 0.012 h stark) in Randfarbe, ausserhalb der Fase gezeichnet.
- Flaeche: flach `#06141b` (aktiv: `#0a2a36`), nur ein sehr schwacher Verlauf (oben +6 % Helligkeit). Kein starker Verlauf `shade(-0.28)`.
- Optional: Scanlinien `rgba(79,230,255,.06)` alle 3 px, wie `#tablet`.

### 2.4 Farbrollen je Zustand (alle Tasten gleich, keine Tastenfarben mehr)
| Zustand | Flaeche | Rand/Symbol | Schrift | Glow |
|---|---|---|---|---|
| locked | `#0a1217` | `#1d3a44` | `#3d6572` | keiner |
| armed | `#06141b` | `#2cc4e6` | `#4fe6ff` | blur 8, `#2cc4e6`, Atmen 0.7 bis 1.0 |
| down / pressed (gedrueckt) | `#0a2a36` | `#9ff6ff` | `#bff3ff` | blur 12, Kappe sinkt |
| waiting (BEREIT wartet) | `#1c1608` | `#e0b04a` | `#ffd98a` | blur 10, Amber |
| both (beide bereit) | `#06201a` | `#3dff9a` | `#aaffd4` | blur 14, Gruen |
| active (z. B. Tempo laeuft) | `#0a2a36` | `#bff3ff` | `#ffffff` | blur 16, Puls 1.0 bis 1.12 |
Tablet-Farben: `--t-line #2cc4e6`, `--t-tx #4fe6ff`, `--t-hi #bff3ff`, `--t-glow #9ff6ff`. Amber nur fuer "wartet", Gruen nur fuer "beide bereit" (Geld-LED ist ebenfalls gruen, passt).

### 2.5 Leuchten und Druck
- Glow: `g.shadowColor` = Randfarbe, `shadowBlur` 8 bis 16 (nur Rand und Schrift, nicht Flaeche). Die Material-Helligkeit (`topM.color.setScalar`) bleibt fuer Atmen/Hover, aber Hover-Faktor 1.22 auf 1.12 senken (sonst ausgewaschen).
- Druck: Kappe sinkt wie bisher (`KEY_H * 0.55`, Faktor 0.35), zusaetzlich Rand auf `#9ff6ff` und Glow +4 beim Druck; Rueckfederung ohne Ueberschwingen. Keine Textverschiebung im Canvas.
- Sperre (locked): kein Atmen, kein Hover-Leuchten.

### 2.6 Symbole (Canvas-Pfade, Strich 0.03 h, Randfarbe, `lineCap round`, in Box 0.30 h x 0.30 h um (w/2, 0.30 h))
- UNDO: Bogenpfeil: `moveTo(0.8,0.3)`, `arc` ueber links halb nach `(0.2,0.55)`, Pfeilspitze als zwei Linien an `(0.2,0.55)`; alles in Einheitsbox 0..1.
- NEUES SPIEL: Plus im Quadrat-Eck: `M0.5 0.15 V0.85 M0.15 0.5 H0.85`.
- TEMPO: zwei Dreiecke nach rechts (`M0.1 0.2 L0.5 0.5 L0.1 0.8 Z`, `M0.5 0.2 L0.9 0.5 L0.5 0.8 Z`), Zaehler = zwei Punkte unter der Schrift, gefuellt = erreicht.
- BEREIT: Haken `M0.15 0.55 L0.42 0.8 L0.88 0.2`, Strich 0.04 h; BEREIT-Taste ist breit (2.4), Symbol links der Schrift moeglich.
- Symbole ergaenzen die Schrift, ersetzen sie nicht (Mehrsprachigkeit: im Chinesischen bleibt Symbol + Zeichen).

### 2.7 Geld-Feld (`MONEY`, `bezel`, `glass`, `drawSegments`)
- Fassung: Rahmen aus dunklem Stahl wie Tasten (`#141b21`), duenne Cyan-Aussenlinie `#2cc4e6` (0.02 h) mit vier Eckenmarken wie bei den Tasten; Innenkante abgeschraegt statt Quader `bezel` mit Gleichmass.
- Glas `#021019` mit Scanlinien wie 2.3, nicht das gruene Panel `PANEL #04160a`; Ziffern bleiben LED-Gruen `#3dff5e` (`ON`), Aus-Segmente `rgba(61,255,94,.07)`.
- Linkes Etikett "GELD" (bzw. "CASH", "资金") in Share Tech Mono, 0.18 h, `#2a9fb8` (`--t-dim`), oben links im Rahmen; Muenzsymbol (Kreis + Strich) davor.
- Minus/Rot (`RED_ON #f55`) nur bei Ueberziehung, mit demselben Glow.
- Die Ziffernzeile `ctx.font ... px monospace` in `drawSegments` (Zeile 120) auf dieselbe Kette setzen.

## 3. Was wegfaellt (Ist-Zustand im Code)
- `"Segoe UI", Arial, "Microsoft YaHei", sans-serif` und `bold` in `drawKey` (Zeile 69): drei Schriften plus Fettdruck.
- `ARMED`-Tabelle (Zeile 37): vier fremde Tastenfarben (Tuerkis, Gelb, Blau, Magenta); Magenta `#b23f8c` und Gelb `#c98a12` passen nicht zur Cyan-Welt. Ersetzen durch eine Rolle.
- `DOWN`-Tabelle (Zeile 38) und Vollflaechen-Farben in `STYLE.waiting/both/active` (helles Gelb `#ffc933`, Gruen `#2fbf63`): Flaechen leuchten nicht mehr, nur Rand und Schrift.
- `roundRect(... h * 0.12)` (Zeile 60): Pillenform, durch Fasenpfad ersetzen.
- Starker Verlauf `shade(L.top, -0.28)` (Zeile 61) und dicke Randlinie `h * 0.035`.
- Gruenes LED-Panel `PANEL` als Glas hinter dem Geld; Quader-`bezel` ohne Akzentlinie.
- Zeilenabstand-/Schriftgroessen-Berechnung ueber `t.length * 0.62` (Zeile 66): ersetzen durch Messung (`g.measureText`) in Monospace.

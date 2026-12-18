# Fassadentiefe (Effekt `facade-depth`, Listenpunkt 12)

Modul `public/hq-fx/facade-depth.js`, Test `test/hq-facade.mjs`, einzeln abschaltbar mit `window.__hqfx.enable('facade-depth', false)`, nur HQ, nur Wüste.

**Weg (a), von der KI gewählt.** Kein Download. Beim Einschalten wird aus jeder Normal-Karte (512 × 512, `tHqN`) der Materialien mit Tiefe einmalig eine Höhenkarte gerechnet (Integration der Steigung im Fourier-Raum nach Frankot-Chellappa, die Bilder kacheln, die periodische Annahme stimmt; Hochpass, damit nur Relief unterhalb 1/4 Kachel zählt). Ein Bild je Frame, kein Ruckeln. Im Shader (`hqExt.mod` in `hq-tex.js`, ein Haken) sucht eine Parallax-Occlusion-Suche (8 bis 16 Schritte nach Blickwinkel, in der Ferne weniger, bei 260 bis 900 Welteinheiten Abstand ausgeblendet, bei flachem Blick ausgeblendet) die Stelle, an der der Blickstrahl die Höhenkarte trifft, und legt die Bilder dort auf. Dazu: Schatten, den ein Stein der Sonne in die Fuge wirft (4 Schritte), und Abdunkelung von Mulden gegenüber ihrer Umgebung.
Weg (b) (nur Selbstverschattung) war nicht nötig.

**Speicher:** `HEIGHT_MB` in der Datei, 1 Kanal (R8), 512 × 512, eine Lage je Bild der Materialien mit Tiefe (30 Lagen = 7,5 MB, mit Mip-Stufen rund 10 MB zusätzlich (Normal-Karten und Farbbilder bleiben unverändert). Beim Ausschalten frei. Kosten: etwa 0,5 ms in Nahansichten, 0,1 ms in der Übersicht (unter Last von zehn Agenten gemessen, `node test/hq-facade.mjs cost`).

**Stärke je Material** (Tabelle `STRENGTH`, Bruchteil einer Bildkachel): Ziegel, Sandstein 0,12 · Pflaster 0,10 · Fels 0,10 · Dachziegel 0,12 · rissiger Putz 0,08 · Holz 0,05 bis 0,06 · Putz alt 0,04 · Putz 0,015 · Dach flach 0,012; Glas, Stoff, Metall, glatter Putz, Ton, Leder, Gummi: 0.

**Bilder** (1600 × 900, Wüste, `node test/hq-facade.mjs shots`): `<ansicht>-off.jpg` / `<ansicht>-on.jpg`. Nahe Ansichten ohne Tilt-Shift und Schärfentiefe (in beiden Bildern), damit man die Wand sieht.

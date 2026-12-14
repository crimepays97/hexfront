# Paket: Zwei Designs (Hologramm, Wüstenkrieg)

- **Problem:** Das Spiel hat nur den Hologramm-Tisch. Ben will im Hauptmenü zwischen zwei Designs wechseln.
- **Intent:** Ein zweiter, ganz anderer Look (abgestecktes Feld in der Wüste) mit denselben Einheiten-Modellen und Bewegungen; das Hologramm bleibt Standard.
- **Goal:** Im Startmenü schaltet ein Schalter live zwischen „Hologramm" und „Wüste". Wüste ändert Karte, Himmel, Licht, Rand, alle Oberflächen-Elemente und die Geldanzeige (Digital-Anzeige im Wüstenstil). Einheiten-Modelle, Regeln, Bots bleiben unberührt. Die Wahl bleibt gespeichert (`wf_skin`).

## Plan

1. `public/skin.js`: Auswahl, Speicher, Ereignis, Attribut `data-skin` an `<html>` (nicht `data-theme`, das belegt die Hell/Dunkel-Regel in `index.html`).
2. `models3d.js` `holoize`: Uniform `HOLO.on` (1/0) schaltet Kühltönung, Randleuchten und Scanlinien der Modelle ab, Modelle selbst bleiben.
3. `render3d.js` `applySkin`: Hologramm-Teile (Rand, Rock, Lichtkegel, Emitter, Weltraum) aus; Wüste an: Sandboden mit Spuren, Wall, Pfähle mit Absperrband, Steine, Dünen, Himmelsverlauf, Sandnebel, warmes Licht, schwacher Bloom.
4. `colors.js`: in der Wüste ersetzt eine feste Sandgold-Farbe die gewählte UI-Farbe (der Farbverschieber färbt dadurch alles Cyan-Blaue der Oberfläche um).
5. `skin-desert.css`: Schrift, Platten, Rahmen der Oberflächenelemente. Geld: Sieben-Segment-Digitalanzeige in Bernstein (`INS.drawMoneyFace`, vorhanden).
6. Startmenü: Schalter „Design". Tests: `test/skin.test.ts`.

## Stand

- 14.12.2026 gebaut und lokal committet, nichts gepusht. Schalter im Startmenü (live), Wüste mit Sandfeld, Wall, Pfählen mit Absperrband, Steinen, Dünen, Sandnebel; Schrift Kenney Pixel (CC0, mit opentype.js neu geschrieben, weil der Browser die Originaldatei ablehnte); Geld als bernsteinfarbene Sieben-Segment-Anzeige. Test `test/skin.test.ts`, Suite 197/197.
- Nicht gemessen: Spiel mit vielen Einheiten im Wüsten-Design (Bildrate), Tablet-Menüs und Fenster unter 780 px im Wüsten-Design.
- Vor dem Bau `origin/main` lokal eingemergt (Nebel, schlichte Konsole); mein Raster in `sim.js` entfiel, Benes Raster gilt.

## DoD

- Schalter im Startmenü wechselt live, Wahl bleibt nach Neuladen.
- Screenshot beider Designs (Menü und Spiel) angesehen (1600x900).
- `npx vitest run` grün; Hologramm sieht aus wie vorher.

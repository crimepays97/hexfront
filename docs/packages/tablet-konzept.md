# Paket: Tablet logischer strukturieren (Konzept, Stand 12.12.2026, nur Konzept, kein Code geändert)

> **Überholt seit 13.12.2026 (Menü-Neuplanung U1–U12):** Maßgeblich ist `docs/packages/menue-neuplanung-plan.md`. Ersetzt sind hier: Tablet-Größe (jetzt 640 × 405 mit Befehlsleiste), Reiter PERSONAL/TECHNIK → SOLDATEN/FAHRZEUGE, Arbeiter-Karte → GEBÄUDE › Wirtschaft, Orte Hof / Waffenlager / Stellplätze, Befehle „Alle Einheiten“ unten im Tablet, Bestandsleiste `#army`, Konsole mit Beschriftungen und Schrittzeile. Der Rest bleibt als Begründung stehen.

## PIG
- **Problem:** Das Tablet ordnet nach Datenart (Rekrutieren, Waffen, Fuhrpark ...) statt nach Absicht; Preise zeigen nur Einzelstücke (nicht, was wirklich abgebucht wird), Werte stehen erst nach dem Kauf im Hologramm, und Häufiges kostet bis zu 6 Klicks über 3 Ebenen.
- **Intent:** Ein Spieler soll am Tablet sehen, was etwas kostet, was es kann und ob er es sich leisten kann, und es mit einem Klick kaufen; Bilder und Balken ersetzen Text.
- **Goal:** Vier Reiter nach Absicht, ein durchgängiges Kauf-Muster (Karte mit Bild, Preis, Besitz, Mini-Balken, Leistbar-Zustand), jede heutige Funktion mit Zielort (Abschnitt 2), Klickwege halbiert, keine Textabschneidung, e2e grün.

Belege: Code gelesen (`public/base.js`, `game.js`, `tablet*.js/css`, `console.js`, `unit-holo.js`, `src/game/rules.ts`, `public/sim.js`, `test/e2e.mjs`); Playwright-Läufe `tk1.mjs`, `tk2.mjs`, `tk3.mjs`, `tk4.mjs` und Screenshots in `C:\Users\benkn\AppData\Local\Temp\claude\s\764281872001\scratchpad\tk\` (1600x900, Stand der Bau-Sitzung U, Aufstellung Runde 1). Alles andere ist als Annahme markiert.
Messbasis: Tablet-Inhalt `#tbody` 494 x 249 css px (Design 520 x 300), `#shop` 486 x 245; Skala `--ts` = 1,05 bei 1600 px, 0,72 bei 1100, 0,69 bei 880 (Fenster; `console.js layout()`).

---

## 1. Kritik (Befunde F1 ...)

Schwere: **A** = Spieler kauft falsch oder kommt nicht weiter, **B** = unnötige Klicks/Verwirrung, **C** = Schönheit/Feinschliff.

| # | Sch. | Befund | Beleg |
|---|---|---|---|
| F1 | A | **Fahrzeug-Preis ist nicht der Gesamtpreis.** Panzer zeigt 500.000 $, braucht aber 3 unbewaffnete Soldaten (30.000 $) im Hof; fehlen sie, ist die Zeile nur grau, der Grund steht abgeschnitten ("braucht 3 unbew..."). Sackgasse: Lösung (Soldaten kaufen) liegt in einem anderen Reiter. | `base.js:217`, `bld-buy.png` (Hubschrauber 1 Mio. grau ohne Grund), `rules.ts` "buy" |
| F2 | A | **Alle Fahrzeug-Beschreibungen abgeschnitten** (6 von 6 Zeilen: `ds` 209/136, 245/145, 173/135, 238/145, 403/109, 360/180 px), Forschung ebenfalls (5 Kurztexte, "Minigun-Panz…", "Schrotflin…"). Der Text, der den Unterschied erklären soll, ist unlesbar. | Messung `tk1.mjs`, `bld-buy.png`, `res.png` |
| F3 | A | **Forschung zeigt keine Wirkung.** Karte sagt "Stufe I → II" und die Einheiten-Beschreibung ("Braucht eine Waffe oder bese…"), nicht, was die Stufe bringt (+35 % Schaden und Leben je Stufe, `sim.js:122`). Preis springt von 500.000 auf 1 Mio. ohne Vorwarnung. | `res.png`, `game.js:215`, `sim.js:122` |
| F4 | A | **Waffe bewaffnet nur über 3 Unterkategorien in 2 Reitern.** Soldat bewaffnet aufs Feld = 6 Klicks (Kaufen, Reiter Waffen, AK, Lager, Ausgeben, Feld). Waffen ohne Soldat sind wertlos, Soldaten ohne Waffe auch (im Kampf laufen sie weg, `sim.js:364`). Zwei Käufe, die immer zusammen gehören, liegen getrennt. | `base.js:143-199`, `rules.ts` "arm" |
| F5 | A | **Luftschlag nicht auffindbar:** nur im Kaserne-Menü (Klick aufs Gebäude im 3D-Feld), in keinem Reiter erwähnt. Kaserne-Menü doppelt Rekrutieren. | `base.js:273`, `ctx-barracks.png` |
| F6 | A | **Angezeigter Preis ≠ Abbuchung.** "1×/5×/10×" zeigen den Stückpreis in der Zeile, nicht 5× = 250.000 $; Lagerwaffen mindern den Preis nicht; kein Hinweis auf Restgeld; "Verk." ohne Erlös (Fahrzeug zeigt Erlös, Soldat nicht). Nichtleistbar = nur graue Schrift. | `arm-buy.png`, `uni-sol.png`, `base.js:152-153` |
| F7 | B | **Mengen-Kauf als 3 Knöpfe je Zeile** (1×/5×/10×, Arbeiter 1×/5×, Waffen 1×/5×, Fabrik +1/+5/+10/+30): 5 verschiedene Muster, 4 Knopfsätze. | `base.js:152,156,180,308` |
| F8 | B | **Unterkategorie springt zurück:** `enter()` setzt `CAT` beim Reiterwechsel auf den Standard zurück (Waffen → Kaufen). Wer zwischen Reitern wechselt, klickt die Kategorie jedes Mal neu. | `base.js:119-129` |
| F9 | B | **Sammelbefehle versteckt** unter "Alle" im Reiter Rekrutieren ("Alle" ist kein Begriff): Rückzug für alle 3 Klicks, Alles reparieren 2-3 Klicks, obwohl rundenweit. | `uni-sol.png` (Rail: Soldaten/Arbeiter/Alle) |
| F10 | B | **Fabrik: Betrieb nur per Feldklick**, Reiter Gebäude sagt nur "Klick auf die Fabrik". Produzieren + Ausgeben = 7 bis 9 Klicks und zwei Kontextwechsel. Wirtschaftsgebäude: neun Platzhalter-Texte ("noch ohne Wirkung") als Vollbild. | `fac.png`, `ctx-eco.png`, `base.js:238,289` |
| F11 | B | **Fuhrpark-Liste mit Seitenblättern** (4 je Seite, "Mehr 1/2") und je Fahrzeug 5 Knopfzeilen; Aufs Feld = 2 Klicks (Fahrzeug wählen, Aufs Feld). Doppelt zum Hologramm, das Reparieren/Verkaufen/Rückzug ebenfalls kann. | `bld-veh.png`, `base.js:202-231`, `ui-zuordnung.md` |
| F12 | B | **Kein Besitz neben dem Preis:** Hof/Lager/Arbeiter-Zähler stehen in anderen Unterkategorien, nicht an der Karte, an der man kauft. Soldaten-/Fahrzeug-Limit (60/20) nirgends sichtbar, nur als Fehlermeldung "Limit erreicht". | `rules.ts:29-30`, `base.js` |
| F13 | B | **Keine Vergleichbarkeit vor dem Kauf:** Angriff, Leben, Reichweite, Tempo nur im Hologramm nach dem Kauf (Tabelle mit 8 Zeilen); Eigenschaften wie "gepanzert", "nur Luft", "Flächenschaden" nur als Satz. | `unitInfo` `base.js:342` |
| F14 | B | **Wirtschaftlichkeit unsichtbar:** Arbeiter amortisieren sich nach 4 Runden (100.000 / 30.000), die Fabrik spart bis 1,05 Mio./Runde (30 x (50.000 - 15.000), AK) bei 25.000 Betriebskosten. Nichts davon steht an den Kaufknöpfen. | `rules.ts:19-45`, `sim.js:30` |
| F15 | B | **Schrift schrumpft unter die Lesbarkeit:** Tablet-Schriften 11-15 px (Design), bei 880 px Fenster Skala 0,69 = 7,6-10 px. Beschriftungen "UNBEWAFFNET", "KAUFEN", "LAGER" sind 12 px Kapitälchen. | `tablet-tabs.css`, `console.js layout()` |
| F16 | B | **Begriffe:** "Hof", "Lager", "Parkplatz", "Fuhrpark", "Alle", "Verk.", "5er-Trupp", "Aufs Feld", "Ausgeben", "Besetzen" — fünf Wörter für "bei mir verfügbar", ohne Bild. | Texte `base.js` |
| F17 | B | **Platzieren: Abbrechen nur per Rechtsklick**, Auswahl nur als Hervorhebung; Platzierfehler als Toast im Tablet (Blick ist im Feld). Auf Touch kein Abbrechen. | `game.js:260,274` |
| F18 | C | Zwei Statusstreifen übereinander (Reiter + Rail + Spaltenköpfe "KAUFEN / LAGER") fressen 60 px der 249 px; Inhalt ist oft nur 2-3 Zeilen hoch, ein Drittel leer (`uni-sol.png`, `arm-buy.png`). | Screenshots |
| F19 | C | Kampf-Bildschirm: 2 Hinweissätze, Tempo-Box doppelt die Tempo-Taste, Einheiten-Zähler als Text. | `tablet-battle.js`, `ui-zuordnung.md` |
| F20 | C | Erlös beim Verkaufen, Reparaturkosten, Fehlt-Betrag: drei Zahlen, drei Schreibweisen ("+500.000 $", "· 120.000 $", "Nicht genug Geld."). | `base.js` |

Was **gut** ist und bleibt: Ganze Zeile = Knopf (`li`), `title`-Tooltips, Auto-Auswahl nach Kauf/Bewaffnen (`PEND`/`autoSelect`, `game.js:122-131`), Preis-Kapsel, Hologramm für Einzelstück, Konsole für Geld/Tasten, `data-a`-Nutzlasten (Server-Aktion im Knopf).

---

## 2. Funktions-Inventar (Verlust-Prüfliste)

Klicks ab Ruhezustand Aufstellung (Weitmodus, erster Reiter offen); **T** = Tablet-Klick, **F** = Feldklick. "Kosten" = ist der Betrag am Knopf sichtbar.

| # | Funktion | Ist: Ort, Klickweg | Kosten | Neu: Ort, Klickweg |
|---|---|---|---|---|
| 1 | Soldat kaufen 1/5/10 | Rekrutieren > Soldaten, 1 T | nur Stück | PERSONAL, Karte "Soldat", Menge sticky, 1 T (+1 Menge) |
| 2 | Soldat mit Waffe kaufen | 4 T über 2 Reiter | nein | (seit 12.12.2026, Rekruten-Modell) PERSONAL: Rekrut kaufen, Waffenkarte kauft ins Lager, LAGER-Chip "→ Rekrut" gibt aus; Fahrzeuge nehmen ihre Besatzung aus freien Rekruten, nichts wird mitgekauft (`rekruten-modell-plan.md`) |
| 3 | Unbewaffneten Soldaten verkaufen | Rekrutieren>Soldaten "Verk." / Waffen>Hof, 1 T | kein Erlös | PERSONAL, Hof-Chip "unbewaffnet", Knopf "-" mit Erlös, 1 T |
| 4 | Arbeiter anwerben 1/5 | Rekrutieren > Arbeiter, 2 T | Stück | PERSONAL, Karte "Arbeiter", 1 T; Einkommen/Rest/Limit auf Karte |
| 5 | Einnahmen nächste Runde sehen | Arbeiter-Pane, Kaserne-Menü | ja | PERSONAL-Kopfzeile "Nächste Einnahmen" (immer) |
| 6 | Rückzug für alle (Aus/25/50/75) | Rekrutieren > Alle > Stufe, 2-3 T | - | Reiterleiste: Chip "Rückzug alle", Klick schaltet weiter, 1 T |
| 7 | Alles reparieren | Rekrutieren > Alle > Knopf, 2-3 T | ja | Reiterleiste: Chip "Reparatur" mit Kosten, 1 T (grau ohne Schaden) |
| 8 | Waffe kaufen (ins Lager) 1/5 | Waffen > Kaufen, 2 T | Stück | PERSONAL, Lager-Zeile "+", 1 T |
| 9 | Waffen ausgeben 1/5 | Waffen > Lager, 3 T | - | PERSONAL, Lager-Chip "ausgeben" (Menge), 1 T |
| 10 | Alle bewaffnen | Waffen > Lager, 3 T | - | PERSONAL, Lager-Zeile "Alle bewaffnen", 1 T |
| 11 | Hof: bewaffnete aufs Feld / 5er-Trupp | Waffen > Hof, 3 T + F | - | PERSONAL, Hof-Chip "aufs Feld" (Menge 1/5/10), 1 T + F |
| 12 | Hof: 1 verkaufen / Waffe abgeben | Waffen > Hof; Hologramm | kein Erlös | Hof-Chip "-" mit Erlös; "Waffe abgeben" bleibt Hologramm |
| 13 | Fahrzeug kaufen (6 Arten) | Fuhrpark > Kaufen, 2 T | Fahrzeug, ohne Besatzung | TECHNIK, Karte; Gesamtpreis inkl. fehlender Besatzung, 1 T |
| 14 | Besatzung ergänzen (Besetzen) | Fuhrpark > Fahrzeug > Besetzen, 3 T | - | Beim Kauf automatisch (Soldaten nachkaufen); einzeln: Hologramm "Besetzen" (neu) |
| 15 | Aussteigen | Fuhrpark > Fahrzeug, 3 T | - | Hologramm "Aussteigen" (neu in `yardActions`) |
| 16 | Fahrzeug aufs Feld | Fuhrpark > Fahrzeug > Aufs Feld, 3 T + F (Kauf wählt selbst) | - | TECHNIK Parkplatz-Chip, 1 T + F; Hologramm "Platzieren" |
| 17 | Fahrzeug reparieren (einzeln) | Fuhrpark > Fahrzeug, 3 T | ja | Hologramm (vorhanden) + Reiterleiste-Chip für alle |
| 18 | Fahrzeug verkaufen | Fuhrpark > Fahrzeug, 3 T | Erlös ja | Hologramm "Verkaufen +Erlös" (vorhanden) |
| 19 | Fahrzeug Rückzugsstufe | Fuhrpark > Fahrzeug, 3 T | - | Hologramm (vorhanden) + Reiterleiste "alle" |
| 20 | Parkplatz-Seiten blättern | "Mehr 1/2" | - | entfällt (Chips nach Art gruppiert, keine Seiten) |
| 21 | Waffenfabrik bauen | Gebäude, 2 T | ja | GEBÄUDE > Fabrik, 2 T, mit Ersparnis-Zeile |
| 22 | Fabrik ausbauen (Stufe 2/3) | Feldklick Fabrik > Ausbauen, 2 | ja | GEBÄUDE > Fabrik, Stufen-Balken, 2 T |
| 23 | Fabrik: Kapazität, Betriebskosten | Fabrik-Menü | ja | GEBÄUDE > Fabrik, Balken "frei/gesamt" |
| 24 | Fabrik: Upgrades Zielfernrohr/Schnellfeuer/Panzerbr. | Fabrik-Menü, Umschalter | ja (+k) | GEBÄUDE > Fabrik, 3 Umschalter mit Symbol |
| 25 | Fabrik: produzieren +1/5/10/30 je Waffe | Feldklick + 2-6 T | ja | GEBÄUDE > Fabrik, Zeile je Waffe, Menge sticky, 1-3 T |
| 26 | Wirtschaftsgebäude bauen | Gebäude, 2 T | ja | GEBÄUDE > Wirtschaft, 2 T |
| 27 | Wirtschafts-Forschung (3x3, Platzhalter) | Feldklick Eco | - | GEBÄUDE > Wirtschaft: 3x3 Symbolraster, "bald" (ohne Wirkung wie heute) |
| 28 | Kaserne-Menü (Soldat, Arbeiter, Luftschlag) | Feldklick Kaserne | ja | entfällt als Ansicht; Feldklick springt in PERSONAL; Luftschlag in TECHNIK |
| 29 | Luftschlag kaufen | Kaserne-Menü, 2 T | ja | TECHNIK, Karte "Luftschlag", 2 T (Reiter + Karte) |
| 30 | Luftschlag-Ziel setzen/ändern | Kaserne > Ziel, dann F | - | TECHNIK Karte-Knopf "Ziel", dann F; Zielring im Feld bleibt |
| 31 | Einheitenstufe kaufen (7 Arten) | Forschung, 2 T | ja, ohne Wirkung | FORSCHUNG, Karte mit Stufen-Punkten und "+35 %", 2 T |
| 32 | Platzieren (Ghost), Abbrechen | Rechtsklick, Hinweis im Toast | - | wie heute + Platzier-Streifen mit [X] auf dem Tablet; Fehler am Cursor (nicht Tablet) |
| 33 | Einheiten-Info, Rufname, Rückzug einzeln, Zurück in Basis, Reparieren, Verkaufen, Waffe abgeben/zuteilen, Evakuieren, Besetzen (leer) | Hologramm `#uholo` | teils | Hologramm (bleibt, +Besetzen/Aussteigen/Platzieren für Parkplatz) |
| 34 | Name, Lobby, Link kopieren, Zuschauer, Gegner suchen | Tablet Lobby; `#inv`,`#find` oben rechts (Link doppelt) | - | Lobby bleibt; `#inv` nur wenn kein Lobby-Link sichtbar |
| 35 | Kampf: Zeit, Zähler, Überspringen, Wiederholen, Replay-Tempo | Tablet Kampf (+Dock `#rep`) | - | Tablet Kampf, ohne Hinweissätze (Abschnitt 4.9) |
| 36 | Ergebnis: Nochmal spielen, Schließen, Ergebnis anzeigen | Tablet Ergebnis | - | unverändert |
| 37 | Rückgängig, Neues Spiel, Tempo, Bereit, Geld, Status | Konsole links | - | Konsole (unverändert; Geld-Rückmeldung neu, 4.7) |
| 38 | Sprache, Ton, Hilfe | HUD oben rechts | - | unverändert (Entscheidung Ben aus `ui-zuordnung.md` offen, hier nicht berührt) |

---

## 2b. Logikfehler-Katalog (L1 ...) — Zuordnung, Auffindbarkeit, Zähler (Auftrag Ben, 12.12.2026)

Prüfklassen: **Z** Zugehörigkeit (Name, Inhalt und Filter passen zusammen?), **A** Auffindbarkeit (steht es dort, wo ich es bei Absicht "ich will X tun" suche?), **S** Zähler/Summen/Filter (meinen gleiche Wörter dasselbe?). Alle aus dem Code (`base.js`, `game.js`) und den Screenshots `uni-sol/arm-yard/bld-buy/fac/res/ctx-*.png`. Nichts davon geht verloren; die Spalte rechts sagt, wo es im Konzept landet. Von Ben genannt: L1, L2.

| # | Kl. | Ort heute | Logikfehler | Umsortierung (Konzept) |
|---|---|---|---|---|
| L1 | Z | Rekrutieren: Soldaten / Arbeiter / **Alle** | "Alle" ist kein Filter, sondern ein Befehlsblatt (Rückzug-Stufe, Alles reparieren) und gilt nicht für Arbeiter, wohl aber für Fahrzeuge im Feld. Name verspricht "Soldaten + Arbeiter", Inhalt = Armee-Befehle. | Aus dem Reiter heraus: zwei Chips in der Reiterleiste "Reparatur" und "Rückzug alle" (3.5). Reiter PERSONAL hat keine Filterleiste mehr, Soldaten und Arbeiter stehen nebeneinander als Karten. |
| L2 | Z | Waffen > **Hof** | Unbewaffnete Rekruten (und bewaffnete Soldaten im Hof) stehen im Reiter Waffen; Waffen sind Material, Soldaten sind Personal. Wer "meine Rekruten" sucht, schaut in Rekrutieren (dort nur die Zahl). | Alle Soldaten im Hof (unbewaffnet **und** bewaffnet) sind Personal: PERSONAL, Zeile "IM HOF" (3.8 A). Waffen bleiben als eigene Zeile "WAFFENLAGER" daneben. |
| L3 | A | Waffen > Kaufen / Lager | Kaufen und Lager sind "Material", aber **Ausgeben** ist eine Handlung an Personen und "Alle bewaffnen" trifft die unbewaffneten Rekruten aus L2. Die Aktion steht dort, wo man Waffen sucht (richtig, Ben: beibehalten), die Betroffenen woanders. | Lager-Zeile behält "ausgeben" und "Alle bewaffnen" (Ben), steht direkt unter "IM HOF", Zähler "ohne Waffe n" auf dem Knopf. |
| L4 | Z | Waffen > Lager: nur Plain-Waffen-Karten | Fabrikwaffen mit Upgrades ("AK-47 + Zielfernrohr", `kitOf`) liegen im Lager, werden aber in Kaufen nicht angeboten: Kaufen zeigt 3 Zeilen, Lager beliebig viele Varianten. Zwei Listen, ein Material. | Lager-Chips dynamisch **je Variante** (Upgrade-Symbole am Chip); Kauf nur der Basis-Waffen (Fabrik stellt Varianten her). |
| L5 | A | Waffen > Hof: "Aufs Feld", "5er-Trupp" | **Aufstellen** ist keine Waffen-Handlung; Soldaten werden im Hof der Waffen platziert, Fahrzeuge im Fuhrpark, Luftschlag im Kaserne-Menü, Ghost-Abbruch nirgends. Platzieren hat vier Orte. | Jeder Chip trägt die Hauptaktion "aufs Feld": Soldaten (PERSONAL, IM HOF), Fahrzeuge (TECHNIK, PARKPLATZ), Luftschlag (TECHNIK); einheitliches Platzier-Symbol und Platzier-Streifen (3.7). |
| L6 | A | Rekrutieren > Soldaten: "Verk." | Verkaufen unbewaffneter Soldaten hier, bewaffneter in Waffen > Hof, Fahrzeuge in Fuhrpark. Wer "Soldat verkaufen" sucht, hat zwei Orte; Erlös nirgends bei Soldaten. | Ein "-"-Knopf an jedem Chip in IM HOF mit Erlös; Fahrzeuge Hologramm/Parkplatz-Chip. |
| L7 | S | Zähler "Unbewaffnet" | Gleiche Zahl, drei Wörter und Orte: Rekrutieren-Spaltenkopf "UNBEWAFFNET", Waffen > Hof "Unbewaffnet: 9", Fuhrpark "Unbewaffnet im Hof: 9". Dazu Rail-Badge **Hof 10** = alle Soldaten (bewaffnet + unbewaffnet), **Lager 4** = Stück Waffen, **Arbeiter 0/50** = Personen, **Soldaten** ohne Badge: vier Badges, drei Einheiten. | Zähler-Glossar (unten): ein Wort, eine Zahl, überall dieselbe Quelle; "ohne Waffe" statt "Unbewaffnet" (kürzer). |
| L8 | Z | Fuhrpark | Name sagt "Fahrzeuge", enthält MG-Nest (Stellung, `immobile`) und Artillerie (`bld`, steht fest). Die Liste "Kaufen" ist selbst ein Rail-Eintrag neben den eigenen Fahrzeugen: Navigation und Inhalt vermischt; Seitenblättern "Mehr 1/2". | Reiter TECHNIK ("Gerät", enthält Stellungen und Schlag); Kaufen = das Raster, eigene Fahrzeuge = PARKPLATZ-Zeile (keine Navigation, keine Seiten). |
| L9 | A | Fuhrpark: Besatzung | Besatzung sind Soldaten aus dem Hof (Rekrutieren), Kaufen im Fuhrpark scheitert ohne sie, Lösung in anderem Reiter ("braucht n unbewaffnete Soldaten"). Intent "Panzer kaufen" führt in die Sackgasse. | Kauf bucht fehlende Soldaten mit (3.4), Zusatzzeile "+n Soldaten". |
| L10 | A | Kaserne-Menü (Feldklick) | Ein Gebäude, das im Reiter Gebäude **fehlt**: Kaserne taucht dort nicht auf, ist aber Ort für Rekrutieren **und** Luftschlag. Luftschlag ("Powerups") ist weder Gebäude noch Rekrut; Intent "Luftschlag kaufen" sucht niemand in der Kaserne. | Kaserne-Menü entfällt; Feldklick springt zu PERSONAL; Luftschlag in TECHNIK (Schlag = Gerät, das Zerstörung bringt). |
| L11 | Z | Gebäude | Name "Gebäude", Inhalt: nur zwei Kaufzeilen und zwei Erklärsätze; die eigentliche Bedienung (Produktion, Ausbau, Upgrades) liegt in einer anderen Ansicht (Feldklick). Reiter ist Kasse, nicht Gebäude. | GEBÄUDE enthält die Bedienung selbst (Segment Fabrik / Wirtschaft); Feldklick = Abkürzung (3.9). |
| L12 | Z | "Forschung" doppelt | Reiter FORSCHUNG (Einheitenstufen, wirkt) und das Wirtschaftsgebäude "Forschung in Geld, Produktion, Taktik" (Platzhalter, wirkt nicht): zwei Dinge, ein Wort. | Wirtschaft: Anzeige "Ausbau-Baum (bald)", nie "Forschung"; Reiter FORSCHUNG bleibt der einzige Ort des Wortes. |
| L13 | S | Wort "Rückzug" | Dreimal: Schwelle "Rückzug ab 25 %" (Einstellung, Aufstellung), Befehl "Rückzug" im Kampf (jetzt zurück), "Zurück in die Basis" (`recall`, Aufstellung). Drei Aktionen, ein bis zwei Wörter. | Schwelle = "Rückzug bei x %" mit Flaggen-Symbol; Kampfbefehl "Zurückziehen" (Pfeil nach hinten); `recall` = "In die Basis" (Haus-Symbol). |
| L14 | S | Wort "Geld" | Kopf "Budget" (`base.js supply`), Meldungen "Nicht genug Geld", game.js "Nicht genug Vorrat", Konsole "Geld", Sprachblock `supply: 'Vorrat'` überschrieben. | Eines: **Geld**, Münz-Symbol; Texte vereinheitlichen. |
| L15 | S | Wort "Reparieren" | Rekrutieren > Alle repariert **alles inklusive Fahrzeuge und Besatzungen**; einzeln in Fuhrpark. Kosten in Alle = Summe über Feld + Basis (`repairCost([...base, ...field])`), die Zahl lässt sich in keinem Reiter nachprüfen. | Reparatur-Chip in der Reiterleiste mit Gesamtkosten; Hologramm zeigt Einzelkosten, Summe stimmt nach Definition überein. |
| L16 | A | Waffen > Kaufen, Spalte "LAGER" | Zeigt den Lagerbestand neben dem Kauf (gut), aber die Unterseite "Lager" zeigt dieselbe Zahl noch einmal als Liste. Zwei Orte für eine Zahl, einer zu viel. | Besitz als Pille am Waffen-Chip (Kauf und Lager in einer Zeile, 3.8 A); keine Unterseite. |
| L17 | A | Reiter-Ids/Namen | `bBld` heißt "Fuhrpark", `bFac` "Gebäude" (vertauschte Namen, Code-Falle); `PN` 'uni' = "Rekrutieren" (früher "Einheiten"/"Infanterie"). | Ids bleiben (e2e), Kommentar in `index.html`; Hinweis für TP A (6.1). |
| L18 | S | Arbeiter | Kauf "Arbeiter 1×/5×" in Rekrutieren, Zähler "3/50" und Einnahmen nur dort; Fabrik-Betriebskosten und Gesamteinnahmen nirgends zusammen. | Zeile "Einnahmen nächste Runde" im Kopf von PERSONAL (ist Funktion 5), inklusive Arbeiter-Beitrag und Betriebskosten-Abzug (Annahme: `view.nextIncome` enthält beides, ungeprüft). |

**Reiter-Prüfmatrix** (heute): Rekrutieren = Name ok für Soldat/Arbeiter, **Filter "Alle" falsch** (L1). Waffen = Name ok für Kaufen/Lager, **Hof falsch** (L2, L5). Fuhrpark = Name zu eng (L8). Gebäude = Inhalt zu dünn, Bedienung woanders (L11). Forschung = Name ok, Wortkonflikt (L12). Kaserne-Menü = Ort ohne Reiterentsprechung (L10).

**Zähler-Glossar (verbindlich, überall gleich):** **Soldaten im Hof** = Soldaten in der Basis (`at==='base'`), davon **ohne Waffe** = `!w`; **Waffen im Lager** = Summe `stock`; **Fahrzeuge im Parkplatz** = nicht-Soldaten in der Basis, **n/20**; **Soldaten n/60** wird neben der Soldatenkarte gezeigt; **Arbeiter n/50** an der Arbeiterkarte. Badges tragen nur Zähler derselben Einheit wie ihr Label (Personen oder Stück), nie gemischt. Wo eine Zahl mehrfach erscheint, kommt sie aus derselben Funktion (`price.js`/Kit-Zählfunktionen, TP K).

---

## 3. Konzept

### 3.1 Leitprinzipien (jede Entscheidung unten verweist darauf)
- **P1 Absicht statt Datenart** (Gruppierung, Hicks): Reiter beantworten "Was will ich jetzt?", nicht "welche Tabelle".
- **P2 Eine Entscheidung, ein Klick** (wenige Klicks): Häufiges 1 Klick; jede Ebene unter dem Reiter nur, wenn sie wirklich anderes ist.
- **P3 Wiedererkennen vor Erinnern:** Bild + Zahl + Balken statt Satz; Besitz steht an der Kaufkarte.
- **P4 Der Preis ist die Abbuchung:** Der Betrag auf der Karte ist exakt das, was ein Klick abbucht (Menge, Besatzung, Lager einberechnet).
- **P5 Nicht leistbar ist erklärt, nicht nur grau:** rot + "fehlt 12.000" oder Sperrgrund-Symbol.
- **P6 Eine Funktion, ein Ort:** Tablet = Menge und Kaufen; Hologramm = Einzelstück; Konsole = global.

### 3.2 Informationsarchitektur: vier Reiter nach Absicht

Heute fünf Reiter (Rekrutieren, Waffen, Fuhrpark, Gebäude, Forschung) plus Kaserne-Kontextansicht. Neu **vier Reiter**, Reihenfolge = Rundenablauf (Wirtschaft nach Armee, weil Soldaten/Waffen zuerst gebraucht werden: Fix 1 Klick):

| Reiter (de / en / zh) | Absicht | Enthält (heute) |
|---|---|---|
| **PERSONAL** / PERSONNEL / 人员 | "Kämpfer und Arbeiter holen, bewaffnen, aufstellen" | Rekrutieren (Soldaten, Arbeiter) + Waffen (Kaufen, Lager, Hof) + Kaserne-Menü |
| **TECHNIK** / TECH / 装备 | "Fahrzeuge und Schlag holen, aufstellen" | Fuhrpark + Luftschlag (aus Kaserne-Menü) |
| **GEBÄUDE** / BUILDINGS / 建筑 | "Wirtschaft und Waffen-Nachschub ausbauen" | Gebäude + Fabrik-Menü + Wirtschafts-Menü |
| **FORSCHUNG** / RESEARCH / 研究 | "Einheitenarten verstärken" | Forschung |

Begründung: (a) Waffen sind Attribut des Soldaten (F4): vier Waffenzeilen werden zu vier Kaufkarten "Soldat + Waffe"; (b) die Kaserne-Doppelung verschwindet (F5); (c) das Kaserne-/Fabrik-/Eco-Kontextfenster entfällt, jeder Gebäudeklick im Feld springt zum passenden Reiter (Deep-Link, gleiche Seite, 0 neue Ansicht); (d) 4 statt 5 Reiter = weniger Wahl (Hicks), je Reiter ein einziges Raster ohne zweite Navigationsebene außer GEBÄUDE (2 Segmente). "Sammelbefehle" wandern aus dem Begriff "Alle" in zwei Reiterleisten-Chips (3.5).
Standard-Reiter bei Rundenstart: PERSONAL (wie heute); Rückkehr in einen Reiter: letzte Position bleibt (F8: kein Zurücksetzen mehr).

### 3.3 Das durchgängige Kauf-Muster: die Karte

```
+---------------+   Rahmen: ruhig cyan-grau (--t-line-dim)
| [Bild 34x24] 9|   oben rechts: Besitz-Zahl (Pille): im Hof/Lager/Parkplatz
| Kampfpanzer   |   Name 12-13 px, nie umgebrochen (Kurznamen, 3.8)
| 500.000 [$]   |   Preis 15 px fett, hell (--t-hi), rechtsbündig mit Münz-Symbol
| o o o         |   Besatzungs-Punkte (gefüllt = im Hof vorhanden)
| ATK ##---  HP #####
| REI #####  TMP ##---   4 Mini-Balken a 5 Segmente + Symbol
+---------------+
```
Karten sind 1 Klick = 1 Kauf. Zustände (Reihenfolge der Prüfung; erster Treffer gewinnt):

| Zustand | Darstellung | Klick |
|---|---|---|
| **leistbar** | Preis hell, Rahmen normal, Hover = Glow + Vorschau "Rest 940.000" in der Kopfzeile | kauft |
| **zu teuer** | Karte 55 % Deckkraft, Preis rot umrandet, darunter "fehlt 12.000" | nichts (Wackeln + Geld rot blinken) |
| **gesperrt** (Limit, Bereit, Phase) | Karte 40 %, Schloss-Symbol, Grund als Piktogramm + 1 Wort ("60/60", "bereit") | nichts |
| **Besatzung fehlt** (nur Technik) | Preis = Fahrzeug + fehlende Soldaten, Punkte teils leer, Zusatzzeile "+2 Soldaten" | kauft Soldaten und Fahrzeug (3.4) |
| **gewählt** (Platzier-Auswahl) | Rahmen voll cyan, Pfeil-Symbol "aufs Feld" | Klick bricht ab |
| **max / gebaut** | Haken-Symbol, Preis weicht "MAX"/"Stufe 3" | nichts |

Verpflichtend an **jeder** Kaufkarte: Bild, Name, Preis (= Abbuchung), Besitz oder Limit (falls vorhanden), Zustand. Werte-Balken überall, wo es eine Einheit/Waffe ist (nicht bei Gebäuden/Forschung).

**Mengen-Wähler** (löst F7): ein Segment "x1 x5 x10" in der Kopfzeile von PERSONAL (Fabrik: x1 x5 x10 x30). Gilt für Kauf **und** Aufs-Feld-Zahl im selben Reiter; Standard x1; bleibt gewählt, bis der Reiter gewechselt wird; der Kartenpreis zeigt immer den Gesamtbetrag. Server-Grenze: `recruit`/`weapons` n <= 10, `hire`: n <= 5 reicht (heute 1/5). Fahrzeuge: immer x1 (Wähler dort ausgeblendet). Begründung: 1 Segment statt 3 Knöpfe x 5 Zeilen (F7), Wiederholen ohne Zielen.

### 3.4 Gesamtpreis-Regeln (löst F1, F6, F14)
- **Soldat + Waffe** (Karte): Preis(n) = n x 10.000 + (fehlende Waffen aus dem Lager abgezogen) x Waffenpreis. Hat das Lager schon n Stück, steht nur der Soldatenpreis. Aktion: Client schickt in Folge `recruit n`, `weapons w k` (falls k > 0), `arm w n` (3 Server-Aktionen, vorher gegen Geld geprüft); `autoSelect` setzt danach den Cursor wie heute. **Offen/Risiko:** 3 Rückgängig-Schritte (Teilpaket K, 6.3); sauber wäre eine Server-Aktion `kit` (Rules-Änderung, nur mit Bens Wort).
- **Fahrzeug** (Karte): Preis = Fahrzeug + max(0, Besatzung - freie unbewaffnete Soldaten) x 10.000. Fehlt Besatzung, steht der Zusatz "+n Soldaten" unter dem Preis; Klick = `recruit n` + `buy t`. Der heutige Satz "braucht n unbewaffnete Soldaten" entfällt (F1, F2).
- **Arbeiter:** Karte zeigt Preis, "+30.000/Rd." und "rechnet sich nach 4 Rd." (`ceil(100.000/30.000)`), Zähler "3/50".
- **Fabrik bauen:** Ersparnis-Zeile "bis 1,05 Mio./Rd. gespart (30 AK x 35.000), Betrieb -25.000/Rd." (Zahlen aus `FACTORY`, `WEAPONS.make`, nicht fest verdrahten).
- **Verkaufen/Reparieren:** immer mit Vorzeichen-Zahl: "+10.000" (grün) / "-120.000" (rot), gleiche Schreibweise (F20).
- **Forschung:** Preis der nächsten Stufe, Wirkung "+35 % Schaden und Leben" (Konstante aus `sim.js`), bei Stufe 2 -> 3 Preis 1 Mio.

### 3.5 Reiterleiste: Reiter + Sammelbefehle
```
[PERSONAL][TECHNIK][GEBÄUDE][FORSCHUNG]      [Schraubenschl. 120k] [Flagge 25%] [Wdh.]
```
- **Reparatur-Chip:** Schraubenschlüssel + Gesamtkosten (nur wenn Schaden; sonst Chip grau mit "0"); Klick = `repair id:null`; zu teuer = rot.
- **Rückzug-Chip:** Flaggen-Symbol + aktuelle Stufe ("Aus", "25 %", "50 %", "75 %"); Klick schaltet reihum weiter (Aus > 25 > 50 > 75 > Aus), Tooltip erklärt "Alle Einheiten ziehen sich bei x % Leben zurück". Zeigt gemischte Lage als "~" wenn Einheiten verschieden stehen (Annahme: Client rechnet aus den Rosters; wenn nicht verfügbar nur "Aus/25/..." nach dem letzten Befehl).
- **Wiederholen** (`#rep`, nur wenn Replay vorhanden): nur Symbol, Tooltip.
- Chips tragen die bisherigen `data-a`-Nutzlasten (`repair`, `retreat id:null at:x`); nur Rückzug schaltet am Client weiter.

### 3.6 Symbolik statt Text
Vorhandene Icons im Code: nur die vier Tasten-Symbole (`instruments3d.js drawKeyFace`: Bogenpfeil, Plus, Doppeldreieck, Haken, Canvas-Pfade). Einheiten-Silhouetten gibt es nur als 3D-Modelle (`models3d.js buildUnit`, `holo-models.js UNIT_BUILDERS`), keine 2D. **Entscheidung:** neues kleines SVG-Set als **Inline-SVG-Symbolleiste** (`<symbol>` in einer Datei `tablet-icons.js`, genutzt per `<svg><use href="#i-tank"/></svg>`), 24x24, Linienstärke 1,6, `currentColor` (nimmt Zustandsfarbe an), kein Download, kein Font.

| Gruppe | Symbole (Priorität P1 zuerst) |
|---|---|
| Einheiten | P1: Soldat, Panzer, Artillerie, Hubschrauber, Flugabwehr, MG-Nest, Minigun-Panzer, Arbeiter (Helm), Luftschlag (Bombe/Fadenkreuz) |
| Waffen | P1: AK-47, M-16, Schrotflinte (je als kleines Gewehrprofil; werden über das Soldatenbild gelegt) |
| Werte | P1: Schaden (Fadenkreuz-Treffer), Leben (Herz), Reichweite (Pfeil mit Teilstrichen), Tempo (Doppelchevron) |
| Eigenschaften | P1: gepanzert (Schild), nur Luft, nur Boden, Flächenschaden (Ring), Besatzung (Männchen-Punkte) |
| Aktionen | P1: Münze/$, Schraubenschlüssel, Flagge (Rückzug), Verkaufen (Münze mit Pfeil), Platzieren (Pin), Schloss, Haken, Wiederholen; P2: Fabrik, Wirtschaftsgebäude, Forschung (Kolben), Zielfernrohr, Schnellfeuer, Panzerbrechend |

Etwa 36 Symbole, P1 = 27. Silhouetten orientieren sich an den 3D-Modellen (Seitenansicht, Hauptform: Turm/Rohr, Rotor, Räder). Das chinesische Interface braucht weniger Text, nutzt dieselben Symbole (kein Lokalisierungsaufwand).

**Werte-Balken** (löst F13): 5 Segmente je Wert, Wertebereich aus `statsOf(t, w)` der **gesamten** Einheitenliste normalisiert, gleiche Skala für alle Karten (Vergleich über Reiter hinweg): `seg = clamp(round(5 x sqrt(v / max)), 1, 5)`, `max` = Schaden pro Sekunde 117 (MG-Nest), Leben 700 (Panzer), Reichweite 1000 (Artillerie), Tempo 110 (Hubschrauber). Unbewaffneter Soldat: Schaden 0 Segmente + "Waffe nötig" statt Text. MG-Nest/Artillerie ohne Tempo: Symbol "fest" statt Balken. Gemessene Beispiele (aus `tk4.mjs`): Soldat+AK Schaden 21/s -> 2, Leben 100 -> 2, Reichweite 255 -> 3, Tempo 55 -> 4; Panzer 25/s -> 2, 700 -> 5, 600 -> 4, 30 -> 3; MG-Nest 117 -> 5, 500 -> 4, 380 -> 4, fest.
Eigenschafts-Symbole sitzen als kleine Marken rechts oben ("nur Luft" etc.). Die Legende (4 Wertsymbole mit Wörtern) steht einmal in der Kopfzeile, nicht je Karte.

### 3.7 Farbregeln, Zustände, Rückmeldung
- **Farben** (bestehende Variablen, nichts Neues): Text `--t-tx`, gedämpft `--t-dim`, Preis/Wichtig `--t-hi`, gewählt `--t-glow`, Linie `--t-line`. Neu nur zwei Rollen: **Fehlt/zu teuer** `#ff8f88` (existiert in `tablet-battle`/Konsole) und **Gewinn/Erlös** `#3dff9a` (Lampe/Geld). Kein Amber auf Karten (bleibt "wartet" der Konsole). Farbe trägt nie allein die Aussage (Schloss/Zahl dazu, Farbenblindheit).
- **Rückmeldung nach Kauf** (statt Toast im Tablet-Kopf): (1) Geld in der Konsole blinkt "-60.000" rot für 1 s (Konsolen-Canvas, kleine Ergänzung in `console.js`/`drawMoneyFace`), (2) Besitz-Pille der Karte zählt hoch und leuchtet kurz, (3) bei Auto-Auswahl (Cursor trägt Einheit) Platzier-Streifen. Toast `#msg` bleibt **nur** für Nicht-Platzierung (Hälfte, zu nah, Feld) und echte Serverabweisung.
- **Platzier-Streifen** (löst F17, ersetzt leeren Tablet-Inhalt bei gewählter Einheit): 24 px hoch am Kopf des Inhalts: Einheitenbild + "aufs Feld klicken" + [X] Abbrechen (Touch). Der Reiter bleibt offen (heute `PN=null` in `game.js:209` nur im Flat-Modus).
- **Hover-Vorschau** "Rest 940.000" in der Kopfzeile rechts, nur bei Maus (Touch: entfällt, dort zählt der Geld-Blinker).

### 3.8 Wireframes (Design 520 x 300, Inhalt 494 x 249, Zeichenraster 1 Zeichen = 8 px)
Gemeinsamer Rahmen: Reiterleiste 27 px, Kopfzeile des Inhalts 24 px (Menge, Legende, Vorschau), darunter die Ansicht.

**A) PERSONAL** (Höhe: 24 Kopf + 104 Karten + 6 + 64 Hof/Lager = 198 von 249)
```
 PERSONAL | TECHNIK | GEBÄUDE | FORSCHUNG      [S 120k] [F 25%]
+--------------------------------------------------------------+
| MENGE [x1][x5][x10]  Einnahmen nächste Runde +750k    $ 1,0M |
| +--------+ +--------+ +--------+ +--------+ +--------+       |
| |[Sold.] | |[Sold.] | |[Sold.] | |[Sold.] | |[Arbei.]|       |
| | Soldat | | AK-47  | | M-16   | | Schrot | | Arbeit.|       |
| | 10k $  | | 60k $  | | 110k $ | | 70k $  | | 100k $ |       |
| | ATK -  | | ATK ## | | ATK ## | | ATK ## | | +30k/Rd|       |
| | HP ##  | | HP ##  | | HP ##  | | HP #   | | 4 Rd.  |       |
| | Waffe! | | REI ###| | REI ###| | REI #  | | 3/50   |       |
| +--------+ +--------+ +--------+ +--------+ +--------+       |
| IM HOF [ohne Waffe 9 -] [AK 1 > -] [M16+Visier 2 > -] Sold 12/60|
| WAFFENLAGER [AK 4 > +] [M16 0 > +] [SG 0 > +] [Alle bewaffnen 9]
+--------------------------------------------------------------+
```
Karte 92 x 104 (5 x 92 + 4 x 6 = 484). Zeile IM HOF (alle Soldaten der Basis, L2): Chip = Soldatenbild + Anzahl, "ohne Waffe" ist der erste Chip; Hauptfläche "aufs Feld" (Menge), kleiner Knopf "-" verkauft mit Erlös. "Alle bewaffnen" nur aktiv, wenn Lager und Unbewaffnete > 0. Lager-Chip: Hauptfläche ">" gibt aus (Menge), "+" kauft die Basis-Waffe (Preis auf dem Chip bei Hover/ab Menge); Fabrik-Varianten mit Upgrades (L4) erscheinen als weitere Chips nur mit ">". Lager-Zeile und "Alle bewaffnen" bleiben wie von Ben gewünscht.

**B) TECHNIK** (24 + 2 x 88 + 6 + 40 = 246)
```
 PERSONAL | TECHNIK | GEBÄUDE | FORSCHUNG      [S 120k] [F 25%]
+--------------------------------------------------------------+
| Schaden * Leben * Reichweite * Tempo      Besatzung = Männchen|
| +--------+ +--------+ +--------+ +--------+                  |
| |[Panzer]| |[Artil.]| |[Hubsc.]| |[Flak]  |  4x2 = 8 Plätze:|
| |Panzer 2| |Artil.  | |Hubschr.| |Flugabw.|  6 Fahrzeuge,   |
| |500k    | |400k    | |1 Mio   | |300k    |  Luftschlag,    |
| |o o o   | |o o o   | |o o     | |o o     |  1 Platz frei   |
| |## ##   | |## ##   | |## ##   | |## ##   |                 |
| +--------+ +--------+ +--------+ +--------+ (Reserve: Hinweis|
| +--------+ +--------+ +--------+ +--------+  Besatzung kauft |
| |[Mini]  | |[MG]    | |[Bombe] | | Ziel   |  Soldaten nach) |
| |Minigun | |MG-Nest | |Luftsch.| | setzen |                 |
| |400k    | |50k     | |500k    | | (nach  |                 |
| +--------+ +--------+ +--------+ +--------+                  |
| PARKPLATZ [Panzer x2 100%] [Hubschr. 60% !crew] [MG x1] 3/20 |
+--------------------------------------------------------------+
```
Die achte Zelle ist nur sichtbar, wenn ein Luftschlag gekauft ist ("Ziel setzen/ändern", dann Zielring im Feld). Parkplatz-Chip: Gruppe nach Art, Symbol, HP-Balken (schlechtester), Punkt "!" wenn Besatzung fehlt (Klick = besetzen, wenn Soldaten da), Hauptklick = aufs Feld. Zähler "n/20" statt Fehlermeldung "Limit".

**C) GEBÄUDE** (Segment [Fabrik][Wirtschaft], 24 + 24 + Inhalt)
```
 PERSONAL | TECHNIK | GEBÄUDE | FORSCHUNG
+--------------------------------------------------------------+
| [Fabrik  Stufe ##-][Wirtschaft  --]                            |
| Kapazität  [##########----------] 18/60 frei   Betrieb -25k/Rd|
| Upgrades   [Visier +5k][Schnellf. +5k][Panzerbr. +10k]  (an/aus)
| Waffe      Herst.   (Laden)   Menge x1 x5 x10 x30              |
| [AK] AK-47     15.000   (50.000)        [ + ]   Lager 4        |
| [M16] M-16     30.000   (100.000)       [ + ]   Lager 0        |
| [SG] Schrot    18.000   (60.000)        [ + ]   Lager 0        |
| [Ausbau auf Stufe 3  750.000 $]                                |
+--------------------------------------------------------------+
```
Noch nicht gebaut: eine Karte "Waffenfabrik bauen 1,5 Mio" mit Ersparnis-Zeile (3.4) und drei Eigenschaften als Symbole (30 Waffen/Rd, Betrieb 25k/Rd, billiger als Laden). Wirtschaft: ungebaut = Karte "bauen 500.000"; gebaut = 3x3 Symbolraster (Geld/Produktion/Taktik), Stufen I-III als Punkte, Beschriftung "bald" (Platzhalter bleibt wie beschlossen, aber nur 1 Zeile statt 9 Textblöcke). Segment-Wahl über `data-cat="fac:factory|eco"` (bestehendes Muster).

**D) FORSCHUNG** (4 x 2 Karten, 114 x 110)
```
| +------+ +------+ +------+ +------+     (Einheitenart, nicht Text)
| |[Sold]| |[Pzr ]| |[Art ]| |[Heli]|
| |Soldat| |Panzer| |Artil.| |Hubs. |
| |o o o | |# o o | |o o o | |o o o | <- Stufe I-III als 3 Punkte
| |+35% S| |      | |      | |      |    "+35 % Schaden+Leben"
| |500k$ | |      | |      | |      |
| +------+ +------+ +------+ +------+
| (Flak) (MG-Nest) (Minigun)  [Hinweis: gilt für alle Einheiten der Art, bleibt]
```
Karte: Symbol, Name, 3 Stufenpunkte (gefüllt = erreicht), Wirkung der nächsten Stufe ("+35 %", Symbol Schaden + Herz), Preis; Stufe 3 = "MAX". Eine Hinweiszeile statt 7 abgeschnittener Beschreibungen (F2, F3). Preis-Zustände wie 3.3.

### 3.9 Kontext-Ansichten und Doppelungen
- **Gebäude-Menüs: auf dem Tablet bleiben, aber als Reiter-Inhalt (GEBÄUDE), nicht als eigene Ansicht `#mod`.** Begründung: (1) Fabrik hat eine Tabelle mit 3 Waffen x 4 Mengen, Umschaltern und Kapazität, wiederholt vom Typ "Kaufen" (P6: Menge am Tablet); ein Hologramm am Gebäude hieße 260 px breit, Tabelle ohne Scroll, dazu ein Panel, das in der Aufstellung nie "Zeitdruck" hat (ui-zuordnung Regel 2 gilt nicht). (2) Eine Ansicht weniger (`ctx`, `ctxBack`, Zurück-Knopf): zwei Wege zum selben Inhalt (Reiter und Gebäudeklick) wären sonst P6-Verstoß. (3) Der Feldklick auf Kaserne/Fabrik/Eco bleibt als Abkürzung und öffnet den Reiter (Kaserne: PERSONAL, Fabrik: GEBÄUDE > Fabrik, Eco: GEBÄUDE > Wirtschaft). **Einzige Ausnahme:** Luftschlag-Ziel setzen bleibt im Feld (Zielring), weil das Ziel ein Ort ist.
- **Fahrzeug-/Soldaten-Einzelaktionen:** bleiben/werden Hologramm (`yardActions`, schon da), ergänzt um Besetzen, Aussteigen, Platzieren (`ui-zuordnung.md` Priorität hoch). Das Tablet zeigt nur Mengen, Auswahl und Chips (P6).
- **Doppelungen aufgelöst:** Kaserne (Menü + Reiter) -> nur Reiter; Fahrzeug-Aktionen (Reiter + Hologramm) -> Hologramm einzeln, Tablet Gruppe; Soldaten-Hof -> Hologramm einzeln, Tablet Chip; Einladungslink -> nur Lobby (HUD-Knopf nur, wenn Lobby nicht sichtbar); Tempo-Text -> Taste.

### 3.10 Nicht-Reiter-Ansichten (kurz, nur Diät)
- **Kampf:** Zeit-Balken groß, "Du N | Gegner N" als zwei gegenläufige Balken mit Zahl (Symbol Männchen), [Überspringen]; die zwei Hinweissätze und die Tempo-Box entfallen (Tempo-Taste zeigt "1/2"; Hinweis "Einheit anklicken: Rückzug/Evakuieren" wandert als Tooltip in den Hologramm-Erstkontakt oder als einmaliges Symbol-Hinweisbild). Replay: Tempo x1 x2 x4 als Segment, [Zurück].
- **Warten/Ergebnis/Lobby/Zuschauer:** unverändert, nur Link nicht doppelt.

### 3.11 Kurztexte (de / en / zh); Regel: nie umbrechen, de <= 12 Zeichen auf Karten
| Schlüssel | de | en | zh |
|---|---|---|---|
| Reiter | PERSONAL, TECHNIK, GEBÄUDE, FORSCHUNG | PERSONNEL, TECH, BUILDINGS, RESEARCH | 人员, 装备, 建筑, 研究 |
| Menge | Menge | Qty | 数量 |
| Hof / Lager / Parkplatz | Hof / Lager / Parkplatz | Yard / Stock / Parking | 院子 / 库存 / 停车场 |
| fehlt n | fehlt 12.000 | short 12,000 | 差 12,000 |
| Soldaten nachkaufen | +2 Soldaten | +2 soldiers | +2 士兵 |
| Waffe nötig | Waffe nötig | needs gun | 需武器 |
| rechnet sich | nach 4 Rd. | pays off in 4 rd. | 4 回合回本 |
| Stufe-Wirkung | +35 % Schaden/Leben | +35 % dmg/HP | 伤害/生命 +35% |
| Rückzug alle | Rückzug: 25 % | Retreat: 25 % | 撤退：25% |
| Reparatur | Reparatur 120k | Repair 120k | 修理 120k |
| Ziel setzen | Ziel setzen / ändern | Set / move target | 设定 / 更改目标 |
| Verkaufen | -> Erlös +10.000 | sell +10,000 | 出售 +10,000 |
Die bestehenden `TEXT`-Tabellen (`base.js`) bleiben Quelle; neue Schlüssel in die drei Sprachblöcke, keine Texte in Code.

---

## 4. Klickwege Ist / Soll (T = Tablet-Klicks, F = Feldklick)

| Aufgabe | Ist | Soll | Gewinn |
|---|---|---|---|
| 1 Soldat + AK aufs Feld | 5 T + F (Kaufen, Reiter, AK, Lager, Ausgeben) | 1 T + F (Karte "AK-47") | -4 |
| 5er-Trupp AK aufs Feld | 5 T + F | 2 T + F (Menge x5, Karte) | -3 |
| Panzer kaufen und aufs Feld (Soldaten fehlen) | Sackgasse; mit Soldaten 3 T + F (5er kaufen, Fuhrpark, Panzer) | 2 T + F (Reiter TECHNIK, Panzer-Karte kauft Soldaten mit) | -1 bis Sackgasse weg |
| Arbeiter x5 | 2 T (Kategorie, 5x) | 2 T (Menge x5, Karte) | gleich, aber Wirkung/Amortisation sichtbar |
| Rückzug für alle 25 % | 3 T (aus anderem Reiter) | 1 T (Chip) | -2 |
| Alles reparieren | 2-3 T | 1 T | -1 bis -2 |
| Forschung kaufen | 2 T | 2 T | gleich, +Wirkung sichtbar |
| Fabrik bauen, produzieren, ausgeben | 2 + (1 F + 3-6 T + 3 T) | 2 T + 2 T + 1 T | -6 bis -8 |
| Luftschlag kaufen und zielen | Feldklick Kaserne + 2 T + F (versteckt) | 2 T + F (sichtbar) | gleich, auffindbar |
| Fahrzeug einzeln aufs Feld (später) | 3 T | 1 T (Parkplatz-Chip) | -2 |

---

## 5. Umsetzungsplan

### 5.1 Teilpakete (je eigene Dateien, parallelisierbar; neue Dateien in `public/`)

| TP | Inhalt | Dateien (neu / geändert) | Hängt ab von |
|---|---|---|---|
| **I** Icons | SVG-Symbolleiste, `icon(name)`-Funktion, Prüfseite aller Symbole | neu `tablet-icons.js` | - |
| **K** Kit | Karten-/Balken-/Preis-/Mengen-Bausteine als reine HTML-Funktionen + CSS; Preis-/Gesamtkosten-Logik (3.4) als testbare Funktionen; Kit-Makro (3 Aktionen) | neu `tablet-kit.js`, `tablet-kit.css`, `price.js` (rein, vitest-testbar) | I (nur Symbolnamen) |
| **P** Personal | Reiter PERSONAL (Karten, Hof, Lager, Menge) | neu `tab-personal.js`, `tab-personal.css` | I, K |
| **T** Technik | Reiter TECHNIK + Luftschlag + Parkplatz-Chips | neu `tab-tech.js`, `tab-tech.css` | I, K |
| **G** Gebäude | Reiter GEBÄUDE (Fabrik, Wirtschaft) | neu `tab-build.js`, `tab-build.css` | I, K |
| **F** Forschung | Reiter FORSCHUNG (Karten, Stufen) | neu `tab-research.js`, `tab-research.css` | I, K |
| **H** Hologramm | `yardActions`: Besetzen, Aussteigen, Platzieren; Lage-Fix | `base.js` (nur `yardActions`/`unitInfo`) | - |
| **B** Battle-Diät | Kampfansicht ohne Hinweissätze, Gegenläufige Zähler | `tablet-battle.js/.css` | I |
| **A** Anbindung | 4 Reiter in `index.html`, `ui()` ruft neue Tab-Funktionen, Mengen-State, Sammelbefehl-Chips, Deep-Link statt `openMod`, `#mod`/`ctx` entfernen, Geld-Blinker | `game.js`, `index.html`, `tablet.js`, `tablet-context.js` (löschen), `console.js` | P, T, G, F fertig |
| **R** Abbau | Alte Tab-Funktionen (`recruitTab`, `armouryTab`, `fleetTab`, `factoryTab`, `barracksMenu`, `factoryMenu`, `ecoMenu`, `tablet-tabs.css`) entfernen, i18n aufräumen | `base.js`, `tablet-tabs.css` | A |
| **E** Abnahme | e2e umstellen, Overflow-/Größen-Messung, Screenshots | `test/e2e.mjs`, Messskripte | A |

Konfliktfreiheit: P, T, G, F, I, B, H arbeiten in disjunkten Dateien und laufen parallel; K ist deren gemeinsame Grundlage und zuerst (kleiner Umfang); `game.js` und `base.js` haben genau einen Besitzer je Teilpaket (A bzw. H/R), nie gleichzeitig. Reihenfolge: **I und K parallel -> P, T, G, F, H, B parallel -> A -> R -> E.**

### 5.2 Mess- und Testplan
- **Stabile Hooks (bleiben):** alle `data-a`-JSON-Nutzlasten der Server-Aktionen, Ids `#shop`, `#msg`, `#skip`, `#sp`, `#rep`, `#bn`, `#fin*`, Reiter-Ids `bUni` (PERSONAL), `bBld` (TECHNIK), `bFac` (GEBÄUDE), `bRes` (FORSCHUNG). Neu: `data-kit` (Makro), `data-qty` (Menge), `data-cat` bleibt für das GEBÄUDE-Segment.
- **e2e-Änderungen:** `bArm` entfällt: Zeilen `test/e2e.mjs:66,67,132,240,241,367,368` auf `bUni` (Waffenknöpfe liegen im Lager-Abschnitt von PERSONAL, `data-a` gleich); `#mod`-Zugriffe (Zeilen 355, 376-377) auf Reiter GEBÄUDE; neue Prüfungen: Kit-Kauf (3 Aktionen) gelingt/scheitert atomar, Gesamtpreis auf Karte = Differenz Geld, Fahrzeug mit fehlender Besatzung, Sammel-Chips, Platzier-Streifen [X].
- **Overflow-Messung** (Vorlage `tk1.mjs`, `t5.mjs`): kein Element in `#tbody` mit `scrollWidth > clientWidth` bei `overflow:hidden`, keine abgeschnittene Beschriftung; Zielwert 0 (heute 6 Fahrzeugtexte + 5 Forschungstexte + "Schrotflin..." + "Minigun-Panz...").
- **Größen-Messung:** kleinste Schrift >= 12 css px Design (heute 11); Klickziele >= 26 x 26 Design (`--t-btn-h`); Karten >= 92 x 88.
- **Screenshots** (je Reiter, 4 Zustände: leistbar, zu teuer, gewählt, gesperrt) bei 1600x900, 1100x900, 880x843 (Skala 0,69), 390x844 (flat), alle drei Sprachen; gegen `docs/ui-standard.md`.
- **Klick-Zählung** als Playwright-Szenarien aus Abschnitt 4 (Zielwerte als Assertions).
- **Preis-Tests** (vitest, reine Funktionen): Gesamtpreis(Karte) = `rules.ts`-Abbuchung für Soldat, Kit mit/ohne Lager, Fahrzeug mit fehlender Besatzung, Menge 10, Forschung Stufe 2 -> 3.

### 5.3 Risiken
1. **Kit-Makro = 3 Aktionen, 3 Rückgängig-Schritte, Teilfehler** (Geld reicht, aber `full` bei 60 Soldaten): Vorabprüfung am Client + Fallback-Toast; Dauerlösung `kit`-Aktion im Server (Rules-Änderung, braucht Bens Wort und Regeltests).
2. **Platz:** Karten 92 px breit, Preise mit "1,2 Mio" bei x10; de-Namen "Minigun-Panzer", "Schrotflinte" brauchen Kurznamen (Tabelle 3.11) und Tooltips. Messung pro Sprache.
3. **Kleine Fenster:** Skala 0,69 macht 12 px zu 8,3 px; Empfehlung `console.js layout()`: Tablet-Breite mindestens 440 px (Skala 0,85) und darunter Flat-Modus (`FLAT_BELOW` 700 -> 900). Entscheidung in 6.
4. **Hologramm als einziger Ort für Einzelaktionen:** Touch/Handy-Platzierung des Panels (`placeHolo`); Fahrzeug verkaufen/reparieren bleibt nur im Feld erreichbar. Mitigation: Hologramm vor Abbau von Tablet-Knöpfen (TP H vor R) prüfen.
5. **Mengen-Wähler bleibt auf x10 stehen** -> Fehlkauf. Mitigation: Preis zeigt Gesamtbetrag, Reset beim Reiterwechsel, Rückgängig.
6. **e2e-Bruch** (Hooks, Selektoren): nur `bArm`/`#mod`, Rest unverändert; TP E vor Freigabe.
7. **Symbol-Qualität:** 27 handgezeichnete Symbole lesbar bei 12 px; Mitigation Prüfseite (TP I) bei Skala 0,69.
8. **Rückzug-Chip "Mischzustand":** nur aus Rosters ableitbar (Annahme, ungeprüft).

---

## 6. Entscheidungen für Ben (nur echte)
1. **Fünf Reiter behalten oder vier (Rekrutieren + Waffen zu PERSONAL)?** Empfehlung vier (F4, 6 -> 1 Klick). Alternative B: fünf Reiter wie heute, aber die Kit-Karten ("Soldat + Waffe") im Rekrutieren-Reiter und Waffen nur noch als Lager.
2. **Kit-Kauf als Server-Aktion?** Empfehlung ja, mittelfristig (atomar, ein Rückgängig-Schritt); bis dahin Client-Makro. Berührt `rules.ts` und die Regeltests.
3. **Mindestgröße des Tablets:** heute Skala 0,69 bei 880 px Fenster. Empfehlung 440 px Mindestbreite und Flat-Modus bis 900 px Fensterbreite (vorher 700).

Geprüft gegen: Quelltext (`base.js`, `game.js`, `tablet*.js/css`, `console.js`, `rules.ts`, `sim.js`, `e2e.mjs`), Playwright-Messungen und Screenshots 1600x900 (Reiter, Kaserne-/Wirtschaftsansicht), `ui-zuordnung.md`, `orbit-ui-am-bildschirm.md`, `tasten-design.md` · Offen: Fabrik-Menü und Kampfansicht nicht im Browser fotografiert (nur Code), Verhalten bei 880 px und flat nicht neu gemessen, Hologramm-Panel im Gefecht nicht gemessen, Chips-Mischzustand und Server-`kit`-Aktion ungeprüft, e2e nicht gelaufen (kein Code geändert).

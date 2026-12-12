# Paket: Tablet-Oberfläche neu ordnen, Geld-Anzeige und Bereit-Knopf als echte Geräteteile

Branch: `feature/three-engine`. Nur Plan, kein Spielcode geändert. Stand des Codes: Commit `460dca5`. Alle Zeilenangaben `Datei:Zeile` gelten dafür; `public/render3d.js` wird gerade in einer anderen Sitzung im Arbeitsverzeichnis geändert (Zeilen dort verschoben), Nachlesen daher mit `git show 460dca5:public/render3d.js`.

Belege: Code gelesen (`public/index.html`, `game.js`, `base.js`, `render3d.js`, `models3d.js`, `test/e2e.mjs`, `src/game/rules.ts`) und Screenshots/Messungen im Scratchpad `C:\Users\benkn\AppData\Local\Temp\claude\s\764281872001\scratchpad\` (`pl-d1600-uni.png`, `pl-d1600-bld.png`, `pl-m390-uni.png`, `pl2-info.png`, `pl2-mod.png`, Messskripte `hx-plan.mjs`, `hx-plan2.mjs`, `hx-plan3.mjs`). Was nicht belegt ist, steht als **Annahme**.

---

## 1. Problem · Intent · Goal

- **Problem:** Die Bedienung ist über den ganzen Bildschirm verstreut: Geld, Runde und Timer oben links, „Bereit“ oben in der Mitte über dem Stuhl des Gegners, Einheiten- und Gebäude-Kästen als lose Fenster über dem Feld, Meldungen und Endbildschirm als Überlagerungen. Das Tablet selbst hat fünf Reiter, eine zweizeilige Dauer-Fußleiste mit neun Knöpfen und eine Statuszeile, die nie verschwindet.
- **Intent:** Man sitzt am Holotisch und bedient alles über das Tablet; was das Tablet *ist* (Anzeige und Tasten am Gerät) und was es *zeigt* (Inhalte) soll getrennt und auf einen Blick lesbar sein.
- **Goal:** Jede Oberfläche des Spiels erscheint an genau einer Stelle auf dem Tablet-Bildschirm (Kopf · Reiter · Inhalt · Fuß, nie tiefer als zwei Ebenen). Das Geld steht als Strich-Anzeige und das „Bereit“ als klickbare, physische Taste am Tablet-Körper; der Bildschirm bleibt für Inhalte frei. Regeln, Server und Simulation bleiben unverändert, der Ende-zu-Ende-Test bleibt grün.

---

## 2. Bestandsaufnahme: jede UI-Fläche

„Heute erscheint“ bezieht sich auf Desktop 1600×900 (Modus `wide`, Tablet als CSS3D-Objekt) und Handy 390×844 (Modus `flat`, Tablet unten im Layout).

| # | Fläche | Ausloeser | Inhalt | Code | Heute erscheint |
|---|---|---|---|---|---|
| 1 | Namens-Abfrage `#gate` | Start ohne gespeicherten Namen | Eingabefeld, „Los geht’s“ | Markup `index.html:152`, CSS `:75-81`, Logik `game.js:89-95` (`boot`) | Vollbild-Overlay über allem, vor der Verbindung |
| 2 | Status-Box `#topP` / `#top` | immer | Runde, Basis-HP beider Seiten mit Namen, **Budget**, Timer `#timer` | `index.html:140`, CSS `:17-20,74`; `game.js:180` (`ui`), `:191` (`timer`) | Oben links, halbtransparente Box über dem Feld; auf Handy 3–4 Zeilen (gemessen 59 px hoch) |
| 3 | **Bereit-Knopf `#go`** + Gegner-Status `#opp` in `#center` | Phase `dep` oder `lobby` (`game.js:181`) | „Bereit“ / „Bereit ✓ (zurücknehmen)“; Lampe „Gegner platziert … / bereit / offline“ | `index.html:141`, CSS `:24,62-71,83-84`; `game.js:178,181,186,244` | Oben Mitte (`position:fixed`), auf Desktop **direkt über dem Tablet des Gegners** (`pl-d1600-uni.png`: Knopf bei y 8–63, eigenes Tablet bei y ≈ 557) |
| 4 | Hilfe `#helpBtn` + `#help` | Klick auf „?“ | Langtext + Touch-Hinweis (DE/EN/ZH) | `index.html:142,151`, CSS `:72,82`; `game.js:56,241`; Text `base.js:13` | Rund oben rechts; Panel bis 70 vh hoch über dem Feld |
| 5 | **Tablet `#tablet`** | immer | Rahmen für 5a–5h | `index.html:144-148`, CSS `:26-61`; 3D-Einbau `render3d.js:467-481` (`CSS3DObject`, `setMode`) | 3D: 520×300-css-px-Bildschirm am Hologramm-Modul; klein: `flat` unten (`index.html:29`) |
| 5a | Reiterleiste `#dock` | – | FORSCHUNG · INFANTERIE · FUHRPARK · GEBÄUDE · EINSTELLUNGEN (Ids `bRes bUni bBld bFac bSet`) | `index.html:145`; Umschalten `game.js:316-317` (`tgP`), `:185` | Oberste Zeile des Tablets; auf 390 px zweizeilig (`flex-wrap`, `index.html:32`) |
| 5b | Reiter FORSCHUNG | `PN==='res'` | 5 Karten: Stufe → Stufe+1 mit Preis, je Einheitentyp | `game.js:184` (Zweig am Ende der Kette) | Tablet-Inhalt `#shop` |
| 5c | Reiter INFANTERIE (`uni`) | `PN==='uni'` | Rekrutieren 1/5/10, Waffenkammer, Lager, Hof, Aufs-Feld-Zeilen, Rückzug-für-alle, Alles reparieren | `base.js:69` (`infantryTab`) | Tablet-Inhalt |
| 5d | Reiter FUHRPARK (`bld`, Id `bBld`) | `PN==='bld'` | Kaufliste Fahrzeuge, „In der Basis“ mit Besetzen/Aufs Feld/Reparieren/Verkaufen/Rückzug je Fahrzeug | `base.js:103` (`fleetTab`) | Tablet-Inhalt |
| 5e | Reiter GEBÄUDE (`fac`, Id `bFac`) | `PN==='fac'` | nur „Waffenfabrik bauen 5 Mio“; gebaut: Hinweis „Klick auf die Fabrik …“ | `base.js:129` (`factoryTab`), Hinweistext `:7` | Tablet-Inhalt |
| 5f | Reiter EINSTELLUNGEN | `PN==='set'` | **nur** Sprache (3 Karten) | `game.js:184`, Klick `:208` | Tablet-Inhalt |
| 5g | Statuszeile `#msg` | jede Meldung | Anleitung je Phase, Fehlercodes des Servers (`money`, `phase`, `isReady` …), Platzierfehler (`half`, `near` …), Rundenmeldung, „Verbindung getrennt“ | `index.html:146`; `game.js:53,60,101,102,117-119,137,225,248,319` | Erste Zeile im Tablet-Inhalt, bleibt stehen bis zur nächsten Meldung |
| 5h | Fußleiste `#controls` | immer | `#undo`, `#redo`, `#skip`, `#rep`, `#inv` Einladungslink, `#find`, `#sp` Tempo, `#nw` Neues Spiel, `#sn` Ton | `index.html:147`, CSS `:57-61`; `game.js:187-190,239-252,307` | Unterste Tablet-Zeilen, zweizeilig, ≈ 58 px von 298 (gemessen, `hx-plan.mjs`) |
| 6 | Platzier-Auswahl `S.sel` | „Aufs Feld“ / „Squad“ / Fahrzeug-„Aufs Feld“ | Geisterbild am Cursor (`ghost`), Reichweitenring; **keine Textanzeige** | `game.js:209` (schließt Reiter), `:324-325` (Ghost), `:225` (Klick), `:274` (Rechtsklick bricht ab) | Nur im 3D-Feld; Tablet-Inhalt ist danach leer |
| 7 | Einheiten-Info `#info` | Klick auf Einheit | Werte-Tabelle, Rückzugsstufen, Zurück in die Basis, Reparieren, Verkaufen; im Kampf: Rückzug/Evakuieren | `index.html:86-105,153`; `game.js:227-238,325`; Inhalt `base.js:169` (`unitInfo`) | Schwebender Kasten über der Einheit (`place`, `game.js:236`), im Kampf an der Öffnungsstelle festgehalten (`:235`) |
| 8 | Gebäude-Menü `#mod` | Klick auf eigene Kaserne/Fabrik, nur Phase `dep` | Kaserne: Rekrutieren; Fabrik: Kapazität, Ausbau, Upgrades, Produzieren | `index.html:88-96,154`; `game.js:193-212` (`moduleHit`, `openMod`, `modMenu`); Inhalt `base.js:137,144` | Schwebendes Fenster mit ×, über dem Gebäude am Feldrand (`pl2-mod.png`) |
| 9 | Rundeneinblendung `#bn` | Rundenstart, Kampfbeginn, Rundenausgang | Band „Runde n / Kampf / Sieg / Niederlage / Unentschieden“, 1,1–1,7 s, Warteschlange | `index.html:106-117,155`; `game.js:64-70,119,125` | Band über die ganze Breite bei 34 % Höhe |
| 10 | Endbildschirm `#fin` | Phase `over` | Gewonnen/Verloren, „Gegen …“, Runden, „Nochmal spielen“, „Schließen“ | `index.html:118-131,156`; `game.js:71-74` (`finUi`), `:246-247` | Vollbild-Dimmer über allem |
| 11 | Lobby („Warten auf Mitspieler“) | Phase `lobby` | Kein eigener Bildschirm: Satz in `#msg`, Lampe in `#opp` („wartet auf Mitspieler“), Knöpfe `#inv`/`#find` in der Fußleiste | `game.js:117,178,248,252` | Verteilt auf 3 Stellen (oben Mitte, Tablet-Kopf, Tablet-Fuß) |
| 12 | Zuschauer-Modus | `SEAT===null` | Satz „Du schaust nur zu“, `#go` gesperrt, `#find` sichtbar | `game.js:117,119,186,190` | wie 11 |
| 13 | Gegner offline | `SV.online[opp]===false` | Lampe rot „⚠ Gegner ist offline“ | `game.js:177-178`; CSS `index.html:69-70,84` | Oben Mitte unter „Bereit“ |
| 14 | Verbindung getrennt | WebSocket-Close | Satz „Verbindung getrennt – verbinde neu …“ | `game.js:102,319` | `#msg` |
| 15 | Einladungs-Fallback | Zwischenablage nicht verfügbar | `window.prompt` mit Link | `game.js:248` | Browser-Dialog |
| 16 | Lebensbalken über Einheiten | Phase `bat` | Overlay-Canvas `ov` | `game.js:257-262` | Feld-Overlay, kein Bedienelement (nur der Vollständigkeit halber) |
| 17 | Kamera-Bedienung | Maus/Taste/Touch | keine sichtbare Oberfläche; nur im Hilfetext erklärt | `game.js:265-287`, Text `game.js:35-37` | – |
| 18 | 3D-Körper des Tablets | – | Konsole (`wing`), Leuchtlippe, Rahmen, Streben; **ohne Funktion** | `render3d.js:445-460`; Gegner-Tablet (Rückseite) `:464-466` | am Hologramm-Modul; Knopfblöcke daneben wurden in `460dca5` schon entfernt |
| 19 | Holo-Prototyp | eigene Seite `holo.html` | Moduswahl `#modes`, Labels | `public/holo.html`, `holo.js` | **außerhalb dieses Pakets**, unberührt |

---

## 3. Probleme

**P1 · „Bereit“ liegt weit weg vom Tablet und auf dem falschen Objekt.** `#center` ist oben Mitte fixiert (`index.html:24,141`). Auf Desktop sitzt der Knopf auf dem Gegner-Tablet; gesperrt wirkt er wie ein halb verdecktes blaues Rechteck (`pl-d1600-bld.png`, Zustand `disabled` `game.js:186`). Auf dem Handy liegt er mitten im Bild über dem Feld (`pl-m390-uni.png`: y 66–111). Wer kauft (Tablet unten), muss zum Bildrand oben schauen, um fertig zu melden.

**P2 · Das Geld steht am anderen Bildrand als der Ort, an dem man es ausgibt.** `Budget` steckt im HUD oben links (`game.js:180`), die Preise stehen unten im Tablet. Das Panel ist auf Desktop ≈ 600 px breit, auf dem Handy 4 Zeilen hoch (gemessen `top`: 596×20 bzw. 302×59 px) und überdeckt Feld.

**P3 · Einheiten- und Gebäudeinfo sind lose Fenster über dem Feld.** `#info` und `#mod` (`index.html:86,88`) werden an Bildschirmkoordinaten von Einheit/Gebäude gesetzt (`game.js:199-201,235-237`) und decken Feld, Basis und Gegner-Tablet ab (`pl2-info.png`: Kasten x 520–798, y 87–320). Sie wandern mit der Hologramm-Drehung und werden bei jedem Frame nachgeführt (`game.js:325`).

**P4 · Dieselbe Funktion liegt an mehreren Orten, eine liegt versteckt.** Rekrutieren steht im Reiter INFANTERIE (`base.js:66`) *und* im Kasernen-Menü (`base.js:140`); „Neues Spiel“ als `#nw` (`index.html:147`) *und* `#finAgain` (`game.js:246`); die Fabrik wird im Reiter GEBÄUDE gebaut, aber nur per Klick im 3D-Feld bedient (Hinweistext `base.js:132`, Menü `game.js:194-198`): eine Funktion, die man nur durch Ausprobieren findet.

**P5 · Die Dauer-Fußleiste zeigt neun Knöpfe, von denen je Phase zwei oder drei zählen.** Tempo `#sp` ist im Live-Kampf immer gesperrt (`game.js:187`: `disabled=!!LIVE`) und wirkt nur im Replay (`:170`); „Neues Spiel“ geht nur in `over` (`:187`); „Einladungslink“ nur in der Lobby sinnvoll (immer sichtbar, `index.html:147`); `#skip`/`#rep`/`#find` blenden sich ein und aus (`game.js:189-190`). Ergebnis: ≈ 20 % der Tablet-Höhe (58 von 298 px) für Knöpfe, die meist ohne Funktion sind.

**P6 · EINSTELLUNGEN enthält nur die Sprache.** Ton liegt in der Fußleiste (`game.js:307`), Hilfe oben rechts (`:241`), Name ist nach dem Gate nicht mehr änderbar (`game.js:92-95`). Der Reitername verspricht mehr als er hält.

**P7 · Beim Platzieren wird der Tablet-Bildschirm leer.** `game.js:209` setzt `PN=null`, sobald etwas zum Platzieren gewählt ist; übrig bleibt der alte Satz „Runde 1: Soldaten anwerben …“ (`pl2-info.png`, großes leeres Feld im Tablet). Was gerade gewählt ist, steht nirgends als Text; Abbrechen geht nur per Rechtsklick (`game.js:274`), auf Touch gar nicht.

**P8 · Eine einzige Statuszeile für alles, ohne Ablauf.** `#msg` (`game.js:60`) hält genau einen Text, bis er überschrieben wird: Die Anleitung steht im Reiter FUHRPARK weiter (`pl-d1600-bld.png`), Fehler („Nicht genug Geld“, `base.js:9`) ersetzen sie dauerhaft. Gegnerstatus (`#opp`, oben Mitte), Zeit (`#top`, oben links) und Spielhinweis (`#msg`, Tablet) liegen an drei Orten.

**P9 · Rundenmeldungen und Ergebnis laufen außerhalb des Tablets.** `#bn` (Band über dem Feld) und `#fin` (Vollbild-Dimmer, `index.html:118`) verdecken das Hologramm. Nach „Schließen“ (`game.js:247`) bleibt vom Ergebnis nichts stehen außer einem Satz in `#msg`.

**P10 · Die Lobby hat keine Oberfläche.** Der Einladungslink ist nur ein Knopf, der kopiert; den Link selbst sieht man nicht (Fallback `window.prompt`, `game.js:248`). Wer wartet, sieht Statuslampe, Satz und Knöpfe an drei Stellen (Zeile 11 der Tabelle) und nicht, wer schon da ist.

**P11 · Lesbarkeit auf kleinen Fenstern.** Das Tablet ist in Ruhe nur 480 px (1600×900), 410 px (1024×768), 346 px (768×1024) und 320 px (800×600) breit, bei Design 520 px (Messung `hx-plan3.mjs`, `getBoundingClientRect`). Die festen 11–15-px-Schriften (`index.html:33,42,45,58`) schrumpfen dadurch auf grob 7–10 px. Der Wechsel auf `flat` erfolgt erst unter 360 px Tablet-Breite oder 700 px Fenster (`render3d.js:606-607`); 800×600 bleibt `wide`.

**P12 · Begriffe und Texte sind uneinheitlich.** Reiter „Fuhrpark“ hat die Id `bBld` (Gebäude), „Gebäude“ die Id `bFac` (Fabrik) (`index.html:145`, `base.js:7`); „Vorrat“ (`game.js:13`) wird von „Budget“ überschrieben (`base.js:7` über `game.js:47`), Fehler sagen „Geld“; `index.html:145` hat englische Standardtexte; Textschlüssel `rv yl yr tu td tuT tdT` (`game.js:11`) werden nirgends gelesen, und `game.js:44` (`help`) ist tot, weil `game.js:47` es mit `base.js:13` überschreibt.

**P13 · Funktionsloser Körper.** Die Konsole `wing`, die Streben und die Leuchtlippe (`render3d.js:447-458`) tragen nichts; die Vorderfläche (1,0 Einheiten hoch) ist die einzige Fläche am Gerät außerhalb des Bildschirms und liegt ungenutzt. Das passt nicht zu Bens Wunsch „keine Deko ohne Funktion“.

---

## 4. Zielstruktur

### 4.1 Leitregeln

1. **Eine Funktion, ein Ort.** Was doppelt ist (P4), wird zusammengelegt.
2. **Immer sichtbar:** Kopf (Status) · Reiter · Fuß (Rückgängig/Wiederherstellen und eine Hinweiszeile). **Wechselnd:** Inhalt.
3. **Maximal zwei Ebenen:** Reiter → Kontext-Ansicht (mit „‹ Zurück“, Esc, Rechtsklick). Nie dritte Ebene.
4. **Die Phase entscheidet den Inhalt** (Lobby, Aufstellung, Kampf, Warten, Ergebnis, Zuschauer), die Reiter nur in der Aufstellung.
5. **Meldungen sind Ereignisse, keine Dauertexte:** Fehler als Toast mit Ablauf (≈ 3 s), Zustand in der Statusanzeige.
6. **Geld und Bereit gehören ans Gerät, nicht auf den Bildschirm** (Abschnitt 5).

### 4.2 Bildschirmaufteilung (520×300 css px, Design unverändert)

```
+--------------------------------------------------------------+
| R3  ⏱ 2:41 | Ada 98 ####### 74 Bob | ● BOB PLATZIERT …       |  Kopf   ≈ 24
+--------------------------------------------------------------+
| INFANTERIE  FUHRPARK  GEBÄUDE  FORSCHUNG              [ ⚙ ]  |  Reiter ≈ 28
+--------------------------------------------------------------+
|                                                              |
|   Inhalt des Reiters  (1 Spalte, Zeilen mit Preis-Kapsel,    |  Inhalt ≈ 190
|   scrollt innen; Platzier-Streifen oben, wenn etwas          |  (heute 185)
|   zum Platzieren gewählt ist)                                |
|                                                              |
+--------------------------------------------------------------+
| ↶  ↷        Hinweis-/Toast-Zeile               [ Aktion ]    |  Fuß    ≈ 22
+--------------------------------------------------------------+
        ▼ am Tablet-Körper, nicht auf dem Bildschirm ▼
   [ Strich-Skala Geld ·········|········ 9.940.000 $ ]  [BEREIT]
```

Rechnung der Höhe: 300 − (Padding 15 + Rahmen 4) − Kopf 24 − Reiter 28 − Fuß 22 − 3 Abstände à 5 ≈ **192 px** Inhalt. Der Inhaltsraum wächst nur wenig (185 → 192 px); der Gewinn liegt darin, dass nichts mehr doppelt oder dauerhaft belegt ist (Budget, Bereit, Gegnerlampe, `#msg`, neun Knöpfe).

**Kopf** (ersetzt `#topP`, `#top`, `#timer`, `#opp`, Teil von `#msg`): Runde · Restzeit · Basis-HP beider Seiten mit Namen · Statusanzeige mit Lampe (`● wartet auf Mitspieler`, `● Gegner platziert …`, `● Gegner ist bereit`, `● du bist bereit`, `● Kampf läuft`, `⚠ Gegner offline`, `● Verbindung getrennt`, `Zuschauer`).

**Reiter** (Ids und Reihenfolge nach Bens eigener Aufzählung, e2e-Ids bleiben): INFANTERIE `bUni` · FUHRPARK `bBld` · GEBÄUDE `bFac` · FORSCHUNG `bRes` · ⚙ SYSTEM `bSet`. Nur in der Aufstellung aktiv; in Lobby/Kampf/Ergebnis bleibt nur ⚙ nutzbar, die anderen sind ausgegraut (nicht verschwunden, damit die Leiste nicht springt).

**Inhalt je Reiter:**
- INFANTERIE: wie `base.js:69`, aber einspaltig, jede Zeile = Name · Wirkung · Preis-Kapsel; „Alles reparieren“ und „Rückzug für alle“ gebündelt als letzte Gruppe „Alle Einheiten“.
- FUHRPARK: Kaufliste oben, „In der Basis“ (eigene Fahrzeuge) darunter; je Fahrzeug eine Karte, die per Tipp die Kontext-Ansicht (4.4) öffnet statt vier Zeilen Knöpfe auszubreiten.
- GEBÄUDE: zwei Einträge **Kaserne** und **Waffenfabrik** (bauen für 5 Mio, danach „Stufe n ›“). Tipp öffnet die Kontext-Ansicht des Gebäudes. Der Hinweis „Klick auf die Fabrik im Feld“ (P4) entfällt, der Klick im Feld bleibt als Abkürzung.
- FORSCHUNG: wie heute, einspaltig.
- ⚙ SYSTEM: Sprache · Ton an/aus · Hilfe (aufklappbar, ersetzt `#helpBtn`/`#help`) · Name ändern · Einladungslink · Tastenkürzel (Q/E, Pfeile, Strg+Z/Y).

**Fuß:** links `↶ ↷` (immer, `#undo`/`#redo`), Mitte Hinweis-/Toast-Zeile (ersetzt `#msg`), rechts eine phasenabhängige Aktion: Kampf → „Überspringen“ (`#skip`); Aufstellung/Ergebnis nach Kampf → „Kampf wiederholen“ (`#rep`, wenn `SV.replay`); im Replay zusätzlich Tempo `#sp`. Alles andere (Neues Spiel, Gegner suchen, Einladung, Ton) wandert in den Phasen-Bildschirm oder ⚙.

### 4.3 Navigation

| Ebene | Was | Hin | Zurück |
|---|---|---|---|
| 0 | Phasen-Bildschirm (Lobby, Kampf, Warten, Ergebnis, Zuschauer) | Phasenwechsel durch den Server (`applyView`, `game.js:108`) | automatisch |
| 1 | Reiter (nur Phase `dep`) | Reiter antippen; ⚙ immer | anderer Reiter |
| 2 | Kontext-Ansicht (Einheit, Fahrzeug, Gebäude) | Klick im Feld auf Einheit/Gebäude **oder** Tipp auf eine Karte in Reiter 1 | „‹ Zurück“, Esc, Rechtsklick im Feld, Reiterwechsel; verschwindet von selbst, wenn die Einheit nicht mehr existiert (im Kampf Hinweis „Einheit ist nicht mehr im Kampf“) |

Platzier-Modus ist **kein** Reiterzustand: ein Streifen am oberen Inhaltsrand („▶ AK-47 ×1 → in deine blaue Hälfte klicken [Abbrechen]“) ersetzt das Leeren des Bildschirms (P7). Der Reiter bleibt geöffnet (`game.js:209` entfällt im Modus `wide`; im Modus `flat` bleibt das Einklappen, weil der Inhalt dort das Feld verdeckt, `index.html:37`). Gewählte Zeile bleibt hervorgehoben (`.sel`, `index.html:48`).

### 4.4 Klick auf Einheit oder Gebäude: Kontext-Ansicht statt loser Fenster

> **Änderung 12.12.2026:** Die Einheiten-Info (Werte + Befehle) ist keine Tablet-Kontext-Ansicht mehr, sondern ein Hologramm-Panel `#uholo` über der Einheit (`public/unit-holo.js/.css`, Aufruf `info()` in `game.js`; folgt der Einheit per `R.projC`, klemmt an den Rändern, klappt nach unten um; schließt per X, Esc, Klick ins Leere, Einheit weg oder Phasenwechsel). Knöpfe behalten `data-a`. Auf dem Tablet bleibt die Kontext-Ansicht nur für Gebäude-Menüs (`#mod`). Die Abschnitte „Position fest“ und „Kampf“ unten gelten dafür nicht mehr.

```
+--------------------------------------------------------------+
| ‹ ZURÜCK     SOLDAT · AK-47 · Stufe 1                        |
| HP ########## 100/100   Angriff 13   Feuerrate 1,43/s        |
| Reichweite 260   Ziele Boden+Luft   Tempo 55 (Rückzug 66)    |
| RÜCKZUG AB  [Aus] [25 %] [50 %] [75 %]                       |
| [Zurück in die Basis]  [Reparieren · …]  [Verkaufen +10.000] |
+--------------------------------------------------------------+
```
- **Inhalt:** exakt `unitInfo()` (`base.js:169`): `html` (Tabelle, ändert sich im Kampf je Tick) und `actions` (Knöpfe) bleiben **getrennt** gerendert, damit laufende Werte keine Klicks verschlucken (Kommentar `base.js:165-168`). Die Kontext-Ansicht behält die Struktur zweier Kinder von `#info` und die Knopf-Attribute `data-a`, damit `game.js:238` und e2e unverändert greifen.
- **Position fest:** auf dem Tablet statt an der Einheit; die Ankerlogik `place()` (`game.js:236`) und das Festhalten im Kampf (`:235`) entfallen. Die Einheit bleibt durch den vorhandenen Ring (`ring`, `game.js:325`) markiert.
- **Gebäude:** Kaserne = `barracksMenu()` (`base.js:137`), Fabrik = `factoryMenu()` (`base.js:144`); Auslöser: Klick im Feld (`moduleHit`, `game.js:194`) oder Karte im Reiter GEBÄUDE. Das Gebäude im Feld wird zusätzlich mit einem Ring markiert (Annahme: `setRing` aus `render3d.js` mit Gebäudemitte aus `moduleAt`, `models3d.js:153`, wiederverwendbar; im Paket zu prüfen).
- **Kampf:** im Kampf zeigt die Kontext-Ansicht die Befehle „Rückzug“ / „Evakuieren“ (`unitInfo` mit `order`), fest an einem Ort, nicht mehr an der wandernden Einheit.

### 4.5 Lobby, Warten, Kampf, Ergebnis

| Phase | Bildschirm | Inhalt |
|---|---|---|
| `lobby` (+ ohne Gegner) | **LOBBY** | Zwei Plätze „Du: Ada ✓“, „Gegner: wartet …“; Einladungslink **sichtbar** als schreibgeschütztes Feld mit „Kopieren“ (ersetzt `window.prompt`-Fallback); „Gegner suchen“ (Matchmaking `game.js:252`); Reiter ausgegraut, ⚙ aktiv |
| `dep` | Reiter 1 / Kontext 2 | s. o.; Kopf zeigt Gegnerstatus und Restzeit |
| `bat` | **KAMPF** | „Kampf läuft“, Fortschritt (Kampfzeit gegen `battleSecs`), „Einheit anklicken für Rückzug/Evakuieren“, „Überspringen“ im Fuß |
| `wait` | **WARTEN** | „Kampf vorbei – warte auf das Ergebnis …“ |
| `over` | **ERGEBNIS** (ersetzt `#fin`) | Titel Gewonnen/Verloren, „Gegen …“, Runden, **Nochmal spielen** (`#finAgain`), **Feld ansehen** (`#finX`), „Kampf wiederholen“; kein Vollbild-Dimmer, das Hologramm bleibt frei sichtbar |
| Zuschauer | **ZUSCHAUER** | Text „Du schaust nur zu“, Kopf zeigt beide Namen; Bereit-Taste gesperrt, Geld-Anzeige leer (`view.sup===null`, `rules.ts:600`) |
| Rundenwechsel | Kopf blinkt + Streifen | Rundeneinblendung `#bn` wandert als Streifen **auf den Tablet-Inhalt** (Kampf / Sieg / Niederlage / Runde n, +Einkommen); Warteschlange bleibt (`game.js:64-70`); Entscheidung siehe Frage 1 |

### 4.6 Beispielablauf einer Runde in 6 Schritten

1. **Lobby.** Ben öffnet den Link, Tablet zeigt LOBBY mit Einladungslink und „Gegner: wartet …“; Bereit-Taste dunkel, Geld-Anzeige steht auf 10 Mio.
2. **Aufstellung beginnt.** Der Gegner tritt bei; Kopf: `R1 ⏱ 3:00 · ● Gegner platziert …`; Reiter INFANTERIE offen, Bereit-Taste noch dunkel (noch keine Einheit, `game.js:186`).
3. **Kaufen und platzieren.** „5× Soldat“, Waffen kaufen, „Aufs Feld“: Platzier-Streifen erscheint, Inhalt bleibt sichtbar; die Strich-Skala sinkt sichtbar (Zeiger fährt weich), die Ziffernzeile zählt auf `9.700.000 $` (5 Soldaten 50.000 + 5 AK-47 250.000). Klick ins Feld: Einheiten stehen; Bereit-Taste wird **bernsteinfarben** und atmet (bereit zum Drücken).
4. **Prüfen.** Klick auf eine Einheit: Kontext-Ansicht „SOLDAT“ mit Rückzug ab 50 %; „‹ Zurück“; Klick auf die Kaserne im Feld: Kontext „KASERNE“. Fehler (z. B. zu nah an der Basis) kommen als Toast in den Fuß und verschwinden nach ≈ 3 s.
5. **Bereit.** Taste drücken: sie **rastet ein** (grün), Kopf `● du bist bereit`, Gegnerlampe blinkt bernstein, wird grün, sobald auch der Gegner bereit ist. Der Kampf startet: Streifen „KAMPF · Runde 1“, Taste dunkel, Tablet zeigt KAMPF mit „Überspringen“.
6. **Ergebnis der Runde.** Streifen „SIEG · Gegner-Basis verliert 4“, dann „Runde 2 · +2 Mio“: der Zeiger steigt um **zwei Striche**, Taste wird wieder bernsteinfarben, Überlebende stehen noch; weiter bei Schritt 3. Fällt eine Basis auf 0 HP: Bildschirm ERGEBNIS mit „Nochmal spielen“.

---

## 5. Physische Elemente: Bereit-Taste und Geld-Anzeige

### 5.1 Lage am Tablet-Körper

Heute (`makeTablet`, `render3d.js:445-460`, Einheiten im Tablet-Raum, Schirmbreite `TW = 9.1`, Neigung des Bildschirms 26°, `:438`): `wing` ist eine Box 10,3 × 1,0 × 5,2 bei `(0,-0.5,2.0)` (Oberseite y = 0, Vorderkante z = 4,6), die Leuchtlippe liegt bei z = 4,55, der Schirm beginnt bei z = `SB = 3.6` (`:439`). Davor bleiben also nur **1,0 Einheiten** Tiefe (= 53 px bei 1600×900, gemessen 480 px / 9,1).

**Sichtbarkeit, gerechnet:** Die Kamera blickt unter `TILT = 0.55 rad ≈ 31,5°` herab (`render3d.js:30,504-507`). Eine Fläche mit Neigung α gegen die Waagerechte erscheint mit dem Faktor `sin(31,5° + α)`: waagerecht 0,52, senkrecht 0,85, **40° geneigt 0,95**. Eine flache Deckfläche wäre also stark gestaucht und Ziffern kaum lesbar; eine **Pultschräge** ist die richtige Form.

**Umbau (Annahme zu den Maßen, im Paket A2 am Screenshot nachzustellen):**
- `wing` kürzer bis z ≈ 3,7 und davor eine **Pultschräge** um ≈ 40° (Oberkante bei y = 0, z = 3,7; Unterkante bei y = −1,0, z ≈ 4,9). Schräge Länge ≈ 1,56, Breite 10,3. Die Vorderkante bleibt nahe der heutigen (z ≈ 4,9 statt 4,6), die Kamera-Einpassung `fitWide` (`render3d.js:497-518`) muss die Punkte `[±(TW/2+0.6), -1, 4.7]` (`:502`) auf die neue Kante setzen, sonst schneidet sie ab.
- Die Streben (`:454-458`) bleiben (tragen den Schirm); die Leuchtlippe wandert an die neue Vorderkante. Nur das **eigene** Tablet `TG` (`:461`) bekommt die Instrumente; `TG2` (Gegner, Rückseite) bleibt schmucklos.

Belegung der Schräge (Breite 10,3):

```
 0.3        5.4                  0.3     2.6        (Einheiten, ± Rand 0.35)
+------------------------------+  +------------------+
| |.|.|.|:|.|.|.|.|:|.|.|.|.|: |  | ○Du    ○Gegner   |  ← Lampen
| ####################|........ |  | [   BEREIT     ] |  ← Taste 2.2 × 1.0
|     9 . 9 4 0 . 0 0 0  $      |  +------------------+
+------------------------------+
   Geld: Strichband + Ziffernzeile       Taste mit Lampen
```

### 5.2 Geld-Anzeige: Strichband mit Ziffernzeile

- **Wertebereich (belegt):** Startgeld `START_MONEY = 10_000_000`, Einkommen je Runde `INCOME = 2_000_000` (`src/game/rules.ts:17-18`, angewandt `:577-578`); Preise von 10.000 (Soldat, `public/sim.js:18`) bis 5.000.000 (Fabrik, `base.js:40`). Eine Obergrenze für Geld gibt es in den Regeln nicht (Annahme aus `rules.ts`: keine `cap`-Zeile gefunden).
- **Skala:** 0 … **20 Mio** (= 2 × Startgeld, Konstante `GAUGE_MAX` in der neuen Datei `public/instruments.js`, Kommentar „muss zu rules.ts passen“ wie `base.js:39-40`). **21 Striche**, einer je 1 Mio, jeder fünfte länger (0, 5, 10, 15, 20); keine Beschriftung (Bens Wunsch „nur mit Strichen“). Startgeld = Mitte, Einkommen = zwei Striche je Runde, Fabrik (5 Mio) = ein Viertel der Skala. Strichabstand ≈ 13 px bei 1600×900 und ≈ 9 px bei 800×600 (aus 5,0 Einheiten / 20 × gemessener Tablet-Breite).
- **Anzeige:** Striche bis zum Wert **leuchten** (Cyan wie das Tablet), darüber gedimmt; ein feiner Zeiger (helle Linie) sitzt auf dem exakten Wert. Zeiger und Striche folgen dem neuen Wert in ≈ 450 ms (Ease-out), die Textur wird nur während der Bewegung neu gezeichnet.
- **Ziffernzeile:** darunter, klein, mit Tausenderpunkten: `9.940.000 $` (de) / `$9,940,000` (en, zh), Format aus `money()` (`base.js:48`) abgeleitet; Höhe ≈ 0,34 Einheiten ≈ 18 px bei 1600×900 (≈ 12 px bei 800×600, Annahme: noch lesbar, sonst Flat-Modus-Regel in 5.5). Die Striche zeigen grob wie viel Spielraum bleibt, die Ziffern auf 10.000 genau (ein Soldat = 0,01 Strich, nur in den Ziffern sichtbar).
- **Überlauf:** über 20 Mio bleiben alle Striche an, der letzte blinkt bernsteinfarben; die Ziffern zeigen den echten Wert. **Zuschauer** (`sup===null`): alle Striche aus, Ziffern „—“. Weniger Geld als der billigste Posten (< 10.000): Ziffern rot.
- **Technik:** `CanvasTexture` (1024×200) auf der Schräge, gezeichnet von einer **reinen** Funktion `drawGauge(ctx, w, h, value, opts)` aus `public/instruments.js`; dieselbe Funktion zeichnet im Flat-Modus ein 2D-Canvas (5.5). Farbraum: `texture.colorSpace = SRGBColorSpace`, damit Bloom und `OutputPass` (`render3d.js:661-663`) die Farben nicht verschieben (Annahme: dort wird getonemappt; Prüfpunkt im Paket).

### 5.3 Bereit-Taste

- **Form:** Kappe 2,2 × 1,0 Einheiten, 0,3 hoch, auf der Schräge; Beschriftung „BEREIT“ (de/en/zh aus `tr('rdy')`, `game.js:16`) als Canvas-Textur auf der Kappe. Daneben zwei Lampen **Du / Gegner** (Funktion: wer ist bereit; ersetzt `#opp`, `game.js:181`). Ohne Funktion nichts dazu.
- **Größe relativ:** Kappe = 24 % der Schirmbreite; bei 1600×900 ≈ 117 × 50 px, bei 800×600 ≈ 77 × 36 px (gemessene Tablet-Breiten 480/320 px). Unsichtbare **Trefferfläche** ×1,3 (≈ 100 × 47 px klein), Annahme: gängige Mindestziele 44–48 px (Apple/Material, nicht aus dem Repo belegt); `R.keyHitPx()` liefert die gemessene Größe, unter 44 px geht der Modus auf `flat` (5.5).
- **Zustände** (abgeleitet aus `S.ph`, `S.ready`, `SEAT`, `S.ros`, `game.js:186`):

| Zustand | Wann | Aussehen / Verhalten |
|---|---|---|
| `locked` | `SEAT===null`, Phase ≠ `dep`, oder noch keine Einheit und nicht bereit | Kappe dunkel, Lampe aus, kein Hover; Druck wackelt die Kappe kurz und die Hinweiszeile erklärt den Grund (`noUnits`/`phase`) |
| `armed` | `dep`, nicht bereit, ≥ 1 Einheit | bernsteinfarben, langsames Atmen, Hover heller, Zeigerhand |
| `down` | bereit, Gegner noch nicht | Kappe 0,12 abgesenkt (gerastet), grün; nochmal drücken = zurücknehmen (wie heute `game.js:244`) |
| `waiting` | `down` und Gegner offline oder platziert | wie `down`, Du-Lampe grün, Gegner-Lampe bernstein blinkend (rot bei offline) |
| `both` | beide bereit, Kampf beginnt | beide Lampen grün, kurz (bis Phasenwechsel) |
| `battle` | Phase `bat`/`wait`/`over` | wie `locked`, Du-Lampe zeigt Ausgang der Runde nicht (nur Aus) |

  Einrasten und Loslassen animieren über ≈ 80 ms; Aktivierung beim Loslassen (wie Mausklick `cv.onclick`, `game.js:226`).
- **Klickbarkeit (Raycast gegen CSS3D):** Das Tablet-Element liegt in `#css3d` über dem Canvas; `#css3d` ist `pointer-events:none`, nur `#css3d #tablet` fängt Zeiger (`index.html:30-31`, `render3d.js:469`). Die Taste liegt **außerhalb** des Schirmvierecks, ihre Pixel gehören also dem Canvas `#cv`. Klicks kommen dort wie bisher über `cv.onclick` (`game.js:226`) bzw. `pointerup` (Touch, `:286`) in `tap()` (`:222`). Neu: **vor** `unitAt()` ruft `tap()` `R.pickKey(clientX, clientY)` auf; die Funktion nutzt den vorhandenen `Raycaster rc` (`render3d.js:495`) und `rc.setFromCamera(…)` wie `pick()` (`:565-568`) gegen die unsichtbare Trefferfläche der Taste und liefert `'ready'` oder `null`. Der Treffer verbraucht den Klick (kein Platzieren). `cv.onmousemove` (`game.js:214`) setzt Cursor und Hover-Glanz. Der Raycast nutzt die **aktuelle** Kamera, also auch mit Kopfdrehung und Zoom.
- **Hover-Zoom-Falle:** Über dem Tablet zoomt die Kamera um 25 % ein (`render3d.js:526-552`, `look.over` nur für `#tablet`-Rechteck, `:529`); die Taste läge beim Anfahren unter dem Zeiger weg, und `tabDown` (`:554`) hält nur den Schirm im Bild. Lösung: `look.over` auch wahr, wenn der Zeiger über der Taste oder der Schräge liegt (Hit-Test gegen deren Bildschirmrechteck), und Abnahme: bei `look.t = 1` liegt die Taste-Mitte bei NDC y > −0,98 (sichtbar) und wandert nicht mehr als 8 px zwischen `mousemove` und `click`.

### 5.4 Der Ablauf im Code (Schnittstelle, damit Pakete parallel laufen)

`render3d.js` bekommt (Paket A2) fertig: `R.setInstruments({ money, keyState, oppState, lang })`, `R.pickKey(cx, cy) → 'ready' | null`, `R.keyHover(bool)`, `R.keyPress(bool)`, `R.mode() → 'wide' | 'flat'`, `R.keyScreen() → {x, y, w, h}` (für Tests). `game.js` ruft sie in `ui()` und `tap()` (Paket A9). `public/instruments.js` (Paket A1) liefert: `GAUGE`, `drawGauge`, `fmtDigits(value, lang)`, `readyKeyState({seat, ph, ready, oppReady, oppOnline, units})` (rein, testbar mit vitest wie `test/rules.test.ts:2`).

### 5.5 Flat-Modus (kleine Fenster, Handy, Touch)

Wenn `mode==='flat'` (`render3d.js:606-607`: `vw < 700` oder Tablet-Breite < 360) oder die Trefferfläche < 44 px wäre, entfällt der 3D-Körper (`TG.visible=false`, `:480`). Stattdessen zeigt das Tablet **am unteren Rand seines Elements** eine Fußzeile `#tfoot` (ersetzt `#controls`): links ein 2D-Canvas mit derselben `drawGauge`-Zeichnung (Höhe ≈ 32 px, darunter die Ziffern), rechts ein **Knopf ≥ 56 × 44 px** im Look der Taste (CSS-Zustandsklassen `locked/armed/down/waiting`), Lampen als zwei Punkte darüber. Die Zeile hat dieselbe Zustandsfunktion `readyKeyState`. Das Element `#go` bleibt als Knopf dieser Zeile bestehen (e2e-Id) und dient im Modus `wide` als unsichtbarer, per Tastatur erreichbarer Zwilling (`aria-label`), nicht als Klickziel.

---

## 6. Umsetzungsplan in Arbeitspaketen

**Grundsatz:** Parallel laufende Pakete teilen **keine** Datei. Dafür legt A0 das Gerüst an (Regionen, Bildschirm-Register, Stub-Dateien) und alte und neue Oberfläche laufen zunächst nebeneinander; die neue wird über Schalter `?tablet=2` (Annahme: URL-Parameter, kein Server-Eingriff) zugeschaltet. A10 schaltet um und räumt auf. `public/` wird als statisches Asset ausgeliefert (`wrangler.jsonc:5-8`), neue Dateien brauchen keine Konfiguration (Annahme: gleiche Auslieferung wie `sim.js`).

| Paket | Ziel | Dateien (nur diese) | Abnahme (prüfbar) | Abhängig von | Parallel mit |
|---|---|---|---|---|---|
| **A0 Gerüst** | Tablet-Markup und -CSS aus `index.html`/`game.js` in `tablet.js` + `tablet.css` auslagern; Regionen Kopf/Reiter/Inhalt/Fuß; Register `screens = {head, lobby, battle, context, system}` mit Stub-Dateien; Schalter `?tablet=2`; **alle alten Ids bleiben**, Verhalten unverändert | `public/index.html`, `public/game.js`, neu `public/tablet.js`, `public/tablet.css`, Stubs `tablet-head.js/.css`, `tablet-lobby.js/.css`, `tablet-battle.js/.css`, `tablet-context.js/.css`, `tablet-system.js/.css` | `npm run test:e2e` unverändert grün (19 Schritte); Screenshot 1600×900 und 390×844 pixelgleich bis auf ±2 px zu `pl-d1600-uni.png` / `pl-m390-uni.png` | – | A1, A4 |
| **A1 Instrument-Logik** | Reine Funktionen: `GAUGE` (20 Mio, 21 Striche), `drawGauge`, `fmtDigits`, `readyKeyState` | neu `public/instruments.js`, neu `test/instruments.test.ts` | vitest: Zustandstabelle aus 5.3 (alle Zeilen), Werte 0 / 9.940.000 / 20.000.000 / 25.000.000 / `null` ergeben die erwartete Zahl leuchtender Striche (0 / 9 / 20 / 20+Blinken / 0), `fmtDigits` für de/en/zh | – | A0, A4 |
| **A4 Reiter-Inhalte** | Einspaltige Zeilen, Preis-Kapseln, GEBÄUDE-Reiter mit Kaserne und Waffenfabrik als Einträgen, Fahrzeugkarten ohne Knopfwand, Gruppe „Alle Einheiten“; `unitInfo`, `barracksMenu`, `factoryMenu` unverändert (A7 nutzt sie) | `public/base.js`, neu `public/tablet-tabs.css` | `#shop [data-a=…]` und `[data-s=…]` weiter vorhanden (`test/e2e.mjs:35,60,70,223`); Screenshots der vier Reiter ohne Scrollen für ≤ 6 Zeilen; alle Strings in DE/EN/ZH | – | A0, A1 |
| **A2 3D-Pult** | Pultschräge, Geld-Strichband, Bereit-Taste samt Lampen und Trefferfläche, API aus 5.4 in `render3d.js`, `look.over` um Taste/Schräge erweitert, `fitWide`-Punkte angepasst; nur `TG` | neu `public/instruments3d.js`, `public/render3d.js` | Per Skript (Debug-Hook `window.__r3d`, nur in diesem Paket): `pickKey` liefert `'ready'` im Tastenzentrum und `null` 60 px daneben und auf dem Schirm, bei 1600×900, 1024×768, 768×1024, 800×600; Striche leuchten für 0 / 10 / 20 / 25 Mio wie A1; kein Mesh ohne Funktion; Screenshots der 6 Tastenzustände; Taste-Mitte bei `look.t=1` bei NDC y > −0,98 | A1 | A0, A3, A4, A5–A8 |
| **A3 Kopf und Toast** | Kopfzeile (Runde, Zeit, HP, Statusanzeige mit Lampe) und Toast/Hinweiszeile; Ids `#top`, `#timer`, `#opp`, `#msg` bleiben (im Kopf/Fuß) | `public/tablet-head.js`, `public/tablet-head.css` | Alle Statustexte aus Tabelle Zeile 3/5g/13/14 erscheinen im Kopf bzw. Fuß; Toast verschwindet nach 3 s; `#top` enthält beide Namen (`e2e:91-92`); `#timer` matcht `/\d+ s/` (`e2e:93`) | A0 | A2, A4–A8 |
| **A5 Lobby und Zuschauer** | Bildschirm LOBBY (Plätze, sichtbarer Link, Kopieren, Gegner suchen) und ZUSCHAUER; `#inv`, `#find` ziehen um | `public/tablet-lobby.js`, `public/tablet-lobby.css` | Zwei Browser: Link-Feld zeigt `location.href`; „Kopieren“ setzt Zwischenablage; `#find`-Test (`e2e:195-206`) grün | A0 | A2–A4, A6–A8 |
| **A6 Kampf, Ergebnis, Einblendung** | KAMPF- und WARTEN-Bildschirm, ERGEBNIS (Ids `#fin #finT #finS #finAgain #finX` ziehen ins Tablet, Dimmer entfällt), `#bn` als Streifen im Tablet; `#skip`, `#rep`, `#sp` im Fuß nur wenn relevant | `public/tablet-battle.js`, `public/tablet-battle.css` | `window.hexfront.banners` gleiche Folge (`e2e:213-243`); `#fin` verborgen/sichtbar und `#finT`-Text (`e2e:246-259`); Hologramm im Ergebnis nicht abgedunkelt (Screenshot, mittlere Feldhelligkeit gleich wie in `dep`, ±3 %) | A0 | A2–A5, A7, A8 |
| **A7 Kontext-Ansicht** | Einheit/Fahrzeug/Kaserne/Fabrik auf dem Tablet statt `#info`/`#mod`; „‹ Zurück“, Esc, Ring am Gebäude; Struktur zweier Kinder wie `#info` | `public/tablet-context.js`, `public/tablet-context.css` | Klick auf Einheit zeigt Werte-Regex wie `e2e:107`, `[data-a*='"at":0.5']` und `button.sell` klickbar (`e2e:108-111`), nach Verkauf verborgen (`e2e:112`); Kaserne-Klick zeigt Rekrutier-Zeile; im Kampf Rückzug-Knopf feststehend (`e2e:134-139`) | A0 | A2–A6, A8 |
| **A8 System** | ⚙ mit Sprache, Ton (`#sn`), Hilfe (aufklappbar, ersetzt `?`), Name ändern, Tastenkürzel | `public/tablet-system.js`, `public/tablet-system.css` | Sprachwechsel DE/EN/ZH färbt alle Reiter um; Ton-Umschalter ändert `MUTE` sichtbar; Hilfe öffnet und schließt | A0 | A2–A7 |
| **A9 Verdrahtung Gerät** | `ui()` ruft `R.setInstruments`; `tap()` ruft `R.pickKey` vor `unitAt`; `cv.onmousemove` Hover; Flat-Fußzeile `#tfoot` mit `drawGauge` und Knopf `#go`; Hook `window.hexfront.key` (Zustand, Bildschirmrechteck) | `public/game.js`, `public/index.html`, `public/tablet.css` | Taste in 2 Browsern: Druck → `view.ready` kippt, Zustände durchlaufen die Tabelle 5.3; `elementFromPoint` an `keyScreen()` ist `#cv`; Flat 390×844: Knopf ≥ 44 px hoch | A0, A1, A2, A3 | A5–A8 nur falls diese `game.js` nicht anfassen (sie tun es nicht) |
| **A10 Umschalten und Aufräumen** | Neue Oberfläche als Standard; alte Ids/Elemente `#topP #center #helpBtn #help #info #mod #bn #controls` entfernen; `game.js:209` modusabhängig; tote Texte (`rv yl yr tu td tuT tdT`, `game.js:44`) entfernen; `test/e2e.mjs` anpassen (7.) | `public/index.html`, `public/game.js`, `public/base.js`, `test/e2e.mjs` | `npm run typecheck`, `npm test`, `npm run test:e2e` grün; kein Element mit alter Id mehr im DOM außer den bewusst erhaltenen (7.) | A2–A9 | – |
| **A11 Abnahme** | Screenshots und Messung gegen Ziel, Skill `machdesignbesser` als Messlauf, Fulfillment-Prüfung gegen Abschnitt 1 | keine Repo-Datei außer Stand/DoD in dieser Datei | Siehe DoD unten | A10 | – |

**Wellen:** Welle 1 = A0 ‖ A1 ‖ A4. Welle 2 (nach A0, A2 zusätzlich nach A1) = A2 ‖ A3 ‖ A5 ‖ A6 ‖ A7 ‖ A8. Welle 3 = A9. Welle 4 = A10, dann A11. Dateiüberschneidung innerhalb einer Welle: keine (Tabelle prüfbar Zeile für Zeile; `base.js` gehört in Welle 1 nur A4, in Welle 4 nur A10).

**DoD (Fulfillment gegen Abschnitt 1):**
- [ ] Jede der 19 Zeilen aus Abschnitt 2 hat einen Zielort im Tablet-Schema (oder ist ausdrücklich ausgenommen: Zeilen 16, 17, 19).
- [ ] Geld steht nur noch am Gerät (3D bzw. `#tfoot`), nirgends mehr als Textzeile im HUD.
- [ ] „Bereit“ ist nur noch die Taste am Gerät (3D bzw. Flat-Knopf); `#center` und `#go` oben Mitte entfallen.
- [ ] Keine Fläche mehr als loses Fenster über dem Feld (`#info`, `#mod`, `#fin`, `#help`, `#bn`).
- [ ] e2e grün, Screenshots Desktop 1600×900, 1100×900, 1024×768, 768×1024 und Handy 390×844 abgenommen.
- [ ] `src/game/rules.ts`, `public/sim.js`, `src/game-room.ts`, `src/index.ts` unverändert (`git diff --stat` zeigt sie nicht).

---

## 7. Risiken und Tests

**Selektoren in `test/e2e.mjs`** (Zeilen aus Grep): `#cv` (120-125, 264), `#top` (91-92, 328), `#timer` (93), `#opp` (191), `#msg` (51, 198), `#info` (51, 107-112, 136), `#undo`/`#redo` (113-117), `#sp` (132), `#go` (128-129, 161-162, 186, 231-232), `#skip` (154, 164, 167, 235), `#rep` (152), `#find` (197, 202), `#fin`/`#finT`/`#finAgain` (246-258), `#gate`/`#nm`/`#gateGo` (320-326), `#tablet` (45), `#bUni`/`#bBld` und `#${id}.on` (27, 33-70), `#shop [data-a=…]` / `[data-s=…]` (35, 60, 70, 223), `window.hexfront.*` (`game.js:322`).

**Strategie „Ids erhalten, Elemente umziehen“:** Alles außer `#go` zieht nur um (ins Tablet, gleiche Id, gleiche `data-a`/`data-s`-Attribute), die Tests laufen dann unverändert. Anpassungen (nur in A10, `test/e2e.mjs`):
- `#go`: ersetzt durch Helfer `pressReady(page)` (im Modus `wide` klickt auf `window.hexfront.key().screen` per `page.mouse.click`, im Modus `flat` auf `#go`) und `readyState(page)`; Stellen 128-129, 161-162, 231-232; Zeile 186 (Zuschauer, bisher `isDisabled()`) prüft `readyState === 'locked'`.
- `#sp` (132): im Live-Kampf nicht mehr sichtbar; Assertion wird zu „nicht sichtbar oder gesperrt“.
- `#info` (112, `isHidden`): bleibt gültig, solange die Kontext-Ansicht dieselbe Id trägt und bei Abwahl entfernt/verborgen wird.
- `#opp`-Regex `/offline/` (191), `#top`-Namen: gelten für den Kopf unverändert, wenn dessen Ids erhalten bleiben (A3).
- Neue Tests in **eigener** Datei `test/tablet-ui.mjs` (nicht in `e2e.mjs`, damit Pakete parallel arbeiten können): Taste klickbar (Raycast) in 4 Größen, Zustandsfolge, Geld-Striche gegen `view.sup`, Lobby/Ergebnis sichtbar, Kontext-Ansicht öffnet/schließt, Toast läuft ab, keine Konsolenfehler.

**Risiken:**
1. **Hover-Zoom verschiebt die Taste unter dem Zeiger** (`render3d.js:526-552`): siehe 5.3; Abnahme-Messung in A2.
2. **Fit der Kamera:** Pult ändert den untersten Punkt (`render3d.js:502`); Tablet könnte um einige Prozent schrumpfen. Messung vorher/nachher in A2; Grenze: Tablet-Breite bei 1600×900 ≥ 460 px (heute 480).
3. **Tipp-Ziel auf kleinen Fenstern** (P11): 800×600 hat Tablet 320 px breit; Taste-Trefferfläche ≈ 100×47 px, aber Ziffern ≈ 12 px. Regel in 5.5: unter 44 px Treffer oder Tablet < 360 px → `flat`; zu prüfen, ob der Schwellwert `tabPx >= 360` (`render3d.js:607`) auf ≈ 420 angehoben werden sollte (**Annahme**, nur durch Messung entscheidbar, Entscheidung im Paket A2).
4. **Text im CSS3D-Eingabefeld** (Namens-Eingabe, Link-Feld, Name ändern): Eingabefelder in CSS3D-Objekten können auf Touch-Geräten Zoom oder Tastaturversatz verursachen (**Annahme**, nicht getestet). Darum bleibt das Gate zunächst Vollbild (Frage 4); Link-Feld ist schreibgeschützt.
5. **Mehrere Pakete ändern Strings** (DE/EN/ZH): jedes Paket führt seine neuen Texte in einer **eigenen** Tabelle mit allen drei Sprachen (`const T = {de, en, zh}` im Modul), sonst Konflikte in `I18N` (`game.js:10-47`).
6. **Bloom und Texturen:** helle Striche und Lampen können durch Bloom (`render3d.js:661-663`, Schwelle 0,92) überstrahlen; Abnahme-Screenshots in A2 mit Zielwert „Striche einzeln erkennbar“.
7. **Touch/Mobil 390×844** (`e2e:261-282`): Tablet `flat`, kein 3D; der Test nutzt `#cv`-Mitte (`:264`) für Gesten, `#tfoot` darf diese Fläche nicht überdecken (Tablet liegt in `#bottom`, `index.html:143`); `tap()`-Reihenfolge auf Touch: erst `pickKey` (im Flat-Modus immer `null`), dann Einheit.
8. **Schalter `?tablet=2` über Reload:** `hashchange` lädt die Seite neu (`game.js:106`), der Parameter darf das Hash-Routing (`#spielid`) nicht stören; deshalb Parameter in `localStorage` (`wf_ui2`) statt in der URL, A0 entscheidet das (Annahme, kein Beleg).
9. **Regeln nicht anfassen:** Pakete A0–A11 dürfen `public/sim.js`, `src/game/rules.ts`, `src/game-room.ts`, `src/index.ts`, `test/rules.test.ts` nicht ändern; Konstanten, die die Oberfläche kennen muss (Geld-Skala), werden **kopiert** mit Kommentar (Vorbild `base.js:39-40`), nicht importiert aus Serverdateien. Prüfung am Ende: `git diff --stat` darf diese Dateien nicht zeigen; `npm test` (vitest) bleibt unverändert grün.
10. **Optische Abnahme ist Pflicht:** das Arbeitsverfahren verlangt echte Screenshots (`.claude/rules/keel/working-method.md`); `docs/ui-standard.md` im Workspace-Stamm gilt dem Dashboard, passt hier nur im Geist (Punkt 7: Sichtprüfung). Screenshots per Playwright-Skript (Edge, Server `http://localhost:8799`), nicht per Browser-Pane.

---

## 8. Offene Fragen an Ben

1. **Rundenband und Ergebnis: ganz aufs Tablet oder weiter übers Feld?**
   *Empfehlung:* aufs Tablet (Streifen im Inhalt, Ergebnis als Bildschirm), weil du alle UIs dort wolltest und das Hologramm dann frei bleibt; „Gewonnen/Verloren“ bleibt groß, nur eben im Tablet.
   *Beispiel:* Der Kampf endet, während du aufs Feld schaust. Heute läuft „SIEG – Gegner-Basis verliert 4“ quer über das Feld. Neu stünde es groß im Tablet, wo du die nächsten Käufe machst, und das Feld bleibt unverdeckt.

2. **Reiter so lassen (INFANTERIE · FUHRPARK · GEBÄUDE · FORSCHUNG · ⚙) oder zu „KAUFEN · BASIS · FORSCHUNG“ zusammenfassen?**
   *Empfehlung:* so lassen, nur Inhalte neu ordnen (Kaserne/Fabrik als Einträge unter GEBÄUDE, Einstellungen als ⚙ mit Ton/Hilfe/Name); es sind deine Namen und die Test-Ids bleiben.
   *Beispiel:* Du hast einen Panzer gekauft und willst ihn besetzen. Heute: FUHRPARK → „In der Basis“ suchen. Neu: gleicher Reiter, aber Tipp auf die Panzerkarte öffnet seine Ansicht mit „Besetzen / Aufs Feld / Reparieren“.

3. **Geld-Skala fest 0–20 Mio (21 Striche) oder mitwachsend?**
   *Empfehlung:* fest 0–20 Mio; darüber bleiben alle Striche an und der letzte blinkt, die Ziffern zeigen den echten Wert.
   *Beispiel:* Start 10 Mio steht in der Mitte, jede Runde geht der Zeiger zwei Striche weiter, die Fabrik (5 Mio) frisst ein Viertel der Skala. Eine mitwachsende Skala würde diese Wiedererkennung nach jedem Sprung ändern.

4. **Namens-Abfrage: weiter Vollbild vor dem Spiel oder als erster Bildschirm im Tablet?**
   *Empfehlung:* zunächst Vollbild lassen (Eingabefelder in 3D-Elementen sind auf Touch-Geräten unerprobt); Namen später ändern kannst du in ⚙. Bei Bedarf in einem Folgepaket aufs Tablet holen.
   *Beispiel:* Du öffnest den Einladungslink auf dem Handy: Das Namensfeld erscheint heute sofort groß und die Tastatur klappt auf; im Tablet könnte die Tastatur den Bildschirm verschieben.

---

## 9. Entscheidungen von Ben (12.12.2026) und was sich dadurch im Plan ändert

**Dieser Abschnitt hat Vorrang vor den Abschnitten 4 bis 8, wo er ihnen widerspricht.** Offen gebliebene Annahmen stehen ausdrücklich als solche da.

### 9.1 Entscheidungen

| # | Entscheidung | Wirkung auf den Plan |
|---|---|---|
| E1 | **Rundenband und Ergebnis auf den Tablet-Bildschirm.** | wie Frage 1 mit Empfehlung (Streifen im Inhalt, Ergebnis als Bildschirm, kein Vollbild-Dimmer). Paket A6 bleibt. |
| E2 | **Reiter dürfen zusammengefasst werden, aber: nie scrollen, alles auf einem Bildschirm, sauber voneinander abgegrenzt, gut verständlich. Optik passt, bleibt.** Skill `machdesignbesser` soll zum Strukturieren genutzt werden. | Abschnitt 4.2 („scrollt innen“) **entfällt**. Neues Paket **D0** (Messlauf mit `machdesignbesser`) **vor** A4. Jeder Reiter-Inhalt muss ohne Scrollbalken in den Bildschirm passen (Messung: `scrollHeight <= clientHeight` je Reiter, je Zustand). Wo etwas nicht passt, wird zusammengefasst oder in eine Unteransicht gelegt, nicht gescrollt. |
| E3 | **Geld als Sieben-Segment-Anzeige, nicht als Strichband.** Fünf Stellen: drei vor dem Komma, zwei dahinter. Rechts daneben ein kleines Digitalfeld, das die Einheit zeigt (TAUSEND oder MILLIONEN). Keine Skala, kein Zeiger. | Abschnitt 5.2 **entfällt**. `drawGauge` und `GAUGE` aus A1 werden durch `drawSegments` und `splitMoney(value)` ersetzt (reine Funktionen). Beispiel: 9.940.000 $ zeigt `9.94` und `MIO`; 650.000 $ zeigt `650.00` und `TSD`. Unter 1.000 $ zeigt es `0.00`… (Annahme: Einheit dann `TSD`, Wert z. B. `0.05` für 50 $; entscheidet A1 am Test). Ab 1.000 Mio (Annahme: praktisch nie erreicht) bleibt die Anzeige bei `999.99` MIO. |
| E4 | **Namens-Abfrage als erster Bildschirm im Tablet.** | Abschnitt 8, Frage 4 ist entschieden **gegen** meine Empfehlung. Neues Paket **A12** (Namens-Bildschirm im Tablet). Risiko 4 aus Abschnitt 7 (Eingabefeld im CSS3D-Objekt auf Touch) wird zur **Pflicht-Prüfung**: Test mit Edge-Emulation 390×844 Touch; Rückfall: auf kleinen Fenstern (`flat`) liegt das Tablet ohnehin im normalen Seitenlayout, dort ist das Eingabefeld unkritisch. |
| E5 | **Einstellungen (Sprache), Ton, „Gegner suchen“ und „Einladungslink kopieren“ wandern aus dem Tablet nach oben rechts, neben das „?“.** | Reiter ⚙ **entfällt**. Neue Leiste `#tools` oben rechts (DOM, kein 3D), Paket **A8** wird umgeschrieben (siehe 9.3). Fußzeile des Tablets verliert diese Knöpfe. Einladungslink bleibt sichtbar in der Lobby (A5). |
| E6 | **Wiederherstellen entfällt.** „Rückgängig“ (ein Schritt) wird ein **richtiger, physischer Knopf** am Tablet-Körper. **„Neues Spiel“ ebenfalls ein physischer Knopf** (zunächst). | Fußzeile des Tablets entfällt ganz (Hinweis/Toast wandert in den Kopf). `#redo` wird entfernt (Annahme: auch das Tastenkürzel Strg+Y, damit kein Verwirrspiel; **Rückfrage in 9.5**). Zwei weitere Tasten am Pult. |
| E7 | **Beschleunigungs-Knopf** unten am Tablet, im Stil der Bereit-Taste: Beschriftung „TEMPO“ mit Zähler `0 von 2`, `1 von 2`, `2 von 2`. **Grau und nicht klickbar**, bis der Kampf läuft; dann farbig und klickbar. Erst bei **2 von 2** läuft **dieser Kampf** mit **doppelter Geschwindigkeit**. **Nicht zurücknehmbar**, **nur dieser Kampf** (in der nächsten Runde wieder `0 von 2`). Der Server gleicht die beiden Stimmen ab. | Neues Paket **S1** (Server) und **A13** (Taste und Anzeige). Eingriff in `src/game/rules.ts` und die Nachrichten ist von Ben ausdrücklich erlaubt (E7); Regel in Abschnitt 7, Risiko 9 („Regeln nicht anfassen“) gilt dafür **nicht mehr**, bleibt aber für alles andere. Die Kampfberechnung selbst (`public/sim.js`, deterministisch) bleibt unverändert, nur das gemeinsame Abspieltempo ändert sich. Bene ist zu informieren. |

### 9.2 Neue Belegung des Tablet-Körpers (ersetzt 5.1)

Alles, was „Gerät“ ist, sitzt am Körper unterhalb des Bildschirms, nichts davon auf dem Bildschirm:

```
+--------------------------------------------------------------------------+
| [ 0 0 9 . 9 4 ]  [MIO]     (RÜCKGÄNGIG)  (NEUES SPIEL)  (TEMPO 0/2)  (BEREIT) |
|  Sieben-Segment-Geld        Tasten, jede mit eigenem Zustand           |
+--------------------------------------------------------------------------+
```

- **Tasten:** BEREIT, TEMPO, RÜCKGÄNGIG, NEUES SPIEL. Jede mit eigenem Zustandsautomaten (siehe 9.4), eigener Trefferfläche und eigener Beschriftungstextur.
- **Reihenfolge Vorschlag (Annahme, Ben kann sie ändern):** links Geld; rechts davon RÜCKGÄNGIG, NEUES SPIEL, TEMPO, BEREIT; BEREIT am weitesten rechts und am größten, weil es der Hauptknopf ist.
- **Platz (offen):** Die Pultschräge von 5.1 hat 10,3 Einheiten Breite. Vier Tasten plus Geld-Anzeige brauchen zusammen etwa 9 Einheiten (Annahme). A2 prüft das am Screenshot; wenn es nicht passt, wird die Schräge zweireihig (Geld oben, Tasten unten) oder das Pult wird tiefer.

### 9.3 Geänderte und neue Pakete

| Paket | Änderung gegenüber Abschnitt 6 |
|---|---|
| **D0 Design-Messlauf (neu, zuerst)** | Skill `machdesignbesser` auf jeden Tablet-Zustand (Lobby, Namen, vier Reiter, Kontext-Ansicht, Kampf, Ergebnis) bei 1600×900 und 390×844. Ergebnis: Messliste (Überlauf, zu kleine Knöpfe, Kontrast, Dichte) und je Befund eine Maßnahme; **Ben wählt die Maßnahmen**, bevor A4 startet. Keine Codeänderung. |
| **A1 Instrument-Logik** | statt `drawGauge`: `splitMoney(value) → {digits, unit}` und `drawSegments(ctx, …)`; plus Zustandsfunktionen für **vier** Tasten (`readyKeyState`, `speedKeyState`, `undoKeyState`, `newGameKeyState`). vitest für alle Zustände und für `splitMoney` (0, 50, 9.940.000, 650.000, 20.000.000, 999.990.000, `null`). |
| **A2 3D-Pult** | Sieben-Segment-Anzeige mit Einheitsfeld, **vier** Tasten mit Lampen/Zähler, Trefferflächen, `R.pickKey` liefert `'ready' | 'speed' | 'undo' | 'new' | null`; Breite der Pultschräge prüfen (9.2). |
| **A4 Reiter-Inhalte** | **ohne Scrollen**; Grundlage ist die Maßnahmenwahl aus D0. Reiter ggf. zusammengefasst. Reiter ⚙ entfällt. |
| **A5 Lobby** | Lobby-Bildschirm zeigt Plätze und Status; Einladungslink-Feld bleibt sichtbar (Kopieren auch in `#tools`); Gegner suchen in `#tools`. |
| **A6 Kampf/Ergebnis** | Kampf-Bildschirm zeigt zusätzlich den Tempo-Stand (`0/2 … 2/2`) und „Doppelte Geschwindigkeit“ solange aktiv; Ergebnis auf dem Tablet. „Überspringen“ und „Kampf wiederholen“ bleiben im Tablet (Annahme, im Kampf-Bildschirm, nicht als Tasten am Pult). |
| **A8 Werkzeugleiste (umgeschrieben)** | `#tools` oben rechts neben `#helpBtn`: Sprache (kleines Menü mit DE/EN/ZH), Ton an/aus, Gegner suchen, Einladungslink kopieren. Nur diese vier; Hilfe bleibt `?`. Name ändern entfällt dort (kommt über den Namens-Bildschirm, 9.1 E4). |
| **A9 Verdrahtung** | wie 6, aber für vier Tasten und Segmentanzeige; `#redo` entfernen; `#sp` ersetzt durch die Tempo-Taste. |
| **A10 Aufräumen** | zusätzlich: `#redo`, `#sn`, `#find`, `#inv`, `#nw`, `#sp` aus dem Tablet entfernen bzw. in die neuen Orte überführen. e2e-Anpassungen (Abschnitt 7) auch für diese Ids. |
| **A12 Namens-Bildschirm (neu)** | Erster Bildschirm im Tablet statt `#gate` (E4); Touch-Prüfung, Rückfall `flat`. |
| **A13 Tempo-Taste (neu)** | Beschriftung `TEMPO`, Zähler `n von 2`, Zustände `locked` (grau, außerhalb Kampf) · `armed` (farbig, Kampf läuft, noch nicht gedrückt) · `pressed` (gedrückt, wartet) · `active` (2 von 2, läuft doppelt). |
| **S1 Server: gemeinsames Tempo (neu)** | Neue Client-Nachricht (z. B. `{t:'speed'}`), Zustand `speedVotes` je Sitz pro Kampf, im View an beide; `speed === 2` erst bei beiden Stimmen; Zurücksetzen beim nächsten Kampf. Nur im Zustand Kampf (Phase `bat`) gültig, sonst Fehlercode (wie `phase`). Test in `test/rules.test.ts` (Stimmen zählen, Reset, falsche Phase, Doppelstimme desselben Spielers zählt einmal). Der Client lässt `ACC += el * S.spd` mit `S.spd = 2` genau dann laufen, wenn der Server `2 von 2` meldet (`game.js:170`). Kein Eingriff in `battleSecs` oder `sim.js`. |

### 9.4 Zustände der Tasten (Ergänzung zu 5.3)

| Taste | locked | armed | gedrückt/aktiv |
|---|---|---|---|
| BEREIT | kein Sitz oder Phase ≠ `dep` oder keine Einheit | `dep`, nicht bereit, ≥ 1 Einheit | bereit (grün), erneut drücken nimmt zurück (wie heute) |
| TEMPO | grau, bis Phase `bat` | farbig, Zähler `0 von 2` | `1 von 2` (meine Stimme zählt, Taste bleibt unten, **nicht zurücknehmbar**) → `2 von 2`: Taste leuchtet, Kampf läuft doppelt schnell, Ende mit dem Kampf |
| RÜCKGÄNGIG | nichts zurückzunehmen oder Phase ≠ `dep` oder bereit | `SV.canUndo` | Klick macht **einen** Schritt rückgängig, Taste springt zurück |
| NEUES SPIEL | Phase ≠ `over` | Phase `over` | Klick startet ein neues Spiel wie `#nw` heute |

### 9.5 Rückfragen, die jetzt noch offen sind (nicht raten)

1. **Strg+Y / Wiederherstellen:** Wiederherstellen entfällt als Knopf. Soll auch das Tastenkürzel Strg+Y entfallen? *Empfehlung: ja, ganz entfernen, damit nichts Verstecktes bleibt.*
2. **Replay-Tempo:** „Kampf wiederholen“ läuft heute lokal mit Tempo ×1/×2/×4. Soll dort weiterhin ein Einzel-Tempo bleiben (nur für dich, ohne Abstimmung)? *Empfehlung: ja, als kleine Umschaltung im Kampf-Bildschirm des Tablets, nicht als Pult-Taste.*
3. **Reihenfolge und Größe der Tasten am Pult** (9.2) und ob es dort für „Überspringen“ eine eigene Taste geben soll. *Empfehlung: Überspringen bleibt im Tablet.*
4. **Einheit im Geld-Feld:** Soll es zwei Felder zeigen (`TSD` und `MIO`, das aktive leuchtet) oder ein Feld mit wechselnder Aufschrift? *Empfehlung: zwei kleine Felder, das aktive leuchtet; so sieht man beide Möglichkeiten und der Wechsel fällt auf.*

### 9.6 Wellen (ersetzt den Absatz „Wellen“ in Abschnitt 6)

- **Welle 0:** D0 (Design-Messlauf, nur Lesen und Messen) ‖ S1 (Server-Tempo, nur `src/` und `test/rules.test.ts`).
- **Welle 1:** A0 ‖ A1 ‖ (A4 erst nach Bens Wahl aus D0).
- **Welle 2:** A2 ‖ A3 ‖ A5 ‖ A6 ‖ A8 ‖ A12 ‖ A13 (A7 wie bisher).
- **Welle 3:** A9. **Welle 4:** A10, dann A11 (Abnahme mit `machdesignbesser` und Screenshots).
- Zwischen den Wellen: je ein **unabhängiger Prüfer-Subagent**, der nur Diff, Tests und Screenshots der Welle gegen die Abnahmekriterien liest und Befunde meldet, bevor die nächste Welle startet.

### 9.7 Antworten auf 9.5 (Ben, 12.12.2026: „Ja, alle vier“, also jeweils die Empfehlung)

1. Strg+Y entfällt ganz.
2. Replay behält ein Einzel-Tempo nur für den Spieler, als kleine Umschaltung im Kampf-Bildschirm des Tablets.
3. „Überspringen“ bleibt im Tablet, keine fünfte Pult-Taste.
4. Das Geld-Feld zeigt zwei Einheiten (TSD und MIO), die aktive leuchtet.

Welle 0 (D0 und S1) startet damit am 12.12.2026.

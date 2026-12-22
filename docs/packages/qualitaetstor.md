# Paket: Qualitätstor für neue Features (Fassung 2, 22.12.2026)

> **Abgelöst (22.12.2026):** Diese Fassung gilt nicht mehr. Es gilt `CLAUDE.md`, Abschnitt „Neues und Änderungen im Spiel“. Alles darunter ist Verlauf.

> **Ausgesetzt (22.12.2026):** Laut Bene mit Ben vereinbart: In der Kreativphase gelten vorerst keine Regeln vor dem Push auf `staging`. Der Abschnitt „Neues ins Spiel“ ist aus `CLAUDE.md` entfernt.

## Problem · Intent · Goal
- **Problem:** Ideen gehen roh auf `staging`: 21 Commits in 3,6 Stunden, 25 ungeprüfte Karten. Die Push-Frage wird weggeklickt. Neues passt nicht zum Vorhandenen (Atombombe: eigene Materialien in `nuke-look.js`, nutzt `bomb-fx.js` nicht).
- **Intent:** Das Spiel ist umfangreich. Wer etwas hinzufügt, denkt es vorher durch, passt es ein und macht es fertig. Die KI führt den Menschen dabei und widerspricht.
- **Goal:** Kein neues Feature auf `staging` ohne geführtes Gespräch, ausgefülltes Feature-Blatt und eigene Spieltest-Sätze des Menschen.

## Ablauf je Idee

| Stufe | Was passiert | Weiter erst, wenn |
|---|---|---|
| 1 Gespräch | KI fragt, prüft im Code, was es schon gibt, widerspricht | Urteil: bauen · in Vorhandenes einbauen · Ideenliste · lassen |
| 2 Blatt | Vorbild aus anderen Spielen, Bausteine, Werte im Vergleich | der Mensch das Blatt in eigenen Worten bestätigt |
| 3 Bau lokal | erst vorhandene Effekte, Modelle, Töne | läuft im Dev-Server |
| 4 Schliff | Runden mit dem Menschen: Aussehen, Ton, Gefühl, Balance | er nichts mehr zu bemängeln hat oder Mängel im Blatt stehen |
| 5 Push | ein Feature, ein Push | Prüfung grün |

**Ein Feature zur Zeit:** Kommt während Stufe 1 bis 4 eine neue Idee, schreibt die KI sie auf `docs/ideen.md` (eine Zeile, nichts geht verloren) und bleibt beim laufenden Feature.

## Die Fragen (einzeln, freie Antwort, keine Knöpfe)
1. In welcher Partie hat dir das gefehlt? Was ist passiert?
2. Welche Entscheidung trifft der Spieler damit anders als heute?
3. Das hier macht fast dasselbe: ‹Fund aus dem Code›. Warum nicht das verbessern?
4. Wie kontert der Gegner das?
5. Was wird dadurch überflüssig oder unübersichtlicher?
6. Woran sehen wir im Test, dass es gut ist?

Regeln für die KI: eine Frage je Nachricht. Eine dünne Antwort („fände ich cool“) bekommt eine Nachfrage mit Beispiel. Die KI sagt ihre eigene Einschätzung, auch „lass es“. Die Antworten stehen wörtlich im Blatt.

Beispiel Atombombe, so hätte Frage 3 geklungen: „Explosion und Rauch gibt es schon beim Bomber und bei brennenden Wracks. Ich würde die Bombe daraus bauen, größer und länger. Spricht etwas dagegen?“

## Feature-Blatt `docs/features/<karten-id>.md`
Antworten (wörtlich) · Urteil · Vorbild (ein bis zwei Spiele, mit Quelle) · Bausteine (benutzt / neu, mit Grund) · Werte im Vergleich (aus Skript) · die acht Fragen aus `docs/regeln/neue-mechanik.md` · Spieltest je Schliff-Runde mit Bild und Sätzen des Menschen · offene Mängel.

## Netz darunter (`tools/feature-gate.mjs`)
Fängt nur, was am Gespräch vorbeiging: Karte ohne Blatt, neues Material oder Effekt ohne Grund, Werte außerhalb der Spanne desselben Tiers. Meldet im Klartext die nächste offene Frage statt nur „Test rot“. Hängt als Hook vor `git push … staging`.

## Grenzen
- Ob eine KI die Regel befolgt, ist nicht erzwingbar; erzwingbar ist nur, dass Blatt und Antworten beim Push vorliegen.
- Eine KI kann Antworten erfinden. Gegenmittel: Regel verbietet es, das Blatt ist für beide lesbar.
- Hook und Cloudflare-Build in Benes Umgebung: ungetestet.

## Plan
1. Regel in `CLAUDE.md` (lokal committet).
2. Blatt-Vorlage, Ideenliste, Bausteinliste.
3. Prüfskript, Hook, Test.
4. Probelauf: Atombombe nachträglich durch das Gespräch.

## Stand
Schritt 1 geschrieben, nicht gepusht. Schritte 2 bis 4 offen.

## DoD
Probelauf zeigt ein vollständiges Blatt; ein Push ohne Blatt wird geblockt (Test).

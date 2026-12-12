# Prompt für die Fable-Sitzung: Menü neu planen (nicht bauen)

Du bist der Planer für Hexfront (Repo `C:\Users\benkn\Claude\keel-harness\user-projects\hexfront`, Zweig `feature/three-engine`, Stand `main` = `a7b94ca` oder neuer; vorher `git fetch origin`). **Du baust nichts.** Du recherchierst, verstehst das Spiel und schreibst einen Plan mit Oberflächen-Entwürfen, aus dem ein Bauer ohne Rückfrage arbeiten kann. Ben (Deutsch, ADHS: Antwort zuerst, kurz, Aufzählungen untereinander, höchstens fünf Punkte je Liste) entscheidet die offenen Fragen.

Planungsdatei: `docs/packages/menue-neuplanung-plan.md` (Format wie `docs/packages/menue-plan-fable.md`: Problem, Intent, Goal, Pakete mit Dateien, Abhängigkeit, Test, Bau-Reihenfolge, Entscheidungen).

## Problem (Bens Worte, sinngemäß)

Das Menü unten links (Konsole) und unten rechts (Tablet mit PERSONAL, TECHNIK, GEBÄUDE, FORSCHUNG) ist über viele kleine Pakete gewachsen. Es ist nicht aus einem Guss: Bezeichnungen und Abtrennungen sind nicht überall logisch, und der Spieler sieht nicht immer alles, was er für die nächste Entscheidung braucht. Kauf-, Zuweisungs- und Platzier-Reihenfolge fühlen sich nicht durchgehend sinnvoll an.

## Intent

Ein Menü, das das Spielprinzip abbildet: Man kauft Rekruten, Waffen und Fahrzeuge, sie liegen im **Lager** (Waffen) und auf **Stellplätzen** (Fahrzeuge), man gibt Waffen an Rekruten aus, bemannt Fahrzeuge, setzt Einheiten aufs Feld und schickt sie in den Kampf. Jeder Schritt hat einen eindeutigen Ort im Menü, in der Reihenfolge, in der man ihn tut.

## Goal (prüfbar)

1. Ein Plan, der das **gesamte Spielprinzip** richtig wiedergibt (Abschnitt „Spielprinzip" unten, gegen den Code belegt) und daraus Bereiche, Bezeichnungen und Reihenfolge des Menüs herleitet.
2. Entwürfe für **beide Bereiche** (unten links, unten rechts), je Zustand und Reiter, in Deutsch und Englisch, als SVG-Mockup oder ASCII-Skizze, auf 1600x900 gedacht.
3. Der Spieler sieht in jeder Phase (Aufstellung, Kampf, Warten, Ende) **alle wichtigen Informationen** ohne Suchen: Geld, Einnahmen und Kosten, Runde und Zeit, Basis-Leben beider Seiten, freie Rekruten, Lager (Waffen), Stellplätze (belegt/frei), Soldaten- und Fahrzeuglimit, was gerade gekauft/gewählt/platziert wird, was gesperrt ist und warum.
4. Die **Navigation** ist logisch: Reiter-Reihenfolge, Kauf → Zuweisen → Platzieren, Rückgängig, Wege zurück. Jede Beschriftung erklärt sich ohne Handbuch; Bereiche sind sichtbar voneinander getrennt (Überschriften, Linien, Gruppen).
5. Der Plan nennt jede Änderung an Oberfläche, Texten und Tests und eine Bau-Reihenfolge aus kleinen, einzeln prüfbaren Paketen.

## Freiheiten und feste Größen

- **Das UI darf größer werden**, um mehr Platz zu haben (größere Tablet-/Konsolenfläche, mehr Raum für Lager und Stellplätze). Nenne dafür konkrete Maße (Skalierung `--ts`/`--cs` in `public/console.js` `layout()`, Mindestgrößen: kleinste Schrift 10 px, kleinster Knopf 22 px) und wie viel Spielfeld sichtbar bleibt. Das Spielfeld (3D) darf nicht unbenutzbar werden; prüfe 1600x900, 1366x768 und ein schmales Fenster.
- Anlehnen an das **jetzige Menü** (Look, Bauteile `tablet-kit.js`, `tablet-icons.js`), aber mit logischeren Bezeichnungen und Abtrennungen. Kein Neustil, kein neues Farbsystem (Farben sind wählbar: `public/colors.js`; neue Cyan-Farben nur als `hsl(calc(… var(--ui-dh,0)) …)`).
- **Feste Spielregeln** (nicht ändern, nur abbilden): Rekruten-Modell (`docs/packages/rekruten-modell-plan.md`, Stand vollständig gebaut): Soldat entsteht nur als Rekrut; Waffen werden ins Lager gekauft und im LAGER an freie Rekruten ausgegeben; Fahrzeuge nehmen ihre Besatzung aus freien Rekruten; kein Kauf bucht etwas mit; nach dem Kampf geht die Waffe eines zurückgezogenen Soldaten ins Lager. Preis auf Karte = Abbuchung. Ein Klick = ein Rückgängig-Schritt. Nur Deutsch und Englisch. Server-Aktionen und Preise ändern sich nicht (`src/game/rules.ts`, `public/sim.js`, Balance).
- Die Ids `bUni bBld bFac bRes #shop #msg #place` und die `data-a`-Nutzlasten der Knöpfe tragen die Tests. Wenn dein Plan sie ändert, nenne jede betroffene Stelle in `test/` und begründe es.

## Spielprinzip (du belegst jeden Punkt im Code, bevor du ihn verwendest)

Beschreibe in deinem Plan in eigenen Worten und mit Dateiverweis:

1. Rundenablauf: Aufstellung (Kauf, Zuweisen, Platzieren, Bereit) → Kampf (live, Befehle, Rückzug) → Einnahmen/Kosten → nächste Runde; Ende bei Basis-Leben 0.
2. Wirtschaft: Geld, Einnahmen, Unterhalt, Arbeiter, Wirtschaftsgebäude, Siegbonus.
3. Bestände: freie Rekruten (Hof/Basis), **Lager** (Waffen je Sorte), **Stellplätze** (Fahrzeuge, Limit 20), Soldaten-Limit 60, was auf dem Feld steht, was nach Rückzug zurückkommt.
4. Zuweisungen: Waffe → Rekrut (LAGER-Chip, „Alle bewaffnen"), Besatzung → Fahrzeug, Einheit → Feldposition (Platzieren, Ghost), Rückzugsstufe.
5. Gebäude und Forschung: Fabrik (Waffen bauen), Kaserne, Wirtschaft, Forschungsstufen; was sie freischalten.
6. Zustände eines Kaufknopfs: kaufbar, zu wenig Geld, Limit erreicht, Rekrut fehlt, Waffe fehlt, Gebäude fehlt, gesperrt durch Phase.

## Pflichtlektüre vor dem Planen (echter Code, nicht aus der Erinnerung)

1. `CLAUDE.md` im Repo (Regeln für Ben und Bene).
2. `src/game/rules.ts` (Aktionen, Limits, `view()`, Phasen), `public/sim.js`, `public/price.js` (`totalPrice`, `issuePlan`, Karten), `public/base.js` (Texte, Fehlertexte, Hologramm-Aktionen).
3. Alle Menü-Dateien: `public/console.js` und `console.css` (links), `tablet.js`, `tablet-head.js`, `tab-personal.js`, `tab-tech.js`, `tab-build.js`, `tab-research.js`, `tablet-kit.js`, `tablet-lobby.js`, `tablet-battle.js`, `tablet-system.js` (je mit `.css`), `game.js` (Verdrahtung, `ui()`, Platzieren, Zuweisen).
4. `docs/packages/menue-plan-fable.md`, `tablet-konzept.md`, `tablet-ui-neuordnung.md`, `rekruten-modell-plan.md` (was gilt, was ersetzt ist) und `ui-zuordnung.md`.
5. Die Live-Seite `https://hexfront.benedict-moebius.workers.dev` oder den Dev-Server `http://localhost:8799` im Browser ansehen: Startbildschirm, Lobby, Aufstellung (alle vier Reiter, mit 0 und mit 3 Rekruten, mit Waffen im Lager, mit Fahrzeug im Hof), Kampf, Sieg-Fenster. Echte Screenshots 1600x900, ein Bild je Zustand, als Beleg im Plan abgelegt (`docs/packages/img/`).
6. **Recherche (zwei unabhängige Quellen je Aussage):** Wie lösen vergleichbare Spiele Kauf-, Lager- und Zuweisungsmenüs und HUDs (Echtzeit-/Rundenstrategie, Aufbau- und Auto-Battler-Spiele: Bestände sichtbar, Reihenfolge Kauf → Zuweisen → Platzieren, Sperrgründe sichtbar)? Dazu allgemeine UI-Regeln (Gruppierung/Nähe, Hierarchie, Lesbarkeit kleiner Schrift, Touch-Zielgrößen). Nenne Quelle und Erkenntnis, übernimm nur, was zu Hexfront passt, und begründe jede Übernahme.

## Was der Plan beantworten muss

1. **Informationsbedarf je Phase:** Tabelle „Phase × was muss sichtbar sein × wo steht es heute × wo soll es stehen". Lücken (heute nicht sichtbar) und Doppelungen (heute zweimal) benennen.
2. **Bereiche und Bezeichnungen:** Neue Gliederung unten links und unten rechts (Reiter, Abschnitte, Überschriften) mit Begründung, warum jede Gruppe zusammengehört. Heutige Wörter („REKRUT", „WAFFEN → INS LAGER", „LAGER", „BASIS", „TECHNIK", „Stellplätze") prüfen: was ist logisch, was verwirrt, Ersatz mit Beispiel.
3. **Lager und Stellplätze als eigene Orte:** Wo sieht und bedient man das Waffenlager, wo die Fahrzeugstellplätze (frei/belegt, bemannt/unbemannt), wo die freien Rekruten? Entwurf mit Mengen (x1/x5/x10) und Limits.
4. **Reihenfolge und Navigation:** Der Weg Kauf → Zuweisen → Platzieren → Bereit: wie führt das Menü den Spieler (Reihenfolge der Reiter und Abschnitte, Hinweise „nächster Schritt", Sperrgründe)? Wege zurück, Rückgängig, Auswahl abbrechen.
5. **Größe und Layout:** Neue Maße (Skalierung, Seitenverhältnis, Mindestgrößen), Verhalten bei 1600x900, 1366x768, schmal; wie viel Spielfeld bleibt sichtbar; Konsole und Tablet gemeinsam gedacht (nichts steht doppelt).
6. **Kampf und andere Phasen:** Entwurf für Kampf (Befehle, Rückzug, Zähler), Warten, Ende, Lobby; alles aus demselben Baukasten.
7. **Texte:** Alle neuen Beschriftungen Deutsch und Englisch, kurz; Tooltips für Langtexte.
8. **Tests und Bene:** Welche Tests (`test/menue-tabs.test.ts`, `test/price.test.ts`, `test/e2e.mjs` „Abnahme Menue") ändern sich? Welche Dateien fasst Bene auch an (`rules.ts`, `sim.js`, Tablet)? Zuschnitt und Reihenfolge so wählen, dass wenige Konflikte entstehen.

## Entscheidungen, die du nicht selbst triffst

Sammle alle echten Alternativen als Liste „Entscheidung E1 bis En": je Option mit Wirkung, ein Vorschlag von dir, ein konkretes Beispiel in Alltagssprache. Ben beantwortet sie in Viererblöcken, bevor gebaut wird. Rate nicht.

## Pakete

Zerlege den Bau in Pakete U1, U2, … (Ziel, Dateien, Abhängigkeit, Test, Screenshot-Beleg), mit einer Bau-Reihenfolge. Klein, einzeln mit vitest und im Browser prüfbar. Das Größerwerden des UI und das Umsortieren der Bereiche sind getrennte Pakete.

## Grenzen

- Kein Code, keine Commits, kein Push. Nur die Planungsdatei, Skizzen und Screenshots unter `docs/packages/`.
- Keine Agenten, die das Browser-Pane der App benutzen. Eigene Tabs mit `tabId`.
- Keine geratenen Zahlen: Maße und Zählungen messen und den Befehl danebenschreiben.
- Ende der Antwort: „Geprüft gegen: …" und „Offen: …" mit Besitzer (ICH, DEINE ENTSCHEIDUNG, DEINE HANDLUNG).

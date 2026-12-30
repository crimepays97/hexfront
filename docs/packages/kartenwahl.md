# Kartenwahl im Classic (Teil A), 30.12.2026

**Problem:** Classic hat genau eine Karte; Karten aus dem Editor bleiben im eigenen Browser.
**Intent:** Karten wählen und eigene spielen, auch die von anderen.
**Goal:** Auf der Testseite: Classic starten, Karte wählen, Karte spielen (Suche, Einladung, Bot); im Editor veröffentlichen.

## Plan
1. Server: Karten-ID im Raum, Suche je Karte, Ablage der Community-Karten (nur Testseite).
2. Oberfläche: Liste `public/maps/list.js`, Wahlfenster vor Suche und Bot, „Veröffentlichen“ im Editor.
3. Zusammenführen mit den Regeln (`createRt(…, { map })`).

## Entscheidungen (vorläufig)
- Rangliste nur auf der heutigen Karte.
- Auf live gibt es nur die heutige Karte, dort erscheint kein Wahlfenster.
- Community-Karten ohne Moderation, deshalb nur auf der Testseite; höchstens 200, die älteste fällt weg.

## Stand
Gebaut und mit den Regeln zusammengeführt, V759 auf dem Testsystem. Ungeprüft: eine Partie zweier Menschen auf einer Community-Karte.

## Fertig, wenn
- Testsperre grün.
- Wahlfenster und Editor-Knopf einmal im Browser angesehen.
- Eine gewählte Karte wird gespielt (auf dem Testsystem, von Menschen geprüft).

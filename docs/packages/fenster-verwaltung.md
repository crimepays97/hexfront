# Fenster wie unter Windows: verschieben, anpinnen, zurücksetzen

**Problem:** Öl-/Chip-Fenster, Forschung, Leisten und Ressourcen waren fest, groß und schräg; die Forschung blendete das Spiel ab.
**Intent:** Spieler legen sich die Oberfläche so, wie sie sie brauchen (Ben 19.12.2026).
**Goal:** Gebäudefenster und Forschung klein, ziehbar, anpinnbar; Leisten und Ressourcen ziehbar; Position im Browser gemerkt; Knopf „↺ UI“ neben Grafik setzt zurück; Hauptgebäude-Karte links im Gebäudemenü öffnet die Forschung.

## Plan und Stand
1. `public/winmgr.js`: Verschiebung als CSS `translate`, localStorage `hf-ui-layout-v1`, `draggable`, `resetLayout`. **Fertig.**
2. `game.js`: Host `#ywh`, Pinnadel (je Gebäude ein eigenes Fenster), Klick daneben schließt Ungepinntes. **Fertig.**
3. Forschung `#rtree`: ohne Abdunklung, 860×580, ziehbar, Pinnadel; Scrollbar im Panel-Look. **Fertig.**
4. Einheitenleiste: Tiers immer offen als Zeilen; vier Leisten am Kopf ziehbar; Ressourcen gerade und ziehbar; einheitlicher schlanker Look, Griff mit sechs Punkten mittig. **Fertig.**
5. Hauptgebäude-Karte (`data-hq`) ganz links im Gebäudemenü. **Fertig.**
6. Größe ziehen (`sizable`, V589, Bene 22.12.2026), dazu Verschieben in der neuen Oberfläche: `docs/features/ui-groesse.md`. **Lokal, Test durch Bene offen.**

## Messungen
- `npx vitest run --exclude ".claude/**" --exclude "node_modules/**"`
- Echtes Spiel (Port 8853): Ziehen, Anpinnen, Klick daneben, Reset, Forschungsfenster, HQ-Karte per Screenshot geprüft.

## Offen
- Handy/Touch: Ziehen per Zeigerereignis, nicht auf Touch geprüft.
- Neuladen mit gemerkter Position nur über Speicherstand-Inhalt geprüft, nicht über Neustart des Spiels.

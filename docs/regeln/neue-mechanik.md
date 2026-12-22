# Checkliste: neue Mechanik, Folgen zuerst

Vor dem Bau durchgehen, Antworten in eine Zeile je Frage ins Paket (`docs/packages/<paket>.md`) schreiben. Die KI beantwortet sie selbst (Code lesen, rechnen); nur wichtige offene Punkte legt sie nach CLAUDE.md, „Neues und Änderungen im Spiel“, vor.

1. **Lebenszyklus.** Was passiert beim Betreten, Bleiben, Verlassen? Und bei jedem Ende von außen: Das Gebäude stürzt ein, wird erobert, zerstört oder verkauft; die Einheit stirbt, flieht, wird umgeleitet, das Spiel endet? Beispiel: Einheiten besetzen ein Haus und schießen heraus: Was geschieht mit den Insassen, wenn das Haus einstürzt oder fällt?
2. **Beteiligte.** Welche Einheiten dürfen, welche nicht, wie viele, was gilt für Fahrzeuge, Helden, Gegner, Luft, Hilfseinheiten?
3. **Wechselwirkungen.** Welche bestehenden Regeln berühren dieselben Werte oder Abläufe (Tempo, Schaden, Leben, Einkommen, Sicht, Deckung, Forschung, Wegfindung, Mehrspieler, Wiederholung/Replay)? Was passiert, wenn zwei Boni zusammentreffen, ein Wert 0 oder sehr groß wird, die Regel bei beiden Seiten gleichzeitig greift, die Regel mitten in einer Aktion beginnt oder endet?
4. **Stapelung.** Alle Quellen des betroffenen Werts in einer Zeile auflisten (Basis, Fraktion, Forschung, Stufe, Dach/Garnison, Befestigung). Kommt eine Quelle dazu, die Reihenfolge der Anwendung und die Obergrenze festlegen.
5. **Einfachheit.** Lässt sich die Änderung in einem Satz sagen, ohne „außer“ oder „wenn“ davor? Sonst vereinfachen oder bündeln. Erst Grundwert, dann Tabelle, Code zuletzt.
6. **Sinnprobe für Sonderregeln.** (a) Anderes Spielgefühl oder nur andere Zahl? Zahl für alle Einheiten einer Fraktion (z. B. +100 Reichweite) = Grundwert ändern, keine Eigenschaft. (b) Würde sich die Fraktion ohne die Regel anders spielen? Wenn nein, streichen. (c) Betrifft sie wenige benennbare Einheiten/Gebäude oder „alles“? „Alles“ gehört in die Grundwerte. (d) Ein Satz ohne „außer“?
7. **Spannweite.** Balance für wenig, solide und voll ausgebautes Spiel prüfen (Kartell: mit und ohne gehaltene Stadt), Boden und Decke nennen.
8. **Abschlussfeld.** Die drei unangenehmsten geprüften Fälle samt Test in die Änderung schreiben.

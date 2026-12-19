# HQ-Kosten je Modul, 19.12.2026

Gemessen: Bildzeit (Median des Abstands zweier Bilder, `window.__perf().frameMedian` der `world-view.html`) mit allen HQ-Modulen an, dann je Modul einzeln aus. Nichts abgeschaltet im Spiel, nur gemessen.

**Befehl** (Server auf Port 8982, aus dem Ordner der Arbeitskopie):

```
BASE_URL=http://127.0.0.1:8982 FRAMES=240 ROUNDS=2 node test/hq-cost-modules.mjs
```

Szene und Kamera in jedem Lauf gleich: 12 Wracks, 8 fahrende Fahrzeuge, Kamera `x 2200, y 2500, zoom 7, tilt 0.5, yaw 0.3`, 1600 x 900. Je Messung mindestens 240 Bilder (Median); zwei Runden über alle Module, davor, dazwischen und danach ein Lauf mit allen Modulen an. Frame-Limit und V-Sync aus (`--disable-gpu-vsync --disable-frame-rate-limit`), sonst steht die Bildzeit fest auf 16,7 ms (60 Hz; der erste Versuch ohne diese Schalter zeigte 16,70 ms für alles).

**Renderer:** Edge headless mit GPU, `ANGLE (AMD, AMD Radeon RX 9060 XT, Direct3D11)` — also kein Software-Renderer. **Der Rechner wurde währenddessen von anderen Prozessen mitbenutzt** (andere Agenten, Server, Browser). Das Rauschen ist deshalb groß: die drei Läufe mit allen Modulen an ergaben 9,5 / 10,2 / 9,7 ms (Median 9,70). Unterschiede unter etwa 0,5 ms sind nicht von Rauschen zu trennen; negative Werte sind Rauschen bzw. Drift, kein Gewinn durch das Modul.

Alle Module an: **9,70 ms** (Median der drei Läufe).

| Modul | ms gespart wenn aus | Bildzeit ohne das Modul (ms) | Bilder je Lauf |
|---|---|---|---|
| dof | 1.10 | 8.60 | 241 |
| smoke | 0.50 | 9.20 | 241 |
| aa | 0.40 | 9.30 | 241 |
| blast | 0.00 | 9.70 | 241 |
| sunrays | 0.00 | 9.70 | 241 |
| contact | -0.10 | 9.80 | 241 |
| pbr | -0.30 | 10.00 | 241 |
| grade | -0.30 | 10.00 | 241 |
| dust | -0.40 | 10.10 | 240 |
| sky-env | -0.50 | 10.20 | 241 |
| glass | -0.50 | 10.20 | 241 |
| dyn-light | -0.70 | 10.40 | 241 |
| house-damage | -0.70 | 10.40 | 241 |
| town-life | -0.70 | 10.40 | 241 |
| lens | -0.70 | 10.40 | 241 |
| lamps | -1.00 | 10.70 | 241 |
| facade-depth | -1.00 | 10.70 | 241 |
| oil | -1.00 | 10.70 | 241 |
| heat | -1.00 | 10.70 | 241 |
| unit-life | -1.20 | 10.90 | 241 |

**Lesart:** Nur `dof` (1,1 ms), `smoke` (0,5 ms) und `aa` (0,4 ms) liegen über dem Rauschen oder an seiner Grenze; bei allen anderen ist der Beitrag in dieser Szene nicht messbar von null zu unterscheiden. Die Szene enthält keinen Einschlag, keine Stadt und keinen Feuerball, deshalb zeigen `blast`, `town-life`, `house-damage` usw. hier null; ihre Last unter Einsatz ist damit nicht gemessen. Für eine belastbare Zahl je Modul bräuchte es eine ruhige Maschine und mehr Runden (`ROUNDS=6`).

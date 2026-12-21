# Paket performance-grafik (V551) — Wracks backen, Leichen einfrieren, Speicherleck

Grundlage: `docs/packages/performance-22-12/grafik.md` (Messbericht, Rang 1, 5 und Leck §6). Ben hat Paket 1 am 22.12.2026 freigegeben. Karte `performance-grafik` (status test).

## PIG
- **Problem:** Wracks = 63 % aller Draw Calls (je ≈ 21), Leichen werden jedes Bild neu gepostet, Wracks und Leichen werden beim Entfernen nie freigegeben (4 min Gefecht = 2 GB Heap).
- **Intent:** große Gefechte flüssig und auf Dauer stabil, ohne dass sich das Aussehen ändert.
- **Goal:** weniger ms/Bild und Draw Calls im Gefecht, Geometrien/Texturen/Heap wachsen nicht mehr mit der Spieldauer; Vorher/Nachher-Bilder gleich.

## Umsetzung
- `public/wreck-bake.js` (neu): `bakeWreck(wreck, split)` mischt alle Teile eines frisch gebauten Wracks nach Material (Pose eingebacken, Normalen mitgedreht, gespiegelte Teile mit umgedrehter Windung) zu einer Geometrie; Bodenwrack 13 → 3 Meshes. Luftwracks (`AIR` aus `wreck-fall.js`) bleiben zwei Gruppen (Körper, Platten), weil `fallWrecks` die Platten erst nach dem Aufprall zeigt (6 Meshes). Eigene Geometrien stehen in `userData.own`, `freeOwned` gibt sie frei. Bei jedem Problem bleibt das Wrack unverändert (try/catch).
- `render3d.js` `syncDecals`: `bakeWreck(buildWreck(...), !!AIR[kind])`, beim Entfernen `freeOwned`.
- `render3d.js` `syncCorpses`: ab 6 s nach der Landung (`FREEZE`) `frozen`: kein `poseDeath`, keine Allokation, `matrixWorldAutoUpdate = false` im Teilbaum. Flug-/Zappelphase unverändert. Die Vektoren `dir`/`axis` sind jetzt wiederverwendet.
- `render3d.js` `freeCorpse`: beim Entfernen Geometrien (Skinned-Körper, Gliedmaßen, Blutlache), Skelett (Bone-Textur) und Halsstumpf freigeben; gemeinsam genutzte Geometrien (Schnittmenge zweier frisch gebauter Soldaten) bleiben.
- `wreck-fall.js`: nur `AIR` exportiert.

## Messung (Rechner wie im Bericht: Edge + D3D11 auf RX 9060 XT, Normal, 1600×900, dpr 1; Skripte im Scratch `perf1a/`)
Vorher = `origin/staging` cb2c8aaa (V550), nachher = dieser Stand. Gefecht: 160 eingespritzte Einheiten, 55 s bei 3×, dann 1× (Skript `m1a.mjs`); der Zustand streut zwischen den Läufen (Wracks 87–128), daher zusätzlich ein **kontrollierter** Lauf mit identischem Zustand (`m1b.mjs`: pausiert, 100 feste Wracks + 70 feste Leichen, 2 × 6 s).

| Messung (je 3 Läufe) | vorher | nachher |
|---|---|---|
| kontrolliert: ms/Bild | 16,8 / 17,9 / 17,8 (Ausreißer 25,4) | 8,6 / 6,7 / 6,9 (bis 8,3) |
| kontrolliert: Draw Calls | 2739 / 2747 / 2737 | 1680 / 1578 / 1578 |
| Gefecht laufend: ms/Bild | 64,9 / 78,1 / 58,5 | 35,1 / 36,6 / 34,5 |
| Gefecht pausiert: ms/Bild | 30,6 / 49,8 / 36,0 | 17,6 / 21,6 / 19,8 |
| Gefecht pausiert: Draw Calls | 3526 / 4542 / 4062 | 2839 / 2992 / 2841 |
| Wracks im Lauf | 88 / 127 / 99 | 128 / 107 / 95 |
| Leck 4 min (Geometrien) | 1844 → 20178 | 1563 → 4068 |
| Leck 4 min (Texturen) | 133 → 1913 | 131 → 170 |
| Leck 4 min (Heap nach GC, MB) | 583 → 1843 (roh 2102) | 538 → 841 (roh 968) |

Der Rest des Wachstums bei Geometrien (≈ +2500) folgt der Zahl lebender Einheiten (150 → 236, je ≈ 25 Geometrien) und den Kratern (`CR`, wachsen bis `resetField`, hier nicht angefasst).

Bilder (Scratch `C:\Users\benkn\AppData\Local\Temp\claude\s\503553522614\scratchpad\perf1a\`): `before-c-*.png` / `after-c-*.png` (feste Wracks und Leichen, UI ausgeblendet, nah / mittel / Hubschrauber / Leichen / Gesamt), Differenzbilder `diff-*.png` (4-fach verstärkt): nur Kanten durch Teilpixel-Kameraversatz, Flächen und Schattierung gleich.

## Kosten der Bau-Runden
Rundenlimit 3, benutzt: 3 (Bau, Splitt-Korrektur für Bodenwracks, Bildabnahme). Eigenlauf des Orchestrator-Agenten, keine Unteragenten.

## Offen
- Krater/Ruß-Decals werden weiter nie entfernt (`syncDecals` baut jedes Bild `new Set([...CR, ...WR])`); Messbericht §6 Alternative.
- Wracks in HQ/Performance und ein Mehrspieler-Lauf nicht gemessen; Fremdlast auf der Maschine (Abweichungen bis 40 % zwischen Läufen).
- Schatten der Wracks unverändert (castShadow bleibt, Aussehen unverändert).

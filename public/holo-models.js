// Holo-Modelle: die fünf Einheiten und die Basis-Gebäude aus public/game.js (drawUnit, mkbase),
// nachgebaut aus Quadern und Zylindern für three.js. Maße sind die Spielmaße; die Faktoren fx/fy/fz
// rechnen sie in Welteinheiten um. Koordinaten wie im Spiel: lx = nach vorn, ly = seitlich, z = Höhe.
// In three.js zeigt die Vorwärtsrichtung nach +Z, seitlich ist X, oben ist Y.
import * as THREE from "three";

const BOX = new THREE.BoxGeometry(1, 1, 1);
const BOX_EDGES = new THREE.EdgesGeometry(BOX);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 14);
const CYL_EDGES = new THREE.EdgesGeometry(CYL, 40);
const ART_EL = (78 * Math.PI) / 180;

/** Werkzeugkasten: baut Quader mit Kantenlinien (das Holo-Drahtgitter) in eine Gruppe. */
export function makeKit(group, mat, lineMat, fx, fy = fx, fz = fx) {
  const mesh = (geo, edges) => {
    const m = new THREE.Mesh(geo, mat);
    m.add(new THREE.LineSegments(edges, lineMat));
    return m;
  };
  return {
    group, fx, fy, fz,
    // Quader wie bx() im Spiel: Mitte (lx, ly), Länge L (vorn), Breite Wd, Boden z, Höhe h.
    box(lx, ly, L, Wd, z, h, yaw = 0) {
      const m = mesh(BOX, BOX_EDGES);
      m.scale.set(Wd * fy, h * fz, L * fx);
      m.position.set(ly * fy, (z + h / 2) * fz, lx * fx);
      m.rotation.y = yaw;
      group.add(m);
      return m;
    },
    cyl(lx, ly, r, z, h) {
      const m = mesh(CYL, CYL_EDGES);
      m.scale.set(r * fy, h * fz, r * fx);
      m.position.set(ly * fy, (z + h / 2) * fz, lx * fx);
      group.add(m);
      return m;
    },
    // Drehteil: eine Gruppe, die sich um ihre Mitte dreht; Quader darin in Spielmaßen um den Nullpunkt.
    pivot(lx, ly, z) {
      const p = new THREE.Group();
      p.position.set(ly * fy, z * fz, lx * fx);
      group.add(p);
      const inner = makeKit(p, mat, lineMat, fx, fy, fz);
      return { pivot: p, kit: inner };
    },
  };
}

/** Jede Funktion baut eine Einheit in die Gruppe des Kits. spin: Teile, die sich drehen. */
export const UNIT_BUILDERS = {
  sol(k) { // Infanterie
    k.box(-3, 0, 3, 7, 0, 5);
    k.box(0, 0, 5, 9, 0, 7);
    k.box(0, 0, 4.5, 4.5, 7, 3);
    k.box(6, 2.5, 10, 1.6, 4, 1.6);
    return { spin: [] };
  },
  kol(k) { // Kampfpanzer, r = 14
    const r = 14;
    k.box(0, -(r - 3), 2 * r + 8, 6, 0, 5);
    k.box(0, r - 3, 2 * r + 8, 6, 0, 5);
    k.box(0, 0, 2 * r + 6, 2 * r - 8, 2, 5);
    k.box(-1, 0, r * 1.3, r, 7, 4.5);
    k.box(r * 0.65 + (r + 12) / 2, 0, r + 12, 3, 8.5, 2.6);
    k.box(-r * 0.3, -r * 0.25, 3, 3, 11.5, 1.5);
    return { spin: [] };
  },
  mor(k) { // Artillerie-Stellung (Gebäude), r = 13
    const r = 13;
    k.box(0, 0, 2 * r + 22, 2 * r + 22, 0, 2);
    k.box(0, 0, 2 * r + 4, 2 * r + 4, 2, 3);
    for (let i = 0; i < 14; i++) {
      const an = (i * Math.PI) / 7;
      k.box(Math.cos(an) * (r + 8), Math.sin(an) * (r + 8), 5, 7.5, 2, 5.5, -an);
    }
    k.box(-r - 4, r * 0.6, 6, 6, 2, 5);
    k.box(-r - 4, r * 0.6 + 7, 6, 6, 2, 5);
    k.box(-1, 0, r * 1.3, r * 1.2, 6, 5);
    k.box(r * 0.5, 0, 6, 7, 9, 3);
    // Rohr: steil nach oben geneigt (ART_EL = 78 Grad), vorn leicht überhängend.
    const Lb = r + 16, b0 = r * 0.5 + 1;
    const barrel = k.box(0, 0, Lb, 4, 0, 4);
    barrel.rotation.x = -ART_EL;
    barrel.position.set(0, (8 + (Math.sin(ART_EL) * Lb) / 2) * k.fz, (b0 + (Math.cos(ART_EL) * Lb) / 2) * k.fx);
    return { spin: [], barrel, b0, Lb, r };
  },
  dro(k) { // Hubschrauber, schwebt auf Z = 26
    const r = 7, Z = 26;
    k.box(-(r + 12), 0, 16, 2.8, Z + 3, 2.6);
    k.box(-(r + 19), 0, 2, 1.6, Z + 3, 7);
    k.box(0, 0, 5, 2 * r + 10, Z + 1, 2);
    k.box(0, 0, 2 * r + 10, r * 1.2, Z, 7);
    k.box(r * 0.7, 0, r * 0.8, r * 0.9, Z + 1, 5);
    k.box(0, 0, 2, 2, Z + 7, 3);
    const { pivot, kit } = k.pivot(0, 0, Z + 10);
    kit.box(0, 0, 2 * (r + 15), 2, 0, 0.8);
    const cross = kit.box(0, 0, 2 * (r + 15), 2, 0, 0.8);
    cross.rotation.y = Math.PI / 2;
    return { spin: [{ obj: pivot, speed: 38 }], hover: Z };
  },
  flak(k) { // Flugabwehr, r = 9
    const r = 9;
    k.box(0, -(r - 3), 2 * r + 6, 5, 0, 4);
    k.box(0, r - 3, 2 * r + 6, 5, 0, 4);
    k.box(0, 0, 2 * r + 4, 2 * r - 8, 2, 4);
    k.box(-r * 0.2, 0, r * 0.9, r * 1.1, 6, 4);
    k.box(r * 0.5 + (r + 10) / 2, -3, r + 10, 2, 8, 2);
    k.box(r * 0.5 + (r + 10) / 2, 3, r + 10, 2, 8, 2);
    k.box(-r * 0.7, 0, 3, 3, 10, 3);
    const { pivot, kit } = k.pivot(-r * 0.7, 0, 14);
    kit.box(0, 0, 2, r * 0.9, 0, 2);
    return { spin: [{ obj: pivot, speed: 5 }] };
  },
};

/**
 * Die Basis eines Spielers (mkbase im Spiel): Sandsackwälle, Bunker, Wachtürme, Hauptgebäude mit
 * Radar, Unterkünfte, Hangars, Container, Tanks, Laternen und Fahne. Der Nullpunkt (lx = 0) ist die
 * Vorderkante, lx wächst zur Front hin. compact lässt die äußeren Türme und Wälle weg.
 */
export function buildBase(group, main, mainLine, accent, accentLine, fx, fy, fz, compact = false) {
  const spin = [];
  const at = (lx, ly) => { // Hilfsgruppe an einer Stelle, Kits darin arbeiten mit lokalen Koordinaten
    const g = new THREE.Group();
    g.position.set(ly * fy, 0, lx * fx);
    group.add(g);
    return { m: makeKit(g, main, mainLine, fx, fy, fz), a: makeKit(g, accent, accentLine, fx, fy, fz) };
  };
  const lim = compact ? 3 : 4;
  for (let j = -lim; j <= lim; j++) {
    if (!j) continue;
    const { m } = at(16, j * 52);
    m.box(0, 0, 14, 40, 0, 7);
    m.box(0, 0, 12, 38, 7, 2);
  }
  for (const s of [-1, 1]) { // Bunker an der Vorderkante
    const { m } = at(14, s * 24);
    m.box(0, 0, 8, 8, 0, 14);
    m.box(0, 0, 10, 10, 14, 2);
  }
  for (const ly of compact ? [-112, 112] : [-236, -112, 112, 236]) { // Wachtürme auf Stelzen
    const { m, a } = at(14, ly);
    for (const x of [-5, 5]) for (const y of [-5, 5]) m.box(x, y, 2.5, 2.5, 0, 26);
    m.box(0, 0, 14, 14, 26, 9);
    m.box(0, 0, 14.6, 14.6, 29, 3);
    a.box(0, 0, 18, 18, 35, 2);
  }
  { // Hauptgebäude mit Antennen und Radar
    const { m, a } = at(-30, 0);
    m.box(0, 0, 32, 38, 0, 10);
    a.box(0, 0, 34, 40, 10, 2);
    m.box(16.4, 0, 1.2, 10, 0, 7);
    m.box(-6, 8, 2.5, 2.5, 12, 40);
    m.box(6, -8, 1.5, 1.5, 12, 24);
    const { pivot, kit } = (() => {
      const g = new THREE.Group();
      g.position.set(8 * fy, 52 * fz, -36 * fx);
      group.add(g);
      return { pivot: g, kit: makeKit(g, accent, accentLine, fx, fy, fz) };
    })();
    kit.box(0, 0, 16, 2, 0, 2.5);
    spin.push({ obj: pivot, speed: 2 });
  }
  for (const s of [-1, 1]) { // Unterkünfte
    const { m, a } = at(-42, s * 75);
    m.box(0, 0, 20, 56, 0, 13);
    a.box(0, 0, 22, 58, 13, 2.5);
    m.box(10.3, 0, 1, 6, 0, 8);
    m.box(10.3, -17, 0.8, 7, 5, 4);
    m.box(10.3, 17, 0.8, 7, 5, 4);
  }
  for (const s of [-1, 1]) { // Hangars
    const { m, a } = at(-58, s * 165);
    m.box(0, 0, 36, 70, 0, 22);
    m.box(0, 0, 38, 72, 22, 3);
    a.box(0, 0, 38.4, 72.4, 18, 2);
    m.box(18.3, 0, 1, 44, 0, 16);
  }
  for (let k = -2; k <= 2; k++) { // Container, jeder zweite doppelt gestapelt
    const { m } = at(-80, k * 22);
    m.box(0, 0, 22, 10, 0, 8);
    if (k % 2) m.box(0, 0, 22, 10, 8, 8);
  }
  for (const s of [-1, 1]) { // Tanks
    const { m } = at(-82, s * 105);
    m.cyl(0, 0, 12, 0, 20);
  }
  for (const s of [-1, 1]) { // Laternen
    const { m, a } = at(-14, s * 48);
    m.box(0, 0, 2, 2, 0, 30);
    a.box(0, 0, 7, 9, 30, 3);
  }
  { // Fahnenmast mit Fahne
    const { m, a } = at(-4, 36);
    m.box(0, 0, 2, 2, 0, 56);
    a.box(0, -9, 1, 16, 44, 10);
  }
  return { spin };
}

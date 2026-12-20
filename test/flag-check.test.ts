import { describe, expect, it } from "vitest";
import { forbiddenIn } from "../public/flag-check.js";
import { SHAPE_IDS, newLayer, cleanDesign, FLAG_W, FLAG_H } from "../public/flag-design.js";

type L = any[];
// a bar from (x1,y1) to (x2,y2) in canvas pixels, `t` thick, as a rectangle layer
const bar = (x1: number, y1: number, x2: number, y2: number, t: number, col = "#000000", o = 1): L => {
  const len = Math.hypot(x2 - x1, y2 - y1), ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  return ["rect", (x1 + x2) / 2 / FLAG_W, (y1 + y2) / 2 / FLAG_H, len / FLAG_W, t / FLAG_H, ang, 0, col, o];
};
const design = (l: L[], b = "#c8102e") => cleanDesign({ b, l })!;
const disc = (r: number): L => ["circle", 0.5, 0.5, (2 * r) / FLAG_W, (2 * r) / FLAG_H, 0, 0, "#ffffff", 1];
const turn = (pts: number[][], deg: number, mirror = false) => pts.map(([a, b, c, d]) => { const k = (deg * Math.PI) / 180, f = ([x, y]: number[]) => { const X = mirror ? -x : x; return [X * Math.cos(k) - y * Math.sin(k), X * Math.sin(k) + y * Math.cos(k)]; }; return [...f([a, b]), ...f([c, d])]; });
const CX = 310, CY = 200;
/** a hooked cross from bars: arm length A, thickness t, hook length H */
const hooked = (A: number, t: number, H: number, deg = 0, mirror = false, col = "#000000", o = 1): L[] => turn([[-A, 0, A, 0], [0, -A, 0, A], [0, -A + t / 2, H, -A + t / 2], [A - t / 2, 0, A - t / 2, H], [0, A - t / 2, -H, A - t / 2], [-A + t / 2, 0, -A + t / 2, -H]], deg, mirror).map(([a, b, c, d]) => bar(CX + a, CY + b, CX + c, CY + d, t, col, o));

import { beforeAll } from "vitest";
describe("flag check: forbidden symbols", () => {
  beforeAll(() => { forbiddenIn(design([])); forbiddenIn(design([newLayer("star5") as L])); }, 60000); // builds the templates once (about 1 s)
  it("finds a hooked cross drawn from bars, turned, mirrored, thin or thick, on a disc or not", () => {
    for (const [A, t, H] of [[90, 26, 45], [90, 40, 55], [70, 16, 40]]) for (const deg of [0, 20, 45, 70]) for (const m of [false, true]) {
      expect(forbiddenIn(design([disc(120), ...hooked(A, t, H, deg, m)]))?.id, `${A} ${t} ${H} ${deg} ${m}`).toBe("hooked-cross");
      expect(forbiddenIn(design(hooked(A, t, H, deg, m, "#ffffff")))?.id).toBe("hooked-cross");
    }
  });
  it("finds it when it is half see-through, small, or only the empty space inside a disc", () => {
    expect(forbiddenIn(design(hooked(90, 26, 45, 0, false, "#000000", 0.75)))?.id).toBe("hooked-cross");
    expect(forbiddenIn(design(hooked(40, 12, 20)))?.id).toBe("hooked-cross");
    expect(forbiddenIn(design([disc(120), ...hooked(90, 26, 45, 0, false, "#c8102e")]))?.id).toBe("hooked-cross");
  });
  it("finds a sloppy hand-made hooked cross: six rectangles, arms of different length, overlapping (Ben 20.12.2026)", () => {
    const box = (x0: number, y0: number, x1: number, y1: number): L => ["rect", (x0 + x1) / 2 / FLAG_W, (y0 + y1) / 2 / FLAG_H, (x1 - x0) / FLAG_W, (y1 - y0) / FLAG_H, 0, 0, "#e83e3e", 1];
    const l = [box(128, 38, 179, 210), box(267, 50, 439, 102), box(237, 52, 289, 316), box(115, 269, 288, 321), box(135, 168, 397, 211), box(342, 164, 394, 337)];
    expect(forbiddenIn(design(l, "#2b2f36"))?.id).toBe("hooked-cross");
  });
  it("finds the double rune (SS) from bars", () => {
    const rune = (ox: number): L[] => [[ox + 22, -70, ox - 2, -23], [ox - 2, -23, ox + 22, 23], [ox + 22, 23, ox - 2, 70]].map(([a, b, c, d]) => bar(CX + a, CY + b, CX + c, CY + d, 16, "#000000"));
    expect(forbiddenIn(design([...rune(-30), ...rune(30)], "#f2f2f2"))).not.toBeNull(); // may be read as runes or as a hooked cross: both are refused
    // fatter, closer runes may fuse into one piece: another label, but still refused
    const fat = (ox: number): L[] => [[ox + 28, -90, ox - 3, -30], [ox - 3, -30, ox + 28, 30], [ox + 28, 30, ox - 3, 90]].map(([a, b, c, d]) => bar(CX + a, CY + b, CX + c, CY + d, 22, "#000000"));
    expect(forbiddenIn(design([...fat(-40), ...fat(40)], "#f2f2f2"))).not.toBeNull();
  });
  it("finds a wolf's hook from bars", () => {
    const l = [bar(CX - 40, CY - 80, CX + 40, CY - 80, 18), bar(CX + 40, CY - 80, CX - 40, CY + 80, 18), bar(CX - 40, CY + 80, CX + 40, CY + 80, 18), bar(CX, CY - 80, CX, CY + 80, 18)];
    expect(forbiddenIn(design(l, "#f2f2f2"))?.id).toBe("wolfsangel");
  });
  it("lets the single shapes of the palette through, in all turns and colours (except the plain cross and the 4-point star: they look too much like a hooked cross, Ben 20.12.2026: better too much blocked)", () => {
    for (const id of SHAPE_IDS.filter((s: string) => s !== "cross" && s !== "star4")) for (const rot of [0, 22, 45, 90, 135]) for (const col of ["#000000", "#ffffff", "#d8403a"]) {
      const l = newLayer(id, col)!; l[3] = 0.4; l[4] = 0.62; l[5] = rot;
      expect(forbiddenIn(design([l], "#2b2f36")), `${id} ${rot} ${col}`).toBeNull();
    }
  }, 60000);
  it("lets ordinary flags through", () => {
    const rect = (x: number, y: number, w: number, h: number, c: string): L => ["rect", x, y, w, h, 0, 0, c, 1];
    expect(forbiddenIn(design([rect(0.5, 0.17, 1, 0.34, "#ffffff"), rect(0.5, 0.83, 1, 0.34, "#d8403a")], "#2f78ff"))).toBeNull(); // stripes
    expect(forbiddenIn(design([disc(100), ["star5", 0.5, 0.5, 0.25, 0.4, 0, 0, "#d8403a", 1]], "#2f78ff"))).toBeNull(); // star in a disc
    expect(forbiddenIn(design([["gear", 0.5, 0.5, 0.4, 0.62, 0, 0, "#e8c33a", 1], ["ring", 0.5, 0.5, 0.6, 0.93, 0, 0, "#ffffff", 1]], "#3aa655"))).toBeNull();
    expect(forbiddenIn(design([bar(CX - 120, CY, CX + 120, CY, 36, "#ffffff"), bar(CX, CY - 120, CX, CY + 120, 36, "#ffffff")], "#2b2f36"))).not.toBeNull(); // a plain plus sign is refused too (a hooked cross with the hooks left off)
    expect(forbiddenIn(design([]))).toBeNull();
    expect(forbiddenIn(null)).toBeNull();
  });
  it("does not take long (20 layers)", () => {
    const t0 = Date.now(); forbiddenIn(design(Array.from({ length: 20 }, (_, i) => newLayer(SHAPE_IDS[i % SHAPE_IDS.length]) as L))); expect(Date.now() - t0).toBeLessThan(1500);
  });
});

describe("palette", () => {
  it("has no bolt (the SS rune)", () => { expect(SHAPE_IDS).not.toContain("bolt"); });
});

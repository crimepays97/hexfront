import { describe, expect, it } from "vitest";
import {
  drawSegments, newGameKeyState, readyKeyState, speedKeyState, splitMoney, undoKeyState,
} from "../public/instruments.js";

describe("splitMoney", () => {
  it.each([
    [0, "000.000", "TSD"],
    [50, "000.050", "TSD"],
    [650000, "650.000", "TSD"],
    [999999, "999.999", "TSD"],
    [1000000, "001.000", "MIO"],
    [9940000, "009.940", "MIO"],
    [20000000, "020.000", "MIO"],
    [999990000, "999.990", "MIO"],
    [5000000000, "999.999", "MIO"],
  ])("%d -> %s %s", (v, digits, unit) => {
    expect(splitMoney(v)).toEqual({ digits, unit });
  });
  it("null and undefined switch the display off", () => {
    expect(splitMoney(null)).toEqual({ digits: "aus", unit: null });
    expect(splitMoney(undefined)).toEqual({ digits: "aus", unit: null });
  });
});

describe("drawSegments", () => {
  const rec = () => {
    const fills: string[] = [];
    const ctx: any = new Proxy({}, {
      get: (t: any, k) => (k in t ? t[k] : () => {}),
      set: (t: any, k, v) => { t[k] = v; if (k === "fillStyle") fills.push(v); return true; },
    });
    return { ctx, fills };
  };
  it("is green normally, red below 10000, dark when off", () => {
    let r = rec(); drawSegments(r.ctx, 600, 100, 9940000);
    expect(r.fills).toContain("#3dff5e");
    r = rec(); drawSegments(r.ctx, 600, 100, 9000);
    expect(r.fills).toContain("#f55"); expect(r.fills).not.toContain("#3dff5e");
    r = rec(); drawSegments(r.ctx, 600, 100, null);
    expect(r.fills).not.toContain("#3dff5e");
  });
});

describe("readyKeyState", () => {
  const base = { seat: 0, ph: "dep", ready: false, oppReady: false, oppOnline: true, units: 1 };
  it("locked without seat, outside dep, or without units", () => {
    expect(readyKeyState({ ...base, seat: null })).toBe("locked");
    expect(readyKeyState({ ...base, ph: "bat" })).toBe("locked");
    expect(readyKeyState({ ...base, units: 0 })).toBe("locked");
  });
  it("armed, down, waiting, both", () => {
    expect(readyKeyState(base)).toBe("armed");
    expect(readyKeyState({ ...base, ready: true })).toBe("down");
    expect(readyKeyState({ ...base, ready: true, oppOnline: false })).toBe("waiting");
    expect(readyKeyState({ ...base, ready: true, oppReady: true })).toBe("both");
  });
  it("ready without units can still be taken back", () => {
    expect(readyKeyState({ ...base, ready: true, units: 0 })).toBe("down");
  });
});

describe("speedKeyState", () => {
  const base = { seat: 1, ph: "bat", votes: 0, mine: false };
  it("locked outside battle or for spectators", () => {
    expect(speedKeyState({ ...base, ph: "dep" }).state).toBe("locked");
    expect(speedKeyState({ ...base, ph: "over" }).state).toBe("locked");
    expect(speedKeyState({ ...base, seat: null }).state).toBe("locked");
  });
  it("armed 0 von 2, pressed 1 von 2, other voted is armed, active 2 von 2", () => {
    expect(speedKeyState(base)).toMatchObject({ state: "armed", label: "0 von 2" });
    expect(speedKeyState({ ...base, votes: 1, mine: true })).toMatchObject({ state: "pressed", label: "1 von 2" });
    expect(speedKeyState({ ...base, votes: 1, mine: false })).toMatchObject({ state: "armed", label: "1 von 2" });
    expect(speedKeyState({ ...base, votes: 2, mine: true })).toMatchObject({ state: "active", label: "2 von 2" });
  });
});

describe("undoKeyState", () => {
  const base = { seat: 0, ph: "dep", canUndo: true, ready: false };
  it("armed only in dep, not ready, with something to undo", () => {
    expect(undoKeyState(base)).toBe("armed");
    expect(undoKeyState({ ...base, canUndo: false })).toBe("locked");
    expect(undoKeyState({ ...base, ready: true })).toBe("locked");
    expect(undoKeyState({ ...base, ph: "bat" })).toBe("locked");
    expect(undoKeyState({ ...base, seat: null })).toBe("locked");
  });
});

describe("newGameKeyState", () => {
  it("armed only in over with a seat", () => {
    expect(newGameKeyState({ seat: 0, ph: "over" })).toBe("armed");
    expect(newGameKeyState({ seat: 0, ph: "dep" })).toBe("locked");
    expect(newGameKeyState({ seat: null, ph: "over" })).toBe("locked");
  });
});

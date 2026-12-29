// The Classic tutorial played through in the simulator: every task step can be fulfilled, and the fixed enemy's orders are all accepted.
import { describe, expect, it } from "vitest";
// @ts-expect-error plain JS module without types
import { createRt, rtApply, rtStep } from "../public/rt.js";
// @ts-expect-error plain JS module without types
import { botCard } from "../public/situation.js";
// @ts-expect-error plain JS module without types
import { goalsOf } from "../public/conquer.js";
// @ts-expect-error plain JS module without types
import { STEPS, enemyDue, fill, numbers, WIN_HOUSES } from "../public/tutorial.js";

describe("classic tutorial in the simulator", () => {
  it("every placeholder has a value, in both languages", () => {
    for (const s of STEPS) for (const l of ["de", "en"]) for (const t of [s.x[l], s.hint?.[l] ?? ""]) expect(fill(t, l), s.id).not.toMatch(/\{\w+\}|undefined|NaN/);
    expect([numbers().p1, numbers().p2, numbers().p3, numbers().p4]).toEqual([1, 3, 5, 7]);
  });

  it("all steps can be done, one after the other", () => {
    const b = createRt(5, { factions: ["aegis", "aegis"], tactics: [["strike", "emp"], ["strike", "emp"]], probe: true, alt: true });
    const enemyDone = new Set<number>();
    const state: any = { squad: {}, line: [b.ch / 2 - 252, b.ch / 2 + 252], selection: new Set(), camera: { px: 0, py: 0, zoom: 1, yaw: 0 }, gifts: 0 };
    const ctx: any = { B: () => b, ME: () => 0, view: () => ({ money: b.money[0] }), squad: () => state.squad, line: () => state.line, selection: () => state.selection, camera: () => ({ ...state.camera }) };
    const act = (a: any, t = 0) => expect(rtApply(b, t, a), `${t} ${JSON.stringify(a)}`).toBeNull();
    const step = () => {
      for (const a of enemyDue(b.tick, enemyDone)) act(a, 1);
      for (const t of [0, 1]) if (b.sit?.open && b.sit.open.picks[t] === null) { const a = botCard(b, t, () => 0); if (a) act(a, t); }
      rtStep(b, []);
    };
    const army = () => b.units.filter((u: any) => u.team === 0 && !u.dead && !u.home && u.card === "ak");
    const deploy = (n: number) => act({ type: "deploy", units: { ak: n } });
    const goal = () => goalsOf(b, 0).filter((g: any) => String(g.id)[0] !== "p")[0] ?? goalsOf(b, 0)[0];
    const conquer = () => { const ids = army().map((u: any) => u.id); if (ids.length) rtApply(b, 0, { type: "tac", ids, mode: 5, to: goal().id }); };
    const fort = () => {
      const front = Math.max(...army().map((u: any) => u.x), 3000);
      for (let x = front - 200; x > 500; x -= 200) for (let y = b.ch / 2; y < b.ch - 300; y += 200) if (!rtApply(b, 0, { type: "fort", key: "mg", x, y })) return;
    };
    const doers: Record<string, () => void> = {
      camera: () => { state.camera = { px: 3, py: 0, zoom: 1, yaw: 0 }; },
      queue: () => { state.squad = { ak: 2 }; },
      spawn: () => deploy(2),
      line: () => { state.line = [state.line[0] + 400, state.line[1] + 400]; },
      select: () => { state.selection = new Set(army().map((u: any) => u.id)); },
      conquer: () => conquer(),
      house: () => {},
      tier: () => act({ type: "tierup" }),
      worker: () => act({ type: "worker" }),
      oil: () => act({ type: "build", key: "oil" }),
      fort: () => fort(),
      strike: () => act({ type: "strike", x: b.w / 2, y: b.ch / 2 }),
      win: () => {},
    };
    for (const s of STEPS) {
      if (s.kind !== "task") continue;
      const top = () => { const n = s.need?.(ctx) ?? 0; if (n > b.money[0]) { act({ type: "give", res: "money", amount: Math.ceil(n - b.money[0] + 20000), to: 0 }); state.gifts++; } };
      const base = s.base?.(ctx);
      step(); top(); doers[s.id]();
      let n = 0;
      for (; n < 60 * 600 && !s.done(ctx, base); n++) {
        if (n % 600 === 599 && (s.id === "house" || s.id === "win" || s.id === "conquer")) { top(); if (army().length < 10 && b.money[0] >= 30_000) rtApply(b, 0, { type: "deploy", units: { ak: 3 } }); conquer(); }
        step();
      }
      if (s.id === "house") expect(s.already(ctx)).toBe(true); // shown with "Weiter" instead of passing unseen
      expect(s.done(ctx, base), `step ${s.id} at ${Math.round(b.tick / 60)} s, houses ${b.hz.n}`).toBe(true);
    }
    expect(b.hz.n[0]).toBeGreaterThanOrEqual(WIN_HOUSES);
    // the last task is never done when it begins: its goal lies above what is held then
    const win = STEPS.at(-1)!, more = win.base(ctx);
    if (b.hz.n[0] < b.hz.ids.length) expect(win.done(ctx, more)).toBe(false);
    expect(b.over).toBeFalsy();
    console.log("tutorial played in", Math.round(b.tick / 60), "game seconds");
  }, 120_000);
});

import { describe, expect, it } from "vitest";
import { createBattle, datan2, dcos, dsin, outcome, runBattle, stepBattle, UNITS } from "../public/sim.js";
import {
  Action, applyAction, cleanName, createGame, Game, INCOME, RuleError, START_HP, START_MONEY, startIfFull, Team, timeUp, view,
} from "../src/game/rules";

function started(): Game {
  const g = createGame();
  g.players = [
    { name: "Ada", token: "a" },
    { name: "Bob", token: "b" },
  ];
  startIfFull(g);
  return g;
}

const run = (g: Game, seat: Team, ...actions: Action[]) => actions.reduce((s, a) => applyAction(s, seat, a), g);

/** Recruits n soldiers with `w` and deploys them in a column. */
function deploy(g: Game, seat: Team, n: number, w: "ak" | "m16" = "ak"): Game {
  g = run(g, seat, { type: "recruit", n }, { type: "arm", w, n });
  for (let i = 0; i < n; i++) g = run(g, seat, { type: "place", w, x: seat ? 1800 : 600, y: 200 + 40 * i });
  return g;
}

const ready = (g: Game) => run(run(g, 0, { type: "ready", on: true }), 1, { type: "ready", on: true });
const battle = (g: Game, a: number, b: number) => ready(deploy(deploy(g, 0, a), 1, b));
const field = (g: Game, t: Team) => g.army[t].filter((u) => u.at === "field");

const err = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    return (e as RuleError).code;
  }
  return null;
};

describe("rules", () => {
  it("starts when both seats are taken", () => {
    expect(createGame().phase).toBe("lobby");
    expect(started().phase).toBe("dep");
    expect(started().sup).toEqual([START_MONEY, START_MONEY]);
  });

  it("recruits, arms and deploys soldiers for money", () => {
    let g = run(started(), 0, { type: "recruit", n: 2 });
    expect(g.sup[0]).toBe(START_MONEY - 20_000);
    expect(err(() => run(g, 0, { type: "place", w: "ak", x: 600, y: 300 }))).toBe("noRecruit");
    expect(err(() => run(g, 0, { type: "place", id: g.army[0][0].id, x: 600, y: 300 }))).toBe("unarmed");
    g = run(g, 0, { type: "arm", w: "m16", n: 1 }, { type: "arm", w: "ak", n: 1 });
    expect(g.sup[0]).toBe(START_MONEY - 23_000);
    g = run(g, 0, { type: "place", w: "m16", x: 600, y: 300 });
    expect(field(g, 0)).toHaveLength(1);
  });

  it("only allows placing in the own half", () => {
    const g = run(started(), 0, { type: "recruit", n: 1 }, { type: "arm", w: "ak", n: 1 });
    const at = (x: number, y: number) => err(() => run(g, 0, { type: "place", w: "ak", x, y }));
    expect(at(1300, 300)).toBe("half");
    expect(at(10, 300)).toBe("near");
    expect(at(200, 1345)).toBe("field");
    expect(at(200, 1330)).toBeNull();
  });

  it("deploys a squad with one click", () => {
    let g = run(started(), 0, { type: "recruit", n: 5 }, { type: "arm", w: "ak", n: 5 });
    g = run(g, 0, { type: "place", w: "ak", n: 5, x: 500, y: 300 });
    expect(field(g, 0)).toHaveLength(5);
  });

  it("needs a full crew before a vehicle can be deployed", () => {
    let g = run(started(), 0, { type: "buy", t: "kol" });
    const id = g.army[0][0].id;
    expect(g.sup[0]).toBe(START_MONEY - 500_000);
    expect(err(() => run(g, 0, { type: "man", id }))).toBe("crew");
    expect(err(() => run(g, 0, { type: "place", id, x: 300, y: 300 }))).toBe("crew");
    g = run(g, 0, { type: "recruit", n: 4 }, { type: "arm", w: "ak", n: 1 }, { type: "man", id });
    // unarmed soldiers board first
    expect(g.army[0].filter((u) => u.at === "crew").every((u) => !u.w)).toBe(true);
    g = run(g, 0, { type: "arm", w: "m16", veh: id }, { type: "place", id, x: 300, y: 300 });
    expect(view(g, 0).ros[0][0].crew!.map((c) => c.w)).toEqual(["m16", "m16", "m16"]);
  });

  it("sells, repairs and limits the army", () => {
    let g = run(started(), 0, { type: "buy", t: "dro" });
    const id = g.army[0][0].id;
    g.army[0][0].hp = 0.5;
    g = run(g, 0, { type: "repair", id });
    expect(g.sup[0]).toBe(START_MONEY - 1_500_000);
    g = run(g, 0, { type: "sell", id });
    expect(g.sup[0]).toBe(START_MONEY - 500_000);
    for (let i = 0; i < 6; i++) g = run(g, 0, { type: "recruit", n: 10 });
    expect(err(() => run(g, 0, { type: "recruit", n: 1 }))).toBe("full");
  });

  it("hides the enemy's base and new units during deployment", () => {
    const g = deploy(started(), 1, 1);
    expect(view(g, 0).ros[1]).toHaveLength(0);
    expect(view(g, 1).ros[1]).toHaveLength(1);
    expect(view(g, 0).lv[1]).toBeNull();
    expect(view(run(g, 1, { type: "recruit", n: 1 }), 0).base).toEqual([]);
  });

  it("starts the battle with a seed when both are ready", () => {
    let g = started();
    expect(err(() => run(g, 0, { type: "ready", on: true }))).toBe("noUnits");
    g = run(deploy(deploy(g, 0, 1), 1, 1), 0, { type: "ready", on: true });
    expect(err(() => run(g, 0, { type: "recruit", n: 1 }))).toBe("isReady");
    g = run(g, 1, { type: "ready", on: true });
    expect(g.phase).toBe("bat");
    expect(typeof g.seed).toBe("number");
    expect(view(g, 0).ros[1]).toHaveLength(1);
    expect(view(g, 0)).not.toHaveProperty("pending");
  });

  it("computes the result itself and applies it once", () => {
    let g = battle(started(), 5, 1);
    g = run(g, 1, { type: "done", rnd: 1 });
    expect(g.phase).toBe("dep");
    expect(g.rnd).toBe(2);
    expect(g.last?.win).toBe(0);
    expect(g.hp[1]).toBe(START_HP - 1 - field(g, 0).length);
    expect(g.sup[0]).toBe(START_MONEY - 5 * 11_000 + INCOME);
    expect(run(g, 0, { type: "done", rnd: 1 })).toBe(g);
    // survivors from earlier rounds are visible to the enemy
    expect(view(g, 1).ros[0]).toHaveLength(field(g, 0).length);
    // the finished battle can be replayed with the same outcome
    const r = view(g, 1).replay!;
    const again = outcome(runBattle(createBattle(r.ros, r.lv, r.seed)));
    expect(again[0].map((s) => s.id)).toEqual(field(g, 0).map((u) => u.id));
  });

  it("starts or ends the phase when the time is up", () => {
    let g = started();
    expect(timeUp(g)).toBe(g); // nothing deployed by anyone
    g = timeUp(deploy(g, 0, 1));
    expect(g.phase).toBe("bat");
    g = timeUp(g);
    expect(g.phase).toBe("dep");
    expect(g.hp).toEqual([START_HP, START_HP - 2]);
  });

  it("ends the match and allows a rematch", () => {
    let g = started();
    g.hp[1] = 2;
    g = run(battle(g, 3, 1), 0, { type: "done", rnd: 1 });
    expect(g.phase).toBe("over");
    expect(g.winner).toBe(0);
    g = run(g, 1, { type: "restart" });
    expect(g.phase).toBe("dep");
    expect(g.hp).toEqual([START_HP, START_HP]);
    expect(g.army).toEqual([[], []]);
    expect(g.players[1]?.name).toBe("Bob");
  });

  it("undoes and redoes any step of the deployment", () => {
    let g = run(started(), 0, { type: "recruit", n: 2 }, { type: "arm", w: "ak", n: 2 }, { type: "upgrade", t: "sol" });
    const done = { army: g.army[0], sup: g.sup[0], lv: g.lv[0] };
    for (let i = 0; i < 3; i++) g = run(g, 0, { type: "undo" });
    expect([g.army[0], g.sup[0], g.lv[0].sol]).toEqual([[], START_MONEY, 1]);
    expect(view(g, 0).canUndo).toBe(false);
    expect(view(g, 1).canRedo).toBe(false);
    for (let i = 0; i < 3; i++) g = run(g, 0, { type: "redo" });
    expect({ army: g.army[0], sup: g.sup[0], lv: g.lv[0] }).toEqual(done);
    g = run(g, 0, { type: "undo" }, { type: "recruit", n: 1 });
    expect(view(g, 0).canRedo).toBe(false);
  });

  it("cleans player names", () => {
    expect(cleanName("  Ada\u0000‮  ")).toBe("Ada");
    expect(cleanName("x".repeat(40))).toHaveLength(24);
    expect(cleanName(5)).toBe("");
  });
});

describe("sim", () => {
  const lv = () => Object.fromEntries(Object.keys(UNITS).map((k) => [k, 1]));
  const crew = (w?: string) => [1, 2, 3].map((i) => ({ id: 100 + i, w }));
  const tank = (hp: number, w?: string) => ({ id: 1, t: "kol", team: 0, x: 500, y: 450, hp, crew: crew(w) });
  const enemy = { id: 2, t: "sol", w: "ak", team: 1, x: 1500, y: 450 };
  const fight = (ros: Parameters<typeof createBattle>[0], secs: number) => {
    const b = createBattle(ros, [lv(), lv()], 7);
    for (let i = 0; i < secs * 60; i++) stepBattle(b, []);
    return b;
  };

  it("sets a badly damaged vehicle on fire and lets the crew get out", () => {
    const b = fight([[tank(0.05, "ak")], [enemy]], 3);
    const t = b.units.find((u) => u.id === 1)!;
    expect([t.dead, t.x]).toEqual([true, 500]);
    const men = b.units.filter((u) => u.id > 100);
    expect(men).toHaveLength(3);
    expect(men.every((u) => !u.flee && u.x > 450)).toBe(true); // armed: they fight on
  });

  it("sends an unarmed crew back to the base, where it is safe", () => {
    const b = fight([[tank(0.05)], [enemy]], 20);
    const men = b.units.filter((u) => u.id > 100);
    expect(men.every((u) => u.home)).toBe(true);
    expect(outcome(b)[0].map((s) => s.field)).toEqual([false, false, false]);
  });

  it("retreats below the chosen health", () => {
    const b = fight([[{ ...enemy, id: 1, team: 0, x: 100, hp: 0.4, ret: 0.5 }], [enemy]], 5);
    expect(b.units[0].home).toBe(true);
    expect(b.over).toBe(true);
  });

  it("makes the MG nest weak against armor", () => {
    const dmg = (t: string) => {
      const b = fight([[{ id: 1, t: "mg", team: 0, x: 600, y: 450 }], [{ id: 2, t, team: 1, x: 850, y: 450, w: "ak" }]], 2);
      return b.units[1].mh - b.units[1].hp;
    };
    expect(dmg("kol")).toBeLessThan(dmg("sol") / 4);
  });

  it("has the new helicopter and anti-air values", () => {
    expect([UNITS.dro.hp, UNITS.dro.r, UNITS.flak.r]).toEqual([210, 320, 400]);
  });

  it("has trigonometry matching Math", () => {
    for (let i = -100; i <= 100; i++) {
      const x = i * 0.173;
      const y = Math.cos(i * 1.7) * 9;
      expect(dsin(x)).toBeCloseTo(Math.sin(x), 9);
      expect(dcos(x)).toBeCloseTo(Math.cos(x), 9);
      expect(datan2(y, x)).toBeCloseTo(Math.atan2(y, x), 9);
    }
  });

  it("always ends, with all unit types", () => {
    const side = (team: number) =>
      Object.keys(UNITS).map((t, i) => ({ id: team * 10 + i, t, team, x: team ? 1100 : 500, y: 100 + 100 * i, w: "ak" }));
    const go = () => runBattle(createBattle([side(0), side(1)], [lv(), lv()], 42));
    const a = go();
    expect(a.over).toBe(true);
    expect(outcome(go())).toEqual(outcome(a));
  });
});

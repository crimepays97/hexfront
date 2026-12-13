import { describe, expect, it } from "vitest";
import { createBattle, H, datan2, dcos, dsin, outcome, runBattle, statsOf, stepBattle, UNITS } from "../public/sim.js";
import {
  Action, applyAction, baseDamage, BATTLE_LEAD_MS, cleanName, COMMAND_DELAY, createGame, Game, income, RuleError, START_HP, START_MONEY, startIfFull, Team, timeUp, view,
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

/** A game with money for the expensive things. */
function rich(money = 10_000_000): Game {
  const g = started();
  g.sup = [money, money];
  return g;
}

const run = (g: Game, seat: Team, ...actions: Action[]) => actions.reduce((s, a) => applyAction(s, seat, a), g);
/** Buys n weapons and hands them to unarmed soldiers. */
const armed = (w: "ak" | "pzf", n: number): Action[] => [{ type: "weapons", w, n }, { type: "arm", w, n }];

/** Recruits n soldiers with `w` and deploys them in a column. */
function deploy(g: Game, seat: Team, n: number, w: "ak" | "pzf" = "ak"): Game {
  g = run(g, seat, { type: "recruit", n }, ...armed(w, n));
  for (let i = 0; i < n; i++) g = run(g, seat, { type: "place", w, x: seat ? 1800 : 600, y: 200 + 60 * i });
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
    g = run(g, 0, ...armed("pzf", 1), ...armed("ak", 1));
    expect(g.sup[0]).toBe(START_MONEY - 170_000);
    g = run(g, 0, { type: "place", w: "pzf", x: 600, y: 300 });
    expect(field(g, 0)).toHaveLength(1);
  });

  it("only allows placing in the own half", () => {
    const g = run(started(), 0, { type: "recruit", n: 1 }, ...armed("ak", 1));
    const at = (x: number, y: number) => err(() => run(g, 0, { type: "place", w: "ak", x, y }));
    expect(at(1300, 300)).toBe("half");
    expect(at(10, 300)).toBe("near");
    expect(at(200, H - 5)).toBe("field");
    expect(at(200, H - 20)).toBeNull();
  });

  it("deploys a squad with one click", () => {
    let g = run(started(), 0, { type: "recruit", n: 5 }, ...armed("ak", 5));
    g = run(g, 0, { type: "place", w: "ak", n: 5, x: 500, y: 300 });
    expect(field(g, 0)).toHaveLength(5);
  });

  it("keeps a minimum distance between deployed units", () => {
    let g = run(started(), 0, { type: "recruit", n: 3 }, ...armed("ak", 3), { type: "place", w: "ak", x: 500, y: 300 });
    expect(err(() => run(g, 0, { type: "place", w: "ak", x: 530, y: 330 }))).toBe("overlap");
    g = run(g, 0, { type: "place", w: "ak", x: 550, y: 300 });
    expect(field(g, 0)).toHaveLength(2);
  });

  it("builds weapons in the factory, within its capacity", () => {
    let g = run(rich(), 0, { type: "factory" }, { type: "produce", w: "pzf+scope+ap", n: 30 });
    expect(g.sup[0]).toBe(10_000_000 - 1_500_000 - 30 * 45_000);
    expect(err(() => run(g, 0, { type: "produce", w: "ak", n: 1 }))).toBe("capacity");
    expect(err(() => run(g, 0, { type: "produce", w: "ak+laser", n: 1 }))).toBe("bad");
    g = run(g, 0, { type: "factory" }, { type: "produce", w: "ak", n: 10 }, { type: "recruit", n: 2 }, { type: "arm", w: "pzf+scope+ap", n: 2 });
    expect(g.stock[0]).toEqual({ "pzf+scope+ap": 28, ak: 10 });
    expect(err(() => run(g, 0, { type: "arm", w: "pzf+ap", n: 1 }))).toBe("noRecruit");
    // selling an armed soldier returns the weapon to the stock instead of paying for it
    const sup = g.sup[0];
    g = run(g, 0, { type: "sell", id: g.army[0][0].id });
    expect([g.sup[0] - sup, g.stock[0]["pzf+scope+ap"]]).toEqual([10_000, 29]);
  });

  it("keeps bought and produced weapons in one stock and hands them to single soldiers", () => {
    let g = run(rich(), 0, { type: "factory" }, { type: "produce", w: "ak", n: 2 }, { type: "weapons", w: "ak", n: 1 }, { type: "weapons", w: "pzf", n: 1 });
    expect(g.stock[0]).toEqual({ ak: 3, pzf: 1 });
    expect(err(() => run(g, 0, { type: "weapons", w: "ak+ap", n: 1 }))).toBe("bad");
    g = run(g, 0, { type: "recruit", n: 1 });
    const id = g.army[0][0].id;
    g = run(g, 0, { type: "arm", w: "ak", id }, { type: "arm", w: "pzf", id });
    expect([g.army[0][0].w, g.stock[0]]).toEqual(["pzf", { ak: 3, pzf: 0 }]);
    g = run(g, 0, { type: "disarm", id });
    expect([g.army[0][0].w, g.stock[0].pzf]).toEqual([undefined, 1]);
  });

  it("lets a player name their units, for their eyes only", () => {
    let g = run(started(), 0, { type: "recruit", n: 1 });
    const id = g.army[0][0].id;
    g = run(g, 0, { type: "name", id, name: "  Sergeant Longfellow III " });
    expect(view(g, 0).callsigns).toEqual({ [id]: "Sergeant Longfel" });
    expect(view(g, 1).callsigns).toEqual({});
    expect(err(() => run(g, 1, { type: "name", id, name: "x" }))).toBe("bad");
  });

  it("lets tanks hit tanks much harder than anything else", () => {
    const tank = (id: number, team: number) => ({ id, t: "kol", team, x: team ? 1000 : 600, y: 400, crew: [] });
    const lv = { sol: 1, kol: 1, mor: 1, dro: 1, flak: 1, mg: 1, mini: 1 };
    const b = createBattle([[tank(1, 0)], [tank(2, 1)]], [lv, lv], 1);
    for (let i = 0; i < 90; i++) stepBattle(b, []);
    expect(b.units[0].mh - b.units[0].hp).toBe(150);
  });
  it("shows the enemy's factory only after its first battle", () => {
    let g = run(rich(), 1, { type: "factory" });
    expect(view(g, 0).buildings).toEqual([0, 0]);
    expect(view(g, 1).buildings).toEqual([0, 1]);
    g = run(run(ready(deploy(deploy(g, 0, 1), 1, 1)), 0, { type: "done", rnd: 1 }), 1, { type: "done", rnd: 1 });
    expect(view(g, 0).buildings).toEqual([0, 1]);
    expect(view(g, 0).factory).toBeNull();
    expect(g.factory[1]!.made).toBe(0);
  });

  it("gives upgraded weapons their effect", () => {
    expect([statsOf("sol", "ak+scope").r, statsOf("sol", "ak+rapid").cd, statsOf("sol", "ak+ap").ap]).toEqual([318.75, 0.7 * 0.75, 0.5]);
  });

  it("sells a machine only to a player with the men for it, who board at once", () => {
    let g = run(started(), 0, { type: "recruit", n: 3 }, ...armed("ak", 1));
    expect(err(() => run(g, 0, { type: "buy", t: "kol" }))).toBe("crew"); // armed soldiers do not board
    g = run(g, 0, { type: "recruit", n: 1 }, { type: "buy", t: "kol" });
    const id = g.army[0].at(-1)!.id;
    expect(view(g, 0).base.filter((u) => u.at === "crew" && u.veh === id)).toHaveLength(3);
    g = run(g, 0, { type: "place", id, x: 300, y: 300 });
    expect(view(g, 0).ros[0][0].crew).toHaveLength(3);
    expect(g.army[0].filter((u) => u.at === "crew").every((u) => !u.w)).toBe(true);
  });

  it("counts speed votes per seat, only in the battle, and resets for the next one", () => {
    let g = ready(deploy(deploy(started(), 0, 1), 1, 1));
    expect(g.phase).toBe("bat");
    expect(view(g, 0)).toMatchObject({ speedVotes: 0, speed: 1 });
    g = applyAction(g, 0, { type: "speed" });
    expect(view(g, 1)).toMatchObject({ speedVotes: 1, speed: 1 });
    expect(applyAction(g, 0, { type: "speed" })).toBe(g); // double vote counts once
    expect(view(applyAction(g, 0, { type: "speed" }), 0).speedVotes).toBe(1);
    expect(err(() => applyAction(g, null as unknown as Team, { type: "speed" }))).toBe("spect");
    g = applyAction(g, 1, { type: "speed" });
    expect(view(g, 0)).toMatchObject({ speedVotes: 2, speed: 2 });
    expect(view(g, null)).toMatchObject({ speedVotes: 2, speed: 2 });
    g = run(g, 0, { type: "done", rnd: 1 }, { type: "done", rnd: 1 });
    g = run(g, 1, { type: "done", rnd: 1 });
    expect(g.phase).toBe("dep");
    expect(view(g, 0)).toMatchObject({ speedVotes: 0, speed: 1 });
    expect(g.speed).toEqual([false, false]); // reset at the end of the battle
  });

  it("rejects a speed vote outside the battle", () => {
    const g = started();
    expect(err(() => applyAction(g, 0, { type: "speed" }))).toBe("phase");
  });

  it("takes orders during the battle and ends it when both have watched", () => {
    let g = run(started(), 0, { type: "recruit", n: 3 }, { type: "buy", t: "kol" });
    const id = g.army[0].at(-1)!.id;
    g = run(g, 0, { type: "place", id, x: 300, y: 300 });
    g = ready(deploy(g, 1, 1));
    const t0 = g.startAt;
    expect(err(() => applyAction(g, 1, { type: "command", id, c: "evac" }, t0))).toBe("bad"); // not the enemy's
    g = applyAction(g, 0, { type: "command", id, c: "retreat" }, t0 + 1000);
    expect(view(g, 1, t0 + 1500).cmds).toEqual([{ tick: 90, team: 0, id, c: "retreat" }]);
    expect(view(g, 1, t0 + 1500).elapsed).toBe(1500);
    expect(applyAction(g, 1, { type: "done", rnd: 1 }, t0 + 2000).phase).toBe("bat");
    g = applyAction(applyAction(g, 1, { type: "done", rnd: 1 }, t0 + 2000), 0, { type: "done", rnd: 1 }, t0 + 2000);
    expect(g.phase).toBe("dep");
    expect(g.army[0].find((u) => u.id === id)!.at).toBe("base"); // the tank made it home
  });

  it("starts the battle clock after a lead-in: negative elapsed, orders at tick >= COMMAND_DELAY, speed votes allowed", () => {
    let g = run(started(), 0, { type: "recruit", n: 3 }, { type: "buy", t: "kol" });
    const id = g.army[0].at(-1)!.id;
    g = run(g, 0, { type: "place", id, x: 300, y: 300 });
    const t1 = 1_000_000;
    g = applyAction(deploy(g, 1, 1), 0, { type: "ready", on: true }, t1);
    g = applyAction(g, 1, { type: "ready", on: true }, t1);
    expect(g.phase).toBe("bat");
    expect(g.startAt).toBe(t1 + BATTLE_LEAD_MS);
    expect(BATTLE_LEAD_MS).toBe(2000);
    expect(view(g, 0, t1)).toMatchObject({ elapsed: -BATTLE_LEAD_MS, lead: BATTLE_LEAD_MS });
    expect(view(g, 0, t1 + 500)).toMatchObject({ elapsed: -1500, lead: 1500 });
    expect(view(g, 0, g.startAt)).toMatchObject({ elapsed: 0, lead: 0 });
    expect(view(g, 0, g.startAt + 1500)).toMatchObject({ elapsed: 1500, lead: 0 });
    // an order during the lead-in is never in the past of the battle clock
    const early = applyAction(g, 0, { type: "command", id, c: "retreat" }, t1 + 100);
    expect(early.replay!.cmds[0].tick).toBe(COMMAND_DELAY);
    // and one right after the start follows the normal formula
    const late = applyAction(g, 0, { type: "command", id, c: "retreat" }, g.startAt + 1000);
    expect(late.replay!.cmds[0].tick).toBe(90);
    // double speed can be voted during the lead-in
    g = applyAction(applyAction(g, 0, { type: "speed" }, t1 + 100), 1, { type: "speed" }, t1 + 200);
    expect(view(g, 0, t1 + 300).speed).toBe(2);
    // the battle length counts from startAt: "done" too early does not end it, at (battleSecs-1)s after startAt it does
    const secs = g.battleSecs;
    const one = applyAction(structuredClone(g), 0, { type: "done", rnd: 1 }, g.startAt + Math.ceil((secs - 1) * 1000) - 2);
    expect(one.phase).toBe("bat");
    expect(applyAction(g, 0, { type: "done", rnd: 1 }, g.startAt + Math.ceil((secs - 1) * 1000)).phase).toBe("dep");
  });

  it("keeps an evacuated machine where it stood, to be crewed again", () => {
    let g = run(started(), 0, { type: "recruit", n: 2 }, { type: "buy", t: "mg" });
    const id = g.army[0].at(-1)!.id;
    g = run(g, 0, { type: "place", id, x: 300, y: 300 });
    expect(err(() => run(g, 0, { type: "retreat", id, at: 0.5 }))).toBe("bad"); // the MG nest cannot move
    g = ready(deploy(g, 1, 1));
    const t0 = g.startAt;
    expect(err(() => applyAction(g, 0, { type: "command", id, c: "retreat" }, t0))).toBe("bad");
    g = applyAction(g, 0, { type: "command", id, c: "evac" }, t0);
    g = applyAction(applyAction(g, 0, { type: "done", rnd: 1 }, t0 + 9000), 1, { type: "done", rnd: 1 }, t0 + 9000);
    const nest = g.army[0].find((u) => u.id === id)!;
    expect([nest.at, nest.empty, nest.x, nest.y]).toEqual(["field", true, 300, 300]);
    expect(g.army[0].filter((u) => u.at === "crew")).toHaveLength(0);
    expect(g.hp[1]).toBe(START_HP); // an empty nest does not hurt the enemy base
    expect(err(() => run(g, 0, { type: "recall", id }))).toBe("bad");
    expect(err(() => run(g, 0, { type: "sell", id }))).toBe("bad");
    g = run(g, 0, { type: "recruit", n: 2 }, { type: "man", id });
    expect(g.army[0].find((u) => u.id === id)!.empty).toBe(false);
  });

  it("pays a bounty for destroyed veterans, nothing for level I", () => {
    let g = run(rich(), 1, { type: "recruit", n: 2 }, { type: "buy", t: "mg" });
    g = run(g, 1, { type: "place", id: g.army[1].at(-1)!.id, x: 1500, y: 300 });
    const nest = g.army[1].find((u) => u.t === "mg")!;
    nest.hp = 0.15; // nearly destroyed, so that ten riflemen are enough
    nest.lv = 3; // a veteran nest: 2 levels above I
    g = ready(deploy(g, 0, 10));
    const before = g.sup[0];
    g = run(run(g, 0, { type: "done", rnd: 1 }), 1, { type: "done", rnd: 1 });
    expect(g.last?.win).toBe(0);
    expect(g.army[1].some((u) => u.t === "mg")).toBe(false);
    // 15 % of the nest's 200,000 per level above I; its crew was level I and brings nothing
    expect(g.last?.bonus[0]).toEqual({ money: 60_000, lost: 1 });
    expect(view(g, 0).last?.bonus).toEqual({ money: 60_000, lost: 1 });
    expect(g.sup[0]).toBe(before + 60_000 + income(1));
  });

  it("sells, repairs and limits the army", () => {
    let g = run(rich(), 0, { type: "recruit", n: 2 }, { type: "buy", t: "dro" });
    const id = g.army[0].at(-1)!.id;
    g.army[0].at(-1)!.hp = 0.5;
    g = run(g, 0, { type: "repair", id });
    expect(g.sup[0]).toBe(9_170_000); // repairing costs 70 % of the missing value
    g = run(g, 0, { type: "sell", id });
    expect(g.sup[0]).toBe(9_770_000);
    for (let i = 0; i < 5; i++) g = run(g, 0, { type: "recruit", n: 10 });
    g = run(g, 0, { type: "recruit", n: 8 });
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
    g = run(run(g, 1, { type: "done", rnd: 1 }), 0, { type: "done", rnd: 1 });
    expect(g.phase).toBe("dep");
    expect(g.rnd).toBe(2);
    expect(g.last?.win).toBe(0);
    expect(g.hp[1]).toBe(START_HP - baseDamage(1, field(g, 0).length));
    // no victory bonus any more, and no bounty for units of level I
    expect(view(g, 0).last?.bonus).toEqual({ money: 0, lost: 0 });
    expect(g.sup[0]).toBe(START_MONEY - 5 * 60_000 + income(1));
    // the survivors are veterans now
    expect(field(g, 0).every((u) => u.lv === 2)).toBe(true);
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
    expect(g.hp).toEqual([START_HP, START_HP - baseDamage(1, 1)]);
  });

  it("ends the match and allows a rematch", () => {
    let g = started();
    g.hp[1] = 2;
    g = run(run(battle(g, 3, 1), 0, { type: "done", rnd: 1 }), 1, { type: "done", rnd: 1 });
    expect(g.phase).toBe("over");
    expect(g.winner).toBe(0);
    g = run(g, 1, { type: "restart" });
    expect(g.phase).toBe("dep");
    expect(g.hp).toEqual([START_HP, START_HP]);
    expect(g.army).toEqual([[], []]);
    expect(g.players[1]?.name).toBe("Bob");
  });

  it("undoes and redoes any step of the deployment", () => {
    let g = run(started(), 0, { type: "recruit", n: 2 }, ...armed("ak", 2), { type: "hire", n: 1 });
    const done = { army: g.army[0], sup: g.sup[0], lv: g.lv[0] };
    for (let i = 0; i < 4; i++) g = run(g, 0, { type: "undo" });
    expect([g.army[0], g.sup[0], g.workers[0]]).toEqual([[], START_MONEY, 0]);
    expect(view(g, 0).canUndo).toBe(false);
    expect(view(g, 1).canRedo).toBe(false);
    for (let i = 0; i < 4; i++) g = run(g, 0, { type: "redo" });
    expect({ army: g.army[0], sup: g.sup[0], lv: g.lv[0] }).toEqual(done);
    g = run(g, 0, { type: "undo" }, { type: "recruit", n: 1 });
    expect(view(g, 0).canRedo).toBe(false);
  });

  it("pays a growing income, wages of workers and the running costs of the factory", () => {
    let g = run(rich(), 0, { type: "hire", n: 2 }, { type: "factory" });
    expect([g.sup[0], g.workers[0]]).toEqual([10_000_000 - 200_000 - 1_500_000, 2]);
    expect(view(g, 1).workers).toEqual([0, 0]); // the enemy's workers stay hidden during placement ...
    expect(view(g, 0).workers).toEqual([2, 0]); // ... your own show
    expect(view({ ...g, phase: "bat" }, 1).workers).toEqual([2, 0]); // ... and everyone sees them from the battle on
    const full = run(rich(), 0, ...Array<Action>(5).fill({ type: "hire", n: 10 }));
    expect(err(() => run(full, 0, { type: "hire", n: 1 }))).toBe("full");
    g = run(run(ready(deploy(deploy(g, 0, 1), 1, 1)), 0, { type: "done", rnd: 1 }), 1, { type: "done", rnd: 1 });
    expect(g.last?.inc).toEqual([income(1) + 100_000 - 25_000, income(1)]);
    expect([income(1), income(2)]).toEqual([750_000, 1_000_000]);
  });

  it("itemises the income of the last round: base, workers, upkeep add up to the paid sum", () => {
    let g = run(rich(), 0, { type: "hire", n: 2 }, { type: "factory" });
    g = run(run(ready(deploy(deploy(g, 0, 1), 1, 1)), 0, { type: "done", rnd: 1 }), 1, { type: "done", rnd: 1 });
    const p0 = view(g, 0).last!.parts!;
    expect(p0).toEqual({ base: 750_000, workers: { n: 2, pay: 50_000 }, upkeep: 25_000, total: 825_000 });
    expect(p0.base + p0.workers.n * p0.workers.pay - p0.upkeep).toBe(p0.total);
    expect(p0.total).toBe(view(g, 0).last!.inc);
    const p1 = view(g, 1).last!.parts!;
    expect(p1.base + p1.workers.n * p1.workers.pay - p1.upkeep).toBe(view(g, 1).last!.inc);
    expect(p1.workers.n).toBe(0);
    expect(view(g, null).last!.parts!.total).toBe(income(1));
  });

  it("arms everyone from the stock, the better weapons first", () => {
    let g = run(started(), 0, { type: "recruit", n: 3 }, { type: "weapons", w: "ak", n: 5 }, { type: "weapons", w: "pzf", n: 1 }, { type: "armAll" });
    expect(g.army[0].map((u) => u.w).sort()).toEqual(["ak", "ak", "pzf"]);
    expect(g.stock[0]).toEqual({ ak: 3, pzf: 0 });
    expect(err(() => run(g, 0, { type: "armAll" }))).toBe("noRecruit");
  });

  it("sends an air strike into the enemy half, once", () => {
    let g = run(rich(), 0, { type: "strike" });
    expect(err(() => run(g, 0, { type: "target", x: 600, y: 300 }))).toBe("enemyHalf");
    g = run(g, 0, { type: "target", x: 1780, y: 230 });
    expect(view(g, 1).strike).toBeNull();
    g = ready(deploy(deploy(g, 0, 1), 1, 2));
    expect(view(g, 1).strikes).toEqual([{ team: 0, x: 1780, y: 230 }]);
    expect(g.strike[0]).toBeNull();
    const r = g.replay!;
    const b = createBattle(r.ros, r.lv, r.seed, [], r.strikes);
    for (let i = 0; i < 5 * 60; i++) stepBattle(b, []);
    expect(b.units.filter((u) => u.team === 1 && !u.dead)).toHaveLength(0);
  });

  it("hits a small circle, and armor a fifth as hard", () => {
    const lv = Object.fromEntries(Object.keys(UNITS).map((k) => [k, 1]));
    const at = (id: number, t: string, x: number) => ({ id, t, team: 1, x, y: 800, crew: [] });
    const b = createBattle([[at(9, "sol", 300)].map((u) => ({ ...u, team: 0 })), [at(1, "kol", 1800), at(2, "mg", 1960)]], [lv, lv], 1, [], [{ team: 0, x: 1800, y: 800 }]);
    for (let i = 0; i < 3 * 60; i++) stepBattle(b, []);
    const lost = (id: number) => { const u = b.units.find((o) => o.id === id)!; return u.mh - u.hp; };
    expect(lost(1)).toBeGreaterThan(250); // the tank under it survives, badly hurt
    expect(lost(1)).toBeLessThan(700);
    expect(lost(2)).toBe(0); // 160 away: outside the circle
  });

  it("keeps a strike without a target for later", () => {
    const g = ready(deploy(deploy(run(rich(), 0, { type: "strike" }), 0, 1), 1, 1));
    expect(g.strike[0]).toEqual({});
  });

  it("cleans player names", () => {
    expect(cleanName("  Ada\u0000‮  ")).toBe("Ada");
    expect(cleanName("x".repeat(40))).toHaveLength(24);
    expect(cleanName(5)).toBe("");
  });
});

describe("sim", () => {
  const lv = () => Object.fromEntries(Object.keys(UNITS).map((k) => [k, 1]));
  const crew = () => [1, 2, 3].map((i) => ({ id: 100 + i }));
  const tank = (hp: number) => ({ id: 1, t: "kol", team: 0, x: 500, y: 450, hp, crew: crew() });
  const enemy = { id: 2, t: "sol", w: "ak", team: 1, x: 1500, y: 450 };
  const fight = (ros: Parameters<typeof createBattle>[0], secs: number) => {
    const b = createBattle(ros, [lv(), lv()], 7);
    for (let i = 0; i < secs * 60; i++) stepBattle(b, []);
    return b;
  };

  it("sets a badly damaged vehicle on fire and makes the crew flee", () => {
    const b = fight([[tank(0.05)], [enemy]], 3);
    const t = b.units.find((u) => u.id === 1)!;
    expect(t.dead).toBe(true);
    const men = b.units.filter((u) => u.id > 100);
    expect(men).toHaveLength(3);
    expect(men.every((u) => u.flee && !u.w)).toBe(true);
  });
  it("leaves a vehicle standing on the order to evacuate, the crew runs 20 % faster", () => {
    const b = createBattle([[tank(1)], [enemy]], [lv(), lv()], 7, [{ tick: 1, team: 0, id: 1, c: "evac" }]);
    for (let i = 0; i < 3 * 60; i++) stepBattle(b, []);
    const t = b.units.find((u) => u.id === 1)!;
    expect([t.dead, t.empty, t.hp > 0]).toEqual([false, true, true]);
    expect(outcome(b)[0][0]).toMatchObject({ id: 1, field: true, empty: true });
    const man = b.units.find((u) => u.id === 101)!;
    expect(man.flee).toBe(true);
    const x = man.x;
    stepBattle(b, []);
    expect(x - man.x).toBeCloseTo((55 * 1.2) / 60, 5);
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
    expect([UNITS.dro.c, UNITS.dro.hp, UNITS.flak.r, UNITS.mg.c, UNITS.mg.r]).toEqual([600_000, 280, 540, 200_000, 570]);
  });

  it("makes shotgun carriers fast, fragile and deadly up close", () => {
    const s = statsOf("sol", "sg");
    expect([s.hp, s.s, s.r]).toEqual([65, 88, 77]);
    const b = fight([[{ id: 1, t: "sol", w: "sg", team: 0, x: 1000, y: 450 }], [{ id: 2, t: "sol", w: "ak", team: 1, x: 1060, y: 450, hp: 1 }]], 1);
    expect(b.units[1].dead).toBe(true);
  });

  it("makes the minigun tank strong against infantry and weak against battle tanks", () => {
    const dmg = (t: string) => {
      const b = fight([[{ id: 1, t: "mini", team: 0, x: 600, y: 450 }], [{ id: 2, t, team: 1, x: 880, y: 450, w: "ak" }]], 1);
      return b.units[1].mh - b.units[1].hp;
    };
    expect(dmg("sol")).toBeGreaterThan(30);
    expect(dmg("flak")).toBeGreaterThan(30);
    expect(dmg("kol")).toBeLessThan(5);
  });

  it("loses a burning machine for good and lets rifles hurt armor at a fifth", () => {
    const b = fight([[tank(0.05)], [enemy]], 3);
    expect(outcome(b)[0].some((s) => s.id === 1)).toBe(false);
    const hit = fight([[{ id: 1, t: "sol", w: "ak", team: 0, x: 900, y: 450 }], [{ ...tank(1), id: 2, team: 1, x: 1100, crew: [] }]], 1);
    const lost = hit.units[1].mh - hit.units[1].hp;
    expect(lost % 3).toBeCloseTo(0, 6); // 20 % of 15
    expect(lost).toBeGreaterThan(0);
  });

  it("lets a tank shell kill the soldier it hits and hurt the men next to them", () => {
    const man = (id: number, y: number) => ({ id, t: "sol", w: "ak", team: 1, x: 900, y });
    const b = createBattle([[tank(1)], [man(2, 450), man(3, 490), man(4, 600)]], [lv(), lv()], 7);
    for (let i = 0; i < 60 && !b.units[1].dead; i++) stepBattle(b, []);
    const [, hit, near, far] = b.units;
    expect(hit.dead).toBe(true);
    expect(near.mh - near.hp).toBeCloseTo(12, 6); // 20 % of 60
    expect(far.hp).toBe(far.mh);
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

describe("rules: kit and buy are one undo step (M16, crew flag removed in R1)", () => {
  const mine = (g: Game) => ({ sup: g.sup[0], army: g.army[0], stock: g.stock[0] });
  const kit = (w: string, n: number): Action => ({ type: "kit", w, n }) as Action;

  it("kit without yard and stock: buys soldiers and weapons, one undo restores everything", () => {
    const g = started();
    const after = run(g, 0, kit("ak", 3));
    expect(g.sup[0] - after.sup[0]).toBe(3 * 10_000 + 3 * 50_000);
    expect(after.army[0].filter((u) => u.t === "sol" && u.at === "base" && u.w === "ak").length).toBe(3);
    expect(after.stock[0].ak ?? 0).toBe(0);
    expect(mine(run(after, 0, { type: "undo" }))).toEqual(mine(g));
  });

  it("kit takes free recruits from the yard first", () => {
    const g = run(started(), 0, { type: "recruit", n: 2 });
    const after = run(g, 0, kit("ak", 3));
    expect(g.sup[0] - after.sup[0]).toBe(1 * 10_000 + 3 * 50_000);
    expect(after.army[0].filter((u) => u.t === "sol").length).toBe(3);
    expect(mine(run(after, 0, { type: "undo" }))).toEqual(mine(g));
  });

  it("kit uses the stock first, also for upgrade variants", () => {
    let g = run(started(), 0, { type: "weapons", w: "ak", n: 2 }, { type: "recruit", n: 1 });
    let after = run(g, 0, kit("ak", 2));
    expect(g.sup[0] - after.sup[0]).toBe(10_000); // one soldier missing, both guns from stock
    expect(after.stock[0].ak ?? 0).toBe(0);
    expect(mine(run(after, 0, { type: "undo" }))).toEqual(mine(g));
    g = started();
    g.stock[0] = { "ak+scope": 2 };
    after = run(g, 0, kit("ak+scope", 2));
    expect(g.sup[0] - after.sup[0]).toBe(20_000);
    expect(after.army[0].filter((u) => u.w === "ak+scope").length).toBe(2);
    expect(after.stock[0]["ak+scope"]).toBe(0);
    expect(mine(run(after, 0, { type: "undo" }))).toEqual(mine(g));
  });

  it("variant without enough stock: noStock, state unchanged", () => {
    const g = started();
    g.stock[0] = { "ak+scope": 1 };
    expect(err(() => run(g, 0, kit("ak+scope", 2)))).toBe("noStock");
    expect(err(() => run(g, 0, kit("ak+scope", 1)))).toBe(null);
  });

  it("not enough money: money error and nothing changes (no partial state)", () => {
    const g = started();
    g.sup = [10_000 + 50_000 - 1, 0];
    const before = structuredClone(g);
    expect(err(() => run(g, 0, kit("ak", 1)))).toBe("money");
    expect(g).toEqual(before);
    g.sup = [60_000, 0];
    expect(run(g, 0, kit("ak", 1)).sup[0]).toBe(0);
  });

  it("soldier limit 60: full, no change; recruits from the yard do not count against it", () => {
    let g = rich(100_000_000);
    for (let i = 0; i < 6; i++) g = run(g, 0, { type: "recruit", n: 10 });
    expect(g.army[0].length).toBe(60);
    // 60 unarmed recruits in the yard: a kit needs no new soldier, so it works
    expect(run(g, 0, kit("ak", 10)).army[0].filter((u) => u.w === "ak").length).toBe(10);
    for (const u of g.army[0]) u.w = "ak"; // all armed: a further kit would need a 61st soldier
    expect(err(() => run(g, 0, kit("ak", 1)))).toBe("full");
    expect(g.army[0].length).toBe(60);
  });

  it("bad input", () => {
    expect(err(() => run(started(), 0, kit("ak", 0)))).toBe("bad");
    expect(err(() => run(started(), 0, kit("ak", 11)))).toBe("bad");
    expect(err(() => run(started(), 0, kit("nope", 1)))).toBe("bad");
  });

  it("buy takes the crew from the free recruits, nothing is bought along; one undo restores everything (R1)", () => {
    const need = UNITS.kol.crew ?? 0;
    for (const have of [0, 1, need - 1]) {
      const g = have ? run(started(), 0, { type: "recruit", n: have }) : started();
      expect(err(() => run(g, 0, { type: "buy", t: "kol" }))).toBe("crew");
      expect(err(() => run(g, 0, { type: "buy", t: "kol", crew: true } as unknown as Action))).toBe("crew"); // a stray flag buys no men
    }
    const g = run(started(), 0, { type: "recruit", n: need });
    const after = run(g, 0, { type: "buy", t: "kol" });
    expect(g.sup[0] - after.sup[0]).toBe(UNITS.kol.c);
    expect(after.army[0].filter((u) => u.at === "crew").length).toBe(need);
    expect(mine(run(after, 0, { type: "undo" }))).toEqual(mine(g));
  });

  it("buy: money and limit errors change nothing", () => {
    const need = UNITS.kol.crew ?? 0;
    const g = run(started(), 0, { type: "recruit", n: need });
    g.sup = [UNITS.kol.c - 1, 0];
    expect(err(() => run(g, 0, { type: "buy", t: "kol" }))).toBe("money");
    expect(g.army[0].length).toBe(need);
  });

  it("a soldier who retreated puts his weapon into the stock and is a free recruit again; an unused armed soldier keeps it (R1)", () => {
    let g = deploy(deploy(started(), 0, 5), 1, 1);
    g = run(g, 0, { type: "recruit", n: 1 }, ...armed("ak", 1)); // stays in the yard, never fights
    g = ready(g);
    // the result is computed at the start of the battle; two of the five soldiers fell back instead of fighting on (what a retreat order produces)
    const fought = field(g, 0).map((u) => u.id);
    g.pending![0] = g.pending![0].map((r) => (fought.slice(0, 2).includes(r.id) ? { ...r, field: false } : r));
    const fellBack = g.pending![0].filter((r) => !r.field).length;
    const stockBefore = g.stock[0].ak ?? 0;
    g = run(run(g, 1, { type: "done", rnd: 1 }), 0, { type: "done", rnd: 1 });
    const back = g.army[0].filter((u) => u.t === "sol" && u.at === "base");
    const bare = back.filter((u) => !u.w);
    expect(bare.length).toBe(fellBack);
    expect(fellBack).toBeGreaterThan(0);
    expect(back.filter((u) => u.w === "ak").length).toBe(1); // the yard soldier kept his rifle
    expect(g.stock[0].ak ?? 0).toBe(stockBefore + bare.length);
  });

});

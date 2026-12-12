import {
  Action,
  GameState,
  PlayerId,
  PublicState,
  Unit,
  UnitKind,
  UNIT_STATS,
} from "./types";

const MAX_LOG = 50;

export function createGame(width = 10, height = 10): GameState {
  const lineup: UnitKind[] = ["archer", "infantry", "cavalry", "infantry", "archer"];
  const startX = Math.floor((width - lineup.length) / 2);
  const units: Unit[] = [];
  lineup.forEach((kind, i) => {
    units.push(makeUnit(`p0-${i}`, 0, kind, startX + i, height - 1));
    units.push(makeUnit(`p1-${i}`, 1, kind, startX + i, 0));
  });
  return {
    width,
    height,
    status: "waiting",
    players: [null, null],
    units,
    currentPlayer: 0,
    turn: 1,
    winner: null,
    log: [],
  };
}

function makeUnit(id: string, owner: PlayerId, kind: UnitKind, x: number, y: number): Unit {
  return { id, owner, kind, x, y, hp: UNIT_STATS[kind].maxHp, moved: false, attacked: false };
}

export function distance(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

function unitAt(state: GameState, x: number, y: number): Unit | undefined {
  return state.units.find((u) => u.x === x && u.y === y);
}

/** Fields reachable by a unit this turn (BFS, units block movement). */
export function reachable(state: GameState, unit: Unit): { x: number; y: number }[] {
  const range = UNIT_STATS[unit.kind].move;
  const seen = new Set([`${unit.x},${unit.y}`]);
  const result: { x: number; y: number }[] = [];
  let frontier = [{ x: unit.x, y: unit.y }];
  for (let step = 0; step < range; step++) {
    const next: { x: number; y: number }[] = [];
    for (const p of frontier) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = p.x + dx;
        const y = p.y + dy;
        const key = `${x},${y}`;
        if (x < 0 || y < 0 || x >= state.width || y >= state.height) continue;
        if (seen.has(key) || unitAt(state, x, y)) continue;
        seen.add(key);
        next.push({ x, y });
        result.push({ x, y });
      }
    }
    frontier = next;
  }
  return result;
}

export class RuleError extends Error {}

/**
 * Applies an action for the given player and returns the new state.
 * Throws RuleError if the action is not allowed. The input is not mutated.
 */
export function applyAction(prev: GameState, player: PlayerId, action: Action): GameState {
  if (prev.status !== "playing") throw new RuleError("Das Spiel läuft nicht.");
  if (prev.currentPlayer !== player) throw new RuleError("Du bist nicht am Zug.");

  const state: GameState = structuredClone(prev);
  const name = state.players[player]?.name ?? `Spieler ${player + 1}`;

  switch (action.type) {
    case "move": {
      const unit = ownUnit(state, player, action.unitId);
      if (unit.moved) throw new RuleError("Diese Einheit hat sich schon bewegt.");
      if (unit.attacked) throw new RuleError("Nach einem Angriff ist keine Bewegung mehr möglich.");
      const ok = reachable(state, unit).some((p) => p.x === action.x && p.y === action.y);
      if (!ok) throw new RuleError("Dieses Feld ist nicht erreichbar.");
      unit.x = action.x;
      unit.y = action.y;
      unit.moved = true;
      break;
    }
    case "attack": {
      const unit = ownUnit(state, player, action.unitId);
      if (unit.attacked) throw new RuleError("Diese Einheit hat schon angegriffen.");
      const target = state.units.find((u) => u.id === action.targetId);
      if (!target || target.owner === player) throw new RuleError("Ungültiges Ziel.");
      if (distance(unit, target) > UNIT_STATS[unit.kind].range) {
        throw new RuleError("Ziel ist außer Reichweite.");
      }
      const damage = UNIT_STATS[unit.kind].attack;
      target.hp -= damage;
      unit.attacked = true;
      addLog(state, `${name}: ${unit.kind} trifft ${target.kind} für ${damage} Schaden.`);
      if (target.hp <= 0) {
        state.units = state.units.filter((u) => u.id !== target.id);
        addLog(state, `${target.kind} wurde besiegt.`);
      }
      const enemyLeft = state.units.some((u) => u.owner !== player);
      if (!enemyLeft) {
        state.status = "finished";
        state.winner = player;
        addLog(state, `${name} gewinnt!`);
      }
      break;
    }
    case "endTurn": {
      for (const u of state.units) {
        u.moved = false;
        u.attacked = false;
      }
      state.currentPlayer = (1 - player) as PlayerId;
      if (state.currentPlayer === 0) state.turn += 1;
      addLog(state, `${name} beendet den Zug.`);
      break;
    }
    default:
      throw new RuleError("Unbekannte Aktion.");
  }
  return state;
}

function ownUnit(state: GameState, player: PlayerId, id: string): Unit {
  const unit = state.units.find((u) => u.id === id);
  if (!unit || unit.owner !== player) throw new RuleError("Das ist nicht deine Einheit.");
  return unit;
}

function addLog(state: GameState, line: string): void {
  state.log.push(line);
  if (state.log.length > MAX_LOG) state.log.splice(0, state.log.length - MAX_LOG);
}

export function toPublic(state: GameState): PublicState {
  return { ...state, players: state.players.map((p) => (p ? { name: p.name } : null)) };
}

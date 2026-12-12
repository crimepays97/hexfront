export type PlayerId = 0 | 1;

export type UnitKind = "infantry" | "archer" | "cavalry";

export interface UnitStats {
  maxHp: number;
  move: number;
  range: number;
  attack: number;
}

export const UNIT_STATS: Record<UnitKind, UnitStats> = {
  infantry: { maxHp: 10, move: 2, range: 1, attack: 4 },
  archer: { maxHp: 6, move: 2, range: 3, attack: 3 },
  cavalry: { maxHp: 8, move: 4, range: 1, attack: 3 },
};

export interface Unit {
  id: string;
  owner: PlayerId;
  kind: UnitKind;
  x: number;
  y: number;
  hp: number;
  moved: boolean;
  attacked: boolean;
}

export interface Player {
  name: string;
  /** Secret token that identifies a seat; never sent to the other player. */
  token: string;
}

export type GameStatus = "waiting" | "playing" | "finished";

export interface GameState {
  width: number;
  height: number;
  status: GameStatus;
  players: (Player | null)[];
  units: Unit[];
  currentPlayer: PlayerId;
  turn: number;
  winner: PlayerId | null;
  log: string[];
}

export type Action =
  | { type: "move"; unitId: string; x: number; y: number }
  | { type: "attack"; unitId: string; targetId: string }
  | { type: "endTurn" };

/** Messages from client to server. */
export type ClientMessage =
  | { type: "join"; name: string; token?: string }
  | { type: "action"; action: Action };

/** State as sent to clients: player tokens are stripped. */
export interface PublicState extends Omit<GameState, "players"> {
  players: ({ name: string } | null)[];
}

/** Messages from server to client. */
export type ServerMessage =
  | { type: "joined"; seat: PlayerId | null; token?: string }
  | { type: "state"; state: PublicState }
  | { type: "error"; message: string };

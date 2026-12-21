// Tactic modes per unit (docs/packages/taktik-modi.md): 0 standard, 1 defence, 2 attack (the order of the keys 1/2/3, Ben 21.12.2026). Foundation (P0): constants, who may have a mode, helpers.
// The behaviour itself lives in sim.js/houses.js (package A); the action `tac` in rt.js. A missing `u.tac` means standard.
import { UNITS, WEAPONS } from "./sim.js";
import { cityBox } from "./city.js";

export const TAC = { STD: 0, DEF: 1, ATT: 2 };
/** Wire/field width the fallback line (no town) needs; same value as RT.w, passed by the caller through `b.w` when present. */
const FIELD_W = 11400;

/** The mode of a unit (0 if none set). */
export const tacOf = (u) => u.tac | 0;
/** Valid mode value. */
export const tacMode = (m) => m === 0 || m === 1 || m === 2;

/** May this unit have a tactic mode? False for emplacements, camps, wire, tunnels, support trucks, bombers, the Cartel's special units, garrisoned/roof/estate units, units under construction, empty vehicles. */
export function tacOk(u) {
  if (!u || u.dead || u.home) return false;
  const d = UNITS[u.t];
  if (!d) return false;
  if (d.bld || d.immobile || d.camp || d.wire || d.tunnel || d.shelter || d.support || d.bomber) return false;
  if (u.t === "bsv") return false;
  const w = WEAPONS[u.w];
  if (w && (w.smug || w.extort || w.boss)) return false;
  if (u.w === "grb") return false; // the tunnel digger
  if (u.esc !== undefined) return false; // guard of the boss
  if (u.gar !== undefined || u.roof !== undefined || u.est !== undefined) return false;
  if (u.cons > 0 || u.empty) return false;
  return true;
}

/** x of the defence line of a team: the edge of the town facing the enemy (60 inside); without a town the middle line (150 on the own side). */
export function defenseLine(b, team) {
  const w = b.w ?? FIELD_W;
  if (b.city?.length) {
    const box = cityBox(b.city);
    return team === 0 ? box.x1 - 60 : box.x0 + 60;
  }
  return team === 0 ? w / 2 - 150 : w / 2 + 150;
}

const MID = new Set(["kol", "zar", "shm", "plz", "lob", "btr", "pkr", "apc", "mini"]);
const LIGHT = new Set(["tgr", "tec", "nar", "pkr"]);
const ROCKET = new Set(["bab", "vol"]);
/** How far in front of the defence line (towards the enemy) a unit stands: infantry 0, light vehicles +150, tanks +350, Mastodon +300, rocket launchers -300. */
export function tacDepth(u) {
  const t = u.t, d = UNITS[t];
  if (ROCKET.has(t)) return -300;
  if (t === "mas") return 300;
  if (MID.has(t)) return 350;
  if (LIGHT.has(t) || d?.light) return 150;
  return 0;
}

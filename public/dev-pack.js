// dev-pack.js - the "C" console of the game. Pure command parsing here; game.js shows the window.
// /give <money|oil> <amount> <player name>   (the name exactly as the player typed it, upper and lower case)

const RES = ['money', 'oil'];
const MSG = {
  de: { empty: 'Befehl fehlt.', unknown: (c) => `Unbekannter Befehl: ${c}`, usage: 'Benutzung: /give <money|oil> <Betrag> <Spielername>', res: 'Ressource: money oder oil.', amount: 'Betrag muss eine ganze Zahl von 1 bis 1000000000 sein.', who: (n) => `Spieler nicht gefunden: ${n}`, ok: (r, a, n) => `${a} ${r} an ${n} gegeben.` },
  en: { empty: 'Command missing.', unknown: (c) => `Unknown command: ${c}`, usage: 'Usage: /give <money|oil> <amount> <player name>', res: 'Resource: money or oil.', amount: 'Amount must be a whole number from 1 to 1000000000.', who: (n) => `Player not found: ${n}`, ok: (r, a, n) => `Gave ${a} ${r} to ${n}.` },
};
export const devMsg = (lang) => (lang === 'de' ? MSG.de : MSG.en);

/** Parse one command line. names = [name of seat 0, name of seat 1]. -> { action, text } | { error } */
export function devParse(line, names, lang) {
  const m = devMsg(lang);
  const s = String(line ?? '').trim();
  if (!s) return { error: m.empty };
  const [cmd, ...rest] = s.split(/\s+/);
  if (cmd !== '/give') return { error: m.unknown(cmd) };
  const res = rest[0], amountText = rest[1];
  if (rest.length < 3) return { error: m.usage };
  if (!RES.includes(res)) return { error: m.res };
  if (!/^\d+$/.test(amountText) || Number(amountText) < 1 || Number(amountText) > 1_000_000_000) return { error: m.amount };
  // the name is everything after the amount, exactly as typed (names may contain spaces)
  const name = s.slice(s.indexOf(amountText, s.indexOf(res) + res.length) + amountText.length).trim();
  const to = names.findIndex((n) => n && n === name);
  if (to < 0) return { error: m.who(name) };
  const amount = Number(amountText);
  return { action: { type: 'give', res, amount, to }, text: m.ok(res, amount, name) };
}

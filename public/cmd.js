const R = ["money", "oil"];
const M = {
  de: { bad: "Ungültiger Befehl.", who: (n) => "Spieler nicht gefunden: " + n, ok: (r, a, n) => a + " " + r + " an " + n + " gegeben." },
  en: { bad: "Invalid command.", who: (n) => "Player not found: " + n, ok: (r, a, n) => "Gave " + a + " " + r + " to " + n + "." },
};

export function cmdParse(line, names, lang) {
  const m = lang === "de" ? M.de : M.en;
  const s = String(line ?? "").trim();
  const [cmd, res, amountText] = s.split(/\s+/);
  if (cmd !== "/give" || !R.includes(res) || !/^\d+$/.test(amountText ?? "")) return { error: m.bad };
  const amount = Number(amountText);
  if (amount < 1 || amount > 1_000_000_000) return { error: m.bad };
  const name = s.slice(s.indexOf(amountText, s.indexOf(res) + res.length) + amountText.length).trim();
  if (!name) return { error: m.bad };
  const to = names.findIndex((n) => n && n === name);
  if (to < 0) return { error: m.who(name) };
  return { action: { type: "give", res, amount, to }, text: m.ok(res, amount, name) };
}

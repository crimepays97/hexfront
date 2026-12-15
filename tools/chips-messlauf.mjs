// Messlauf Mikrochips (docs/packages/mikrochips.md). Echte Regeln aus public/rt.js, kein Kampf: Aufruf `node tools/chips-messlauf.mjs`.
import { createRt, RT, rtAdvance, rtApply, workerPrice } from "../public/rt.js";
import { cardPrice, chipPrice, placesOf } from "../public/rt-cards.js";

const fresh = () => { const b = createRt(5, { city: false }); b.units.length = 0; return b; };
const step = (b, secs) => rtAdvance(b, b.tick + Math.round(secs * 60));
const secs = (b) => b.tick / 60;
const f = (x) => (x === null ? "nie" : Math.round(x) + " s");

// 1. Nur die Chips: Geld unbegrenzt, Fabrik auf Stufe L. Zeit ab Fertigstellung der Fabrik bis zum Ziel.
function chipsOnly(level, plan) {
  const b = fresh(); b.money = [9e9, 9e9];
  rtApply(b, 0, { type: "build", key: "chip" }); step(b, RT.buildTicks / 60 + 0.1);
  for (let l = 1; l < level; l++) rtApply(b, 0, { type: "upgrade", key: "chip" });
  const t0 = secs(b); let done = 0;
  const left = { ...plan };
  while (Object.values(left).some((n) => n > 0) && secs(b) - t0 < 1500) {
    for (const k of Object.keys(left)) while (left[k] > 0 && rtApply(b, 0, { type: "queue", key: k, d: 1 }) === null) left[k]--;
    step(b, 1);
  }
  return Object.values(left).some((n) => n > 0) ? null : secs(b) - t0;
}
const SINGLE = { "1 Panzer": { kol: 1 }, "1 Mastodon": { mas: 1 } }; // im echten Regelwerk gespielt (jede Einheit spawnt, darum nur kleine Ziele)
const PLANS = { "Plan B: 8 Tier II + 1 Mastodon (29 Plaetze)": { kol: 3, mini: 3, dro: 2, mas: 1 }, "Plan A: 6 Mastodon (30 Plaetze)": { mas: 6 } }; // rechnerisch: Chips / Rate (Geld unbegrenzt; Produktion ist linear)
const need = (plan) => Object.entries(plan).reduce((a, [k, n]) => a + n * chipPrice(k), 0);
console.log("## 1. Nur Chips (Geld unbegrenzt), Sekunden ab fertiger Fabrik\n");
console.log("| Ziel | Chips | Stufe 1 | Stufe 2 | Stufe 3 | Stufe 4 |\n|---|---|---|---|---|---|");
for (const [name, plan] of Object.entries(SINGLE)) console.log(`| ${name} (gespielt) | ${need(plan)} | ${[1, 2, 3, 4].map((l) => f(chipsOnly(l, plan))).join(" | ")} |`);
for (const [name, plan] of Object.entries(PLANS)) console.log(`| ${name} (gerechnet) | ${need(plan)} | ${[1, 2, 3, 4].map((l) => f(need(plan) / RT.chipRate[l])).join(" | ")} |`);

// 2. Echte Wirtschaft: 250.000 Start, 1.500/s. Reihenfolge: Arbeiter -> Fabrik -> Upgrades bis Stufe L -> Zielkarte.
function economy(goal, workers, level) {
  const b = fresh(); const need = chipPrice(goal);
  let moneyOk = null, chipsOk = null, hired = 0;
  while (secs(b) < 1200) {
    if (hired < workers && b.money[0] >= workerPrice(b.workers[0]) && rtApply(b, 0, { type: "worker" }) === null) hired++;
    else if (hired >= workers) {
      if (!b.chipLv[0] && !b.works[0].chip) rtApply(b, 0, { type: "build", key: "chip" });
      else if (b.chipLv[0] && b.chipLv[0] < level) rtApply(b, 0, { type: "upgrade", key: "chip" });
      else if (b.chipLv[0] >= level) {
        if (moneyOk === null && b.money[0] >= cardPrice(goal)) moneyOk = secs(b);
        if (chipsOk === null && b.chips[0] >= need) chipsOk = secs(b);
        if (rtApply(b, 0, { type: "queue", key: goal, d: 1 }) === null) return { t: secs(b), moneyOk, chipsOk };
      }
    }
    step(b, 1);
  }
  return { t: null, moneyOk, chipsOk };
}
console.log("\n## 2. Echte Wirtschaft (250.000 Start, 1.500 $/s, Reihenfolge: Arbeiter, Fabrik, Upgrades, Karte)\n");
console.log("Spalte 'wartet auf': was zuletzt fehlte, als die Karte bestellbar wurde (Geld oder Chips).\n");
console.log("| Ziel | Arbeiter | Stufe | erste Bestellung | Geld ab | Chips ab | wartet auf |\n|---|---|---|---|---|---|---|");
for (const goal of ["kol", "mas"]) for (const w of [0, 10]) for (const l of [1, 2, 3, 4]) {
  const r = economy(goal, w, l);
  const wait = r.t === null ? "-" : r.moneyOk !== null && r.chipsOk !== null ? (r.chipsOk > r.moneyOk ? "Chips" : "Geld") : "-";
  console.log(`| ${goal === "kol" ? "Kampfpanzer" : "Mastodon"} | ${w} | ${l} | ${f(r.t)} | ${f(r.moneyOk)} | ${f(r.chipsOk)} | ${wait} |`);
}

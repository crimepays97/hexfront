// vip.js - the VIP of every faction in the new "Classic" (Bene 01.01.2027): each works exactly like the Cartel boss (houses.js, estate.js, BOSS in sim.js), only who he is, who guards him and
// how his car and his hideout look differ. In the other modes only La Familia has one. No DOM, no imports: rules, drawings and texts read this one table. Names, guards and looks: chosen by the AI.
/** w: his weapon row in sim.js (WEAPONS[w].boss), guard: what his five guards are; the words: who, the hideout, the enemy's hideout (with its adjective), the car. */
export const VIP = {
  cartel: { w: "bos", guard: "sic", de: { who: "Kartellboss", hide: "Bossversteck", foe: "Gegnerisches Bossversteck", car: "Boss-SUV" }, en: { who: "Cartel boss", hide: "Boss hideout", foe: "Enemy boss hideout", car: "Boss SUV" } },
  aegis: { w: "prs", guard: "ak", de: { who: "Präsident", hide: "Präsidentenbunker", foe: "Gegnerischer Präsidentenbunker", car: "Staatslimousine" }, en: { who: "President", hide: "Presidential bunker", foe: "Enemy presidential bunker", car: "State limousine" } },
  krasny: { w: "oba", guard: "eli", de: { who: "Ölbaron", hide: "Penthouse", foe: "Gegnerisches Penthouse", car: "Gepanzerter SUV" }, en: { who: "Oil baron", hide: "Penthouse", foe: "Enemy penthouse", car: "Armoured SUV" } },
  freedom: { w: "com", guard: "gue", de: { who: "Comandante", hide: "Rebellenlager", foe: "Gegnerisches Rebellenlager", car: "Alter Schwede" }, en: { who: "Comandante", hide: "Rebel camp", foe: "Enemy rebel camp", car: "Old Swede" } },
};
/** The VIP of a faction; one without its own (the old modes, no faction) gets the Cartel boss. */
export const vipOf = (fac) => VIP[fac] ?? VIP.cartel;
export const vipText = (fac, lang) => vipOf(fac)[lang === "de" ? "de" : "en"];
/** Does this player start with a VIP? */
export const hasVip = (b, p) => b.factions?.[p] === "cartel" || (!!b.alt && !!VIP[b.factions?.[p]]);
/** Every weapon row of a VIP: lists that name the boss by his weapon ask here. */
export const VIP_W = new Set(Object.values(VIP).map((v) => v.w));

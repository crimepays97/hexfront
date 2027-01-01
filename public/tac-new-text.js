// tac-new-text.js - what the player reads about the strikes of tac-new.js, all numbers from the rules. One place for the choice before the match, the card window, the show room and the wiki.
import { DRIVE, MINES, PARA, TAC_NEW } from './tac-new.js';
import { metres } from './metres.js';

const MEN = { ak: PARA.men.filter((k) => k === 'ak').length, snp: PARA.men.filter((k) => k === 'snp').length };
const DESC = {
  de: {
    para: () => `Ein Transportflugzeug bringt ${MEN.ak} Sturmsoldaten und ${MEN.snp} Scharfschützen. Nach ${PARA.delay} s springen sie ab und landen rund 7 s später im Zielgebiet. Der Gegner wird gewarnt. Nicht kurz vor der gegnerischen Basis.`,
    recon: () => `Deckt ${TAC_NEW.recon.life} s lang alles im Umkreis von ${metres(TAC_NEW.recon.r, 'de')} auf, auch hinter Häusern. Steht dort der gegnerische VIP, im Freien oder in einem Haus, markiert ihn ein Ausrufezeichen; nur dann erfährt der Gegner davon.`,
    drive: () => `${DRIVE.n} Uzi-Biker rasen vom Feldrand durch das Gebiet und beschießen alles am Boden. Verheerend gegen leichte Infanterie, schwach gegen gepanzerte Fahrzeuge. Die Biker können abgeschossen werden.`,
    mines: () => `Verteilt ${MINES.n} unsichtbare Sprengminen im Gebiet: nach ${MINES.arm} s scharf, ${MINES.secs / 60} min lang. Gefährlich für Infanterie und leichte Fahrzeuge. Eigene Einheiten und Hubschrauber lösen sie nicht aus.`,
  },
  en: {
    para: () => `A transport plane brings ${MEN.ak} assault soldiers and ${MEN.snp} sniper. They jump after ${PARA.delay} s and land about 7 s later in the target area. The enemy is warned. Not right in front of the enemy base.`,
    recon: () => `Uncovers everything within ${metres(TAC_NEW.recon.r, 'en')} for ${TAC_NEW.recon.life} s, behind houses too. If the enemy VIP is there, outside or in a house, an exclamation mark shows him; only then does the enemy learn of it.`,
    drive: () => `${DRIVE.n} Uzi bikers race in from the edge of the field and rake everything on the ground. Devastating against light infantry, weak against armoured vehicles. The bikers can be shot.`,
    mines: () => `Spreads ${MINES.n} invisible blast mines over the area: armed after ${MINES.arm} s, for ${MINES.secs / 60} min. Dangerous to infantry and light vehicles. Your own units and helicopters do not set them off.`,
  },
};
export const tacNewText = (key, lang) => DESC[lang === 'de' ? 'de' : 'en'][key]?.();
/** The numbers as [label, value]: the first `big` of them are the main ones. */
export function tacNewRows(key, lang) {
  const de = lang === 'de', L = (a, b) => (de ? a : b), m = (v) => metres(v, lang), s = (v) => `${v} s`, x = TAC_NEW[key];
  const area = [L('Radius', 'Radius'), m(x.r)], cool = [L('Abklingzeit', 'Cooldown'), s(x.cool)];
  return {
    para: { big: [[L('Sturmsoldaten', 'Assault soldiers'), MEN.ak], [L('Scharfschützen', 'Snipers'), MEN.snp], [L('Absprung nach', 'Jump after'), s(PARA.delay)]], rest: [area, cool] },
    recon: { big: [area, [L('Dauer', 'Duration'), s(x.life)]], rest: [cool] },
    drive: { big: [[L('Uzi-Biker', 'Uzi bikers'), DRIVE.n], [L('Schaden je Biker', 'Damage per biker'), `${DRIVE.hit * 60 / DRIVE.every}/s`], area], rest: [[L('Leben je Biker', 'Health per biker'), DRIVE.hp], [L('Reichweite der Uzis', 'Range of the Uzis'), m(DRIVE.reach)], cool] },
    mines: { big: [[L('Minen', 'Mines'), MINES.n], [L('Schaden je Mine', 'Damage per mine'), MINES.dmg], area], rest: [[L('Sprengradius', 'Blast radius'), m(MINES.r)], [L('Scharf nach', 'Armed after'), s(MINES.arm)], [L('Dauer', 'Duration'), s(MINES.secs)], cool] },
  }[key];
}

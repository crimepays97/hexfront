// tablet-head.js - Kopf des Tablets: nur noch der Toast #msg (von game.js geschrieben, nach ca. 3 s geleert).
// Runde, Restzeit, Basis-HP, Status mit Lampe liegen seit 12.12.2026 in der Konsole (console.js); statusOf() und die Texte T bleiben hier und werden dort genutzt.
export const T = {
  de: { workers: 'Arbeiter', round: (r) => `R${r}`, lobby: 'wartet auf Mitspieler', placing: 'Gegner platziert …', oppReady: 'Gegner ist bereit', meReady: 'du bist bereit', fight: 'Kampf läuft', wait: 'warte auf Ergebnis', offline: '⚠ Gegner ist offline', spect: 'Zuschauer', won: 'du hast gewonnen', lost: 'du hast verloren', over: 'Spiel vorbei', you: 'Du', foe: 'Gegner' },
  en: { workers: 'Workers', round: (r) => `R${r}`, lobby: 'waiting for opponent', placing: 'Opponent is deploying …', oppReady: 'Opponent is ready', meReady: 'you are ready', fight: 'Battle in progress', wait: 'waiting for result', offline: '⚠ Opponent is offline', spect: 'Spectating', won: 'you won', lost: 'you lost', over: 'Game over', you: 'You', foe: 'Enemy' },
  zh: { workers: '工人', round: (r) => `第${r}回合`, lobby: '等待对手', placing: '对手正在部署……', oppReady: '对手已准备', meReady: '你已准备', fight: '战斗进行中', wait: '等待结果', offline: '⚠ 对手已离线', spect: '观战', won: '你赢了', lost: '你输了', over: '游戏结束', you: '我方', foe: '敌方' },
};

/** Status text and lamp class from the model: wait (blinking amber), rdy (green), off (red). */
export function statusOf(m) {
  const t = T[m.lang] || T.de;
  if (m.off) return { cls: 'off', text: t.offline };
  if (m.spect) return { cls: 'wait', text: t.spect };
  switch (m.ph) {
    case 'lobby': return { cls: 'wait', text: t.lobby };
    case 'dep':
      if (m.ready && m.oppReady) return { cls: 'rdy', text: t.fight };
      if (m.ready) return { cls: 'rdy', text: t.meReady };
      return m.oppReady ? { cls: 'rdy', text: t.oppReady } : { cls: 'wait', text: t.placing };
    case 'bat': return { cls: 'rdy', text: t.fight };
    case 'wait': return { cls: 'wait', text: t.wait };
    case 'over': return { cls: m.won ? 'rdy' : 'off', text: m.won ? t.won : t.lost };
    default: return { cls: 'wait', text: '' };
  }
}

export default {
  id: 'head',
  mount() {
    document.getElementById('thead').innerHTML = '<div id="msg" role="status"></div>';
  },
  update() {}, // round, time, HP, status moved to the console (console.js); only the toast #msg stays here (game.js writes it)
};

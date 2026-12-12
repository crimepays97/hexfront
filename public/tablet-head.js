// tablet-head.js - Kopfzeile des Tablets: Runde, Restzeit (#timer, von game.js geschrieben), Basis-HP beider Seiten
// mit Namen (#top), Status mit Lampe (#opp) und Meldungen als Toast (#msg, von game.js geschrieben und nach ca. 3 s geleert).
const T = {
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
    document.getElementById('thead').innerHTML =
      '<div id="top"><span id="hRnd"></span><span id="timer"></span><span class="hp me" id="hMe"></span><span class="hp foe" id="hFoe"></span></div>' +
      '<div id="opp" class="wait"></div><div id="msg" role="status"></div>';
  },
  update(m) {
    const t = T[m.lang] || T.de;
    const set = (id, text) => { const el = document.getElementById(id); if (el.textContent !== text) el.textContent = text; };
    set('hRnd', t.round(m.rnd));
    const side = (id, team, cls) => {
      const el = document.getElementById(id), name = m.names[team] || (team === m.me ? t.you : t.foe), hp = m.hp[team];
      const wk = m.workers && m.workers[team] ? ` · ${(t.workers || 'W')} ${m.workers[team]}` : ''; // number of workers, the enemy's too
      const text = `${name} ${hp}${wk}`;
      if (el.textContent !== text) el.textContent = text;
      el.style.setProperty('--f', String(Math.max(0, Math.min(1, hp / Math.max(20, m.hp[0], m.hp[1])))));
      el.className = 'hp ' + cls;
    };
    side('hMe', m.me, 'me');
    side('hFoe', 1 - m.me, 'foe');
    const s = statusOf(m), o = document.getElementById('opp');
    o.className = s.cls;
    if (o.textContent !== s.text) o.textContent = s.text;
  },
};

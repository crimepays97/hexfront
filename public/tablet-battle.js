// tablet-battle.js - KAMPF-, WARTEN- und ERGEBNIS-Bildschirm des Tablets samt Rundenband (#bn).
// Ids bleiben wie vorher: #skip #sp #rep #bn #fin #finT #finS #finAgain #finX. Die Logik liegt in game.js.
const T = {
  de: { fight: (r) => `Kampf · Runde ${r}`, replay: 'Wiederholung', units: 'Einheiten', you: 'Du', foe: 'Gegner', time: 'Kampfzeit', tempo: 'Tempo', of: (n) => `${n} von 2`, dbl: 'Doppelte Geschwindigkeit', tempoHint: 'Beide drücken TEMPO am Tisch, dann läuft dieser Kampf doppelt so schnell.', tempoHintFlat: 'Beide drücken die Taste TEMPO unten, dann läuft dieser Kampf doppelt so schnell.', order: 'Eigene Einheit anklicken: Rückzug oder Evakuieren.', replayHint: 'Nur für dich: Tempo ×1 / ×2 / ×4.', wait: 'Kampf vorbei – warte auf das Ergebnis …', over: 'Spiel beendet', show: 'Ergebnis anzeigen', rep: 'Kampf wiederholen' },
  en: { fight: (r) => `Battle · Round ${r}`, replay: 'Replay', units: 'Units', you: 'You', foe: 'Enemy', time: 'Battle time', tempo: 'Speed', of: (n) => `${n} of 2`, dbl: 'Double speed', tempoHint: 'Both press SPEED on the table and this battle runs at double speed.', tempoHintFlat: 'Both press the SPEED key below and this battle runs at double speed.', order: 'Click one of your units: retreat or evacuate.', replayHint: 'Only for you: speed ×1 / ×2 / ×4.', wait: 'Battle over – waiting for the result …', over: 'Game over', show: 'Show result', rep: 'Replay battle' },
  zh: { fight: (r) => `战斗 · 第 ${r} 回合`, replay: '回放', units: '单位', you: '我方', foe: '敌方', time: '战斗时间', tempo: '速度', of: (n) => `${n} / 2`, dbl: '双倍速度', tempoHint: '双方都按下桌上的“速度”键，本场战斗将以双倍速度进行。', tempoHintFlat: '双方都按下下方的“速度”键，本场战斗将以双倍速度进行。', order: '点击己方单位：撤退或弃车。', replayHint: '仅对你自己：速度 ×1 / ×2 / ×4。', wait: '战斗结束——等待结果……', over: '游戏结束', show: '显示结果', rep: '回放战斗' },
};
const $ = (id) => document.getElementById(id);
const setText = (id, text) => { const el = $(id); if (el && el.textContent !== text) el.textContent = text; };

export default {
  id: 'battle',
  mount() {
    const body = $('tbody');
    const add = (html) => { const d = document.createElement('div'); d.innerHTML = html; body.appendChild(d.firstElementChild); };
    add('<div id="scrBattle" class="scr">' +
      '<div class="btitle"><span id="batT"></span><span id="batTime"></span></div>' +
      '<div class="bar"><i id="batBar"></i></div>' +
      '<div class="counts"><span class="me"><b id="cntMeL"></b> <span id="cntMe"></span></span><span class="foe"><b id="cntFoeL"></b> <span id="cntFoe"></span></span></div>' +
      '<div id="tempoBox"><span id="tempoN"></span><span id="tempoOn"></span></div>' +
      '<small id="batHint"></small><small id="batHint2"></small>' +
      '<div class="bact"><button id="skip"></button><button id="sp" hidden></button></div></div>');
    add('<div id="scrWait" class="scr"><div id="waitT"></div></div>');
    add('<div id="scrOver" class="scr"><div id="fin" hidden><div class="box" role="dialog" aria-live="assertive"><div class="ft" id="finT"></div><div class="fs" id="finS"></div><div class="fb"><button id="finAgain"></button><button id="finX"></button></div></div></div>' +
      '<div id="finClosed" hidden><div id="overT"></div><button id="finShow"></button></div></div>');
    add('<div id="bn" aria-live="polite"></div>');
    $('dact').innerHTML = '<button id="rep" hidden></button>';
  },
  update(m) {
    const t = T[m.lang] || T.de;
    setText('batT', m.replay ? `${t.replay} · ${t.fight(m.rnd)}` : t.fight(m.rnd));
    const s = Math.floor(m.bat.t), mm = Math.floor(s / 60);
    setText('batTime', `${t.time} ${mm}:${String(s % 60).padStart(2, '0')}`);
    $('batBar').style.width = Math.min(100, (m.bat.t / m.bat.max) * 100).toFixed(1) + '%';
    setText('cntMeL', `${t.you}`);
    setText('cntFoeL', `${t.foe}`);
    setText('cntMe', `${m.bat.alive[m.me]} ${t.units}`);
    setText('cntFoe', `${m.bat.alive[1 - m.me]} ${t.units}`);
    const box = $('tempoBox');
    box.hidden = m.replay;
    box.className = m.speedOn ? 'on' : '';
    setText('tempoN', `${t.tempo}: ${t.of(m.speedVotes)}`);
    setText('tempoOn', m.speedOn ? t.dbl : '');
    setText('batHint', m.replay ? t.replayHint : m.speedOn ? '' : m.flat ? t.tempoHintFlat : t.tempoHint);
    setText('batHint2', m.replay ? '' : t.order);
    setText('waitT', t.wait);
    setText('overT', t.over);
    setText('finShow', t.show);
    $('finClosed').hidden = !(m.ph === 'over' && m.finClosed);
    setText('rep', t.rep);
  },
};

// Hexfront – two-player client.
// The server (Durable Object) owns supply, rosters, upgrades, rounds and base HP.
// The server also computes every battle; the browsers animate the same deterministic
// simulation (sim.js) from the same seed and report when they are done watching.
import{UNITS,W,H,DT,Q,ART_FA,ART_EL,TANK_G,createBattle,stepBattle,runBattle,survivors}from'./sim.js';

const I18N={
de:{title:'Hexfront – Irak 2003',res:'Forschung',uni:'Einheiten',bld:'Gebäude',set:'Einstellungen',sp:'Tempo',nw:'Neues Spiel',sn:'Ton',on:'an',off:'aus',rv:'Ansicht zurücksetzen',yl:'Drehen (Q)',yr:'Drehen (E)',tu:'Neigung +',td:'Neigung −',tuT:'Neigung erhöhen (R)',tdT:'Neigung verringern (F)',
help:'Einheit wählen → in deine (blaue) Hälfte klicken. Eigene Einheit anklicken (ohne Auswahl) = verkaufen. Sobald ihr beide auf „Bereit“ klickt, startet der Kampf. Neue Einheiten des Gegners siehst du erst im Kampf. Überlebende bleiben für die nächste Runde stehen.<br>Kamera: Mausrad = Zoom · Rechte Maustaste ziehen = Drehen/Neigen (oder Q/E und R/F) · Mitteltaste oder Pfeiltasten = Verschieben.',
round:r=>`Runde ${r}`,myBase:'Deine Basis',enBase:'Gegner-Basis',supply:'Vorrat',lvl:'Stufe',lang:'Sprache',me:'Du',enemy:'Gegner',
start:'Runde 1: Kaufe und platziere Einheiten, dann klicke „Bereit“.',half:'Platziere nur in deiner blauen Hälfte.',near:'Zu nah an der Basis.',field:'Platziere innerhalb des Spielfelds.',fight:'Kampf läuft …',
won:'Du hast gewonnen! 🎉 Klicke „Neues Spiel“ für eine Revanche.',lost:'Du hast verloren. Klicke „Neues Spiel“ für eine Revanche.',overS:'Das Spiel ist vorbei.',win:n=>`Sieg! Gegner-Basis verliert ${n}.`,loss:n=>`Niederlage! Deine Basis verliert ${n}.`,draw:()=>'Unentschieden.',next:(r,i)=>`Runde ${r}: +${i} Vorrat.`,
rdy:'Bereit',unrdy:'Bereit ✓ (zurücknehmen)',inv:'Einladungslink kopieren',copied:'Einladungslink kopiert – schick ihn deinem Mitspieler.',lobby:'Warte auf Mitspieler – schick ihm den Einladungslink.',lobbyS:'wartet auf Mitspieler',oppR:'Gegner ist bereit',oppP:'Gegner platziert …',battleWait:'Kampf vorbei – warte auf das Ergebnis …',spect:'Du schaust nur zu (beide Plätze sind belegt).',disc:'Verbindung getrennt – verbinde neu …',
money:'Nicht genug Vorrat.',overlap:'Dort steht schon eine Einheit.',phase:'Das geht gerade nicht.',isReady:'Du bist bereit – nimm „Bereit“ zurück, um etwas zu ändern.',noUnits:'Platziere zuerst mindestens eine Einheit.',bad:'Ungültige Aktion.',
u:{sol:['Infanterie','Allrounder, günstig'],kol:['Kampfpanzer','Schwere Panzerung, nur Boden'],mor:['Artillerie-Stellung','Statisch, sehr hohe Reichweite, hoher Flächenschaden – trifft fast nur stehende Ziele'],dro:['Hubschrauber','Fliegt, schnell'],flak:['Flugabwehr','Nur Luftziele']}},
en:{title:'Hexfront – Iraq 2003',res:'Research',uni:'Units',bld:'Buildings',set:'Settings',sp:'Speed',nw:'New game',sn:'Sound',on:'on',off:'off',rv:'Reset view',yl:'Rotate (Q)',yr:'Rotate (E)',tu:'Tilt +',td:'Tilt −',tuT:'Increase tilt (R)',tdT:'Decrease tilt (F)',
help:'Select a unit → click in your (blue) half. Click one of your units (with nothing selected) = sell it. The battle starts once you both click “Ready”. You only see the enemy’s new units in battle. Survivors stay for the next round.<br>Camera: mouse wheel = zoom · drag with right mouse button = rotate/tilt (or Q/E and R/F) · middle mouse button or arrow keys = pan.',
round:r=>`Round ${r}`,myBase:'Your base',enBase:'Enemy base',supply:'Supply',lvl:'Level',lang:'Language',me:'You',enemy:'Enemy',
start:'Round 1: Buy and place units, then click “Ready”.',half:'Only place units in your blue half.',near:'Too close to the base.',field:'Place units inside the battlefield.',fight:'Battle in progress …',
won:'You won! 🎉 Click “New game” for a rematch.',lost:'You lost. Click “New game” for a rematch.',overS:'The game is over.',win:n=>`Victory! Enemy base loses ${n}.`,loss:n=>`Defeat! Your base loses ${n}.`,draw:()=>'Draw.',next:(r,i)=>`Round ${r}: +${i} supply.`,
rdy:'Ready',unrdy:'Ready ✓ (undo)',inv:'Copy invite link',copied:'Invite link copied – send it to your opponent.',lobby:'Waiting for an opponent – send them the invite link.',lobbyS:'waiting for opponent',oppR:'Opponent is ready',oppP:'Opponent is deploying …',battleWait:'Battle over – waiting for the result …',spect:'You are spectating (both seats are taken).',disc:'Disconnected – reconnecting …',
money:'Not enough supply.',overlap:'There is already a unit there.',phase:'Not possible right now.',isReady:'You are ready – undo “Ready” to change something.',noUnits:'Place at least one unit first.',bad:'Invalid action.',
u:{sol:['Infantry','All-rounder, cheap'],kol:['Main battle tank','Heavy armor, ground targets only'],mor:['Artillery emplacement','Static, very long range, heavy area damage – hits mostly stationary targets'],dro:['Helicopter','Flies, fast'],flak:['Anti-air gun','Air targets only']}},
zh:{title:'Hexfront – 伊拉克 2003',res:'研究',uni:'单位',bld:'建筑',set:'设置',sp:'速度',nw:'新游戏',sn:'声音',on:'开',off:'关',rv:'重置视角',yl:'旋转 (Q)',yr:'旋转 (E)',tu:'俯角 +',td:'俯角 −',tuT:'增大俯角 (R)',tdT:'减小俯角 (F)',
help:'选择单位 → 点击你的（蓝色）半场进行部署。未选择单位时点击己方单位 = 出售。双方都点击“准备”后开始战斗。敌方新部署的单位要到战斗时才能看到。存活的单位会保留到下一回合。<br>镜头：鼠标滚轮 = 缩放 · 按住右键拖动 = 旋转/俯仰（或 Q/E 和 R/F）· 鼠标中键或方向键 = 平移。',
round:r=>`第 ${r} 回合`,myBase:'我方基地',enBase:'敌方基地',supply:'补给',lvl:'等级',lang:'语言',me:'我方',enemy:'敌方',
start:'第 1 回合：购买并部署单位，然后点击“准备”。',half:'只能在你的蓝色半场部署。',near:'离基地太近。',field:'请在战场范围内部署。',fight:'战斗进行中……',
won:'你赢了！🎉 点击“新游戏”再来一局。',lost:'你输了。点击“新游戏”再来一局。',overS:'游戏结束。',win:n=>`胜利！敌方基地损失 ${n} 点。`,loss:n=>`失败！我方基地损失 ${n} 点。`,draw:()=>'平局。',next:(r,i)=>`第 ${r} 回合：补给 +${i}。`,
rdy:'准备',unrdy:'已准备 ✓（取消）',inv:'复制邀请链接',copied:'邀请链接已复制——发给你的对手吧。',lobby:'等待对手加入——把邀请链接发给他。',lobbyS:'等待对手',oppR:'对手已准备',oppP:'对手正在部署……',battleWait:'战斗结束——等待结果……',spect:'你正在观战（两个席位都已占用）。',disc:'连接已断开——正在重连……',
money:'补给不足。',overlap:'那里已经有单位了。',phase:'现在无法这样做。',isReady:'你已准备——取消“准备”后才能修改。',noUnits:'请先至少部署一个单位。',bad:'无效操作。',
u:{sol:['步兵','全能型，便宜'],kol:['主战坦克','重装甲，只能攻击地面目标'],mor:['炮兵阵地','固定不动，射程极远，范围伤害高——几乎只能命中静止目标'],dro:['直升机','飞行，速度快'],flak:['防空炮','只能攻击空中目标']}}};
Object.assign(I18N.de,{offline:'⚠ Gegner ist offline',skip:'Überspringen',rep:'Kampf wiederholen',find:'Gegner suchen',searching:'Warte auf den nächsten Spieler, der einen Gegner sucht …',name:'Name',full:'Maximale Anzahl an Einheiten erreicht.',touch:'Touch: 1 Finger ziehen = verschieben · 2 Finger = zoomen, drehen, neigen.'});
Object.assign(I18N.en,{offline:'⚠ Opponent is offline',skip:'Skip',rep:'Replay battle',find:'Find opponent',searching:'Waiting for the next player looking for an opponent …',name:'Name',full:'Unit limit reached.',touch:'Touch: drag with 1 finger = pan · 2 fingers = zoom, rotate, tilt.'});
Object.assign(I18N.zh,{offline:'⚠ 对手已离线',skip:'跳过',rep:'回放战斗',find:'寻找对手',searching:'正在等待下一位寻找对手的玩家……',name:'名字',full:'单位数量已达上限。',touch:'触屏：单指拖动 = 平移 · 双指 = 缩放、旋转、俯仰。'});
Object.assign(I18N.de,{bWin:'Sieg',bLoss:'Niederlage',bDraw:'Unentschieden',bFight:'Kampf',bDeploy:'Aufstellung',bFoeHit:n=>`Gegner-Basis verliert ${n}`,bMeHit:n=>`Deine Basis verliert ${n}`,bSup:i=>`+${i} Vorrat`,bWon:'Gewonnen',bLost:'Verloren',bVs:n=>`Gegen ${n}`,bSame:'Gleicher Gegner',bRounds:n=>`${n} Runden`,bAgain:'Nochmal spielen',bClose:'Schließen'});
Object.assign(I18N.en,{bWin:'Victory',bLoss:'Defeat',bDraw:'Draw',bFight:'Battle',bDeploy:'Deployment',bFoeHit:n=>`Enemy base loses ${n}`,bMeHit:n=>`Your base loses ${n}`,bSup:i=>`+${i} supply`,bWon:'You won',bLost:'You lost',bVs:n=>`Against ${n}`,bSame:'Same opponent',bRounds:n=>`${n} rounds`,bAgain:'Play again',bClose:'Close'});
Object.assign(I18N.zh,{bWin:'胜利',bLoss:'失败',bDraw:'平局',bFight:'战斗',bDeploy:'部署',bFoeHit:n=>`敌方基地损失 ${n} 点`,bMeHit:n=>`我方基地损失 ${n} 点`,bSup:i=>`补给 +${i}`,bWon:'你赢了',bLost:'你输了',bVs:n=>`对手：${n}`,bSame:'同一位对手',bRounds:n=>`${n} 回合`,bAgain:'再来一局',bClose:'关闭'});
Object.assign(I18N.de,{undo:'↶ Rückgängig',redo:'↷ Wiederherstellen',full:'Vollbild',helpBtn:'Hilfe',hp:'HP',atk:'Angriff',rate:'Feuerrate',splash:'Flächenschaden',tg:'Ziele',ground:'Boden',air:'Luft',none:'keiner',sell:'Verkaufen'});
Object.assign(I18N.en,{undo:'↶ Undo',redo:'↷ Redo',full:'Fullscreen',helpBtn:'Help',hp:'HP',atk:'Attack',rate:'Fire rate',splash:'Splash damage',tg:'Targets',ground:'ground',air:'air',none:'none',sell:'Sell'});
Object.assign(I18N.zh,{undo:'↶ 撤销',redo:'↷ 重做',full:'全屏',helpBtn:'帮助',hp:'生命',atk:'攻击',rate:'射速',splash:'范围伤害',tg:'目标',ground:'地面',air:'空中',none:'无',sell:'出售'});
I18N.de.help='Einheit wählen → in deine (blaue) Hälfte klicken. Eine Einheit anklicken zeigt ihre Werte, dort kannst du eigene auch verkaufen. Strg+Z / Strg+Y = rückgängig / wiederherstellen. Sobald ihr beide auf „Bereit“ klickt, startet der Kampf. Neue Einheiten des Gegners siehst du erst im Kampf. Überlebende bleiben stehen.<br>Kamera: Mausrad = Zoom · Rechte Maustaste ziehen = Drehen/Neigen (oder Q/E und R/F) · Mitteltaste oder Pfeiltasten = Verschieben.';
I18N.en.help='Select a unit → click in your (blue) half. Click any unit to see its stats; you can sell your own there. Ctrl+Z / Ctrl+Y = undo / redo. The battle starts once you both click “Ready”. You only see the enemy’s new units in battle. Survivors stay.<br>Camera: mouse wheel = zoom · drag with right mouse button = rotate/tilt (or Q/E and R/F) · middle mouse button or arrow keys = pan.';
I18N.zh.help='选择单位 → 点击你的（蓝色）半场进行部署。点击任意单位查看属性，己方单位可在此出售。Ctrl+Z / Ctrl+Y = 撤销 / 重做。双方都点击“准备”后开始战斗。敌方新部署的单位要到战斗时才能看到。存活的单位会保留。<br>镜头：鼠标滚轮 = 缩放 · 按住右键拖动 = 旋转/俯仰（或 Q/E 和 R/F）· 鼠标中键或方向键 = 平移。';
const LANGS=[['de','Deutsch'],['en','English'],['zh','中文（普通话）']];
let LANG=(()=>{try{const v=localStorage.getItem('wf_lang');if(I18N[v])return v}catch(e){}const n=(navigator.language||'').toLowerCase();return n.startsWith('de')?'de':n.startsWith('zh')?'zh':'en'})();
const tr=k=>I18N[LANG][k],un=k=>I18N[LANG].u[k][0],ud=k=>I18N[LANG].u[k][1];
const $=id=>document.getElementById(id);
let MK=null;
function msgK(){if(!MK)return '';const L=I18N[LANG];if(MK[0]==='next')return L[MK[1]](MK[2])+' '+L.next(MK[3],MK[4]);const v=L[MK[0]];return typeof v==='string'?v:L.bad}
function applyLang(){document.documentElement.lang=LANG==='zh'?'zh-CN':LANG;document.title=tr('title');$('ttl').textContent=tr('title');
$('bRes').textContent=tr('res');$('bUni').textContent=tr('uni');$('bBld').textContent=tr('bld');$('bSet').textContent=tr('set');$('nw').textContent=tr('nw');$('rv').textContent=tr('rv');$('inv').textContent=tr('inv');
$('yl').title=tr('yl');$('yr').title=tr('yr');$('tu').textContent=tr('tu');$('td').textContent=tr('td');$('tu').title=tr('tuT');$('td').title=tr('tdT');$('help').innerHTML=tr('help')+'<br>'+tr('touch');
for(const k of ['skip','rep','find','undo','redo','full','helpBtn'])$(k).textContent=tr(k);$('nmL').textContent=tr('name');
$('sn').textContent=tr('sn')+': '+(MUTE?tr('off'):tr('on'));$('msg').textContent=msgK();ui()}
function setLang(l){if(!I18N[l])return;LANG=l;try{localStorage.setItem('wf_lang',l)}catch(e){}applyLang()}
function msg(...a){MK=a;$('msg').textContent=msgK()}

// ---------- banners between and before the rounds ----------
// Short bands slide over the field (queued, never blocking input); the game-over screen stays until closed.
const BLOG=[];let BQ=[],BON=false,FINX=false;
function banner(id,cls,title,sub,ms,small){BQ.push({cls,title,sub,ms:ms||1500,small});if(BQ.length>4)BQ.shift();BLOG.push(id);if(!BON)nextBanner()}
function nextBanner(){const b=BQ.shift(),el=$('bn');if(!b){BON=false;el.textContent='';return}BON=true;
el.innerHTML=`<div class="band ${b.cls}${b.small?' small':''}" style="--d:${b.ms}ms"><div class="bt">${esc(b.title)}</div><div class="bs">${esc(b.sub||'')}</div></div>`;setTimeout(nextBanner,b.ms)}
function roundBanners(v){const w=v.last.win;
if(SEAT!==null){if(w===null)banner('draw','',tr('bDraw'),'',1500);else if(w===ME)banner('win','win',tr('bWin'),tr('bFoeHit')(v.last.n),1700);else banner('loss','loss',tr('bLoss'),tr('bMeHit')(v.last.n),1700)}
banner('round','',tr('round')(v.rnd),tr('bSup')(v.last.inc),1500)}
function finUi(){const on=SEAT!==null&&S.ph==='over'&&!FINX,el=$('fin');el.hidden=!on;if(!on)return;
const won=!!SV&&SV.winner===ME,o=nameOf(OPP());el.firstElementChild.className='box '+(won?'win':'loss');
$('finT').textContent=tr(won?'bWon':'bLost');$('finS').textContent=(o?tr('bVs')(o):tr('bSame'))+' · '+tr('bRounds')(Math.max(1,S.rnd-1));
$('finAgain').textContent=tr('bAgain');$('finX').textContent=tr('bClose')}
const cv=$('cv'),cx=cv.getContext('2d');
const U=UNITS;
const KEYS=Object.keys(U);
const baseLv=()=>Object.fromEntries(KEYS.map(k=>[k,1]));

// ---------- multiplayer state ----------
let SEAT=null,ME=0,SV=null,WS=null,GAME=null,B=null,BRND=0,BDONE=0,REPLAY=false,SHOWN=null,LASTPH=null,PN=null,TEND=null;
const OPP=()=>1-ME;
let S={hp:[20,20],sup:0,rnd:1,lv:[baseLv(),baseLv()],ros:[[],[]],ready:[false,false],ph:'lobby',sel:null,info:null,bat:[],fx:[],sh:[],bu:[],spd:1,mx:-1,my:-1};
const upC=k=>120*S.lv[ME][k];
const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const nameOf=t=>(SV&&SV.names&&SV.names[t])||'';

async function boot(){let id=location.hash.slice(1).toLowerCase();
if(!/^[a-z0-9]{6,32}$/.test(id)){const r=await fetch('/api/games',{method:'POST'});id=(await r.json()).id;history.replaceState(null,'','#'+id)}
GAME=id;connect()}
function connect(){const proto=location.protocol==='https:'?'wss':'ws';WS=new WebSocket(`${proto}://${location.host}/api/games/${GAME}/ws`);
WS.onopen=()=>WS.send(JSON.stringify({type:'join',name:store.get('wf_name')||'',token:store.get('wf_token:'+GAME)||undefined}));
WS.onmessage=e=>{const m=JSON.parse(e.data);
if(m.type==='joined'){if(m.token)store.set('wf_token:'+GAME,m.token);const first=SEAT===null&&LASTPH===null;SEAT=m.seat;ME=SEAT===null?0:SEAT;if(first){YW=YT=baseYaw()}ST.length=0;mkbase();mkzn();if(MK&&MK[0]==='disc'){MK=null;$('msg').textContent='';LASTPH=null}}
else if(m.type==='state')applyView(m.state);
else if(m.type==='error')msg(m.code)};
WS.onclose=()=>{msg('disc');setTimeout(connect,2000)}}
function send(m){if(WS&&WS.readyState===1)WS.send(JSON.stringify(m))}
function act(action){send({type:'action',action})}
const baseYaw=()=>.4+(ME?Math.PI:0);
addEventListener('hashchange',()=>location.reload());

function applyView(v){SV=v;if(v.phase!=='over')FINX=false;if(v.phase==='over'||v.phase==='lobby')SHOWN=null;TEND=v.timeLeft===null||v.phase!=='dep'?null:performance.now()+v.timeLeft;
if(S.ph==='bat'){if(!(REPLAY&&v.phase==='bat')){ui();return} // finish the running battle first, then apply
 endBattleView()} // a new battle interrupts the replay
if(v.phase==='bat'&&v.rnd!==BDONE){S.hp=v.hp;startBattle(v);LASTPH='bat';ui();return}
S.rnd=v.rnd;S.hp=v.hp;S.sup=v.sup??0;S.ready=v.ready;S.lv=[v.lv[0]||baseLv(),v.lv[1]||baseLv()];
if(v.phase==='bat'){S.ph='wait';LASTPH='bat';ui();return} // our battle is done, waiting for the server
S.ros=v.ros;S.ph=v.phase;
if(S.sel&&S.sup<U[S.sel].c)S.sel=null;
if(v.phase!==LASTPH||(v.phase==='dep'&&v.last&&v.last.rnd!==SHOWN)){
 if(v.phase==='lobby')msg(SEAT===null?'spect':'lobby');
 else if(v.phase==='over')msg(SEAT===null?'overS':v.winner===ME?'won':'lost');
 else if(v.phase==='dep'){if(v.last&&v.last.rnd===v.rnd-1&&v.last.rnd!==SHOWN){SHOWN=v.last.rnd;const w=v.last.win;msg('next',w===null?'draw':w===ME?'win':'loss',v.last.n,v.rnd,v.last.inc);roundBanners(v)}else{msg(SEAT===null?'spect':'start');if(v.rnd===1)banner('round1','',tr('round')(1),tr('bDeploy'),1500)}}}
LASTPH=v.phase;ui()}

function startBattle(v){BRND=v.rnd;S.rnd=v.rnd;S.ros=v.ros;S.lv=[v.lv[0]||baseLv(),v.lv[1]||baseLv()];S.sel=null;S.fx=[];PN=null;
B=createBattle(v.ros,S.lv,v.seed);S.bat=B.units;S.sh=B.shells;S.bu=B.bullets;S.ph='bat';ACC=0;CLOCK=performance.now();if(!REPLAY){msg('fight');banner('fight','',tr('bFight'),tr('round')(v.rnd),1100,true)}}

function endBattleView(){WR=[];CR=[];CP.length=0;PT=[];B=null;S.bu=[];S.bat=[];S.fx=[];S.sh=[];REPLAY=false;S.ph='wait'}

function finishBattle(){if(REPLAY){endBattleView();if(SV){LASTPH=SV.phase;applyView(SV)}return}
const alive=survivors(B);
if(SEAT!==null)act({type:'done',rnd:BRND});
S.ros=S.ros.map((r,t)=>r.filter(u=>alive[t].includes(u.id)));
endBattleView();BDONE=BRND;msg('battleWait');
if(SV)applyView(SV);ui()}

function replay(){const r=SV&&SV.replay;if(!r||(S.ph!=='dep'&&S.ph!=='over'))return;REPLAY=true;startBattle(r);ui()}
function skip(){if(S.ph!=='bat')return;runBattle(B);finishBattle()}

// Turns the simulation's events into sound, particles and wrecks.
function effect(e){const u=e.u;
if(e.k==='fire')sfx(u.t,u.x,u.y);
else if(e.k==='mortar'){PT.push({x:e.x,y:e.y,vx:0,vy:0,l:.22,m:.22,s:13,k:1});for(let i=0;i<10;i++)PT.push({x:e.x,y:e.y,vx:Math.cos(u.ta)*(30+Math.random()*50)+(Math.random()-.5)*30,vy:Math.sin(u.ta)*(30+Math.random()*50)+(Math.random()-.5)*30,l:1.4,m:1.4,s:7,k:0});SHK=Math.min(14,SHK+2);sfx('whi',e.x1,e.y1,e.T)}
else if(e.k==='muzzle')S.fx.push({x:e.x,y:e.y,x2:e.x,y2:e.y,l:e.big?.1:.06,c:e.team});
else if(e.k==='zap')S.fx.push({x:e.x,y:e.y,x2:e.x2,y2:e.y2,l:.1,c:e.team});
else if(e.k==='death'){if(u.t==='sol'){CP.push(mkCp(u));sfx('die',u.x,u.y)}else{WR.push({x:u.x,y:u.y});sfx('boom',u.x,u.y,u.t==='kol'?1.3:u.t==='dro'?.85:1)}}
else if(e.k==='impact'){sfx('imp',e.x,e.y);SHK=Math.min(14,SHK+8);CR.push({x:e.x,y:e.y,r:12+Math.random()*5});if(CR.length>60)CR.shift();S.fx.push({x:e.x,y:e.y,sp:U.mor.sp,l:.3});S.fx.push({x:e.x,y:e.y,spl:U.mor.spl,l:.6,m:.6})}
else if(e.k==='ground')explode(e.x,e.y);
else if(e.k==='hit'){if(e.big)explode(e.x,e.y);else S.fx.push({x:e.x,y:e.y,x2:e.x,y2:e.y,l:.05,c:e.team})}}
function explode(x,y){sfx('tex',x,y);SHK=Math.min(14,SHK+3);CR.push({x,y,r:8+Math.random()*3});if(CR.length>60)CR.shift();S.fx.push({x,y,sp:50,l:.45});
for(let i=0;i<8;i++)PT.push({x:x+(Math.random()-.5)*30,y:y+(Math.random()-.5)*20,vx:(Math.random()-.5)*30,vy:-14-Math.random()*22,l:2.4,m:2.4,s:12,k:0});for(let i=0;i<14;i++)PT.push({x,y,vx:(Math.random()-.5)*170,vy:(Math.random()-.5)*170-30,l:1,m:1,s:30,k:1})}

function step(quiet){const ev=[];stepBattle(B,ev);S.sh=B.shells;S.bu=B.bullets;
if(!quiet)ev.forEach(effect);else for(const e of ev)if(e.k==='death'){if(e.u.t==='sol')CP.push(mkCp(e.u));else WR.push({x:e.u.x,y:e.u.y})}
S.fx.forEach(f=>f.l-=DT);S.fx=S.fx.filter(f=>f.l>0);
if(B.over)finishBattle()}

// The battle follows the wall clock, so it catches up after the tab was in the background.
let CLOCK=performance.now(),ACC=0;
function advance(){const now=performance.now(),el=(now-CLOCK)/1000;CLOCK=now;if(S.ph!=='bat'){ACC=0;return}
ACC+=el*S.spd;while(ACC>=DT&&S.ph==='bat'){ACC-=DT;step(ACC>.5)}}

function ownHalf(x){return ME===0?x>=28&&x<=W/2-20:x>=W/2+20&&x<=W-28}
function placeErr(x,y){if(ME===0){if(x>W/2-20)return 'half';if(x<28)return 'near'}else{if(x<W/2+20)return 'half';if(x>W-28)return 'near'}if(y<8||y>H-8)return 'field';return null}

// ---------- UI ----------
function ui(){const dep=S.ph==='dep'&&SEAT!==null&&!S.ready[ME];
const off=SEAT!==null&&S.ph!=='lobby'&&SV&&SV.online&&!SV.online[OPP()];
const opp=off?tr('offline'):S.ph==='lobby'?tr('lobbyS'):S.ph==='dep'?(S.ready[OPP()]?tr('oppR'):tr('oppP')):'';
const who=t=>nameOf(t)?` (${esc(nameOf(t))})`:'';
$('top').innerHTML=`<span>${tr('round')(S.rnd)}</span><span style="color:#3b82f6">${tr('myBase')}${who(ME)}: ${S.hp[ME]}</span><span style="color:#ef4444">${tr('enBase')}${who(OPP())}: ${S.hp[OPP()]}</span>${SEAT===null?'':`<span>${tr('supply')}: ${S.sup}</span>`}<span id="timer"></span><span id="opp" class="${off?'off':''}">${opp}</span>`;
timer();
const sh=$('shop');sh.className=PN?'open':'';
sh.innerHTML=!PN?'':PN==='set'?`<div class="ph">${tr('set')}</div><small>${tr('lang')}</small>`+LANGS.map(([c,nm])=>`<div class="card"><button data-l="${c}" class="${LANG===c?'sel':''}"><span class="nm">${nm}</span><span class="pr">${c.toUpperCase()}</span></button></div>`).join(''):`<div class="ph">${tr(PN)}</div>`+(PN==='res'?KEYS:KEYS.filter(k=>!!U[k].bld===(PN==='bld'))).map(k=>{const u=U[k],b=`<button data-b="${k}" class="${S.sel===k?'sel':''}" ${dep&&S.sup>=u.c?'':'disabled'}><span class="nm">${un(k)}</span><span class="pr">${u.c}</span></button>`,g=`<button data-u="${k}" ${dep&&S.sup>=upC(k)?'':'disabled'}><span class="nm">${un(k)}<br><span style="font-weight:400;font-size:12px">${tr('lvl')} ${S.lv[ME][k]} → ${S.lv[ME][k]+1}</span></span><span class="pr">${upC(k)}</span></button>`;return `<div class="card">${PN==='res'?g:b}<small>${ud(k)}</small></div>`}).join('');
for(const [b,p] of [['bUni','uni'],['bRes','res'],['bBld','bld'],['bSet','set']])$(b).classList.toggle('on',PN===p);
const go=$('go');go.textContent=S.ready[ME]&&S.ph==='dep'?tr('unrdy'):tr('rdy');go.disabled=SEAT===null||S.ph!=='dep'||(!S.ready[ME]&&!S.ros[ME].length);
$('nw').disabled=SEAT===null||S.ph!=='over';$('sp').textContent=tr('sp')+' ×'+S.spd;
const can=S.ph==='dep'&&SEAT!==null&&!S.ready[ME];$('undo').disabled=!(can&&SV&&SV.canUndo);$('redo').disabled=!(can&&SV&&SV.canRedo);info();
$('skip').hidden=S.ph!=='bat';$('rep').hidden=!((S.ph==='dep'||S.ph==='over')&&SV&&SV.replay);
$('find').hidden=!(S.ph==='lobby'||S.ph==='over'||SEAT===null);finUi()}
function timer(){const el=$('timer');if(!el)return;const s=TEND===null||S.ph!=='dep'?null:Math.max(0,Math.ceil((TEND-performance.now())/1000));el.textContent=s===null?'':'⏱ '+s+' s'}
$('shop').onclick=e=>{const b=e.target.closest('button');if(b&&b.dataset.l)return setLang(b.dataset.l);if(!b||S.ph!=='dep')return;
if(b.dataset.b){S.sel=S.sel===b.dataset.b?null:b.dataset.b;if(S.sel)PN=null}
if(b.dataset.u)act({type:'upgrade',t:b.dataset.u});ui()};
cv.onmousemove=e=>{[S.mx,S.my]=pos(e)};
const units=()=>S.ph==='bat'?S.bat.filter(u=>!u.dead):[...S.ros[0],...S.ros[1]];
function unitAt(e){const r=cv.getBoundingClientRect(),sx=(e.clientX-r.left-PX)/ZM,sy=(e.clientY-r.top-PY)/ZM;let best=null,bd=1;
for(const u of units())for(const z of U[u.t].air?[32,0]:[7]){ // aircraft: body or shadow
const p=P(u.x,u.y,z),d=Math.hypot(p[0]-sx,p[1]-sy)/Math.max(12/ZM,(U[u.t].rad+5)*SC);if(d<bd){bd=d;best=u}}return best}
// A click or tap on the battlefield: show a unit's stats, or place the selected unit.
function tap(e){const u=unitAt(e);if(u){S.info=u.id;return info()}
S.info=null;info();
if(!S.sel||S.ph!=='dep'||SEAT===null||S.ready[ME])return;const[x,y]=pos(e),er=placeErr(x,y);if(er)return msg(er);if(S.sup<U[S.sel].c)return msg('money');if(S.ros[ME].some(r=>Math.hypot(r.x-x,r.y-y)<18))return;act({type:'place',t:S.sel,x:Math.round(x),y:Math.round(y)})}
cv.onclick=e=>{if(performance.now()>=NOCLICK)tap(e)};
const num=v=>v.toLocaleString(LANG,{maximumFractionDigits:2});
function info(){const el=$('info'),u=S.info===null?null:units().find(u=>u.id===S.info);if(!u){S.info=null;el.hidden=true;return}
const d=U[u.t],own=SEAT!==null&&u.team===ME;
// The enemy's research stays secret until a battle: show what the last one revealed.
const lv=S.ph==='bat'||own?S.lv:(SV&&SV.replay&&SV.replay.lv)||null,l=lv?lv[u.team][u.t]:1,f=1+.35*(l-1);
const rows=[[tr('hp'),S.ph==='bat'?num(Math.ceil(Math.max(0,u.hp)))+' / '+num(Math.round(u.mh)):num(Math.round(d.hp*f))],[tr('atk'),num(d.d*f)],[tr('rate'),num(1/d.cd)+' /s'],
[tr('splash'),d.sp?`${d.sp} (100 %) · ${d.spl} (${d.splF*100} %)`:tr('none')],[tr('tg'),d.aa?tr('air'):d.noAir?tr('ground'):tr('ground')+' + '+tr('air')]];
const sell=own&&S.ph==='dep'&&!S.ready[ME];
const html=`<b>${un(u.t)}</b> <span>${tr('lvl')} ${l}</span><table>${rows.map(([a,b])=>`<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table>`+(sell?`<button data-sell="${u.id}">${tr('sell')} (+${d.c})</button>`:'');
if(el.dataset.html!==html){el.innerHTML=html;el.dataset.html=html}el.hidden=false;place(el,u)}
function place(el,u){const p=P(u.x,u.y,U[u.t].air?44:22),x=p[0]*ZM+PX,y=p[1]*ZM+PY,w=el.offsetWidth,h=el.offsetHeight;
el.style.left=Math.max(4,Math.min(CW-w-4,x-w/2))+'px';el.style.top=Math.max(4,Math.min(CH-h-4,y-h-10))+'px'}
$('info').onclick=e=>{const b=e.target.closest('button');if(b){act({type:'sell',id:+b.dataset.sell});S.info=null;info()}};
function ring(x,y,r,col){cx.strokeStyle=col;cx.lineWidth=1.5;cx.setLineDash([8,6]);cx.beginPath();for(let i=0;i<=72;i++){const a=i*Math.PI/36,p=P(x+Math.cos(a)*r,y+Math.sin(a)*r);i?cx.lineTo(p[0],p[1]):cx.moveTo(p[0],p[1])}cx.stroke();cx.setLineDash([])}
$('undo').onclick=()=>act({type:'undo'});
$('redo').onclick=()=>act({type:'redo'});
$('full').hidden=!document.fullscreenEnabled;
$('full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>{})};
$('helpBtn').onclick=()=>{$('help').hidden=!$('help').hidden};
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;const k=e.key.toLowerCase();if(k==='escape'){S.info=null;info();return}
if(!(e.ctrlKey||e.metaKey)||S.ph!=='dep')return;if(k==='z'&&!e.shiftKey)act({type:'undo'});else if(k==='y'||k==='z')act({type:'redo'});else return;e.preventDefault()});
$('go').onclick=()=>{if(S.ph==='dep'){S.sel=null;act({type:'ready',on:!S.ready[ME]})}};
$('nw').onclick=()=>{if(S.ph==='over')act({type:'restart'})};
$('finAgain').onclick=()=>{if(S.ph==='over')act({type:'restart'})};
$('finX').onclick=()=>{FINX=true;ui()};
$('inv').onclick=()=>{const url=location.href;const fb=()=>window.prompt(tr('inv'),url);if(navigator.clipboard)navigator.clipboard.writeText(url).then(()=>msg('copied'),fb);else fb()};
$('sp').onclick=()=>{S.spd=S.spd===1?2:S.spd===2?4:1;ui()};
$('skip').onclick=()=>{skip();ui()};
$('rep').onclick=replay;
$('find').onclick=async()=>{try{const own=S.ph==='lobby'&&SEAT!==null?'?own='+GAME:'';const r=await fetch('/api/match'+own,{method:'POST'});const{id}=await r.json();if(id===GAME)msg('searching');else location.hash=id}catch(e){msg('disc')}};
$('nm').value=store.get('wf_name')||'';
$('nm').onchange=()=>{const n=$('nm').value.trim().slice(0,24);store.set('wf_name',n);if(SEAT!==null)send({type:'name',name:n})};

// ---------- rendering ----------
let WR=[],CR=[],SHK=0,BG,NOCLICK=0;
let PT=[],VG;function vg(){VG=document.createElement('canvas');VG.width=W;VG.height=H;const c=VG.getContext('2d');const g=c.createRadialGradient(W/2,H/2,H*.35,W/2,H/2,W*.62);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.15)');c.fillStyle=g;c.fillRect(0,0,W,H)}
function postFx(){cx.save();cx.setTransform(ZM*RS,0,0,ZM*RS,PX*RS,PY*RS);cx.transform(...GT(-10));if(S.ph==='bat'){for(const w of WR)if(Math.random()<.12)PT.push({x:w.x+(Math.random()-.5)*6,y:w.y,vx:6+(Math.random()-.5)*8,vy:-14-Math.random()*10,l:2.2,m:2.2,s:4,k:0});
for(const f of S.fx){if(f.sp){if(!f.p){f.p=1;const hv=f.sp>=U.mor.sp;for(let i=0;i<(hv?18:8);i++)PT.push({x:f.x,y:f.y,vx:(Math.random()-.5)*(hv?190:100),vy:(Math.random()-.5)*(hv?190:100),l:.9,m:.9,s:hv?9:6,k:1});for(let i=0;i<(hv?10:4);i++)PT.push({x:f.x+(Math.random()-.5)*(hv?30:0),y:f.y+(Math.random()-.5)*(hv?30:0),vx:(Math.random()-.5)*30,vy:-10-Math.random()*20,l:hv?3:2,m:hv?3:2,s:hv?12:7,k:0})}
const q=cx.createRadialGradient(f.x,f.y,0,f.x,f.y,f.sp*.8);q.addColorStop(0,'rgba(255,200,90,'+f.l/.3+')');q.addColorStop(1,'rgba(255,90,20,0)');cx.fillStyle=q;cx.beginPath();cx.arc(f.x,f.y,f.sp*.8,0,7);cx.fill()}
else if(f.spl){const a=Math.max(0,f.l/f.m),e=1-a*a,R0=U.mor.sp,R=R0+(f.spl-R0)*e;if(!f.p){f.p=1;for(let i=0;i<28;i++){const an=i/28*6.283+Math.random()*.2,v=(f.spl-R0)/.7*(.85+Math.random()*.3);PT.push({x:f.x+Math.cos(an)*R0,y:f.y+Math.sin(an)*R0,vx:Math.cos(an)*v,vy:Math.sin(an)*v,l:.7,m:.7,s:7,k:0,c:'205,170,115'})}}const g=cx.createRadialGradient(f.x,f.y,R0,f.x,f.y,R);g.addColorStop(0,'rgba(255,170,80,0)');g.addColorStop(.8,'rgba(255,140,50,'+.35*a+')');g.addColorStop(1,'rgba(255,120,40,0)');cx.fillStyle=g;cx.beginPath();cx.arc(f.x,f.y,R,0,7);cx.fill();cx.strokeStyle='rgba(60,30,10,'+.5*a+')';cx.lineWidth=9;cx.beginPath();cx.arc(f.x,f.y,R,0,7);cx.stroke();cx.strokeStyle='rgba(255,235,190,'+a+')';cx.lineWidth=4;cx.beginPath();cx.arc(f.x,f.y,R,0,7);cx.stroke();cx.setLineDash([10,8]);cx.strokeStyle='rgba(255,120,40,'+.7*a+')';cx.lineWidth=2.5;cx.beginPath();cx.arc(f.x,f.y,f.spl,0,7);cx.stroke();cx.setLineDash([])}else if(f.x2!==undefined){cx.save();cx.globalCompositeOperation='lighter';cx.strokeStyle=f.c!==ME?'rgba(255,120,80,.5)':'rgba(120,180,255,.5)';cx.lineWidth=4;cx.beginPath();cx.moveTo(f.x,f.y);cx.lineTo(f.x2,f.y2);cx.stroke();cx.fillStyle='rgba(255,220,140,.85)';cx.beginPath();cx.arc(f.x,f.y,1+5*f.l/.1,0,7);cx.fill();cx.restore()}}}
for(const p of PT){p.l-=1/60;p.x+=p.vx/60;p.y+=p.vy/60;if(p.k)p.vx*=.93,p.vy*=.93;const t=p.l/p.m;cx.save();if(p.k){cx.globalCompositeOperation='lighter';cx.fillStyle='rgba(255,140,40,'+t*.8+')'}else cx.fillStyle=p.c?'rgba('+p.c+','+t*.45+')':'rgba(15,15,15,'+t*.35+')';cx.beginPath();cx.arc(p.x,p.y,Math.max(0,p.s*(p.k?t:1+(1-t)*2.5)),0,7);cx.fill();cx.restore()}
PT=PT.filter(p=>p.l>0).slice(-400);cx.restore();cx.setTransform(RS,0,0,RS,0,0);cx.drawImage(VG,0,0,CW,CH)}
const ZMIN=.7,ZMAX=6,RS=.55;let ZM=1,PX=0,PY=0,CW=1050,CH=600;
let SC=.54,YW=.4,TL=Math.asin(.5),YT=YW,TT=TL;const P=(x,y,z=0)=>{const dx=x-W/2,dy=y-H/2,c=Math.cos(YW),s=Math.sin(YW);return[CW/2+(dx*c-dy*s)*SC,CH/2+(dx*s+dy*c)*SC*Math.sin(TL)-z*SC*Math.cos(TL)*1.08]};
function hexc(h,f){const n=parseInt(h.slice(1),16);return 'rgb('+[n>>16&255,n>>8&255,n&255].map(v=>Math.min(255,v*f)|0).join(',')+')'}
function pos(e){const r=cv.getBoundingClientRect(),sx=((e.clientX-r.left)*CW/r.width-PX)/ZM-CW/2,sy=((e.clientY-r.top)*CH/r.height-PY)/ZM-CH/2,rx=sx/SC,ry=sy/(SC*Math.sin(TL)),c=Math.cos(YW),s=Math.sin(YW);return[rx*c+ry*s+W/2,-rx*s+ry*c+H/2]}
function bx(u,lx,ly,L,Wd,z,h,col,da){const c=Math.cos(u.ang),s=Math.sin(u.ang),X=u.x+(lx*c-ly*s)*Q,Y=u.y+(lx*s+ly*c)*Q,ca=Math.cos(u.ang+(da||0)),sa=Math.sin(u.ang+(da||0)),hl=L*Q/2,hw=Wd*Q/2,z0=z*Q,z1=(z+h)*Q;
const pt=[[-hl,-hw],[hl,-hw],[hl,hw],[-hl,hw]].map(q=>[X+q[0]*ca-q[1]*sa,Y+q[0]*sa+q[1]*ca]);cx.lineWidth=.6;cx.strokeStyle='rgba(0,0,0,.2)';
for(let i=0;i<4;i++){const p=pt[i],q=pt[(i+1)%4],ex=q[0]-p[0],ey=q[1]-p[1],n=Math.hypot(ex,ey)||1,nx=ey/n,ny=-ex/n;if(nx*Math.sin(YW)+ny*Math.cos(YW)<.05)continue;
cx.fillStyle=hexc(col,.65-.28*(nx*Math.cos(YW)-ny*Math.sin(YW)));cx.beginPath();cx.moveTo(...P(p[0],p[1],z0));cx.lineTo(...P(q[0],q[1],z0));cx.lineTo(...P(q[0],q[1],z1));cx.lineTo(...P(p[0],p[1],z1));cx.closePath();cx.fill();cx.stroke()}
cx.fillStyle=hexc(col,1.12);cx.beginPath();pt.forEach((p,i)=>{const s2=P(p[0],p[1],z1);i?cx.lineTo(s2[0],s2[1]):cx.moveTo(s2[0],s2[1])});cx.closePath();cx.fill();cx.stroke()}
function drawUnit(u){const k=u.t,r=U[k].rad,en=u.team!==ME;u.ang=u.a!==undefined?u.a:(u.team===1?Math.PI:0);const T=en?'#93483d':'#4f6f96',D=en?'#6a2f28':'#34506f',G='#2a2822',M='#161616',TK='#2b2a26',t=performance.now();
if(k==='sol'){bx(u,-3,0,3,7,1,5,G);bx(u,0,0,5,9,0,7,D);bx(u,0,0,4.5,4.5,7,3,'#4a4f30');bx(u,6,2.5,10,1.6,4,1.6,M)}
else if(k==='kol'){bx(u,0,-(r-3),2*r+8,6,0,5,TK);bx(u,0,r-3,2*r+8,6,0,5,TK);bx(u,0,0,2*r+6,2*r-8,2,5,D);bx(u,-1,0,r*1.3,r,7,4.5,T);bx(u,r*.65+(r+12)/2,0,r+12,3,8.5,2.6,M);bx(u,-r*.3,-r*.25,3,3,11.5,1.5,G)}
else if(k==='mor'){bx(u,0,0,2*r+22,2*r+22,0,2,'#7d776a');bx(u,0,0,2*r+4,2*r+4,2,3,'#8d8a7c');for(let i=0;i<14;i++){const an=i*Math.PI/7;bx(u,Math.cos(an)*(r+8),Math.sin(an)*(r+8),5,7.5,2,5.5,i%2?'#a39373':'#958668',an)}bx(u,-r-4,r*.6,6,6,2,5,'#4d5b40');bx(u,-r-4,r*.6+7,6,6,2,5,'#4d5b40');const ha=u.ang,tu={x:u.x-Math.cos(ha)*Q,y:u.y-Math.sin(ha)*Q,ang:u.ta!==undefined?u.ta:ha},Lb=r+16,rc=(u.rc||0)*3,b0=r*.5+1;
bx(tu,0,0,r*1.3,r*1.2,6,5,T);bx(tu,b0-1,0,6,7,9,3,G);
const ec=Math.cos(ART_EL),es=Math.sin(ART_EL);for(let i=0;i<8;i++){const o=(i+.5)*Lb/8-rc;bx(tu,b0+o*ec,0,Lb/8*ec+3.5,4,8+o*es-Lb/16*es,Lb/8*es+1,M)}
bx(tu,b0+(Lb-rc)*ec,0,5,6,8+(Lb-rc)*es-2,4,'#0a0a0a')}
else if(k==='dro'){const Z=26;bx(u,-(r+12),0,16,2.8,Z+3,2.6,D);bx(u,-(r+19),0,2,1.6,Z+3,7,D);bx(u,0,0,5,2*r+10,Z+1,2,M);bx(u,0,0,2*r+10,r*1.2,Z,7,T);bx(u,r*.7,0,r*.8,r*.9,Z+1,5,'#1c2a34');bx(u,0,0,2,2,Z+7,3,M);
const zc=(Z+10)*Q,R=(r+15)*Q;cx.fillStyle='rgba(20,20,20,.12)';cx.beginPath();for(let i=0;i<=20;i++){const an=i*Math.PI/10,p=P(u.x+Math.cos(an)*R,u.y+Math.sin(an)*R,zc);i?cx.lineTo(p[0],p[1]):cx.moveTo(p[0],p[1])}cx.fill();
cx.strokeStyle='rgba(10,10,10,.75)';cx.lineWidth=2;for(let j=0;j<2;j++){const an=t/35+j*Math.PI/2,a1=P(u.x+Math.cos(an)*R,u.y+Math.sin(an)*R,zc),a2=P(u.x-Math.cos(an)*R,u.y-Math.sin(an)*R,zc);cx.beginPath();cx.moveTo(...a1);cx.lineTo(...a2);cx.stroke()}}
else{bx(u,0,-(r-3),2*r+6,5,0,4,TK);bx(u,0,r-3,2*r+6,5,0,4,TK);bx(u,0,0,2*r+4,2*r-8,2,4,D);bx(u,-r*.2,0,r*.9,r*1.1,6,4,T);bx(u,r*.5+(r+10)/2,-3,r+10,2,8,2,M);bx(u,r*.5+(r+10)/2,3,r+10,2,8,2,M);bx(u,-r*.7,0,3,3,10,3,G);bx(u,-r*.7,0,2,r*.9,13,2,'#8a8f90',t/400)}}
function shd(u){const a=U[u.t].air,r=U[u.t].rad,p=P(u.x+(a?10:0),u.y+(a?10:0));cx.fillStyle='rgba(0,0,0,.35)';cx.beginPath();cx.ellipse(p[0],p[1],(r+5)*.88,(r+5)*.88*Math.sin(TL),0,0,7);cx.fill()}
function draw(){cx.setTransform(1,0,0,1,0,0);cx.clearRect(0,0,CW,CH);camStep();cx.setTransform(RS,0,0,RS,0,0);cx.fillStyle='#b08850';cx.fillRect(0,0,CW,CH);cx.setTransform(ZM*RS,0,0,ZM*RS,PX*RS,PY*RS);
cx.save();cx.transform(...GT());cx.drawImage(BG,BG.wx,BG.wy,BG.ww,BG.wh);cx.drawImage(ZB,0,0);cx.drawImage(ZR,0,0);
cx.fillStyle='rgba(40,28,14,.26)';cx.beginPath();cx.rect(-1600,-1600,W+3200,H+3200);cx.rect(0,0,W,H);cx.fill('evenodd');
cx.lineJoin='round';cx.strokeStyle='rgba(30,20,8,.10)';cx.lineWidth=14;cx.strokeRect(-4,-4,W+8,H+8);cx.strokeStyle='rgba(30,20,8,.18)';cx.lineWidth=6;cx.strokeRect(-1,-1,W+2,H+2);cx.strokeStyle='rgba(238,218,168,.42)';cx.lineWidth=1.6;cx.strokeRect(0,0,W,H);
for(const c of CR){cx.fillStyle='rgba(30,18,8,.45)';cx.beginPath();cx.arc(c.x,c.y,c.r,0,7);cx.fill();cx.fillStyle='rgba(12,8,4,.5)';cx.beginPath();cx.arc(c.x,c.y,c.r*.55,0,7);cx.fill()}for(const w of WR){cx.fillStyle='rgba(20,15,10,.45)';cx.beginPath();cx.arc(w.x,w.y,8,0,7);cx.fill()}cx.restore();
groundBase();drawCorpses();const L=S.ph==='bat'?S.bat.filter(u=>!u.dead):[...S.ros[0],...S.ros[1]];L.sort((a,b)=>(!!U[a.t].air-!!U[b.t].air)||(P(a.x,a.y)[1]-P(b.x,b.y)[1]));
for(const u of L)shd(u);
const BS=(self.BL||[]).slice().sort((a,b)=>P(a.x,a.y)[1]-P(b.x,b.y)[1]);for(const b of BS)bld(b);
const Rg=[...L.filter(u=>!U[u.t].air),...ST].sort((a,b)=>P(a.x,a.y)[1]-P(b.x,b.y)[1]);for(const o of Rg){if(o.fn)o.fn(o);else drawUnit(o)}for(const u of L)if(U[u.t].air)drawUnit(u);
const iu=S.info===null?null:L.find(u=>u.id===S.info);if(iu)ring(iu.x,iu.y,U[iu.t].r,'rgba(255,255,255,.75)');
if(S.ph==='dep'&&S.sel&&SEAT!==null&&!S.ready[ME]&&ownHalf(S.mx)&&S.my>=0&&S.my<=H){const g={t:S.sel,x:S.mx,y:S.my,team:ME};ring(g.x,g.y,U[g.t].r,'rgba(255,240,180,.9)');cx.globalAlpha=.5;shd(g);drawUnit(g);cx.globalAlpha=1}
if(S.ph==='bat')for(const s of S.sh||[]){const f=Math.min(1,s.t/s.T),FA=ART_FA,HZ=1800,dX=s.x1-s.x0,dY=s.y1-s.y0,wp=k=>{k=Math.max(0,Math.min(1,k));if(k<FA){const q=k/FA,dl=Math.hypot(dX,dY)||1,hd=HZ/Math.tan(ART_EL)*q;return[s.x0+dX/dl*hd,s.y0+dY/dl*hd,(s.z0||6)+HZ*q]}const q=(k-FA)/(1-FA);return[s.x1-dX*.1*(1-q),s.y1-dY*.1*(1-q),HZ*(1-q*q)]},pp=k=>{const w=wp(k);return P(w[0],w[1],w[2])};
cx.strokeStyle='rgba(255,130,60,.35)';cx.lineWidth=1;cx.beginPath();for(let i=0;i<=16;i++){const an=i*Math.PI/8,r2=P(s.x1+Math.cos(an)*U.mor.sp,s.y1+Math.sin(an)*U.mor.sp);i?cx.lineTo(r2[0],r2[1]):cx.moveTo(r2[0],r2[1])}cx.stroke();cx.setLineDash([6,6]);cx.strokeStyle='rgba(255,130,60,.18)';cx.beginPath();for(let i=0;i<=40;i++){const an=i*Math.PI/20,r2=P(s.x1+Math.cos(an)*U.mor.spl,s.y1+Math.sin(an)*U.mor.spl);i?cx.lineTo(r2[0],r2[1]):cx.moveTo(r2[0],r2[1])}cx.stroke();cx.setLineDash([]);
if(f>=FA){const w0=wp(f),lo=1-w0[2]/HZ,g0=P(w0[0],w0[1]);cx.fillStyle='rgba(0,0,0,'+(.05+.5*lo*lo)+')';cx.beginPath();cx.ellipse(g0[0],g0[1],2+6*lo*lo,1+3*lo*lo,0,0,7);cx.fill()}
cx.lineCap='round';const N=18;let pv=pp(f);for(let i=1;i<=N;i++){const kk=Math.max(0,f-i*.011);if((kk<FA)!==(f<FA))break;const w=pp(kk);const q=1-i/N;cx.strokeStyle='rgba(205,198,182,'+(.5*q)+')';cx.lineWidth=1.5+4*(1-q);cx.beginPath();cx.moveTo(pv[0],pv[1]);cx.lineTo(w[0],w[1]);cx.stroke();pv=w;if(!kk)break}
const h=pp(f),hb=pp(f-.006),an=Math.atan2(h[1]-hb[1],h[0]-hb[0]);cx.save();cx.globalCompositeOperation='lighter';const gl=cx.createRadialGradient(hb[0],hb[1],0,hb[0],hb[1],9);gl.addColorStop(0,'rgba(255,190,90,.9)');gl.addColorStop(1,'rgba(255,90,20,0)');cx.fillStyle=gl;cx.beginPath();cx.arc(hb[0],hb[1],9,0,7);cx.fill();cx.restore();
cx.save();cx.translate(h[0],h[1]);cx.rotate(an);cx.fillStyle='#2b2822';cx.strokeStyle='#0a0a0a';cx.lineWidth=1;cx.beginPath();cx.ellipse(0,0,7,3.2,0,0,7);cx.fill();cx.stroke();cx.fillStyle='#8d8166';cx.beginPath();cx.ellipse(3.5,0,3,2.2,0,0,7);cx.fill();cx.fillStyle='rgba(255,255,255,.35)';cx.fillRect(-4,-2,7,1);cx.restore()}
if(S.ph==='bat'&&S.bu){cx.lineCap='round';for(const b of S.bu){const a=P(b.x-b.vx*b.tl,b.y-b.vy*b.tl,b.z-(b.vz||0)*b.tl),c2=P(b.x,b.y,b.z);cx.strokeStyle='rgba(255,170,60,.55)';cx.lineWidth=b.big?6:3.2;cx.beginPath();cx.moveTo(a[0],a[1]);cx.lineTo(c2[0],c2[1]);cx.stroke();cx.strokeStyle='#fff2c0';cx.lineWidth=b.big?2.6:1.5;cx.beginPath();cx.moveTo(a[0],a[1]);cx.lineTo(c2[0],c2[1]);cx.stroke()}}
if(S.ph==='bat')for(const u of L){const p=P(u.x,u.y,U[u.t].air?44:22),f=Math.max(0,u.hp/u.mh);cx.fillStyle='#111';cx.fillRect(p[0]-14,p[1],28,5);cx.fillStyle=f>.4?'#4ade80':'#f87171';cx.fillRect(p[0]-14,p[1],28*f,5)}
cx.setTransform(RS,0,0,RS,0,0)}
// The middle of the screen always stays above the battlefield.
function clampV(){const ex=W*SC/2,ey=H*SC/2,mx=Math.max(CW/2-ex,Math.min(CW/2+ex,(CW/2-PX)/ZM)),my=Math.max(CH/2-ey,Math.min(CH/2+ey,(CH/2-PY)/ZM));PX=CW/2-mx*ZM;PY=CH/2-my*ZM}
// A bigger window shows more of the surroundings; the picture is never stretched.
function resize(){const w=cv.clientWidth||1050,h=cv.clientHeight||600,old=SC;SC=Math.min(.75,w/1950,h/950);PX=PX*SC/old+(w-CW*SC/old)/2*(ZM!==1||PX?1:0);PY=PY*SC/old+(h-CH*SC/old)/2*(ZM!==1||PY?1:0);CW=w;CH=h;cv.width=Math.round(w*RS);cv.height=Math.round(h*RS);clampV()}
addEventListener('resize',resize);
cv.addEventListener('wheel',e=>{e.preventDefault();const r=cv.getBoundingClientRect(),mx=(e.clientX-r.left)*CW/r.width,my=(e.clientY-r.top)*CH/r.height,z=Math.max(ZMIN,Math.min(ZMAX,ZM*(e.deltaY<0?1.12:1/1.12)));PX=mx-(mx-PX)*z/ZM;PY=my-(my-PY)*z/ZM;ZM=z;clampV()},{passive:false});
let dr=null;cv.addEventListener('mousedown',e=>{if(e.button===1){e.preventDefault();dr={x:e.clientX,y:e.clientY,px:PX,py:PY}}});
addEventListener('mousemove',e=>{if(!dr)return;const r=cv.getBoundingClientRect();PX=dr.px+(e.clientX-dr.x)*CW/r.width;PY=dr.py+(e.clientY-dr.y)*CH/r.height;clampV()});
addEventListener('mouseup',()=>{dr=null});
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;const s=40;if(e.key==='ArrowLeft')PX+=s;else if(e.key==='ArrowRight')PX-=s;else if(e.key==='ArrowUp')PY+=s;else if(e.key==='ArrowDown')PY-=s;else return;e.preventDefault();clampV()});
function mkbg(){const B=document.createElement('canvas');const M=1300,BW=W+2*M,BH=H+2*M,BS=.5;B.width=BW*BS;B.height=BH*BS;B.wx=-M;B.wy=-M;B.ww=BW;B.wh=BH;BG=B;const c=B.getContext('2d');let s=23;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
const lw=Math.ceil(BW/6),lh=Math.ceil(BH/6),t=document.createElement('canvas');t.width=lw;t.height=lh;const q=t.getContext('2d');
for(let y=0;y<lh;y++)for(let x=0;x<lw;x++){const n=rnd();q.fillStyle=n<.12?'#b0823f':n<.3?'#d0a863':n<.7?'#c89b57':n<.9?'#dab474':'#a97a3c';q.fillRect(x,y,1,1)}
for(let i=0;i<800;i++){q.fillStyle='rgba(150,100,45,'+(.18+rnd()*.2)+')';q.fillRect(rnd()*lw,rnd()*lh,6+rnd()*16,3+rnd()*7)}
q.fillStyle='rgba(235,205,150,.5)';q.fillRect(0,lh/2-5,lw,10);
c.imageSmoothingEnabled=true;c.drawImage(t,0,0,B.width,B.height);c.scale(BS,BS);c.translate(M,M);
c.fillStyle='#8c6637';c.fillRect(W/2-20,-M,40,H+2*M);for(let i=0;i<640;i++){c.fillStyle=rnd()<.5?'#a58251':'#6e4f28';c.fillRect(W/2-20+rnd()*38,-M+rnd()*(H+2*M),3+rnd()*5,2+rnd()*3)}
c.fillStyle='rgba(225,195,140,.85)';c.fillRect(W/2-22,H/2-16,44,32);
for(let i=0;i<1700;i++){c.fillStyle=rnd()<.5?'#7d7a45':'#938a50';c.fillRect(-M+rnd()*BW,-M+rnd()*BH,3+rnd()*4,2+rnd()*3)}
for(let i=0;i<42;i++){const x=120+rnd()*(W-240),y=30+rnd()*(H-60),w=24+rnd()*22,h=20+rnd()*16;if(Math.abs(y-H/2)<44||Math.abs(x-W/2)<50)continue;(self.BL||(self.BL=[])).push({x,y,w,h});c.fillStyle='#86663f';c.fillRect(x,y,w,h)}}
mkbg();
let WT;function mkwt(){const t=document.createElement('canvas');t.width=t.height=24;const q=t.getContext('2d');let s=5;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
for(let y=0;y<24;y+=6)for(let x=0;x<24;x+=8){const o=(y/6%2)*4;q.fillStyle=['#a3825a','#9a7850','#ad8c62','#8f6e48'][rnd()*4|0];q.fillRect((x+o)%24,y,7,5)}
q.fillStyle='rgba(60,40,20,.35)';for(let y=5;y<24;y+=6)q.fillRect(0,y,24,1);return cx.createPattern(t,'repeat')}
function wall(x1,y1,x2,y2,h,f){const a=P(x1,y1),b=P(x2,y2),c=P(x2,y2,h),d=P(x1,y1,h);cx.beginPath();cx.moveTo(...a);cx.lineTo(...b);cx.lineTo(...c);cx.lineTo(...d);cx.closePath();cx.fillStyle=WT;cx.fill();cx.fillStyle='rgba(0,0,0,'+(1-f)*.7+')';cx.fill()}
function GT(l=0){const o=P(0,0),a=P(1,0),b=P(0,1);return[a[0]-o[0],a[1]-o[1],b[0]-o[0],b[1]-o[1],o[0],o[1]+l]}
function camStep(){YW+=(YT-YW)*.2;TL+=(TT-TL)*.2}
function bld(b){const ws=[[b.x,b.y,b.x+b.w,b.y],[b.x+b.w,b.y,b.x+b.w,b.y+b.h],[b.x+b.w,b.y+b.h,b.x,b.y+b.h],[b.x,b.y+b.h,b.x,b.y]].map(w=>{const a=P(w[0],w[1]),c=P(w[2],w[3]);return{w,y:(a[1]+c[1])/2,f:.5+.3*Math.abs(c[0]-a[0])/(Math.hypot(c[0]-a[0],c[1]-a[1])||1)}}).sort((p,q)=>p.y-q.y);ws.forEach((o,i)=>wall(o.w[0],o.w[1],o.w[2],o.w[3],i<2?15:5,o.f))}
let ob=null,omv=0;cv.addEventListener('mousedown',e=>{if(e.button===2){ob={x:e.clientX,y:e.clientY,yw:YT,tl:TT};omv=0}});
addEventListener('mousemove',e=>{if(!ob)return;const dx=e.clientX-ob.x,dy=e.clientY-ob.y;if(Math.abs(dx)+Math.abs(dy)>4)omv=1;if(omv){YT=ob.yw+dx*.008;TT=Math.max(.45,Math.min(1.35,ob.tl-dy*.006))}});
addEventListener('mouseup',()=>{ob=null});
cv.oncontextmenu=e=>{e.preventDefault();if(!omv&&!TP.size){S.sel=null;S.info=null;ui()}};
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;if(e.ctrlKey||e.metaKey)return;const k=e.key.toLowerCase();if(k==='q')YT-=Math.PI/12;else if(k==='e')YT+=Math.PI/12;else if(k==='r')TT=Math.min(1.35,TT+.1);else if(k==='f')TT=Math.max(.45,TT-.1)});
$('yl').onclick=()=>{YT-=Math.PI/12};$('yr').onclick=()=>{YT+=Math.PI/12};
$('tu').onclick=()=>{TT=Math.min(1.35,TT+.1)};$('td').onclick=()=>{TT=Math.max(.45,TT-.1)};
$('rv').onclick=()=>{ZM=1;PX=PY=0;YT=baseYaw();TT=Math.asin(.5)};
// Zone tints: your half is blue, the enemy half red (seat 1 owns the right half).
let ZB,ZR;function mkzn(){const mk=(col,x0,x1)=>{const z=document.createElement('canvas');z.width=W;z.height=H;const q=z.getContext('2d');q.fillStyle=col;q.fillRect(0,0,W,H);q.globalCompositeOperation='destination-in';
let g=q.createLinearGradient(0,0,0,H);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.25,'#000');g.addColorStop(.75,'#000');g.addColorStop(1,'rgba(0,0,0,0)');q.fillStyle=g;q.fillRect(0,0,W,H);
g=q.createLinearGradient(x0,0,x1,0);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.3,'#000');g.addColorStop(.7,'#000');g.addColorStop(1,'rgba(0,0,0,0)');q.fillStyle=g;q.fillRect(0,0,W,H);return z};
const blue='rgba(70,120,210,.16)',red='rgba(210,70,50,.16)';ZB=mk(ME===0?blue:red,0,W/2+10);ZR=mk(ME===0?red:blue,W/2-10,W)}

// ---------- touch camera ----------
const TP=new Map();let TG=null;
const canvasPt=e=>{const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)*CW/r.width,y:(e.clientY-r.top)*CH/r.height}};
function gesture(){const p=[...TP.values()];return p.length<2?{n:1,x:p[0].x,y:p[0].y}:{n:2,x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2,d:Math.hypot(p[1].x-p[0].x,p[1].y-p[0].y)||1,a:Math.atan2(p[1].y-p[0].y,p[1].x-p[0].x)}}
cv.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')return;cv.setPointerCapture(e.pointerId);TP.set(e.pointerId,canvasPt(e));TG={...gesture(),moved:TP.size>1};[S.mx,S.my]=TP.size===1?pos(e):[-1,-1]});
cv.addEventListener('pointermove',e=>{if(!TP.has(e.pointerId))return;TP.set(e.pointerId,canvasPt(e));const g=gesture(),dx=g.x-TG.x,dy=g.y-TG.y;
if(!TG.moved&&Math.hypot(dx,dy)<12)return;S.mx=S.my=-1;
if(g.n===1){PX+=dx;PY+=dy}else if(TG.n===2){const z=Math.max(ZMIN,Math.min(ZMAX,ZM*g.d/TG.d));PX=g.x-(TG.x-PX)*z/ZM;PY=g.y-(TG.y-PY)*z/ZM;ZM=z;let da=g.a-TG.a;da=Math.atan2(Math.sin(da),Math.cos(da));YT+=da;YW+=da;TT=Math.max(.45,Math.min(1.35,TT-dy*.006))}
clampV();TG={...g,moved:true}});
function touchEnd(e){if(!TP.delete(e.pointerId))return;if(!TG.moved&&e.type==='pointerup')tap(e);NOCLICK=performance.now()+600;S.mx=S.my=-1;if(TP.size)TG={...gesture(),moved:true}}
cv.addEventListener('pointerup',touchEnd);cv.addEventListener('pointercancel',touchEnd);

// ---------- audio ----------
let AC=null,NB=null,MG=null,MUTE=false;const LS={},NT={sol:45,flak:80,dro:90,kol:70,mor:110,imp:45,tex:60,whi:180,die:50,boom:60};
function au(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)();const n=AC.sampleRate,b=AC.createBuffer(1,n,n),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;NB=b;MG=AC.createGain();MG.gain.value=.5;const cp=AC.createDynamicsCompressor();MG.connect(cp);cp.connect(AC.destination)}catch(e){AC=null}}if(AC&&AC.state==='suspended')AC.resume();return AC}
function nz(o,t0,dur,type,f,g,q){const s=AC.createBufferSource();s.buffer=NB;s.loop=true;const fl=AC.createBiquadFilter();fl.type=type;fl.frequency.value=f;if(q)fl.Q.value=q;const ga=AC.createGain();ga.gain.setValueAtTime(g,t0);ga.gain.exponentialRampToValueAtTime(.0008,t0+dur);s.connect(fl);fl.connect(ga);ga.connect(o);s.start(t0,Math.random()*.5);s.stop(t0+dur+.02)}
function tn(o,t0,dur,f0,f1,g,type){const s=AC.createOscillator();s.type=type||'sine';s.frequency.setValueAtTime(f0,t0);s.frequency.exponentialRampToValueAtTime(f1,t0+dur);const ga=AC.createGain();ga.gain.setValueAtTime(g,t0);ga.gain.exponentialRampToValueAtTime(.0008,t0+dur);s.connect(ga);ga.connect(o);s.start(t0);s.stop(t0+dur+.02)}
function sfx(k,x,y,T){if(MUTE||!AC||!MG)return;const now=AC.currentTime;if(now-(LS[k]||-9)<NT[k]/1000)return;LS[k]=now;
const sp=P(x,y),sx=sp[0]*ZM+PX,sy=sp[1]*ZM+PY,on=sx>=0&&sx<=CW&&sy>=0&&sy<=CH,o=AC.createGain();o.gain.value=on?1:.3;const pn=AC.createStereoPanner();pn.pan.value=Math.max(-1,Math.min(1,(sx-CW/2)/(CW/2)))*.7;o.connect(pn);pn.connect(MG);const t=now+.005;
if(k==='sol'){nz(o,t,.07,'highpass',2200,.25);nz(o,t,.12,'bandpass',1100,.18,1);tn(o,t,.08,240,70,.12)}
else if(k==='dro'){for(let i=0;i<4;i++){const tt=t+i*.055;nz(o,tt,.04,'bandpass',1700,.16,2);tn(o,tt,.03,300,120,.06,'square')}}
else if(k==='flak'){for(let i=0;i<3;i++){const tt=t+i*.07;nz(o,tt,.08,'bandpass',900,.22,1.2);tn(o,tt,.07,180,70,.15)}}
else if(k==='kol'){nz(o,t,.05,'highpass',1500,.3);nz(o,t,.4,'lowpass',700,.55);tn(o,t,.45,95,32,.5)}
else if(k==='mor'){nz(o,t,.06,'highpass',1200,.25);nz(o,t,.7,'lowpass',450,.7);tn(o,t,.65,70,24,.65);nz(o,t+.12,.5,'lowpass',250,.3)}
else if(k==='imp'){nz(o,t,.9,'lowpass',900,.8);tn(o,t,.7,65,20,.7);nz(o,t,.12,'highpass',900,.3);for(let i=0;i<5;i++)nz(o,t+.1+Math.random()*.35,.07,'bandpass',2500,.1,1)}
else if(k==='tex'){nz(o,t,.08,'highpass',1300,.35);nz(o,t,.55,'lowpass',800,.75);tn(o,t,.45,80,26,.6);for(let i=0;i<3;i++)nz(o,t+.08+Math.random()*.25,.05,'bandpass',2400,.09,1)}
else if(k==='boom'){const m=T||1;nz(o,t,.1,'highpass',1500,.4);nz(o,t,1.2*m,'lowpass',700,.9*m);tn(o,t,1*m,60,18,.85*m);nz(o,t+.08,.5,'lowpass',1800,.35);nz(o,t+.35,.45,'lowpass',500,.45);tn(o,t+.35,.15,600,200,.1,'square');for(let i=0;i<6;i++)nz(o,t+.2+Math.random()*.7,.06,'bandpass',2200+Math.random()*1500,.09,1)}
else if(k==='die'){const f=1+(Math.random()-.5)*.3;nz(o,t,.14,'bandpass',1000,.16,1.5);const os=AC.createOscillator();os.type='sawtooth';os.frequency.setValueAtTime(210*f,t+.06);os.frequency.exponentialRampToValueAtTime(115*f,t+.72);const ga=AC.createGain();ga.gain.setValueAtTime(.0008,t+.06);ga.gain.linearRampToValueAtTime(.7,t+.14);ga.gain.exponentialRampToValueAtTime(.0008,t+.75);const f1=AC.createBiquadFilter();f1.type='bandpass';f1.frequency.value=730;f1.Q.value=5;const f2=AC.createBiquadFilter();f2.type='bandpass';f2.frequency.value=1090;f2.Q.value=6;const g2=AC.createGain();g2.gain.value=.6;os.connect(f1);os.connect(f2);f1.connect(ga);f2.connect(g2);g2.connect(ga);ga.connect(o);os.start(t+.06);os.stop(t+.78);nz(o,t+.45,.22,'lowpass',320,.4);tn(o,t+.45,.2,90,38,.4)}
else if(k==='whi'){const Tt=T||1,ts=t+Tt*ART_FA,d=Math.max(.3,Tt*(1-ART_FA)),te=ts+d;const s=AC.createOscillator();s.type='sine';s.frequency.setValueAtTime(1900,ts);s.frequency.exponentialRampToValueAtTime(650,te);const vb=AC.createOscillator(),vgn=AC.createGain();vb.frequency.value=7;vgn.gain.value=18;vb.connect(vgn);vgn.connect(s.frequency);const ga=AC.createGain();ga.gain.setValueAtTime(.0005,ts);ga.gain.exponentialRampToValueAtTime(.32,te-.02);ga.gain.linearRampToValueAtTime(.0005,te);s.connect(ga);ga.connect(o);const ns=AC.createBufferSource();ns.buffer=NB;ns.loop=true;const nf=AC.createBiquadFilter();nf.type='bandpass';nf.Q.value=3;nf.frequency.setValueAtTime(3200,ts);nf.frequency.exponentialRampToValueAtTime(1100,te);const ng=AC.createGain();ng.gain.setValueAtTime(.0005,ts);ng.gain.exponentialRampToValueAtTime(.16,te-.02);ng.gain.linearRampToValueAtTime(.0005,te);ns.connect(nf);nf.connect(ng);ng.connect(o);s.start(ts);vb.start(ts);ns.start(ts);s.stop(te+.02);vb.stop(te+.02);ns.stop(te+.02)}}
addEventListener('pointerdown',()=>{if(!MUTE)au()});
$('sn').onclick=()=>{MUTE=!MUTE;$('sn').textContent=tr('sn')+': '+(MUTE?tr('off'):tr('on'));if(!MUTE)au()};

// ---------- corpses ----------
const CP=[];
function mkCp(u){const lh=u.lh,fd=(lh?Math.atan2(u.y-lh.y,u.x-lh.x):Math.random()*6.283)+(Math.random()-.5)*.7;if(CP.length>200)CP.shift();return{x:u.x,y:u.y,team:u.team,fd,t0:performance.now(),R:12+Math.random()*7,s:Array.from({length:8},()=>Math.random()),br:Array.from({length:12},()=>.72+Math.random()*.55)}}
function drawCorpses(){const now=performance.now();
for(const c of CP){const a=(now-c.t0)/1000,g=Math.min(1,Math.max(0,(a-.35)/2.2));if(g<=0)continue;const R=c.R*Math.pow(g,.6),bx0=c.x+Math.cos(c.fd)*11,by0=c.y+Math.sin(c.fd)*11;
cx.fillStyle='rgba(95,10,12,.82)';cx.beginPath();for(let i=0;i<12;i++){const an=i*Math.PI/6,r=R*c.br[i],p=P(bx0+Math.cos(an)*r,by0+Math.sin(an)*r);i?cx.lineTo(p[0],p[1]):cx.moveTo(p[0],p[1])}cx.closePath();cx.fill();
cx.fillStyle='rgba(60,5,8,.75)';cx.beginPath();for(let i=0;i<12;i++){const an=i*Math.PI/6,r=R*.55*c.br[(i+5)%12],p=P(bx0+Math.cos(an)*r,by0+Math.sin(an)*r);i?cx.lineTo(p[0],p[1]):cx.moveTo(p[0],p[1])}cx.closePath();cx.fill();
cx.fillStyle='rgba(110,12,14,.8)';for(let i=0;i<9;i++){if(g<i*.1+.1)continue;const an=c.s[i%8]*6.28+i,d=(R+4+c.s[(i+3)%8]*14)*Math.min(1,g*1.4),p=P(bx0+Math.cos(an)*d,by0+Math.sin(an)*d);cx.beginPath();cx.arc(p[0],p[1],1+c.s[(i+1)%8]*1.8,0,7);cx.fill()}}
for(const c of CP){const a=(now-c.t0)/1000,k=Math.min(1,a/.55),th=k*k*Math.PI/2,sp=Math.min(1,Math.max(0,(a-.5)/.7)),Fx=Math.cos(c.fd),Fy=Math.sin(c.fd),Lx=-Fy,Ly=Fx,sn=Math.sin(th),cs=Math.cos(th),s=c.s;
const J=(lat,h)=>P(c.x+Fx*h*sn+Lx*lat,c.y+Fy*h*sn+Ly*lat,h*cs),
seg=(p,q,w,col)=>{cx.lineCap='round';cx.strokeStyle='rgba(0,0,0,.5)';cx.lineWidth=w+1.4;cx.beginPath();cx.moveTo(p[0],p[1]);cx.lineTo(q[0],q[1]);cx.stroke();cx.strokeStyle=col;cx.lineWidth=w;cx.beginPath();cx.moveTo(p[0],p[1]);cx.lineTo(q[0],q[1]);cx.stroke()},V=c.team!==ME?'#93483d':'#4f6f96',
fl=2+sp*(2+s[0]*5),fr=-2-sp*(2+s[1]*5),kl=fl*.5+(s[2]-.5)*3*sp+1,kr=fr*.5+(s[3]-.5)*3*sp-1,hl=7+sp*(3+s[4]*6),hr=-7-sp*(3+s[5]*6),h1=5-sp*3*s[6],h2=5-sp*3*s[7];
seg(J(1.4,6),J(kl,3),2.6,'#3f4630');seg(J(kl,3),J(fl,0),2.6,'#3f4630');seg(J(-1.4,6),J(kr,3),2.6,'#3f4630');seg(J(kr,3),J(fr,0),2.6,'#3f4630');seg(J(fl,0),J(fl,0),3.4,'#1e1c18');seg(J(fr,0),J(fr,0),3.4,'#1e1c18');
seg(J(0,6),J(0,12),5.2,V);
seg(J(2.6,12),J(4.6,9),2.2,'#4a4f30');seg(J(4.6,9),J(hl,h1),2.2,'#4a4f30');seg(J(-2.6,12),J(-4.6,9),2.2,'#4a4f30');seg(J(-4.6,9),J(hr,h2),2.2,'#4a4f30');
if(sp>.1)seg(J(10+s[5]*3,3),J(10+s[5]*3,15),1.8,'#1a1a1a');
const hd=J(0,15.2);cx.fillStyle='#4a4f30';cx.strokeStyle='rgba(0,0,0,.6)';cx.lineWidth=1;cx.beginPath();cx.arc(hd[0],hd[1],3.4,0,7);cx.fill();cx.stroke()}}

// ---------- bases ----------
const ST=[];
function cyl(o,lx,ly,r,z,h,col){const c=Math.cos(o.ang),s=Math.sin(o.ang),X=o.x+(lx*c-ly*s)*Q,Y=o.y+(lx*s+ly*c)*Q,R=r*Q,z0=z*Q,z1=(z+h)*Q,N=14;cx.lineWidth=.6;cx.strokeStyle='rgba(0,0,0,.25)';
for(let i=0;i<N;i++){const a0=i*2*Math.PI/N,a1=(i+1)*2*Math.PI/N,am=(a0+a1)/2,nx=Math.cos(am),ny=Math.sin(am);if(nx*Math.sin(YW)+ny*Math.cos(YW)<.05)continue;
cx.fillStyle=hexc(col,.65-.28*(nx*Math.cos(YW)-ny*Math.sin(YW)));cx.beginPath();cx.moveTo(...P(X+Math.cos(a0)*R,Y+Math.sin(a0)*R,z0));cx.lineTo(...P(X+Math.cos(a1)*R,Y+Math.sin(a1)*R,z0));cx.lineTo(...P(X+Math.cos(a1)*R,Y+Math.sin(a1)*R,z1));cx.lineTo(...P(X+Math.cos(a0)*R,Y+Math.sin(a0)*R,z1));cx.closePath();cx.fill();cx.stroke()}
cx.fillStyle=hexc(col,1.15);cx.beginPath();for(let i=0;i<N;i++){const a=i*2*Math.PI/N,p=P(X+Math.cos(a)*R,Y+Math.sin(a)*R,z1);i?cx.lineTo(p[0],p[1]):cx.moveTo(p[0],p[1])}cx.closePath();cx.fill();cx.stroke()}
function ssh(o,L,Wd,dx=7,dy=7){const c=Math.cos(o.ang),s=Math.sin(o.ang),h=L*Q/2,w=Wd*Q/2;cx.fillStyle='rgba(0,0,0,.28)';cx.beginPath();[[-h,-w],[h,-w],[h,w],[-h,w]].forEach((q,i)=>{const p=P(o.x+q[0]*c-q[1]*s+dx,o.y+q[0]*s+q[1]*c+dy);i?cx.lineTo(p[0],p[1]):cx.moveTo(p[0],p[1])});cx.closePath();cx.fill()}
function mkbase(){const SAND='#a39373',SD='#85785c',CON='#8d8a7c',DK='#2e2c27',SL='#6d7378',WN='#1c2730',ACC=['#4f6f96','#93483d'],CC=['#6e4b3a','#4d5b40','#56626e','#7a6a45','#5e3f3a'];
for(const tm of [0,1]){const ang=tm?Math.PI:0,ca=Math.cos(ang),sa=Math.sin(ang),ax=tm?W:0,ay=H/2,A=ACC[tm===ME?0:1];
const add=(lx,ly,fn)=>ST.push({x:ax+(lx*ca-ly*sa)*Q,y:ay+(lx*sa+ly*ca)*Q,ang,team:tm,fn});
for(let j=-7;j<=7;j++){if(!j)continue;add(16,j*52,o=>{bx(o,0,0,14,40,0,7,SAND);bx(o,0,0,12,38,7,2,SD)})}
for(const s of [-1,1])add(14,s*24,o=>{ssh(o,8,8,4,4);bx(o,0,0,8,8,0,14,CON);bx(o,0,0,10,10,14,2,DK)});
for(const ly of [-372,-236,-112,112,236,372])add(14,ly,o=>{ssh(o,12,12,9,9);for(const a of [-5,5])for(const b of [-5,5])bx(o,a,b,2.5,2.5,0,26,DK);bx(o,0,0,14,14,26,9,SAND);bx(o,0,0,14.6,14.6,29,3,WN);bx(o,0,0,18,18,35,2,A)});
add(-30,0,o=>{ssh(o,32,38);bx(o,0,0,32,38,0,10,CON);bx(o,0,0,34,40,10,2,SD);bx(o,16.4,0,1.2,10,0,7,DK);bx(o,-6,8,2.5,2.5,12,40,SL);bx(o,6,-8,1.5,1.5,12,24,SL);bx(o,-6,8,16,2,52,2.5,'#9aa0a3',performance.now()/500)});
for(const s of [-1,1])add(-42,s*75,o=>{ssh(o,20,56);bx(o,0,0,20,56,0,13,SAND);bx(o,0,0,22,58,13,2.5,A);bx(o,10.3,0,1,6,0,8,DK);bx(o,10.3,-17,.8,7,5,4,WN);bx(o,10.3,17,.8,7,5,4,WN)});
for(const s of [-1,1])add(-58,s*165,o=>{ssh(o,36,70);bx(o,0,0,36,70,0,22,'#8e8668');bx(o,0,0,38,72,22,3,'#5c6150');bx(o,0,0,38.4,72.4,18,2,A);bx(o,18.3,0,1,44,0,16,'#23221e')});
for(let k=-2;k<=2;k++)add(-80,k*22,o=>{bx(o,0,0,22,10,0,8,CC[(k+2)%5]);if(k%2)bx(o,0,0,22,10,8,8,CC[(k+4)%5])});
for(const s of [-1,1])add(-82,s*105,o=>{ssh(o,24,24);cyl(o,0,0,12,0,20,'#6c7176')});
for(const s of [-1,1])add(-14,s*48,o=>{bx(o,0,0,2,2,0,30,SL);bx(o,0,0,7,9,30,3,'#d6cf9c')});
add(-4,36,o=>{bx(o,0,0,2,2,0,56,SL);bx(o,0,-9,1,16,44,10,A)})}}
const HL=H/2/Q;
function groundBase(){for(const tm of [0,1]){const ang=tm?Math.PI:0,ca=Math.cos(ang),sa=Math.sin(ang),o={x:tm?W:0,y:H/2,ang},w=(lx,ly)=>[o.x+(lx*ca-ly*sa)*Q,o.y+(lx*sa+ly*ca)*Q],pt=(lx,ly,z=0)=>P(...w(lx,ly),z),
pl=(pts,col)=>{cx.fillStyle=col;cx.beginPath();pts.forEach((p,i)=>{const q=pt(p[0],p[1]);i?cx.lineTo(q[0],q[1]):cx.moveTo(q[0],q[1])});cx.closePath();cx.fill()},
ln=(a,b,z=0)=>{const p=pt(a[0],a[1],z),q=pt(b[0],b[1],z);cx.beginPath();cx.moveTo(p[0],p[1]);cx.lineTo(q[0],q[1]);cx.stroke()};
pl([[22,-HL],[22,HL],[-106,HL],[-106,-HL]],'rgba(95,72,40,.45)');pl([[22,-14],[130,-14],[130,14],[22,14]],'rgba(95,72,40,.35)');
pl([[-47,212],[-47,258],[-93,258],[-93,212]],'#4a4a44');cx.strokeStyle='#c9b95a';cx.lineWidth=1.5;cx.beginPath();[[-47,212],[-47,258],[-93,258],[-93,212]].forEach((p,i)=>{const q=pt(p[0],p[1]);i?cx.lineTo(q[0],q[1]):cx.moveTo(q[0],q[1])});cx.closePath();cx.stroke();
cx.strokeStyle='#e8e4d0';cx.lineWidth=2.2;ln([-60,227],[-80,227]);ln([-60,243],[-80,243]);ln([-70,227],[-70,243]);
cx.strokeStyle='rgba(30,28,24,.6)';cx.lineWidth=.8;ln([-100,-HL],[-100,HL],6*Q);ln([-100,-HL],[-100,HL],10*Q);
for(let ly=-HL+2;ly<=HL-2;ly+=26)bx(o,-100,ly,2,2,0,11,'#5a574d')}}

// ---------- start ----------
resize();WT=mkwt();mkzn();mkbase();vg();
const tgP=m=>{PN=PN===m?null:m;ui()};
$('bUni').onclick=()=>tgP('uni');$('bSet').onclick=()=>tgP('set');$('bBld').onclick=()=>tgP('bld');$('bRes').onclick=()=>tgP('res');
applyLang();
boot().catch(err=>{console.error(err);msg('disc')});
setInterval(()=>{if(document.hidden)advance();timer()},500);
// For the browser test (test/e2e.mjs).
window.hexfront={get banners(){return BLOG},get state(){return S},get view(){return SV},get seat(){return SEAT},screen(x,y){const p=P(x,y),r=cv.getBoundingClientRect();return[r.left+(p[0]*ZM+PX)*r.width/CW,r.top+(p[1]*ZM+PY)*r.height/CH]},camera:()=>({zoom:ZM,yaw:YT,tilt:TT,px:PX,py:PY})};
(function loop(){advance();const kx=(Math.random()-.5)*SHK,ky=(Math.random()-.5)*SHK;PX+=kx;PY+=ky;try{draw();postFx();if(S.info!==null)info()}catch(err){console.error(err);cx.setTransform(1,0,0,1,0,0)}PX-=kx;PY-=ky;SHK=SHK>.2?SHK*.86:0;requestAnimationFrame(loop)})();

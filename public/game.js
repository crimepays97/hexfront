// Hexfront – two-player client.
// The server (Durable Object) owns supply, rosters, upgrades, rounds and base HP.
// The server also computes every battle; the browsers animate the same deterministic
// simulation (sim.js) from the same seed and report when they are done watching.
import{createRenderer}from'./render3d.js';
import{current as COL,loadColors,barColor,ui as uiCol}from'./colors.js';
import{mountColorPickers}from'./color-picker.js';
import{mountCameraKeys}from'./camera-keys.js';
import{armyHtml,nextStep}from'./army-status.js';
import{UNITS,W,H,DT,ART_FA,MAX_SECONDS,createBattle,stepBattle,runBattle,outcome,statsOf,STRIKE,WEAPONS,NO_GO}from'./sim.js';
import{TEXT,money,repairCost,unitInfo}from'./base.js';
import{mountHolo,placeHolo}from'./unit-holo.js';
import{moduleAt}from'./models3d.js';
import{personalTab,personalDefaults,personalClick}from'./tab-personal.js';
import{techTab}from'./tab-tech.js';
import{buildTab,selectBuildCat}from'./tab-build.js';
import{icon}from'./tablet-icons.js';
import{shortMoney}from'./price.js';
import{update as tabUpdate}from'./tablet.js';
import{FLAT_BELOW}from'./console.js';
import{showBanner,showIncome,dropIncome,incomeState}from'./banner.js';
import{readyKeyState,speedKeyState,undoKeyState,newGameKeyState}from'./instruments.js';
import{createYard}from'./yard.js';
import{createMusic}from'./music.js';
import{statsSheet}from'./stats.js';
import{MIN_GAP,selFor,readyToPlace,stillValid,arrived,fromQueue,after,restock,inFrame}from'./placing.js';
const YARD=createYard(),ROMAN=['','I','II','III','IV','V'];
// Veteran level next to the life bar: I white, II yellow, III orange, IV red, V black on red.
const LVC=['','#ffffff','#ffd84a','#ff9a2e','#ff3b30','#000000'];
let PEND=null; // an arm or man order on its way: its unit goes onto the cursor
let WAIT=null; // a place order on its way: once it arrives the next unit goes onto the cursor

const I18N={
de:{title:'Hexfront',res:'Forschung',uni:'Einheiten',bld:'Gebäude',set:'Einstellungen',sp:'Tempo',nw:'Neues Spiel',sn:'Ton',on:'an',off:'aus',rv:'Ansicht zurücksetzen',yl:'Drehen (Q)',yr:'Drehen (E)',tu:'Neigung +',td:'Neigung −',tuT:'Neigung erhöhen (R)',tdT:'Neigung verringern (F)',
help:'Einheit wählen → in deine (blaue) Hälfte klicken. Eigene Einheit anklicken (ohne Auswahl) = verkaufen. Sobald ihr beide auf „Bereit“ klickt, startet der Kampf. Neue Einheiten des Gegners siehst du erst im Kampf. Überlebende bleiben für die nächste Runde stehen.<br>Kamera: Rechte Maustaste ziehen = Hologramm drehen (oder Q/E, Pfeiltasten), linke Maustaste ziehen = Drehpunkt verschieben.',
round:r=>`Runde ${r}`,myBase:'Deine Basis',enBase:'Gegner-Basis',supply:'Vorrat',lvl:'Stufe',lang:'Sprache',me:'Du',enemy:'Gegner',
start:'Runde 1: Kaufe und platziere Einheiten, dann klicke „Bereit“.',half:'Platziere nur in deiner blauen Hälfte.',zone:'Sperrzone vor der Mittellinie.',near:'Zu nah an der Basis.',field:'Platziere innerhalb des Spielfelds.',fight:'Kampf läuft …',
won:'Du hast gewonnen! 🎉 Klicke „Neues Spiel“ für eine Revanche.',lost:'Du hast verloren. Klicke „Neues Spiel“ für eine Revanche.',overS:'Das Spiel ist vorbei.',win:n=>`Sieg! Gegner-Basis verliert ${n}.`,loss:n=>`Niederlage! Deine Basis verliert ${n}.`,draw:()=>'Unentschieden.',next:(r,i)=>`Runde ${r}: +${i} Vorrat.`,
rdy:'Bereit',unrdy:'Bereit ✓ (zurücknehmen)',inv:'Einladungslink kopieren',copied:'Einladungslink kopiert – schick ihn deinem Mitspieler.',lobby:'Warte auf Mitspieler – schick ihm den Einladungslink.',lobbyS:'wartet auf Mitspieler',oppR:'Gegner ist bereit',oppP:'Gegner platziert …',battleWait:'Kampf vorbei – warte auf das Ergebnis …',spect:'Du schaust nur zu (beide Plätze sind belegt).',disc:'Verbindung getrennt – verbinde neu …',
money:'Nicht genug Vorrat.',overlap:'Zu nah an einer anderen Einheit.',phase:'Das geht gerade nicht.',isReady:'Du bist bereit – nimm „Bereit“ zurück, um etwas zu ändern.',noUnits:'Platziere zuerst mindestens eine Einheit.',bad:'Ungültige Aktion.',
u:{sol:['Infanterie','Allrounder, günstig'],kol:['Kampfpanzer','Schwere Panzerung, nur Boden'],mor:['Artillerie-Stellung','Statisch, sehr hohe Reichweite, hoher Flächenschaden – trifft fast nur stehende Ziele'],dro:['Hubschrauber','Fliegt, schnell'],flak:['Flugabwehr','Nur Luftziele']}},
en:{title:'Hexfront',res:'Research',uni:'Units',bld:'Buildings',set:'Settings',sp:'Speed',nw:'New game',sn:'Sound',on:'on',off:'off',rv:'Reset view',yl:'Rotate (Q)',yr:'Rotate (E)',tu:'Tilt +',td:'Tilt −',tuT:'Increase tilt (R)',tdT:'Decrease tilt (F)',
help:'Select a unit → click in your (blue) half. Click one of your units (with nothing selected) = sell it. The battle starts once you both click “Ready”. You only see the enemy’s new units in battle. Survivors stay for the next round.<br>Camera: drag with right mouse button = turn the hologram (or Q/E, arrow keys), left button = move the pivot point. You sit at a fixed place in front of the table.',
round:r=>`Round ${r}`,myBase:'Your base',enBase:'Enemy base',supply:'Supply',lvl:'Level',lang:'Language',me:'You',enemy:'Enemy',
start:'Round 1: Buy and place units, then click “Ready”.',half:'Only place units in your blue half.',zone:'No-go zone before the middle line.',near:'Too close to the base.',field:'Place units inside the battlefield.',fight:'Battle in progress …',
won:'You won! 🎉 Click “New game” for a rematch.',lost:'You lost. Click “New game” for a rematch.',overS:'The game is over.',win:n=>`Victory! Enemy base loses ${n}.`,loss:n=>`Defeat! Your base loses ${n}.`,draw:()=>'Draw.',next:(r,i)=>`Round ${r}: +${i} supply.`,
rdy:'Ready',unrdy:'Ready ✓ (undo)',inv:'Copy invite link',copied:'Invite link copied – send it to your opponent.',lobby:'Waiting for an opponent – send them the invite link.',lobbyS:'waiting for opponent',oppR:'Opponent is ready',oppP:'Opponent is deploying …',battleWait:'Battle over – waiting for the result …',spect:'You are spectating (both seats are taken).',disc:'Disconnected – reconnecting …',
money:'Not enough supply.',overlap:'Too close to another unit.',phase:'Not possible right now.',isReady:'You are ready – undo “Ready” to change something.',noUnits:'Place at least one unit first.',bad:'Invalid action.',
u:{sol:['Infantry','All-rounder, cheap'],kol:['Main battle tank','Heavy armor, ground targets only'],mor:['Artillery emplacement','Static, very long range, heavy area damage – hits mostly stationary targets'],dro:['Helicopter','Flies, fast'],flak:['Anti-air gun','Air targets only']}}};
Object.assign(I18N.de,{offline:'⚠ Gegner ist offline',skip:'Überspringen',rep:'Kampf wiederholen',find:'Gegner suchen',searching:'Warte auf den nächsten Spieler, der einen Gegner sucht …',name:'Name',full:'Maximale Anzahl an Einheiten erreicht.',touch:'Touch: 1 Finger ziehen = Hologramm drehen · 2 Finger = drehen.'});
Object.assign(I18N.en,{offline:'⚠ Opponent is offline',skip:'Skip',rep:'Replay battle',find:'Find opponent',searching:'Waiting for the next player looking for an opponent …',name:'Name',full:'Unit limit reached.',touch:'Touch: drag with 1 finger = turn the hologram · 2 fingers = turn.'});
Object.assign(I18N.de,{bMenu:'Hauptmenü'});Object.assign(I18N.en,{bMenu:'Main menu'});
Object.assign(I18N.de,{bWin:'Sieg',bLoss:'Niederlage',bDraw:'Unentschieden',bFight:'Kampf',bDeploy:'Aufstellung',bFoeHit:n=>`Gegner-Basis verliert ${n}`,bFoe:'Gegner-Basis',bMine:'Deine Basis',bCalc:(mp,f,r,n)=>`${mp} Manpower übrig × Rundenfaktor ${f.toLocaleString('de',{maximumFractionDigits:2})} (Runde ${r}) = ${n}`,bMeHit:n=>`Deine Basis verliert ${n}`,bSup:i=>`+${i} Vorrat`,bWon:'Gewonnen',bLost:'Verloren',bVs:n=>`Gegen ${n}`,bSame:'Gleicher Gegner',bRounds:n=>`${n} Runden`,bAgain:'Nochmal spielen',bClose:'Schließen'});
Object.assign(I18N.en,{bWin:'Victory',bLoss:'Defeat',bDraw:'Draw',bFight:'Battle',bDeploy:'Deployment',bFoeHit:n=>`Enemy base loses ${n}`,bFoe:'Enemy base',bMine:'Your base',bCalc:(mp,f,r,n)=>`${mp} manpower left × round factor ${f.toLocaleString('en',{maximumFractionDigits:2})} (round ${r}) = ${n}`,bMeHit:n=>`Your base loses ${n}`,bSup:i=>`+${i} supply`,bWon:'You won',bLost:'You lost',bVs:n=>`Against ${n}`,bSame:'Same opponent',bRounds:n=>`${n} rounds`,bAgain:'Play again',bClose:'Close'});
Object.assign(I18N.de,{undo:'↶ Rückgängig',redo:'↷ Wiederherstellen',full:'Vollbild',helpBtn:'Hilfe',gateT:'Wie heißt du?',gateGo:'Los geht’s',hp:'HP',atk:'Angriff',rate:'Feuerrate',splash:'Flächenschaden',tg:'Ziele',ground:'Boden',air:'Luft',none:'keiner',sell:'Verkaufen'});
Object.assign(I18N.en,{undo:'↶ Undo',redo:'↷ Redo',full:'Fullscreen',helpBtn:'Help',gateT:'What is your name?',gateGo:'Start',hp:'HP',atk:'Attack',rate:'Fire rate',splash:'Splash damage',tg:'Targets',ground:'ground',air:'air',none:'none',sell:'Sell'});
I18N.de.help='Einheit wählen → in deine (blaue) Hälfte klicken. Eine Einheit anklicken zeigt ihre Werte, dort kannst du eigene auch verkaufen. Strg+Z / Strg+Y = rückgängig / wiederherstellen. Sobald ihr beide auf „Bereit“ klickt, startet der Kampf. Neue Einheiten des Gegners siehst du erst im Kampf. Überlebende bleiben stehen.<br>Kamera: Rechte Maustaste ziehen = Hologramm drehen (oder Q/E, Pfeiltasten), linke Maustaste ziehen = Drehpunkt verschieben.';
I18N.en.help='Select a unit → click in your (blue) half. Click any unit to see its stats; you can sell your own there. Ctrl+Z / Ctrl+Y = undo / redo. The battle starts once you both click “Ready”. You only see the enemy’s new units in battle. Survivors stay.<br>Camera: drag with right mouse button = turn the hologram (or Q/E, arrow keys), left button = move the pivot point. You sit at a fixed place in front of the table.';
for(const l of Object.keys(TEXT))Object.assign(I18N[l],TEXT[l],{u:TEXT[l].u});
// four tabs by intent (tablet-konzept.md 3.2), short placement and error hints, chip titles
Object.assign(I18N.de,{tPers:'SOLDATEN',tTech:'FAHRZEUGE',tBldg:'GEBÄUDE',tRes:'FORSCHUNG',half:'Falsche Hälfte.',zone:'Sperrzone: weiter hinten aufstellen.',structures:'Höchstens 5 Gebäude gleichzeitig im Feld.',near:'Zu nah an der Basis.',field:'Außerhalb des Felds.',overlap:'Zu nah an einer Einheit.',money:'Zu wenig Geld.',full:'Limit erreicht.',chRepair:'Alles reparieren',chRepW:'Reparieren',cmdAll:'ALLE EINHEITEN:',chRetW:'Rückzug bei',chRetOffW:'Rückzug aus',chRetreatOff:'Rückzug für alle: aus (Klick schaltet weiter)',chRetreat:x=>`Rückzug für alle bei ${x} Leben (Klick schaltet weiter)`,chRetreatMix:'Rückzug: Einheiten verschieden (Klick setzt für alle)'});
Object.assign(I18N.en,{tPers:'SOLDIERS',tTech:'VEHICLES',tBldg:'BUILDINGS',tRes:'RESEARCH',half:'Wrong half.',zone:'No-go zone: deploy further back.',structures:'At most 5 buildings on the field at once.',near:'Too close to the base.',field:'Outside the field.',overlap:'Too close to a unit.',money:'Not enough money.',full:'Limit reached.',chRepair:'Repair all',chRepW:'Repair',cmdAll:'ALL UNITS:',chRetW:'Retreat at',chRetOffW:'No retreat',chRetreatOff:'Retreat for all: off (click to cycle)',chRetreat:x=>`All retreat at ${x} HP (click to cycle)`,chRetreatMix:'Retreat: units differ (click sets all)'});
Object.assign(I18N.de,{plOwn:'Ins eigene Feld klicken',plEnemy:'In die gegnerische Hälfte klicken',plBack:n=>'Alle '+n+' in die Basis',plBackT:'Markierte Einheiten vom Feld zurückholen',grp:n=>n+(n===1?' Einheit':' Einheiten'),grpRetreat:'Zurückziehen',grpEvac:'Evakuieren',plCancel:'Abbrechen',plOne:n=>`${n} platzieren · Rechtsklick beendet`,plMove:n=>`${n} umsetzen · Rechtsklick bricht ab`,plBuy:n=>`${n}: Klick kauft nach · Rechtsklick beendet`,plQueue:(i,n,u)=>`${i}/${n} ${u} · Rechtsklick bricht ab`});
Object.assign(I18N.en,{plOwn:'Click in your own half',plEnemy:'Click in the enemy half',plBack:n=>'All '+n+' to base',plBackT:'Bring the selected units back from the field',grp:n=>n+(n===1?' unit':' units'),grpRetreat:'Retreat',grpEvac:'Evacuate',plCancel:'Cancel',plOne:n=>`Place ${n} · right click ends`,plMove:n=>`Move ${n} · right click cancels`,plBuy:n=>`${n}: click buys another · right click ends`,plQueue:(i,n,u)=>`${i}/${n} ${u} · right click cancels`});
const TABS=[['bUni','soldier','tPers'],['bBld','tank','tTech'],['bFac','factory','tBldg']];
function tabLabels(){for(const[id,ic,k]of TABS){const t=tr(k),b=$(id);if(b.dataset.l!==LANG){b.dataset.l=LANG;b.title=t;b.innerHTML=icon(ic,{size:16})+'<span>'+t+'</span>'}}}
// Redo is gone (E6): the help texts no longer mention Ctrl+Y.
for(const[l,re,to]of[['de',/Strg\+Z \/ Strg\+Y = rückgängig \/ wiederherstellen\./,'Strg+Z = rückgängig.'],['en',/Ctrl\+Z \/ Ctrl\+Y = undo \/ redo\./,'Ctrl+Z = undo.']])I18N[l].help=I18N[l].help.replace(re,to);
const isFlat=()=>innerWidth<FLAT_BELOW; // mode by window width only (flat: console above the tablet at the bottom edge; else corner layout, see console.js)
let LANG=(()=>{try{const v=localStorage.getItem('wf_lang');if(I18N[v])return v}catch(e){}const n=(navigator.language||'').toLowerCase();return n.startsWith('de')?'de':'en'})();
const tr=k=>I18N[LANG][k],un=k=>I18N[LANG].u[k][0],ud=k=>I18N[LANG].u[k][1];
const $=id=>document.getElementById(id);
let MK=null;
function msgK(){if(!MK)return '';const L=I18N[LANG];if(MK[0]==='next')return L[MK[1]](MK[2])+' '+L.next(MK[3],MK[4]);const v=L[MK[0]];return typeof v==='string'?v:L.bad}
function applyLang(){document.documentElement.lang=LANG;document.title=tr('title');
tabLabels();
$('help').innerHTML=tr('help')+'<br>'+tr('touch');
for(const k of ['skip'])$(k).textContent=tr(k);$('helpBtn').title=tr('helpBtn');
$('msg').textContent=MK&&QUIET.includes(MK[0])?'':msgK();ui()}
function setLang(l){if(!I18N[l])return;LANG=l;try{localStorage.setItem('wf_lang',l)}catch(e){}applyLang()}
// Messages are toasts in the tablet head: they fade after about 3 s (the lost-connection notice stays until we are back).
// States that the status lamp and the screens already show are not toasted.
const QUIET=['lobby','start','spect','fight','battleWait','won','lost','overS','next','aimed'];
let MSGT=0,PLE=null,PLT=0;const PLK=['half','zone','near','field','overlap','enemyHalf'];
function msg(...a){if(PLK.includes(a[0])&&S.sel&&S.ph==='dep'){PLE=a[0];clearTimeout(PLT);PLT=setTimeout(()=>{PLE=null;ui()},2500);return ui()} // placing errors appear in the strip #place, not as a toast
MK=a;$('msg').textContent=QUIET.includes(a[0])?'':msgK();clearTimeout(MSGT);if(a[0]!=='disc')MSGT=setTimeout(()=>{if(MK===a){MK=null;$('msg').textContent=''}},3000)}

// ---------- banners between and before the rounds ----------
// Short bands slide over the field (queued, never blocking input); the game-over screen stays until closed.
const BLOG=[];let FINX=false;
function banner(id,cls,title,sub,ms,score){BLOG.push(id);showBanner({kind:id==='fight'?'fight':id==='draw'?'draw':cls||'round',title,sub,ms,score})}
function roundBanners(v){const w=v.last.win;
if(SEAT!==null){if(w===null)banner('draw','',tr('bDraw'),'',1500);else{const L=v.last,lose=1-w,to=v.hp[lose],sc={who:lose===ME?tr('bMine'):tr('bFoe'),from:to+L.n,to,calc:L.mp!=null?tr('bCalc')(L.mp,L.f,L.rnd,L.n):''};if(w===ME)banner('win','win',tr('bWon'),'',3600,sc);else banner('loss','loss',tr('bLost'),'',3600,sc)}}
banner('round','',tr('round')(v.rnd),'',1500);
if(SEAT!==null&&v.last.parts)showIncome({parts:v.last.parts,bonus:v.last.bonus,lang:LANG,rnd:v.rnd},()=>ui())}
// The match sheet sits under the headline; it is built once and only rebuilt for another language or match.
function finStats(box){let d=$('finStats');if(!d){d=document.createElement('div');d.id='finStats';box.insertBefore(d,box.querySelector('.fb'))}
const key=SV?.stats?LANG+':'+ME+':'+SV.stats.rounds.length+COL.own+COL.enemy:'';if(d.dataset.k===key)return;d.dataset.k=key;d.innerHTML=SV?.stats?statsSheet(SV.stats,{me:ME,lang:LANG,weapons:WEAPONS,own:barColor(COL.own,true),foe:barColor(COL.enemy,false)}):'';box.classList.toggle('sheet',!!d.innerHTML);box.scrollTop=0}
function finUi(){const on=SEAT!==null&&S.ph==='over'&&!FINX,el=$('fin');el.hidden=!on;if(!on)return;finStats(el.firstElementChild);
const won=!!SV&&SV.winner===ME,o=nameOf(OPP());el.firstElementChild.classList.add('box');el.firstElementChild.classList.toggle('win',won);el.firstElementChild.classList.toggle('loss',!won);
$('finT').textContent=tr(won?'bWon':'bLost');$('finS').textContent=(o?tr('bVs')(o):tr('bSame'))+' · '+tr('bRounds')(Math.max(1,S.rnd-1));
$('finAgain').textContent=tr('bAgain');$('finMenu').textContent=tr('bMenu');$('finX').textContent=tr('bClose')}
const cv=$('cv');
const U=UNITS;
const KEYS=Object.keys(U);
const baseLv=()=>Object.fromEntries(KEYS.map(k=>[k,1]));

// ---------- multiplayer state ----------
let LIVE=null,SEAT=null,ME=0,SV=null,WS=null,GAME=null,B=null,BRND=0,BDONE=0,REPLAY=false,SHOWN=null,LASTPH=null,PN=null,TEND=null,GATE=false,MYSPD=false,KEYST={ready:'locked',speed:'locked',undo:'locked',new:'locked'};
const OPP=()=>1-ME;
let S={hp:[100,100],sup:0,rnd:1,lv:[baseLv(),baseLv()],ros:[[],[]],ready:[false,false],ph:'lobby',sel:null,info:null,bat:[],fx:[],sh:[],bu:[],spd:1,mx:-1,my:-1};
const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
loadColors(store); // own, enemy and UI colour from the last visit (before the first render)
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const nameOf=t=>(SV&&SV.names&&SV.names[t])||'';

let BOTREQ=null; // difficulty of the bot to ask for after joining (start screen)
async function boot(){let id=location.hash.slice(1).toLowerCase();
if(!/^[a-z0-9]{6,32}$/.test(id)){const ch=window.HFStart?await window.HFStart():{mode:'invite'}; // start screen (start.js): find opponent / invite link / vs bot
const r=await fetch(ch.mode==='match'?'/api/match':'/api/games',{method:'POST'});id=(await r.json()).id;if(ch.mode==='bot')BOTREQ=ch.level;history.replaceState(null,'','#'+id)}
GAME=id;
if(store.get('wf_name')){connect();return}
// The name prompt is the first screen of the tablet; if the tablet is not visible (tiny window, no 3D), it fills the window instead.
const gate=$('gate'),inp=$('nm'),ok=$('gateGo');GATE=true;
const tb=$('tablet').getBoundingClientRect();if(!(tb.width>=200&&tb.height>=120&&tb.right>0&&tb.left<innerWidth&&tb.bottom>0&&tb.top<innerHeight)){document.body.appendChild(gate);gate.classList.add('full')}
gate.classList.add('open');ui();inp.focus();
const fin=()=>{const n=inp.value.trim().slice(0,24);if(!n){inp.focus();return}store.set('wf_name',n);gate.classList.remove('open');GATE=false;ui();connect()};
ok.onclick=fin;inp.onkeydown=e=>{if(e.key==='Enter')fin()}}
function connect(){const proto=location.protocol==='https:'?'wss':'ws';WS=new WebSocket(`${proto}://${location.host}/api/games/${GAME}/ws`);
WS.onopen=()=>WS.send(JSON.stringify({type:'join',name:store.get('wf_name')||'',token:store.get('wf_token:'+GAME)||undefined}));
WS.onmessage=e=>{const m=JSON.parse(e.data);
if(m.type==='joined'){if(BOTREQ&&m.seat!==null){send({type:'bot',level:BOTREQ,lang:LANG});BOTREQ=null}if(m.token)store.set('wf_token:'+GAME,m.token);const first=SEAT===null&&LASTPH===null;SEAT=m.seat;ME=SEAT===null?0:SEAT;if(first)R.snapYaw(baseYaw());R.setSeat(ME);if(MK&&MK[0]==='disc'){MK=null;$('msg').textContent='';LASTPH=null}}
else if(m.type==='state')applyView(m.state);
else if(m.type==='error'){WAIT=null;PEND=null;msg(m.code)}};
WS.onclose=()=>{msg('disc');setTimeout(connect,2000)}}
function send(m){if(WS&&WS.readyState===1)WS.send(JSON.stringify(m))}
function act(action){
if(action.type==='recruit'){au();action.n===1?fanfare():drumroll()}
if(action.type==='strike')PEND={a:action};
if(action.type==='buy')PEND={a:action,before:new Set((SV?.base||[]).map(u=>u.id))};
if(action.type==='arm'||action.type==='man'||action.type==='armAll')PEND={a:action,before:new Set((SV?.base||[]).filter(u=>action.type==='man'?u.t==='sol'||u.id!==action.id:!u.w).map(u=>u.id))};
send({type:'action',action})}
// Arming soldiers or crewing a machine skips straight to placing the unit.
function autoSelect(v){const p=PEND;if(!p)return;const base=v.base||[];
if(p.a.type==='strike'){if(v.strike){PEND=null;aim()}return}
if(p.a.type==='buy'){const veh=base.find(u=>u.t===p.a.t&&u.at==='base'&&!p.before.has(u.id));if(!veh)return;PEND=null;S.sel={key:'v'+veh.id,t:veh.t,id:veh.id};S.info=null;if(p.at)putDown(p.at.x,p.at.y);return}
if(p.a.type==='man'){const veh=base.find(u=>u.id===p.a.id);if(veh&&veh.at!=='base'){PEND=null;return}if(!veh||!base.some(u=>u.at==='crew'&&u.veh===veh.id))return;PEND=null;S.sel={key:'v'+veh.id,t:veh.t,id:veh.id};S.info=null;return}
let armed=base.filter(u=>u.at==='base'&&u.t==='sol'&&u.w&&(p.a.w===undefined||u.w===p.a.w)&&(p.a.id!==undefined?u.id===p.a.id:p.kit?!p.before.has(u.id):p.before.has(u.id)));if(!armed.length)return;PEND=null;const w=armed[0].w;armed=armed.filter(u=>u.w===w); // "arm everyone" may hand out several kinds
S.info=null; // the box would be in the way of placing
S.sel=armed.length===1?{key:'s'+armed[0].id,t:'sol',w,id:armed[0].id}:{key:w+'x'+Math.min(5,armed.length),t:'sol',w,n:Math.min(5,armed.length)};if(p.at)putDown(p.at.x,p.at.y)}
// Orders the current selection onto the field; what hangs on the cursor next follows when the server confirms.
function putDown(x,y){const s=S.sel;x=Math.round(x);y=Math.round(y);
WAIT={id:s.id,w:s.w,x,y,had:(SV?.base||[]).filter(u=>u.at==='base'&&u.t==='sol'&&u.w===s.w).length,at:performance.now()};
act(s.id!==undefined?{type:'place',id:s.id,x,y}:{type:'place',x,y,w:s.w,n:s.n})}
// A click with nothing left in the base: buy one more (never recruits), then place it where the click was.
function buyMore(x,y){const r=restock(S.sel,SV?.base||[],SV?.stock||{},S.sup);if(r.error)return msg(r.error);
if([...S.ros[0],...S.ros[1]].some(u=>Math.hypot(u.x-x,u.y-y)<MIN_GAP&&u.team===ME))return msg('overlap');
const last=r.orders[r.orders.length-1];for(const o of r.orders.slice(0,-1))act(o);act(last);if(PEND)PEND.at={x,y}}
// The target of an air strike is chosen like a place for a unit, but in the enemy half.
function aim(){S.sel={key:'strike',t:'strike'};S.info=null;if(isFlat())PN=null}
const enemyHalf=x=>ME===0?x>W/2:x<W/2;
const baseYaw=()=>ME?Math.PI:0;
addEventListener('hashchange',()=>location.reload());

function applyView(v){SV=v;if(v.phase!=='dep')dropIncome();if(SEAT!==null)YARD.sync(v.base||[],ME,performance.now());R.setBuildings(v.buildings||[0,0],v.ecos||[false,false]);if(v.phase!=='over')FINX=false;if(v.phase==='over'||v.phase==='lobby')SHOWN=null;TEND=v.timeLeft===null||v.phase!=='dep'?null:performance.now()+v.timeLeft;
if(S.ph==='bat'){if(!(REPLAY&&v.phase==='bat')){if(v.phase==='bat'&&v.rnd===BRND)orders(v.cmds);ui();return} // finish the running battle first, then apply
 endBattleView()} // a new battle interrupts the replay
if(v.phase==='bat'&&v.rnd!==BDONE){S.hp=v.hp;startBattle(v);LASTPH='bat';ui();return}
S.rnd=v.rnd;S.hp=v.hp;S.sup=v.sup??0;S.ready=v.ready;S.lv=[v.lv[0]||baseLv(),v.lv[1]||baseLv()];
if(v.phase==='bat'){S.ph='wait';LASTPH='bat';ui();return} // our battle is done, waiting for the server
S.ros=v.ros;S.ph=v.phase;
if(S.ph==='dep'&&SEAT!==null&&!PN&&!isFlat()&&!S.sel)PN='uni'; // wide: the first tab is always open (flat folds it away to leave the field free)
if(v.phase==='dep')autoSelect(v);else PEND=null;
if(S.sel&&S.sel.key==='strike'){if(!v.strike)S.sel=null}else if(S.sel&&v.phase==='dep'){const base=v.base||[],field=v.ros[ME]||[];if(WAIT&&arrived(WAIT,base,field)){WAIT=null;S.sel=after(S.sel,base,field)}if(S.sel&&!stillValid(S.sel,base,field))S.sel=null}else S.sel=null
if(v.phase!==LASTPH||(v.phase==='dep'&&v.last&&v.last.rnd!==SHOWN)){
 if(v.phase==='lobby')msg(SEAT===null?'spect':'lobby');
 else if(v.phase==='over')msg(SEAT===null?'overS':v.winner===ME?'won':'lost');
 else if(v.phase==='dep'){if(v.last&&v.last.rnd===v.rnd-1&&v.last.rnd!==SHOWN){SHOWN=v.last.rnd;const w=v.last.win;msg('next',w===null?'draw':w===ME?'win':'loss',v.last.n,v.rnd,money(v.last.inc,LANG));roundBanners(v)}else{msg(SEAT===null?'spect':'start');if(v.rnd===1)banner('round1','',tr('round')(1),tr('bDeploy'),1500)}}}
LASTPH=v.phase;ui()}

function startBattle(v){BRND=v.rnd;S.rnd=v.rnd;S.ros=v.ros;S.lv=[v.lv[0]||baseLv(),v.lv[1]||baseLv()];S.sel=null;S.fx=[];PN=null;
B=createBattle(v.ros,S.lv,v.seed,v.cmds,v.strikes);S.bat=B.units;S.sh=B.shells;S.bu=B.bullets;S.ph='bat';ACC=0;CLOCK=performance.now();
// a running battle is followed live, at the server's pace; only replays can be sped up
LIVE=REPLAY?null:{v,t:(v.elapsed||0)/1000,lead:Math.max(0,-(v.elapsed||0))};if(!REPLAY){MYSPD=false;msg('fight');banner('fight','',tr('bFight'),tr('round')(v.rnd),1100,true)}}
// New orders from the server. If this browser is already past one, it recomputes the battle.
function orders(cmds){const add=cmds.slice(B.cmds.length);if(!add.length)return;
if(add.every(c=>c.tick>B.tick)){B.cmds.push(...add);return}
const to=B.tick,v=LIVE.v;B=createBattle(v.ros,S.lv,v.seed,cmds,v.strikes);WR.length=0;CR.length=0;CP.length=0;PT.length=0;S.fx=[];S.bat=B.units;S.sh=B.shells;S.bu=B.bullets;while(B.tick<to&&!B.over)step(true)}

function endBattleView(){LIVE=null;WR.length=0;CR.length=0;CP.length=0;PT.length=0;B=null;S.bu=[];S.bat=[];S.fx=[];S.sh=[];REPLAY=false;S.ph='wait'}

function finishBattle(){if(REPLAY){endBattleView();if(SV){LASTPH=SV.phase;applyView(SV)}return}
const left=outcome(B);
if(SEAT!==null)act({type:'done',rnd:BRND});
S.ros=S.ros.map((r,t)=>r.filter(u=>left[t].some(s=>s.id===u.id&&s.field)));
endBattleView();BDONE=BRND;msg('battleWait');
if(SV)applyView(SV);ui()}

function replay(){const r=SV&&SV.replay;if(!r||(S.ph!=='dep'&&S.ph!=='over'))return;REPLAY=true;startBattle(r);ui()}
function skip(){if(S.ph!=='bat')return;runBattle(B);finishBattle()}

const wreck=u=>({x:u.x,y:u.y,fire:u.burn!==undefined});
// fire and now and then a puff of black smoke above a burning vehicle
const flame=(x,y)=>{const smoke=Math.random()<.25;return{x:x+(Math.random()-.5)*22,y:y+(Math.random()-.5)*16,vx:(Math.random()-.5)*12,vy:-6-Math.random()*10,h:smoke?30:16,vh:smoke?26:55,l:smoke?1.6:.6,m:smoke?1.6:.6,s:smoke?10:15,k:smoke?0:1,burn:!smoke}};
// Turns the simulation's events into sound, particles and wrecks.
function effect(e){const u=e.u;
if(e.k==='fire')sfx(u.t==='pak'||u.w?.startsWith('pzf')?'kol':u.t==='mg'?'sol':u.t==='mini'?'dro':u.t,u.x,u.y);
else if(e.k==='mortar'){PT.push({x:e.x,y:e.y,vx:0,vy:0,l:.22,m:.22,s:13,k:1});for(let i=0;i<10;i++)PT.push({x:e.x,y:e.y,vx:Math.cos(u.ta)*(30+Math.random()*50)+(Math.random()-.5)*30,vy:Math.sin(u.ta)*(30+Math.random()*50)+(Math.random()-.5)*30,l:1.4,m:1.4,s:7,k:0});SHK=Math.min(14,SHK+2);sfx('whi',e.x1,e.y1,e.T)}
else if(e.k==='muzzle')S.fx.push({x:e.x,y:e.y,x2:e.x,y2:e.y,l:e.big?.1:.06,c:e.team});
else if(e.k==='zap')S.fx.push({x:e.x,y:e.y,x2:e.x2,y2:e.y2,l:.1,c:e.team});
else if(e.k==='death'){if(u.t==='sol'){CP.push(mkCp(u));sfx('die',u.x,u.y)}else{WR.push(wreck(u));if(!u.abandoned)sfx('boom',u.x,u.y,u.t==='kol'?1.3:u.t==='dro'?.85:1)}}
else if(e.k==='burn')sfx('tex',u.x,u.y);
else if(e.k==='impact'){sfx('imp',e.x,e.y);SHK=Math.min(14,SHK+8);CR.push({x:e.x,y:e.y,r:12+Math.random()*5});if(CR.length>60)CR.shift();S.fx.push({x:e.x,y:e.y,sp:U.mor.sp,l:.3});S.fx.push({x:e.x,y:e.y,spl:U.mor.spl,l:.6,m:.6})}
else if(e.k==='ground')explode(e.x,e.y);
else if(e.k==='hit'){if(e.big)explode(e.x,e.y);else S.fx.push({x:e.x,y:e.y,x2:e.x,y2:e.y,l:.05,c:e.team})}}
function explode(x,y){sfx('tex',x,y);SHK=Math.min(14,SHK+3);CR.push({x,y,r:8+Math.random()*3});if(CR.length>60)CR.shift();S.fx.push({x,y,sp:50,l:.45});
for(let i=0;i<8;i++)PT.push({x:x+(Math.random()-.5)*30,y:y+(Math.random()-.5)*20,vx:(Math.random()-.5)*30,vy:-14-Math.random()*22,l:2.4,m:2.4,s:12,k:0});for(let i=0;i<14;i++)PT.push({x,y,vx:(Math.random()-.5)*170,vy:(Math.random()-.5)*170-30,l:1,m:1,s:30,k:1})}

function step(quiet){const ev=[];stepBattle(B,ev);S.sh=B.shells;S.bu=B.bullets;
if(!quiet&&B.tick===1&&B.bombs.length)sfx('jet',B.bombs[0].x,B.bombs[0].y);
if(!quiet)ev.forEach(effect);else for(const e of ev)if(e.k==='death'){if(e.u.t==='sol')CP.push(mkCp(e.u));else WR.push(wreck(e.u))}
if(!quiet)for(const u of B.units)if(u.burn!==undefined&&!u.dead&&Math.random()<.45)PT.push(flame(u.x,u.y));
S.fx.forEach(f=>f.l-=DT);S.fx=S.fx.filter(f=>f.l>0);
if(B.over)finishBattle()}

// The battle follows the wall clock, so it catches up after the tab was in the background.
let CLOCK=performance.now(),ACC=0;
function advance(){const now=performance.now(),el=(now-CLOCK)/1000;CLOCK=now;if(S.ph!=='bat'){ACC=0;return}
// the live battle runs at double speed exactly when the server reports both votes (view.speed === 2)
if(LIVE){/* lead-in: LIVE.t starts negative (view.elapsed<0), no steps until it passes 0; real-time pace while it is negative */LIVE.t+=el*(LIVE.t>=0&&SV&&SV.phase==='bat'&&SV.speed===2?2:1);LIVE.lead=Math.max(0,-LIVE.t*1000);const to=Math.floor(LIVE.t/DT);while(S.ph==='bat'&&B.tick<to)step(to-B.tick>30);return}
ACC+=el*S.spd;while(ACC>=DT&&S.ph==='bat'){ACC-=DT;step(ACC>.5)}}

function ownHalf(x){return ME===0?x>=28&&x<=W/2-NO_GO:x>=W/2+NO_GO&&x<=W-28}
function placeErr(x,y){if(ME===0){if(x>W/2-20)return 'half';if(x>W/2-NO_GO)return 'zone';if(x<28)return 'near'}else{if(x<W/2+20)return 'half';if(x<W/2+NO_GO)return 'zone';if(x>W-28)return 'near'}if(y<8||y>H-8)return 'field';return null}

// ---------- UI ----------
function ui(){const dep=S.ph==='dep'&&SEAT!==null&&!S.ready[ME];
const off=SEAT!==null&&S.ph!=='lobby'&&SV&&SV.online&&!SV.online[OPP()];
timer();
const sh=$('shop');sh.className=PN?'open':'';
const html=!PN?'':PN==='uni'?personalTab(pctx(dep)):PN==='bld'?techTab(ctx(dep)):buildTab({...ctx(dep),qty:FQ});
if(sh.dataset.html!==html){sh.innerHTML=html;sh.dataset.html=html}
info();
for(const [b,p] of [['bUni','uni'],['bBld','bld'],['bFac','fac']]){$(b).classList.toggle('on',PN===p);$(b).disabled=S.ph!=='dep'||SEAT===null}
chips(dep);placeBar();armyBar();
// the four desk keys: states from instruments.js, shown by the console at the bottom left (console.js)
const oppOn=!(SV&&SV.online&&SV.online[OPP()]===false);
const SPD=speedKeyState({seat:SEAT,ph:REPLAY?'wait':S.ph,votes:SV?SV.speedVotes||0:0,mine:MYSPD});
KEYST={ready:readyKeyState({seat:SEAT,ph:S.ph,ready:!!S.ready[ME],oppReady:!!S.ready[OPP()],oppOnline:oppOn,units:(S.ros[ME]||[]).filter(u=>!u.empty).length}),speed:SPD.state,undo:undoKeyState({seat:SEAT,ph:S.ph,canUndo:!!(SV&&SV.canUndo),ready:!!S.ready[ME]}),new:newGameKeyState({seat:SEAT,ph:S.ph})};
$('sp').hidden=!REPLAY;$('sp').textContent=tr('sp')+' ×'+(LIVE?1:S.spd);$('sp').disabled=!!LIVE;
$('skip').hidden=S.ph!=='bat';$('rep').hidden=!((S.ph==='dep'||S.ph==='over')&&SV&&SV.replay);
const alive=t=>S.bat.filter(u=>u.team===t&&!u.dead&&!u.home).length;
tabUpdate({step:stepNow(),lang:LANG,screen:screenId(),ph:S.ph,seat:SEAT,me:ME,spect:SEAT===null&&!!SV,names:[nameOf(0),nameOf(1)],hp:S.hp,workers:SV?.workers||[0,0],nextIncome:SV?.nextIncome||0,nextUpkeep:SV?.nextUpkeep||0,rnd:S.rnd,off:!!off,ready:!!S.ready[ME],oppReady:!!S.ready[OPP()],won:!!SV&&SV.winner===ME,flat:isFlat(),money:SEAT===null?null:S.sup,mute:MUTE,inviteUrl:location.href,keys:KEYST,speedLabel:SPD.label,speedVotes:SPD.votes,speedOn:SPD.state==='active',replay:REPLAY,finClosed:FINX,bat:{t:B?B.t:0,max:MAX_SECONDS,alive:[alive(0),alive(1)]}});
finUi()}
// which screen the tablet shows: the name prompt first, then a context view if one is open, else the phase decides
function screenId(){if(GATE)return'gate';if(!SV)return'lobby';if(SEAT===null)return'spect';return{lobby:'lobby',dep:'dep',bat:'battle',wait:'wait',over:'over'}[S.ph]||'dep'}
function setScreen(){const t=$('tablet'),s=screenId();if(t.dataset.screen!==s)t.dataset.screen=s}
// a desk key was pressed (button in the console)
function keyAct(k){if(KEYST[k]==='locked'){if(k==='ready'&&S.ph==='dep'&&SEAT!==null&&!S.ros[ME].length)msg('noUnits');return}
if(k==='ready'){S.sel=null;act({type:'ready',on:!S.ready[ME]})}
else if(k==='undo')act({type:'undo'});
else if(k==='new')act({type:'restart'});
else if(k==='speed'&&!MYSPD){MYSPD=true;act({type:'speed'});ui()}}
function timer(){const el=$('timer');if(!el)return;const s=TEND===null||S.ph!=='dep'?null:Math.max(0,Math.ceil((TEND-performance.now())/1000));el.textContent=s===null?'':'⏱ '+s+' s'}
// ---------- building menus: click on the own barracks or factory ----------
function moduleHit(e){if(SEAT===null||!SV)return null;
for(const name of['barracks','factory','eco']){if((name==='factory'&&!SV.factory)||(name==='eco'&&!SV.eco))continue;
const m=moduleAt(name,ME),p=[];for(const dx of[-.5,.5])for(const dy of[-.5,.5])for(const z of[0,m.h])p.push(R.projC(m.fx+dx*m.w,m.fy+dy*m.d,z));
const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]);
if(e.clientX>=Math.min(...xs)&&e.clientX<=Math.max(...xs)&&e.clientY>=Math.min(...ys)&&e.clientY<=Math.max(...ys))return name}return null}
// A click on the own barracks, factory or economy building in the field jumps to the tab that runs it
// (PERSONAL | BUILDINGS > factory | BUILDINGS > economy); there is no separate context view any more.
function gotoMod(name){S.info=null;S.sel=null;if(name!=='barracks')selectBuildCat('fac:'+(name==='eco'?'eco':'factory'));openTab(name==='barracks'?'uni':'fac')}
function openTab(p){if(PN!==p){PC.qty=1;FQ=1}PN=p;ui()}
// Placing strip #place above the tab content: shows what hangs on the cursor, placing errors and a cancel button.
const PICON={sol:'soldier',kol:'tank',mor:'artillery',dro:'helicopter',flak:'antiair',mg:'mgnest',mini:'minigun_tank',pak:'atgun',strike:'airstrike'};
function placeBar(){const el=$('place'),sel=S.sel,on=S.ph==='dep'&&SEAT!==null&&!S.ready[ME]&&!!sel;$('tablet').classList.toggle('placing',on);el.hidden=!on;if(!on){PLE=null;return}
const txt=PLE?tr(PLE):sel.key==='strike'?tr('plEnemy'):placeText(sel),back=framedField(sel).length,h=icon(PICON[sel.t]||'soldier',{size:16})+'<span class="pl-t">'+txt+'</span>'+(back>1?'<button type="button" class="pl-back" data-back="1" title="'+tr('plBackT')+'">'+tr('plBack')(back)+'</button>':'')+'<button type="button" title="'+tr('plCancel')+'" aria-label="'+tr('plCancel')+'">×</button>';
el.classList.toggle('err',!!PLE);if(el.dataset.h!==h){el.dataset.h=h;el.innerHTML=h}}
$('place').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.back)for(const id of framedField(S.sel))act({type:'recall',id});cancelPlacing();PLE=null;ui()};
const framedField=s=>s?.queue?s.queue.filter(id=>(S.ros[ME]||[]).some(u=>u.id===id)):[];
// ---------- orders for several units in battle: a frame selects them, the bar #orders gives the order ----------
let GRP=new Set();
const ORD=document.createElement('div');ORD.id='orders';ORD.hidden=true;document.body.appendChild(ORD);
const grpUnits=()=>fieldUnits().filter(u=>GRP.has(u.id)&&u.team===ME&&!u.empty);
const canRetreat=u=>!U[u.t].immobile&&!u.flee&&u.burn===undefined&&u.evac===undefined;
const canEvac=u=>u.t!=='sol'&&u.burn===undefined&&u.evac===undefined;
function ordersBar(){const list=S.ph==='bat'&&!REPLAY?grpUnits():[];if(!list.length){GRP.clear();ORD.hidden=true;return}
const n=list.filter(canRetreat).length,m=list.filter(canEvac).length,btn=(c,k,label)=>'<button type="button" data-c="'+c+'"'+(k?'':' disabled')+'>'+label+' ('+k+')</button>';
const h='<span>'+tr('grp')(list.length)+'</span>'+btn('retreat',n,tr('grpRetreat'))+btn('evac',m,tr('grpEvac'))+'<button type="button" data-c="" title="'+tr('plCancel')+'">×</button>';
if(ORD.dataset.h!==h){ORD.dataset.h=h;ORD.innerHTML=h}ORD.hidden=false}
ORD.onclick=e=>{const b=e.target.closest('button');if(!b)return;const c=b.dataset.c;if(c)act({type:'command',ids:grpUnits().filter(c==='evac'?canEvac:canRetreat).map(u=>u.id),c});GRP.clear();ordersBar()};
const placeText=s=>s.queue?tr('plQueue')(s.total-s.queue.length+1,s.total,un(s.t)):s.buy?tr('plBuy')(un(s.t)):s.move?tr('plMove')(un(s.t)):tr('plOne')(un(s.t));
function cancelPlacing(){S.sel=null;WAIT=null;PEND=null}
// Sum commands in the tab bar: repair everything (cost shown) and the retreat stage for all units (cycles Off > 25 > 50 > 75).
const RETS=[0,.25,.5,.75];
function retNow(){const c=ctx(true),us=[...c.base.filter(u=>u.at!=='crew'),...c.field].filter(u=>!U[u.t].immobile);if(!us.length)return RET;const v=new Set(us.map(u=>u.ret||0));return v.size===1?[...v][0]:null}
function chips(dep){const show=S.ph==='dep'&&SEAT!==null;$('cmdL').textContent=tr('cmdAll');$('cRepair').hidden=$('cRetreat').hidden=!show;if(!show)return;
const c=ctx(dep),cost=repairCost([...c.base,...c.field]),ok=dep&&cost>0&&S.sup>=cost,r=$('cRepair'),h1=icon('wrench',{size:16})+'<span class="cw">'+tr('chRepW')+'</span><b>'+(cost?shortMoney(cost,LANG):'0')+'</b>';
if(r.dataset.h!==h1){r.dataset.h=h1;r.innerHTML=h1}r.disabled=!ok;r.classList.toggle('short',dep&&cost>0&&S.sup<cost);r.title=tr('chRepair')+(cost?' · '+money(cost,LANG):'');
const cur=retNow(),x=cur===null?'~':cur?Math.round(cur*100)+'%':tr('off'),h2=icon('flag',{size:16})+'<span class="cw">'+tr(cur===0?'chRetOffW':'chRetW')+'</span><b>'+(cur===0?'':x)+'</b>',t=$('cRetreat');
if(t.dataset.h!==h2){t.dataset.h=h2;t.innerHTML=h2}t.disabled=!dep;t.title=cur===null?tr('chRetreatMix'):cur?tr('chRetreat')(x):tr('chRetreatOff');fitDock()}
// The words on the chips need room: first the icons go (tab and chip), then the chip words (they stay in the tooltip). Layout width, not scale: the design size is fixed.
function fitDock(){const d=$('cmd');d.classList.remove('noico','noword');if(d.scrollWidth<=d.clientWidth)return;d.classList.add('noico');if(d.scrollWidth<=d.clientWidth)return;d.classList.remove('noico');d.classList.add('noword')}
$('cRepair').onclick=()=>{if(S.ph==='dep')act({type:'repair',id:null});ui()};
$('cRetreat').onclick=()=>{if(S.ph!=='dep')return;const cur=retNow();RET=RETS[(RETS.indexOf(cur===null?RET:cur)+1)%RETS.length];act({type:'retreat',id:null,at:RET});ui()};
$('shop').onclick=e=>{const b=e.target.closest('button');if(!b||S.ph!=='dep')return;const d=b.dataset;
if(d.goto){openTab(d.goto);return}
if(d.qty!==undefined){if(PN==='uni'){if(!personalClick(PC,b))return}else if(PN==='fac'){const n=+d.qty;if(![1,5,10,30].includes(n)||n===FQ)return;FQ=n}return ui()}
if(d.seg!==undefined){personalClick(PC,b);return ui()}
if(d.cat){selectBuildCat(d.cat);return ui()} // segment / weapon page of the buildings tab
if(d.t){aim();return ui()}
if(d.s){const s=JSON.parse(d.s);S.sel=S.sel?.key===s.key?null:s;if(S.sel&&isFlat())PN=null}
if(d.m){const m=JSON.parse(d.m);MODSEL=MODSEL.includes(m)?MODSEL.filter(x=>x!==m):[...MODSEL,m]}
if(d.a)act(JSON.parse(d.a));ui()};
// stock bar #army (army-status.js): six numbers, always the same, in every tab of the placement phase
// the player's next step for the console status line ('' outside the placement phase)
const armyState=()=>({base:SV?.base||[],field:S.ros[ME]||[],stock:SV?.stock||{},strike:SV?.strike||null,ready:!!S.ready[ME],holding:!!S.sel});
const stepNow=()=>S.ph==='dep'&&SEAT!==null?nextStep(armyState()):'';
function armyBar(){const el=$('army'),h=S.ph==='dep'&&SEAT!==null?armyHtml(armyState(),LANG):'';if(el.dataset.h!==h){el.dataset.h=h;el.innerHTML=h}}
$('army').onclick=e=>{const b=e.target.closest('button[data-tab]');if(b&&PN!==b.dataset.tab)tgP(b.dataset.tab)};
const ctx=dep=>({L:I18N[LANG],lang:LANG,base:SV?.base||[],field:S.ros[ME]||[],sup:S.sup,dep,sel:S.sel,factory:SV?.factory||null,stock:SV?.stock||{},mods:MODSEL,workers:SV?.workers?.[ME]||0,nextIncome:SV?.nextIncome||0,eco:SV?.eco||null,strike:SV?.strike||null,lv:S.lv[ME]});
const PC=personalDefaults();let FQ=1,RET=0;const pctx=dep=>Object.assign(PC,ctx(dep)); // tab state: qty/page of PERSONAL, qty of the factory, last retreat stage
let MODSEL=[]; // weapon upgrades chosen for the next production
cv.onmousemove=e=>{[S.mx,S.my]=pos(e)}; // a click on the canvas is only a field click
const fieldUnits=()=>S.ph==='bat'?S.bat.filter(u=>!u.dead&&!u.home):[...S.ros[0],...S.ros[1]];
const yardUnits=()=>SEAT===null?[]:YARD.list();
const units=()=>S.ph==='dep'?[...fieldUnits(),...yardUnits()]:fieldUnits();
// vehicles left behind stay on the field as empty hulks
const hulks=()=>S.ph==='bat'?S.bat.filter(u=>u.abandoned):[];
function unitAt(e){let best=null,bd=1;
for(const u of units())for(const z of U[u.t].air?[32,0]:[7]){ // aircraft: body or shadow
const p=R.projC(u.x,u.y,z),d=Math.hypot(p[0]-e.clientX,p[1]-e.clientY)/Math.max(S.sel&&S.ph==='dep'?5:12,(U[u.t].rad+5)*R.pxPerUnit(u.x,u.y,z));if(d<bd){bd=d;best=u}}return best}
// A click or tap on the battlefield: show a unit's stats, or deploy the selection from the base.
function tap(e){ // a click or tap on the canvas is only a field click (the keys are buttons in the console)
if(S.sel&&S.sel.key==='strike'&&S.ph==='dep'&&SEAT!==null&&!S.ready[ME]){const[x,y]=pos(e);if(x>=0&&x<=W&&y>=0&&y<=H){if(!enemyHalf(x))return msg('enemyHalf');S.sel=null;act({type:'target',x:Math.round(x),y:Math.round(y)});msg('aimed');return ui()}}
const u=unitAt(e);if(u){
// a second click on an own unit on the field picks it up again, to put it somewhere else
if(!u.yard&&S.info===u.id&&u.team===ME&&!u.empty&&S.ph==='dep'&&SEAT!==null&&!S.ready[ME]){S.info=null;S.sel=selFor(u,{move:true});return ui()}
S.info=u.id;
// an armed soldier or a crewed machine in the base can be placed right away
if(u.yard&&!S.ready[ME]){S.sel=readyToPlace(u)?selFor(u):null}
if(u.yard&&S.ph==='dep'&&!isFlat()){const p=u.t==='sol'?'uni':'bld';if(PN!==p){PC.qty=1;FQ=1}PN=p} // M14: a click on a yard unit opens its tab (the unit box stays); on the field and in flat mode nothing changes
return ui()}
const hit=S.ph==='dep'?moduleHit(e):null;if(hit)return gotoMod(hit);
S.info=null;ui();
if(!S.sel||S.ph!=='dep'||SEAT===null||S.ready[ME])return;const[x,y]=pos(e),er=placeErr(x,y);if(er)return msg(er);if((WAIT||PEND)&&performance.now()-(WAIT?.at||0)<600)return; // one order at a time
if(S.sel.buy)buyMore(x,y);else putDown(x,y)}
cv.onclick=e=>{if(performance.now()>=NOCLICK)tap(e)};
// The unit view is a hologram panel over the unit (unit-holo.js), not a tablet view any more.
let IID=null,IPH=null;
function info(){const el=$('uholo');if(S.info!==IID){IID=S.info;IPH=S.ph}else if(S.info!==null&&S.ph!==IPH)S.info=null; // a new phase closes it
const u=S.info===null?null:units().find(u=>u.id===S.info);if(!u){S.info=null;el.hidden=true;setScreen();return}
const own=SEAT!==null&&u.team===ME;
// The enemy's research stays secret until a battle: show what the last one revealed.
const parts=unitInfo(ctx(!S.ready[ME]),u,{lv:Math.min(5,u.lv||1),battle:S.ph==='bat',yard:!!u.yard,name:own?SV?.callsigns?.[u.id]:'',own:own&&S.ph==='dep'&&!S.ready[ME],order:own&&S.ph==='bat'&&!REPLAY});
const body=el.querySelector('.uh-body');
parts.forEach((html,i)=>{const c=body.children[i];if(c.dataset.html!==html){c.innerHTML=html;c.dataset.html=html}});el.hidden=false;
placeHolo(el,R.projC(u.x,u.y,U[u.t].air?52:30),innerWidth,innerHeight,S.info);setScreen()}
const rename=id=>{const i=$('uholo').querySelector(`input[data-name="${id}"]`);if(i)act({type:'name',id,name:i.value})};
mountHolo(()=>{S.info=null;ui()});
$('uholo').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.n)return rename(JSON.parse(b.dataset.n));if(b.dataset.p){const v=yardUnits().find(x=>x.id===JSON.parse(b.dataset.p).id);if(v&&!S.ready[ME]&&(v.t==='sol'?!!v.w:v.crew.length>=U[v.t].crew)){S.sel={key:(v.t==='sol'?'s':'v')+v.id,t:v.t,w:v.w,id:v.id};S.info=null;info();ui()}return}const a=JSON.parse(b.dataset.a);act(a);if(a.type==='man')PEND=null; // the box stays open: its crew symbols fill up, Place follows
if(a.type==='sell'||a.type==='recall'){S.info=null;info()}};
$('uholo').onkeydown=e=>{if(e.key==='Enter'&&e.target.dataset.name)rename(Number(e.target.dataset.name))};
$('helpBtn').onclick=()=>{$('help').hidden=!$('help').hidden};
// Redo is gone (no button, no Ctrl+Y); Ctrl+Z undoes one step. Esc leaves the context view.
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;const k=e.key.toLowerCase();if(k==='escape'){GRP.clear();cancelPlacing();S.info=null;$('langMenu').hidden=true;$('optMenu').hidden=true;ui();return}
if(!(e.ctrlKey||e.metaKey)||S.ph!=='dep')return;if(k==='z'&&!e.shiftKey)keyAct('undo');else return;e.preventDefault()});
$('kReady').onclick=()=>keyAct('ready');$('kUndo').onclick=()=>keyAct('undo');$('kNew').onclick=()=>keyAct('new');$('kSpeed').onclick=()=>keyAct('speed');
// language menu (tools, top right)
$('langBtn').onclick=e=>{e.stopPropagation();$('optMenu').hidden=true;$('langMenu').hidden=!$('langMenu').hidden};
$('langMenu').onclick=e=>{const b=e.target.closest('button');if(b){$('langMenu').hidden=true;setLang(b.dataset.l)}};
addEventListener('click',e=>{if(!e.target.closest('#langBox'))$('langMenu').hidden=true});
$('finAgain').onclick=()=>{if(S.ph==='over')act({type:'restart'})};
$('finMenu').onclick=()=>{location.assign(location.pathname+location.search)}; // no #room in the address = the start screen (main menu)
$('finX').onclick=()=>{FINX=true;ui()};$('finShow').onclick=()=>{FINX=false;ui()};
$('inv').onclick=()=>{const url=location.href;const fb=()=>window.prompt(tr('inv'),url);if(navigator.clipboard)navigator.clipboard.writeText(url).then(()=>msg('copied'),fb);else fb()};
$('sp').onclick=()=>{S.spd=S.spd===1?2:S.spd===2?4:1;ui()};
$('skip').onclick=()=>{skip();ui()};
$('rep').onclick=replay;
$('find').onclick=async()=>{try{const own=S.ph==='lobby'&&SEAT!==null?'?own='+GAME:'';const r=await fetch('/api/match'+own,{method:'POST'});const{id}=await r.json();if(id===GAME)msg('searching');else location.hash=id}catch(e){msg('disc')}};

// ---------- rendering (three.js; the scene lives in render3d.js) ----------
const WR=[],CR=[],PT=[];let SHK=0,NOCLICK=0;
const R=createRenderer(cv);mountCameraKeys(R); // W A S D move, Q E turn the view (R F tilt, arrows and Home as before)
const ov=document.createElement('canvas');ov.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none';cv.after(ov);const ox=ov.getContext('2d');
// The target area of the own air strike, drawn onto the field.
function strikeRing(x,y){ox.beginPath();for(let i=0;i<=40;i++){const a=i/40*6.2832,p=R.projC(x+Math.cos(a)*STRIKE.r,y+Math.sin(a)*STRIKE.r,4);i?ox.lineTo(p[0],p[1]):ox.moveTo(p[0],p[1])}ox.fillStyle='rgba(255,80,40,.18)';ox.fill();ox.strokeStyle='#ff5028';ox.lineWidth=2;ox.stroke()}
// HP bars over the units (a flat overlay, always readable)
function bars(L){const w=cv.clientWidth,h=cv.clientHeight,d=Math.min(devicePixelRatio||1,2);
if(ov.width!==Math.round(w*d)||ov.height!==Math.round(h*d)){ov.width=Math.round(w*d);ov.height=Math.round(h*d)}
ox.setTransform(d,0,0,d,0,0);ox.clearRect(0,0,w,h);if(S.ph!=='bat'&&S.ph!=='dep')return;
if(S.ph==='bat')for(const u of grpUnits()){if(!R.inHolo(u.x,u.y))continue;const p=R.projC(u.x,u.y,U[u.t].air?32:2),r=(U[u.t].rad+7)*R.pxPerUnit(u.x,u.y,0);ox.strokeStyle=uiCol('#7ee0ff');ox.lineWidth=2;ox.beginPath();ox.ellipse(p[0],p[1],r,r*.6,0,0,7);ox.stroke()}
if(S.ph==='dep'&&SEAT!==null){const set=SV?.strike;if(set&&set.x!==undefined)strikeRing(set.x,set.y);if(S.sel&&S.sel.key==='strike'&&enemyHalf(S.mx)&&S.mx<=W&&S.my>=0&&S.my<=H)strikeRing(S.mx,S.my)}const z=.42*R.cam.zs*R.unitScale;
ox.font=`bold ${Math.max(9,Math.round(20*z))}px 'Courier New',monospace`;ox.textBaseline='middle'; // small life bars, they grow a little with the lens zoom
for(const u of L){if(!R.inHolo(u.x,u.y))continue;const p=R.projC(u.x,u.y,U[u.t].air?44:22),f=Math.max(0,S.ph==='bat'?u.hp/u.mh:u.hp??1);ox.fillStyle='#111';ox.fillRect(p[0]-14*z,p[1],28*z,5*z);ox.fillStyle=u.empty?'#9ca3af':u.team===ME?barColor(COL.own,true):barColor(COL.enemy,false);ox.fillRect(p[0]-14*z,p[1],28*z*f,5*z);
// veteran level I-V (one per battle survived)
{const l=Math.min(5,u.lv||1),t=ROMAN[l],x=p[0]+14*z+2,y=p[1]+2.5*z;if(l===5){const w=ox.measureText(t).width,hh=Math.max(9,Math.round(20*z));ox.fillStyle='#ff2a1f';ox.fillRect(x-2,y-hh*.55,w+4,hh*1.1)}else{ox.lineWidth=3;ox.strokeStyle='#000';ox.strokeText(t,x,y)}ox.fillStyle=LVC[l];ox.fillText(t,x,y)}}}
function pos(e){return R.pick(e.clientX,e.clientY)||[-1,-1]}
addEventListener('resize',R.resize);
cv.addEventListener('wheel',e=>{e.preventDefault();R.zoomAt(e.clientX,e.clientY,e.deltaY<0?1.12:1/1.12)},{passive:false});
cv.addEventListener('mousedown',e=>{if(e.button===1)e.preventDefault()});
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;const s=40;if(e.key==='ArrowLeft')R.orbit(R.cam.yawT-Math.PI/12,R.cam.tiltT);else if(e.key==='ArrowRight')R.orbit(R.cam.yawT+Math.PI/12,R.cam.tiltT);else if(e.key==='ArrowUp')R.orbit(R.cam.yawT,R.cam.tiltT+.1);else if(e.key==='ArrowDown')R.orbit(R.cam.yawT,R.cam.tiltT-.1);else return;e.preventDefault()});
let ob=null,omv=0;cv.addEventListener('mousedown',e=>{if(e.button===2){ob={x:e.clientX,y:e.clientY,yw:R.cam.yawT,tl:R.cam.tiltT};omv=0}});
addEventListener('mousemove',e=>{if(!ob)return;const dx=e.clientX-ob.x,dy=e.clientY-ob.y;if(Math.abs(dx)+Math.abs(dy)>4)omv=1;if(omv)R.orbit(ob.yw-dx*.008,ob.tl+dy*.006)});
// dragging with the left (after 6 px, a short click still places or selects) or middle button moves the pivot point on the hologram plane, at any zoom
// While deploying, a left drag draws a selection frame instead; Shift+drag or the middle button still move the view.
let pd=null,FR=null;const frame=document.createElement('div');frame.id='selbox';frame.hidden=true;frame.style.cssText='position:fixed;border:1px solid hsl(calc(197 + var(--ui-dh,0)) calc(100% * var(--ui-sat,1)) 75%);background:hsl(calc(197 + var(--ui-dh,0)) calc(100% * var(--ui-sat,1)) 66% / .16);pointer-events:none;z-index:5';document.body.appendChild(frame);
const canFrame=()=>SEAT!==null&&(S.ph==='bat'?!REPLAY:S.ph==='dep'&&!S.ready[ME]&&S.sel?.key!=='strike');
cv.addEventListener('mousedown',e=>{if(e.button===0&&!e.shiftKey&&canFrame()){e.preventDefault();FR={x0:e.clientX,y0:e.clientY,x:e.clientX,y:e.clientY,mv:false}}else if(e.button===0||e.button===1)pd={x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,mv:e.button===1}});
addEventListener('mousemove',e=>{if(!FR)return;FR.x=e.clientX;FR.y=e.clientY;if(!FR.mv&&Math.hypot(FR.x-FR.x0,FR.y-FR.y0)<6)return;FR.mv=true;frame.hidden=false;
Object.assign(frame.style,{left:Math.min(FR.x0,FR.x)+'px',top:Math.min(FR.y0,FR.y)+'px',width:Math.abs(FR.x-FR.x0)+'px',height:Math.abs(FR.y-FR.y0)+'px'})});
addEventListener('mouseup',()=>{const f=FR;FR=null;frame.hidden=true;if(!f||!f.mv)return;NOCLICK=performance.now()+300;if(!canFrame())return;
if(S.ph==='bat'){GRP=new Set(inFrame(f,[],fieldUnits(),(x,y,z)=>R.projC(x,y,z),ME));S.info=null;ordersBar();return}
const ids=inFrame(f,yardUnits(),S.ros[ME]||[],(x,y,z)=>R.projC(x,y,z),ME);if(!ids.length)return;cancelPlacing();S.info=null;S.sel=fromQueue(ids,ids.length,SV?.base||[],S.ros[ME]||[]);ui()});
addEventListener('mousemove',e=>{if(!pd)return;if(!pd.mv&&Math.hypot(e.clientX-pd.x,e.clientY-pd.y)<6)return;pd.mv=true;R.panPx(e.clientX-pd.lx,e.clientY-pd.ly,pd.lx,pd.ly);pd.lx=e.clientX;pd.ly=e.clientY;NOCLICK=performance.now()+400});
addEventListener('mouseup',()=>{if(pd&&pd.mv)NOCLICK=performance.now()+300;pd=null;ob=null});
cv.oncontextmenu=e=>{e.preventDefault();if(!omv&&!TP.size){GRP.clear();cancelPlacing();S.info=null;ui()}};
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;if(e.ctrlKey||e.metaKey)return;const k=e.key.toLowerCase();if(k==='r')R.orbit(R.cam.yawT,R.cam.tiltT+.1);else if(k==='f')R.orbit(R.cam.yawT,R.cam.tiltT-.1)});

// ---------- touch camera ----------
const TP=new Map();let TG=null;
const canvasPt=e=>({x:e.clientX,y:e.clientY});
function gesture(){const p=[...TP.values()];return p.length<2?{n:1,x:p[0].x,y:p[0].y}:{n:2,x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2,d:Math.hypot(p[1].x-p[0].x,p[1].y-p[0].y)||1,a:Math.atan2(p[1].y-p[0].y,p[1].x-p[0].x)}}
cv.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')return;cv.setPointerCapture(e.pointerId);TP.set(e.pointerId,canvasPt(e));TG={...gesture(),moved:TP.size>1};[S.mx,S.my]=TP.size===1?pos(e):[-1,-1]});
cv.addEventListener('pointermove',e=>{if(!TP.has(e.pointerId))return;TP.set(e.pointerId,canvasPt(e));const g=gesture(),dx=g.x-TG.x,dy=g.y-TG.y;
if(!TG.moved&&Math.hypot(dx,dy)<12)return;S.mx=S.my=-1;
if(g.n===1){R.orbit(R.cam.yawT-dx*.008,R.cam.tiltT+dy*.006)}else if(TG.n===2){R.panPx(dx,dy,TG.x,TG.y);R.zoomAt(g.x,g.y,g.d/TG.d);let da=g.a-TG.a;da=Math.atan2(Math.sin(da),Math.cos(da));R.cam.yawT+=da;R.cam.yaw+=da;R.orbit(R.cam.yawT,R.cam.tiltT+dy*.006)}
TG={...g,moved:true}});
function touchEnd(e){if(!TP.delete(e.pointerId))return;if(!TG.moved&&e.type==='pointerup')tap(e);NOCLICK=performance.now()+600;S.mx=S.my=-1;if(TP.size)TG={...gesture(),moved:true}}
cv.addEventListener('pointerup',touchEnd);cv.addEventListener('pointercancel',touchEnd);

// ---------- audio ----------
let AC=null,NB=null,MG=null,MUTE=false;const LS={},NT={sol:45,flak:80,dro:90,kol:70,mor:110,imp:45,tex:60,whi:180,die:50,boom:60,jet:500};
function au(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)();const n=AC.sampleRate,b=AC.createBuffer(1,n,n),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;NB=b;MG=AC.createGain();MG.gain.value=.5;const cp=AC.createDynamicsCompressor();MG.connect(cp);cp.connect(AC.destination)}catch(e){AC=null}}if(AC&&AC.state==='suspended')AC.resume();if(AC){MG.gain.value=.5*OPT.fx;MUSIC.start(AC)}return AC}
function nz(o,t0,dur,type,f,g,q){const s=AC.createBufferSource();s.buffer=NB;s.loop=true;const fl=AC.createBiquadFilter();fl.type=type;fl.frequency.value=f;if(q)fl.Q.value=q;const ga=AC.createGain();ga.gain.setValueAtTime(g,t0);ga.gain.exponentialRampToValueAtTime(.0008,t0+dur);s.connect(fl);fl.connect(ga);ga.connect(o);s.start(t0,Math.random()*.5);s.stop(t0+dur+.02)}
function tn(o,t0,dur,f0,f1,g,type){const s=AC.createOscillator();s.type=type||'sine';s.frequency.setValueAtTime(f0,t0);s.frequency.exponentialRampToValueAtTime(f1,t0+dur);const ga=AC.createGain();ga.gain.setValueAtTime(g,t0);ga.gain.exponentialRampToValueAtTime(.0008,t0+dur);s.connect(ga);ga.connect(o);s.start(t0);s.stop(t0+dur+.02)}
function sfx(k,x,y,T){if(MUTE||!AC||!MG)return;const now=AC.currentTime;if(now-(LS[k]||-9)<NT[k]/1000)return;LS[k]=now;
const sp=R.projC(x,y),sx=sp[0],sy=sp[1],vw=cv.clientWidth,vh=cv.clientHeight,on=sx>=0&&sx<=vw&&sy>=0&&sy<=vh,o=AC.createGain();o.gain.value=on?1:.3;const pn=AC.createStereoPanner();pn.pan.value=Math.max(-1,Math.min(1,(sx-vw/2)/(vw/2)))*.7;o.connect(pn);pn.connect(MG);const t=now+.005;
if(k==='sol'){nz(o,t,.07,'highpass',2200,.25);nz(o,t,.12,'bandpass',1100,.18,1);tn(o,t,.08,240,70,.12)}
else if(k==='dro'){for(let i=0;i<4;i++){const tt=t+i*.055;nz(o,tt,.04,'bandpass',1700,.16,2);tn(o,tt,.03,300,120,.06,'square')}}
else if(k==='flak'){for(let i=0;i<3;i++){const tt=t+i*.07;nz(o,tt,.08,'bandpass',900,.22,1.2);tn(o,tt,.07,180,70,.15)}}
else if(k==='kol'){nz(o,t,.05,'highpass',1500,.3);nz(o,t,.4,'lowpass',700,.55);tn(o,t,.45,95,32,.5)}
else if(k==='jet'){for(const[type,f0,f1,v]of[['bandpass',500,2600,.5],['lowpass',180,900,.6]]){const s=AC.createBufferSource();s.buffer=NB;s.loop=true;const fl=AC.createBiquadFilter();fl.type=type;fl.frequency.setValueAtTime(f0,t);fl.frequency.exponentialRampToValueAtTime(f1,t+1.3);fl.frequency.exponentialRampToValueAtTime(f0*.6,t+3.2);const ga=AC.createGain();ga.gain.setValueAtTime(.001,t);ga.gain.exponentialRampToValueAtTime(v,t+1.3);ga.gain.exponentialRampToValueAtTime(.001,t+3.3);s.connect(fl);fl.connect(ga);ga.connect(o);s.start(t);s.stop(t+3.4)}}
else if(k==='mor'){nz(o,t,.06,'highpass',1200,.25);nz(o,t,.7,'lowpass',450,.7);tn(o,t,.65,70,24,.65);nz(o,t+.12,.5,'lowpass',250,.3)}
else if(k==='imp'){nz(o,t,.9,'lowpass',900,.8);tn(o,t,.7,65,20,.7);nz(o,t,.12,'highpass',900,.3);for(let i=0;i<5;i++)nz(o,t+.1+Math.random()*.35,.07,'bandpass',2500,.1,1)}
else if(k==='tex'){nz(o,t,.08,'highpass',1300,.35);nz(o,t,.55,'lowpass',800,.75);tn(o,t,.45,80,26,.6);for(let i=0;i<3;i++)nz(o,t+.08+Math.random()*.25,.05,'bandpass',2400,.09,1)}
else if(k==='boom'){const m=T||1;nz(o,t,.1,'highpass',1500,.4);nz(o,t,1.2*m,'lowpass',700,.9*m);tn(o,t,1*m,60,18,.85*m);nz(o,t+.08,.5,'lowpass',1800,.35);nz(o,t+.35,.45,'lowpass',500,.45);tn(o,t+.35,.15,600,200,.1,'square');for(let i=0;i<6;i++)nz(o,t+.2+Math.random()*.7,.06,'bandpass',2200+Math.random()*1500,.09,1)}
else if(k==='die'){const f=1+(Math.random()-.5)*.3;nz(o,t,.14,'bandpass',1000,.16,1.5);const os=AC.createOscillator();os.type='sawtooth';os.frequency.setValueAtTime(210*f,t+.06);os.frequency.exponentialRampToValueAtTime(115*f,t+.72);const ga=AC.createGain();ga.gain.setValueAtTime(.0008,t+.06);ga.gain.linearRampToValueAtTime(.7,t+.14);ga.gain.exponentialRampToValueAtTime(.0008,t+.75);const f1=AC.createBiquadFilter();f1.type='bandpass';f1.frequency.value=730;f1.Q.value=5;const f2=AC.createBiquadFilter();f2.type='bandpass';f2.frequency.value=1090;f2.Q.value=6;const g2=AC.createGain();g2.gain.value=.6;os.connect(f1);os.connect(f2);f1.connect(ga);f2.connect(g2);g2.connect(ga);ga.connect(o);os.start(t+.06);os.stop(t+.78);nz(o,t+.45,.22,'lowpass',320,.4);tn(o,t+.45,.2,90,38,.4)}
else if(k==='whi'){const Tt=T||1,ts=t+Tt*ART_FA,d=Math.max(.3,Tt*(1-ART_FA)),te=ts+d;const s=AC.createOscillator();s.type='sine';s.frequency.setValueAtTime(1900,ts);s.frequency.exponentialRampToValueAtTime(650,te);const vb=AC.createOscillator(),vgn=AC.createGain();vb.frequency.value=7;vgn.gain.value=18;vb.connect(vgn);vgn.connect(s.frequency);const ga=AC.createGain();ga.gain.setValueAtTime(.0005,ts);ga.gain.exponentialRampToValueAtTime(.32,te-.02);ga.gain.linearRampToValueAtTime(.0005,te);s.connect(ga);ga.connect(o);const ns=AC.createBufferSource();ns.buffer=NB;ns.loop=true;const nf=AC.createBiquadFilter();nf.type='bandpass';nf.Q.value=3;nf.frequency.setValueAtTime(3200,ts);nf.frequency.exponentialRampToValueAtTime(1100,te);const ng=AC.createGain();ng.gain.setValueAtTime(.0005,ts);ng.gain.exponentialRampToValueAtTime(.16,te-.02);ng.gain.linearRampToValueAtTime(.0005,te);ns.connect(nf);nf.connect(ng);ng.connect(o);s.start(ts);vb.start(ts);ns.start(ts);s.stop(te+.02);vb.stop(te+.02);ns.stop(te+.02)}}
function fanfare(){if(MUTE||!AC||!MG)return;const t=AC.currentTime+.01,lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2600;lp.connect(MG);
for(const[at,f,d]of[[0,523,.11],[.13,659,.11],[.26,784,.34]]){for(const[m,v]of[[1,.2],[2,.07]]){const o=AC.createOscillator(),ga=AC.createGain();o.type='sawtooth';o.frequency.value=f*m;ga.gain.setValueAtTime(.0008,t+at);ga.gain.linearRampToValueAtTime(v,t+at+.02);ga.gain.setValueAtTime(v,t+at+d*.75);ga.gain.exponentialRampToValueAtTime(.0008,t+at+d);o.connect(ga);ga.connect(lp);o.start(t+at);o.stop(t+at+d+.02)}}}
function drumroll(){if(MUTE||!AC||!MG)return;const t=AC.currentTime+.01;for(let i=0;i<20;i++){const at=t+i*.032;nz(MG,at,.05,'highpass',1800,.1+i*.011);tn(MG,at,.03,230,170,.05)}
nz(MG,t+.68,.22,'highpass',1400,.6);tn(MG,t+.68,.16,240,120,.3)}
addEventListener('pointerdown',()=>{if(!MUTE)au()});
$('sn').onclick=()=>{MUTE=!MUTE;mix();ui();if(!MUTE)au()};
addEventListener('keydown',()=>{if(!MUTE)au()});

// ---------- options: volume and graphics, remembered in this browser ----------
const MUSIC=createMusic();
const num=(k,d)=>{const v=parseFloat(store.get(k));return v>=0&&v<=1?v:d};
const OPT={music:num('wf_vol_music',.6),fx:num('wf_vol_fx',1),res:num('wf_res',1)||1,shadows:store.get('wf_shadows')!=='0'};
function mix(){MUSIC.volume(MUTE?0:OPT.music);if(MG)MG.gain.value=.5*OPT.fx}
function gfx(){R.setQuality({scale:OPT.res,shadows:OPT.shadows})}
function initOptions(){
$('volMusic').value=Math.round(OPT.music*100);$('volFx').value=Math.round(OPT.fx*100);$('gfxRes').value=String(OPT.res);$('gfxShadows').checked=OPT.shadows;
$('volMusic').oninput=e=>{OPT.music=e.target.value/100;store.set('wf_vol_music',OPT.music);mix()};
$('volFx').oninput=e=>{OPT.fx=e.target.value/100;store.set('wf_vol_fx',OPT.fx);mix()};
$('gfxRes').onchange=e=>{OPT.res=Number(e.target.value);store.set('wf_res',OPT.res);gfx()};
$('gfxShadows').onchange=e=>{OPT.shadows=e.target.checked;store.set('wf_shadows',OPT.shadows?'1':'0');gfx()};
$('optBtn').onclick=e=>{e.stopPropagation();$('langMenu').hidden=true;$('optMenu').hidden=!$('optMenu').hidden};
addEventListener('click',e=>{if(!e.target.closest('#optBox'))$('optMenu').hidden=true});
mountColorPickers(store);mix();gfx()}

// ---------- corpses ----------
const CP=[];
function mkCp(u){const lh=u.lh,fd=(lh?Math.atan2(u.y-lh.y,u.x-lh.x):Math.random()*6.283)+(Math.random()-.5)*.7;if(CP.length>200)CP.shift();return{x:u.x,y:u.y,team:u.team,fd,t0:performance.now(),R:12+Math.random()*7,s:Array.from({length:8},()=>Math.random()),br:Array.from({length:12},()=>.72+Math.random()*.55)}}


// ---------- start ----------
// the renderer sizes itself on creation
// wide: a tab stays open (only another tab replaces it); flat: tapping the open tab folds it away to free the field. A tab click also leaves the context view.
const tgP=m=>{S.info=null;if(PN!==m){PC.qty=1;FQ=1}PN=isFlat()&&PN===m?null:m;ui()};
$('bUni').onclick=()=>tgP('uni');$('bBld').onclick=()=>tgP('bld');$('bFac').onclick=()=>tgP('fac');
initOptions();
applyLang();
boot().catch(err=>{console.error(err);msg('disc')});
setInterval(()=>{if(document.hidden)advance();timer();if(S.ph==='bat')ui()},500); // the battle screen shows the running time and unit counts
// For the browser test (test/e2e.mjs).
window.hexfront={send:(a)=>act(a),get cam(){return{yaw:R.cam.yawT,px:R.cam.px,py:R.cam.py}},get music(){return MUSIC.playing},get quality(){return R.quality()},get lead(){return LIVE?LIVE.lead||0:0},get yard(){return yardUnits()},get banners(){return BLOG},get income(){return incomeState},get state(){return S},get view(){return SV},get seat(){return SEAT},screen(x,y){return R.projC(x,y)},camera:()=>({zoom:R.cam.zoom,yaw:R.cam.yawT,tilt:R.cam.tiltT,px:R.cam.px,py:R.cam.py}),
// a desk key: its state (locked|armed|down|waiting|both|pressed|active) and the client rectangle of its button
key:(name='ready')=>{const b=$({ready:'kReady',speed:'kSpeed',undo:'kUndo',new:'kNew'}[name]),r=b&&b.getBoundingClientRect();return{state:KEYST[name],screen:r?{x:r.left,y:r.top,w:r.width,h:r.height}:null,flat:isFlat()}},keys:()=>({...KEYST})};
let LT=performance.now();
(function loop(){advance();const now=performance.now(),dt=Math.min(.05,(now-LT)/1000);LT=now;try{const Lu=units(),iu=S.info===null?null:Lu.find(u=>u.id===S.info),show=S.ph==='dep'&&S.sel&&S.sel.key!=='strike'&&SEAT!==null&&!S.ready[ME]&&ownHalf(S.mx)&&S.my>=0&&S.my<=H;
YARD.step(dt,now);R.frame({S,ME,workers:SV?.workers||[0,0],air:B?.bombs.length?{t:LIVE?LIVE.t:B.t,bombs:B.bombs}:null,L:[...fieldUnits(),...yardUnits(),...hulks()],CR,WR,CP,PT,dt,shk:SHK,ring:iu&&!iu.yard?{x:iu.x,y:iu.y,r:statsOf(iu.t,iu.w).r}:null,ghost:show?{t:S.sel.t,w:S.sel.w,x:S.mx,y:S.my,team:ME}:null});bars(fieldUnits());if(S.info!==null)info();ordersBar()}catch(err){console.error(err)}SHK=SHK>.2?SHK*.86:0;requestAnimationFrame(loop)})();

// Hexfront – real-time client (plan docs/packages/echtzeit-umbau-plan.md).
// The server (Durable Object) is only a relay: it keeps seed, start time and the log of orders. Both browsers run the same
// deterministic simulation (rt.js, sim.js) from that, so the field needs no per-frame traffic. Orders: click a card (hotbar.js),
// the units appear at the barracks every 20 s; emplacements (fortbar.js) are placed at once on the own half.
import{PERF,HQ}from'./perf.js';import{uiIcon,VIEW_NAMES}from'./ui-icons.js';
import{tidySoon}from'./tidy.js';import{fireKey}from'./sound-keys.js';import*as SLV from'./sound-levels.js';
import{pistolShot,preloadPistol}from'./pistol-sfx.js';
import{fleshHit,preloadFlesh}from'./flesh-sfx.js';
import{akShot,preloadAk}from'./ak-sfx.js';import{grenadierShot,grenadierHit,preloadGrenadier}from'./grenadier-sfx.js';
import{falShot,preloadFal}from'./fal-sfx.js';
import{gunShot,burstFire,loopFire,preloadGun}from'./autogun-sfx.js';
import{rpgFire,rpgBoom,preloadRpg}from'./rpg-sfx.js';
import{mortarFire,mortarFall,mortarBang,preloadMortar}from'./mortar-sfx.js';
import{zarShot,preloadZar}from'./zar-sfx.js';
import{ochotnikShot,preloadOchotnik}from'./ochotnik-sfx.js';
import{rsnShot,preloadRsn}from'./rsn-sfx.js';
import{fcoShot,preloadFco}from'./fco-sfx.js';
import{c4Beep,c4Boom,c4BoomReady,preloadC4}from'./c4-sfx.js';import{macheteHit,macheteSwing,preloadMachete}from'./machete-sfx.js';

import{mgShot,preloadMg}from'./mg-sfx.js';
import{miniFire,miniSpin,preloadMini}from'./mini-sfx.js';
import{rekShot,preloadRek}from'./rek-sfx.js';
import{babushkaRocket,babushkaHit,hitKitReady,preloadBabushka}from'./babushka-sfx.js';
import{mastodonShot,preloadMastodon}from'./mastodon-sfx.js';import{driveSound,preloadDrive,KINDS as DRV,LEVEL as DRVL,HOVER,bikeRev}from'./drive-sfx.js';import{vosLaunch,vosHit,vosRocketReady,preloadVosRocket}from'./vos-rocket-sfx.js';import{deathCry,preloadDeath}from'./death-sfx.js';import{mastodonHit,preloadMastodonHit}from'./mastodon-hit-sfx.js';import{kampfpanzerShot,preloadKampfpanzer}from'./kampfpanzer-sfx.js';import{javelinShot,javelinFlight,javelinHit,javelinHitReady,preloadJavelin}from'./javelin-sfx.js';import{strikeVoice,strikeApproach,strikeReady,preloadStrike}from'./strike-sfx.js';import{volgaLaunch,volgaHit,volgaReady,preloadVolga}from'./volga-sfx.js';import{dariaFlight,dariaBoom,dariaReady,preloadDaria}from'./daria-sfx.js';import{molotovHit,preloadMolotov}from'./molotov-sfx.js';import{sniperShot,preloadSniper}from'./sniper-sfx.js';import{playShock,preloadShock}from'./shock-sfx.js';import{playNuke,preloadNuke,playNukeWarning,playNukeHouse,preloadNukeWarning,hushNuke}from'./nuke-sfx.js';import{zarHit,preloadZarHit}from'./zar-hit-sfx.js';import{kpzHit,preloadKpzHit}from'./kampfpanzer-hit-sfx.js';import{bombFall,bombFallReady,preloadBombFall}from'./bomb-fall-sfx.js';import{playUpgrade,preloadUpgrade,upgradeSecs,upgradeStaticOut}from'./upgrade-sfx.js';
import{reloadFill,newReloadMemory}from'./reload-bar.js';
import{ASCEND_MS,createRenderer}from'./render3d.js';
import{unitStats,setUnitModel,CAMERA_ICON}from'./unit-stats.js';
import{unitBoosts,selectionGroups}from'./unit-boosts.js';import{classicLayout}from'./classic-layout.js';
import{cardName,skinOf}from'./rt-cards.js';
import{RADAR,beamAngle,radarScan,radarTrucks}from'./radar.js';
import{loadSkin}from'./skin.js';
import{isDark,current as COL,loadColors,barColor,ui as uiCol,setFoeColor,newMatchColors,onChange as onColor,setColor}from'./colors.js';
import{mountColorPickers}from'./color-picker.js';
import{mountCameraKeys}from'./camera-keys.js';
import{bossIn,bossBonusText}from'./houses.js';
import{FORT_KINDS,REPAIRABLE,UNITS,WEAPONS,sightOf,DT,ART_FA,STRIKE,statsOf,statsFor,armorOf,paxArmor,penOf,EMP,revealRadius,roofEye,gazeEye,HELI_SIGHT,GUNSHIP,NUKE,setDecoSource}from'./sim.js';import{MAP,setMap,themeOf}from'./map-theme.js';import{HELIS}from'./heli-sway.js';
import{decoLayout}from'./city3d.js';
import{goalOf,houseCounts}from'./houses.js';import{queueScale}from'./sq-scale.js';import{FH, FW,setFieldView}from'./field-view.js';
setDecoSource((c)=>c&&c.length?decoLayout(c):null); // the decoration the vehicles meet (palms stand, barrels are flattened): the same list in every browser
import{fogReach}from'./city.js';
import{buildFogGrid,fogGridAt}from'./fog.js';
import{createCardModel,modelOf}from'./card-model.js';
import{TIER,placesOf}from'./rt-cards.js';
import{hourAt}from'./day-hour.js';
import{PROBE,actOf,pointsMult}from'./probe.js';import{sitLife,sitSight}from'./situation.js';import{probeText,probeRow,dropTag,dropNote,dropGot,endLines}from'./probe-ui.js';import{CUP,sitPanel,sitNote,vetDraw,vetName}from'./situation-ui.js';import{NOW,nowCost,nowCount,nowPlaces}from'./probe-army.js';import{BOLT}from'./hotbar.js'; // the trial "supply drop and rising stakes", off unless the room chose it
import{ownName,setOwnName,editName,escName}from'./unit-names.js';import{ORDER,SQUAD,squadLine,squadSpots}from'./squad.js';import{SPW,truckBar,truckFoe,truckOf,truckOpen,truckRoom,truckShape,truckSplit}from'./spawn-truck.js';import{hasLevels,typeInfo}from'./type-levels.js';import{commanderBadges}from'./commander-ui.js';import{killable,onGrid,deployCheck,deployCost,fieldCount,fortUpCost,spawnExit,coolOf,gnssLockOf,maxQueueOf,queueTotal,refund,RT,fortCheck,points,front,strength,rtApply,rtPreview,fortZone,fortZoneFor,tickIn,rate,oilDemand,oilRate,chipRate,sample,sitePos,worksPos,clampSpawnY,own,playersOf,spawnRange,SPEEDS,buildPrice,gnssPrice,tacPrice,nukeBlock}from'./rt.js';
import{cardTip,buildTip}from'./card-tip.js';
import{cmdParse}from'./cmd.js';
import{houseWindow,houseWindowClick}from'./house-win.js';
import{complexOf,isRoofKey}from'./house-up.js';
import{researchTime}from'./research-tree.js';
import{researchTree,researchClick,drawLines,mountModel}from'./research-view.js';
import{BUILDINGS,yardbar,workerCard,yardClick,yardWindow,yardWindowClick,yardText}from'./yard.js';import{pctOf}from'./trade-win.js';import{draggable as winDrag,sizable as winSize,copyPos as winCopy,forget as winForget,resetLayout as uiReset}from'./winmgr.js';
import{WIRE}from'./wire.js';import{WALL,isWall,canMan,wallIndex,gridAt}from'./wall.js';import{plotsOf}from'./base-plot.js';
import{TUN}from'./tunnel.js';
import{cardPrice,chipPrice,FORT_CARDS,fortCards,UNIT_CARDS,unitOpen,fortOpen,unitPrice,unitChips,unitScrap}from'./rt-cards.js';
import{createSession}from'./rt-session.js';
import{idbStore}from'./snap-store.js';
import{botDue,botPeriod,botPlan,botReact}from'./rt-bot.js';
import{spinner,spinnerDone}from'./loader.js';import{openOptions}from'./options-menu.js';import{mountHotkeys,paintKeys}from'./hotkeys.js';import{hotbar,hotbarClick,spawnButton,sceneUrl}from'./hotbar.js';
import{fortbar,fortbarClick,tacbar,TAC_CARDS}from'./fortbar.js';
import{update as tabUpdate}from'./tablet.js';
import{FLAT_BELOW}from'./console.js';
import{showBanner}from'./banner.js';
import{matchStats,flatStats}from'./match-stats.js';
import{showMatchEnd,hideMatchEnd,setMatchAgain}from'./stats-view.js';
import{createMinimap,drawMinimap,setLineControl}from'./minimap.js';
import{DEMO}from'./menu-demo.js';import{SHOW}from'./unit-stage.js';
import{runTally}from'./tally.js';
import{runFinale,titleAt}from'./finale.js';import{pickFinale}from'./finale-pick.js';
import{prepareHighlight,runHighlight}from'./highlight.js';
import{createGunshipView}from'./gunship.js';
import{createTutorial}from'./tutorial.js';
import{gateUpdate,waitUpdate,spectUpdate}from'./waiting.js';
import{pickUpdate}from'./pick.js';
import{tacUpdate}from'./tac-pick.js';
import{vsHit,preloadVs}from'./vs-sfx.js';
import{vsUpdate,endedShow,endedHide,endedOpen,replayHud}from'./flow.js';
import{createMusic}from'./music.js';
import{selectedDesign}from'./flag-design.js';import{forbiddenIn}from'./flag-check.js';
import{setFlag}from'./flag-skin.js';
import{initGfxMenu}from'./gfx-menu.js';
import{waveList,waveCenter,createWaveBar}from'./wave-bar.js';import{createTacBar,stratUrl,tacKeyMode,barState,modeAction,rectSelect,selectAll,pruneSel,prunePend,drawTacHeads,drawSelRect}from'./tactic-bar.js';

const I18N={
de:{title:'No Man\'s Table',helpBtn:'Hilfe',
help:'Klick auf eine Karte unten: Einheit bestellen (Preis sofort abgebucht), Rechtsklick nimmt eine zurück. Alle 20 Sekunden erscheinen die bestellten Einheiten an der Kaserne und laufen von selbst los. Befestigungen: Karte anklicken, dann irgendwo zwischen dem eigenen Ende und der vordersten eigenen Bodeneinheit bauen (höchstens 10, je Art 3). Luftschlag: Karte anklicken, dann das Ziel. Wer mit einer Bodeneinheit das Gelände des Gegners betritt, gewinnt. Nach 30 Minuten gewinnt, wessen vorderste Bodeneinheit näher an der gegnerischen Basis steht. Am Ende wird die Kampfkraft gezählt: Punkte je Tier (1, 2, 3) mal Gebiet (eigenes Drittel ×1, Mitte ×1,5, Gegnerdrittel ×2, Durchbruch ×10, dazu +10 Siegbonus). Wer die Mitte hält, bekommt 10 % mehr Einkommen. Fahr- und Flugzeuge verbrauchen Öl: Bohrturm im Baumenü rechts bauen, per Klick ausbauen oder Öl verkaufen. Arbeiter im Hof erhöhen das Einkommen (jeder ist 10 % teurer). Der Pfeil am eigenen Ende legt fest, wo die nächste Welle herauskommt (ziehen).',

touch:'Kamera: ziehen = verschieben, Rechtsklick ziehen oder zwei Finger = drehen, Mausrad = zoomen, W A S D / Q E.',
nowfull:'Sofortbefehl: höchstens '+NOW.places+' Bestellplätze je Welle.',money:'Nicht genug Geld.',cmdup:'Commander befördert: ein Punkt zum Aufleveln einer Einheit.',point:'Kein freier Commander-Punkt.',cmdlv:'Stufe III gibt es ab Commander-Stufe 5.',lane:'Nur auf deiner Hälfte des Feldes.',bpick:'Neues Boss-Versteck: ein Haus anklicken, das du schon hältst (Esc bricht ab).',bmove:'Der Boss zieht aus und fährt zum neuen Haus.',bpickno:'Kein gültiges Haus: es muss eins sein, das du hältst.',busy:'Es laufen schon zwei Forschungen: höchstens zwei zur selben Zeit.',junta:'Gesperrt: La Familia braucht „Narco-Junta“ im Forschungsbaum (Tier III Fahrzeuge und Artillerie).',chips:'Nicht genug Mikrochips.',scrap:'Nicht genug Schrott: Nunca Voltar sammelt ihn aus Fahrzeugwracks.',walls:'Höchstens '+WALL.max+' Blöcke Sandsäcke und HESCO.',taken:'Dieses Feld ist schon bebaut.',manned:'Diese Stellung ist schon besetzt.',nopost:'Keine freie Sandsack- oder HESCO-Stellung.',spwone:'Du hast schon einen Spawn-LKW.',spwlock:'Der nächste Spawn-LKW ist erst 90 s nach dem Verlust bestellbar.',spwfar:'Zu weit vorn: Der Spawn-LKW lässt sich nur bis zur Feldmitte aufbauen.',spwfoe:'Gegner zu nah: Im Umkreis von 900 darf keiner stehen.',fieldfull:'Das Feld ist voll: höchstens '+SQUAD.cap+' eigene Einheiten.',squadfull:'Die Warteschlange ist voll.',queue:'Kein Platz mehr in der Bestellung: 30 Plätze, Tier I belegt 1, Tier II 3, Tier III 5, Tier IV 7.',paused:'Pausiert: Befehle gehen erst nach der Pause.',pause:'Pause',resume:'Weiter (P)',pauseBot:'Läuft weiter, sobald du willst.',workers:'Höchstens 50 Arbeiter.',built:'Schon gebaut.',own:'Nur ein Haus, das du hältst, lässt sich ausbauen.',oil:'Nicht genug Öl.',dry:'Öl leer: Fahrzeuge stehen, Helikopter stürzen ab!',nukeused:'Die Atombombe gibt es nur einmal je Spiel.',cool:'Lädt noch nach (60 s nach jedem Einsatz).',gnsslock:'GNSS: erst 60 s nach dem letzten Kaufen oder Kündigen wieder umschaltbar.',gnssOff:'GNSS-Lizenz beendet: kein Geld mehr. Die gegnerische Hälfte ist wieder geheim.',forts:'Höchstens '+RT.maxForts+' Befestigungen.',pool:'Den Pool gibt es nur auf dem Haus mit dem Bossversteck.',depot:'Du hast schon ein Schmuggler-Lager.',kind:'Höchstens '+RT.maxPerFort+' Befestigungen je Art.',half:'Nur zwischen eigenem Ende und vorderster eigener Bodeneinheit.',long:'Der Tunnel darf höchstens 3000 lang sein.',short:'Der Tunnel muss mindestens 200 lang sein.',faction:'Das gehört einer anderen Fraktion.',bad:'Das geht nicht.',over:'Das Spiel ist vorbei.',spect:'Du schaust nur zu.',disc:'Verbindung verloren …',copied:'Link kopiert.',searching:'Suche Gegner …',inv:'Link zum Einladen',bWon:'Sieg!',bLost:'Niederlage',bStart:'Los!'},
en:{title:'No Man\'s Table',helpBtn:'Help',
help:'Click a card at the bottom to order a unit (the price is charged at once), right click takes one back. Every 20 seconds the ordered units appear at the barracks and start walking on their own. Fortifications (on the battlefield): click a card, then build anywhere between your end and your foremost ground unit (at most 10, 3 of a kind). Air strike: click the card, then the target. Whoever steps onto the enemy ground with a ground unit wins. After 30 minutes, whoever\'s foremost ground unit is closer to the enemy base wins. At the end the combat strength is counted: points per tier (1, 2, 3) times territory (own third ×1, middle ×1.5, enemy third ×2, breakthrough ×10, plus a +10 victory bonus). Whoever holds the middle earns 10 % more income. Vehicles and aircraft burn oil: build the oil tower in the menu on the right, click it to upgrade or sell oil. Workers in the yard raise your income (each one costs 10 % more). The arrow on your end line sets where the next wave comes out (drag it).',
touch:'Camera: drag = move, right drag or two fingers = turn, wheel = zoom, W A S D / Q E.',
nowfull:'Instant order: at most '+NOW.places+' places per wave.',money:'Not enough money.',cmdup:'Commander promoted: one point to upgrade a unit.',point:'No free commander point.',cmdlv:'Level III needs commander level 5.',lane:'Only on your half of the field.',bpick:'New boss hideout: click a house you already hold (Esc cancels).',bmove:'The boss moves out and drives to the new house.',bpickno:'Not a valid house: it must be one you hold.',busy:'Two researches are already running: at most two at a time.',junta:'Locked: the Cartel needs “Narco junta” in the research tree (tier III vehicles and artillery).',chips:'Not enough microchips.',scrap:'Not enough scrap: Nunca Voltar collects it from vehicle wrecks.',walls:'At most '+WALL.max+' blocks of sandbags and HESCO.',taken:'This cell is already built on.',manned:'This position is already manned.',nopost:'No free sandbag or HESCO position.',spwone:'You already have a spawn truck.',spwlock:'The next spawn truck can be ordered 90 s after the loss.',spwfar:'Too far ahead: the spawn truck can only be set up as far as the middle of the field.',spwfoe:'Enemy too close: none may be within 900.',fieldfull:'The field is full: at most '+SQUAD.cap+' own units.',squadfull:'The queue is full.',queue:'No room left in the order: 30 places, tier I takes 1, tier II 3, tier III 5, tier IV 7.',paused:'Paused: orders go after the pause.',pause:'Pause',resume:'Resume (P)',pauseBot:'Goes on whenever you like.',workers:'At most 50 workers.',built:'Already built.',own:'Only a house you hold can be upgraded.',oil:'Not enough oil.',dry:'Out of oil: vehicles stop, helicopters crash!',nukeused:'The atom bomb can be used only once per match.',cool:'Still reloading (60 s after each use).',gnsslock:'GNSS: can only be switched again 60 s after the last order or cancellation.',gnssOff:'GNSS licence ended: out of money. The enemy half is classified again.',forts:'At most '+RT.maxForts+' emplacements.',pool:'The pool only goes on the house with the boss hideout.',depot:'You already have a smuggler warehouse.',kind:'At most '+RT.maxPerFort+' emplacements of a kind.',half:'Only between your end and your foremost ground unit.',long:'A tunnel can be 3000 long at most.',short:'A tunnel must be at least 200 long.',faction:'That belongs to another faction.',bad:'That is not possible.',over:'The game is over.',spect:'You are only watching.',disc:'Connection lost …',copied:'Link copied.',searching:'Looking for an opponent …',inv:'Link to invite',bWon:'Victory!',bLost:'Defeat',bStart:'Go!'}};
const $=id=>document.getElementById(id);
const on=(id,ev,fn)=>{const e=$(id);if(e)e[ev]=fn};
const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
loadSkin();loadColors(store);let colorTimer=0;onColor(k=>{if(k!=='own')return;clearTimeout(colorTimer);colorTimer=setTimeout(()=>{if(SEAT!==null)send({type:'color',color:COL.own})},400)});
let LANG=(()=>{try{const v=localStorage.getItem('wf_lang');if(I18N[v])return v}catch(e){}const n=(navigator.language||'').toLowerCase();return n.startsWith('de')?'de':'en'})();
const tr=k=>I18N[LANG][k];
const cv=$('cv'),U=UNITS;
const isFlat=()=>innerWidth<FLAT_BELOW;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');

// ---------- state ----------
const SESS=createSession(undefined,idbStore());
let WROT=0,JOINED=false,TUTNAME='',WS=null,GAME=null,SEAT=null,ME=0/* my side: whom I fight for, fog, colours */,PL=0/* me as a player: money, buildings, orders; one against one the same number (V586) */,GATE=false,BOTREQ=null,DUOREQ=false,ALTREQ=false,ROOMALT=false,PLACING=null,PEND=[],SENT_OVER=false,YW=null,SPAWN=null,AD=false,WASDRY=false,MK=null,MSGT=0,LASTSIG='';
const S={ph:'lobby',fl:new Map(),fx:[],sh:[],bu:[],up:[],mx:-1,my:-1};
const B=()=>SESS.b;
if(location.search.includes('debug'))window.__hf={get WR(){return WR},get PT(){return PT},get wreck(){return wreck},SESS,B,order:x=>order(x),R:()=>R,houseAt:(x,y)=>houseAt(x,y)}; // development only (?debug): lets a test script look at and drive the running match
const DU=()=>SESS.names.length===4; // two against two
const nameOf=t=>{const n=(DU()?[t,t+2]:[t]).map(i=>SESS.names[i]).filter(Boolean);return n.length===2&&n[0]===n[1]?'2 × '+n[0]:n.join(' + ')}; // the name of a side: both partners
const isMine=u=>own(u)===PL; // the partner's units are friends, but he commands them
const facOf=t=>{const f=B()?.factions;return f?.[t===ME?PL:t]??null};
const humans=()=>SESS.names.map((n,i)=>i).filter(i=>SESS.names[i]&&!SESS.bots[i]);
const solo=()=>SESS.bots.some(Boolean)&&humans().length<2; // one human alone with bots
const baseYaw=()=>ME?Math.PI:0;

// ---------- language, messages ----------
function applyLang(){document.documentElement.lang=LANG;document.title=tr('title');$('help').innerHTML=tr('help')+'<br>'+tr('touch');const h=$('helpBtn');if(h){h.title=tr('helpBtn');if(!h.dataset.ic){h.dataset.ic='1';h.innerHTML=uiIcon('help',22)}}ui()}
function setLang(l){if(!I18N[l])return;LANG=l;try{localStorage.setItem('wf_lang',l)}catch(e){}applyLang()}
// Messages are toasts in the tablet head; they fade after about 3 s.
function msg(k,extra){MK=k;const el=$('msg');if(el){el.textContent=extra?(tr(k)||tr('bad')).replace(/\.$/,'')+' · '+extra:(tr(k)||tr('bad'));el.className=(LACK_RES[k]?'lack ':'')+'res-'+k;void el.offsetWidth;el.classList.add('pop')}clearTimeout(MSGT);if(k!=='disc')MSGT=setTimeout(()=>{MK=null;if(el){el.textContent='';el.className=''}},LACK_RES[k]||k==='dry'?3600:3200)}
const LACK_RES={money:1,chips:1,scrap:1}; // an order that failed for lack of this resource: the message names it and the amount, the display and the producing building flash once

// ---------- connection ----------
// the backdrop of the menu and the lobby: a real field with a bot battle (menu-demo.js), only for people (not for automated browsers, unless ?start or ?demo)
const DEMO_OK=!(navigator.webdriver&&!/[?&](start|demo)\b/.test(location.search))&&!/[?&]nodemo\b/.test(location.search);
async function boot(){let id=location.hash.slice(1).toLowerCase();
if(DEMO_OK){if(window.HFStart&&!/^[a-z0-9]{6,32}$/.test(id)){setTimeout(()=>{if(!menuCovered())DEMO.start()},1500)}else DEMO.start()}
requestAnimationFrame(()=>requestAnimationFrame(()=>document.documentElement.classList.add('ready')));setTimeout(()=>document.documentElement.classList.add('ready'),4000);/* interface appears once the page is built (index.html) */if(!/^[a-z0-9]{6,32}$/.test(id)){document.body.classList.add('menu');const ch=window.HFStart?await window.HFStart():{mode:'invite'};document.body.classList.remove('menu');
try{sessionStorage.setItem('hf_ranked',ch.mode==='match'&&ch.ranked?'1':'0')}catch(e){}{const l=localStorage.getItem('wf_lang'),de=l?l==='de':(navigator.language||'').startsWith('de');spinner(ch.mode==='match'?(de?'SPIEL WIRD GESUCHT':'LOOKING FOR A MATCH'):(de?'SPIEL WIRD VORBEREITET':'SETTING UP THE MATCH'),de?'Einen Moment …':'One moment …')}const r=await fetch(ch.mode==='match'?'/api/match'+(ch.ranked?'?ranked=1':''):'/api/games',{method:'POST'});const rj=await r.json();if(!rj.id){alert(ch.ranked?'Ranked ist mit diesem Konto nicht möglich. / Ranked is not available for this account.':'Error');location.reload();throw new Error('match')}id=rj.id;if(ch.mode==='bot')BOTREQ=ch.level;DUOREQ=ch.mode==='duo';ALTREQ=!!ch.alt;if(ch.mode==='tutorial'){BOTREQ='tutorial';TUTNAME=ch.name||'Spieler'}history.replaceState(null,'','#'+id)}
GAME=id;LDJ=performance.now();try{if(!R3){const d=DUOREQ||sessionStorage.getItem('hf_wide')===id,l=ALTREQ||sessionStorage.getItem('hf_long')===id;if(d||l)setFieldView(d?RT.hDuo:l?RT.hAlt:RT.h,l?RT.wAlt:RT.w)}}catch(e){}
if(store.get('wf_name')||BOTREQ==='tutorial'){connect();return}
GATE=true;ui()}
function connect(){const proto=location.protocol==='https:'?'wss':'ws';WS=new WebSocket(`${proto}://${location.host}/api/games/${GAME}/ws`);
WS.onopen=()=>{WS.send(JSON.stringify({type:'join',...(DUOREQ?{size:4}:{}),...(ALTREQ?{alt:true}:{}),color:COL.own,name:store.get('wf_name')||TUTNAME||'',token:store.get('wf_token:'+GAME)||undefined}));const fd=selectedDesign(forbiddenIn);if(fd)WS.send(JSON.stringify({type:'flag',flag:fd}))};
WS.onmessage=e=>{const m=JSON.parse(e.data);
if(LDQ){LDQ.push(m);return}/* the loading screen is up: keep the order of the messages until the field is built */
if(m.type==='state'&&m.state.ph==='play'&&m.state.loading&&S.ph!=='bat'&&SEAT!==null&&!LDGO){LDQ=[m];LDE.hidden=false;LDE.firstChild.textContent=LANG==='de'?'SPIELFELD WIRD AUFGEBAUT':'BUILDING THE FIELD';LDE.children[1].textContent=LANG==='de'?'Einen Moment …':'One moment …';LOADSENT=false;requestAnimationFrame(()=>setTimeout(()=>{const q=LDQ;LDQ=null;LDGO=true;try{for(const x of q)WS.onmessage({data:JSON.stringify(x)})}finally{LDGO=false}},30));return}
if(m.type==='joined'){REDIAL=0;JOINED=true;if(BOTREQ&&m.seat!==null){send({type:'bot',level:BOTREQ,lang:LANG});BOTREQ=null}if(m.token)store.set('wf_token:'+GAME,m.token);SEAT=m.seat;PL=SEAT===null?0:SEAT;ME=PL&1;fieldFor(m.size,m.alt);ROOMALT=!!m.alt;R.snapYaw(baseYaw());R.setSeat(ME);if(MK==='disc'){MK=null;$('msg').textContent=''}}
else if(m.type==='state')onState(m.state);
else if(m.type==='act')onAct(m.entry);
else if(m.type==='error'){PEND=[];SPAWN=null;msg(m.code)}};
WS.onclose=()=>{PEND=[];SPAWN=null;msg('disc');redial()}}
/* Reconnect (Cloudflare Free plan, docs/packages/cloudflare-sparen.md V3): the first try after 2 s as before, then the pause doubles up to 60 s; a hidden tab waits until it is visible again. A stuck tab made 43,200 requests a day, now at most about 1,440. */
let REDIAL=0,REDIALT=0;function redial(){clearTimeout(REDIALT);const go=()=>{document.removeEventListener('visibilitychange',vis);clearTimeout(REDIALT);connect()},vis=()=>{if(!document.hidden)go()};const wait=Math.min(60000,2000*2**REDIAL);REDIAL++;REDIALT=setTimeout(()=>{if(document.hidden)document.addEventListener('visibilitychange',vis);else go()},wait)}
function send(m){if(WS&&WS.readyState===1)WS.send(JSON.stringify(m))}

function resetField(){R.debrisClear?.();R.bomb?.clear();R.rocket?.clear();TR.length=0;LASTTR.clear();WR.length=0;CR.length=0;CP.length=0;PT.length=0;S.fl.clear();S.fx=[];S.sh=[];S.bu=[];S.na=[];S.mi=[];S.up=[]}
let ENDSEEN=false,REPDONE=false,ENDWAIT=0;
let TALLY=null,HL=null;
const stopTally=()=>{MUSIC.endLeave();TALLY?.stop();TALLY=null;HL?.stop();HL=null;FIN?.stop();FIN=null};
// after the win banner: the living units are counted on the field, then the page with the figures
function tallyEnd(){const b=B();if(!b||SEAT===null)return;if(TUT.active)return showEnd();au();MUSIC.endBriefing();finalePrep();R.reset();R.orbit(R.cam.yawT,.86); // a steeper, map-like view for the briefing
const names=[nameOf(0),nameOf(1)],colors=[0,1].map(t=>t===ME?barColor(COL.own,true):barColor(COL.enemy,false));
// the key moment is looked for while the briefing runs
const prepared=prepareHighlight(SESS.seed,b.log,b.tick,{factions:SESS.factions,tactics:SESS.tactics,probe:SESS.probe,alt:SESS.alt},SESS.record(b)).catch(e=>(console.error(e),null));
TALLY=runTally({b,lang:LANG,names,colors,
project:(x,y,z)=>R.projC(x,y,z),sim:k=>R.sim(k),focus:(x,y,z)=>R.focus(x,y,z),sound:tallySound,onDone:skipped=>{TALLY=null;R.reset();if(skipped)return finale(); // skipping the analysis still plays the closing scene
keyMoment(prepared,names,colors)}})}
function keyMoment(prepared,names,colors){
HL=runHighlight({lang:LANG,names,colors,winner:B()?.winner??0,prepared,sim:k=>R.sim(k),sound:tallySound,
field:{show:b=>{resetField();SESS.film(b)},seek:t=>SESS.seek(t),clear:()=>{if(SESS.real){resetField();SESS.film(null)}}},
camera:{focus:(x,y,z)=>R.focus(x,y,z),orbit:(y,t)=>R.orbit(y,t),get yaw(){return R.cam.yawT},project:(x,y,z)=>R.projC(x,y,z)},
onDone:()=>{HL=null;R.reset();finale()}})}
// the closing scene (finale.js, finale-scenes.js): the table with the two generals, the aliens or the baby, then the statistics
let FINTRK=null;/* the sound of the scene, worked out while the briefing runs */
async function finalePrep(){FINTRK=null;const kind=pickFinale(store.get('wf_finale_last'),Math.random(),location.search);try{await R.finalePrep(kind);const S=R.finaleScene;if(S.sound){const m=await import('./finale-sound.js');FINTRK={S,m,buf:await m.renderTrack(S.sound,S,AC?.sampleRate)}}}catch(e){console.error(e)}}
function finale(){if(/[?&]nofinale\b/.test(location.search)){MUSIC.endLeave();return showEnd()}const FS=R.finaleScene;store.set('wf_finale_last',FS.sound||'generals');MUSIC.endTitle(titleAt(FS));FIN=runFinale({lang:LANG,scene:FS,track:FINTRK?.S===FS&&!MUTE&&AC&&MG?FINTRK.m.playTrack(AC,kb('ev:tally.laugh'),FINTRK.buf):null,R:{finale:(t,c)=>R.finale(t,c),sim:k=>R.sim(k)},colors:[barColor(COL.own,true),barColor(COL.enemy,false)].map((c,i)=>c||[COL.own,COL.enemy][i]),sound:tallySound,keep:true,skip:SESS.probe&&store.get('wf_finale')==='1',onDone:skipped=>{FIN=null;store.set('wf_finale','1');if(skipped)MUSIC.endLeave();showEnd()}})}
let FIN=null;
function tallySound(kind,k){return tallySound0(kind,k,kb('ev:tally.'+kind))}function tallySound0(kind,k,MG){if(MUTE||!AC||!MG)return;const t=AC.currentTime+.01,o=AC.createGain();o.connect(MG);
if(kind==='count'){const f=k>.9?1760:k>.7?1480:1240;tn(o,t,.045,f,f,.09,'sine');nz(o,t,.012,'highpass',6500,.1)} // a data blip
else if(kind==='reveal'){tn(o,t,1.8,55,220,.16,'sine');tn(o,t,1.8,110,440,.06,'triangle');nz(o,t,1.9,'bandpass',900,.1,.6);nz(o,t+1.7,.25,'highpass',5000,.08)} // the model being uncovered
else if(kind==='through'){for(const d of[0,.3])tn(o,t+d,.2,520,515,.16,'square');tn(o,t,1.6,48,30,.8);nz(o,t,.9,'lowpass',220,.5)} // an alert over a deep pulse
else if(kind==='bonus'){tn(o,t,.12,660,660,.12,'sine');tn(o,t+.14,.3,990,990,.12,'sine');tn(o,t,.6,65,50,.4)} // confirmed
else if(kind==='finale-dissolve'){nz(o,t,2.4,'bandpass',1800,.12,.8);tn(o,t,2.4,300,900,.05,'sine');for(let i=0;i<14;i++)nz(o,t+i*.17,.04,'highpass',5200,.05)} // the simulation crackles away
else if(kind==='laugh'){for(const[f,at,vol]of[[150,0,.1],[112,.18,.09]])for(let i=0;i<11;i++){const s=t+at+i*.19+(i>6?.06:0),v=vol*(1-i*.05);tn(o,s,.13,f*(1.15-i*.01),f*.82,v,'sawtooth');nz(o,s,.12,'bandpass',900+(i%3)*160,v*1.1,2.2)}} // two men laughing: bursts of a throat tone through a mouth-shaped filter
else{for(const f of[65,98,130])tn(o,t,2.6,f,f,.13,'triangle');tn(o,t,.9,70,35,.6);tn(o,t+.05,1.4,523,523,.04,'sine')}} // the finding: a low held chord
function showEnd(){AGK='';const b=B();if(!b||SEAT===null)return;if(TUT.active){TUT.finish(SESS.winner===ME);return}const[s0,s1]=matchStats(b);
showMatchEnd({lang:LANG,players:DU()?[PL,PL^2,(PL&1)^1,((PL&1)^1)+2].map(p=>({name:SESS.names[p]||'–',you:p===PL,foe:(p&1)!==ME,fac:b.factions[p],flat:flatStats(b,p)})):null,series:[...b.series,sample(b)],events:b.events,seat:ME,points:{me:Math.floor(b.town[ME]),foe:Math.floor(b.town[1-ME])},goal:goalOf(b),kind:SESS.winner===ME?'won':SESS.winner===null?'over':'lost',me:ME?s1:s0,foe:ME?s0:s1,meName:nameOf(ME),foeName:nameOf(1-ME),secs:b.tick/60,
...(SESS.probe?{lines:endLines(b,{lang:LANG,me:ME,winner:SESS.winner,wins:SESS.series}),onOther:()=>{if(S.ph==='over')send({type:'restart',keep:false})}}:{}),/* Classic: "again" keeps faction and strikes, the button beside it goes to the pick */
keep:!solo(),onAgain:()=>{if(S.ph==='over')send({type:'restart',cancel:!!SESS.again[SEAT],...(SESS.probe?{keep:true}:{})})},onMenu:toMenu,onReplay:()=>{if(SESS.startReplay()){resetField();CDW=false}},onField:()=>{}})}
const toMenu=()=>location.assign(location.pathname+location.search);
// always there outside the start menu (top left, above every overlay); in a running match the first click only asks
const MB=document.createElement('button');MB.id='menubtn';MB.type='button';MB.hidden=true;document.body.append(MB);let MBASK=0;
// the way out of a game, top left: a door, no word (Bene 23.12.2026)
const EXIT_IC='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h5v16h-5M15 12H4M8 7.500L3.500 12 8 16.500"/></svg>';
function menuBtn(){MB.hidden=!GAME;
const t=MBASK?(LANG==='de'?'Match verlassen?':'Leave match?'):'',k=LANG+t;if(MB.dataset.k===k)return;MB.dataset.k=k;MB.innerHTML=EXIT_IC+(t?'<span>'+t+'</span>':'');MB.title=LANG==='de'?'Match verlassen':'Leave match';MB.setAttribute('aria-label',t||MB.title)}
MB.onclick=()=>{if(MBASK||SEAT===null||SESS.ph!=='play'||SESS.replaying)return toMenu();MBASK=setTimeout(()=>{MBASK=0;menuBtn()},3000);menuBtn()};
// ---------- analysis view: the model view of the briefing at the end, on demand (button beside the menu button, top left) ----------
// Everything fogged stays out of it: the scene never holds enemy units, buildings or wrecks under the fog (HID, fogMask), the model view only redraws what is there.
const VB=document.createElement('button');VB.id='viewbtn';VB.type='button';VB.hidden=true;document.body.append(VB);let SIMV=false,VBSIG='';
// camera modes (keys 1 to 4, buttons top left): 1 normal, 2 analysis (model view), 3 action (the camera floats to where damage happens, else to the foremost own unit; a place is kept 5 s at least), 4 cinema (close shots of the hardest hits, slow orbit)
let CAMM=1;const CBS=[1,3,4].map(n=>{const e=document.createElement('button');e.className='cambtn';e.type='button';e.hidden=true;e.dataset.m=n;e.onclick=()=>setCamMode(n);document.body.append(e);return e});
const CAMBTN={1:CBS[0],2:VB,3:CBS[1],4:CBS[2]};
function setSimV(on){if(on===SIMV)return;SIMV=on;if(!TALLY&&!HL&&!GUNV)R.sim(on?1:0)}
function camPaint(){for(const m of[1,2,3,4]){const e=CAMBTN[m];e.classList.toggle('on',m===CAMM);e.setAttribute('aria-pressed',m===CAMM?'true':'false')}}
function setCamMode(m,keep){if(m===2&&CAMM===2)m=1;if(m===CAMM)return;const was=CAMM;CAMM=m;setSimV(m===2);CAMA.hold=0;CAMA.shot=-1;CAMA.on=0;CAMA.cz=2.7;CAMA.vx=0;CAMA.vy=0;if(m>2)CAMA.yaw0=R.cam.yawT;if(was>2&&m<3&&!keep)dispatchEvent(new KeyboardEvent('keydown',{key:'Home'}));camPaint()}
VB.onclick=()=>setCamMode(2);
for(const e of Object.values(CAMBTN))e.onmousedown=v=>v.preventDefault(); // a mouse click leaves no focus behind: Space and Enter stay with the game
// damage seen per frame: a hit is where a unit lost hit points (w = how many)
const CAMA={seen:new Map(),hits:[],hold:0,x:0,y:0,cx:0,cy:0,vx:0,vy:0,zs:3,ts:.5,ys:0,cz:2.7,last:0,on:0,start:0,shot:-1,t0:0,yaw0:0,tilt:0.5};
function camHits(b,now){const sn=CAMA.seen;for(const u of b.units){if(u.home||u.ghost||HID.has(u)){sn.delete(u.id);continue}const p=sn.get(u.id);if(u.dead){if(p>0)CAMA.hits.push({x:u.x,y:u.y,w:p,t:now});sn.delete(u.id);continue}if(p!==undefined&&u.hp<p-.5)CAMA.hits.push({x:u.x,y:u.y,w:p-u.hp,t:now});sn.set(u.id,u.hp)}CAMA.hits=CAMA.hits.filter(h=>now-h.t<9000)}
// the place with the most damage in the last 3.5 s (weighted, neighbours within 450 count together); null when it is quiet
function camHot(now,span,rad=450){let best=null,bs=0;for(const h of CAMA.hits){if(now-h.t>span)continue;let sc=0,sx=0,sy=0;for(const g of CAMA.hits){if(now-g.t>span||Math.hypot(g.x-h.x,g.y-h.y)>rad)continue;const w=g.w*(1-(now-g.t)/(span*1.3));sc+=w;sx+=g.x*w;sy+=g.y*w}if(sc>bs){bs=sc;best={x:sx/sc,y:sy/sc,w:sc}}}return best}
function camFront(b){let best=null,f=-1e9;for(const u of b.units){if(u.team!==ME||u.dead||u.home||u.ghost||u.t==='wire'||HID.has(u)||UNITS[u.t].fixed)continue;const v=ME===0?u.x:-u.x;if(v>f){f=v;best=u}}return best?{x:best.x,y:best.y}:null}
// the camera of the modes 3 and 4 never jumps (Ben 19.12.2026): the place it looks at (CAMA.x/y) may change at once, what it shows (CAMA.cx/cy/cz) follows with a limited speed and a smooth ease every frame
function camGlide(now,tau,vmax,acc){const dt=Math.min(.1,Math.max(0,(now-CAMA.last)/1000));CAMA.last=now;if(!CAMA.on){CAMA.on=1;CAMA.cx=CAMA.x;CAMA.cy=CAMA.y;CAMA.vx=0;CAMA.vy=0}const dx=CAMA.x-CAMA.cx,dy=CAMA.y-CAMA.cy,d=Math.hypot(dx,dy),sp=d>.01?Math.min(d/tau,vmax):0,k=Math.min(1,dt/acc);CAMA.vx+=((d>.01?dx/d*sp:0)-CAMA.vx)*k;CAMA.vy+=((d>.01?dy/d*sp:0)-CAMA.vy)*k;CAMA.cx+=CAMA.vx*dt;CAMA.cy+=CAMA.vy*dt;return dt}
// cinema shots, one per 5 s: wide overview, medium, close detail, ...; zoom, tilt and heading ease from shot to shot, never cut (d: which way the camera swings round)
const CINE=[{z:2.6,t:.6,d:1},{z:4.4,t:.46,d:-1},{z:8,t:.28,d:1},{z:3.4,t:.52,d:-1},{z:6,t:.34,d:1},{z:2.2,t:.66,d:-1},{z:9.5,t:.22,d:-1},{z:4,t:.42,d:1}];
function camAuto(b,now){if(CAMM<3||FOLLOW!==null||!b||!looking()){CAMA.on=0;return}camHits(b,now);
if(CAMM===3){ // action: close on the place where damage happens right now; a new place at most every 5 s, in between it follows the centre of the same fight
const hot=camHot(now,2000,300);if(!CAMA.on||now>=CAMA.hold){const t=hot||camFront(b);if(t){CAMA.x=t.x;CAMA.y=t.y;CAMA.hold=now+5000}}else if(hot&&Math.hypot(hot.x-CAMA.x,hot.y-CAMA.y)<900){CAMA.x=hot.x;CAMA.y=hot.y}
if(!CAMA.hold)return;const dt=camGlide(now,.4,1600,.25);CAMA.cz+=((hot?3.5:2.7)-CAMA.cz)*Math.min(1,dt*1.5);R.focus(CAMA.cx,CAMA.cy,CAMA.cz);return}
// cinema: one running move without any cut: the target changes at most every 5 s, the middle follows it with a smoothed velocity (no sudden start or stop), the zoom breathes, the camera circles slowly and the tilt sways
if(!CAMA.on||now-CAMA.t0>5000){const hard=camHot(now,5000,300)||camFront(b);if(hard){if(!CAMA.on){CAMA.start=now;CAMA.cx=hard.x;CAMA.cy=hard.y;CAMA.last=now}CAMA.t0=now;CAMA.x=hard.x;CAMA.y=hard.y;CAMA.on=1;const first=CAMA.shot<0;CAMA.shot=first?0:CAMA.shot+1;if(first||!CAMA.sX){CAMA.sX=[hard.x,0];CAMA.sY=[hard.y,0];CAMA.sZ=[Math.log(3.2),0];CAMA.sT=[.5,0];CAMA.sH=[CAMA.yaw0,0]}CAMA.vx=CAMA.vx||0;CAMA.vy=CAMA.vy||0}}
if(!CAMA.on)return;const dt=Math.min(.1,Math.max(0,(now-CAMA.last)/1000));CAMA.last=now;const T=now-CAMA.start,sh=CINE[CAMA.shot%CINE.length],k=Math.min(1,(now-CAMA.t0)/5000);
// every value follows its goal like a heavy spring (critically damped, continuous speed): a new shot only moves the goal, the camera never starts or stops with a jolt
const sp=(o,g,w)=>{const n=Math.max(1,Math.ceil(dt/.02)),h=dt/n;for(let q=0;q<n;q++){const a=w*w*(g-o[0])-2*w*o[1];o[1]+=a*h;o[0]+=o[1]*h}};
sp(CAMA.sX,CAMA.x,.8);sp(CAMA.sY,CAMA.y,.8);sp(CAMA.sZ,Math.log(sh.z*(1+.1*k)),.6);sp(CAMA.sT,sh.t,.7);sp(CAMA.sH,CAMA.yaw0+CAMA.shot*.55*sh.d+T*.0001,.5);
R.focus(CAMA.sX[0],CAMA.sY[0],Math.exp(CAMA.sZ[0]));R.orbit(CAMA.sH[0],CAMA.sT[0]+.03*Math.sin(T/7500))}
addEventListener('keydown',e=>{if(/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)||e.ctrlKey||e.metaKey||e.altKey)return;
if(CAMM>2&&(/^[wasdqerf]$/i.test(e.key)||/^Arrow/.test(e.key)||e.key==='Escape'))setCamMode(1,e.key!=='Escape')});
addEventListener('wheel',()=>{if(CAMM>2)setCamMode(1,true)},{passive:true});
cv.addEventListener('mousemove',e=>{if(CAMM>2&&e.buttons&&Math.hypot(e.movementX,e.movementY)>2)setCamMode(1,true)});
createMinimap();function miniMap(b){drawMinimap({b:b&&S.ph==='bat'&&!b.over?b:null,L:LASTL,me:ME,fogAt,own:COL.own,foe:'#ff4a3a',lang:LANG,line:b&&b.alt&&live()?{x:lineX(),l:lineNow()}:null})}
function viewBtn(b){const ok=!!GAME&&!!b&&S.ph==='bat'&&!b.over&&!TALLY&&!HL&&!GUNV;if(!ok&&CAMM!==1)setCamMode(1,true);for(const m of[1,2,3,4])CAMBTN[m].hidden=!ok;if(!ok)return;
const sig=LANG+MB.offsetWidth+'/'+innerWidth+'/'+[1,2,3,4].map(m=>CAMBTN[m].offsetWidth).join(',');if(sig!==VBSIG){VBSIG=sig;const de=LANG==='de',tx={1:['Normal','Normal'],2:['Analyse','Analysis'],3:['Action','Action'],4:['Kino','Cinema']},tt={1:['Normale Ansicht','Normal view'],2:['Modellansicht: hebt die Einheiten hervor','Model view: makes the units stand out'],3:['Die Kamera schwebt dorthin, wo gerade Schaden entsteht (sonst zur vordersten eigenen Einheit)','The camera floats to where damage happens (else to the foremost own unit)'],4:['Kinomodus: nahe Kamerafahrten und Detailsichten von Explosionen','Cinema: close camera runs and detail shots of explosions']};
for(const m of[1,2,3,4]){const e=CAMBTN[m];e.innerHTML=uiIcon(VIEW_NAMES[m],13)+'<span>'+tx[m][de?0:1]+'</span>';e.title=tt[m][de?0:1]}
// wide window: the four buttons stand beside the menu button; a narrower one would hide the score panel in the middle, so they stack in a column below the menu button
const row2=innerWidth<1320;let x=row2?MB.offsetLeft:MB.offsetLeft+MB.offsetWidth+8,y=MB.offsetTop+MB.offsetHeight+24;for(const m of[1,2,3,4]){const e=CAMBTN[m];e.style.left=x+'px';e.style.top=row2?y+'px':'';if(row2)y+=e.offsetHeight+6;else x+=e.offsetWidth+8}camPaint()}}
const winnerName=()=>SESS.winner===0||SESS.winner===1?nameOf(SESS.winner):'';
function showEnded(done){endedShow({lang:LANG,replayDone:done,winner:winnerName(),onMenu:toMenu,onReplay:()=>{REPDONE=false;if(SESS.startReplay()){resetField();CDW=false}}})}
function onState(st){spinnerDone();const prev=S.ph;if((st.ph==='lobby'||st.ph==='pick'||st.ph==='tac')&&prev==='over')newMatchColors();{const pl=st.seat??0,me=pl&1,fs=st.flags||[],cs=st.colors||[];setFoeColor(cs[1-me]??cs[3-me]);setFlag(me,fs[pl]||selectedDesign());setFlag(1-me,fs[1-me]||fs[3-me]||null)}SESS.setState(st);S.ph=SESS.ph==='play'?'bat':SESS.ph;
// an old address of a finished game: ask first, nothing starts by itself
if(S.ph==='over'&&prev==='lobby'&&!ENDSEEN){ENDSEEN=true;showEnded(false)}
if(S.ph!=='over'){endedHide();hideMatchEnd();stopTally();ENDWAIT=0;ENDSEEN=true}
if(S.ph==='over'&&prev==='bat'&&SEAT!==null)ENDWAIT=performance.now()+3100;
if(S.ph==='bat'&&prev!=='bat'&&isTut())TUT.start();
if(S.ph==='bat'&&prev!=='bat'){resetField();PEND=[];PLACING=null;YW=null;SPAWN=null;AD=false;sqClear();SENT_OVER=false;BOTS.length=0;CDW=SESS.countdown()!==null;if(SESS.waitLoad&&SEAT!==null){LDE.hidden=false;LDSKIP=3;LOADSENT=false}if(!CDW)showBanner({kind:'fight',title:tr('bStart'),sub:'',ms:1400});SHK=0;JSHK=0}
if(S.ph==='over'&&prev!=='over'&&prev!=='lobby'&&SEAT!==null){const won=SESS.winner===ME;showBanner({kind:won?'win':'loss',title:tr(won?'bWon':'bLost'),sub:'',ms:3000});if(won)fanfare()}
ui()}
const unpend=a=>{const k=PEND.findIndex(p=>p.type===a.type&&p.key===a.key&&p.d===a.d);if(k>=0)PEND.splice(k,1)};
function onAct(e){SESS.push(e);if(e.team===PL&&e.a.type==='queue'){for(let i=0;i<(e.a.n||1);i++)unpend(e.a)}else if(e.team===PL)unpend(e.a)}

// ---------- orders ----------
const live=()=>S.ph==='bat'&&SEAT!==null&&!!B();
const looking=()=>!!B()&&(S.ph==='bat'||S.ph==='over'); // units and buildings can be clicked for information while playing, watching and after the end
// what the bars show, at once: the match plus my orders that are still on their way or logged for a tick that has not come
function view(){const b=B();if(!b)return{p:null,q:{},money:0};const p=rtPreview(b,PL,PEND);return{p,q:p.queue[PL],money:p.money[PL]}}
const fortsOf=p=>p?p.units.filter(u=>isMine(u)&&!u.dead&&U[u.t].bld&&!isWall(u.t)&&u.t!=='mgx').length+(p.hup||[]).filter(o=>isMine(o)&&isRoofKey(o.key)).length:0,forts=()=>fortsOf(view().p);
// every click goes through here: the rules check it against that view, a refusal is said out loud instead of failing silently
// short sounds of the interface: ordering, building, research, unfolding the unit menu, hovering a card. Hovering never wakes the audio by itself.
let hoverEl=null,hoverAt=0;function uiSnd(k){if(!MUTE&&k!=='hover')au();return uiSnd0(k,AC&&MG?kb('ui:'+k):MG)}function HOVERRESET(){hoverAt=-9}function uiSnd0(k,MG){if(MUTE||!(k==='hover'?AC:au())||!MG)return;const t=AC.currentTime,n=(d,f0,f1,g,ty,at=0)=>tn(MG,t+at,d,f0,f1,g,ty);
if(k==='hover'){if(t-hoverAt<.04)return;hoverAt=t;n(.03,2600,2200,.045,'triangle')}
else if(k==='vsgo'){vsHit(AC,MG,.9)} // both ready, the flash of the ready screen (vs-sfx.js)
else if(k==='order'){n(.035,2100,1400,.13,'square');n(.7,1046,1046,.09);n(.45,2093,2093,.022);n(.25,2900,2900,.012)} // a soft bell: one stroke, pure partials that ring out
else if(k==='unorder'){n(.035,1400,900,.13,'square');n(.07,620,620,.1,'square');n(.12,390,390,.1,'square',.06)}
else if(k==='open'){[0,.085,.17].forEach((at,i)=>{n(.04,620+i*90,360+i*60,.2,'square',at);nz(MG,t+at,.025,'bandpass',1100,.14,2)})}
else if(k==='close'){nz(MG,t,.16,'bandpass',650,.13,1.2);n(.15,520,230,.09)}
else if(k==='research'){[660,880,1175,1568].forEach((f,i)=>n(.14,f,f,.085,'triangle',i*.07))}
else if(k==='build'){for(const at of[0,.14]){nz(MG,t+at,.07,'bandpass',1300,.3,2);n(.12,190,90,.22,'triangle',at)}}
else if(k==='select'){n(.05,900,900,.1,'triangle');n(.07,1350,1350,.07,'triangle',.035)}
else if(k==='cash'){n(.08,1760,1760,.09,'triangle');n(.18,2350,2350,.08,'triangle',.07)}
else if(k==='lack'){n(.09,880,880,.16,'square');n(.12,660,660,.16,'square',.1)} // one failed purchase: two quick falling beeps
else if(k==='alarm'){n(.1,1320,1320,.17,'square');n(.1,1320,1320,.17,'square',.16)}} // oil is empty: two sharp beeps, repeated every 2 s
const ORDER_SND={deploy:'order',lvup:'research',sit:'select',sitnew:'select',now:'order',research:'research',build:'build',upgrade:'build',fort:'build',man:'select',unman:'select',fortup:'build',worker:'order',strike:'select',emp:'select',tac:'select',tacnext:'select',nuke:'select',gunship:'select',sell:'cash',gnss:'select'};
function hoverSnd(e){const c=e.target.closest('[data-card],[data-build],[data-tier],[data-act]');if(c===hoverEl)return;hoverEl=c;if(c)uiSnd('hover')}
function order(a){if(!live())return false;if(SESS.pausedAt){msg('paused');return false}
if(!WS||WS.readyState!==1){msg('disc');return false}
const err=rtApply(view().p,PL,a);if(err){if(err!=='bad')lackMsg(err,a);return false}
PEND.push(a);send({type:'action',action:a});uiSnd(a.type==='queue'?(a.d<0?'unorder':'order'):ORDER_SND[a.type]);renderBars();return true}
const nf=n=>Math.round(n).toLocaleString(LANG==='de'?'de-DE':'en-US');
function lackMsg(err,a){if(!LACK_RES[err]){msg(err);return}let miss='';try{const b=view().p,f=b.factions?.[PL],rs=b.research?.[PL];if(a.type==='deploy'){const c=deployCost(b,PL,a.units),m=err==='money'?c.m-b.money[PL]:err==='chips'?c.c-b.chips[PL]:c.s-b.scrap[PL];if(m>0)miss=(LANG==='de'?'es fehlen ':'missing ')+nf(m)+(err==='money'?' $':err==='scrap'?' '+(LANG==='de'?'Schrott':'scrap'):' '+(LANG==='de'?'Mikrochips':'microchips'))}else if(a.type==='queue'&&a.key){const m=err==='money'?unitPrice(a.key,f,rs)-b.money[PL]:err==='chips'?unitChips(a.key,f,rs)-b.chips[PL]:unitScrap(a.key,f,rs)-b.scrap[PL];if(m>0)miss=(LANG==='de'?'es fehlen ':'missing ')+nf(m)+(err==='money'?' $':err==='scrap'?' '+(LANG==='de'?'Schrott':'scrap'):' '+(LANG==='de'?'Mikrochips':'microchips'))}}catch(e){}msg(err,miss);lackPulse(err)}
const resEl=r=>r==='money'?$('cMoney'):r==='oil'?$('oilCv')?.parentElement:$('chipCv')?.parentElement; // scrap sits in the microchip slot of the Rebels
// the building card of the producing building flashes in the building menu (Web Animations: survives the menu redraw, which keeps the element)
function flashCard(key,col){const el=document.querySelector('#sidebars [data-build="'+key+'"]');if(el)el.animate([{boxShadow:'0 0 0 0 '+col+'00',filter:'none'},{boxShadow:'0 0 28px 10px '+col,filter:'brightness(2.1) saturate(1.5)',offset:.28},{boxShadow:'0 0 0 0 '+col+'00',filter:'none'}],{duration:850,easing:'ease-out'})}
function lackPulse(res){const el=resEl(res);if(el){el.classList.remove('lack-pulse');void el.offsetWidth;el.classList.add('lack-pulse')}uiSnd('lack');if(res==='chips')flashCard('chip','#5fe0ff');const b=B();if(res==='chips'&&b&&b.chip?.[PL]){const p=sitePos(PL,'chip',DU(),FW);R.pulse(p.x,p.y,460,'#5fe0ff',900,40)}}
// oil empty: every 2 s a signal, the oil display and the oil tower pulse, own vehicles that stand glow (b.dry, see burn() in rt.js)
// hurt: while following, the screen edge flashes red when the unit takes damage (and glows faintly when it is nearly dead)
let HURT=null,HURTV=0,HURTHP=null,HURTID=null;
function hurtWatch(b){if(FOLLOW===null||!b){HURTHP=null;HURTID=null;HURTV=0;if(HURT)HURT.style.opacity=0;return}const u=b.units.find(q=>q.id===FOLLOW);if(!u)return;if(!HURT){HURT=document.createElement('div');HURT.id='hurt';document.body.append(HURT)}
if(HURTID!==FOLLOW){HURTID=FOLLOW;HURTHP=u.hp}if(u.hp<HURTHP)HURTV=Math.min(1,Math.max(HURTV,.45+1.6*(HURTHP-u.hp)/Math.max(1,u.mh)));HURTHP=u.hp;const now=performance.now(),dt=Math.min(.1,(now-(hurtWatch.t||now))/1000);hurtWatch.t=now;HURTV=Math.max(0,HURTV-dt*1.3);
const low=u.hp/u.mh<.3?.22+.14*Math.sin(now/260):0;HURT.style.opacity=Math.max(HURTV,low).toFixed(3)}
let DRYAT=0,DRYON=false;
function dryWatch(b){const on=SEAT!==null&&S.ph==='bat'&&!!b&&!!b.dry?.[PL],now=performance.now();if(on&&now-DRYAT>=2000){DRYAT=now;uiSnd('alarm')}if(on&&now-(dryWatch.f||0)>=1000){dryWatch.f=now;flashCard('oil','#ffb43a')}if(!on)DRYAT=0;if(on!==DRYON){DRYON=on;resEl('oil')?.classList.toggle('dryp',on)}}
function glowList(b){if(!DRYON||!b)return null;const out=[];if(b.oilLv?.[PL]>0){const p=sitePos(PL,'oil',DU(),FW);out.push({x:p.x,y:p.y,z:40,size:520,col:'#ffb43a'})}for(const u of b.units)if(isMine(u)&&!u.dead&&!u.home&&UNITS[u.t].fuel&&!UNITS[u.t].air&&!HID.has(u))out.push({x:u.x,y:u.y,z:24,size:u.t==='mas'||u.t==='lob'?210:150,col:'#ff6a3a'});return out}
let TUNP=null; // the entrance of a tunnel being placed (first click); the second click sets the exit
const tunExit=(x,y)=>{if(!TUNP)return[x,y];const dx=x-TUNP.x,dy=y-TUNP.y,l=Math.hypot(dx,dy);return l>TUN.maxLen?[TUNP.x+dx/l*TUN.maxLen,TUNP.y+dy/l*TUN.maxLen]:[x,y]};
function placeFort(x,y){if(!B()||!PLACING)return;if(PLACING==='tun'){if(!TUNP){TUNP={x:Math.round(x),y:Math.round(y)};uiSnd('select');return}const[x2,y2]=tunExit(x,y);if(order({type:'fort',key:'tun',x:TUNP.x,y:TUNP.y,x2:Math.round(x2),y2:Math.round(y2)})){PLACING=null;TUNP=null;renderBars()}return}if(order(PLACING==='strike'||PLACING==='emp'||PLACING==='nuke'?{type:PLACING,x:Math.round(x),y:Math.round(y)}:{type:'fort',key:PLACING,x:Math.round(x),y:Math.round(y),...(PLACING==='wire'?{r:WROT}:{})})){if(!isWall(PLACING))PLACING=null;renderBars()}}
// the computer opponent runs here, in the browser of the human; it plays through the same orders (one message per card type)
function botTurn(){const b=B();if(!b||SESS.loading||S.ph!=='bat'||SEAT===null||SESS.bots[PL]||humans().find(i=>SESS.online[i])!==PL)return;SESS.bots.forEach((on,i)=>{if(on)botPlay(b,i)})}
const BOTS=[];function botPlay(b,bot){const M=BOTS[bot]??={react:-1e9,due:-1,memo:{}};const lv=SESS.botLv?.[bot]||'easy';if(lv==='tutorial'){for(const a of TUT.enemy(b))send({type:'action',action:a,as:bot});return}
if(b.tick-M.react>=180){M.react=b.tick;for(const a of botReact(b,bot,Math.random,lv,M.memo))send({type:'action',action:a,as:bot})}
if(!botDue(b)||botPeriod(b)===M.due)return;M.due=botPeriod(b);for(const a of botPlan(b,bot,Math.random,lv,M.memo))send({type:'action',action:a,as:bot})}

// ---------- bars (unit bar, emplacement bar) ----------
const mkBar=id=>{let e=$(id);if(!e){e=document.createElement('div');e.id=id;($('hud')||document.body).appendChild(e)}return e};
mountHotkeys({live:()=>!!live(),faction:()=>B()?.factions?.[PL]});const BARS=mkBar('bars'),HB=mkBar('hotbar'),FB=mkBar('fortbar'),TB=mkBar('tacbar'),YB=mkBar('yardbar');const SIDE=document.createElement('div');SIDE.id='sidebars';SIDE.append(FB,TB,YB);const WB=createWaveBar({lang:LANG,onPick:(w,add)=>{if(SEAT===null)return;if(!add)TSEL.clear();for(const id of w.ids)TSEL.add(id)},onJump:w=>{const b=B();const c=b&&waveCenter(b.units,w);if(c)R.focus(c.x,c.y,R.cam.zoom)},onMode:(w,m)=>{const b=B();if(!live()||!b||SEAT===null)return;const now=performance.now();if(now-TACT<150)return;const a={type:'tac',ids:w.ids.slice(0,300),mode:m};TACT=now;if(!order(a))return;for(const id of a.ids)TACPEND.set(id,{mode:m,t:now})}});BARS.append(HB,WB.el,SIDE);for(const [el,id] of [[HB,'hotbar'],[FB,'fortbar'],[TB,'tacbar'],[YB,'yardbar']])winDrag(el,id,'.hb-tick');winSize(BARS,{hud:true,band:true,ox:0,oy:1},'u2:bars'); // the bars are windows: drag by the header (winmgr.js) // one group at the bottom centre: unit bar, emplacement bar right next to it
let unitsOpen=true;const artCss=document.createElement('style');document.head.append(artCss);
setUnitModel(createCardModel,modelOf);let artModel=null,ARTFAC=null;
/* the action scenes of all cards are files (V583, V584): fetched when the faction is known, so the bar is never empty */
function sceneWarm(fac){for(let m=0;m<4;m++){const i=new Image;i.src=stratUrl(m,fac);SCENES.push(i)}for(const k of['worker',...UNIT_CARDS.filter(k=>unitOpen(k,fac)),...fortCards(ALTREQ||!!B()?.alt).filter(k=>fortOpen(k,fac)),...TAC_CARDS,'hq',...BUILDINGS.filter(k=>k!==(fac==='aegis'?'meth':'chip')&&(k!=='meth'||fac==='cartel'))]){const i=new Image;i.src=sceneUrl(k,fac);SCENES.push(i)}}const SCENES=[];
const hctx=()=>{const v=view(),b=B(),sq=b?.alt&&v.p?{...deployCost(v.p,PL,SQ),field:fieldCount(v.p,PL),cap:SQUAD.cap}:null;if(sq){sq.err=deployCheck(v.p,PL,SQ);v.q=SQ;v.money-=sq.m}return{squad:sq,level:b?.alt&&v.p?k=>hasLevels(k)?typeInfo(v.p,PL,k):null:null,lead:b?.fac?.[PL]?.noWorkers?'':workerCard(fctx()),open:unitsOpen?[1,2,3,4]:[],faction:b?.factions?.[PL],research:v.p?.research?.[PL]??{},noHood:!!SESS.botLv?.includes('tutorial'),lang:LANG,money:v.money,chips:v.p?v.p.chips[PL]-(sq?.c??0):0,scrap:v.p?.scrap?v.p.scrap[PL]-(sq?.s??0):0,queue:v.q,maxQueue:B()?maxQueueOf(B(),PL):DU()?RT.maxQueueDuo:RT.maxQueue,baseQueue:DU()?RT.maxQueueDuo:RT.maxQueue,live:live(),tickIn:b?tickIn(b):RT.tickSecs,tickSecs:RT.tickSecs,once:CTRL,now:v.p?.now?{count:nowCount(v.p,PL),places:nowPlaces(v.p,PL),max:NOW.places,cost:k=>nowCost(v.p,PL,k)}:null}};
// while Ctrl is held the unit cards show and take the instant order (probe-army.js)
let CTRL=false;const ctrlSet=on=>{if(on===CTRL)return;CTRL=on;if(B()?.now)renderBars()};for(const k of['keydown','keyup'])addEventListener(k,e=>ctrlSet(e.ctrlKey||e.metaKey));addEventListener('blur',()=>ctrlSet(false));
let LABTAB='yard',SELLPCT=50; // the percent of the sell windows, also used by the quick sell buttons in the resources panel (default 50, Ben 19.12.2026)
const fctx=()=>{const v=view(),b=v.p;return{alt:!!b?.alt,faction:b?.factions?.[PL],tactics:b?.tactics?.[PL]||null,labTab:LABTAB,sellPct:SELLPCT,tacPrices:b?{gunship:tacPrice(b,PL,'gunship')}:undefined,prices:b?{chip:buildPrice(b,PL,'chip'),sat:buildPrice(b,PL,'sat'),fact:buildPrice(b,PL,'fact'),air:buildPrice(b,PL,'air')}:undefined,gnssCost:b?gnssPrice(b,PL):undefined,lang:LANG,money:v.money,live:live(),forts:fortsOf(b),kinds:b?b.units.reduce((k,u)=>{if(isMine(u)&&!u.dead&&U[u.t].bld)k[u.t]=(k[u.t]||0)+1;return k},{}):{},maxForts:RT.maxForts,maxPerFort:RT.maxPerFort,placing:PLACING,oil:b?b.oil[PL]:0,oilLv:b?b.oilLv[PL]:0,chips:v.p?v.p.chips[PL]:0,scrap:v.p?.scrap?v.p.scrap[PL]:0,chipLv:b?b.chipLv[PL]:0,airLv:b?b.airLv[PL]:0,chip:!!b&&b.chip[PL],meth:!!b&&!!b.meth&&b.meth[PL],sat:!!b&&!!b.sat&&b.sat[PL],methLv:b?.methLv?b.methLv[PL]:0,shards:b?.shards?Math.floor(b.shards[PL]):0,air:!!b&&!!b.air&&b.air[PL],fact:!!b&&!!b.fact&&b.fact[PL],factLv:b?.factLv?b.factLv[PL]:0,study:b?b.study[PL]:{},research:b?b.research[PL]:{},free:b?b.free[PL]:0,sat:!!b&&b.sat[PL],meth:!!b&&!!b.meth&&b.meth[PL],sat:!!b&&!!b.sat&&b.sat[PL],gnss:!!b&&!!b.gnss&&b.gnss[PL],gnssWait:b&&b.gnssAt?Math.max(0,Math.ceil((b.gnssAt[PL]+gnssLockOf(b,PL)-b.tick)/60)):0,research:b?b.research[PL]:{},empCd:b&&b.empAt?Math.max(0,Math.ceil((b.empAt[PL]+coolOf(b,PL,RT.empCool)-b.tick)/60)):0,gunCd:b&&b.gunAt?Math.max(0,Math.ceil((b.gunAt[PL]+coolOf(b,PL,RT.gunCool)-b.tick)/60)):0,nukeNo:b?nukeBlock(b,PL):'',strikeCd:b&&b.strikeAt?Math.max(0,Math.ceil((b.strikeAt[PL]+coolOf(b,PL,RT.strikeCool)-b.tick)/60)):0,workers:b?b.workers[PL]:0,works:b?b.works[PL]:{},demand:b?oilDemand(b,PL):0}};
// research under way: one line each over the unit bar, and a short notice in the middle of the screen when it is through
const ST=document.createElement('div');ST.id='study';BARS.append(ST);const DONE=document.createElement('div');DONE.id='studydone';DONE.setAttribute('role','status');document.body.append(DONE);let doneTimer=0;const studyArt=new Set();
function researchArt(k){if(studyArt.has(k))return;studyArt.add(k);try{artModel??=createCardModel();const url=artModel.portrait('r_'+k);if(url)artCss.textContent+=`.res-art[data-res="${k}"]::after{background-image:url(${url})}`}catch(err){console.warn('research picture',k,err)}}
function renderStudy(){const b=view().p;{const on=b&&S.ph==='bat'&&SEAT!==null&&bossIn(b,PL);let bb=ST.querySelector('.boss-row');if(on&&!bb){bb=document.createElement('div');bb.className='boss-row';ST.prepend(bb)}if(on){const t=LANG==='de'?'Kartellboss aktiv':'Cartel boss active',x=bossBonusText(LANG);if(bb.dataset.t!==t+x){bb.dataset.t=t+x;bb.innerHTML='<b>'+t+'</b><span>'+x+'</span>'}}else if(bb)bb.remove()}const list=b&&S.ph==='bat'&&SEAT!==null?Object.entries(b.study[PL]):[];for(const row of [...ST.children])if(!row.classList.contains('boss-row')&&!list.some(([k])=>k===row.dataset.k))row.remove();for(const [k,left] of list){researchArt(k);let row=ST.querySelector(`[data-k="${k}"]`);if(!row){row=document.createElement('div');row.className='st-row';row.dataset.k=k;row.innerHTML=`<span class="res-art" data-res="${k}"></span><b></b><em></em><i><u></u></i>`;ST.append(row)}row.querySelector('b').textContent=yardText(LANG).res[k][0];row.querySelector('em').textContent=Math.ceil(left/60)+' s';row.querySelector('u').style.width=100*(1-left/researchTime(k,b.factions?.[PL]))+'%'}if(list.length||ST.querySelector('.boss-row')){ST.style.left=HB.offsetLeft+'px';ST.style.bottom=BARS.clientHeight-HB.offsetTop+6+'px'}}
function studyDone(k){researchArt(k);const [name,what]=yardText(LANG).res[k];DONE.innerHTML=`<span class="res-art" data-res="${k}"></span><small>${LANG==='de'?'Forschung abgeschlossen':'Research complete'}</small><b>${name}</b><span>${what.split("\n").map(x=>`<span class="rv-li">${x}</span>`).join("")}</span><i class="res-static"></i>`;DONE.classList.add('on');clearTimeout(doneTimer);if(AC&&!MUTE){/* the recording of the language (German, otherwise English): its radio squelch at the start and at the end is the static that fades the panel in and out */playUpgrade(AC,kb('ev:upgrade')||AC.destination,.8,LANG);DONE.classList.add('st-in');clearTimeout(DONE.st);clearTimeout(DONE.st2);DONE.st=setTimeout(()=>{DONE.classList.remove('st-in');DONE.classList.add('st-out')},upgradeStaticOut(LANG)*1000);DONE.st2=setTimeout(()=>DONE.classList.remove('st-out'),upgradeSecs(LANG)*1000);doneTimer=setTimeout(()=>DONE.classList.remove('on'),3200)}else{DONE.classList.remove('st-in','st-out');doneTimer=setTimeout(()=>DONE.classList.remove('on'),3200)}}
// window of a built building (upgrade, sell oil)
const YH=document.createElement('div');YH.id='ywh';($('hud')||document.body).appendChild(YH);const YP=document.createElement('div');YP.className='ywin';YP.hidden=true;YH.appendChild(YP);winDrag(YP,'ywin','.tw-head,.yw-head');winSize(YP,{ox:1,oy:1});
const PINS=new Map(); // pinned windows (Ben 19.12.2026): key of the building -> its own element; they stay when the player clicks elsewhere and more than one can be open
const canPin=k=>k!=='sat'&&k!=='house'&&k!=='lab';
// the satellite station's window floats above the station (follows the camera); the others stay at the bottom right
let BPICK=false,BPT=0,HWI=null,HWN=0; // BPICK: the player picks the new house of the Cartel boss (evacuation, houses.js bossMove)
const HBARS=[];
// a small health bar over every damaged house (and the opened one), not for houses under the fog
function houseBars(){const b=B(),need=[];if(b?.city&&R.projC&&(S.ph==='bat'||S.ph==='over'))b.city.forEach((c,i)=>{if(c.stall||c.dead||(c.hp>=c.mh&&i!==HWI)||(S.ph==='bat'&&fogged(c.x,c.y)))return;need.push(i)});while(HBARS.length<need.length){const d=document.createElement('div');d.className='hw-bar';d.innerHTML='<i></i>';document.body.append(d);HBARS.push(d)}HBARS.forEach((d,n)=>{const i=need[n];if(i===undefined){d.hidden=true;return}const c=b.city[i],q=R.projC(c.x,c.y,c.fl*75*MAP.lift+45),pc=Math.max(0,Math.min(100,100*c.hp/c.mh));d.hidden=false;d.style.left=q[0]+'px';d.style.top=q[1]+'px';d.classList.toggle('low',pc<35);d.firstChild.style.width=pc+'%'})}
const hctxw=()=>{const c=fctx();return{b:view().p,i:HWI,team:PL,live:live(),money:view().money,lang:LANG,forts:c.forts,maxForts:RT.maxForts,kinds:c.kinds,maxPerFort:RT.maxPerFort}};
function bossPickFx(){if(!BPICK)return;const n=performance.now();if(n-BPT<900)return;BPT=n;const b=B(),h=b?.hz;if(!h)return;const col=barColor(COL.own,true);h.ids.forEach((id,k)=>{if(h.own[k]!==ME||k===h.inside?.[PL]?.k)return;const c=b.city[id];if(c)R.pulse(c.x,c.y,Math.max(c.hw,c.hh)*3,col,800,c.fl*30*MAP.lift)})} // while the boss's new house is picked, every house he can move to flashes in the player's colour
function yardPos(){bossPickFx();houseBars();if(YW==='house'&&++HWN%10===0)renderYard();const hs=YW==='house'&&!YP.hidden&&R.projC,on=(YW==='sat'&&!YP.hidden&&R.projC)||hs;YP.classList.toggle('above',!!on);YP.classList.toggle('house',YW==='house');if(!on){YP.style.left=YP.style.top='';return}const hc=hs?B().city[HWI]:null,p=hs?{x:hc.x,y:hc.y}:sitePos(PL,'sat',DU(),FW),c=R.projC(p.x,p.y,hs?hc.fl*75*MAP.lift+30:480),w=YP.offsetWidth,h=YP.offsetHeight;
const x=Math.max(8,Math.min(innerWidth-w-8,c[0]-w/2)),y=Math.max(8,Math.min(innerHeight-h-8,c[1]-h-12));YP.style.left=x+'px';YP.style.top=y+'px'}
function renderPins(){const c=fctx();for(const [key,el] of PINS){const on=looking()&&SEAT!==null&&(key==='air'||(key==='oil'?c.oilLv>0:c[key]));el.hidden=!on;if(!on)continue;el.classList.toggle('trade',key==='oil'||key==='chip');const h=yardWindow({...c,pinned:true},key);if(el.dataset.h!==h){morph(el,h);el.dataset.h=h}}}
function renderYard(){renderPins();if(YW==='house'){const html=looking()&&SEAT!==null&&HWI!==null&&view().p?houseWindow(hctxw()):'';YP.hidden=!html;YP.classList.remove('lab');if(!html){YP.dataset.h='';YP.innerHTML='';return}if(YP.dataset.h!==html){morph(YP,html);YP.dataset.h=html}return}
if(YW==='lab')Object.keys(RT.research).forEach(researchArt);const c=fctx(),show=!!YW&&looking()&&SEAT!==null&&(YW==='air'||(YW==='oil'?c.oilLv>0:c[YW]));YP.hidden=!show;YP.classList.toggle('lab',YW==='lab');YP.classList.toggle('trade',YW==='oil'||YW==='chip');if(!show){YP.dataset.h='';YP.innerHTML='';return}
const h=yardWindow({...c,canPin:canPin(YW)},YW);if(YP.dataset.h!==h){morph(YP,h);YP.dataset.h=h}}
// hologram pop over a hovered card of the unit and fortification bars (damage per shot, health, interval, targets)
const TIP=document.createElement('div');TIP.id='cardtip';TIP.hidden=true;($('hud')||document.body).appendChild(TIP);let TIPK=null,CM=null;/* made with the first hover: its WebGL context cost 0.5 s of the menu's start (V583) */
/* new Classic (Bene 26.12.2026): no pop over the order bar, the hovered card is shown in the unit window instead */
let CARDV=null,CARDI=null;
function cardView(){const st=B()&&document.body.classList.contains('laycl')?tbar.hoverInfo(B().factions?.[PL]):null;if(st)return st;if(!CARDV||!document.body.classList.contains('laycl')||!CARDV.bar.matches(':hover')||!B())return null;const now=performance.now();if(CARDI&&CARDI.of===CARDV&&now-CARDI.at<200)return CARDI.info;const{key,build}=CARDV,c=fctx(),lv=TIER[key]&&c.research?.ul?.[key]||undefined,html=build?buildTip(key,LANG,c):cardTip(key,LANG,c.research,c.faction,false,lv);if(!html)return null;const model=!build&&modelOf(key)?{key,fac:c.faction??null,level:lv||1,foe:false}:null;const info={card:key,unit:!build&&!!TIER[key],build:!!build,html,model,faction:c.faction,lang:LANG};CARDI={of:CARDV,at:now,info};return info}
function tipShow(el){const bk=el.dataset.hq?'hq':el.dataset.build,key=bk||el.dataset.card;if(document.body.classList.contains('laycl')){TIP.hidden=true;TIPK=null;CM?.hide();if(CARDV?.key!==key)CARDV={bar:el.closest('#hotbar,#fortbar,#tacbar,#yardbar')||el,key,build:!!bk};return}const h=bk?buildTip(bk,LANG,fctx()):cardTip(key,LANG,fctx().research,fctx().faction,false,TIER[key]&&fctx().research?.ul?.[key]||undefined)+onceLine(key);if(!h)return tipHide();if(TIPK!==h){TIP.innerHTML=h;TIPK=h;CM??=createCardModel();if(!bk&&CM.show(key))TIP.prepend(CM.canvas);else CM.hide()}TIP.hidden=false;const r=el.getBoundingClientRect(),w=TIP.offsetWidth,hh=TIP.offsetHeight;TIP.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2))+'px';TIP.style.top=Math.max(8,r.top-hh-10)+'px'}
/** The line of the instant order under the values of a unit card. */
function onceLine(key){const p=B()?.now?view().p:null;return p&&TIER[key]?'<div class="ct-once">'+BOLT+(LANG==='de'?'Strg + Klick':'Ctrl + click')+'<b>1 × '+nf(nowCost(p,PL,key).m)+' $</b></div>':''}
function tipHide(){CARDV=null;TIP.hidden=true;TIPK=null;CM?.hide()}
for(const bar of[HB,FB,TB,YB,YP])bar.addEventListener('mouseover',hoverSnd);
for(const bar of[HB,FB,TB,YB]){bar.addEventListener('mouseover',e=>{const c=e.target.closest('[data-card],[data-build],[data-hq]');c?tipShow(c):tipHide()});bar.addEventListener('mouseleave',tipHide)}
const DC=document.createElement('div');DC.id='wq7';DC.hidden=true;DC.innerHTML='<button type="button" class="c-x" aria-label="×">×</button><div class="c-out"></div><input type="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="">';($('hud')||document.body).appendChild(DC);
const DCO=DC.querySelector('.c-out'),DCI=DC.querySelector('input');
function dcSay(t,err){const d=document.createElement('div');if(err)d.className='c-err';d.textContent=t;DCO.appendChild(d);DCO.scrollTop=DCO.scrollHeight}
DC.querySelector('.c-x').addEventListener('click',()=>dcToggle(false));
function dcToggle(on){DC.hidden=!on;if(on)DCI.focus();else DCI.blur()}
DCI.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')return dcToggle(false);if(e.key!=='Enter')return;const line=DCI.value;DCI.value='';if(!line.trim())return;dcSay('> '+line);const r=cmdParse(line,SESS.names,LANG);if(r.error)dcSay(r.error,true);else{send({type:'action',action:r.action});dcSay(r.text)}});
addEventListener('keydown',e=>{if(e.key.toLowerCase()!=='c'||e.ctrlKey||e.metaKey||e.altKey||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;if(S.ph!=='bat'||SEAT===null)return;e.preventDefault();dcToggle(DC.hidden)});
const poor=k=>{if(live())msg(TIER[k]&&queueTotal(view().q)+placesOf(k)>(B()?maxQueueOf(B(),PL):DU()?RT.maxQueueDuo:RT.maxQueue)?'queue':(view().p?.chips[PL]??0)<unitChips(k,B()?.factions?.[PL],B()?.research?.[PL])&&view().money>=unitPrice(k,B()?.factions?.[PL],B()?.research?.[PL])?'chips':(view().p?.scrap?.[PL]??0)<unitScrap(k,B()?.factions?.[PL],B()?.research?.[PL])&&view().money>=unitPrice(k,B()?.factions?.[PL],B()?.research?.[PL])?'scrap':'money')};
function pinMake(key){const el=document.createElement('div');el.className='ywin';el.dataset.key=key;YH.appendChild(el);winDrag(el,'pin:'+key,'.tw-head,.yw-head');winSize(el,{ox:1,oy:1});el.addEventListener('click',e=>winClick(e,key,el));el.addEventListener('mouseover',hoverSnd);return el}
function pinToggle(key,pe){if(pe){pe.remove();PINS.delete(key);winForget('pin:'+key);YW=key;return}if(!canPin(key)||PINS.has(key))return;const el=pinMake(key);winCopy('ywin',el,'pin:'+key);PINS.set(key,el);YW=null}
function winClick(e,key,pe){const el=e.target.closest('[data-act]');if(!el)return;const act=el.dataset.act;if(!pe&&key==='house'){const a=houseWindowClick(hctxw(),act);if(!a)return;au();if(a.type==='close'){YW=null;HWI=null}else if(a.type==='follow'){followStart(a.id);return}else if(a.type==='evac'){BPICK=true;YW=null;HWI=null;msg('bpick');renderYard();return}else order(a);renderYard();return}if(act==='pin'){au();pinToggle(key,pe);renderYard();return}if(act?.startsWith('tab:')){LABTAB=act.slice(4);au();renderYard();return}if(act?.startsWith('pct:')){const p=pctOf(act);if(p){SELLPCT=p;au();renderYard()}return}const a=yardWindowClick({...fctx(),yw:key},act);if(!a)return;au();if(a.type==='close'){if(pe){pe.remove();PINS.delete(key);winForget('pin:'+key)}else YW=null}else order(a);renderYard()}
YP.addEventListener('click',e=>winClick(e,YW,null));
addEventListener('pointerdown',e=>{if(!YW||YW==='house'||YW==='sat'||e.target.closest('.ywin,[data-build],#cardtip'))return;YW=null;renderYard()},true); // a window that is not pinned closes when the player clicks somewhere else (the rest of the screen still reacts to that click)
function yardCard(key){const c=fctx();if(c.works[key])return;const a=yardClick(c,key);if(!a){if(live())msg(key==='worker'&&c.workers>=RT.maxWorkers?'workers':'money');return}au();PLACING=null;if(a.type==='open'){if(!PINS.has(key))YW=YW===key?null:key}else order(a);renderBars()}
const RTREE=document.createElement('div');RTREE.id='rtree';RTREE.hidden=true;document.body.appendChild(RTREE);RTREE.innerHTML='<div class="rv-win"></div>';let TREE=false;
let TREEOPEN='',TREEUNIT='',TREECM=null;const treeModel=()=>TREECM??=createCardModel({w:320,h:190,idle:true}); // the open research of the tree and the unit shown in it
function openTree(){const b=view().p;if(!b||SEAT===null)return;TREE=true;TREEOPEN=TREEUNIT='';YW=null;RTREE.hidden=false;renderTree(true)}
let TREEPIN=false;function closeTree(){TREE=false;TREEPIN=false;RTREE.hidden=true;TREECM?.hide()}
winDrag(RTREE.firstChild,'rtree','.rv-head');winSize(RTREE.firstChild,{ox:.5,oy:.5});
addEventListener('pointerdown',e=>{if(!TREE||TREEPIN||e.target.closest('#rtree .rv-win,.ft-res'))return;closeTree()},true); // like the building windows: not pinned = closes when the player clicks elsewhere
function treeCtx(){const v=view(),b=v.p,c=fctx(),foes=b?playersOf(b).filter(p=>(p&1)!==ME&&b.tactics?.[p]):[];const cdOf=(k,p)=>{const at={strike:b.strikeAt,emp:b.empAt,gunship:b.gunAt}[k],base={strike:RT.strikeCool,emp:RT.empCool,gunship:RT.gunCool}[k];return at&&at[p]!==undefined?Math.max(0,Math.ceil((at[p]+coolOf(b,p,base)-b.tick)/60)):0};return{open:TREEOPEN,unit:TREEUNIT,canPin:true,pinned:TREEPIN,lang:LANG,faction:b?.factions?.[PL],research:c.research,study:c.study,money:v.money,live:live(),air:c.air,meth:c.meth,sat:c.sat,fact:c.fact,factLv:c.factLv,airLv:c.airLv,radar:foes.flatMap(p=>b.tactics[p].map(k=>({key:k,cd:cdOf(k,p),no:k==='nuke'?nukeBlock(b,p):''})))}}
let TREEKEY='';function renderTree(force){if(!TREE)return;const c=treeCtx(),k=JSON.stringify([c,Math.floor(performance.now()/1000)]);if(!force&&k===TREEKEY)return;TREEKEY=k;const w=RTREE.firstChild;const sy=w.querySelector('.rv-body')?.scrollTop||0,sx=w.querySelector('.rv-body')?.scrollLeft||0;morph(w,researchTree(c));const bd=w.querySelector('.rv-body');if(bd){bd.scrollTop=sy;bd.scrollLeft=sx}drawLines(w);if(w.querySelector('.rv-model'))mountModel(w,treeModel());else TREECM?.hide()}
RTREE.addEventListener('click',e=>{if(e.target===RTREE){closeTree();return}const el=e.target.closest('[data-act]');if(!el)return;const a=researchClick(treeCtx(),el.dataset.act);if(!a)return;au();if(a.type==='close')closeTree();else if(a.type==='open'){TREEOPEN=a.key;TREEUNIT='';renderTree(true);RTREE.querySelector('.rv-detail')?.scrollIntoView({block:'nearest'})}else if(a.type==='unit'){TREEUNIT=a.key;renderTree(true)}else{order(a);renderTree(true)}});
RTREE.addEventListener('click',e=>{if(!e.target.closest('[data-act="pin"]'))return;au();TREEPIN=!TREEPIN;renderTree(true)},true);
addEventListener('keydown',e=>{if(BPICK&&e.key==='Escape'){BPICK=false;MK=null;e.stopPropagation()}if(TREE&&e.key==='Escape'){if(TREEOPEN){TREEOPEN='';renderTree(true)}else closeTree();e.stopPropagation()}},true);
function renderBars(){queueMicrotask(spawnBtn); /* after this module has run once */ renderTree();if(PLACING!=='tun')TUNP=null;renderStudy();renderYard();cv.style.cursor=PLACING?'crosshair':lineCursor(SQD?SQD.k:LHOT)||'';const show=S.ph==='bat'&&SEAT!==null;HB.hidden=FB.hidden=TB.hidden=YB.hidden=!show;if(!show){HB.innerHTML=FB.innerHTML=TB.innerHTML=YB.innerHTML='';HB.dataset.h=FB.dataset.h=TB.dataset.h=YB.dataset.h='';return}
const a=hotbar(hctx()),c=fortbar(fctx());if(HB.dataset.h!==a){morph(HB,a);HB.dataset.h=a}if(FB.dataset.h!==c){morph(FB,c);FB.dataset.h=c}const tb=tacbar(fctx());if(TB.dataset.h!==tb){morph(TB,tb);TB.dataset.h=tb}const y=yardbar(fctx());if(YB.dataset.h!==y){morph(YB,y);YB.dataset.h=y}paintKeys()}
// Updates the bars in place (attributes, text, added or removed nodes) instead of replacing them: a card under the mouse keeps its hover and its click.
function morphNode(o,n){if(o.nodeType!==n.nodeType||o.nodeName!==n.nodeName)return o.replaceWith(n.cloneNode(true));
if(o.nodeType===3){if(o.data!==n.data)o.data=n.data;return}
for(const at of[...o.attributes])if(!n.hasAttribute(at.name))o.removeAttribute(at.name);for(const at of[...n.attributes])if(o.getAttribute(at.name)!==at.value)o.setAttribute(at.name,at.value);
if(o.hasAttribute('data-keep'))return; // filled by the script (the turning model of the research view), not by the HTML
const oc=[...o.childNodes],nc=[...n.childNodes];for(let i=0;i<nc.length;i++){if(i<oc.length)morphNode(oc[i],nc[i]);else o.appendChild(nc[i].cloneNode(true))}for(let i=oc.length-1;i>=nc.length;i--)oc[i].remove()}
function morph(el,html){const t=document.createElement('div');t.innerHTML=html;const oc=[...el.childNodes],nc=[...t.childNodes];for(let i=0;i<nc.length;i++){if(i<oc.length)morphNode(oc[i],nc[i]);else el.appendChild(nc[i])}for(let i=oc.length-1;i>=nc.length;i--)oc[i].remove()}
HB.addEventListener('click',e=>{const tb=e.target.closest('[data-tier]');if(tb){unitsOpen=!unitsOpen;uiSnd(unitsOpen?'open':'close');const h=hotbar(hctx());morph(HB,h);HB.dataset.h=h;tipHide();return}const lu=e.target.closest('[data-lvup]');if(!lu&&e.target.closest('[data-lvwin]'))return;if(lu){au();if(live())order({type:'lvup',key:lu.dataset.lvup});renderBars();return}/* the next level of a unit type (type-levels.js) */const w=e.target.closest('[data-build]');if(w){yardCard(w.dataset.build);return}ctrlSet(e.ctrlKey||e.metaKey);if(SCALE.click())return;const a=hotbarClick(hctx(),e.target,false);if(a?.type==='squad'){au();sqAdd(a.key,e.shiftKey?5:1);return}if(a?.type==='deploy'){au();const[y1,y2]=lineNow();order({...a,units:{[Object.keys(a.units)[0]]:e.shiftKey?5:1},y1,y2});return}if(a){au();if(e.shiftKey&&a.d===1&&a.type==='queue')a.n=5;order(a)}else if(e.target.closest('[data-card]'))poor(e.target.closest('[data-card]').dataset.card)});
HB.addEventListener('contextmenu',e=>{e.preventDefault();if(e.target.closest('[data-lvwin]'))return;if(e.target.closest('[data-build="worker"]')){sellWorker();return}ctrlSet(e.ctrlKey||e.metaKey);const a=hotbarClick(hctx(),e.target,true);if(!a)return;if(a.type==='squad'){sqAdd(a.key,e.shiftKey?-5:-1);return}if(a.type==='now'){order(a);return}const n=e.shiftKey?Math.min(5,hctx().queue?.[a.key]??1):1;if(n>1)a.n=n;if(order(a))showRefund(a.key,n)});
// what came back for taking a unit out of the order: shown briefly above its button
function sellWorker(){const c=fctx();if(!live()||!(c.workers>0))return;au();if(order({type:'worker',d:-1}))renderBars()}
function showRefund(key,n=1){const card=HB.querySelector('[data-card="'+key+'"]');if(!card)return;const r=card.getBoundingClientRect(),el=document.createElement('div');
el.className='refund';el.textContent='+'+(refund(key,B()?.factions?.[PL],B()?.research?.[PL])*n).toLocaleString(LANG==='de'?'de-DE':'en-US');el.style.left=r.left+r.width/2+'px';el.style.top=r.top+'px';document.body.append(el);setTimeout(()=>el.remove(),1200)}
YB.addEventListener('contextmenu',e=>{if(e.target.closest('[data-build="worker"]')){e.preventDefault();sellWorker()}});
YB.addEventListener('click',e=>{if(e.target.closest('[data-hq]')){au();TREE?closeTree():openTree();return}const c=e.target.closest('[data-build]');if(c)yardCard(c.dataset.build)});
FB.addEventListener('click',e=>{const c=fctx(),a=fortbarClick(c,e.target);if(!a){if(live()&&e.target.closest('[data-card]'))msg(isWall(e.target.closest('[data-card]').dataset.card)?((c.kinds.bag||0)+(c.kinds.hes||0)>=WALL.max?'walls':'money'):c.forts>=RT.maxForts?'forts':c.kinds[e.target.closest('[data-card]').dataset.card]>=RT.maxPerFort?'kind':'money');return}PLACING=PLACING===a.key?null:a.key;uiSnd('select');renderBars()});
FB.addEventListener('contextmenu',e=>{e.preventDefault();PLACING=null;renderBars()});
TB.addEventListener('click',e=>{const a=fortbarClick(fctx(),e.target);if(!a){const c=fctx(),k=e.target.closest('[data-card]')?.dataset.card;if(live()&&k)msg(k==='nuke'&&c.nukeNo?'nukeused':(k==='emp'?c.empCd:k==='gunship'?c.gunCd:k==='nuke'?0:c.strikeCd)?'cool':'money');return}au();if(a.key==='gunship'){PLACING=null;order({type:'gunship'});return}PLACING=PLACING===a.key?null:a.key;uiSnd('select');renderBars()});
TB.addEventListener('contextmenu',e=>{e.preventDefault();PLACING=null;renderBars()});

// ---------- tablet and console ----------
function screenId(){if(GATE)return'gate';if(SEAT===null&&SESS.ph==='lobby')return'lobby';if(SEAT===null)return'spect';return{lobby:'lobby',play:'play',over:'over'}[SESS.ph]||'lobby'}
function ui(){const b=B(),v=view(),off=SEAT!==null&&S.ph!=='lobby'&&SESS.online.some((o,i)=>i!==PL&&!o);

probeRow(b,probeCtx(b));commanderBadges(b,{me:ME,lang:LANG,show:S.ph==='bat'&&!SHOW.b&&!HL,avatars:SESS.avatars});sitPanel(b,{lang:LANG,me:ME,show:S.ph==='bat'&&!SHOW.b&&!b?.over&&!HL,seat:SEAT!==null&&!SESS.replaying,mine:view().p?.sit?.open?.picks[ME],pick:i=>order({type:'sit',i}),redraw:()=>order({type:'sitnew'})});spdUpdate();tabUpdate({sellPct:SELLPCT,facs:b&&b.factions?[facOf(0),facOf(1)]:b&&b.factions,lang:LANG,screen:screenId(),seat:SEAT===null?null:ME,me:ME,spect:SEAT===null&&SESS.ph!=='lobby',names:[nameOf(0),nameOf(1)],online:SESS.online,money:SEAT===null||!b?null:v.money,rate:b?rate(b,PL)-(b.gnss&&b.gnss[PL]?gnssPrice(b,PL):0):0,bonus:!!b&&b.bonusOf[ME],foeBonus:!!b&&b.bonusOf[1-ME],tickIn:b?tickIn(b):RT.tickSecs,tickSecs:RT.tickSecs,oil:b?b.oil[PL]:0,chips:b?(v.p||b).chips[PL]:0,chipLv:b?(v.p||b).chipLv[PL]:0,chipIn:b?chipRate(v.p||b,PL):0,scrap:b?((v.p||b).scrap?.[PL]??0):0,scrapMen:b&&b.factions?.[PL]==='freedom'?(v.p||b).units.filter(u=>isMine(u)&&u.t==='sol'&&!u.dead&&!u.home).length:0,freedom:!!b&&b.factions?.[PL]==='freedom',cartel:!!b&&b.factions?.[PL]==='cartel',krasny:!!b&&b.factions?.[PL]==='krasny',shards:b?.shards?Math.floor(b.shards[PL]):0,shardIn:b?.meth&&b.meth[PL]?60/RT.shardTicks[b.methLv[PL]||1]:0,oilIn:b?oilRate(b,PL):0,oilOut:b?oilDemand(b,PL):0,dry:!!b&&b.dry[PL],countdown:SESS.countdown(),alive:b?points(b):[0,0],timeLeft:b?Math.max(0,(RT.timeLimit-Math.max(0,b.tick))/60):RT.timeLimit/60,town:b&&b.town?[...b.town]:[0,0],target:goalOf(b||{duo:DU()}),houses:houseCounts(b,SEAT===null?null:ME),holder:b?b.holder??null:null,alone:b?b.townAlone??null:null,contest:b?!!b.townContest:false,won:SESS.winner===ME,winner:SESS.winner,mute:MUTE||OPT.music<=0,inviteUrl:location.href,flat:isFlat(),off,keys:{}});
vsRefresh();gateRefresh();againRefresh();replayHud(SESS.replaying,LANG,toMenu);menuBtn();renderBars()}
// a rematch against a human needs both: the end page stays, only its footer says who asked (changes only when the answer changes)
let AGK='';function againRefresh(){if(S.ph!=='over'||SEAT===null||solo()){AGK='';return}const rest=humans().filter(i=>i!==PL),miss=rest.filter(i=>!SESS.again[i]),gone=rest.filter(i=>!SESS.online[i]),st={lang:LANG,foeName:(gone.length?gone:miss.length?miss:rest).map(i=>SESS.names[i]).join(', '),mine:!!SESS.again[PL],theirs:rest.some(i=>SESS.again[i]),foeGone:gone.length>0},k=JSON.stringify(st);if(k===AGK)return;AGK=k;setMatchAgain(st)}
function gateRefresh(){const foe=1-ME;
gateUpdate({show:GATE,lang:LANG,onMenu:toMenu,onDone:n=>{store.set('wf_name',n);GATE=false;ui();connect()}});
waitUpdate({show:!GATE&&!DU()&&SEAT!==null&&SESS.ph==='lobby'&&!SESS.names[foe]&&!BOTREQ&&!SESS.bots[foe],lang:LANG,meName:SESS.names[PL]||store.get('wf_name')||'',meAvatar:SESS.avatars[PL],url:location.href,onCopy:()=>$('inv').click(),onMenu:toMenu});
spectUpdate({show:JOINED&&!GATE&&SEAT===null&&!SESS.replaying,lang:LANG,names:[nameOf(0),nameOf(1)],over:SESS.ph==='over',winnerName:SESS.winner===null||SESS.winner===undefined?'':nameOf(SESS.winner),onMenu:toMenu})}
function duoRefresh(){document.body.classList.toggle('duo',DU());const show=DU()&&SEAT!==null&&SESS.ph==='lobby'&&!GATE;if(!show&&!DUOL)return;if(show&&!DUOL){DUOL=true;import('./duo-lobby.js').then(m=>{duoUpdate=m.duoUpdate;ui()},e=>{DUOL=false;console.error(e)});return}
duoUpdate?.({show,lang:LANG,me:PL,names:SESS.names,bots:SESS.bots,online:SESS.online,ready:SESS.ready,avatars:SESS.avatars,url:location.href,own:barColor(COL.own,true),foe:barColor(COL.enemy,false),onReady:()=>send({type:'ready'}),onBot:(seat,level)=>send({type:'bot',level,lang:LANG,seat}),onUnbot:seat=>send({type:'unbot',seat}),onSeat:to=>send({type:'seat',to}),onCopy:()=>$('inv').click(),onMenu:toMenu})}
let DUOL=false,duoUpdate=null;
function vsRefresh(){duoRefresh();const me=ME,foe=1-ME,bot=!!SESS.bots[foe],show=!DU()&&SEAT!==null&&SESS.ph==='lobby'&&!GATE&&!!SESS.names[0]&&!!SESS.names[1];
if(show&&bot&&!SESS.ready[me]&&navigator.webdriver&&!/[?&]pick\b/.test(location.search))send({type:'ready'}); // automated browsers are ready at once
pickUpdate({alt:ROOMALT,show:SEAT!==null&&SESS.ph==='pick'&&!SESS.waitLoad&&!GATE,lang:LANG,endAt:SESS.pickEnd-SESS.off,chosen:SESS.facs&&SESS.facs[PL]||null,color:COL.own,draft:SESS.draft,seat:PL,foe:SESS.draft&&SESS.facs?SESS.facs[PL^1]:null,foeName:SESS.names[PL^1]||'',foeColor:COL.enemy,onHover:()=>{if(au()&&!MUTE){const t=AC.currentTime;tn(MG,t,.035,2100,1500,.14,'square');tn(MG,t,.05,320,200,.12,'triangle')}},onColor:c=>{setColor('own',c,store);ui()},onPick:f=>send({type:'faction',faction:f,color:COL.own})});
MUSIC.menu(SESS.ph!=='play'&&SESS.ph!=='over');tacUpdate({show:SEAT!==null&&SESS.ph==='tac'&&!GATE,lang:LANG,endAt:SESS.tacEnd-SESS.off,chosen:SESS.tacChosen||null,faction:SESS.facs?.[PL],onPick:k=>send({type:'tactics',keys:k})});
vsUpdate({show,lang:LANG,meName:SESS.names[me]||'',foeName:SESS.names[foe]||'',meAvatar:SESS.avatars[me],foeAvatar:SESS.avatars[foe],meReady:!!SESS.ready[me],foeReady:bot||!!SESS.ready[foe],foeOnline:bot||!!SESS.online[foe],onReady:()=>send({type:'ready'}),onFlash:()=>uiSnd('vsgo')})}

// what the next level of an emplacement changes, for the button of the unit panel
const upGain=(b,u)=>{const a=statsFor(b,u),n=statsFor(b,{...u,lv:(u.lv??1)+1});return[['d',Math.round(a.d),Math.round(n.d)],['r',a.r,n.r]]};
// ---------- effects: the simulation's events become sound, particles and wrecks ----------
// whom the atom bomb kills is thrown through the air, away from where it went off
const flung=u=>{const dx=u.x-u.blown.x,dy=u.y-u.blown.y,d=Math.hypot(dx,dy),a=d>1?Math.atan2(dy,dx):Math.random()*6.283,far=200+420*Math.max(0,1-d/NUKE.r)+Math.random()*140;return{a,x:Math.max(30,Math.min(FW-30,u.x+Math.cos(a)*far)),y:Math.max(10,Math.min(FH-10,u.y+Math.sin(a)*far))}};
// two seconds of a table that shakes itself apart
const boomShake=b=>{let k=0;for(const n of b?.nukes??[]){const age=(b.tick-n.tick)*DT-NUKE.delay;if(age>=0&&age<2)k=Math.max(k,Math.min(1,(2-age)*1.3))}return k};
function nukeFlash(){const el=document.createElement('div');el.style.cssText='position:fixed;inset:0;z-index:44;pointer-events:none;background:#fff6e0;opacity:.96;transition:opacity 1.3s ease-out';document.body.append(el);setTimeout(()=>el.style.opacity='0',110);setTimeout(()=>el.remove(),1600)}
const wreck0=u=>({id:u.id,x:u.x,y:u.y,kind:u.t,a:u.a??(u.team===1?Math.PI:0),team:u.team,fac:B()?.factions?.[u.own??u.team]||'',lv:u.lv,fire:u.t!=='sol',t:B()?.tick??0});
// fire and now and then a puff of black smoke above a burning vehicle
const flame=(x,y)=>{const smoke=Math.random()<.25;return{x:x+(Math.random()-.5)*22,y:y+(Math.random()-.5)*16,vx:(Math.random()-.5)*12,vy:-6-Math.random()*10,h:smoke?30:16,vh:smoke?26:55,l:smoke?1.6:.6,m:smoke?1.6:.6,s:smoke?10:15,k:smoke?0:1,burn:!smoke,wd:smoke?1:0}};
// a damaged machine keeps working: below 40 % of its health it smokes, below 20 % it burns as well (looks only)
function damaged(u,dt){const up=U[u.t].air?(planeZ(u.id)??86)-24:0,put=p=>{p.h+=up;PT.push(p)};
if(!window.__hqSmoke&&Math.random()<.3*dt*60)put({x:u.x+(Math.random()-.5)*18,y:u.y+(Math.random()-.5)*14,vx:(Math.random()-.5)*10,vy:-8-Math.random()*8,h:55,vh:100+Math.random()*50,l:1.8,m:1.8,s:24,k:0,wd:1});
if(!window.__hqSmoke&&u.hp<.2*u.mh)R.flameAt(u.x,u.y,12+up,20,1,dt)} // flame-kit.js: soft, rising tongues (the high-quality mode: hq-fx/smoke.js)
// a destroyed machine blows up: a flash, a ball of fire, sparks flying off and a column of black smoke
function blowUp(u){const up=U[u.t].air?(planeZ(u.id)??86)-24:0,R=Math.random,put=(n,p)=>{for(let i=0;i<n;i++){const a=R()*6.283,q=p(Math.cos(a),Math.sin(a));PT.push({x:u.x+(R()-.5)*24,y:u.y+(R()-.5)*18,...q,h:q.h+up,m:q.l})}};
put(1,()=>({vx:0,vy:0,h:35,vh:0,l:.3,s:190,k:1}));
put(34,(c,s)=>({vx:c*(40+R()*200),vy:s*(30+R()*150),h:20+R()*40,vh:60+R()*180,l:.6+R()*.6,s:42+R()*36,k:1,burn:1}));
put(34,(c,s)=>({vx:c*(200+R()*420),vy:s*(160+R()*320),h:20,vh:100+R()*260,l:.7+R()*.7,s:6+R()*6,k:1}));
put(22,(c,s)=>({vx:c*R()*80,vy:s*R()*60,h:40+R()*50,vh:60+R()*130,l:2+R()*1.6,s:30+R()*26,k:0,wd:1}));
SHK=Math.min(14,SHK+5)}
// What a dying vehicle does after its death (death-fx.js): a later blast to hear, a shake of the picture.
function deathCue(k,x,y,gain,shake){if(k)sfx(k,x,y,gain);if(shake)SHK=Math.min(14,SHK+shake)}
// Turns the simulation's events into sound, particles and wrecks.
const EXPL=new Set(['nade','javhit','airhit','rkthit','gunhit','ground','bld','hit','mortar','masx','death']); // events whose smoke and fireball particles performance mode drops (the crater stays)
// Classic (probe.js): band and sound for the crate and for a new act, the label at its place
const probeCtx=b=>({lang:LANG,me:ME,fac:b?.factions?.[PL],mult:b?pointsMult(b):1,cardName:(k,l)=>cardName(k,l).replace(/\u00ad/g,''),show:S.ph==='bat'&&!SHOW.b&&!b?.over});
function crateEvent(e){const b=B();if(!b)return;const q=dropNote(e,probeCtx(b));if(q&&!SESS.replaying&&!HL){if(b.alt&&e.k==='dropget')dropGot(e,{...probeCtx(b),fac:b.factions?.[e.team]});else sitNote(q)}if(e.k==='dropland'){sfx('nade',e.x,e.y);return}if(MUTE||!AC||!MG||HL)return;const t=AC.currentTime+.01,M=kb('ev:countdown'),up=e.k==='dropget'?e.team===ME:null;
if(e.k==='dropwarn')for(const d of[0,.22])tn(M,t+d,.16,740,740,.2,'triangle');else if(up)[523,659,784].forEach((f,i)=>tn(M,t+i*.09,.22,f,f,.16,'triangle'));else tn(M,t,.4,330,220,.18,'triangle')}
let ACTB=null,ACTN=0;function actWatch(b){if(!b?.probe||b.alt){if(ACTN){ACTB=null;ACTN=0;mix(2)}return}const n=b.over?0:actOf(b.tick);if(ACTB!==b){ACTB=b;ACTN=n;mix(1);return}if(n===ACTN)return;const up=n>ACTN;ACTN=n;mix(3);if(!up||SESS.replaying||HL)return;const t=probeText(LANG);sitNote({mark:CUP+'<b>'+t.actT[n].replace(/^\D+/,'× ')+'</b>',say:t.actT[n],ms:2400});if(!MUTE&&AC&&MG){const M=kb('ev:countdownGo'),q=AC.currentTime+.01;for(let i=0;i<=n;i++){tn(M,q+i*.5,1.3,98,92,.34,'triangle');nz(M,q+i*.5,.3,'lowpass',240,.3)}}}
/** What the situation cards and the veterans report: a number at the place for the own side, a sound for the cards. */
function sitEvent(e){if(SESS.replaying||HL)return;if(e.k==='sitopen'||e.k==='sitredo')uiSnd('open');else if(e.k==='sitshow')uiSnd('research');else if(SEAT!==null&&e.team===ME)BOUNTY.push({id:e.u&&(e.k==='vet'||e.k==='lvl'||e.k==='named')?e.u.id:-1,x:e.x,y:e.y,air:false,t:performance.now(),txt:e.k==='lvl'?e.lv<3?'II':'★':e.k==='vet'||e.k==='named'?(e.k==='vet'?'★ ':'')+((SEAT!==null&&e.team===ME?ownName(SESS.seed,e.u.id):null)??vetName(B(),e.u)):e.pts?'+'+nf(e.pts):'+'+nf(e.amount)+' $',col:e.amount?'#5dff8a':'#fff'})}
function crateTag(){const b=B();if(!b?.probe&&!document.getElementById('dropTag'))return;dropTag(b,{...probeCtx(b),project:(x,y,z)=>R.projC(x,y,z),w:cv.clientWidth,h:cv.clientHeight})}
function effect(e){const u=e.u,NEW=R.shot.ev(e);/* shot-fx.js draws muzzle flash and bullet strike itself */if(e.k==='empset'){sfx('empset',e.x,e.y);return}if(e.k==='emphit'){sfx('emphit',e.x,e.y);SHK=Math.min(14,SHK+3);return}if(e.k.startsWith('drop')&&e.key){crateEvent(e);return}if(e.k==='cmd'){if(!SESS.replaying&&!HL&&SEAT!==null&&e.team===PL){uiSnd('research');msg('cmdup')}return}if(e.k.startsWith('sit')||e.k==='vet'||e.k==='lvl'||e.k==='named'||e.k==='vetlost'){sitEvent(e);return}if(e.k==='gnssOff'){if(isMine(e)&&SEAT!==null)msg('gnssOff');return}
if(e.k==='spin')sfx('minw',u.x,u.y);/* the Mosquito's minigun starts to run up (1.5 s, MINI in sim.js) */if(e.k==='fire'&&u.w==='jav');else if(e.k==='fire'){sfx(fireKey(u),u.x,u.y,u.w==='eli'?[u.sv+1,u.id]/* rounds of this burst from here on, and whose */:u.sv===0?1:0/* the last round of a burst */);if(u.t==='pak'){sfx('jav',u.x,u.y);sfx('javf',u.x,u.y)}}/* the anti-tank gun sounds like the Panzerfaust (V661) */
else if(e.k==='mortar'){PT.push({x:e.x,y:e.y,vx:0,vy:0,l:.22,m:.22,s:13,k:1});for(let i=0;i<10;i++)PT.push({x:e.x,y:e.y,vx:Math.cos(u.ta)*(30+Math.random()*50)+(Math.random()-.5)*30,vy:Math.sin(u.ta)*(30+Math.random()*50)+(Math.random()-.5)*30,l:1.4,m:1.4,s:7,k:0});SHK=Math.min(14,SHK+2);sfx('mfall',e.x1,e.y1,e.T)}
else if(e.k==='flame'){sfx(e.hot?'flob':'flame',e.x,e.y);S.fl.set(e.id,Object.assign(S.fl.get(e.id)??{seed:e.id*1.7},{x:e.x,y:e.y,x2:e.x2,y2:e.y2,tg:e.tg,hot:e.hot,l:.25})); // the same jet goes on, so it keeps how far it has reached // one lasting jet per flame trooper, refreshed by every shot
if(Math.random()<(e.hot?.45:.22))PT.push(flame(e.x2,e.y2))}
else if(e.k==='muzzle'){if(e.mas)masBlast(e);if(e.big&&!PERF.on)R.flash(e.x,e.y,e.z||18,'#ffd9a0',10,.09);NEW||S.fx.push({x:e.x,y:e.y,x2:e.x,y2:e.y,z:e.z,l:e.big?.1:.06,c:e.team});}
else if(e.k==='zap'&&(e.t==='dro'||(e.t === 'vos' || e.t === 'hal')))S.fx.push({x:e.x,y:e.y,x2:e.x2,y2:e.y2,mg:1,src:e.src,tg:e.tg,l:.2,m:.2}); // the helicopter ('dro') fires small rounds from its gun, no beam
else if(e.k==='zap')S.fx.push({x:e.x,y:e.y,x2:e.x2,y2:e.y2,l:.1,c:e.team});
else if(e.k==='death'){if(u.t==='sol'){CP.push(u.blown?blownCp(mkCp(u),u):mkCp(u));sfx('die',u.x,u.y)}else{WR.push(wreck(u));CR.push({x:u.x,y:u.y,r:u.t==='mas'||u.t==='lob'?40:u.t==='kol'||(u.t === 'zar' || u.t === 'shm')||u.t==='btr'||u.t==='bab'?30:24,soot:1});if(REPAIRABLE.has(u.t)){PT.push({x:u.x,y:u.y,vx:0,vy:0,h:20,vh:40,l:.5,s:60,k:0,m:.5})}else{if(!PERF.on){blowUp(u);if(!R.dies(u.t))R.debris({kind:u.t,x:u.x,y:u.y,a:u.a??(u.team===1?Math.PI:0),team:u.team,id:u.id|0,h:U[u.t].air?62:0})}R.flash(u.x,u.y,40,'#ff9a45',26,.7);if(!u.abandoned)sfx('boom',u.x,u.y,u.t==='mas'?1.6:u.t==='kol'||(u.t === 'zar' || u.t === 'shm')?1.3:u.t==='dro'?.85:1)}}} // ground vehicles no longer explode (Ben 17.12.2026): they stay as a wreck for 60 s
else if(e.k==='expire')S.up.push({x:u.x,y:u.y,k:u.t,w:skinOf(u),team:u.team,a:u.a??(u.team?Math.PI:0),t0:performance.now()});
else if(e.k==='jet'){if(strikeReady()){if(e.team===ME)evSnd('strikevoice',(a,d)=>strikeVoice(a,d,1));else if(SEAT!==null)sfx('alarm',e.x,e.y)}else{sfx(e.team===ME||SEAT===null?'jet':'alarm',e.x,e.y);hiss(e.team,e.y)}}
else if(e.k==='nuke'){if(AC)preloadNuke(AC);MUSIC.hush(NUKE.delay+NUKE_HUSH,NUKE_BACK);/* the music goes out with the siren (Bene 22.12.2026, V583) */if(MUTE||!AC||!playNukeWarning(AC,kb('ev:nukewarn')||AC.destination)){sfx('alarm',e.x,e.y);setTimeout(()=>sfx('alarm',e.x,e.y),600)}}/* the warning signal, loud for everybody (Bene 22.12.2026) */
else if(e.k==='nukehit'){nukeFlash();MUSIC.hush(NUKE_HUSH,NUKE_BACK);if(!MUTE&&AC)playShock(AC,kb('ev:shock')||AC.destination);/* the ringing in everybody's ears (Bene 19.12.2026), whatever the camera shows */if(MUTE||!AC||!playNuke(AC,kb('ev:nuke')||AC.destination)){sfx('boom',e.x,e.y,2);setTimeout(()=>sfx('boom',e.x,e.y,2),180);setTimeout(()=>sfx('boom',e.x,e.y,1.6),520)}/* the recording of the blast (nuke-sfx.js) replaces the three synthesised booms; they stay as the fallback while it is not loaded */R.flash(e.x,e.y,400,'#ff9a50',260,4.5);for(let i=0;i<70;i++){const a=Math.random()*6.283,v=120+Math.random()*460;PT.push({x:e.x,y:e.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,h:40,vh:120+Math.random()*260,l:1+Math.random()*1.6,m:2.6,s:8+Math.random()*10,k:1})}}
else if(e.k==='researched'){if(isMine(e)&&SEAT!==null&&!SESS.replaying)studyDone(e.key)}
else if(e.k==='bounty'){if(SEAT===null||isMine(e)){const now=performance.now(),o=BOUNTY.find(q=>q.id===e.id&&now-q.t<400);if(o)o.amount+=e.amount;else BOUNTY.push({id:e.id,x:e.x,y:e.y,air:e.air,amount:e.amount,t:now})}}
else if(e.k==='gunship'){sfx(e.team===ME||SEAT===null?'jet':'alarm',FW/2,FH/2)}
else if(e.k==='gunfire'){if(e.gun)sfx('whi',e.x,e.y,.8);else sfx('dro',e.x,e.y)}
else if(e.k==='gunhit'){if(e.gun){explode(e.x,e.y);explode(e.x+40,e.y-30);explode(e.x-35,e.y+25);sfx('boom',e.x,e.y,1.8);SHK=Math.min(22,SHK+10);R.flash(e.x,e.y,60,'#ffb066',30,.8);CR.push({x:e.x,y:e.y,r:34+Math.random()*8,soot:1});S.fx.push({x:e.x,y:e.y,wave:GUNSHIP.guns[1].r,l:.7,m:.7});S.fx.push({x:e.x,y:e.y,dust:1,l:.1})}
else{sfx('imp',e.x,e.y);SHK=Math.min(8,SHK+1);CR.push({x:e.x,y:e.y,r:5+Math.random()*3});S.fx.push({x:e.x,y:e.y,sp:40,l:.3});S.fx.push({x:e.x,y:e.y,dust:1,l:.1})}if(CR.length>160)CR.shift()}
else if(e.k==='tunIn'||e.k==='tunOut'){if(!PERF.on&&PT.length<500&&((SEAT!==null&&e.team===ME)||!fogged(e.x,e.y)))for(let i=0;i<9;i++){const a=Math.random()*6.283,v=20+Math.random()*50;PT.push({x:e.x+Math.cos(a)*8,y:e.y+Math.sin(a)*8,vx:Math.cos(a)*v,vy:Math.sin(a)*v,h:3,vh:14+Math.random()*26,l:1.1,m:1.1,s:16+Math.random()*10,c:'190,165,120'})}}
else if(e.k==='stfire'){for(let i=0;i<7;i++)PT.push({x:e.x,y:e.y,vx:(Math.random()-.5)*45,vy:(Math.random()-.5)*45,h:8,vh:8+Math.random()*18,l:.9,m:.9,s:7,k:0,c:'205,205,200'})}
else if(e.k==='airhit'){sfx('boom',e.x,e.y);for(let i=0;i<14;i++)PT.push({x:e.x,y:e.y,vx:(Math.random()-.5)*150,vy:(Math.random()-.5)*150,h:75,vh:(Math.random()-.4)*90,l:.55,m:.55,s:9,k:1});for(let i=0;i<8;i++)PT.push({x:e.x,y:e.y,vx:(Math.random()-.5)*50,vy:(Math.random()-.5)*50,h:75,vh:6+Math.random()*14,l:1.4,m:1.4,s:10,k:0})} // a burst up in the air
else if(e.k==='javfire'){if(!e.rpg){sfx('jav',e.x,e.y);sfx('javf',e.x,e.y)}for(let i=0;i<8;i++)PT.push({x:e.x,y:e.y,vx:(Math.random()-.5)*60,vy:(Math.random()-.5)*60,h:6,vh:10+Math.random()*20,l:1.2,m:1.2,s:9,k:0})}
else if(e.k==='rkt'){R.rocket.launch(e);if((B()||SHOW.b)?.units.find(q=>q.id===e.src)?.t==='bab'){sfx('bab',e.x0,e.y0);sfx('babhit',e.x1,e.y1,e.T)}else if(e.pod&&vosRocketReady())sfx('vosf',e.x0,e.y0,e.T/(SHOW.b?1:SESS.speed||1));else if(e.cruise&&dariaReady())sfx('darf',e.x0,e.y0,e.T/(SHOW.b?1:SESS.speed||1));else if(!(e.big&&volgaReady()))sfx('stg',e.x0,e.y0);if(e.big){sfx(volgaReady()?'volgaf':'masx',e.x0,e.y0);SHK=Math.min(20,SHK+8)}}
else if(e.k==='rkthit'){if(e.nuke){nukeFlash();R.flash(e.x,e.y,400,'#ffc890',220,2.2);setTimeout(()=>sfx('boom',e.x,e.y,2),180)}if(!PERF.on)R.rocket.hit(e);if(e.c4&&c4BoomReady())sfx('c4x',e.x,e.y);else if(e.pod&&vosRocketReady())sfx('vosx',e.x,e.y);else if(e.cruise&&dariaReady())sfx('darx',e.x,e.y);else if(!(e.bab&&hitKitReady())&&!(e.big&&volgaReady()))sfx('boom',e.x,e.y,e.big?2.4:1.1);if(e.big){if(volgaReady())sfx('volgax',e.x,e.y);else{sfx('masx',e.x,e.y);sfx('javx',e.x,e.y)}SHK=24;JSHK=40;CR.push({x:e.x,y:e.y,r:80+Math.random()*10,soot:1});if(CR.length>160)CR.shift();S.fx.push({x:e.x,y:e.y,wave:e.r,l:1.1,m:1.1});S.fx.push({x:e.x,y:e.y,sp:260,l:.7});for(let i=0;i<6;i++)S.fx.push({x:e.x+(Math.random()-.5)*e.r,y:e.y+(Math.random()-.5)*e.r,dust:1,l:.2})}}
else if(e.k==='bmbdrop'){R.bomb.drop(e,e.team===ME?COL.own:COL.enemy);if(!e.strike&&bombFallReady())sfx('bfall',e.x1,e.y1,e.T/(SHOW.b?1:SESS.speed||1));else if(!(e.strike&&strikeReady()))sfx('whi',e.x1,e.y1,e.T)} // a bomb falls: a dark teardrop on a parabola (bomb-fx.js)
else if(e.k==='bmbhit'){R.bomb.hit(e);if(!(e.strike?strikeReady():bombFallReady())){sfx('bomb',e.x,e.y);sfx('boom',e.x,e.y,1.6)}const sp=R.projC(e.x,e.y),vw=cv.clientWidth,vh=cv.clientHeight,near=Math.max(.15,1-Math.hypot((sp[0]-vw/2)/vw,(sp[1]-vh/2)/vh)*1.7);SHK=Math.min(22,SHK+4+16*near);CR.push({x:e.x,y:e.y,r:26+Math.random()*4});if(CR.length>160)CR.shift()} // the bomb lands: flash, fireball, smoke, pressure rings, crater
else if(e.k==='swish'){sfx('swish',e.x,e.y,e.T/(SHOW.b?1:SESS.speed||1))} // the Machete Biker strikes out
else if(e.k==='chop'){sfx('chop',e.x2,e.y2)} // the Machete Biker's blow lands
else if(e.k==='c4'){sfx('c4',e.x,e.y,e.T/(SHOW.b?1:SESS.speed||1));R.flash(e.x,e.y,60,'#ff3b2a',160,1.2)} // the Sicario's C4 sticks to its vehicle: three quick beeps just before it goes off and a red blink
else if(e.k==='nade'){sfx(e.fire?'molo':e.gl?'glx':'nade',e.x,e.y);SHK=Math.min(14,SHK+2);CR.push({x:e.x,y:e.y,r:7+Math.random()*3});if(CR.length>160)CR.shift();S.fx.push({x:e.x,y:e.y,sp:40,l:.4});S.fx.push({x:e.x,y:e.y,wave:e.r,l:.65,m:.65})}
else if(e.k==='javhit')javHit(e.x,e.y,e.rpg);
else if(e.k==='impact'){sfx(e.air?'imp':'mbang',e.x,e.y);SHK=Math.min(e.air?14:22,SHK+(e.air?3:16));CR.push({x:e.x,y:e.y,r:12+Math.random()*5});if(CR.length>160)CR.shift();if(e.air){const c=CR[CR.length-1];c.r=6+Math.random()*3;S.fx.push({x:e.x,y:e.y,sp:40,l:.3});S.fx.push({x:e.x,y:e.y,dust:1,l:.1})} // a round of the air strike: small blast, small crater, dust
else{S.fx.push({x:e.x,y:e.y,sp:U.mor.sp,l:.3});S.fx.push({x:e.x,y:e.y,spl:U.mor.spl,l:.7,m:.7});S.fx.push({x:e.x,y:e.y,wave:U.mor.spl,l:.7,m:.7});CR[CR.length-1].r=19+Math.random()*5;soilBlast(e.x,e.y);for(let i=0;i<5;i++)S.fx.push({x:e.x+(Math.random()-.5)*70,y:e.y+(Math.random()-.5)*70,dust:1,l:.1})}} // artillery: a pressure wave out to the edge of the area damage, a big crater, a cloud of earth
else if(e.k==='ground'){explode(e.x,e.y);R.flash(e.x,e.y,30,'#ffa050',10,.3)}
else if(e.k==='bld'){houseFall(e);if(e.wv===undefined)R.flash(e.x,e.y,70,'#ffb066',34,.9)} // a house of the town comes down
else if(e.k==='hit'){if(e.sm)sfx('fle',e.x,e.y);if(e.pfs){sfx('javx',e.x,e.y);sfx('nade',e.x,e.y);if(!javelinHitReady())sfx('boom',e.x,e.y,2)}/* the burst of the Panzerfaust for the anti-tank gun */if(e.mas)masHit(e.x,e.y);else if(e.tank)shellHit(e.x,e.y,e.zar?'zarhit':e.kp?'kpzhit':'shell');else if(e.big){if(e.zar)sfx('zarhit',e.x,e.y);explode(e.x,e.y)}else NEW||S.fx.push({x:e.x,y:e.y,x2:e.x,y2:e.y,z:e.z,l:.05,c:e.team})}}
// a house falls: a rumble, the walls sink in about 1.5 s (city3d.js), and a cloud of dust and splinters rolls out over its plot
/** where a place stands in the picture, -1 left to 1 right (stereo) */
function panOf(x,y){return R.projC(x,y)[0]/(cv.clientWidth||1)*2-1}
function houseFall(e){const R=Math.random;if(e.wv!==undefined){if(MUTE||!AC||!playNukeHouse(AC,kb('ev:nukehouse')||AC.destination,panOf(e.x,e.y)))sfx('boom',e.x,e.y,1.2);if(!PERF.on)for(let i=0;i<5;i++)PT.push({x:e.x+(R()-.5)*e.hw*2,y:e.y+(R()-.5)*e.hh*2,vx:Math.cos(e.wv)*(120+R()*160),vy:Math.sin(e.wv)*(120+R()*160),h:15+R()*60,vh:20+R()*50,l:1.6+R()*1.4,m:3,s:45+R()*45,k:0,c:'95,46,16'});return}/* flattened by the blast wave: a hundred fall within a second, so each one throws up little */sfx('boom',e.x,e.y,1.6);SHK=Math.min(20,SHK+9);CR.push({x:e.x,y:e.y,r:Math.min(e.hw,e.hh)*.9});if(CR.length>160)CR.shift();
for(let w=0;w<7;w++)setTimeout(()=>{for(let i=0;i<10;i++){const x=e.x+(R()-.5)*e.hw*2,y=e.y+(R()-.5)*e.hh*2,a=Math.atan2(y-e.y,x-e.x);PT.push({x,y,vx:Math.cos(a)*(30+R()*70),vy:Math.sin(a)*(30+R()*70)*.8,h:20+R()*70,vh:10+R()*50,l:2.2+R()*2.2,m:4.4,s:50+R()*60,k:0})}
for(let i=0;i<5;i++)PT.push({x:e.x+(R()-.5)*e.hw*2,y:e.y+(R()-.5)*e.hh*2,vx:(R()-.5)*160,vy:(R()-.5)*120,h:30+R()*60,vh:60+R()*120,l:.5+R()*.5,m:1,s:6+R()*8,k:1})},w*170);}
// a javelin coming down from above: a blinding flash, a fireball that climbs, two pressure waves, splinters and a tall column of smoke
function javHit(x,y,rpg){const R=Math.random;if(rpg)sfx('rpgx',x,y);else{sfx('javx',x,y);if(!javelinHitReady())sfx('boom',x,y,2)}JSHK=40;SHK=Math.min(24,SHK+14);CR.push({x,y,r:24+R()*5});if(CR.length>160)CR.shift();
S.fx.push({x,y,sp:240,l:.45});S.fx.push({x,y,wave:260,l:.6,m:.6});S.fx.push({x,y,wave:130,l:.35,m:.35});for(let i=0;i<6;i++)S.fx.push({x:x+(R()-.5)*90,y:y+(R()-.5)*90,dust:1,l:.1});
PT.push({x,y,vx:0,vy:0,h:60,vh:0,l:.28,m:.28,s:380,k:1});
for(let i=0;i<34;i++){const a=R()*6.283,v=20+R()*110;PT.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.8,h:25+R()*50,vh:110+R()*260,l:.45+R()*.55,m:1,s:44+R()*40,k:1,burn:1})}
for(let i=0;i<34;i++){const a=R()*6.283,v=170+R()*420;PT.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.8,h:30,vh:60+R()*320,l:.45+R()*.6,m:1.05,s:7+R()*8,k:1})}
for(let i=0;i<18;i++)PT.push({x:x+(R()-.5)*44,y:y+(R()-.5)*32,vx:(R()-.5)*45,vy:(R()-.5)*30,h:30+R()*120,vh:60+R()*130,l:1.8+R()*1.4,m:3.2,s:34+R()*30,k:0})}
// a tank shell going in: a hard flash and pressure wave, a fireball, splinters and earth, and the table jumps
// an artillery shell in the ground (Bene 19.12.2026, after a slow-motion film of bursting soil): a tall fountain of earth and sand in the middle, a wide low spray
// to the sides and small rocks on ballistic paths. `d` marks a soil particle (render3d.js: gravity, lands and stays, fades late); d 2 = a rock.
function soilBlast(x,y){if(PERF.on)return;const R=Math.random,SOIL=['176,142,98','150,120,82','200,170,120','132,104,70'],g=300;
for(let i=0;i<34;i++){const a=R()*6.283,v=R()*38,vh=260+R()*340;PT.push({x:x+Math.cos(a)*R()*14,y:y+Math.sin(a)*R()*14,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.8,h:4,vh,l:2*vh/g+.9,m:2*vh/g+.9,s:11+R()*13,k:0,d:1,c:SOIL[i&3]})}
for(let i=0;i<46;i++){const a=R()*6.283,v=70+R()*260,vh=50+R()*200;PT.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.8,h:3,vh,l:2*vh/g+1.1,m:2*vh/g+1.1,s:6+R()*7,k:0,d:1,c:SOIL[(i+1)&3]})}
for(let i=0;i<18;i++){const a=R()*6.283,v=50+R()*230,vh=180+R()*340;PT.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.8,h:3,vh,l:2*vh/g*1.1+1.6,m:2*vh/g*1.1+1.6,s:3+R()*3.5,k:0,d:2,c:i&1?'104,86,64':'128,112,92'})}}
function shellHit(x,y,snd='shell'){const R=Math.random;sfx(snd,x,y);SHK=Math.min(20,SHK+10);CR.push({x,y,r:15+R()*4});if(CR.length>160)CR.shift();S.fx.push({x,y,sp:150,l:.35});S.fx.push({x,y,wave:170,l:.5,m:.5});for(let i=0;i<3;i++)S.fx.push({x:x+(R()-.5)*50,y:y+(R()-.5)*50,dust:1,l:.1});
PT.push({x,y,vx:0,vy:0,h:55,vh:0,l:.22,m:.22,s:240,k:1});
for(let i=0;i<26;i++){const a=R()*6.283,v=30+R()*130;PT.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.8,h:35+R()*35,vh:60+R()*150,l:.35+R()*.4,m:.75,s:40+R()*34,k:1,burn:1})}
for(let i=0;i<20;i++){const a=R()*6.283,v=150+R()*330;PT.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.8,h:40,vh:80+R()*220,l:.4+R()*.5,m:.9,s:7+R()*7,k:1})}
for(let i=0;i<9;i++)PT.push({x:x+(R()-.5)*30,y:y+(R()-.5)*22,vx:(R()-.5)*50,vy:(R()-.5)*30,h:55+R()*30,vh:50+R()*70,l:1.4+R(),m:2.4,s:36+R()*26,k:0})}
// the Mastodon fires: a big flash, a tongue of fire and smoke ahead of the muzzle, dust flung up all round
function masBlast(e){const R2=Math.random,c=Math.cos(e.a),s=Math.sin(e.a);SHK=Math.min(20,SHK+9);if(!PERF.on)R.flash(e.x,e.y,e.z,'#ffdc9a',46,.2);S.fx.push({x:e.x-c*56,y:e.y-s*56,wave:120,l:.45,m:.45});
for(let i=0;i<22;i++){const v=120+R2()*420,w=(R2()-.5)*110;PT.push({x:e.x,y:e.y,vx:c*v-s*w,vy:s*v+c*w,h:e.z,vh:(R2()-.4)*60,l:.12+R2()*.22,m:.34,s:18+R2()*30,k:1,burn:1})}
for(let i=0;i<14;i++){const v=40+R2()*150,w=(R2()-.5)*90;PT.push({x:e.x,y:e.y,vx:c*v-s*w,vy:s*v+c*w,h:e.z,vh:10+R2()*30,l:1+R2(),m:2,s:22+R2()*24,k:0})}
for(let i=0;i<20;i++){const a=R2()*6.283,v=60+R2()*130;PT.push({x:e.x-c*60,y:e.y-s*60,vx:Math.cos(a)*v,vy:Math.sin(a)*v,h:3,vh:8+R2()*20,l:.8+R2()*.6,m:1.4,s:18+R2()*18,k:0,c:'201,176,135'})}}
// its shell goes in: a tank hit, twice over
function masHit(x,y){const R2=Math.random;shellHit(x,y,'masi');SHK=Math.min(24,SHK+12);R.flash(x,y,50,'#ffb060',60,.35);CR.push({x,y,r:27+R2()*5,soot:1});S.fx.push({x,y,wave:280,l:.7,m:.7});
PT.push({x,y,vx:0,vy:0,h:60,vh:0,l:.3,m:.3,s:380,k:1});
for(let i=0;i<24;i++){const a=R2()*6.283,v=60+R2()*260;PT.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.8,h:20+R2()*40,vh:90+R2()*240,l:.5+R2()*.5,m:1,s:48+R2()*46,k:1,burn:1})}
for(let i=0;i<14;i++)PT.push({x:x+(R2()-.5)*60,y:y+(R2()-.5)*44,vx:(R2()-.5)*40,vy:(R2()-.5)*24,h:40+R2()*60,vh:40+R2()*90,l:2+R2()*1.4,m:3.4,s:48+R2()*36,k:0})}
function explode(x,y){sfx('tex',x,y);SHK=Math.min(14,SHK+3);CR.push({x,y,r:8+Math.random()*3});if(CR.length>160)CR.shift();S.fx.push({x,y,sp:50,l:.45});
for(let i=0;i<8;i++)PT.push({x:x+(Math.random()-.5)*30,y:y+(Math.random()-.5)*20,vx:(Math.random()-.5)*30,vy:-14-Math.random()*22,l:2.4,m:2.4,s:12,k:0});for(let i=0;i<14;i++)PT.push({x,y,vx:(Math.random()-.5)*170,vy:(Math.random()-.5)*170-30,l:1,m:1,s:30,k:1})}

// ---------- rendering (three.js; the scene lives in render3d.js) ----------
const WR=[],CR=[],PT=[],TR=[],LASTTR=new Map();
// dust behind everything that moves on the ground, and tracks behind tanks (docs/packages/grafik-effekte.md)
function dustOf(u,dt){if(u.dead||u.home||u.hp<=0||U[u.t].air)return;const sp=Math.hypot(u.vx||0,u.vy||0);if(sp<18)return;const bike=u.t==='bik',big=!!U[u.t].armor&&!bike,a=Math.atan2(u.vy,u.vx);
if(PT.length<520&&Math.random()<dt*(big?16:5)*Math.min(1.5,sp/90))PT.push({x:u.x-Math.cos(a)*(big?30:6)+(Math.random()-.5)*(big?30:8),y:u.y-Math.sin(a)*(big?30:6)+(Math.random()-.5)*(big?26:8),vx:-u.vx*.15+(Math.random()-.5)*14,vy:-u.vy*.15+(Math.random()-.5)*14,h:3,vh:big?14:6,l:big?1.5:.8,m:big?1.5:.8,s:big?20:7,c:'201,176,135'});
if(big||bike){const l=LASTTR.get(u.id);if(!l||Math.hypot(u.x-l.x,u.y-l.y)>22){LASTTR.set(u.id,{x:u.x,y:u.y});const nx=-Math.sin(a),ny=Math.cos(a),w=u.t==='lob'?30:u.t==='mas'?29:u.t==='kol'||(u.t === 'zar' || u.t === 'shm')?21:17;for(const s of bike?[0]:[-1,1])TR.push({x:u.x+nx*w*s,y:u.y+ny*w*s,a,t:performance.now()});if(TR.length>700)TR.splice(0,TR.length-700)}}}let SHK=0,JSHK=0,NOCLICK=0; // JSHK: the javelin shakes the table harder than anything else
/* the 3D view (WebGL, desert, bases, effects) takes about 2 s to build and nothing of it shows behind the main menu: it is made at its first use (Bene 22.12.2026, V583), which the loop puts behind the loading screen */
let LDJ=performance.now(),R3=null;const R=new Proxy({},{get(_,k){if(!R3){if(window.__lazyLog)console.log('3D by',String(k),new Error().stack.split('\n').slice(2,7).join(' < '));make3d()}return R3[k]},set(_,k,v){if(!R3)make3d();R3[k]=v;return true},has(_,k){if(!R3)make3d();return k in R3}});
/* the 3D view is built for ONE width of the field; two against two is wider (field-view.js). Known before the view is built: nothing to do; built already for the other width: the page loads again (it comes back to its place in the lobby) */
function fieldFor(size,alt){const h=size===4?RT.hDuo:alt?RT.hAlt:RT.h,w=alt?RT.wAlt:RT.w;if(h===FH&&w===FW)return;if(!R3){setFieldView(h,w);return}try{sessionStorage.setItem('hf_wide',size===4?GAME:'');sessionStorage.setItem('hf_long',alt?GAME:'')}catch(e){}location.reload()}
/* the surroundings of the match (map-theme.js): picked from its seed, so both players see the same; the demo behind the menu picks from its own seed */function mapNow(){if(SHOW.b)return;const s=B()?SESS.seed??SESS.pickSeed:SESS.pickSeed??(DEMO.b?DEMO.seed:null);if(s!=null)setMap(themeOf(s))}
function make3d(){mapNow();R3=createRenderer(cv);mountCameraKeys(R3);gfx()} // W A S D move, Q E turn the view (R F tilt, arrows and Home as before)
const ov=document.createElement('canvas');ov.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none';cv.after(ov);const ox=ov.getContext('2d');
function pos(e){return R.pick(e.clientX,e.clientY)||[-1,-1]}
addEventListener('resize',()=>R3?.resize());
// ---------- camera ----------
cv.addEventListener('wheel',e=>{e.preventDefault();R.zoomAt(e.clientX,e.clientY,e.deltaY<0?1.12:1/1.12)},{passive:false});
cv.addEventListener('mousedown',e=>{if(e.button===1)e.preventDefault()});
addEventListener('keydown',e=>{if(!R3||e.target.tagName==='INPUT')return;const s=40;if(e.key==='ArrowLeft')R.orbit(R.cam.yawT-Math.PI/12,R.cam.tiltT);else if(e.key==='ArrowRight')R.orbit(R.cam.yawT+Math.PI/12,R.cam.tiltT);else if(e.key==='ArrowUp')R.orbit(R.cam.yawT,R.cam.tiltT+.1);else if(e.key==='ArrowDown')R.orbit(R.cam.yawT,R.cam.tiltT-.1);else return;e.preventDefault()});
let ob=null,omv=0;cv.addEventListener('mousedown',e=>{const alt=!!B()?.alt;if(e.button===2||alt&&e.button===1){ob={x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,yw:R.cam.yawT,tl:R.cam.tiltT,pan:alt&&e.button===2};omv=0}}); // new "Classic": right drag moves over the map, the middle button turns (Bene 26.12.2026)
addEventListener('mousemove',e=>{if(!ob)return;const dx=e.clientX-ob.x,dy=e.clientY-ob.y;if(Math.abs(dx)+Math.abs(dy)>4)omv=1;if(!omv)return;if(ob.pan){R.panPx(e.clientX-ob.lx,e.clientY-ob.ly,ob.lx,ob.ly);ob.lx=e.clientX;ob.ly=e.clientY}else R.orbit(ob.yw-dx*.008,ob.tl+dy*.006)});
addEventListener('mousemove',e=>{if(!pd)return;if(!pd.mv&&Math.hypot(e.clientX-pd.x,e.clientY-pd.y)<6)return;pd.mv=true;R.panPx(e.clientX-pd.lx,e.clientY-pd.ly,pd.lx,pd.ly);pd.lx=e.clientX;pd.ly=e.clientY;NOCLICK=performance.now()+400});
addEventListener('mouseup',()=>{if(pd&&pd.mv)NOCLICK=performance.now()+300;pd=null;ob=null});
addEventListener('keydown',e=>{if(!R3||e.target.tagName==='INPUT')return;if(e.ctrlKey||e.metaKey)return;const k=e.key.toLowerCase();if(k==='r'&&PLACING==='wire')return;if(k==='r')R.orbit(R.cam.yawT,R.cam.tiltT+.1);else if(k==='f')R.orbit(R.cam.yawT,R.cam.tiltT-.1)});
// ---------- touch camera ----------
const TP=new Map();let TG=null;
const canvasPt=e=>({x:e.clientX,y:e.clientY});
function gesture(){const p=[...TP.values()];return p.length<2?{n:1,x:p[0].x,y:p[0].y}:{n:2,x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2,d:Math.hypot(p[1].x-p[0].x,p[1].y-p[0].y)||1,a:Math.atan2(p[1].y-p[0].y,p[1].x-p[0].x)}}
cv.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')return;if(sqDown(e)){cv.setPointerCapture(e.pointerId);return}if(arrowHit(e)){AD=true;cv.setPointerCapture(e.pointerId);return}cv.setPointerCapture(e.pointerId);TP.set(e.pointerId,canvasPt(e));TG={...gesture(),moved:TP.size>1};[S.mx,S.my]=TP.size===1?pos(e):[-1,-1]});
cv.addEventListener('pointermove',e=>{if(SQD&&e.pointerType!=='mouse')return sqMove(e);if(AD&&e.pointerType!=='mouse')return arrowDrag(e);if(!TP.has(e.pointerId))return;TP.set(e.pointerId,canvasPt(e));const g=gesture(),dx=g.x-TG.x,dy=g.y-TG.y;
if(!TG.moved&&Math.hypot(dx,dy)<12)return;S.mx=S.my=-1;
if(g.n===1){R.orbit(R.cam.yawT-dx*.008,R.cam.tiltT+dy*.006)}else if(TG.n===2){R.panPx(dx,dy,TG.x,TG.y);R.zoomAt(g.x,g.y,g.d/TG.d);let da=g.a-TG.a;da=Math.atan2(Math.sin(da),Math.cos(da));R.cam.yawT+=da;R.cam.yaw+=da;R.orbit(R.cam.yawT,R.cam.tiltT+dy*.006)}
TG={...g,moved:true}});
function touchEnd(e){if(SQD&&e.pointerType!=='mouse')return sqUp();if(AD&&e.pointerType!=='mouse')return arrowDrop();if(!TP.delete(e.pointerId))return;if(!TG.moved&&e.type==='pointerup')tap(e);NOCLICK=performance.now()+600;S.mx=S.my=-1;if(TP.size)TG={...gesture(),moved:true}}
cv.addEventListener('pointerup',touchEnd);cv.addEventListener('pointercancel',touchEnd);

// ---------- audio ----------
// The buffer of the sound output (seconds). The browser's own choice is 10 ms: in a big battle the computer does not refill it in time and the sound breaks off (Bene 24.12.2026,
// measured: up to 300 gaps in half a minute). 60 ms rides over that and nobody hears the delay.
const newAC=()=>new(window.AudioContext||window.webkitAudioContext)({latencyHint:.06});
// the machine weapons with a running loop (autogun-sfx.js): sound key -> [loop, loudness]; until the recording is loaded sfx() plays its synthesised shot
const LOOPK={flame:['fsco',.6],flob:['flob',.7],uzi:['uzi',.48],mg1:['mg1',.8],mg3:['mg3',.8],btr:['btr',.8],btr3:['btr3',.9],apc:['apc',.8],vosmg:['vosmg',.8],dhe:['dhe',.6],hmr:['hmr',.8],tgr:['tgr',.8],tec:['tec',.8]},LG={}/* loudness of the last sound of each key */;
let AC=null,PAC=null/* the sound of the page before anybody clicked (autoMusic) */,NB=null,MG=null,MUTE=false;const kb=k=>SLV.keyBus(AC,MG,k);/* one bus per sound key: trim, mute and meter of /sound (sound-levels.js); the master itself while nothing is changed */SLV.initLevels();const LS={},NT={bomb:60,uzi:0,stg:200,gl:120,nade:90,glx:90,molo:90,jav:300,javf:300,snp:200,flame:0,flob:0,sol:45,mgn:45,min:0,minw:300,dro:90,heli:70,kol:70,mas:200,masx:200,masi:200,mor:110,zar:100,kpz:100,mfall:150,mbang:45,zarhit:90,kpzhit:90,vosf:60,vosx:60,bfall:150,imp:45,tex:60,whi:180,die:50,boom:60,shell:90,javx:200,jet:500,alarm:500,ham:230,site:400,pick:90,step:65,pis:60,fle:35,m16:60,ak3:60,fal:60,eli:0,rpgf:120,och:200,rsn:60,fco:60,c4:90,c4x:60,chop:70,swish:70,tgr:0,hmr:0,btr:0,btr3:0,apc:0,vosmg:0,sic:60,dhe:0,tec:0,rek:60,bab:0,babhit:0,rpgx:90,volgaf:200,volgax:200,darf:60,darx:60};
// The sound effects are not all fetched at once at the start (Ben 21.12.2026: no loading in advance, nothing that blocks): one every 400 ms in the order they are needed,
// the heavy ones later, the atomic bomb only when its siren starts (event 'nuke', 5 s before the blast; until then the synthesised booms stand in).
let DRIP=0;
function dripSfx(ac){if(DRIP)return;DRIP=1;const q=[preloadNukeWarning,preloadFlesh,preloadPistol,a=>preloadGun(a,'uzi'),preloadAk,preloadFal,preloadRek,a=>['btr','btr3','apc','vosmg','sic','eli','tec','dhe','hmr','fsco','flob','mg1','mg3'].forEach(k=>preloadGun(a,k)),preloadSniper,preloadRpg,preloadMg,preloadMini,preloadUpgrade,preloadShock,preloadMortar,preloadOchotnik,preloadRsn,preloadFco,preloadC4,preloadMachete,preloadZar,preloadZarHit,preloadKpzHit,preloadBombFall,preloadVosRocket,a=>preloadGun(a,'tgr'),preloadVs,preloadMastodon,preloadDrive,preloadDeath,preloadMastodonHit,preloadKampfpanzer,preloadJavelin,preloadMolotov,preloadGrenadier,preloadBabushka,preloadVolga,preloadDaria,preloadStrike];let i=0;const go=()=>{if(i>=q.length)return;try{q[i++](ac)}catch(e){}setTimeout(go,400)};setTimeout(go,600)}
function au(){if(!AC){try{AC=PAC||newAC();const n=AC.sampleRate,b=AC.createBuffer(1,n,n),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;NB=b;dripSfx(AC);MG=AC.createGain();MG.gain.value=.5;const cp=AC.createDynamicsCompressor();MG.connect(cp);cp.connect(AC.destination)}catch(e){AC=null}}if(AC&&AC.state==='suspended')AC.resume();if(AC){MG.gain.value=.5*OPT.fx;MUSIC.start(AC)}return AC}
function nz(o,t0,dur,type,f,g,q){const s=AC.createBufferSource();s.buffer=NB;s.loop=true;const fl=AC.createBiquadFilter();fl.type=type;fl.frequency.value=f;if(q)fl.Q.value=q;const ga=AC.createGain();ga.gain.setValueAtTime(g,t0);ga.gain.exponentialRampToValueAtTime(.0008,t0+dur);s.connect(fl);fl.connect(ga);ga.connect(o);s.start(t0,Math.random()*.5);s.stop(t0+dur+.02)}
function tn(o,t0,dur,f0,f1,g,type){const s=AC.createOscillator();s.type=type||'sine';s.frequency.setValueAtTime(f0,t0);s.frequency.exponentialRampToValueAtTime(f1,t0+dur);const ga=AC.createGain();ga.gain.setValueAtTime(g,t0);ga.gain.exponentialRampToValueAtTime(.0008,t0+dur);s.connect(ga);ga.connect(o);s.start(t0);s.stop(t0+dur+.02)}
function sfx(k,x,y,T){if(MUTE||!AC||!MG||(!B()&&DEMO.b&&!SHOW.b))return;const now=AC.currentTime,sp=R.projC(x,y),sx=sp[0],sy=sp[1],vw=cv.clientWidth,vh=cv.clientHeight,on=sx>=0&&sx<=vw&&sy>=0&&sy<=vh,vol=SHOW.b?1:(on?1:.3)*Math.pow(Math.min(1,R.cam.zoom/1.6),2),pan=Math.max(-1,Math.min(1,(sx-vw/2)/(vw/2)))*.7;
if(now-(LS[k]||-9)<NT[k]/1000&&vol<=(LG[k]||0)*1.5)return;LS[k]=now;LG[k]=vol; // a sound outside the picture must not swallow the loud one in it (V677)
const lp=LOOPK[k];if(lp?loopFire(AC,kb('sfx:'+k),lp[0],x,y,vol*lp[1],pan):k==='min'&&miniFire(AC,kb('sfx:min'),x,y,vol*.425,pan))return;
const o=AC.createGain();o.gain.value=vol;/* the farther out the camera, the quieter everything on the field (Bene 18.12.2026): zoom 1 and closer = full, farthest (.5) = 38 % */const pn=AC.createStereoPanner();pn.pan.value=pan;o.connect(pn);pn.connect(kb('sfx:'+k));const t=now+.005;
if(k==='step'){o.gain.value*=.5*(T??1);const f=380+Math.random()*260;nz(o,t,.055,'lowpass',f,.3);nz(o,t+.008,.03,'bandpass',1800+Math.random()*700,.05,1)} // a soft boot on sand
if(k==='pick'){o.gain.value*=.55*(T??1);const f=1700+Math.random()*500;nz(o,t,.025,'highpass',3200,.3);tn(o,t,.09,f,f*.92,.16,'triangle');nz(o,t+.012,.07,'bandpass',700,.22,1.5)} // pickaxe on rock
else if(k==='ham'){for(const at of[0,.11]){nz(o,t+at,.03,'highpass',2400,.3);tn(o,t+at,.07,480,190,.22,'square');nz(o,t+at,.06,'bandpass',900,.25,2)}}
else if(k==='site'){o.gain.value*=.6;const f=(TOCK=!TOCK)?2300:2900;nz(o,t,.012,'bandpass',f,.35,6);tn(o,t,.022,f*1.5,f*1.4,.05)} // under construction: the soft ticking of a pocket watch
else if(k==='fle'){fleshHit(AC,o,t,.14)} // a small-calibre bullet in a body: 13 real impacts, drawn at random (flesh-sfx.js)
else if(k==='pis'){if(!pistolShot(AC,o,t,.8)){nz(o,t,.03,'highpass',2400,.3);nz(o,t,.08,'bandpass',1300,.25,1.2);tn(o,t,.06,240,100,.1,'square')}} // ten real pistol shots, one drawn at random (pistol-sfx.js); the synth is the fallback until loaded
else if(k==='flame'){nz(o,t,.2,'bandpass',600,.2,.7);nz(o,t,.18,'highpass',2600,.07)} // the Scorcher's flamethrower
else if(k==='flob'){nz(o,t,.2,'bandpass',600,.2,.7);nz(o,t,.18,'highpass',2600,.07)} // the Lobster's
else if(k==='snp'){if(!sniperShot(AC,o,t,.9)){nz(o,t,.07,'highpass',2600,.7);nz(o,t,.9,'lowpass',750,.6);nz(o,t+.09,.6,'lowpass',420,.3);tn(o,t,.4,120,34,.45)}} // the Terra Firma sniper: a real rifle shot (sniper-sfx.js), the old sound until it is loaded
else if(k==='gl'){if(!grenadierShot(AC,o,t,.85)){tn(o,t,.16,210,70,.55);nz(o,t,.09,'bandpass',420,.5,1.2);tn(o,t+.02,.1,420,180,.15,'triangle')}} // the Grenadier's launcher: a real recording (grenadier-sfx.js); the synthetic thump is the fallback until loaded
else if(k==='glx'){if(!grenadierHit(AC,o,t,.85)){nz(o,t,.04,'highpass',1800,.25);nz(o,t,.45,'lowpass',600,.55);tn(o,t,.3,110,40,.4)}} // his grenade bursting: one of three recordings
else if(k==='bomb'){nz(o,t,.06,'highpass',1800,.5);nz(o,t,1.9,'lowpass',480,1);tn(o,t,1.5,48,15,1);tn(o,t+.02,.35,125,38,.6);nz(o,t+.15,1.1,'lowpass',1100,.4);nz(o,t+.5,.9,'lowpass',360,.5);for(let i=0;i<8;i++)nz(o,t+.35+Math.random()*1,.06,'bandpass',1800+Math.random()*1500,.1,1)}
else if(k==='c4'){if(!c4Beep(AC,o,t,.5,T||1)){tn(o,t,.05,2300,2300,.16,'square');tn(o,t+.11,.05,2300,2300,.16,'square')}} // c4-sfx.js
else if(k==='c4x'){c4Boom(AC,o,t,.9)}
else if(k==='swish'){macheteSwing(AC,o,t,.6,T||.18)}
else if(k==='chop'){macheteHit(AC,o,t,.9)} // machete-sfx.js
else if(k==='molo'){if(!molotovHit(AC,o,t,.85)){nz(o,t,.04,'highpass',1800,.25);nz(o,t,.45,'lowpass',600,.55);tn(o,t,.3,110,40,.4)}} // the Molotov bottle smashing: a real recording (molotov-sfx.js); the grenade bang is the fallback until loaded
else if(k==='nade'){nz(o,t,.04,'highpass',1800,.25);nz(o,t,.45,'lowpass',600,.55);tn(o,t,.3,110,40,.4)}
else if(k==='stg'){nz(o,t,.12,'highpass',1800,.3);nz(o,t,.8,'bandpass',900,.4,.8);tn(o,t,.5,300,900,.08,'sawtooth')}
else if(k==='jav'){if(!javelinShot(AC,o,t,.9)){nz(o,t,.1,'lowpass',500,.9);tn(o,t+.25,.5,160,60,.3,'sawtooth');nz(o,t+.25,1.4,'bandpass',700,.45,.6);nz(o,t+.25,1.2,'highpass',2400,.12);tn(o,t,.2,90,40,.5)}} // the Javelin launch: a real recording (javelin-sfx.js), the old synth until it is loaded
else if(k==='uzi'){nz(o,t,.035,'highpass',2800,.22);nz(o,t,.07,'bandpass',1500,.2,1.4);tn(o,t,.05,260,120,.07,'square')} // the recording loops while the group keeps firing (autogun-sfx.js); the synth is the fallback until it is loaded
else if(k==='mg1'){nz(o,t,.07,'highpass',2200,.25);nz(o,t,.12,'bandpass',1100,.18,1);tn(o,t,.08,240,70,.12)} // the bought MG nest on level 1: a loop of autogun-sfx.js (Bene 23.12.2026)
else if(k==='mg3'){nz(o,t,.07,'highpass',2200,.25);nz(o,t,.12,'bandpass',1100,.18,1);tn(o,t,.08,240,70,.12)} // the same nest on level 3
else if(k==='mgn'){if(!mgShot(AC,o,t,.7)){nz(o,t,.07,'highpass',2200,.25);nz(o,t,.12,'bandpass',1100,.18,1);tn(o,t,.08,240,70,.12)}} // the MG nests (mg, mgx): the last shot of a real Browning M1919A4 (mg-sfx.js); the old sound until the file is loaded
else if(k==='sol'){nz(o,t,.07,'highpass',2200,.25);nz(o,t,.12,'bandpass',1100,.18,1);tn(o,t,.08,240,70,.12)}
else if(k==='rpgf'){if(!rpgFire(AC,o,t,.9)){nz(o,t,.12,'highpass',1800,.3);nz(o,t,.8,'bandpass',900,.4,.8);tn(o,t,.5,300,900,.08,'sawtooth')}} // the launch of a real RPG recording (rpg-sfx.js); the old sound is the fallback until loaded
else if(k==='javf'){javelinFlight(AC,o,t,.8)} // the missile shoots into the air (javelin-sfx.js); silent until the file is loaded
 else if(k==='rpgx'){if(!rpgBoom(AC,o,t,1)){nz(o,t,.1,'highpass',1500,.4);nz(o,t,1.2,'lowpass',700,.9)}} // the burst of the shell: the RPG hits a vehicle or a building
else if(k==='fco'){if(!fcoShot(AC,o,t,1))sniperShot(AC,o,t,.9)} // the Francotirador's .50 rifle: a recording of Bene (fco-sfx.js)
else if(k==='rsn'){if(!rsnShot(AC,o,t,.8)){nz(o,t,.07,'highpass',2600,.7);nz(o,t,.5,'lowpass',750,.6);tn(o,t,.3,130,40,.4)}} // the Hedge sniper: a recording of Bene (rsn-sfx.js)
else if(k==='och'){if(!ochotnikShot(AC,o,t,.95)){nz(o,t,.07,'highpass',2600,.7);nz(o,t,.9,'lowpass',750,.6);nz(o,t+.09,.6,'lowpass',420,.3);tn(o,t,.4,120,34,.45)}} // the Ochotnik: a real sniper shot and the bolt action after it (ochotnik-sfx.js); the old sound is the fallback until loaded
else if(k==='btr'||k==='btr3'){nz(o,t,.07,'highpass',2200,.25);nz(o,t,.12,'bandpass',1100,.18,1);tn(o,t,.08,240,70,.12)} // autogun-sfx.js
else if(k==='apc'){nz(o,t,.07,'highpass',2200,.25);nz(o,t,.12,'bandpass',1100,.18,1);tn(o,t,.08,240,70,.12)} // autogun-sfx.js
else if(k==='vosmg'){nz(o,t,.07,'highpass',2200,.25);nz(o,t,.12,'bandpass',1100,.18,1);tn(o,t,.08,240,70,.12)} // autogun-sfx.js
else if(k==='sic'){if(!gunShot(AC,o,t,.8,'sic',T)){nz(o,t,.07,'highpass',2200,.25);nz(o,t,.12,'bandpass',1100,.18,1);tn(o,t,.08,240,70,.12)}} // autogun-sfx.js
else if(k==='dhe'){nz(o,t,.07,'highpass',2200,.25);nz(o,t,.12,'bandpass',1100,.18,1);tn(o,t,.08,240,70,.12)}
else if(k==='hmr'){nz(o,t,.07,'highpass',2200,.25);nz(o,t,.12,'bandpass',1100,.18,1);tn(o,t,.08,240,70,.12)} // the HUM-R's autocannon (autogun-sfx.js)
else if(k==='tgr'){nz(o,t,.07,'highpass',2200,.25);nz(o,t,.12,'bandpass',1100,.18,1);tn(o,t,.08,240,70,.12)} // the Tigr: a real Browning M1919A4 (autogun-sfx.js); the old sound is the fallback until loaded
else if(k==='tec'){nz(o,t,.07,'highpass',2200,.25);nz(o,t,.12,'bandpass',1100,.18,1);tn(o,t,.08,240,70,.12)} // the Technical: a real M2 Browning, a shot every 0.15 s (autogun-sfx.js); the old sound is the fallback until loaded
else if(k==='bab'){if(!babushkaRocket(AC,o,t,.8)){nz(o,t,.5,'bandpass',1400,.5,1);nz(o,t,.9,'lowpass',600,.5);tn(o,t,.4,260,80,.3)}} // one Babushka rocket: the next launch of the Katyusha kit (babushka-sfx.js); a short synth whoosh until it is loaded
else if(k==='babhit'){if(!babushkaHit(AC,o,t,T||1.3,.5)){/* until loaded the usual impact boom of the rocket plays */}} // the approach and impact of one Babushka rocket, started at the launch so the explosion falls on the impact (babushka-sfx.js); the boom of rkthit stays
else if(k==='rek'){if(!rekShot(AC,o,t,.85)){nz(o,t,.07,'highpass',2200,.25);nz(o,t,.12,'bandpass',1100,.18,1);tn(o,t,.08,240,70,.12)}} // the recruit squad: semi-automatic AK-74 shots (rek-sfx.js); the old sound is the fallback until loaded
else if(k==='eli'){if(!burstFire(AC,o,t,.85,'eli',T?.[0],T?.[1])){nz(o,t,.07,'highpass',2200,.25);nz(o,t,.12,'bandpass',1100,.18,1);tn(o,t,.08,240,70,.12)}} // one sound per burst (autogun-sfx.js); the old sound is the fallback until loaded
else if(k==='fal'){if(!falShot(AC,o,t,.85)){nz(o,t,.07,'highpass',2200,.25);nz(o,t,.12,'bandpass',1100,.18,1);tn(o,t,.08,240,70,.12)}} // twelve real FN FAL shots, one drawn at random (fal-sfx.js); the old sound is the fallback until loaded
else if(k==='ak3'){if(!akShot(AC,o,t,.85,'ak3'))akShot(AC,o,t,.85)}else if(k==='m16'){if(!akShot(AC,o,t,.85)){nz(o,t,.07,'highpass',2200,.25);nz(o,t,.12,'bandpass',1100,.18,1);tn(o,t,.08,240,70,.12)}} // the assault trooper: one recorded shot, on level III another one (ak-sfx.js); the synthetic sound is the fallback until loaded
else if(k==='heli'){o.gain.value*=1.6;nz(o,t,.05,'bandpass',1500,.2,2);tn(o,t,.04,260,110,.08,'square')}
else if(k==='min'){for(let i=0;i<4;i++){const tt=t+i*.055;nz(o,tt,.04,'bandpass',1700,.16,2);tn(o,tt,.03,300,120,.06,'square')}} // the Mosquito's minigun: a real recording, loops while it fires (mini-sfx.js); the old burst until it is loaded
else if(k==='minw'){miniSpin(AC,o,t,.595,0)} // the run-up of the minigun
else if(k==='dro'){for(let i=0;i<4;i++){const tt=t+i*.055;nz(o,tt,.04,'bandpass',1700,.16,2);tn(o,tt,.03,300,120,.06,'square')}}
else if(k==='zar'){if(!zarShot(AC,o,t,.85)){nz(o,t,.04,'highpass',2600,.55);nz(o,t,.6,'lowpass',900,.8);tn(o,t,.55,150,26,.8)}} // the Zar's gun: a real tank-gun recording (zar-sfx.js), the synth until it is loaded
else if(k==='kpz'){if(!kampfpanzerShot(AC,o,t,.85)){nz(o,t,.04,'highpass',2600,.55);nz(o,t,.6,'lowpass',900,.8);tn(o,t,.55,150,26,.8);tn(o,t,.09,420,70,.3,'square');nz(o,t+.09,.5,'lowpass',260,.35)}} // the battle tank of Terra Firma: a real tank-gun recording (kampfpanzer-sfx.js), the old synth until it is loaded
else if(k==='kol'){nz(o,t,.04,'highpass',2600,.55);nz(o,t,.6,'lowpass',900,.8);tn(o,t,.55,150,26,.8);tn(o,t,.09,420,70,.3,'square');nz(o,t+.09,.5,'lowpass',260,.35)} // the gun: a hard crack and a deep thud
else if(k==='mas'){if(!mastodonShot(AC,o,t,.85)){nz(o,t,.06,'highpass',2400,.8);tn(o,t,.12,620,80,.45,'square');nz(o,t,1.3,'lowpass',700,1);tn(o,t,1.2,110,18,1);tn(o,t+.02,.7,62,24,.8,'sawtooth');nz(o,t+.14,1.1,'lowpass',300,.6);nz(o,t+.45,1.4,'lowpass',200,.4);tn(o,t+.5,.3,180,120,.12,'triangle')}} // the Mastodon's gun: a real tank-gun recording (mastodon-sfx.js); the old crack, roar and echo until it is loaded
else if(k==='masi'){if(!mastodonHit(AC,o,t,.9)){nz(o,t,.07,'highpass',2200,.9);tn(o,t,.16,800,60,.5,'square');nz(o,t+.01,2.4,'lowpass',420,1);nz(o,t+.02,.7,'bandpass',450,.8,.6);tn(o,t+.01,2,48,12,1);tn(o,t+.03,.9,90,22,.8,'sawtooth');nz(o,t+.4,1.5,'lowpass',220,.6)}} // the Mastodon's shell going in: a real explosion recording (mastodon-hit-sfx.js); the old bang until it is loaded
else if(k==='masx'){nz(o,t,.07,'highpass',2200,.9);tn(o,t,.16,800,60,.5,'square');nz(o,t+.01,2.4,'lowpass',420,1);nz(o,t+.02,.7,'bandpass',450,.8,.6);tn(o,t+.01,2,48,12,1);tn(o,t+.03,.9,90,22,.8,'sawtooth');nz(o,t+.4,1.5,'lowpass',220,.6);for(let i=0;i<14;i++)nz(o,t+.2+Math.random()*1.2,.06,'bandpass',1400+Math.random()*2400,.16,3)} // its shell going in: an enormous bang, a long rumble, debris
else if(k==='volgaf'){volgaLaunch(AC,o,t,.9)}else if(k==='volgax'){volgaHit(AC,o,t,1.5)}
else if(k==='darf'){dariaFlight(AC,o,t,1.8,T)}else if(k==='darx'){dariaBoom(AC,o,t,1.3)}
else if(k==='javx'){if(!javelinHit(AC,o,t,1)){nz(o,t,.05,'highpass',2800,.75);tn(o,t,.14,700,90,.4,'square');nz(o,t+.02,.5,'bandpass',380,.7,.6);nz(o,t+.02,1.7,'lowpass',320,1);tn(o,t+.02,1.4,42,14,1);tn(o,t+.04,.6,95,28,.65,'sawtooth');nz(o,t+.35,1,'lowpass',180,.5);for(let i=0;i<9;i++)nz(o,t+.15+Math.random()*.8,.05,'bandpass',1500+Math.random()*2200,.15,3)}} // a javelin going in (real recording in javelin-sfx.js, else the synth): a crack, a deep long blow, its echo and falling debris
else if(k==='zarhit'){if(!zarHit(AC,o,t,.9)){nz(o,t,.035,'highpass',3200,.6);tn(o,t,.12,900,120,.3,'square');nz(o,t+.02,.3,'bandpass',520,.6,.7);nz(o,t+.02,1.1,'lowpass',420,.95);tn(o,t+.02,.9,48,17,.95);tn(o,t+.03,.35,110,34,.55,'sawtooth')}} // the impact of the Zar's shell: a real explosion recording (zar-hit-sfx.js), the old bang until it is loaded
else if(k==='bfall'){bombFall(AC,o,t,.7,T)} // the bomber's bombs: whistle and explosion in one (bomb-fall-sfx.js)
else if(k==='vosf'){vosLaunch(AC,o,t,.7,T)} // the Vostok-7's rocket: cut off at the impact (vos-rocket-sfx.js)
else if(k==='vosx'){vosHit(AC,o,t,.9)}
else if(k==='kpzhit'){if(!kpzHit(AC,o,t,.9)){nz(o,t,.035,'highpass',3200,.6);tn(o,t,.12,900,120,.3,'square');nz(o,t+.02,1.1,'lowpass',420,.8)}} // the battle tank's shell goes in (kampfpanzer-hit-sfx.js)
else if(k==='shell'){nz(o,t,.035,'highpass',3200,.6);tn(o,t,.12,900,120,.3,'square');nz(o,t+.02,.3,'bandpass',520,.6,.7);nz(o,t+.02,1.1,'lowpass',420,.95);tn(o,t+.02,.9,48,17,.95);tn(o,t+.03,.35,110,34,.55,'sawtooth');for(let i=0;i<6;i++)nz(o,t+.12+Math.random()*.5,.05,'bandpass',1800+Math.random()*1800,.14,3)} // a shell going in: the bang of the armour, a deep blow, clattering splinters
else if(k==='empset'){tn(o,t,.09,880,880,.18,'square');tn(o,t+.14,.16,1320,1320,.18,'square')} // EMP marked: two short signal notes
else if(k==='emphit'){tn(o,t,.55,90,1900,.3,'sawtooth');tn(o,t+.05,.55,140,2600,.14,'sine');tn(o,t+.5,.9,1500,38,.4,'sine');nz(o,t,.5,'bandpass',600,.3,3);nz(o,t+.5,.8,'lowpass',500,.55)} // warp: the field is sucked up and drops
else if(k==='alarm'){for(const d of[0,.075,.15])tn(o,t+d,.055,2450,2450,.2,'square')} // an enemy air strike: the same beep, higher and faster
else if(k==='jet'){for(const[d,f,l]of[[0,1250,.07],[.11,1250,.07],[.22,1250,.07],[.34,1900,.28]])tn(o,t+d,l,f,f,.16,'square')} // target acquired: three short beeps and a long higher one
else if(k==='mor'){if(!mortarFire(AC,o,t,1)){nz(o,t,.06,'highpass',1200,.25);nz(o,t,.7,'lowpass',450,.7);tn(o,t,.65,70,24,.65);nz(o,t+.12,.5,'lowpass',250,.3)}} // the shot of the artillery: the pop of the tube from a real recording (mortar-sfx.js), the synth until it is loaded
else if(k==='mfall'){if(!mortarFall(AC,o,t,1.75,T||1))sfx('whi',x,y,T)} // the falling shell: the whistle ends with the flight
else if(k==='mbang'){if(!mortarBang(AC,o,t,.95)){nz(o,t,.9,'lowpass',900,.8);tn(o,t,.7,65,20,.7);nz(o,t,.12,'highpass',900,.3)}} // the impact: the loud bang of the recording on the explosion
else if(k==='imp'){nz(o,t,.9,'lowpass',900,.8);tn(o,t,.7,65,20,.7);nz(o,t,.12,'highpass',900,.3);for(let i=0;i<5;i++)nz(o,t+.1+Math.random()*.35,.07,'bandpass',2500,.1,1)}
else if(k==='tex'){nz(o,t,.08,'highpass',1300,.35);nz(o,t,.55,'lowpass',800,.75);tn(o,t,.45,80,26,.6);for(let i=0;i<3;i++)nz(o,t+.08+Math.random()*.25,.05,'bandpass',2400,.09,1)}
else if(k==='boom'){const m=T||1;nz(o,t,.1,'highpass',1500,.4);nz(o,t,1.2*m,'lowpass',700,.9*m);tn(o,t,1*m,60,18,.85*m);nz(o,t+.08,.5,'lowpass',1800,.35);nz(o,t+.35,.45,'lowpass',500,.45);tn(o,t+.35,.15,600,200,.1,'square');for(let i=0;i<6;i++)nz(o,t+.2+Math.random()*.7,.06,'bandpass',2200+Math.random()*1500,.09,1)}
else if(k==='die'){if(!deathCry(AC,o,t,.9)){const f=1+(Math.random()-.5)*.3;nz(o,t,.14,'bandpass',1000,.16,1.5);const os=AC.createOscillator();os.type='sawtooth';os.frequency.setValueAtTime(210*f,t+.06);os.frequency.exponentialRampToValueAtTime(115*f,t+.72);const ga=AC.createGain();ga.gain.setValueAtTime(.0008,t+.06);ga.gain.linearRampToValueAtTime(.7,t+.14);ga.gain.exponentialRampToValueAtTime(.0008,t+.75);const f1=AC.createBiquadFilter();f1.type='bandpass';f1.frequency.value=730;f1.Q.value=5;const f2=AC.createBiquadFilter();f2.type='bandpass';f2.frequency.value=1090;f2.Q.value=6;const g2=AC.createGain();g2.gain.value=.6;os.connect(f1);os.connect(f2);f1.connect(ga);f2.connect(g2);g2.connect(ga);ga.connect(o);os.start(t+.06);os.stop(t+.78);nz(o,t+.45,.22,'lowpass',320,.4);tn(o,t+.45,.2,90,38,.4)}}
else if(k==='whi'){const Tt=T||1,ts=t+Tt*ART_FA,d=Math.max(.3,Tt*(1-ART_FA)),te=ts+d;const s=AC.createOscillator();s.type='sine';s.frequency.setValueAtTime(1900,ts);s.frequency.exponentialRampToValueAtTime(650,te);const vb=AC.createOscillator(),vgn=AC.createGain();vb.frequency.value=7;vgn.gain.value=18;vb.connect(vgn);vgn.connect(s.frequency);const ga=AC.createGain();ga.gain.setValueAtTime(.0005,ts);ga.gain.exponentialRampToValueAtTime(.32,te-.02);ga.gain.linearRampToValueAtTime(.0005,te);s.connect(ga);ga.connect(o);const ns=AC.createBufferSource();ns.buffer=NB;ns.loop=true;const nf=AC.createBiquadFilter();nf.type='bandpass';nf.Q.value=3;nf.frequency.setValueAtTime(3200,ts);nf.frequency.exponentialRampToValueAtTime(1100,te);const ng=AC.createGain();ng.gain.setValueAtTime(.0005,ts);ng.gain.exponentialRampToValueAtTime(.16,te-.02);ng.gain.linearRampToValueAtTime(.0005,te);ns.connect(nf);nf.connect(ng);ng.connect(o);s.start(ts);vb.start(ts);ns.start(ts);s.stop(te+.02);vb.stop(te+.02);ns.stop(te+.02)}}
// the jet hisses across, from the side of the table it comes in on to the one it leaves by. As it passes (over the target after
// PASS seconds of the hiss) everything drops in pitch like a siren going by, and a sweeping comb filter gives the departure its phasing
function hiss(team,y){return hiss0(team,y,kb('ev:hiss'))}function hiss0(team,y,MG){if(MUTE||!AC||!MG)return;const t=AC.currentTime+2.2,PASS=2.5,END=5,side=w=>Math.max(-1,Math.min(1,(R.projC(w,y)[0]-cv.clientWidth/2)/(cv.clientWidth/2||1))),pn=AC.createStereoPanner(),a=side(team?FW:0),z=side(team?0:FW);
pn.pan.setValueAtTime(a,t);pn.pan.linearRampToValueAtTime(z,t+END-.6);pn.connect(MG);
const bus=AC.createGain(),dl=AC.createDelay(.03),wet=AC.createGain(),fb=AC.createGain();bus.connect(pn);bus.connect(dl);dl.connect(wet);wet.connect(pn);dl.connect(fb);fb.connect(dl);
dl.delayTime.setValueAtTime(.0008,t);dl.delayTime.setValueAtTime(.0008,t+PASS-.2);dl.delayTime.exponentialRampToValueAtTime(.011,t+END);wet.gain.setValueAtTime(0,t);wet.gain.setValueAtTime(0,t+PASS-.3);wet.gain.linearRampToValueAtTime(.95,t+PASS+.4);fb.gain.value=.55;
const doppler=(p,hi,lo)=>{p.setValueAtTime(hi,t);p.setValueAtTime(hi*1.04,t+PASS-.3);p.exponentialRampToValueAtTime(lo,t+PASS+.45);p.exponentialRampToValueAtTime(lo*.7,t+END)};
const env=v=>{const g=AC.createGain();g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(v,t+PASS-.25);g.gain.setValueAtTime(v,t+PASS+.2);g.gain.exponentialRampToValueAtTime(.001,t+END);g.connect(bus);return g};
for(const[type,hi,lo,v,q]of[["highpass",4600,1900,.3,.7],["bandpass",6200,2300,.36,2.5],["bandpass",1500,620,.46,.8]]){const s=AC.createBufferSource();s.buffer=NB;s.loop=true;const fl=AC.createBiquadFilter();fl.type=type;fl.Q.value=q;doppler(fl.frequency,hi,lo);s.connect(fl);fl.connect(env(v));s.start(t);s.stop(t+END+.05)}
for(const[hz,v]of[[640,.05],[647,.05],[1290,.022]]){const o=AC.createOscillator();o.type="sawtooth";doppler(o.frequency,hz,hz*.62);const fl=AC.createBiquadFilter();fl.type="lowpass";fl.frequency.value=2600;o.connect(fl);fl.connect(env(v));o.start(t);o.stop(t+END+.05)}} // the whine of the turbines
function fanfare(){return fanfare0(kb('ev:fanfare'))}function fanfare0(MG){if(MUTE||!AC||!MG)return;const t=AC.currentTime+.01,lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2600;lp.connect(MG);
for(const[at,f,d]of[[0,523,.11],[.13,659,.11],[.26,784,.34]]){for(const[m,v]of[[1,.2],[2,.07]]){const o=AC.createOscillator(),ga=AC.createGain();o.type='sawtooth';o.frequency.value=f*m;ga.gain.setValueAtTime(.0008,t+at);ga.gain.linearRampToValueAtTime(v,t+at+.02);ga.gain.setValueAtTime(v,t+at+d*.75);ga.gain.exponentialRampToValueAtTime(.0008,t+at+d);o.connect(ga);ga.connect(lp);o.start(t+at);o.stop(t+at+d+.02)}}}
// the GNSS licence starts: three radar pings with an echo, a pulsar ticking faster while the sweep runs, a low hum under it
function radar(){return radar0(kb('ev:radar'))}function radar0(MG){if(MUTE||!AC||!MG)return;const t=AC.currentTime+.01;
for(let i=0;i<3;i++){const at=t+i*.45;for(const[dl,v]of[[0,.22],[.16,.07]]){const os=AC.createOscillator(),ga=AC.createGain();os.type='sine';os.frequency.setValueAtTime(1320,at+dl);os.frequency.exponentialRampToValueAtTime(1180,at+dl+.8);ga.gain.setValueAtTime(.0008,at+dl);ga.gain.linearRampToValueAtTime(v,at+dl+.006);ga.gain.exponentialRampToValueAtTime(.0008,at+dl+.85);os.connect(ga);ga.connect(MG);os.start(at+dl);os.stop(at+dl+.9)}}
let at=t;for(let i=0;i<16;i++){nz(MG,at,.018,'bandpass',3400,.12,4);tn(MG,at,.015,2200,1800,.03,'square');at+=Math.max(.035,.16*Math.pow(.86,i))}
tn(MG,t,1.5,70,140,.14)}
// the licence ends or is cancelled: the satellite powers down - a falling whine, slowing relay clicks, a last low thunk
function radarOff(){return radarOff0(kb('ev:radarOff'))}function radarOff0(MG){if(MUTE||!AC||!MG)return;const t=AC.currentTime+.01;
for(const[f0,f1,v,ty]of[[880,90,.16,'sine'],[440,45,.07,'triangle']]){const os=AC.createOscillator(),ga=AC.createGain();os.type=ty;os.frequency.setValueAtTime(f0,t);os.frequency.exponentialRampToValueAtTime(f1,t+1.5);ga.gain.setValueAtTime(.0008,t);ga.gain.linearRampToValueAtTime(v,t+.05);ga.gain.exponentialRampToValueAtTime(.0008,t+1.6);os.connect(ga);ga.connect(MG);os.start(t);os.stop(t+1.65)}
let at=t+.05;for(let i=0;i<8;i++){nz(MG,at,.02,'bandpass',2600-i*200,.1-i*.008,4);at+=.06*Math.pow(1.32,i)}
tn(MG,t+1.45,.35,90,40,.22);nz(MG,t+1.45,.25,'lowpass',300,.18)}
function drumroll(){return drumroll0(kb('ev:drumroll'))}function drumroll0(MG){if(MUTE||!AC||!MG)return;const t=AC.currentTime+.01;for(let i=0;i<20;i++){const at=t+i*.032;nz(MG,at,.05,'highpass',1800,.1+i*.011);tn(MG,at,.03,230,170,.05)}
nz(MG,t+.68,.22,'highpass',1400,.6);tn(MG,t+.68,.16,240,120,.3)}
for(const k of['pointerdown','pointerup','touchend','click'])addEventListener(k,()=>{if(!MUTE)au()},true); // capture: every click anywhere counts; a finger only counts for the browser when it is lifted
$('sn').onclick=e=>{e.stopPropagation();au();RADIO.classList.toggle('open');radioPlace()}; // the speaker opens the music panel (no longer mutes)
// the music panel hangs under its button wherever that stands (menu bar, match, phone)
function radioPlace(){if(!RADIO.classList.contains('open'))return;const r=$('sn').getBoundingClientRect();RADIO.style.top=Math.round(r.bottom+6)+'px';RADIO.style.right=Math.max(8,Math.min(innerWidth-RADIO.offsetWidth-8,Math.round(innerWidth-r.right)))+'px'}
addEventListener('resize',radioPlace);
addEventListener('pointerdown',e=>{if(RADIO.classList.contains('open')&&!e.target.closest('#radio,#sn'))RADIO.classList.remove('open')});
// test cheats: +/-1,000,000 $ for the own side (a logged action, the opponent sees it too)
// a new version went live while this one runs: a running match goes on with the old rules (game-room.ts load); a notice says so, a click reloads
let VER0=null,NEWV=null;async function verCheck(){try{const r=await fetch('/api/me',{cache:'no-store'});if(!r.ok)return;const v=(await r.json()).version;if(!v)return;if(VER0===null){VER0=v;return}if(v===VER0||NEWV)return;NEWV=document.createElement('button');NEWV.id='newver';NEWV.type='button';NEWV.textContent=LANG==='de'?'Neue Version online · erst nach dem Spiel neu laden · hier klicken zum Neuladen':'New version online · reload after the match · click to reload now';NEWV.onclick=()=>location.reload();document.body.append(NEWV)}catch(e){}}
verCheck();setInterval(verCheck,45000);
let CHEATS=false;import('./account.js').then(m=>m.loadMe()).then(me=>{CHEATS=!!me.cheats}).catch(()=>{}); // the test buttons only where the server allows them (test worker, local)
const CHB=$('cheat'),CHM=$('cheatm');for(const [el,amount] of [[CHB,1_000_000],[CHM,-1_000_000]])el.onclick=()=>{if(SEAT===null)return;au();order({type:'give',res:'money',amount,to:PL});if(amount>0){order({type:'give',res:'chips',amount:500,to:PL});order({type:'give',res:'scrap',amount:100,to:PL})}};
// speed of the match (1x, 2x, 3x): against the bot at once, against a human once both chose the same
const SPDB=$('spd');SPDB.onclick=()=>{if(SESS.ph!=='play'||SEAT===null)return;const mine=SPDV&&SPDV.at>Date.now()-1500?SPDV.v:SESS.votes[SEAT]||1;const v=SPEEDS[(SPEEDS.indexOf(mine)+1)%SPEEDS.length];SPDV={v,at:Date.now()};au();send({type:'speed',v})};let SPDV=null;
// the speed button shows no text (Bene 23.12.2026): three arrows, as many lit as the game is fast; arrows somebody asked for but that are not agreed yet blink
function spdFace(sp,want){const k=sp+'/'+want;if(SPDB.dataset.k===k)return;SPDB.dataset.k=k;SPDB.innerHTML='<svg viewBox="0 0 30 18" aria-hidden="true">'+[0,1,2].map(i=>'<path class="'+(i<Math.min(sp,want)?'on':i<Math.max(sp,want)?'ask':'off')+'" d="M'+(3+i*9)+' 3l7 6-7 6z"/>').join('')+'</svg>'}
function spdUpdate(){const show=SESS.ph==='play'&&SEAT!==null;if(SPDB.hidden===show)SPDB.hidden=!show;const cs=show&&CHEATS;if(CHB.hidden===cs)CHB.hidden=CHM.hidden=!cs;if(!show)return;const sp=SESS.speed||1,mine=SESS.votes[SEAT]||1,foe=humans().filter(i=>i!==PL).map(i=>SESS.votes[i]||1).find(v=>v!==(SESS.speed||1))??(SESS.speed||1),bot=solo();
spdFace(sp,mine!==sp?mine:!bot&&foe!==sp?foe:sp);
SPDB.title=LANG==='de'?(mine!==sp?'Tempo '+mine+'×: wartet auf den Gegner':!bot&&foe!==sp?'Der Gegner möchte '+foe+'×: klicken bis '+foe+'× zum Annehmen':'Spieltempo (klicken: 1×, 2×, 3×)'):(mine!==sp?'Speed '+mine+'×: waiting for the opponent':!bot&&foe!==sp?'The opponent wants '+foe+'×: click to '+foe+'× to accept':'Game speed (click: 1×, 2×, 3×)');SPDB.setAttribute('aria-label',SPDB.title);SPDB.classList.toggle('on',sp>1)}
addEventListener('keydown',()=>{if(!MUTE)au()},true);
// the keys 1 to 4 switch the camera mode (see CAMM); the old hotkeys of the unit bar are gone (Ben 19.12.2026)

// ---------- options: volume and graphics, remembered in this browser ----------
const MUSIC=createMusic(),NUKE_HUSH=6,NUKE_BACK=8;/* seconds after the impact until the wave has died away (its recording is then below -38 dB), and seconds the music takes to come back; both chosen by the AI */
const num=(k,d)=>{const v=parseFloat(store.get(k));return v>=0&&v<=1?v:d};
const OPT={music:num('wf_vol_music',.6),fx:num('wf_vol_fx',1),res:num('wf_res',1)||1,shadows:store.get('wf_shadows')!=='0',dof:store.get('wf_dof')!=='0',day:store.get('wf_day')!=='0',perf:store.get('wf_perf')==='1',hq:store.get('wf_hq')==='1'&&store.get('wf_perf')!=='1'};PERF.on=OPT.perf;HQ.on=OPT.hq;
/* the music of the menu starts by itself (Bene 22.12.2026, V587). A browser may forbid sound until the first click or key on the page; the track is then loaded and stands ready, so that it plays at that very moment. AC itself stays empty until sound is allowed: nothing of the field may pile up in a clock that stands still */
function autoMusic(){if(AC||PAC||MUTE)return;try{PAC=newAC()}catch(e){return}const on=()=>{if(PAC.state==='running'&&!AC)au()};PAC.addEventListener('statechange',on);PAC.resume().catch(()=>{});MUSIC.start(PAC);on()}
if(!navigator.webdriver||/[?&]start\b/.test(location.search))setTimeout(autoMusic,0);
function mix(fade){MUSIC.volume(MUTE?0:OPT.music*(ACTB?[.8,1,1.3][ACTN]:1)/* Classic: the music grows with the act */,fade);if(MG)MG.gain.value=.5*OPT.fx}
// the radio in the top right corner: which track is on, pause and next
const RADIO=document.createElement('div');RADIO.id='radio';RADIO.innerHTML='<span class="rd-t" aria-live="off">\u266a</span><div class="rd-b"><button type="button" class="rd-b0"></button><button type="button" class="rd-p"></button><button type="button" class="rd-n"></button></div><label class="rd-l"><span class="rd-n1"></span><input type="range" class="rd-v" min="0" max="100" step="1" aria-label="Music volume"></label><label class="rd-l"><span class="rd-n2"></span><input type="range" class="rd-f" min="0" max="100" step="1" aria-label="Effects volume"></label><p class="rd-note">Unlike the game itself, No Man\'s Table\'s soundtrack was made without using any AI. &lt;3</p>';($('hud')||document.body).appendChild(RADIO);
const RD_PLAY='<svg viewBox="0 0 16 16" width="14" height="14"><path d="M4 2.500v11l9-5.500z" fill="currentColor"/></svg>',RD_PAUSE='<svg viewBox="0 0 16 16" width="14" height="14"><path d="M3.500 2h3.200v12H3.500zM9.300 2h3.200v12H9.300z" fill="currentColor"/></svg>',RD_PREV='<svg viewBox="0 0 16 16" width="14" height="14"><path d="M13.500 2.500v11l-8-5.500zM4.500 2.500H2v11h2.500z" fill="currentColor"/></svg>',RD_NEXT='<svg viewBox="0 0 16 16" width="14" height="14"><path d="M2.500 2.500v11l8-5.500zM11.500 2.500h2.500v11h-2.500z" fill="currentColor"/></svg>';
RADIO.querySelector('.rd-n').innerHTML=RD_NEXT;RADIO.querySelector('.rd-b0').innerHTML=RD_PREV;
MUSIC.onChange(i=>{RADIO.querySelector('.rd-t').textContent='\u266a '+i.name;RADIO.querySelector('.rd-t').title=i.artist+' \u2013 '+i.name;const p=RADIO.querySelector('.rd-p');p.innerHTML=i.paused?RD_PLAY:RD_PAUSE;const l=i.paused?(LANG==='de'?'Radio weiter':'Resume radio'):(LANG==='de'?'Radio anhalten':'Pause radio');p.title=p.ariaLabel=l;RADIO.querySelector('.rd-n').title=RADIO.querySelector('.rd-n').ariaLabel=LANG==='de'?'Nächster Titel':'Next track';RADIO.querySelector('.rd-b0').title=RADIO.querySelector('.rd-b0').ariaLabel=LANG==='de'?'Vorheriger Titel':'Previous track';RADIO.querySelector('.rd-v').ariaLabel=RADIO.querySelector('.rd-v').title=LANG==='de'?'Lautstärke Musik':'Music volume';RADIO.querySelector('.rd-f').ariaLabel=RADIO.querySelector('.rd-f').title=LANG==='de'?'Lautstärke Soundeffekte':'Sound effects volume';RADIO.querySelector('.rd-n1').textContent=LANG==='de'?'Musik':'Music';RADIO.querySelector('.rd-n2').textContent=LANG==='de'?'Effekte':'Effects';RADIO.dataset.off=i.paused?'1':''});
RADIO.querySelector('.rd-b0').onclick=()=>{au();MUSIC.prev()};RADIO.querySelector('.rd-p').onclick=()=>{au();MUSIC.toggle()};
const RV=RADIO.querySelector('.rd-v');RV.value=Math.round(OPT.music*100);RV.oninput=e=>{OPT.music=e.target.value/100;store.set('wf_vol_music',OPT.music);const o=$('volMusic');if(o)o.value=e.target.value;mix();ui()};RADIO.querySelector('.rd-n').onclick=()=>{au();MUSIC.next()};
const RF=RADIO.querySelector('.rd-f');RF.value=Math.round(OPT.fx*100);RF.oninput=e=>{OPT.fx=e.target.value/100;store.set('wf_vol_fx',OPT.fx);const o=$('volFx');if(o)o.value=e.target.value;mix();if(au())uiSnd('open')};
function gfx(){R3?.setQuality({scale:OPT.res,shadows:OPT.shadows&&!OPT.perf,hq:OPT.hq,dof:OPT.dof});$('gfxShadows').disabled=OPT.perf}
function initOptions(){
$('volMusic').value=Math.round(OPT.music*100);$('volFx').value=Math.round(OPT.fx*100);$('gfxRes').value=String(OPT.res);$('gfxShadows').checked=OPT.shadows;$('gfxDof').checked=OPT.dof;$('gfxDay').checked=OPT.day;initGfxMenu(OPT,gfx,store);
$('volMusic').oninput=e=>{RV.value=e.target.value;OPT.music=e.target.value/100;store.set('wf_vol_music',OPT.music);mix()};
$('volFx').oninput=e=>{RF.value=e.target.value;OPT.fx=e.target.value/100;store.set('wf_vol_fx',OPT.fx);mix()};
$('gfxRes').onchange=e=>{OPT.res=Number(e.target.value);store.set('wf_res',OPT.res);gfx()};
$('gfxDay').onchange=e=>{OPT.day=e.target.checked;store.set('wf_day',OPT.day?'1':'0')}; // the hour goes to R.frame (day-cycle.js)
$('gfxDof').onchange=e=>{OPT.dof=e.target.checked;store.set('wf_dof',OPT.dof?'1':'0');gfx()};
$('gfxShadows').onchange=e=>{OPT.shadows=e.target.checked;store.set('wf_shadows',OPT.shadows?'1':'0');gfx()};
$('optBtn').onclick=e=>{e.stopPropagation();openOptions()};
window.hfOptionsReady=true; // the options window may open now (options-menu.js)
mountColorPickers(store);mix();gfx()}

// ---------- fog of war: the enemy half stays classified until the GNSS licence runs (b.gnss); own units see as far as they shoot ----------
let FOG=null,HID=new Set(),FADE=new Map(),GNSS0=false,FD=0,FGRID=null,FGT=0,FGC=0,FMEM={m:null};// FD: how far the fog reaches back over the middle (to the edge of the town)
const inFog=x=>ME===0?x>FW/2-FD:x<FW/2+FD;
const sstep=(a,b,x)=>{const k=Math.max(0,Math.min(1,(x-a)/(b-a)));return k*k*(3-2*k)};
// how much fog lies on a point (0 = clear, 1 = full): the same soft field the fog shader draws (FOG_IN: the clear core of a hole)
const FOG_IN=.6,fogAt=(x,y)=>{if(!FOG||!inFog(x))return 0;let v=fogGridAt(FOG.grid,x,y);if(v===null){v=1;for(const h of FOG.holes){v=Math.min(v,sstep(h[2]*FOG_IN,h[2],Math.hypot(x-h[0],y-h[1])));if(!v)break}}const into=(x-FW/2)*(ME===0?1:-1)+FD;if(FOG.front!==undefined)v*=sstep(FOG.front-260,FOG.front,into);return v*sstep(0,160,into)};
// the licence wipes the fog off from the middle outwards (syncFog in render3d.js, same numbers): what lies behind it stays hidden until then
const WIPE_MS=1400;const WIPE_TO=()=>FW/2+1100+FD;let WIPE=null,LASTFOG=null;
const yardHid=()=>!!FOG&&!(FOG.front-260>FW/2+300+FD);
const fogged=(x,y)=>fogAt(x,y)>.75;
// aboard the own gunship (gunship.js) the whole table lies open
const myShip=b=>b&&SEAT!==null?b.gunships.find(g=>isMine(g)&&b.tick>=g.tick&&b.tick<g.until):undefined;
const gunshipAir=b=>b&&b.gunships.length?{tick:b.tick,own:myShip(b)?.id,ships:b.gunships.filter(g=>b.tick<g.until),shells:b.bombs.slice(b.bomb).filter(s=>s.gun!==undefined).map(s=>({...s,ship:b.gunships.findLast(g=>g.team===s.team)})).filter(s=>s.ship)}:null;
let GUNV=null;
function gunView(){if(!GUNV&&myShip(B()))GUNV=createGunshipView({lang:LANG,team:ME,colors:[0,1].map(t=>t===ME?COL.own:COL.enemy),battle:B,ship:()=>myShip(B()),sim:k=>R.sim(k),sound:tallySound,
camera:{focus:(x,y,z)=>R.focus(x,y,z),orbit:(y,t)=>R.orbit(y,t),project:(x,y,z)=>R.projC(x,y,z),pick:(x,y)=>R.pick(x,y),reset:()=>R.reset()},
fire:(gun,x,y)=>order({type:'shot',gun,x:Math.round(x),y:Math.round(y)})});if(GUNV){GUNV.frame();if(!GUNV.on)GUNV=null}}
// enemies come out of the fog softly: fully there only where it has cleared
const unitAlpha=(x,y)=>1-sstep(.15,.75,fogAt(x,y));
// a clearing whose unit is gone (dead, expired, ...) closes softly: its radius shrinks to nothing over FOG_CLOSE ms
const FOG_CLOSE=1600;let HOLES=new Map(),CLOSING=[];
function fogUpdate(b){HID=new Set();FADE=new Map();FOG=null;FD=b&&b.city&&b.city.length?(b.fogD??=fogReach(b.city,FW)):0;if(!b||SEAT===null||S.ph!=='bat'||b.over||myShip(b)){HOLES=new Map();CLOSING=[];WIPE=LASTFOG=null;FMEM={m:null};FGRID=null;return}
if(gnssOn(b)){HOLES=new Map();CLOSING=[];FMEM={m:null};FGRID=null;if(LASTFOG){WIPE={t:performance.now(),f:LASTFOG};LASTFOG=null}const k=WIPE?(performance.now()-WIPE.t)/WIPE_MS:1;if(k>=1){WIPE=null;return}FOG={...WIPE.f,front:k*WIPE_TO()};foes(b);return}
WIPE=null;
const holes=[],now=new Map();for(const u of b.units){if(u.team!==ME&&u.t==='spw'&&u.stn===2&&!u.dead&&!u.home){holes.push([u.x,u.y,SPW.sight,null,null]);now.set(u.id,[u.x,u.y,SPW.sight,null,null]);continue}/* a spawn truck that is set up shows itself */if(u.team!==ME||u.dead||u.home||u.t==='mgx')continue;/* the fortified nest of the start reveals nothing */const r=revealRadius(u,b.city,sitSight(b,ME));/* own units clear the fog up to FOG_SIGHT times as far as they shoot (a quarter less in the town); the rules in sim.js use the same */const ez=roofEye(u),own=ez?b.city?.[u.roof??u.gar]:null;/* on a roof: sees over low houses, see sim.js roofEye */if(ME===0?u.x+r>FW/2-FD:u.x-r<FW/2+FD){holes.push([u.x,u.y,r,ez,own]);now.set(u.id,[u.x,u.y,r,ez,own])}if(HELIS.has(u.t)&&(ME===0?u.x+625>FW/2-FD:u.x-625<FW/2+FD))holes.push([u.x,u.y,Math.min(sitSight(b,ME),HELI_SIGHT.r)/.8,HELI_SIGHT.eye,null]);/* helicopters: all within 500, behind houses too (the edge of a clearing thins out beyond 0.8 r) */const g=gazeEye(u,b.city,sitSight(b,ME));if(g)holes.push(g)/* a head turned to the side: a forward clearing */}
const t=performance.now();for(const[id,h]of HOLES)if(!now.has(id))CLOSING.push({h,t});HOLES=now;
CLOSING=CLOSING.filter(c=>t-c.t<FOG_CLOSE);for(const c of CLOSING){const k=(t-c.t)/FOG_CLOSE,e=1-k*k*(3-2*k);holes.push([c.h[0],c.h[1],c.h[2]*e])}
if(t-FGT>Math.max(150,FGC*7)){FGRID=buildFogGrid(b.city,holes,FW,b.ch,FMEM,Math.min(.5,(t-FGT)/1000));FGC=performance.now()-t;FGT=t}// the grid costs time: never more than about one seventh of it// houses block the view: one grid for screen and unit visibility
FOG=LASTFOG={side:ME,holes,grid:FGRID,d:FD};foes(b)}
function foes(b){for(const u of b.units){if(u.team===ME)continue;const a=unitAlpha(u.x,u.y);if(a<.02)HID.add(u);else if(a<.999)FADE.set(u,a)}}
const gnssOn=b=>!!b?.gnss&&!!(b.gnss[ME]||b.gnss[ME+2]); // the partner's licence lifts the fog for both
const fogMask=a=>yardHid()?a.map((v,i)=>(i&1)===ME?v:typeof v==='number'?0:false):a;
// ---------- corpses ----------
const CP=[];
// killed by a grenade: thrown away from the blast, the closer the further; the body lies where it comes down
const wreck=u=>{const w=wreck0(u);if(u.blown?.nuke){const to=flung(u);w.fx=w.x;w.fy=w.y;w.x=to.x;w.y=to.y;w.nuke=1;w.t0=performance.now()}return w};
function blownCp(c,u){if(u.blown.nuke){const to=flung(u);c.nuke=1;c.fx=c.x;c.fy=c.y;c.x=to.x;c.y=to.y;c.fd=to.a;return c}const d=Math.hypot(u.x-u.blown.x,u.y-u.blown.y),far=u.blown.tank?190+70*Math.random():45+60*Math.max(0,1-d/75);c.tank=!!u.blown.tank;c.fx=c.x;c.fy=c.y;c.x=Math.max(30,Math.min(FW-30,c.x+Math.cos(c.fd)*far));c.y=Math.max(10,Math.min(RT.h-10,c.y+Math.sin(c.fd)*far));return c}
// what killed him, for the way he falls (looks only): the enemy standing where the last hit came from
function killerOf(u){const lh=u.lh,b=B();if(lh?.by)return lh.by;if(!lh||!b)return'';let best=null,bd=90*90;for(const o of b.units){if(o.team===u.team)continue;const d=(o.x-lh.x)**2+(o.y-lh.y)**2;if(d<bd){bd=d;best=o}}return best?(best.t==='sol'?best.w:best.t):''}
function mkCp(u){const lh=u.lh,fd=(lh?Math.atan2(u.y-lh.y,u.x-lh.x):Math.random()*6.283)+(Math.random()-.5)*.7;if(CP.length>200)CP.shift();return{t:B()?.tick??0,id:u.id,x:u.x,y:u.y,team:u.team,w:skinOf(u),by:killerOf(u),fd,t0:performance.now(),R:12+Math.random()*7,s:Array.from({length:8},()=>Math.random()),br:Array.from({length:12},()=>.72+Math.random()*.55)}}

// ---------- the field: follows the server clock, effects from the simulation's events ----------
// a short two-note chime each time a 20 s tick is through (not while catching up, replaying or after the end)
function tickSound(){const t=AC.currentTime,M=kb('ev:tick');tn(M,t,.16,880,880,.13);tn(M,t+.1,.3,1318,1318,.1)}let chimeFor=null,chimeAt=0;function tickChime(b,quiet){const n=Math.floor(Math.max(0,b.tick)/RT.ticks),fresh=chimeFor!==b;if(!fresh&&n>chimeAt&&!quiet&&!SESS.replaying&&!b.over&&!MUTE&&AC&&MG){tickSound()}chimeFor=b;chimeAt=n}
function frameStep(dt){let b=B(),demo=false;if(b&&DEMO.b)DEMO.stop();if(!b){b=SHOW.b||DEMO.b;demo=true;if(!b)return}if(MG){const g=demo&&!SHOW.b?0:.5*OPT.fx;if(MG.gain.value!==g)MG.gain.value=g}/* menu backdrop: no battle sound, only the music */
if(SEAT!==null&&S.ph==='bat'&&b.dry[PL]&&!WASDRY)msg('dry');WASDRY=b.dry[PL];dryWatch(b);hurtWatch(b);
const lag=SESS.ph==='play'?SESS.target()-b.tick:0,quiet=lag>30,ev=demo?(SHOW.b?SHOW.step(dt):DEMO.step(dt)):SESS.advance();if(!demo)tickChime(b,quiet);
if(quiet){for(const e of ev)if(e.k==='death'){if(e.u.t==='sol')CP.push(mkCp(e.u));else WR.push({...wreck(e.u),still:1/* caught up on: it lies there already */})}}
else{ev.forEach(PERF.on?e=>{const n=PT.length;effect(e);if(EXPL.has(e.k)&&PT.length>n)PT.length=n}:effect);GUNV?.events(ev);if(HL){HL.events(ev);SHK=JSHK=0}for(const u of b.units)dustOf(u,dt);for(const u of b.units)if(u.t!=='sol'&&!u.dead&&!u.home&&!HID.has(u)&&u.hp<.4*u.mh)damaged(u,dt)}
if(S.fl.size){const at=new Map(b.units.map(u=>[u.id,u]));for(const[id,f]of S.fl){f.l-=dt;const s=at.get(id),t=at.get(f.tg);if(f.l<=0||!s||s.dead){S.fl.delete(id);continue}f.x=s.x;f.y=s.y;if(t&&!t.dead){f.x2=t.x;f.y2=t.y}f.hide=!!FOG&&s.team!==ME&&fogged(s.x,s.y)}}
actWatch(demo?null:b);buildSounds();
// corpses and wrecks (with their fires) go 30 s after death; the 3D view drops whatever leaves these lists
while(CP.length&&b.tick-CP[0].t>RT.corpseTicks)CP.shift();while(WR.length&&b.tick-WR[0].t>RT.wreckTicks)WR.shift();
if(b.tick%4===0)for(const u of b.units){if(u.rpr!==undefined&&b.tick-u.rpr<6){const a=u.a??0;for(let i=0;i<3;i++)PT.push({x:u.x+Math.cos(a)*20,y:u.y+Math.sin(a)*20,vx:Math.cos(a)*40+(Math.random()-.5)*160,vy:Math.sin(a)*40+(Math.random()-.5)*160,h:25,vh:60+Math.random()*120,l:.4+Math.random()*.3,s:5+Math.random()*4,k:1,m:.5})}} // sparks where a pioneer repairs
S.sh=b.shells;S.bu=b.bullets;S.na=b.nades;S.mi=b.missiles;S.fx.forEach(f=>f.l-=dt);S.up=S.up.filter(a=>performance.now()-a.t0<ASCEND_MS);S.fx=S.fx.filter(f=>f.l>0);
// whoever sees the first unit in the enemy strip reports it; the server takes the first report
if(SESS.replaying&&b.over&&!REPDONE){REPDONE=true;SESS.replaying=false;showEnded(true)}
if(ENDWAIT&&b.over&&S.ph==='over'&&!SESS.replaying&&performance.now()>=ENDWAIT){ENDWAIT=0;tallyEnd()}
if(b.over&&(S.ph==='bat'||S.ph==='over')&&!SESS.replaying&&SEAT!==null&&!SENT_OVER){SENT_OVER=true;const ms=matchStats(b),pw=strength(b).total;send({type:'over',winner:b.winner,tick:b.tick,stats:ms,detail:{series:[...b.series,sample(b)],events:b.events,power:[pw[0],pw[1]],secs:b.tick/60,names:[nameOf(0),nameOf(1)],facs:b.factions??null,stats:ms}})}}
const cellOn=(x,y)=>{const b=B(),a=b&&PLACING?onGrid(b,{key:PLACING,x,y}):{x,y};return[a.x,a.y]}; // "Classic Alternativ": emplacements stand on the grid of 100
/** The cells one may build on while an emplacement is being placed, for the picture. */
function buildGrid(){const b=B();if(!b?.alt||!live()||!PLACING||PLACING==='tun'||!fortCards(true).includes(PLACING))return null;const z=fortZoneFor(b,PL,PLACING);if(!z)return null;const x0=Math.ceil((z[0]-50)/100)*100,x1=Math.floor((z[1]-50)/100)*100+100;return x1>x0?{x0,x1,y0:0,y1:Math.floor((b.ch-90)/100)*100+100}:null}
const inZone=(x,y)=>{const b=B(),z=b&&fortZoneFor(b,PL,PLACING);return!!z&&x>=z[0]&&x<=z[1]&&y>=40&&y<=b.ch-40};
const ghost2=()=>PLACING==='tun'&&TUNP&&live()?{t:'tun',x:TUNP.x,y:TUNP.y,team:ME,...(DU()?{own:PL}:{})}:null;
const target=()=>!B()&&SHOW.duel?.aim?SHOW.duel.aim:PLACING==='tun'&&TUNP&&live()?{x:TUNP.x,y:TUNP.y,r:TUN.maxLen}:(PLACING==='strike'||PLACING==='emp'||PLACING==='nuke')&&live()&&S.mx>=0?{x:S.mx,y:S.my,r:PLACING==='emp'?EMP.r:PLACING==='nuke'?NUKE.r:STRIKE.r}:null;
// where an air strike is about to come down, from the order until the last round has hit: red for an enemy one, blinking white for one's own
const dangers=(b,seated=SEAT!==null)=>b&&seated?[...b.nukes.filter(s=>(b.tick-s.tick)*DT<NUKE.delay).map(s=>({x:s.x,y:s.y,r:NUKE.r,own:s.team===ME})),...b.strikes.filter(s=>(b.tick-s.tick)*DT<STRIKE.to+.1).map(s=>({x:s.x,y:s.y,r:STRIKE.r,own:s.team===ME})),...b.emps.filter(s=>(b.tick-s.tick)*DT<EMP.delay).map(s=>({x:s.x,y:s.y,r:EMP.r,own:s.team===ME}))]:[];
// the approach and explosion of an air strike: started by the match time, so that the explosion falls on the impact at every game speed (and not at all during a pause)
const SSND=new Map();function evSnd(k,f){if(MUTE||!AC||!MG)return;f(AC,kb('ev:'+k))}
function strikeAudio(b){if(!b||!strikeReady())return;const sp=SHOW.b?1:SESS.speed||1,now=performance.now();for(const s of b.strikes){const lead=(STRIKE.from-(b.tick-s.tick)*DT)/sp,key=s.id+':'+s.tick;if(lead>2.9||lead<.2||now-(SSND.get(key)??-9e9)<4000)continue;SSND.set(key,now);evSnd('strikebomb',(a,d)=>strikeApproach(a,d,1,lead))}}
const strikes=b=>b?b.strikes.filter(s=>b.tick-s.tick<720).map(s=>({id:s.id,t:(b.tick-s.tick)/60,bombs:s.bombs})):null;
const ghost=()=>PLACING==='tun'&&TUNP&&live()&&S.mx>=0?{t:'tux',x:tunExit(S.mx,S.my)[0],y:tunExit(S.mx,S.my)[1],team:ME,...(DU()?{own:PL}:{})}:PLACING==='tun'&&live()&&S.mx>=0?{t:'tun',x:S.mx,y:S.my,team:ME,...(DU()?{own:PL}:{})}:PLACING&&PLACING!=='strike'&&PLACING!=='emp'&&PLACING!=='nuke'&&live()&&S.mx>=0&&(PLACING==='tun'?TUNP:inZone(...cellOn(S.mx,S.my))&&(!B()?.alt||!['taken','half'].includes(fortCheck(view().p,PL,{key:PLACING,x:S.mx,y:S.my,r:WROT}))))?{t:PLACING,x:cellOn(S.mx,S.my)[0],y:cellOn(S.mx,S.my)[1],team:ME,...(DU()?{own:PL}:{}),...(PLACING==='wire'?{ang:Math.atan2(WIRE.dirs[WROT][1],WIRE.dirs[WROT][0])}:{})}:null;
// life bars over the units (a flat overlay, always readable)
// inside a running EMP the picture breaks up like a worn video tape: lines torn sideways, colour fringes, snow and a rolling bar
function empFx(){const b=B();if(!b?.emps)return;const now=performance.now(),rect=cv.getBoundingClientRect(),k=cv.width/(rect.width||1),R2=Math.random;
for(const s of b.emps){const age=(b.tick-s.tick)*DT-EMP.delay;if(age<0||age>=EMP.secs)continue;
const pts=[];for(let i=0;i<40;i++){const a=i/40*6.2832;pts.push(R.projC(s.x+Math.cos(a)*EMP.r,s.y+Math.sin(a)*EMP.r,4))}
const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys)-8,y1=Math.max(...ys),W=x1-x0,H2=y1-y0;if(W<4||H2<4)continue;
const fade=Math.min(1,age*4,(EMP.secs-age)*1.5),burst=age<.6?1-age/.6:0;
ox.save();ox.beginPath();pts.forEach((p,i)=>ox[i?'lineTo':'moveTo'](p[0],p[1]-8*Math.max(0,-Math.sin(i/40*6.2832))));ox.closePath();ox.clip();ox.globalAlpha=fade;
const step=Math.floor(now/70),rnd=n=>{const v=Math.sin(n*127.1+step*311.7)*43758.5453;return v-Math.floor(v)};
for(let y=y0,i=0;y<y1;i++){const sh=3+rnd(i)*9,tear=rnd(i+40),off=tear>.72?(rnd(i+80)-.5)*Math.max(36,W*.35):(rnd(i+80)-.5)*7+Math.sin(y*.11+now/90)*3.5,off2=off*(1+burst*4);
ox.drawImage(cv,(x0-rect.left)*k,(y-rect.top)*k,W*k,sh*k,x0+off2,y,W,sh);
if(tear>.72){ox.fillStyle=rnd(i+7)>.5?'rgba(255,40,90,.28)':'rgba(40,230,255,.28)';ox.fillRect(x0+off2,y,W,sh*.6)}y+=sh}
ox.fillStyle='rgba(20,60,110,.08)';ox.fillRect(x0,y0,W,H2);
ox.fillStyle='rgba(0,0,0,.08)';for(let y=y0;y<y1;y+=3)ox.fillRect(x0,y,W,1);
for(let i=0;i<60;i++){ox.fillStyle=R2()>.5?'rgba(255,255,255,.55)':'rgba(10,14,20,.5)';ox.fillRect(x0+R2()*W,y0+R2()*H2,1+R2()*7,1+R2())}
const roll=y0+(now/9)%(H2+40)-20;ox.fillStyle='rgba(220,240,255,.2)';ox.fillRect(x0,roll,W,14);ox.fillStyle='rgba(255,255,255,.35)';ox.fillRect(x0,roll+5,W,2);
if(burst){ox.fillStyle='rgba(190,225,255,'+burst*.6+')';ox.fillRect(x0,y0,W,H2)}
ox.restore();
ox.save();ox.globalAlpha=fade*(.45+.35*R2());ox.strokeStyle='#7fd8ff';ox.lineWidth=1.5;ox.setLineDash([9,6,2,6]);ox.lineDashOffset=-now/30;ox.beginPath();pts.forEach((p,i)=>ox[i?'lineTo':'moveTo'](p[0]+(R2()-.5)*3,p[1]+(R2()-.5)*3));ox.closePath();ox.stroke();ox.restore()}}
// what a unit has just earned for a kill: small green figures that rise from it and fade
let BOUNTY=[];
function bounties(L){const now=performance.now();if(HL||S.ph!=='bat'&&!SESS.replaying){BOUNTY=[];return}BOUNTY=BOUNTY.filter(q=>now-q.t<1300);if(!BOUNTY.length)return;ox.save();ox.font='400 '+Math.round(Math.max(8,Math.min(11,6.5*R.cam.zs)))+"px 'ShareTechMono','Cascadia Mono',Consolas,monospace";ox.textAlign='center';ox.textBaseline='bottom';ox.lineWidth=2.5;ox.lineJoin='round';
for(const q of BOUNTY){const u=L.find(v=>v.id===q.id),k=(now-q.t)/1300,p=R.projC(u?u.x:q.x,u?u.y:q.y,q.air?(planeZ(q.id)??86)+64:100),y=p[1]-4-18*k;ox.globalAlpha=Math.min(1,k*8,(1-k)*2.5);ox.strokeStyle='rgba(0,20,0,.85)';const tx=q.txt??'+'+q.amount;ox.strokeText(tx,p[0],y);ox.fillStyle=q.col??'#5dff8a';ox.fillText(tx,p[0],y)}ox.restore()}
// health bars of units: only after damage (2 s, then they fade out over 0.6 s), or while the mouse is over the unit or it is selected (Ben 16.12.)
const DMG=new WeakMap(),RLB=new WeakMap();let HOV=null;const BAR_HOLD=2000,BAR_FADE=600;
function barAlpha(u,now){let m=DMG.get(u);if(!m){m={hp:u.hp,t:-1e9};DMG.set(u,m)}else{if(u.hp<m.hp)m.t=now;m.hp=u.hp}
if(u.id===SEL||u.id===HOV||SHOW.duel)return 1;const age=now-m.t;return age<BAR_HOLD?1:age<BAR_HOLD+BAR_FADE?1-(age-BAR_HOLD)/BAR_FADE:0}
function bars(L){const w=cv.clientWidth,h=cv.clientHeight,d=Math.min(devicePixelRatio||1,2);
if(ov.width!==Math.round(w*d)||ov.height!==Math.round(h*d)){ov.width=Math.round(w*d);ov.height=Math.round(h*d)}
ox.setTransform(d,0,0,d,0,0);ox.clearRect(0,0,w,h);if(SHOW.b?!SHOW.duel:S.ph!=='bat'&&!SESS.replaying)return;
empFx();
const z=SHOW.duel?Math.max(1.6,Math.min(7,.42*R.roomZoom()*R.unitScale)):.42*R.cam.zs*R.unitScale;
const nowB=performance.now();
for(const u of L){const ba=barAlpha(u,nowB);if(ba<=0.01)continue;ox.globalAlpha=ba;const p=R.projC(u.x,u.y,U[u.t].air?(planeZ(u.id)??86)+52:91),f=Math.max(0,u.hp/u.mh);const col=u.team===ME?(isMine(u)||SEAT===null?barColor(COL.own,true):MATE()):barColor(COL.enemy,false),dark=isDark(col); // a black team colour gets its bar on white
const bw=9*z,bh=Math.max(1.5,.8*z),x=p[0]-bw/2; // a short, flat bar
if(dark){ox.fillStyle='#fff';ox.fillRect(x-1,p[1]-1,bw+2,bh+2)}else{ox.fillStyle='#111';ox.fillRect(x,p[1],bw,bh)}ox.fillStyle=col;ox.fillRect(x,p[1],bw*f,bh)}
ox.globalAlpha=1;for(const u of L){if(u.xl!==2||u.dead)continue;const p=R.projC(u.x,u.y,U[u.t].air?(planeZ(u.id)??86)+52:91),x=p[0]+4.5*z+3,y=p[1]+Math.max(.75,.4*z);ox.font='700 '+Math.max(9,Math.min(14,4*z))+"px Bahnschrift,'Segoe UI',system-ui,sans-serif";ox.textBaseline='middle';ox.lineWidth=3;ox.strokeStyle='rgba(12,13,15,.9)';ox.strokeText('II',x,y);ox.fillStyle='#ffd24a';ox.fillText('II',x,y)} // level II beside the health bar, level III is the star (tacDraw)
// the reload: a tiny white bar pinned right under the health bar, just as long and much thinner; it runs from empty to full between two shots (units with a reload from 0.5 s, reload-bar.js)
for(const u of L){if(u.load>0||u.sal)continue;let m=RLB.get(u);if(!m){m=newReloadMemory(nowB);RLB.set(u,m)}const q=reloadFill(m,u,nowB);if(q<0)continue;const p=R.projC(u.x,u.y,U[u.t].air?(planeZ(u.id)??86)+52:91),bw=9*z,bh=Math.max(1.5,.8*z),rh=Math.max(.8,bh*.35),x=p[0]-bw/2,y=p[1]+bh;ox.fillStyle='rgba(0,0,0,.4)';ox.fillRect(x,y,bw,rh);ox.fillStyle='#fff';ox.fillRect(x,y,bw*q,rh)}
for(const u of L){if(!(u.load>0||u.sal))continue;const p=R.projC(u.x,u.y,138),bw=16*z,bh=Math.max(2.5,1.6*z),x=p[0]-bw/2,y=p[1]+Math.max(3,2.4*z),N=(U[u.t].rockets??U[u.t].cruise).n;ox.fillStyle='rgba(6,12,18,.85)';ox.fillRect(x-1,y-1,bw+2,bh+2);ox.fillStyle=u.sal?'#ff7a3c':'#ffc94a';ox.fillRect(x,y,bw*(u.sal?1-u.sal.n/N:1-u.load/(u.loadT||1)),bh)}
for(const s of siteList()){const p=R.projC(s.x,s.y,s.u?135:175),bw=30*z,bh=3.6*z,q=1-s.left/RT.buildTicks;ox.fillStyle='rgba(6,12,18,.85)';ox.fillRect(p[0]-bw/2-1.5,p[1]-1.5,bw+3,bh+3);ox.fillStyle='#ffc94a';ox.fillRect(p[0]-bw/2,p[1],bw*q,bh);ox.strokeStyle='rgba(255,201,74,.8)';ox.lineWidth=1;ox.strokeRect(p[0]-bw/2-1.5,p[1]-1.5,bw+3,bh+3)}tacDraw(L,w,h,z,d)}
// what is going up right now and may be seen: emplacements (u) and yard buildings (key)
// the partner's units: the own colour, half way to white (health bars), so everybody sees which units obey him
let MATEK='',MATEC='';const MATE=()=>{if(MATEK!==COL.own){MATEK=COL.own;MATEC='#'+[1,3,5].map(i=>Math.round(parseInt(COL.own.slice(i,i+2),16)*.45+255*.55).toString(16).padStart(2,'0')).join('')}return MATEC};
function siteList(){const b=B();if(!b)return[];const out=[];
for(const u of b.units)if(u.cons>0&&!u.dead&&!(FOG&&u.team!==ME&&fogged(u.x,u.y)))out.push({u,x:u.x,y:u.y,left:u.cons});
for(const team of playersOf(b))if(!yardHid()||(team&1)===ME)for(const[key,left]of Object.entries(b.works?.[team]??{})){const p=sitePos(team,key,!!b.duo,FW);out.push({key,x:p.x,y:p.y,left})}
return out}
let TOCK=false;
// every hit of a pickaxe is heard; silent while the match stands still
// how well a quiet sound at (x, y) is heard, 0 to 1: only when zoomed in on the spot, fading as the camera draws back or looks elsewhere
function earshot(x,y){const[sx,sy]=R.projC(x,y),w=cv.clientWidth,h=cv.clientHeight,d=Math.hypot((sx-w/2)/(w/2||1),(sy-h/2)/(h/2||1)),c=v=>Math.max(0,Math.min(1,v));return c((R.cam.zs-1.4)/1.4)*c((1.1-d)/.4)} // silent off screen, so never while looking at the battlefield up close
// soft footsteps of the soldiers near the camera: one step per STRIDE of way walked, only when zoomed in (earshot)
const DRVM=new Map();let DRVB=null;function driveSounds(){const b=B()||SHOW.b;if(!AC||!MG||MUTE)return;const out=[];if(b&&!SESS.pausedAt&&(S.ph==='bat'||SHOW.b)){if(!DRVB)DRVB=kb('drive');const now=AC.currentTime,w=cv.clientWidth||1,h=cv.clientHeight||1,zf=SHOW.b?1:Math.min(1,R.cam.zs/1.6),seen=new Set();for(const u of b.units){if(!DRV[u.t]||u.dead||HID.has(u))continue;seen.add(u.id);const m=DRVM.get(u.id);if(!m){DRVM.set(u.id,{x:u.x,y:u.y,t:now,v:0});continue}const dt=now-m.t;if(dt<.05)continue;const sp=Math.hypot(u.x-m.x,u.y-m.y)/dt;m.v+=(Math.min(sp,u.t==='bik'?560:160)-m.v)*.4;m.x=u.x;m.y=u.y;m.t=now;if(m.v<8&&!HOVER[u.t])continue;const[sx,sy]=R.projC(u.x,u.y),d=Math.hypot((sx-w/2)/(w/2),(sy-h/2)/(h/2)),g=DRVL[u.t]*zf*zf*Math.max(0,Math.min(1,(1.5-d)/.6));const rev=u.t==='bik'?bikeRev(m.v):null;if(g>.01)out.push({id:u.id,kind:u.t,gain:g*(rev?.gain??1),pan:Math.max(-.8,Math.min(.8,(sx-w/2)/(w/2)*.7)),rate:rev?.rate??.92+Math.min(1,m.v/80)*.16,tau:rev?.12:.4})}for(const id of DRVM.keys())if(!seen.has(id))DRVM.delete(id)}else DRVM.clear();out.sort((a,c)=>c.gain-a.gain);driveSound(AC,DRVB||MG,out)}
const STRIDE=30,WALK=new Map();function stepSounds(){const b=B();if(!b||SESS.pausedAt||S.ph!=='bat'||R.cam.zs<=1.4){WALK.clear();return}for(const u of b.units){if(u.t!=='sol'||u.dead||HID.has(u))continue;let w=WALK.get(u.id);if(!w){WALK.set(u.id,{x:u.x,y:u.y,d:Math.random()*STRIDE});continue}const d=Math.hypot(u.x-w.x,u.y-w.y);w.x=u.x;w.y=u.y;if(d<=0||d>80)continue;w.d+=d;if(w.d<STRIDE)continue;w.d%=STRIDE;const v=earshot(u.x,u.y);if(v>.02)sfx('step',u.x,u.y,v)}}
function pickSounds(){const b=B();if(!R.picks)return;if(b&&!SESS.pausedAt&&S.ph==='bat'){for(const p of R.picks){const v=earshot(p.x,p.y);if(v>.02)sfx('pick',p.x,p.y,v)}}R.picks.length=0}
let BUILDTICK=-1;
// hammering at an emplacement, a loud building site in the yard; silent while the match stands still
function buildSounds(){const b=B();if(!b||b.tick===BUILDTICK||S.ph!=='bat')return;BUILDTICK=b.tick;for(const s of siteList())sfx(s.u?'ham':'site',s.x,s.y)}

// ---------- where the next wave comes out: an arrow on the own end line, dragged with the mouse ----------
// SPAWN holds the dragged position until the match itself has it (the order applies half a second later)
const spawnY=()=>{const b=B();if(!AD&&b&&SPAWN===b.spawnY[PL])SPAWN=null;return SPAWN??(b?b.spawnY[PL]:spawnRange(PL,DU(),FH).reduce((a,c)=>a+c)/2)};
const inFront=(p)=>p[2]===undefined||(p[2]>-1&&p[2]<1); // a point behind the camera projects to mirrored pixels
const arrowPts=()=>{const y=spawnY(),x=ME?FW:0,d=ME?-1:1,tail=R.projC(x-d*150,y),tip=R.projC(x+d*130,y),l0=R.projC(x,y-RT.spawnHalf),l1=R.projC(x,y+RT.spawnHalf);
// ok: the arrow and its bar are all in front of the camera and not absurdly long on the screen (Bene 18.12.2026: with the own end line behind the camera the arrow was one line across the whole field)
const ok=[tail,tip,l0,l1].every(inFront)&&Math.hypot(tip[0]-tail[0],tip[1]-tail[1])<Math.max(cv.clientWidth,cv.clientHeight)*4;return{y,x,d,tail,tip,l0,l1,ok}};
function arrowHit(e){if(!live()||B()?.alt)return false;const{tail,tip,ok}=arrowPts();if(!ok)return false;const dx=tip[0]-tail[0],dy=tip[1]-tail[1],t=Math.max(0,Math.min(1,((e.clientX-tail[0])*dx+(e.clientY-tail[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(e.clientX-tail[0]-dx*t,e.clientY-tail[1]-dy*t)<22}
function arrowDrag(e){const p=R.pick(e.clientX,e.clientY);if(p)SPAWN=Math.round(clampSpawnY(p[1],PL,DU(),FH))}
function arrowDrop(){AD=false;NOCLICK=performance.now()+300;const b=B();if(!b||SPAWN===null)return;if(SPAWN===view().p.spawnY[PL]||!order({type:'spawn',y:SPAWN}))SPAWN=null}
function drawArrow(){wallDraw();fieldTags();if(!live()||B()?.alt)return;const{y,x,d,tail,tip,ok}=arrowPts();if(!ok)return;const r=R.canvasRect?R.canvasRect():cv.getBoundingClientRect();
const P=(p)=>[p[0]-r.left,p[1]-r.top],a=P(tail),b=P(tip),vx=b[0]-a[0],vy=b[1]-a[1],n=Math.hypot(vx,vy)||1,ux=vx/n,uy=vy/n,h=Math.max(10,Math.min(20,n*.45)),w=h*.62;
// the width of the wave as a bar on the end line
const l0=P(R.projC(x,y-RT.spawnHalf)),l1=P(R.projC(x,y+RT.spawnHalf));ox.save();ox.lineCap='round';
ox.strokeStyle=uiCol('#7ff0ff');ox.lineWidth=5;ox.globalAlpha=AD?.95:.7;ox.beginPath();ox.moveTo(l0[0],l0[1]);ox.lineTo(l1[0],l1[1]);ox.stroke();
ox.globalAlpha=1;ox.beginPath();ox.moveTo(a[0]-uy*w*.4,a[1]+ux*w*.4);ox.lineTo(b[0]-ux*h-uy*w*.4,b[1]-uy*h+ux*w*.4);ox.lineTo(b[0]-ux*h-uy*w,b[1]-uy*h+ux*w);ox.lineTo(b[0],b[1]);
ox.lineTo(b[0]-ux*h+uy*w,b[1]-uy*h-ux*w);ox.lineTo(b[0]-ux*h+uy*w*.4,b[1]-uy*h-ux*w*.4);ox.lineTo(a[0]+uy*w*.4,a[1]-ux*w*.4);ox.closePath();
ox.fillStyle=barColor(COL.own,true);ox.fill();ox.lineWidth=2;ox.strokeStyle=uiCol('#e8fdff');ox.stroke();ox.restore()}
// ---------- "Classic Alternativ" (squad.js): cards go into a queue, the yellow button lets them out on the spawn line at the own end ----------
// SQ: the queue { key: n }, only here until it is spawned; LINE: [y1, y2] the player has set, null: the usual width round the spawn point of the match; SQD: the line is being dragged { k: 1 | 2 one end, 3 all of it, at, l }
let SQ={},LINE=null,SQD=null,LHOT=0,AUTOQ=false; // AUTOQ: the spawned formation goes straight back into the queue (Bene 26.12.2026)
function lineCursor(k){return k===3?(SQD?'grabbing':'grab'):k?'ns-resize':''}
const sqClear=()=>{SQ={};LINE=null;SQD=null;LHOT=0};
const lineNow=()=>{const r=spawnRange(PL,DU(),FH);if(LINE)return squadLine(...LINE,r);const y=B()?.spawnY[PL]??(r[0]+r[1])/2;return squadLine(y,y,r)},lineX=()=>ME?FW-RT.zone:RT.zone;
/** What of the line is under the pointer: 1, 2 an end, 3 the line itself, 0 nothing. Measured in pixels, so the grip is as wide at every zoom; the ends never take
 *  more than a good quarter of the line each, the middle stays free for moving it. */
const GRIP={line:44,end:52};
function sqHit(e){if(!B()?.alt||!live()||PLACING)return 0;const x=lineX(),p=lineNow().map(y=>R.projC(x,y));if(!p.every(inFront))return 0;const[a,b]=p,dx=b[0]-a[0],dy=b[1]-a[1],n=dx*dx+dy*dy||1,t=((e.clientX-a[0])*dx+(e.clientY-a[1])*dy)/n;
const end=t<0||t>1?GRIP.end:Math.min(GRIP.end,Math.sqrt(n)*.3), /* beyond the line the whole circle belongs to the end, on it only its outer part */ da=Math.hypot(e.clientX-a[0],e.clientY-a[1]),db=Math.hypot(e.clientX-b[0],e.clientY-b[1]);if(Math.min(da,db)<=end)return da<db?1:2;
const k=Math.max(0,Math.min(1,t));return Math.hypot(e.clientX-a[0]-dx*k,e.clientY-a[1]-dy*k)<=GRIP.line?3:0}
function sqDown(e){const k=sqHit(e);if(!k)return false;SQD={k,at:R.pick(e.clientX,e.clientY)[1],l:lineNow()};return true}
/** The same line on the minimap: a press next to it (not on it) first brings its middle there. */
setLineControl({down:(y,k)=>{if(!live()||!B()?.alt)return;const l=lineNow();if(k===3&&(y<l[0]||y>l[1]))lineMid(y);SQD={k,at:y,l:lineNow(),mini:true}},drag:y=>{sqDrag(y);miniMap(B())},up:()=>{if(SQD)sqUp()}});
function sqMove(e){if(!SQD||SQD.mini)return;const p=R.pick(e.clientX,e.clientY);if(p){sqDrag(p[1]);miniMap(B())}}
function sqDrag(y){if(!SQD)return;const{k,at,l}=SQD,[lo,hi]=spawnRange(PL,DU(),FH).map((v,i)=>v+(i?-1:1)*SQUAD.edge),d=y-at;
LINE=k===1?[Math.max(lo,Math.min(l[1]-SQUAD.min,l[0]+d)),l[1]]:k===2?[l[0],Math.min(hi,Math.max(l[0]+SQUAD.min,l[1]+d))]:l.map(y=>y+Math.max(lo-l[0],Math.min(hi-l[1],d)))}
function sqUp(){SQD=null;NOCLICK=performance.now()+300;lineSet()}
/** The match knows the middle of the line as the spawn point (situation cards use it). */
function lineSet(){if(!LINE||!live())return;const y=Math.round(clampSpawnY((LINE[0]+LINE[1])/2,PL,DU(),FH));if(y!==view().p.spawnY[PL])order({type:'spawn',y})}
/** A click into the own end strip moves the line there. */
function lineMid(y){const l=lineNow(),[lo,hi]=spawnRange(PL,DU(),FH).map((v,i)=>v+(i?-1:1)*SQUAD.edge),h=(l[1]-l[0])/2,m=Math.max(lo+h,Math.min(hi-h,y));LINE=[m-h,m+h];lineSet()}
function sqAdd(key,n){if(!live())return;const step=n<0?-1:1;let done=false;for(let i=0;i!==n;i+=step){const u={...SQ,[key]:(SQ[key]??0)+step};if(u[key]<0)break;if(!u[key])delete u[key];const err=step>0?deployCheck(view().p,PL,u):null;if(err){if(!done)lackMsg(err,{type:'deploy',units:u});break}SQ=u;done=true}if(done)uiSnd(n<0?'unorder':'order');renderBars()}
// Shift over a unit card: up to 50 at once into the queue (sq-scale.js)
const sqFits=key=>{let n=0;const p=view().p;while(n<50&&!deployCheck(p,PL,{...SQ,[key]:(SQ[key]??0)+n+1}))n++;return n};
const SCALE=queueScale({host:HB,keyOf:c=>B()?.alt&&live()&&UNIT_CARDS.includes(c.dataset.card)?c.dataset.card:null,max:key=>live()?sqFits(key):0,add:(key,n)=>{au();sqAdd(key,n)},shown:()=>tipHide(),
  text:(key,n)=>{const f=fctx(),top=sqFits(key),de=LANG==='de';return{name:cardName(key,LANG),cost:(unitPrice(key,f.faction,f.research)*n).toLocaleString(de?'de-DE':'en-US')+' $',max:(de?'höchstens ':'at most ')+top}}});
function sqSpawn(){if(!live()||!Object.keys(SQ).length)return;const[y1,y2]=lineNow(),units=SQ,err=deployCheck(view().p,PL,units);if(err){lackMsg(err,{type:'deploy',units});return}SQ={};if(!order({type:'deploy',units,y1,y2}))SQ=units;else if(AUTOQ)SQ={...units};renderBars()}
const SPB=document.createElement('button');SPB.type='button';SPB.id='spawnbtn';SPB.hidden=true;SPB.onclick=()=>{au();SPB.blur();sqSpawn()};const SPP=document.createElement('div');SPP.id='spawnpop';SPP.append(SPB);document.body.append(SPP); // a window on the upper edge of the menu: the button slides out of it
const AQ=document.createElement('label');AQ.id='autoqueue';AQ.innerHTML='<input type="checkbox"><span></span>';AQ.firstChild.onchange=e=>{au();AUTOQ=e.target.checked;e.target.blur();uiSnd('select')};
/** The tick box sits at the right end of the menu's tab row; without that row (narrow window) it sits beside the spawn button. */
function autoBox(){const home=$('bandtabs')||SPP;if(!B()?.alt||!live()){AQ.remove();return}if(AQ.parentNode!==home)home.append(AQ);const de=LANG==='de',t=de?'Bestellung speichern':'Save order';if(AQ.lastChild.textContent!==t){AQ.lastChild.textContent=t;AQ.title=de?'Nach dem Spawn wandert dieselbe Formation wieder in die Warteschlange':'After spawning, the same formation is queued again'}AQ.firstChild.checked=AUTOQ}
function spawnBtn(){autoBox();const c=hctx(),h=live()?spawnButton(c):'';if(h){const r=$('bars').getBoundingClientRect();SPP.style.left=Math.round(r.left+r.width/2)+'px';SPP.style.top=Math.round(r.top)+'px'}SPB.hidden=!h;if(h&&SPB.dataset.h!==h){SPB.innerHTML=h;SPB.dataset.h=h}SPB.classList.toggle('off',!!c.squad?.err)}
/** The line for the picture, flat on the ground, with a mark for every waiting unit. */
function spawnLine(){const b=B();if(!b?.alt||!live())return null;const l=lineNow();return{x:lineX(),l,hot:SQD?SQD.k:LHOT,d:ME?-1:1,spots:squadSpots(sqBase(b),...l)}}
/** The part of the queue that will come out at the base (the rest at the spawn truck). */
function sqBase(b){const u=truckOpen(b,PL);return u?truckSplit(b,u,SQ,ORDER).base:SQ}
/** The tag on the own spawn truck: set it up, how long it takes, what it can still let out. */
function truckTag(seen,b,de){const u=truckOf(b,PL);if(!u)return;const st=u.stn|0,s=Math.max(0,Math.ceil((u.stt-b.tick)/60));let t,off=false,go=()=>{SEL=u.id};
if(!st){const bar=truckBar(b,u);off=!!bar;t=bar==='spwfoe'?(de?'Gegner zu nah':'Enemy too close'):bar?(de?'Zu weit vorn':'Too far ahead'):de?'Hier aufbauen':'Set up here';go=()=>order({type:'truck',id:u.id,on:true})}
else if(st===1)t=(de?'Aufbau · ':'Setting up · ')+s+' s';else if(st===3)t=(de?'Abbau · ':'Packing up · ')+s+' s';
else if(b.exitSel?.[PL]===-1){off=true;t=de?'Aus: Spawn an der Basis':'Off: spawning at the base'}else if(truckFoe(b,u)){off=true;t=de?'Gegner zu nah: Spawn an der Basis':'Enemy too close: spawning at the base'}
else{const r=truckRoom(b,u),q=truckSplit(b,u,SQ,ORDER).used;t=(de?'Spawn-Punkt · ':'Spawn point · ')+(q?q+' / ':'')+r.free+(de?' Plätze':' places')+(r.left?' · '+(de?'voll in ':'full in ')+Math.ceil(r.left/60)+' s':'')}
fieldTag(seen,'truck','spw',R.projC(u.x,u.y,95),t,off,go)}
// a click on an own building in the yard opens its window (or builds nothing: empty sites are bought in the menu)
function yardAt(e){const b=B();if(!b||!looking()||SEAT===null)return null;const g=R.pick(e.clientX,e.clientY);
/* measured on the screen, but only for a building in front of the camera, and only if the ground under the pointer lies near it: one behind the camera has mirrored pixels, one beside it a huge circle, and a click in the town opened the head quarters (Bene 26.12.2026) */
const hit=(p,z,min,size)=>{if(g&&Math.hypot(g[0]-p.x,g[1]-p.y)>YARD_REACH)return false;const c=R.projC(p.x,p.y,z);return inFront(c)&&Math.hypot(e.clientX-c[0],e.clientY-c[1])<Math.max(min,R.pxPerUnit(p.x,p.y)*size)};
if(hit(worksPos(PL,'hq',DU(),FW),60,34,300))return'hq';for(const key of['oil','chip','sat','meth','fact','air']){if(!(key==='oil'?b.oilLv[PL]:b[key]?.[PL]))continue;const p=key==='air'?worksPos(PL,'airfield',DU(),FW):key==='fact'?worksPos(PL,'factory',DU(),FW):sitePos(PL,key,DU(),FW);if(hit(p,45,22,200))return key}return null}
const YARD_REACH=1200; // field units; a click on the roof of a tall building meets the ground some way behind it

// ---------- field works (wall.js): a row of blocks is drawn with the button held down, a soldier is sent behind a block, and called off again ----------
let WD=null; // the row being drawn: { x, y } the cell of its last block, plan: the orders, units: its blocks as they will stand
/** Takes the cells up to the pointer into the plan. Nothing is built yet: the row shows as a preview and is ordered when the button is let go (wallEnd). */
function wallPut(e){const[mx,my]=pos(e);if(mx<0||!isWall(PLACING))return;const x=gridAt(mx),y=gridAt(my);if(WD.x===x&&WD.y===y)return;
const n=WD.x===undefined?1:Math.max(Math.abs(x-WD.x),Math.abs(y-WD.y))/100,x0=WD.x??x,y0=WD.y??y,p=rtPreview(B(),PL,[...PEND,...WD.plan]);
for(let i=1;i<=n;i++){const a={type:'fort',key:PLACING,x:gridAt(x0+(x-x0)*i/n),y:gridAt(y0+(y-y0)*i/n)},len=p.units.length,err=rtApply(p,PL,a);
if(err){if(err!=='taken'&&!(err==='half'&&WD.plan.length)&&!WD.err)WD.err={err,a};if(err==='taken'||err==='half')continue;break}WD.plan.push(a);WD.units.push(...p.units.slice(len))}
WD.x=x;WD.y=y}
/** Button let go: the previewed row is ordered. A row that could not be finished says why. */
function wallEnd(){const w=WD;WD=null;NOCLICK=performance.now()+300;for(const a of w.plan)if(!order(a))return;if(w.err)order(w.err.a)}
const WIX={tick:-1,b:null,ix:null};
/** The blocks on the field and their men (of this tick). */
function walls(){const b=B();if(!b?.alt)return null;if(WIX.b!==b||WIX.tick!==b.tick){WIX.b=b;WIX.tick=b.tick;WIX.ix=wallIndex(b.units)}return WIX.ix}
/** The own block under the pointer. */
function wallAt(e,u=pickUnit(e.clientX,e.clientY)){const ix=walls();if(!ix?.byId.size)return null;if(u&&isWall(u.t))return isMine(u)?u:null;const p=R.pick(e.clientX,e.clientY);if(!p)return null;for(const w of ix.byId.values())if(isMine(w)&&Math.abs(w.x-p[0])<50&&Math.abs(w.y-p[1])<50)return w;return null}
const manSel=()=>{const u=SEL!==null&&live()&&SEAT!==null?B()?.units.find(q=>q.id===SEL):null;return u&&isMine(u)&&canMan(u)?u:null};
/** A click on a block: the chosen soldier takes it; without one, the man behind it is chosen. */
addEventListener('keydown',e=>{if(WD&&e.key==='Escape'){WD=null;NOCLICK=performance.now()+300}},true);addEventListener('contextmenu',()=>{WD=null},true);
function wallTap(e){const u=pickUnit(e.clientX,e.clientY),w=wallAt(e,u);if(!w)return false;const m=walls().men.get(w.id),s=manSel();
if(m){if(u&&u!==m&&!isWall(u.t))return false;SEL=m.id!==SEL?m.id:null;tacPick(m,false);return true}
if(s&&(!u||isWall(u.t))){order({type:'man',id:s.id,w:w.id});return true}return false}
/** While a soldier is chosen: a small mark over every free block he could take. */
/** The cells of the row being drawn, framed: the blocks themselves are sand on sand. */
function rowDraw(){if(!WD?.units.length)return;const r=R.canvasRect?R.canvasRect():cv.getBoundingClientRect();ox.save();ox.lineWidth=2;ox.lineJoin='round';ox.strokeStyle='#ffcf2e';ox.fillStyle='rgba(255,207,46,.22)';
for(const w of WD.units){const q=[[-48,-48],[48,-48],[48,48],[-48,48]].map(([dx,dy])=>R.projC(w.x+dx,w.y+dy));if(!q.every(inFront))continue;ox.beginPath();q.forEach((p,i)=>ox[i?'lineTo':'moveTo'](p[0]-r.left,p[1]-r.top));ox.closePath();ox.fill();ox.stroke()}ox.restore()}
function wallDraw(){rowDraw();const s=manSel(),ix=s&&walls();if(!ix)return;const r=R.canvasRect?R.canvasRect():cv.getBoundingClientRect(),hot=S.mx<0?null:[S.mx,S.my];ox.save();ox.lineWidth=2;ox.lineJoin='round';ox.strokeStyle='#10141a';
for(const w of ix.byId.values()){if(!isMine(w)||ix.men.has(w.id))continue;const c=R.projC(w.x,w.y,62);if(!inFront(c))continue;const on=hot&&Math.abs(w.x-hot[0])<50&&Math.abs(w.y-hot[1])<50,k=on?11:7,x=c[0]-r.left,y=c[1]-r.top;ox.fillStyle=on?'#ffffff':'#ffd98a';ox.beginPath();ox.moveTo(x-k,y-k);ox.lineTo(x,y-k*.35);ox.lineTo(x+k,y-k);ox.lineTo(x+k,y-k*.1);ox.lineTo(x,y+k*.7);ox.lineTo(x-k,y-k*.1);ox.closePath();ox.stroke();ox.fill()}ox.restore()}
// small buttons that hang on things of the field: "clear out" beside every manned block, "upgrade" on the corner of a building
const TAGS=new Map(),TAG_ICON={spw:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 22V3M6 4h12l-3 4 3 4H6M3 22h6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',res:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6M10 3v6l-5.5 9.5A1.6 1.6 0 0 0 6 21h12a1.6 1.6 0 0 0 1.4-2.5L14 9V3M7.5 15h9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',evac:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 4h6v16h-6M4 12h10M10 7l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',up:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l7-7 7 7M5 19l7-7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'};
function fieldTag(seen,id,kind,p,label,off,go){if(!inFront(p)||p[0]<0||p[0]>innerWidth||p[1]<0||p[1]>innerHeight||(TAGBOX&&p[0]>TAGBOX.left-14&&p[0]<TAGBOX.right+14&&p[1]<TAGBOX.bottom+14))return;let el=TAGS.get(id);if(!el){el=document.createElement('button');el.type='button';el.className='ftag ft-'+kind;el.innerHTML=TAG_ICON[kind]+'<span></span>';el.addEventListener('click',()=>{au();el.go()});document.body.append(el);TAGS.set(id,el)}
seen.add(id);el.go=go;if(el.lastChild.textContent!==label){el.lastChild.textContent=label;el.setAttribute('aria-label',label)}el.classList.toggle('off',!!off);el.style.transform='translate('+Math.round(p[0])+'px,'+Math.round(p[1])+'px) translate(-50%,-50%)'}
let TAGBOX=null; // the score bar: nothing of the field may lie over it
function fieldTags(){const seen=new Set(),b=B(),de=LANG==='de';TAGBOX=b?$('scorebox')?.getBoundingClientRect():null;if(b&&live()&&SEAT!==null&&FOLLOW===null){if(b.alt)truckTag(seen,b,de);const ix=walls();if(ix)for(const[id,m]of ix.men){const w=ix.byId.get(id);if(!w||!isMine(m)||!m.ic)continue;fieldTag(seen,'w'+id,'evac',R.projC(w.x,w.y+(ME?-44:44),20),de?'Evakuieren':'Clear out',false,()=>{order({type:'unman',id:m.id})})}
const v=view();for(const q of plotsOf(v.p,PL,DU())){if(q.key==='hq'){fieldTag(seen,'res','res',R.projC(ME?q.x0:q.x1,q.y1,10),de?'Forschung':'Research',false,()=>TREE?closeTree():openTree());continue}if(q.cost===null)continue;fieldTag(seen,'b'+q.key,'up',R.projC(ME?q.x0:q.x1,q.y1,10),(de?'Ausbauen · ':'Upgrade · ')+nf(q.cost)+' $',v.money<q.cost,()=>order({type:'upgrade',...(q.key==='oil'?{}:{key:q.key})}))}}
for(const[id,el]of TAGS)if(!seen.has(id)){el.remove();TAGS.delete(id)}}

// ---------- input ----------
let pd=null;
cv.addEventListener('mousedown',e=>{if(e.button===0&&isWall(PLACING)&&live()){WD={plan:[],units:[]};wallPut(e);NOCLICK=performance.now()+300;return}if(e.button===0&&!e.ctrlKey&&!e.metaKey&&sqDown(e))return;if(e.button===0&&arrowHit(e)){AD=true;return}if(e.button===0&&(e.ctrlKey||e.metaKey||B()?.alt)&&!PLACING&&SEAT!==null&&looking()){RSEL={x0:e.clientX,y0:e.clientY,x1:e.clientX,y1:e.clientY,add:e.shiftKey,mv:false};return}if(e.button===0||e.button===1&&!B()?.alt)pd={x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,mv:e.button===1}});
cv.onmousemove=e=>{[S.mx,S.my]=pos(e);const p=R.pick(e.clientX,e.clientY);HOV=pickUnit(e.clientX,e.clientY)?.id??null;LHOT=SQD?SQD.k:sqHit(e);cv.style.cursor=LHOT?lineCursor(LHOT):AD||arrowHit(e)?'ns-resize':yardAt(e)||(live()&&!PLACING&&p&&spawnZone(p[0],p[1]))?'pointer':PLACING?'crosshair':''};
addEventListener('mousemove',e=>{if(WD)wallPut(e);if(SQD)sqMove(e);if(AD)arrowDrag(e);if(RSEL){RSEL.x1=e.clientX;RSEL.y1=e.clientY;if(!RSEL.mv&&Math.hypot(RSEL.x1-RSEL.x0,RSEL.y1-RSEL.y0)>=6)RSEL.mv=true}});addEventListener('mouseup',e=>{if(WD&&e.button===0)wallEnd();if(SQD)sqUp();if(AD)arrowDrop();if(RSEL)rectDone()});
cv.onmouseleave=()=>{S.mx=S.my=-1;HOV=null};
cv.oncontextmenu=e=>{e.preventDefault();if(!omv&&!TP.size){PLACING=null;ui()}};
let SEL=null; // id of the unit on the field whose range circle and statistics are shown
// tactic modes (tactic-bar.js, docs/packages/taktik-modi.md): TSEL = ids of the own units that the keys 1/2/3 and the bar act on; TACPEND = modes clicked but not yet in the match (the preview does not write units); TNP the same for the next wave
const TSEL=new Set(),TACPEND=new Map();const ZHEAD=.9; /* head symbols vanish below this camera zoom (the start view of a match is 1; Ben 21.12.2026) */let RSEL=null,TACT=0,TNP=null,TLAST=[];
const tbar=createTacBar({lang:LANG,onPick:m=>tacSet(m)});
function tacState(b){return{...barState(b.units,TSEL,PL,TNP?TNP.mode:(b.tacNext?.[PL]|0),TACPEND),posts:!!b.alt}}
function tacSet(m){const b=B();if(!live()||!b||m===3&&!b.alt)return;const st=tacState(b);if(st.kind!=='disabled'&&st.mode===m)return;const a=modeAction(st,m),now=performance.now();if(!a||now-TACT<150)return;TACT=now;if(!order(a))return;if(a.type==='tac'){if(m!==3)for(const id of a.ids)TACPEND.set(id,{mode:m,t:now})} /* a position: only who finds a place changes */else TNP={mode:m,t:now}}
function tacPick(u,add){if(SEAT===null||!isMine(u)||u.ghost||u.t==='wire'){if(!add)TSEL.clear();return}if(add){TSEL.has(u.id)?TSEL.delete(u.id):TSEL.add(u.id);return}const had=TSEL.size===1&&TSEL.has(u.id);TSEL.clear();if(!had)TSEL.add(u.id)}
function rectDone(){const r=RSEL;RSEL=null;if(!r.mv)return;NOCLICK=performance.now()+300;const b=B();if(!b||SEAT===null)return;const ids=rectSelect(b.units.filter(u=>!HID.has(u)),r,(x,y,z)=>R.projC(x,y,z),PL,u=>U[u.t].air?100:40);if(!r.add)TSEL.clear();for(const id of ids)TSEL.add(id);SEL=TSEL.size===1?[...TSEL][0]:null}
function tacMarks(){const m=markSet();if(!TSEL.size)return m;const s=new Set(m||[]);for(const id of TSEL)s.add(id);return s}
function tacUi(){const b=B(),vis=live()&&!!b&&FOLLOW===null;WB.update(vis&&SEAT!==null?waveList(b,PL):[],TSEL,LANG,!!b?.alt&&SEAT!==null&&FOLLOW===null&&!b.over);if(!vis){tbar.update(null,false);return}tbar.lang=LANG;const now=performance.now();if(TNP&&(now-TNP.t>3000||(b.tacNext?.[PL]|0)===TNP.mode))TNP=null;pruneSel(TSEL,b.units);prunePend(TACPEND,b.units,now);tbar.update(tacState(b),true)}
function tacDraw(L,w,h,z,d){TLAST=L;if(B()?.probe&&S.ph==='bat')vetDraw(ox,B(),L,{name:u=>u.team===ME&&SEAT!==null?ownName(SESS.seed,u.id):null,me:ME,proj:R.projC,air:u=>!!U[u.t].air,zoom:R.cam.zs,w,h});if(S.ph!=='bat'||SEAT===null)return;if(RSEL?.mv)drawSelRect(ox,RSEL,COL.own);ox.globalAlpha=1;drawTacHeads(ox,L,{me:PL,z,proj:R.projC,far:()=>R.cam.zs<ZHEAD,pend:TACPEND,color:COL.own,air:u=>!!U[u.t].air,w,h,dpr:d})}
addEventListener('keydown',e=>{if(e.code!=='KeyA'||!(e.ctrlKey||e.metaKey)||e.altKey||e.shiftKey||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)||e.target.isContentEditable||!live()||!B())return;e.preventDefault();TSEL.clear();for(const id of selectAll(B().units.filter(u=>!HID.has(u)),PL))TSEL.add(id);SEL=TSEL.size===1?[...TSEL][0]:null}); // Ctrl+A: all own units (Ben 21.12.2026)
// Delete: the chosen own units die, without a refund (Bene 26.12.2026, new "Classic")
addEventListener('keydown',e=>{if(e.code!=='Delete'||e.repeat||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)||e.target.isContentEditable||!live()||!B()?.alt||SEAT===null||FOLLOW!==null)return;const pick=TSEL.size?TSEL:new Set(SEL===null?[]:[SEL]),ids=B().units.filter(u=>pick.has(u.id)&&isMine(u)&&killable(u)).map(u=>u.id).slice(0,300);if(!ids.length)return;e.preventDefault();order({type:'kill',ids})});
addEventListener('keydown',e=>{if(/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)||e.target.isContentEditable||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;const m=tacKeyMode(e.code);if(m===null||!live())return;e.preventDefault();tacSet(m)});
// double click on a unit: every unit of the same kind and side that is on the field lights up (Ben 19.12.2026); a click on the ground, Esc or a double click on the ground ends it
let MARK=null,markBar=null; // {k: card key (weapon or type), team}
const markKey=u=>u.w||u.t;
function markSet(){const b=B();if(!MARK||!b||!looking())return null;const s=new Set();for(const u of b.units)if(!u.dead&&!u.home&&!HID.has(u)&&!u.ghost&&u.team===MARK.team&&markKey(u)===MARK.k)s.add(u.id);return s}
function markUi(){const s=markSet();if(MARK&&!s?.size){MARK=null}if(!MARK){if(markBar)markBar.hidden=true;return}if(!markBar){markBar=document.createElement('div');markBar.id='markbar';markBar.style.cssText='position:fixed;left:50%;bottom:150px;transform:translateX(-50%);z-index:30;padding:6px 14px;background:#000b;border:1px solid #ffffff55;color:#fff;font:600 14px Bahnschrift,system-ui,sans-serif;letter-spacing:.04em;pointer-events:none';document.body.append(markBar)}
const de=LANG==='de',own=MARK.team===ME,t=de?(own?'deine':'gegnerische'):(own?'your':'enemy');const txt=s.size+' × '+cardName(MARK.k,LANG).replace(/\u00ad/g,'')+' ('+t+') '+(de?'hervorgehoben · Esc beendet':'highlighted · Esc ends');if(markBar.textContent!==txt)markBar.textContent=txt;markBar.hidden=false}
addEventListener('keydown',e=>{if(MARK&&e.key==='Escape'){MARK=null;markUi()}});
let FOLLOW=null,followBar=null; // the camera rides in this unit (render3d followStep); Esc or the bar ends it
function followEnd(){FOLLOW=null;if(HURT)HURT.style.opacity=0;if(followBar)followBar.hidden=true}
function followStart(id){const b=B(),u=b&&b.units.find(q=>q.id===id&&!q.dead&&!q.home);if(!u||u.t==='wire'||u.ghost)return;FOLLOW=id;SEL=null;R.follow(u);unitStats(null);if(!followBar){followBar=document.createElement('button');followBar.id='followbar';followBar.type='button';document.body.append(followBar);followBar.onclick=()=>R.follow(null)}followBar.innerHTML=CAMERA_ICON+'<span>'+(LANG==='de'?'Folgen beenden · Esc':'Stop following · Esc')+'</span>';followBar.hidden=false}
addEventListener('hexfront-follow-end',followEnd);addEventListener('keydown',e=>{if(FOLLOW!==null&&e.key==='Escape'){e.stopImmediatePropagation();e.preventDefault();R.follow(null)}},true);
const stageSel=()=>!B()&&SHOW.duel?.sel!=null; // the mode Operation (op-view.js) shows a chosen unit of its stage with the window and the range of a match
SHOW.pick=(cx,cy)=>pickUnit(cx,cy,SHOW.b);
const noUnit=()=>unitStats(document.body.classList.contains('laycl')&&!$('mini')?.hidden?{empty:true,lang:LANG}:null); // the new Classic: the frame of the window always stands there
function unitWindow(){const st=stageSel();classicLayout(!st&&!!B()?.alt&&looking());const hover=cardView();if(hover)return unitStats(hover);if(FOLLOW!==null)return noUnit();if(TSEL.size>1&&live()&&document.body.classList.contains('laycl')){const l=B().units.filter(u=>TSEL.has(u.id)&&!u.dead&&!u.home);if(l.length>1)return unitStats({group:selectionGroups(l),faction:B().factions?.[PL],lang:LANG})}const b=st?SHOW.b:B(),id=st?SHOW.duel.sel:SEL,u=id!=null&&b&&(st||looking())?b.units.find(q=>q.id===id&&!q.dead&&!q.home&&!q.unseen&&!HID.has(q)):null;if(!u)return noUnit();
const p=R.projC(u.x,u.y,U[u.t].air?(planeZ(u.id)??86)+14:40),s=b.stat[u.id]||{dmg:0,kills:0},total=sitLife(b,own(u),RT.lifeCycles)*RT.ticks;
const d=statsFor(b,u);
const ent=u.t==='tux'?b.units.find(q=>q.id===u.pair)||u:u,mine=SEAT!==null&&isMine(u)&&(fortCards(true).includes(ent.t))&&ent.t!=='mgx'&&!(b.raze||[]).includes(ent.id)&&live(),back=mine?(ent.paid??cardPrice(ent.t))*RT.demolishBack:undefined,upc=mine&&FORT_KINDS.has(ent.t)&&!(b.fup||[]).some(f=>f.id===ent.id)?fortUpCost(ent,b.alt):null;
const nm=!st&&b.probe&&SEAT!==null&&isMine(u)&&u.born!==undefined,given=nm?ownName(SESS.seed,u.id):null,top=u.vet||u.nm,shown=given??(top?vetName(b,u):null)/* nm: a name earned by 5 own kills in the new Classic */;
unitStats({rename:nm?line=>editName(line,given??(top?vetName(b,u):''),LANG==='de'?'Name der Einheit':'Name of the unit',v=>setOwnName(SESS.seed,u.id,top&&v.trim()===vetName(b,u)?'':v)):undefined,name:(u.vet||u.xl>=3?'★ ':u.xl===2?'II ':'')+(shown?escName(shown)+' · ':'')+cardName(u.w||u.t,LANG)+((ent.lv??1)>1?(LANG==='de'?' · Stufe ':' · level ')+ent.lv:''),id:u.id,raze:back,up:upc!=null?{to:(ent.lv??1)+1,cost:upc,can:b.money[PL]>=upc,gain:upGain(b,ent)}:undefined,hp:u.hp,mh:u.mh,armor:armorOf(u.t==='sol'?u.w:u.t)+paxArmor(b.research?.[u.own??u.team],u.t),pen:penOf(u.t),range:d.r,min:d.min||0,dmg:s.dmg,kills:s.kills,rank:b.alt&&u.born!==undefined&&hasLevels(u.card)?{lv:u.xl||1}:undefined,left:u.born===undefined||u.vet||b.alt?null:(u.born+total-b.tick)/60,total:total/60,focus:()=>R.centre(u.x,u.y),model:{key:u.w||u.t,fac:b.factions?.[own(u)]??null,level:fortCards(true).includes(ent.t)?ent.lv??1:u.xl||1,foe:u.team!==ME},boosts:SEAT===null||u.team===ME?unitBoosts({u,lv:ent.lv??1,research:b.research?.[own(u)],study:b.study?.[own(u)],faction:b.factions?.[own(u)],boss:bossIn(b,own(u)),lang:LANG}):null,lang:LANG,shards:u.w==='smu'?u.sh||u.dl||undefined:undefined,owed:u.w==='smu'&&!u.sh&&u.dl>0,shardValue:RT.shardValue*(b.research?.[own(u)]?.fracht?1.5:1),leave:u.cov!==undefined&&isMine(u)&&SEAT!==null&&live(),follow:u.t!=='wire'&&!isWall(u.t)&&!u.ghost,truck:u.t==='spw'&&SEAT!==null&&isMine(u)&&live()?[ 'setup','pack','pack'][u.stn|0]:undefined,spawn:u.t==='spw'?(u.stn===2&&SEAT!==null&&isMine(u)&&live()?(b.exitSel?.[PL]===-1?'off':'on'):undefined):u.t==='tex'&&SEAT!==null&&isMine(u)&&!(u.cons>0)&&live()?(spawnExit(b,PL)===u?'on':'off'):undefined,base:b.exitSel?.[PL]===-1,boss:!!u.wait&&isMine(u)&&SEAT!==null&&live()},id=>order({type:'demolish',id}),st?SHOW.duel.follow:followStart,id=>order({type:'exitsel',id}),id=>order({type:'fortup',id}),()=>{BPICK=true;msg('bpick')},id=>order({type:'unman',id}),(id,on)=>order({type:'truck',id,on}))}
const selRing=()=>{const st=stageSel(),b=st?SHOW.b:B(),id=st?SHOW.duel.sel:SEL,u=id!=null&&b?b.units.find(q=>q.id===id&&!q.dead&&!q.home&&!q.unseen&&!HID.has(q)):null;if(!u){SEL=null;if(st)SHOW.duel.sel=null;return null}const r=statsFor(b,u).r;return{x:u.x,y:u.y,r,min:UNITS[u.t].min||0}};
const selSight=()=>{const q=selRing(),st=stageSel(),b=st?SHOW.b:B(),u=q&&b?.units.find(v=>v.id===(st?SHOW.duel.sel:SEL));return u&&!U[u.t].fixed?{x:q.x,y:q.y,r:sightOf(u,statsFor(b,u))}:null}; // the fortified nest has no sight; the ring is the sight the simulation uses (range + 400, aircraft + 800)
// a click counts anywhere on the model, not only on the ground it stands on: measured on screen against the line from its feet to its top
function pickUnit(cx,cy,b=B()){let best=null,bd=1;if(b)for(const u of b.units){if(u.dead||u.home||u.unseen||HID.has(u))continue;
const d=UNITS[u.t],wide=d.fixed?90:Math.max(55,d.rad*5),z0=d.air?(planeZ(u.id)!==undefined?planeZ(u.id)-CENTRE:R.airZ()*(u.alt??1)):0,top=d.air?z0+110:u.t==='sol'?45:60; /* an aircraft hangs high above its ground point: the line to click starts at its own height (Ben 19.12.2026) */
const[ax,ay,az]=R.projC(u.x,u.y,z0);if(!inFront([0,0,az]))continue;const[tx,ty]=R.projC(u.x,u.y,top),[ex,ey]=R.projC(u.x+wide,u.y,z0),reach=Math.max(18,Math.hypot(ex-ax,ey-ay));
const vx=tx-ax,vy=ty-ay,q=Math.max(0,Math.min(1,((cx-ax)*vx+(cy-ay)*vy)/(vx*vx+vy*vy||1))),k=Math.hypot(cx-ax-q*vx,cy-ay-q*vy)/reach;
if(k<bd){bd=k;best=u}}return best}
// which house stands under a screen point: the box of its footprint from the ground to the roof (a stall does not count)
function houseAt(cx,cy){const b=B();if(!b?.city)return null;let best=null,bd=1e9;b.city.forEach((c,i)=>{if(c.stall||c.dead)return;const zt=c.fl*75*MAP.lift+20,xs=[],ys=[];for(const sx of[-1,1])for(const sy of[-1,1])for(const z of[0,zt]){const q=R.projC(c.x+sx*c.hw,c.y+sy*c.hh,z);if(!inFront(q))return;xs.push(q[0]);ys.push(q[1])}const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);if(cx<x0||cx>x1||cy<y0||cy>y1)return;const m=R.projC(c.x,c.y,zt/2),d=Math.hypot(cx-m[0],cy-m[1]);if(d<bd){bd=d;best=i}});return best}
// a click into the own end strip (the entrance of the barracks) puts the spawn arrow there
const spawnZone=(x,y)=>y>=spawnRange(PL,DU(),FH)[0]&&y<=spawnRange(PL,DU(),FH)[1]&&(ME===0?x>=-140&&x<=RT.zone:x>=FW-RT.zone&&x<=FW+140);
function tap(e){if(BPICK){const hi=houseAt(e.clientX,e.clientY),b=B(),k=hi===null||!b?-1:complexOf(b,hi);BPICK=false;if(k>=0&&order({type:'bossmove',k}))msg('bmove');else msg('bpickno');return}if(!PLACING&&looking()){const w=pickUnit(e.clientX,e.clientY),bs=w&&isMine(w)&&B()?(w.wait?w:w.t==='bsv'&&w.haz?B().units.find(q=>q.id===w.bid):null):null;if(bs){SEL=bs.id!==SEL?bs.id:null;return}} /* the waiting Cartel boss and his parked SUV stand in the hacienda: a click on them is for them, not for the head quarters behind (Bene 21.12.2026) */let key=!PLACING&&yardAt(e);if(key&&houseAt(e.clientX,e.clientY)!==null){const g=R.pick(e.clientX,e.clientY);if(g&&g.x>=0&&g.x<=FW)key=null} /* a house in the field in front of a yard building (Krasny Vektor starts with the oil rig): the click is meant for the house */if(key==='hq'){openTree();return}if(key){if(!PINS.has(key))YW=key;renderYard();return}if(!PLACING&&looking()&&wallTap(e))return;if(!PLACING&&looking()){const u=pickUnit(e.clientX,e.clientY);if(u&&u.t==='bun'&&isMine(u)&&B()?.hz?.inside?.[PL]?.sid===u.id){SEL=null;YW='house';HWI=B().hz.ids[B().hz.inside[PL].k];renderYard();return}if(u){SEL=u.id!==SEL?u.id:null;tacPick(u,(e.ctrlKey||e.metaKey)&&e.shiftKey);if(YW==='house'){YW=null;HWI=null;renderYard()}return}SEL=null;TSEL.clear();if(MARK){MARK=null;markUi()}const hi=houseAt(e.clientX,e.clientY);if(hi!==null){YW='house';HWI=hi;renderYard();return}if(YW==='house'){YW=null;HWI=null;renderYard()}const p=R.pick(e.clientX,e.clientY);if(!p)return;
if(live()&&spawnZone(p[0],p[1])){if(B()?.alt){lineMid(p[1]);return}SPAWN=Math.round(clampSpawnY(p[1],PL,DU(),FH));if(SPAWN===view().p.spawnY[PL]||!order({type:'spawn',y:SPAWN}))SPAWN=null}return}if(!PLACING||!live())return;const[x,y]=pos(e);if(x<0)return;placeFort(x,y)}
cv.addEventListener('click',e=>{if(performance.now()<NOCLICK)return;tap(e)});
cv.addEventListener('dblclick',e=>{if(PLACING||!looking())return;const u=pickUnit(e.clientX,e.clientY);if(!u||u.ghost||u.t==='wire'){if(MARK){MARK=null;markUi()}return}MARK={k:markKey(u),team:u.team};SEL=u.id;markUi()});
// P halts the match (against a human at most 30 s at a time, the server ends it then); P again or the button goes on
addEventListener('keydown',e=>{if(/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.key.toLowerCase()!=='p')return;if(S.ph!=='bat'||SEAT===null||SESS.countdown()!==null)return;e.preventDefault();send({type:SESS.pausedAt?'resume':'pause'})});
const PB=document.createElement('div');PB.id='pausebox';PB.hidden=true;PB.innerHTML='<b class="pb-t"></b><span class="pb-s"></span><button type="button" class="pb-go"></button>';document.body.append(PB);
PB.querySelector('.pb-go').onclick=()=>send({type:'resume'});let PSENT=0;
function pauseUi(){const l=S.ph==='bat'?SESS.pauseLeft():null;PB.hidden=l===null;if(l===null){PSENT=0;return}
const s=l===Infinity?tr('pauseBot'):'0:'+String(Math.ceil(l)).padStart(2,'0'),set=(c,t)=>{const el=PB.querySelector(c);if(el.textContent!==t)el.textContent=t};set('.pb-t',tr('pause'));set('.pb-s',s);set('.pb-go',tr('resume'));PB.classList.toggle('timed',l!==Infinity);
if(l===0&&!PSENT&&SEAT!==null){PSENT=1;send({type:'resume'})}} // backup in case the server's alarm is late
// the three seconds before the start: big numbers with a beep each, a higher one at the start
const CDE=document.createElement('div');CDE.id='countdown';CDE.hidden=true;document.body.append(CDE);let CDV=null,CDW=false;
function beep(go){return beep0(go,kb(go?'ev:countdownGo':'ev:countdown'))}function beep0(go,MG){if(MUTE||!AC||!MG)return;const t=AC.currentTime+.01;if(go){tn(MG,t,.55,880,880,.22,'triangle');tn(MG,t,.55,1320,1320,.18,'triangle');nz(MG,t,.25,'highpass',3000,.05)}else{tn(MG,t,.18,660,660,.26,'triangle');nz(MG,t,.04,'highpass',2500,.06)}}
/* shared loading screen (Ben 19.12.2026): both browsers build the field first; the server starts the 3 s countdown when both reported `loaded` */
const LDE=document.createElement('div');LDE.id='loadscreen';LDE.hidden=true;LDE.innerHTML='<b></b><span></span><i></i>';document.body.append(LDE);let LDT0=0,LOADSENT=false,FRN=0,FRN0=-1,LDSKIP=0,LDQ=null,LDGO=false,TIDYK=null;
/* Ben 21.12.2026: everything is built behind the loading screen: the field and its shaders (R.warm) and all the card pictures; `loaded` is sent only then (at the latest after 8 s) */
const LDWARM=()=>R.warm();
function loadUi(){if(LDQ)return;if(S.ph==='pick'&&SESS.waitLoad&&SEAT!==null){/* Ben 21.12.2026: loading screen BEFORE the faction pick: the demo field runs with the seed of this match (its town is built here, shaders and models warm up), then `loaded` is sent */const de=LANG==='de',need=DEMO_OK;if(FRN0<0)FRN0=FRN;LDE.firstChild.textContent=de?'SPIELFELD WIRD AUFGEBAUT':'BUILDING THE FIELD';LDE.hidden=false;if(need&&FRN-FRN0>=2&&(!DEMO.b||DEMO.seed!==SESS.pickSeed)){DEMO.wide=DU();DEMO.start(SESS.pickSeed)} /* two frames of the loading screen first, then the heavy build */ if(!LDT0)LDT0=performance.now();if(!LOADSENT&&FRN-FRN0>=6&&(!need||(DEMO.b&&DEMO.seed===SESS.pickSeed&&R.warm())||performance.now()-LDT0>8000)){LOADSENT=true;send({type:'loaded'})}LDE.firstChild.textContent=de?'SPIELFELD WIRD AUFGEBAUT':'BUILDING THE FIELD';LDE.children[1].textContent=LOADSENT?(de?'Warte auf Mitspieler …':'Waiting for the other player …'):(de?'Einen Moment …':'One moment …');LDE.hidden=false;return}const on=S.ph==='bat'&&SESS.waitLoad&&SEAT!==null;if(on&&!SESS.b)return;if(on){if(FRN0<0)FRN0=FRN;if(FRN0>=0&&!LDT0)LDT0=performance.now();if(!LOADSENT&&FRN-FRN0>=3&&(LDWARM()||performance.now()-LDT0>8000)){LOADSENT=true;send({type:'loaded'})}const de=LANG==='de';LDE.firstChild.textContent=de?'SPIELFELD WIRD AUFGEBAUT':'BUILDING THE FIELD';LDE.children[1].textContent=LOADSENT?(de?'Warte auf Mitspieler …':'Waiting for the other player …'):(de?'Einen Moment …':'One moment …')}else{FRN0=-1;LDT0=0;if(!(S.ph==='bat'))LOADSENT=false}LDE.hidden=!on&&performance.now()>LDHOLD;if(S.ph==='bat'&&TIDYK!==SESS.seed){TIDYK=SESS.seed;tidySoon()}/* once a match, after everything is built (tidy.js) */}
function countdownUi(){loadUi();{const f=S.ph==='tac'?SESS.facs?.[PL]:null;if(f&&ARTFAC!==f){ARTFAC=f;sceneWarm(f)}}const c=S.ph==='bat'&&!SESS.waitLoad?SESS.countdown():null,v=c===null?null:Math.ceil(c);if(v===CDV)return;CDV=v;
if(v!==null&&v>0){CDE.textContent=String(v);CDE.hidden=false;CDE.classList.remove('pop');void CDE.offsetWidth;CDE.classList.add('pop');beep(false)}
else{CDE.hidden=true;if(CDW){CDW=false;beep(true);showBanner({kind:'fight',title:tr('bStart'),sub:'',ms:1400})}}}
// Space always sends out the whole queue (Classic Alternativ); keyup too, or a focused card would take it as a click
for(const t of['keydown','keyup'])addEventListener(t,e=>{if(e.code!=='Space'||e.defaultPrevented||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)||!live()||!B()?.alt)return;e.preventDefault();if(t==='keydown'&&!e.repeat)sqSpawn()});
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;if((e.key==='r'||e.key==='R')&&PLACING==='wire'){WROT=(WROT+1)&3;e.preventDefault();return}if(e.key==='Enter'&&live()&&Object.keys(SQ).length&&!/^(BUTTON|TEXTAREA|SELECT)$/.test(e.target.tagName)){sqSpawn();return}if(e.key==='Escape'){SQD=null;PLACING=null;YW=null;SEL=null;TSEL.clear();RSEL=null;ui()}});
on('helpBtn','onclick',()=>{$('help').hidden=!$('help').hidden});
on('langMenu','onclick',e=>{const b=e.target.closest('button');if(b)setLang(b.dataset.l)});

on('finAgain','onclick',()=>{if(S.ph==='over')send({type:'restart'})});
addEventListener('hf-end-stats',showEnd);
// quick sell button under oil / chips in the resources panel: sells the last chosen percent of the stock
addEventListener('hf-quicksell',(e)=>{const k=e.detail==='chip'?'chip':'oil',a=yardWindowClick({...fctx(),yw:k},'sell');if(a)order(a)});
on('finMenu','onclick',()=>{location.assign(location.pathname+location.search)});
on('inv','onclick',()=>{const url=location.href;const fb=()=>window.prompt(tr('inv'),url);if(navigator.clipboard)navigator.clipboard.writeText(url).then(()=>msg('copied'),fb);else fb()});
on('find','onclick',async()=>{try{const own=SESS.ph==='lobby'&&SEAT!==null?'own='+GAME:'';let rk='';try{rk=sessionStorage.getItem('hf_ranked')==='1'?'ranked=1':''}catch(e){}const r=await fetch('/api/match'+(own||rk?'?':'')+[own,rk].filter(Boolean).join('&'),{method:'POST'});const{id}=await r.json();if(id===GAME)msg('searching');else location.hash=id}catch(e){msg('disc')}});
addEventListener('hashchange',()=>location.reload());

// ---------- tutorial (tutorial.js): the opponent is the bot level 'tutorial', played from a fixed schedule ----------
const isTut=()=>!!SESS.botLv&&SESS.botLv.some(l=>l==='tutorial');
const worldRect=(x0,y0,x1,y1)=>{const p=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map(q=>R.projC(q[0],q[1])),xs=p.map(q=>q[0]),ys=p.map(q=>q[1]),l=Math.min(...xs),t=Math.min(...ys);return{left:l,top:t,width:Math.max(...xs)-l,height:Math.max(...ys)-t}};
const TUT=createTutorial({B,ME:()=>ME,view,lang:()=>LANG,send,pausedAt:()=>SESS.pausedAt,countdown:()=>SESS.countdown(),
give:n=>send({type:'action',action:{type:'give',res:'money',amount:Math.round(n),to:PL}}),world:worldRect,spawnY,selected:()=>SEL,
unitRect:()=>{const b=B(),u=b&&b.units.find(q=>q.team===ME&&!q.dead&&!q.home&&q.card&&!UNITS[q.t].bld);if(!u)return null;const p=R.projC(u.x,u.y,40);return{left:p[0]-30,top:p[1]-40,width:60,height:70}},
onQuit:toMenu,onAgain:()=>send({type:'restart'})});
window.addEventListener('hf-tut',()=>TUT);

// ---------- start ----------
initOptions();
applyLang();
boot().catch(err=>{console.error(err);msg('disc')});
// a hidden tab keeps the match going (requestAnimationFrame stops there)
setInterval(()=>{if(document.hidden){frameStep(.5);botTurn();ui()}},500);
// For the browser test (test/e2e.mjs).
const SNDHOOK={music:v=>{OPT.music=v;MUSIC.volume(MUTE?0:v)}/* the /sound page: music volume 0..1, not stored (the player's own setting stays) */,ready:()=>!!(AC&&MG),wake:()=>{au();if(MG)MG.gain.value=.5*OPT.fx;return !!(AC&&MG)},get ctx(){return AC},levels:SLV,sfx:(k,zoom,T)=>{const c=R.cam,z0=c.zoom;c.zoom=zoom;try{const cx=cv.clientWidth/2,cy=cv.clientHeight/2;let x=FW/2,y=FH/2;for(let i=0;i<14;i++){const a=R.projC(x,y),b=R.projC(x+60,y),d=R.projC(x,y+60),ex=cx-a[0],ey=cy-a[1],j11=(b[0]-a[0])/60,j21=(b[1]-a[1])/60,j12=(d[0]-a[0])/60,j22=(d[1]-a[1])/60,det=j11*j22-j12*j21;if(!det)break;x+=(ex*j22-ey*j12)/det;y+=(j11*ey-j21*ex)/det}LS[k]=-9;sfx(k,x,y,T)}finally{c.zoom=z0}},ui:k=>{HOVERRESET();uiSnd(k)},ev:n=>{if(n==='tick'){if(AC&&MG)tickSound()}else if(n==='upgrade'){if(AC&&MG)playUpgrade(AC,kb('ev:upgrade'),.8,LANG)}else if(n==='hiss')hiss(0,FH/2);else if(n==='fanfare')fanfare();else if(n==='radar')radar();else if(n==='radarOff')radarOff();else if(n==='drumroll')drumroll();else if(n==='countdown')beep(false);else if(n==='countdownGo')beep(true);else if(n.startsWith('tally.'))tallySound(n.slice(6),.5)},fireKey,keys:()=>Object.keys(NT),fx:()=>{if(MG)MG.gain.value=.5*OPT.fx}};window.hexfront={sound:SNDHOOK,tree:()=>openTree(),lack:r=>lackPulse(r),pick:id=>{SEL=id},tac:(ids,m)=>order({type:'tac',ids,mode:m}),tacSel:()=>[...TSEL],tacSelect:ids=>{TSEL.clear();for(const i of ids)TSEL.add(i)},tacKey:m=>tacSet(m),tacOf:id=>{const u=B()?.units.find(q=>q.id===id);return u?(TACPEND.get(id)?.mode??(u.tac|0)):null},tacDrawMs:n=>{const w=cv.clientWidth,h=cv.clientHeight,d=Math.min(devicePixelRatio||1,2),z=.42*R.cam.zs*R.unitScale,t0=performance.now();let k=0;for(let i=0;i<n;i++){ox.clearRect(0,0,w,h);k=drawTacHeads(ox,TLAST,{me:ME,z,proj:R.projC,far:()=>R.cam.zs<ZHEAD,pend:TACPEND,color:COL.own,air:u=>!!U[u.t].air,w,h,dpr:d})}ox.getImageData(0,0,1,1);/* flush the queued canvas work, so the time is the real one */return{ms:(performance.now()-t0)/n,n:k}},follow:id=>id==null?R.follow(null):followStart(id),finale,finaleAt:(t)=>{R.finale(t,[COL.own,COL.enemy]);R.sim(0)},order,order,placeFort,get session(){return SESS},get state(){return S},get seat(){return SEAT},get pending(){return PEND},get fortKey(){return PLACING},select:k=>{PLACING=k;renderBars()},get music(){return MUSIC.playing},get quality(){return R.quality()},screen:(x,y)=>R.projC(x,y),camera:()=>({zoom:R.cam.zoom,yaw:R.cam.yawT,tilt:R.cam.tiltT,px:R.cam.px,py:R.cam.py})};
// radar truck of AURORA (radar.js): pings are computed from the true positions each frame for the ticks that have passed; the disc and the beam are drawn above the fog
let RLAST=-1;const RPING=[];
// the Rebels' tunnel for the picture (tunnel-view.js): only the own side, never for spectators; men underground are in b.tun, not in b.units
function tunView(b){if(!b||SEAT===null||S.ph!=='bat'||b.over)return null;const ends=b.units.filter(e=>e.t==='tun'&&e.team===ME&&!e.dead&&!e.home);if(!ends.length)return null;const by=new Map(ends.map(e=>[e.id,e]));const lines=ends.map(e=>({id:e.id,x:e.x,y:e.y,ex:e.ex,ey:e.ey,len:e.len,dug:e.dug||0,cons:e.cons||0}));const under=[];for(const m of b.tun||[]){const e=by.get(m.tun);if(!e||m.u.team!==ME)continue;const dx=e.ex-e.x,dy=e.ey-e.y,go=m.mode==='go',L=e.len||Math.hypot(dx,dy)||1,k=go?Math.max(0,Math.min(1,(m.p||0)/L)):Math.max(0,Math.min(1,(e.dug||0)/L)),nl=Math.hypot(dx,dy)||1,sd=go?0:((m.u.id%5)-2)*7; /* a digger stands at the face of the tunnel (how far it is dug), side by side with the others */under.push({u:m.u,mode:m.mode,x:e.x+dx*k-dy/nl*sd,y:e.y+dy*k+dx/nl*sd,ang:Math.atan2(dy,dx)})}return{lines,under}}
function radarView(b,now){const out={trucks:[],pings:[]};if(!b||SEAT===null||b.over){RLAST=-1;RPING.length=0;return out}
if(RLAST<0||b.tick<RLAST||b.tick-RLAST>400){RLAST=b.tick;RPING.length=0}
for(const u of b.units)if(u.t==='rad'&&!u.dead&&!u.home)u.beam=beamAngle(u,b.tick);else if(u.t==='spw')u.dep=truckShape(u,b.tick); // every dish turns with its beam; how far a spawn truck is set up
if(b.tick>RLAST){for(const p of radarScan(b,ME,RLAST,b.tick)){p.t0=now;RPING.push(p);if(RPING.length>200)RPING.shift()}RLAST=b.tick}
const life=RADAR.life*1000;for(let i=RPING.length-1;i>=0;i--)if(now-RPING[i].t0>life)RPING.splice(i,1);
for(const u of radarTrucks(b,ME))out.trucks.push({x:u.x,y:u.y,r:U.rad.r,beam:u.beam,trail:RADAR.trail});
for(const p of RPING)out.pings.push({x:p.x,y:p.y,k:(now-p.t0)/life});
return out}
// the ambulance heals: green pluses rise from what it has just healed
function healFx(b,dt){if(!b)return;for(const u of b.units){if(u.hlt===undefined||b.tick-u.hlt>3||u.dead||PT.length>520)continue;if(Math.random()<dt*2.2)PT.push({x:u.x+(Math.random()-.5)*20,y:u.y+(Math.random()-.5)*14,vx:0,vy:0,h:2,vh:20,l:1.1,m:1.1,s:9,c:'120,235,140'})}}
// the firing demonstration of the units overview (unit-stage.js) comes, starts afresh or goes: the field is cleared, the sounds of this unit are fetched at once, the music steps back
let ROOM=null,ROOMD=false;const ROOMSFX={pak:preloadJavelin,vol:preloadVolga,dar:preloadDaria,strike:preloadStrike,nuke:a=>{preloadNukeWarning(a);preloadNuke(a);preloadShock(a)},uzi:a=>preloadGun(a,'uzi'),nar:a=>preloadGun(a,'uzi'),ak:preloadAk,snp:preloadSniper,fco:preloadFco,snk:preloadOchotnik,rsn:preloadRsn,rpg:preloadRpg,rkt:preloadRpg,jav:preloadJavelin,gue:preloadFal,gur:preloadFal,eli:a=>preloadGun(a,'eli'),rek:preloadRek,sic:preloadRek,smu:preloadPistol,erp:preloadPistol,bos:preloadPistol,grb:preloadPistol,mol:preloadMolotov,gl:preloadGrenadier,tgr:a=>preloadGun(a,'tgr'),hmr:a=>preloadGun(a,'hmr'),tec:a=>preloadGun(a,'tec'),btr:a=>{preloadGun(a,'btr');preloadGun(a,'btr3')},apc:a=>preloadGun(a,'apc'),vos:a=>{preloadGun(a,'vosmg');preloadVosRocket(a)},sic:a=>{preloadGun(a,'sic');preloadC4(a)},bik:preloadMachete,dhe:a=>preloadGun(a,'dhe'),flame:a=>preloadGun(a,'fsco'),lob:a=>preloadGun(a,'flob'),mini:preloadMini,kol:preloadKampfpanzer,plz:preloadKampfpanzer,shm:preloadKampfpanzer,zar:preloadZar,mas:preloadMastodon,bab:preloadBabushka,mor:preloadMortar,mg:preloadMg};
const ROOM_FADE=1.8; // seconds in which the music sinks and comes back around the showroom and the duel simulator
function roomSync(){if(SHOW.b&&SHOW.due)SHOW.start(SHOW.key);const b=SHOW.b;if(b===ROOM)return;if(b&&!ROOM){MUSIC.volume(MUTE?0:OPT.music*.25,ROOM_FADE)}if(b&&au()){for(const k of SHOW.duel?new Set([...b.units.map(u=>u.card),...SHOW.duel.f.tac.flatMap(t=>Object.keys(t.left))]):[SHOW.key])try{ROOMSFX[k]?.(AC);if(k==='zar')preloadZarHit(AC);if(k==='kol'||k==='plz'||k==='shm')preloadKpzHit(AC);if(k==='bmb')preloadBombFall(AC);if(k==='mas')preloadMastodonHit(AC)}catch(e){}}resetField();hushNuke();MUSIC.unhush();SHK=JSHK=0;ROOM=b;if(!b){R.room(null);mix(ROOM_FADE)}}
let DCX=FW/2;const demoCam=()=>{const t=performance.now(),b=DEMO.b;let sx=0,n=0;if(b)for(const u of b.units)if(!u.dead&&!u.home&&u.t==='sol'){sx+=u.x;n++}if(n>3)DCX+=(sx/n-DCX)*.01;R.orbit(Math.sin(t/11000)*.2);R.focus(DCX,FH*.5+Math.sin(t/13000)*400,3.1)}; // the backdrop follows the fighting, closely, swaying slowly
let LT=performance.now(),LC=LT,LUI=0,LASTL=null,DEMOL=false,LD3=0,LDHOLD=0;/* the loading screen stays this long after the 3D view was built, until the first word of the server: no flash of the empty field */ // LT: the last animated frame, LC: the last frame of any kind, LASTL: the units of the last animated frame
/* a frame that throws leaves the match standing at that tick for everybody (same log, same error after a reload): say so on the screen, once, so that it can be reported */
let LFAIL=0;function loopFail(err){LFAIL++;if(LFAIL>3||document.getElementById('hfErr'))return;const d=document.createElement('div');d.id='hfErr';d.style.cssText='position:fixed;left:8px;bottom:8px;max-width:60vw;z-index:99999;background:#300;color:#fdd;font:12px monospace;padding:6px 10px;border:1px solid #f66;pointer-events:none';const b=B();d.textContent='Fehler in Tick '+(b?b.tick:'?')+': '+(err&&err.message||err)+' ('+((err&&err.stack||'').split('\n')[1]||'').trim()+')';document.body.appendChild(d)}
/* small frame rate readout, top left under the menu buttons; averaged over half a second */
const FPSEL=document.body.appendChild(Object.assign(document.createElement('div'),{id:'fps'}));FPSEL.style.cssText='position:fixed;left:8px;top:48px;z-index:30;pointer-events:none;font:11px ui-monospace,Consolas,monospace;color:#f3e7c4;background:rgba(20,16,10,.55);padding:2px 6px;border-radius:3px';let fpsN=0,fpsT=performance.now();
/* performance mode (Bene 18.12.2026): up to 60 pictures a second, but everything animated only moves 30 times a second (Bene 26.12.2026, before that 20): the frames between are `light` ones (camera and overlays only, R.camFrame) */
/* the slideshow of the main menu hides the demo field completely (Bene 22.12.2026, V583): nothing behind it is simulated, built or drawn (its first frame froze the menu for 3.5 s). The field is built behind the loading screen, or as soon as a lobby shows it */
function menuCovered(){return !document.body.dataset.gfxbench/* the graphics test measures this field */&&!B()&&!SHOW.b&&!!document.querySelector('#start .st-show')}
/* the memory of the page beside the FPS (Bene 26.12.2026). Only Chrome, Edge and Opera tell it, elsewhere nothing is shown; the memory of the graphics card is not in it */
const ramText=()=>{const m=performance.memory?.usedJSHeapSize;return m?` · RAM ${Math.round(m/1048576)} MB`:''};
(function loop(){if(LDSKIP>0){LDSKIP--;requestAnimationFrame(loop);return}if(!R3&&!menuCovered()){/* two frames of the loading screen, then the 3D view is built behind it */if(LD3++<3){if(SHOW.b||!document.getElementById('start')){LDE.firstChild.textContent=LANG==='de'?'WIRD AUFGEBAUT':'BUILDING';LDE.children[1].textContent=LANG==='de'?'Einen Moment …':'One moment …';LDE.hidden=false}requestAnimationFrame(loop);return}if(GAME&&!GATE&&!JOINED&&!SHOW.b&&performance.now()-LDJ<4000){requestAnimationFrame(loop);return}/* the answer of the room says how wide the field is */make3d();if(!SHOW.b&&!document.getElementById('start'))LDHOLD=performance.now()+900}/* the units overview (units-menu.js, opaque, z 80) covers the menu demo: do not simulate or render it behind it (measured: 100 % main thread, hover 200-450 ms at 4x CPU) */roomSync();if(!B()&&!SHOW.b&&document.getElementById('units')){LT=LC=performance.now();requestAnimationFrame(loop);return}if(menuCovered()){const n=performance.now();LT=LC=n;if(n-LUI>250){LUI=n;ui()}requestAnimationFrame(loop);return}if(DEMO_OK&&!B()&&!SHOW.b&&!DEMO.b&&S.ph==='lobby'&&!document.getElementById('start')&&!DEMOL){DEMOL=true;setTimeout(()=>{DEMOL=false;if(!B()&&!DEMO.b&&S.ph==='lobby'){DEMO.wide=DU();DEMO.start()}},400)}/* let the loading screen paint before the heavy first frame */const now=performance.now(),light=PERF.on&&LASTL!==null&&now-LT<28,cdt=Math.min(.05,(now-LC)/1000);LC=now;const dt=Math.min(.05,(now-LT)/1000);if(!light)LT=now;fpsN++;FRN++;if(now-fpsT>=500){FPSEL.textContent=Math.round(fpsN*1000/(now-fpsT))+" FPS"+ramText();fpsN=0;fpsT=now}
try{if(light){R.camFrame({shk:SHK+JSHK,boom:boomShake(B()),dt:cdt});bars(LASTL);bounties(LASTL);crateTag();drawArrow();unitWindow()}else{if(document.body.classList.contains('endscene')&&!document.getElementById('svEnd')){document.body.classList.remove('endscene');R.finale(null);R.sim(0);R.reset()}frameStep(dt);S.sites=siteList();healFx(B()||SHOW.b,dt);const b=B()||SHOW.b||DEMO.b;if(!B()&&b&&!SHOW.b)demoCam();fogUpdate(b);gunView();viewBtn(b);camAuto(b,performance.now());{const g=gnssOn(b);if(g&&!GNSS0&&SEAT!==null)radar();else if(!g&&GNSS0&&SEAT!==null&&b&&!b.over)radarOff();GNSS0=g}const L=b?b.units.filter(u=>!u.dead&&!u.home&&!HID.has(u)&&!(u.ghost&&u.team!==ME)):[];LASTL=SHOW.b?L.filter(u=>!u.unseen):L;if(SHOW.b)R.room({scene:SHOW.scene,running:!!SHOW.duel&&(SHOW.duel.running||SHOW.b.tick>0),frame:SHOW.frame,u:SHOW.me,all:!!SHOW.duel,view:SHOW.view,run:SHOW.n,fresh:!SHOW.duel||!ROOMD});ROOMD=!!SHOW.duel;
strikeAudio(b);mapNow();R.frame({cue:deathCue,hour:OPT.day&&b&&b===B()?hourAt(b.tick,b.probe?21*3600:RT.timeLimit)/* Classic: the last act begins at 18:00 and is the evening */:null,glows:glowList(b),fac:b?b.factions:null,tun:tunView(b),radar:radarView(b,now),fires:b?b.fires:null,fogAt,TR,S:SHOW.b?{...S,ph:'bat'}:S,ME,city:b?b.city:null,dc:b?b.dc:null,hz:b?b.hz:null,plaza:b?b.plaza??null:null,hk:SEAT===null?null:ME,ctick:b?b.tick:0,emps:b?b.emps:null,drop:b?b.drop:null,fog:FOG&&FOG.front===undefined?FOG:null,fade:FADE,lang:LANG,workers:b?fogMask(b.workers):[0,0],yard:b?{dry:b.dry||[false,false],works:(b.works||[{},{}]).map((w,i)=>(i&1)===ME||!yardHid()?w:{})}:null,speed:SESS.speed||1,air:strikes(b),gunship:gunshipAir(b),nukes:b?b.nukes:null,fallout:b?b.fallout:null,tick:b?b.tick:0,boom:boomShake(b),danger:SHOW.duel?.aimed&&!B()?dangers(SHOW.b,true):dangers(b),gnss:b&&b.gnss?b.gnss.map(Boolean):null,L,CR,WR:FOG?WR.filter(w=>w.team===ME||!fogged(w.x,w.y)):WR,CP:FOG?CP.filter(c=>c.team===ME||!fogged(c.x,c.y)):CP,PT,dt,shk:SHK+JSHK,ring:target()||selRing(),ring2:target()?null:selSight(),glow:!target()&&!!selRing(),sel:!target()&&selRing()?SEL:null,marks:tacMarks(),ghost:WD?WD.units:ghost(),ghost2:ghost2(),grid:buildGrid(),line:spawnLine(),plots:B()&&S.ph==='bat'&&SEAT!==null&&looking()?plotsOf(view().p,PL,DU()):null});bars(L);bounties(L);crateTag();drawArrow();markUi();tacUi();unitWindow();countdownUi();pauseUi();
pickSounds();stepSounds();driveSounds();if(!SHOW.b)R.setBuildings(b?fogMask(b.oilLv):[0,0],b?[b.chip,b.lab,b.sat,b.airLv,b.methLv||[0,0],b.factLv||[0,0],b.air||[false,false]].map(fogMask):undefined,b?.factions);
if(now-LUI>250){LUI=now;botTurn();TUT.update();ui();miniMap(b)}}}catch(err){console.error(err);loopFail(err)}
if(!light){SHK=SHK>.2?SHK*.86:0;JSHK=JSHK>.2?JSHK*.9:0}yardPos();requestAnimationFrame(loop)})();import { CENTRE, planeZ } from './plane-height.js';


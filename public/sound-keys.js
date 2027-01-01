// Which sound a firing unit makes. One source for the game (game.js `effect`) and for the sound page (/sound), so the page plays
// exactly what the game plays. The expression was moved here unchanged from game.js (18.12.2026).
/** Vehicles that had no sound of their own and fired in silence (Bene 22.12.2026, V574): they share the one of their nearest relative (chosen by the AI). */
const QUIET={flak:'mgn',hal:'heli',bku:'uzi',pkr:'sol',plz:'kpz',shm:'kpz'};
import{VIP_W}from'./vip.js';
export function fireKey(u){
  if(QUIET[u.t])return QUIET[u.t]; return u.w==='rpg'?'rpgf':(u.w?.startsWith('pzf')||u.w?.startsWith('rkt')||u.w?.startsWith('rpg'))?'stg':u.w?.startsWith('gl')?'gl':u.w?.startsWith('uzi')?'uzi':u.t==='nar'?'uzi':(u.w==='smu'||u.w==='erp'||VIP_W.has(u.w)||u.w==='grb')?'pis':(u.w==='ak'&&u.card!=='rek')?(u.xl>=3?'ak3':'m16'):(u.w==='gue'||u.w==='gur')?'fal':u.w==='eli'?'eli':u.card==='rek'?'rek':u.w==='rsn'?'rsn':u.w==='fco'?'fco':u.w==='snk'?'och':u.t==='hmr'?'hmr':u.t==='btr'?(u.xl>=3?'btr3':'btr'):u.t==='apc'?'apc':u.t==='vos'?'vosmg':u.t==='dhe'?'dhe':u.w==='sic'?'sic':u.t==='tgr'?'tgr':u.t==='tec'?'tec':u.t==='zar'?'zar':u.t==='kol'?'kpz':u.t==='pak'?'stg':(u.t === 'zar' || u.t === 'shm')?'kol':u.t==='mg'?(u.lv===3?'mg3':'mg1'):u.t==='mgx'?'mgn':(u.t === 'tgr')?'sol':u.t==='mini'?'min':u.t==='dro'?'heli':(u.w?.startsWith('snp')||u.w?.startsWith('snk'))?'snp':u.t;
}

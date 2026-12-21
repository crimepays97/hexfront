// Which sound a firing unit makes. One source for the game (game.js `effect`) and for the sound page (/sound), so the page plays
// exactly what the game plays. The expression was moved here unchanged from game.js (18.12.2026).
export function fireKey(u){
  return u.w==='rpg'?'rpgf':(u.w?.startsWith('pzf')||u.w?.startsWith('rkt')||u.w?.startsWith('rpg'))?'stg':u.w?.startsWith('gl')?'gl':u.w?.startsWith('uzi')?'uzi':u.t==='nar'?'uzi':(u.w==='smu'||u.w==='erp'||u.w==='bos'||u.w==='grb')?'pis':(u.w==='ak'&&u.card!=='rek')?'m16':(u.w==='gue'||u.w==='gur')?'fal':u.w==='eli'?'eli':(u.card==='rek'||u.w==='sic')?'rek':u.w==='snk'?'och':(u.t==='tgr'||u.t==='hmr')?'tgr':u.t==='tec'?'tec':u.t==='zar'?'zar':u.t==='kol'?'kpz':u.t==='pak'||(u.t === 'zar' || u.t === 'shm')?'kol':u.t==='mg'||u.t==='mgx'?'mgn':u.t==='btr'||(u.t === 'tgr' || u.t === 'apc')?'sol':u.t==='mini'?'min':u.t==='dhe'?'dro':u.t==='dro'?'heli':(u.w?.startsWith('snp')||u.w?.startsWith('snk'))?'snp':u.t;
}

// A live battle is reconstructed from its engine seed, exact teams and
// submitted commands. Save synchronously before sending each action; no unload
// callback is needed (mobile browsers can kill a page without firing one).
export const BATTLE_RESUME_KEY='mega.active-battle.v1';
const validSides=['p1','p2','p3','p4'];
const copy=x=>JSON.parse(JSON.stringify(x));
const seedValid=s=>Array.isArray(s)&&s.length===4&&s.every(n=>Number.isInteger(n)&&n>=0&&n<=65535);
export function battleSeed(rng=Math.random){return Array.from({length:4},()=>Math.floor(rng()*65536));}
export function readBattleResume(raw){
 try{
  const s=JSON.parse(raw),c=s?.config;
  if(s?.version!==1||typeof s.id!=='string'||!seedValid(s.seed)||!c||!['standard','four'].includes(c.kind)||!s.commands||!validSides.every(k=>Array.isArray(s.commands[k])&&s.commands[k].every(x=>typeof x==='string'&&x.length<=200)))return null;
  if(c.kind==='standard'&&(!Array.isArray(c.side1)||!Array.isArray(c.side2)||!c.side1.length||!c.side2.length||typeof c.doubles!=='boolean'))return null;
  if(c.kind==='four'&&(!c.teams||!validSides.every(k=>Array.isArray(c.teams[k])&&c.teams[k].length)||!c.names||typeof c.royal!=='boolean'))return null;
  return s;
 }catch{return null;}
}
export function matchesBattleResume(saved,mode,run){
 const c=saved?.config;if(!run||c?.kind!=='standard'||c.mode!==mode||c.runId!==run.id)return false;
 return c.runStep===(mode==='challenge'?run.stage:mode==='frontier'?run.wins:run.round);
}
export function clearBattleResume(storage,saved){
 try{if(!saved||readBattleResume(storage.getItem(BATTLE_RESUME_KEY))?.id===saved.id)storage.removeItem(BATTLE_RESUME_KEY);}catch{}
}
export function makeBattleJournal(storage,config,resume=null,{rng=Math.random,onError=()=>{}}={}){
 const state=resume?copy(resume):{version:1,id:globalThis.crypto?.randomUUID?.()||Date.now()+'-'+rng(),config:copy(config),seed:battleSeed(rng),commands:Object.fromEntries(validSides.map(k=>[k,[]]))};
 const replay=Object.fromEntries(validSides.map(k=>[k,[...state.commands[k]]])),cursor=Object.fromEntries(validSides.map(k=>[k,0]));
 const persist=()=>{try{storage.setItem(BATTLE_RESUME_KEY,JSON.stringify(state));}catch(e){onError(e);}};
 if(!resume)persist();
 return {state,seed:state.seed,peek(side){return replay[side]?.[cursor[side]];},
  get replaying(){return validSides.some(k=>cursor[k]<replay[k].length);},
  command(side,proposed){
   if(!validSides.includes(side))throw Error('Unknown battle side.');
   if(cursor[side]<replay[side].length)return replay[side][cursor[side]++];
   const value=String(proposed);state.commands[side].push(value);persist();return value;
  },
  clear(){clearBattleResume(storage,state);}
 };
}
// Stable independent roll for each species: restoring a battle never allows
// repeated shiny rolls, even if a prior entry already unlocked a shiny.
export function battleShinyRoll(seed,key){
 let hash=2166136261;
 for(const ch of seed.join(',')+':'+key){hash^=ch.charCodeAt(0);hash=Math.imul(hash,16777619);}
 return (hash>>>0)/4294967296;
}

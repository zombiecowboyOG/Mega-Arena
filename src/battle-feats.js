// One-time, compact achievements earned from actual live player battle events.
// The observer never reads hidden opponent sets, modifies the engine, or runs
// during automated playtests, spectators or replay playback.
import {id} from './roster.js';
import {battleIdentity,findFieldSlot} from './field.js';
import {parseCondition} from './protocol.js';
export const FEAT_KEY='mega.feats.v1';
const rivalries=[
 ['horn-to-horn','Horn to Horn','Knock out a Pinsir using Heracross.','heracross','pinsir'],
 ['pincer-victory','Pincer Victory','Knock out a Heracross using Pinsir.','pinsir','heracross'],
 ['eternal-feud','Eternal Feud','Knock out a Seviper using Zangoose, or vice versa.','zangoose','seviper',true],
 ['ant-eater','Ant Eater','Knock out a Durant using Heatmor.','heatmor','durant'],
 ['tables-turned','Tables Turned','Knock out a Heatmor using Durant.','durant','heatmor'],
 ['sky-and-sea','Sky and Sea','Knock out a Kyogre using Groudon, or vice versa.','groudon','kyogre',true],
 ['natural-enemies','Natural Enemies','Knock out a Corsola using Toxapex.','toxapex','corsola'],
 ['family-resemblance','Family Resemblance','Knock out a Raichu using Pikachu.','pikachu','raichu'],
 ['dragon-slayer','Dragon Slayer','Knock out a Dragonite using a Gyarados.','gyarados','dragonite']
];
const partnerships=[
 ['positive-negative','Positive and Negative','Knock out an opponent with Plusle and Minun active on your side.','plusle','minun'],
 ['royal-couple','Royal Couple','Knock out an opponent with Nidoking and Nidoqueen active on your side.','nidoking','nidoqueen'],
 ['celestial-alignment','Celestial Alignment','Knock out an opponent with Solrock and Lunatone active on your side.','solrock','lunatone'],
 ['dance-partners','Dance Partners','Knock out an opponent with Volbeat and Illumise active on your side.','volbeat','illumise'],
 ['martial-arts-duo','Martial Arts Duo','Knock out an opponent with Hitmonlee and Hitmonchan active on your side.','hitmonlee','hitmonchan'],
 ['pasture-pals','Pasture Pals','Knock out an opponent with Tauros and Miltank active on your side.','tauros','miltank'],
 ['unlikely-allies','Unlikely Allies','Knock out an opponent with Zangoose and Seviper active on your side.','zangoose','seviper'],
 ['fossil-friends','Fossil Friends','Knock out an opponent with Omastar and Kabutops active on your side.','omastar','kabutops'],
 ['night-and-day','Night and Day','Knock out an opponent with Espeon and Umbreon active on your side.','espeon','umbreon'],
 ['sibling-rivalry','Sibling Synergy','Knock out an opponent with Latias and Latios active on your side.','latias','latios'],
 ['rain-dance','Rain Dance','Knock out an opponent with Pelipper and Kingdra active in rain.','pelipper','kingdra','rain'],
 ['sandstorm-duo','Sandstorm Duo','Knock out an opponent with Tyranitar and Excadrill active in a sandstorm.','tyranitar','excadrill','sand']
];
const tactics=[
 ['last-hp','Down to the Wire','Score a direct knockout while your attacker has exactly 1 HP remaining.'],
 ['two-for-one','Two for One','Knock out two opposing Pokémon with a single move in Doubles.'],
 ['hat-trick','Hat Trick','Score three direct knockouts with the same Pokémon in one battle.'],
 ['mega-vs-mega','Mega Showdown','Knock out an opposing Mega Evolution using your own Mega Evolution.']
];
export const battleFeats=[...rivalries,...partnerships,...tactics].map(([id,name,description,left,right])=>({id:'feat-'+id,name,description,pokemon:left&&right?[left,right]:[]}));
const validIDs=new Set(battleFeats.map(x=>x.id));
export const emptyFeats=()=>({version:1,earned:[]});
export function validFeats(x){return !!x&&x.version===1&&Array.isArray(x.earned)&&x.earned.length<=validIDs.size&&new Set(x.earned).size===x.earned.length&&x.earned.every(k=>validIDs.has(k));}
export function loadFeats(raw){try{const x=JSON.parse(raw);if(x?.version===1&&Array.isArray(x.earned))return {version:1,earned:[...new Set(x.earned.filter(k=>validIDs.has(k)))].sort()};}catch{}return emptyFeats();}
export function earnFeats(store,ids){const earned=[...new Set([...store.earned,...ids.filter(k=>validIDs.has(k))])].sort();return earned.length===store.earned.length?store:{version:1,earned};}
const alive=p=>!!p&&p.hp>0&&p.status!=='fnt';
const identity=p=>{const r=battleIdentity(p?.ident);return r?r.side+':'+r.name:null;};
function base(dex,p){const s=dex.species.get(p?.species||'');return id(s?.baseSpecies||p?.species);}
function isMega(dex,p){const s=dex.species.get(p?.species||'');return !!s?.isMega||/^mega/i.test(s?.forme||'');}
export function createBattleFeatTracker(dex,{doubles=false,enabled=true}={}){
 let action=null;const lethal=new Map(),koCounts=new Map(),transformed=new Set(),earned=new Set();
 const unlock=(key,out)=>{const k='feat-'+key;if(!earned.has(k)){earned.add(k);out.push(k);}};
 function event(line,field,weather=''){
  const out=[];if(!enabled)return out;
  const [,kind,a='',b='',c='',...rest]=String(line).split('|'),ref=battleIdentity(a),key=findFieldSlot(field,a),mon=key?field[key]:null,who=identity(mon);
  if(kind==='-transform'&&who){transformed.add(who);return out;}
  if(kind==='switch'||kind==='drag'){if(ref){const pos=ref.side+(ref.position==='b'?'b':''),old=identity(field[pos]);if(old)transformed.delete(old);}action=null;lethal.clear();return out;}
  if(kind==='turn'||kind==='cant'){action=null;lethal.clear();return out;}
  if(kind==='move'){
   const move=dex.moves.get(b);
   action=ref?.side==='p1'&&alive(mon)&&['Physical','Special'].includes(move?.category)&&!transformed.has(who)?{attacker:{...mon},who,base:base(dex,mon),move,kos:0}:null;
   lethal.clear();return out;
  }
  // Only actual direct lethal damage is eligible; residual poison, weather,
  // hazards, recoil and other [from] sources cannot inherit a previous move.
  if(kind==='-damage'&&action&&ref?.side==='p2'&&alive(mon)&&parseCondition(b).hp===0&&![c,...rest].some(x=>x.startsWith('[from]'))){
   const source=Object.values(field).find(p=>identity(p)===action.who);
   if(!source||!alive(source)||transformed.has(who))return out;
   const partners=['p1','p1b'].filter(k=>alive(field[k])&&!transformed.has(identity(field[k]))).map(k=>base(dex,field[k]));
   lethal.set(who,{source:{...source},target:{...mon},partners,weather,action});return out;
  }
  if(kind==='-heal'&&who)lethal.delete(who);
  if(kind!=='faint'||ref?.side!=='p2'||!who)return out;
  const hit=lethal.get(who);lethal.delete(who);if(!hit||hit.action!==action)return out;
  // The actual target can be revealed by an Illusion replacement before faint.
  const source=hit.source,target=mon||hit.target,attacker=hit.action.base,defender=base(dex,target);
  for(const [key,, ,left,right,reverse] of rivalries)if(attacker===left&&defender===right||reverse&&attacker===right&&defender===left)unlock(key,out);
  if(doubles)for(const [key,,,left,right,requiredWeather] of partnerships){
   if(!hit.partners.includes(left)||!hit.partners.includes(right))continue;
   if(requiredWeather==='rain'&&!['raindance','primordialsea'].includes(hit.weather)||requiredWeather==='sand'&&hit.weather!=='sandstorm')continue;
   unlock(key,out);
  }
  // The p1 stream uses exact own HP; its opponent HP is percentage-only.
  if(source.hp===1&&source.max>1)unlock('last-hp',out);
  const total=(koCounts.get(action.who)||0)+1;koCounts.set(action.who,total);if(total>=3)unlock('hat-trick',out);
  action.kos++;if(doubles&&action.kos>=2)unlock('two-for-one',out);
  if(isMega(dex,source)&&isMega(dex,target))unlock('mega-vs-mega',out);
  return out;
 }
 return {event};
}

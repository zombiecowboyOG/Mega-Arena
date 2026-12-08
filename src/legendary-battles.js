// Dedicated legendary encounters; boss modifiers exist only in the live battle.
import {id} from './roster.js';
import {bossHP,fusionBosses,fusionBossIds,requireLegendaryGate} from './legendary-progression.js';
export {legendaryGate} from './legendary-progression.js';
const familyBosses=[
 {id:'mewtwo',name:'Mewtwo',species:'Mewtwo',hp:2,description:'Alternates physical and special Mega forms; gains offensive boosts below half HP.'},
 {id:'groudon',name:'Groudon',species:'Groudon',hp:2,description:'Primal Reversion and harsh sunlight; Attack rises as HP falls.'},
 {id:'kyogre',name:'Kyogre',species:'Kyogre',hp:2,description:'Primal Reversion and heavy rain; Special Attack rises as HP falls.'},
 {id:'rayquaza',name:'Rayquaza',species:'Rayquaza',hp:2,description:'Mega Evolution, strong winds and escalating Speed.'},
 {id:'eternatus',name:'Eternatus',species:'Eternatus',hp:3,description:'Eternamax-inspired raid HP and defensive phases.'},
 {id:'necrozma',name:'Necrozma',species:'Necrozma',hp:2,description:'Ultra-inspired offensive phases and intense light.'},
 {id:'arceus',name:'Arceus',species:'Arceus',hp:2,description:'Changes to Ghost, then Fairy as HP falls.'},
 {id:'zygarde',name:'Zygarde',species:'Zygarde',hp:2,description:'Power Construct-inspired defensive and offensive phases.'},
 {"id":"lugia","name":"Lugia","species":"Lugia","hp":3,"description":"Multiscale-inspired endurance; Defense and Special Defense rise at each phase.","phases":[{"def":1,"spd":1},{"def":1,"spd":1}]},
 {"id":"hooh","name":"Ho-Oh","species":"Ho-Oh","hp":2,"description":"Sacred Fire-inspired physical offense; gains Attack and Special Defense, then Attack and Speed.","phases":[{"atk":1,"spd":1},{"atk":1,"spe":1}]},
 {"id":"dialga","name":"Dialga","species":"Dialga","hp":2,"description":"Time-themed phases build Special Attack and Defense, then Speed.","phases":[{"spa":1,"def":1},{"spa":1,"spe":1}]},
 {"id":"palkia","name":"Palkia","species":"Palkia","hp":2,"description":"Space-themed phases build Special Attack and Speed.","phases":[{"spa":1,"spe":1},{"spa":1,"spe":1}]},
 {"id":"giratina","name":"Giratina","species":"Giratina","hp":3,"description":"Distortion World-inspired endurance; defensive phase followed by mixed offense.","phases":[{"def":1,"spd":1},{"atk":1,"spa":1}]},
 {"id":"reshiram","name":"Reshiram","species":"Reshiram","hp":2,"description":"Blue Flare-inspired special offense; Special Attack and Special Defense rise.","phases":[{"spa":1,"spd":1},{"spa":1,"spe":1}]},
 {"id":"zekrom","name":"Zekrom","species":"Zekrom","hp":2,"description":"Bolt Strike-inspired physical offense; Attack and Defense rise, then Speed.","phases":[{"atk":1,"def":1},{"atk":1,"spe":1}]},
 {"id":"kyurem","name":"Kyurem","species":"Kyurem","hp":2,"description":"Frozen endurance; alternates defensive and mixed offensive phases.","phases":[{"def":1,"spd":1},{"atk":1,"spa":1}]},
 {"id":"xerneas","name":"Xerneas","species":"Xerneas","hp":2,"description":"Geomancy-inspired phases raise Special Attack, Special Defense and Speed.","phases":[{"spa":1,"spd":1},{"spa":1,"spe":1}]},
 {"id":"yveltal","name":"Yveltal","species":"Yveltal","hp":2,"description":"Destruction-inspired mixed offense; Attack and Special Attack rise, then Speed.","phases":[{"atk":1,"spa":1},{"atk":1,"spa":1,"spe":1}]},
 {"id":"solgaleo","name":"Solgaleo","species":"Solgaleo","hp":2,"description":"Sunsteel-inspired physical offense and armor; Attack and Defense rise.","phases":[{"atk":1,"def":1},{"atk":1,"spe":1}]},
 {"id":"lunala","name":"Lunala","species":"Lunala","hp":2,"description":"Moongeist-inspired special offense; Special Attack and Special Defense rise.","phases":[{"spa":1,"spd":1},{"spa":1,"spe":1}]},
 {"id":"zacian","name":"Zacian","species":"Zacian","hp":2,"description":"Sword-inspired escalating Attack and Speed.","phases":[{"atk":1,"spe":1},{"atk":1,"spe":1}]},
 {"id":"zamazenta","name":"Zamazenta","species":"Zamazenta","hp":3,"description":"Shield-inspired defense; Defense and Special Defense rise before a physical offensive phase.","phases":[{"def":1,"spd":1},{"atk":1,"def":1}]},
 {"id":"calyrex","name":"Calyrex","species":"Calyrex","hp":2,"description":"Rider-inspired phases: defensive command followed by mixed offense and Speed.","phases":[{"def":1,"spd":1},{"atk":1,"spa":1,"spe":1}]},
 {"id":"koraidon","name":"Koraidon","species":"Koraidon","hp":2,"description":"Ancient sun-inspired physical offense; Attack and Speed rise.","phases":[{"atk":1,"def":1},{"atk":1,"spe":1}]},
 {"id":"miraidon","name":"Miraidon","species":"Miraidon","hp":2,"description":"Future electric terrain-inspired special offense; Special Attack and Speed rise.","phases":[{"spa":1,"spd":1},{"spa":1,"spe":1}]},
 {"id":"terapagos","name":"Terapagos","species":"Terapagos","hp":3,"description":"Stellar-inspired raid endurance; builds defenses, then mixed offense without enabling Terastallization.","phases":[{"def":1,"spd":1},{"atk":1,"spa":1}]}
];
export const legendaryBosses=Object.freeze([...familyBosses,...fusionBosses].map(b=>({...b,hp:bossHP[b.id],name:b.id==='necrozma'?'Ultra Necrozma':b.name,description:b.description||'Dedicated fusion encounter.'})));
const familyIds=new Set(familyBosses.map(b=>b.id));
const bossIds=new Set(legendaryBosses.map(b=>b.id));
export const getLegendaryBoss=key=>legendaryBosses.find(b=>b.id===key);
export function legendaryOwner(p){
 const base=id(p?.family||p?.base||p?.set?.species||'');
 if(familyIds.has(base))return base;
 const species=id(p?.set?.species||p?.base||'');
 return familyBosses.find(b=>species===b.id||species.startsWith(b.id))?.id||null;
}
export const isLegendaryExclusive=p=>!!legendaryOwner(p);
export function legendaryForms(catalog,key){
 if(fusionBossIds.has(key))return {base:catalog.find(p=>!p.mega&&p.id===key),megas:[],alternates:[]};
 const forms=catalog.filter(p=>legendaryOwner(p)===key&&!fusionBossIds.has(p.id));
 const base=forms.find(p=>!p.mega&&p.id===key);
 return {base,megas:forms.filter(p=>p.mega).sort((a,b)=>a.id.localeCompare(b.id)),alternates:forms.filter(p=>!p.mega&&p.id!==key).sort((a,b)=>a.id.localeCompare(b.id))};
}
export const freshLegendary=()=>({version:1,records:{}});
const outcomes=['win','loss','draw','forfeit'],count=n=>Number.isSafeInteger(n)&&n>=0;
export function validLegendary(s){return !!s&&s.version===1&&s.records&&typeof s.records==='object'&&!Array.isArray(s.records)&&Object.entries(s.records).every(([k,v])=>bossIds.has(k)&&v&&outcomes.every(x=>count(v[x])));}
export function finishLegendary(s,key,outcome){
 if(!bossIds.has(key)||!outcomes.includes(outcome))return s||freshLegendary();
 const state=validLegendary(s)?s:freshLegendary(),r=state.records[key]||{win:0,loss:0,draw:0,forfeit:0};
 return {...state,records:{...state.records,[key]:{...r,[outcome]:r[outcome]+1}}};
}
export function legendaryEncounter(catalog,state,key,team,context){
 requireLegendaryGate(key,{...context,legendary:state});
 const b=getLegendaryBoss(key),f=legendaryForms(catalog,key);
 if(!b||!f.base)throw Error('This legendary encounter is not released.');
 const wins=state?.records?.[key]?.win||0;
 // Reward-form rematches begin only after the first base encounter.
 const origin=['dialga','palkia','giratina'].includes(key)&&wins>0?f.alternates.find(p=>p.id===key+'origin'):null;
 const preset=origin||(wins>0&&f.megas.length?f.megas[(wins-1)%f.megas.length]:f.base);
 return {legendary:key,trainer:{key:'legendary-'+key,name:b.name,role:'Legendary Boss',ace:b.species,party:[b.species],preferredMega:preset.mega?preset.id:'none'},format:'singles',difficulty:'hard',team,bossPreset:preset.id};
}
export function legendaryOpponentTeam(catalog,encounter){
 const p=catalog.find(x=>x.id===encounter.bossPreset&&(fusionBossIds.has(encounter.legendary)?x.id===encounter.legendary:legendaryOwner(x)===encounter.legendary&&!fusionBossIds.has(x.id)));
 if(!p)throw Error('Legendary boss preset unavailable.');
 return [{...p.set,moves:[...p.set.moves],evs:{...p.set.evs},level:100}];
}
// Separate reward keys are deterministic. A victory earns one dedicated
// form credit: base first, then Mega/Primal forms, then alternate starting
// forms (if any). No generic credit can ever acquire these forms.
export function legendaryRewardSources(state,catalog){
 if(!validLegendary(state)||!catalog)return [];
 const rows=[];
 for(const b of legendaryBosses){
  const wins=state.records[b.id]?.win||0;if(!wins)continue;
  const f=legendaryForms(catalog,b.id);if(!f.base)continue;
  // Zygarde's first victory grants both regular forms. Use a separate
  // deterministic source for 10% so previous base claims cannot consume it.
  rows.push({key:'pwt:legendary:'+b.id+':base',label:b.name+' · First victory',team:[f.base.id],mega:null,exclusive:[f.base.id],pokemon:1,megas:0});
  const ten=b.id==='zygarde'?f.alternates.find(p=>p.id==='zygarde10'):null;
  if(ten)rows.push({key:'pwt:legendary:zygarde:ten',label:'Zygarde · 10% Forme',team:[ten.id],mega:null,exclusive:[ten.id],pokemon:1,megas:0});
  const alternates=f.alternates.filter(p=>p!==ten);
  if(wins>1&&f.megas.length)rows.push({key:'pwt:legendary:'+b.id+':mega',label:b.name+' · Special form rewards',team:[],mega:null,exclusive:f.megas.map(p=>p.id),pokemon:0,megas:Math.min(wins-1,f.megas.length)});
  if(wins>1+f.megas.length&&alternates.length)rows.push({key:'pwt:legendary:'+b.id+':forms',label:b.name+' · Alternate forms',team:alternates.map(p=>p.id),mega:null,exclusive:alternates.map(p=>p.id),pokemon:Math.min(wins-1-f.megas.length,alternates.length),megas:0});
 }
 return rows;
}
// HP and phase changes are instance-local, never changes to Dex or presets.
export function installLegendaryBattle(battle,key){
 const boss=getLegendaryBoss(key);if(!boss)throw Error('Unknown legendary boss.');
 let mon=null,phase=0;
 battle.megaArenaBossSwitch=p=>{
  if(p.side.id!=='p2'||mon)return;
  mon=p;const old=p.maxhp;p.baseMaxhp=Math.floor(p.baseMaxhp*boss.hp);p.maxhp=Math.floor(old*boss.hp);p.hp=Math.min(p.maxhp,Math.floor(p.hp*boss.hp));
  battle.add('-heal',p,p.getHealth,'[silent]');battle.add('message',boss.name+' has empowered boss HP!');
 };
 battle.megaArenaBossTurn=()=>{
  if(!mon||mon.fainted||mon.hp<=0)return;
  const next=mon.hp*4<=mon.maxhp?2:mon.hp*2<=mon.maxhp?1:0;
  if(next<=phase)return;
  while(phase<next){
   phase++;
   const boosts=boss.phases?.[phase-1]??(key==='groudon'?{atk:1}:key==='kyogre'?{spa:1}:key==='rayquaza'?{spe:1,atk:1}:key==='eternatus'?{def:1,spd:1}:key==='zygarde'?phase===1?{def:1,spd:1}:{atk:1,spa:1}:key==='arceus'?{spe:1}:{atk:1,spa:1});
   if(key==='arceus'){const type=phase===1?'Ghost':'Fairy';if(mon.setType(type,true))battle.add('-start',mon,'typechange',type);}
   battle.boost(boosts,mon,mon);
   battle.add('message',boss.name+' enters phase '+(phase+1)+'!');
  }
 };
}

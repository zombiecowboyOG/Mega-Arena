import {id,regularUnlockId,occupiesMegaSlot,pickSpeciesFirst,bstAppearanceWeight} from './roster.js';
import {cresseliaSet} from './poliwrath-room.js';
const types=['Normal','Fire','Water','Electric','Grass','Ice','Fighting','Poison','Ground','Flying','Psychic','Bug','Rock','Ghost','Dragon','Dark','Steel','Fairy'];
const family=p=>p.family||id(p.base);
const copy=s=>({...s,moves:[...s.moves],evs:{...s.evs},...(s.ivs?{ivs:{...s.ivs}}:{})});
const resist=(dex,type,form)=>{try{if(!dex.getImmunity(type,form.types))return 0;return 2**dex.getEffectiveness(type,form.types);}catch{return 1;}};
const damageTypes=(dex,p)=>new Set(p.set.moves.map(m=>dex.moves.get(m)).filter(m=>m.category!=='Status').map(m=>m.type));
const moves=p=>p.set.moves.map(id);
const hazards=new Set(['stealthrock','spikes','toxicspikes','stickyweb']);
const removal=new Set(['rapidspin','defog','mortalspin','tidyup']);
const role=p=>p.role||'';
const physical=p=>['physical','bulkyPhysical'].includes(role(p));
const special=p=>['special','bulkySpecial'].includes(role(p));
const wall=p=>['physicalwall','specialwall','fastSupport'].includes(role(p));
const ability=p=>id(p.megaAbility||p.set.ability||'');
function defensiveFactor(dex,type,p){
 const a=ability(p),immune={levitate:'Ground',eartheater:'Ground',voltabsorb:'Electric',lightningrod:'Electric',motordrive:'Electric',waterabsorb:'Water',stormdrain:'Water',dryskin:'Water',flashfire:'Fire',wellbakedbody:'Fire',sapsipper:'Grass'};
 return immune[a]===type?0:resist(dex,type,p);
}
export function synergyScore(dex,team,candidate,format='singles') {
 const all=[...team,candidate];let score=0;
 for(const type of types){
  const weaknesses=team.filter(p=>defensiveFactor(dex,type,p)>1).length;
  const counters=team.filter(p=>defensiveFactor(dex,type,p)<1).length;
  const factor=defensiveFactor(dex,type,candidate);
  if(factor<1)score+=(weaknesses?6+2*weaknesses:0)/(1+counters)+(factor===0?1.5:0);
  if(factor>1)score-=Math.max(0,weaknesses-counters+1)*(factor>=4?5:2.7);
 }
 const coverage=new Set(team.flatMap(p=>[...damageTypes(dex,p)]));
 for(const type of damageTypes(dex,candidate))if(!coverage.has(type))score+=2;
 score+=candidate.types.filter(t=>!team.some(p=>p.types.includes(t))).length*2;
 if(physical(candidate)&&!team.some(physical))score+=12;
 if(special(candidate)&&!team.some(special))score+=12;
 if(wall(candidate)&&!team.some(wall))score+=10;
 if(moves(candidate).some(m=>hazards.has(m))&&!team.some(p=>moves(p).some(m=>hazards.has(m))))score+=format==='doubles'?1:9;
 if(moves(candidate).some(m=>removal.has(m))&&!team.some(p=>moves(p).some(m=>removal.has(m))))score+=format==='doubles'?2:10;
 if(format==='doubles'){
  const cm=moves(candidate),tm=team.flatMap(moves),setup=new Set(['quiverdance','dragondance','swordsdance','nastyplot','calmmind','shellsmash','bulkup','coil','bellydrum']);
  if(cm.some(m=>['ragepowder','followme'].includes(m))&&tm.some(m=>setup.has(m))&&!tm.some(m=>['ragepowder','followme'].includes(m)))score+=22;
  if(cm.includes('fakeout')&&!tm.includes('fakeout'))score+=13;
  const slow=team.filter(p=>dex.species.get(p.label).baseStats.spe<=70).length;
  if(cm.includes('tailwind')&&!tm.includes('tailwind')&&slow<team.length)score+=14;
  if(cm.includes('trickroom')&&!tm.includes('trickroom')&&slow===team.length)score+=18;
  if(cm.includes('protect'))score+=3;
  if(ability(candidate)==='intimidate'&&!team.some(p=>ability(p)==='intimidate'))score+=12;
  if(cm.includes('wideguard')&&!tm.includes('wideguard'))score+=7;
  if(cm.includes('helpinghand')&&team.some(p=>physical(p)||special(p)))score+=6;
 }
 const weather=new Set(all.map(ability));
 if(weather.has('drizzle')||weather.has('primordialsea')){if(['swiftswim','raindish','dryskin'].includes(ability(candidate)))score+=12;if(weather.has('drought')||weather.has('desolateland'))score-=18;}
 if(weather.has('drought')||weather.has('desolateland')){if(['chlorophyll','solarpower'].includes(ability(candidate)))score+=12;}
 if(weather.has('sandstream')&&['sandrush','sandforce','sandveil'].includes(ability(candidate)))score+=10;
 const s=dex.species.get(candidate.label).baseStats;
 if(s){const bst=Object.values(s).reduce((a,b)=>a+b,0);score+=Math.min(7,(bst-400)/35);if(s.spe>=100&&!team.some(p=>dex.species.get(p.label).baseStats.spe>=100))score+=6;}
 return score;
}
const regulars=(dex,catalog)=>catalog.filter(p=>!p.mega&&!occupiesMegaSlot(dex,p.set));
export function complementaryTeam(dex,catalog,megaId,size=6,rng=Math.random,format='singles'){
 const mega=catalog.find(p=>p.id===megaId&&p.mega);if(!mega)throw Error('Choose an available Mega.');
 if(!Number.isInteger(size)||size<1||size>6)throw Error('Team size must be 1–6.');
 const team=[mega],pool=regulars(dex,catalog);
 // Approved Gourgeist Super, Toucannon and Gumshoos Trick Room retests: reproduce the tested six-member lineup.
 if(format==='doubles'&&['gourgeistsupermega','toucannonmega','gumshoosmega','sandslashalolamega','mukalolamega','exeggutoralolamega','stunfiskgalarmega','slowbrogalarmega','avalugghisuimega','mudsdalemega','lurantismega','toxapexmega','bewearmega','orangurumega','komalamega','turtonatormega','dhelmisemega','guzzlordmega','necrozmamega','necrozmadawnwingsmega','stakatakamega','melmetalmega','greedentmega','appletunmega','grapploctmega','hatterenemega','pincurchinmega','cursolamega','runerigusmega','copperajahmega','arctozoltmega','glastriermega','ursalunamega','enamorustherianmega','ursalunabloodmoonmega'].includes(megaId)){
  const slow=(species,item,ability,nature,evs,moves,atk=31)=>({species,item,ability,nature,evs,moves,level:100,ivs:{hp:31,atk,def:31,spa:31,spd:31,spe:0}});
  return [copy(mega.set),cresseliaSet(),
   slow('Hariyama','Flame Orb','Guts','Brave',{hp:252,atk:252,spd:4},['Fake Out','Close Combat','Facade','Wide Guard']),
   slow('Torkoal','Charcoal',['turtonatormega','guzzlordmega','necrozmamega','necrozmadawnwingsmega','stakatakamega','melmetalmega','greedentmega','appletunmega','grapploctmega','hatterenemega','pincurchinmega','cursolamega','runerigusmega','copperajahmega','arctozoltmega','glastriermega','ursalunamega','enamorustherianmega','ursalunabloodmoonmega'].includes(megaId)?'White Smoke':'Drought','Quiet',{hp:252,spa:252,spd:4},['Eruption','Heat Wave','Earth Power','Protect'],0),
   slow('Rhyperior','Weakness Policy','Solid Rock','Brave',{hp:252,atk:252,spd:4},['Rock Slide','High Horsepower','Ice Punch','Protect']),
   slow('Amoonguss','Rocky Helmet','Regenerator','Sassy',{hp:252,spd:252,def:4},['Rage Powder','Spore','Pollen Puff','Protect'],0)].slice(0,size);
 }
 if(format==='doubles'&&megaId==='butterfreemega'&&size>=2){const p=pool.find(p=>p.id==='amoonguss');if(p)team.push({...p,set:{...p.set,ability:'Regenerator',item:'Rocky Helmet',nature:'Calm',evs:{hp:252,spd:252,def:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:31},moves:['Rage Powder','Spore','Pollen Puff','Protect'],level:100}});}
 // Approved Bellossom Dancer partnership; keep other Volcarona presets unchanged.
 if(format==='doubles'&&megaId==='bellossommega'&&size>=2){
  const p=pool.find(p=>p.id==='volcarona');
  if(p)team.push({...p,role:'special',set:{species:'Volcarona',ability:'Flame Body',item:'Heavy-Duty Boots',nature:'Timid',evs:{spa:252,spe:252,spd:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:31},moves:['Quiver Dance','Fiery Dance','Rage Powder','Protect'],level:100}});
 }
 // Approved Steelix Sand Force partnership.
 if(format==='doubles'&&megaId==='steelixmega'&&size>=2){
  const p=pool.find(p=>p.id==='tyranitar');
  if(p)team.push({...p,role:'bulkyPhysical',set:{species:'Tyranitar',item:'Sitrus Berry',ability:'Sand Stream',nature:'Careful',evs:{hp:252,atk:252,spd:4},ivs:{hp:31,atk:31,def:31,spa:31,spd:31,spe:31},moves:['Rock Slide','Crunch','Ice Punch','Protect'],level:100}});
 }
 // Approved Camerupt Storm Drain partnership.
 if(format==='doubles'&&megaId==='cameruptmega'&&size>=2){
  const p=pool.find(p=>p.id==='gastrodon');
  if(p)team.push({...p,role:'physicalwall',set:{species:'Gastrodon',item:'Leftovers',ability:'Storm Drain',nature:'Relaxed',evs:{hp:252,def:252,spd:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:0},moves:['Earth Power','Ice Beam','Recover','Protect'],level:100}});
 }
 // Approved Dragalge Trick Room partnership.
 if(format==='doubles'&&megaId==='dragalgemega'&&size>=2){
  const p=pool.find(p=>p.id==='cresselia');
  if(p)team.push({...p,role:'physicalwall',set:cresseliaSet()});
 }
 // Approved Singles partnership: a slow defensive pivot for Mega Raticate.
 if(format==='singles'&&megaId==='raticatemega'&&size>=2){
  const p=pool.find(p=>p.id==='corviknight');
  if(p)team.push({...p,role:'physicalwall',set:{...p.set,ability:'Pressure',item:'Leftovers',nature:'Impish',evs:{hp:252,def:252,spd:4},ivs:{hp:31,atk:31,def:31,spa:31,spd:31,spe:0},moves:['Roost','U-turn','Defog','Body Press'],level:100}});
 }
 while(team.length<size){
  const ranked=pool.filter(p=>!team.some(x=>family(x)===family(p))).map(p=>({p,score:synergyScore(dex,team,p,format)})).sort((a,b)=>b.score-a.score);
  if(!ranked.length)throw Error('Not enough eligible teammates.');
  const bestByFamily=new Map();for(const x of ranked)if(!bestByFamily.has(family(x.p)))bestByFamily.set(family(x.p),x.p);
  const shortlist=[...bestByFamily.values()].slice(0,8);team.push(pickSpeciesFirst(shortlist,rng));
 }
 // Approved Stoutland snow partnership: preserve the tested replacement and format-specific moves.
 if(megaId==='stoutlandmega'&&size>=2){
  const partner=pool.find(p=>p.id==='ninetalesalola');
  if(partner){
   const existing=team.findIndex((p,i)=>i>0&&family(p)===family(partner));
   team.splice(existing<0?1:existing,1);
   team.splice(1,0,{...partner,set:{species:'Ninetales-Alola',ability:'Snow Warning',item:'Light Clay',nature:'Timid',evs:{hp:252,spe:252,spd:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:31},moves:['Blizzard','Moonblast','Aurora Veil',format==='doubles'?'Protect':'Encore'],level:100}});
  }
 }
 // The Ariados retest replaced one existing partner after building each team.
 if(format==='doubles'&&megaId==='ariadosmega'&&size>=2){
  const partner=pool.find(p=>p.id==='cresselia');
  if(partner){
   const existing=team.findIndex(p=>family(p)===family(partner));
   team[existing<0?1:existing]={...partner,set:cresseliaSet()};
  }
 }
 // Approved Masquerain setup partnership: replicate the tested replacement
 // of one existing teammate, preserving the rest of the generated lineup.
 if(format==='doubles'&&['masquerainmega','swoobatmega','lilliganthisuimega'].includes(megaId)&&size>=2){
  const partner=pool.find(p=>p.id==='amoonguss');
  if(partner){
   const existing=team.findIndex((p,i)=>i>0&&family(p)===family(partner));
   team.splice(existing<0?1:existing,1);
   team.splice(1,0,{...partner,set:{species:'Amoonguss',ability:'Regenerator',item:'Rocky Helmet',nature:'Calm',evs:{hp:252,spd:252,def:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:31},moves:['Rage Powder','Spore','Pollen Puff','Protect'],level:100}});
  }
 }
 // Approved support Megas: use the tested offensive partner in generated doubles teams only.
 if(format==='doubles'&&['pluslemega','minunmega','volbeatmega','ribombeemega','tsareenamega','pyukumukumega','eldegossmega'].includes(megaId)&&size>=2){
  const partner=pool.find(p=>p.id==='garchomp');
  if(partner){
   const existing=team.findIndex((p,i)=>i>0&&family(p)===family(partner));
   team.splice(existing<0?1:existing,1);
   team.splice(1,0,{...partner,set:{species:'Garchomp',ability:'Rough Skin',item:'Life Orb',nature:'Jolly',evs:{atk:252,spe:252,hp:4},ivs:{hp:31,atk:31,def:31,spa:31,spd:31,spe:31},moves:['Dragon Claw','Stomping Tantrum','Rock Slide','Protect'],level:100}});
  }
 }
 // Coalossal's resisted Lava Plume partner can activate Steam Engine without a fourfold Water hit.
 if(format==='doubles'&&megaId==='coalossalmega'&&size>=2){
  const partner=pool.find(p=>p.id==='heatran');
  if(partner){
   const existing=team.findIndex((p,i)=>i>0&&family(p)===family(partner));
   team.splice(existing<0?1:existing,1);
   team.splice(1,0,{...partner,set:{species:'Heatran',item:'Shuca Berry',ability:'Flash Fire',nature:'Timid',evs:{hp:252,spe:252,spd:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:31},moves:['Lava Plume','Flash Cannon','Earth Power','Protect'],level:100}});
  }
 }
 // Native Galar rain offensive partnerships.
 if(format==='doubles'&&['cramorantmega','barraskewdamega'].includes(megaId)&&size>=2){
  const partner=pool.find(p=>p.id==='pelipper');
  if(partner){
   const existing=team.findIndex((p,i)=>i>0&&family(p)===family(partner));
   team.splice(existing<0?1:existing,1);
   team.splice(1,0,{...partner,set:{species:'Pelipper',item:'Damp Rock',ability:'Drizzle',nature:'Bold',evs:{hp:252,def:252,spd:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:31},moves:['Hurricane','Weather Ball','Tailwind','Protect'],level:100}});
  }
 }
 // Toxtricity's first partner is immune to allied Boomburst.
 if(format==='doubles'&&megaId==='toxtricitymega'&&size>=2){
  const partner=pool.find(p=>p.id==='dragapult');
  if(partner){
   const existing=team.findIndex((p,i)=>i>0&&family(p)===family(partner));
   team.splice(existing<0?1:existing,1);
   team.splice(1,0,{...partner,set:{species:'Dragapult',item:'Life Orb',ability:'Infiltrator',nature:'Timid',evs:{spa:252,spe:252,spd:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:31},moves:['Draco Meteor','Shadow Ball','Flamethrower','Protect'],level:100}});
  }
 }
 // Native Galar role-specific partners.
 if(format==='doubles'&&['polteageistmega','alcremiemega'].includes(megaId)&&size>=2){
  const tea=megaId==='polteageistmega',partner=pool.find(p=>p.id===(tea?'pelipper':'garchomp'));
  if(partner){
   const existing=team.findIndex((p,i)=>i>0&&family(p)===family(partner));
   team.splice(existing<0?1:existing,1);
   team.splice(1,0,{...partner,set:tea?{species:'Pelipper',item:'Damp Rock',ability:'Drizzle',nature:'Bold',evs:{hp:252,def:252,spd:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:31},moves:['Surf','Hurricane','Tailwind','Protect'],level:100}:{species:'Garchomp',item:'Life Orb',ability:'Rough Skin',nature:'Jolly',evs:{atk:252,spe:252,hp:4},ivs:{hp:31,atk:31,def:31,spa:31,spd:31,spe:31},moves:['Dragon Claw','Stomping Tantrum','Rock Slide','Protect'],level:100}});
  }
 }
 // Native Galar form and support partnerships.
 if(format==='doubles'&&['eiscuemega','frosmothmega','indeedeefmega','indeedeemega'].includes(megaId)&&size>=2){
  const snow=['eiscuemega','frosmothmega'].includes(megaId),partner=pool.find(p=>p.id===(snow?'abomasnow':'armarouge'));
  if(partner){
   const existing=team.findIndex((p,i)=>i>0&&family(p)===family(partner));
   team.splice(existing<0?1:existing,1);
   team.splice(1,0,{...partner,set:snow?{species:'Abomasnow',item:'Icy Rock',ability:'Snow Warning',nature:'Modest',evs:{hp:252,spa:252,spd:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:31},moves:['Blizzard','Energy Ball','Snowscape','Protect'],level:100}:{species:'Armarouge',item:'Life Orb',ability:'Flash Fire',nature:'Modest',evs:{hp:252,spa:252,spd:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:31},moves:['Expanding Force','Armor Cannon','Energy Ball','Protect'],level:100}});
  }
 }
 // Approved Hisuian Typhlosion Tailwind partnership.
 if(format==='doubles'&&['typhlosionhisuimega','emolgamega','blacephalonmega','corviknightmega','flapplemega','centiskorchmega','stonjournermega','sirfetchdmega','dracozoltmega','dracovishmega'].includes(megaId)&&size>=2){
  const partner=pool.find(p=>p.id==='whimsicott');
  if(partner){
   const existing=team.findIndex((p,i)=>i>0&&family(p)===family(partner));
   team.splice(existing<0?1:existing,1);
   team.splice(1,0,{...partner,set:{species:'Whimsicott',item:'Focus Sash',ability:'Prankster',nature:'Timid',evs:{hp:252,spe:252,spd:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:31},moves:['Tailwind','Moonblast','Encore','Protect'],level:100}});
  }
 }
 // Approved Oricorio dance partnerships, replacing a generated teammate.
 if(format==='doubles'&&['oricoriopompommega','oricoriopaumega','oricoriosensumega'].includes(megaId)&&size>=2){
  const partner=pool.find(p=>p.id==='volcarona');
  if(partner){
   const existing=team.findIndex((p,i)=>i>0&&family(p)===family(partner));
   team.splice(existing<0?1:existing,1);
   team.splice(1,0,{...partner,set:{species:'Volcarona',ability:'Flame Body',item:'Heavy-Duty Boots',nature:'Timid',evs:{spa:252,spe:252,spd:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:31},moves:['Quiver Dance','Fiery Dance','Rage Powder','Protect'],level:100}});
  }
 }
 // Apply approved replacements after the original generated lineup is built, exactly as matched retest.
 const galar5Partners={"stonjournermega:singles":{"species":"Tyranitar","item":"Smooth Rock","ability":"Sand Stream","nature":"Careful","evs":{"hp":252,"spd":252,"atk":4},"moves":["Rock Slide","Crunch","Ice Punch","Stealth Rock"],"level":100,"ivs":{"hp":31,"atk":31,"def":31,"spa":31,"spd":31,"spe":31}},"stonjournermega:doubles":{"species":"Tyranitar","item":"Smooth Rock","ability":"Sand Stream","nature":"Careful","evs":{"hp":252,"spd":252,"atk":4},"moves":["Rock Slide","Crunch","Ice Punch","Protect"],"level":100,"ivs":{"hp":31,"atk":31,"def":31,"spa":31,"spd":31,"spe":31}},"indeedeefmega:doubles":{"species":"Garchomp","item":"Life Orb","ability":"Rough Skin","nature":"Adamant","evs":{"hp":252,"atk":252,"spd":4},"moves":["Dragon Claw","Stomping Tantrum","Rock Slide","Protect"],"level":100,"ivs":{"hp":31,"atk":31,"def":31,"spa":31,"spd":31,"spe":31}}};
 const approvedPartner=galar5Partners[megaId+':'+format];
 if(approvedPartner&&size>=2){
  const partner=pool.find(p=>p.id===id(approvedPartner.species));
  if(partner){const existing=team.findIndex((p,i)=>i>0&&family(p)===family(partner));team.splice(existing<0?1:existing,1);team.splice(1,0,{...partner,set:copy(approvedPartner)});}
 }
 // Native Galar regional evolutions: dedicated steel and dance partners.
 if(format==='doubles'&&['perrserkermega','mrrimemega'].includes(megaId)&&size>=2){
  const steel=megaId==='perrserkermega',partner=pool.find(p=>p.id===(steel?'metagross':'volcarona'));
  if(partner){
   const existing=team.findIndex((p,i)=>i>0&&family(p)===family(partner));team.splice(existing<0?1:existing,1);
   team.splice(1,0,{...partner,set:steel?{species:'Metagross',item:'Assault Vest',ability:'Clear Body',nature:'Adamant',evs:{hp:252,atk:252,spd:4},ivs:{hp:31,atk:31,def:31,spa:31,spd:31,spe:31},moves:['Meteor Mash','Bullet Punch','Stomping Tantrum','Ice Punch'],level:100}:{species:'Volcarona',item:'Heavy-Duty Boots',ability:'Flame Body',nature:'Timid',evs:{spa:252,spe:252,spd:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:31},moves:['Quiver Dance','Fiery Dance','Rage Powder','Protect'],level:100}});
  }
 }
 // Arctovish retains Slush Rush after Mega Evolution; snow and Aurora Veil support both formats.
 if(megaId==='arctovishmega'&&size>=2){
  const partner=pool.find(p=>p.id==='ninetalesalola');
  if(partner){const existing=team.findIndex((p,i)=>i>0&&family(p)===family(partner));team.splice(existing<0?1:existing,1);team.splice(1,0,{...partner,set:{species:'Ninetales-Alola',ability:'Snow Warning',item:'Light Clay',nature:'Timid',evs:{hp:252,spe:252,spd:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:31},moves:['Blizzard','Moonblast','Aurora Veil',format==='doubles'?'Protect':'Encore'],level:100}});}
 }
 // Dedicated Singles Trick Room pivot for the slowest fossils and Copperajah.
 if(format==='singles'&&['copperajahmega','arctozoltmega'].includes(megaId)&&size>=2){
  const partner=pool.find(p=>p.id==='cresselia');
  if(partner){const existing=team.findIndex((p,i)=>i>0&&family(p)===family(partner));team.splice(existing<0?1:existing,1);team.splice(1,0,{...partner,set:{species:'Cresselia',ability:'Levitate',item:'Mental Herb',nature:'Relaxed',evs:{hp:252,def:252,spd:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:0},moves:['Trick Room','Psychic','Moonlight','Lunar Dance'],level:100}});}
 }
 return team.map(p=>copy(p.set));
}
export const draftMegas=(catalog,picks)=>picks.flatMap((p,index)=>catalog.filter(m=>m.mega&&regularUnlockId(m.set.species)===regularUnlockId(p.set.species)).map(m=>({key:index+':'+m.id,index,preset:m})));
export function draftOptions(dex,catalog,picks=[],rng=Math.random,{preferredMega,restricted=false}={}){
 if(picks.length>=6)return [];
 let pool=regulars(dex,catalog).filter(p=>!picks.some(x=>family(x)===family(p)));
 const selected=draftMegas(catalog,picks);
 if(restricted&&!selected.length){const compatible=new Set(pool.filter(p=>draftMegas(catalog,[p]).length).map(family));if(compatible.size===1)pool=pool.filter(p=>!compatible.has(family(p))||draftMegas(catalog,[p]).length);}
 // Preserve the original guarantee that every final choice can complete
 // a legal one-Mega team if the first five picks have no Mega.
 if(picks.length===5&&!selected.length)pool=pool.filter(p=>draftMegas(catalog,[p]).length);
 // Nuzlocke only: when no existing pick can earn a new crest, prefer
 // eligible species with at least one unearned Mega form for all three slots.
 const prioritize=picks.length===5&&typeof preferredMega==='function'&&!selected.some(x=>preferredMega(x.preset));
 const out=[];
 for(let i=0;i<3&&pool.length;i++){
  const preferred=prioritize?pool.filter(p=>draftMegas(catalog,[p]).some(x=>preferredMega(x.preset))):[];
  const p=pickSpeciesFirst(preferred.length?preferred:pool,rng,bstAppearanceWeight);out.push(p);
  pool=pool.filter(q=>family(q)!==family(p));
 }
 return out;
}
export function finishDraft(catalog,picks,key){
 if(picks.length!==6)throw Error('Choose all six Pokémon first.');
 const selected=draftMegas(catalog,picks).find(x=>x.key===key);
 if(!selected)throw Error('Choose the team’s Mega Evolution.');
 return picks.map((p,i)=>copy(i===selected.index?selected.preset.set:p.set));
}

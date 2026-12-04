// Role-specific options sampled from Pokémon Showdown Random Battles by pkmn/randbats.
// Arena selects a compatible combination and retains level 100 and competitive EVs.
import gen9 from './randbats-gen9.js';
import doubles9 from './randbats-doubles.js';
import gen8 from './randbats-gen8.js';
import gen7 from './randbats-gen7.js';
import {id,isOtherGimmickItem,isMegaEquivalentItem,isOtherGimmickMove} from './roster.js';
import {doublesRoleBonus} from './doubles-role-score.js';
const sources=[[9,gen9],[8,gen8],[7,gen7]];
const sleep=new Set(['spore','sleeppowder','hypnosis','sing','lovelykiss','darkvoid','yawn','grasswhistle']);
const physicalSetup=new Set(['swordsdance','dragondance','bulkup','coil','bellydrum','howl','shiftgear','victorydance','curse']);
const specialSetup=new Set(['calmmind','nastyplot','quiverdance','tailglow','geomancy','takeheart']);
const setup=new Set([...physicalSetup,...specialSetup,'shellsmash','workup','growth','agility','rockpolish','autotomize','irondefense','amnesia','acidarmor','focusenergy','filletaway','tidyup','no retreat'.replace(' ','')]);
const recovery=new Set(['recover','roost','softboiled','slackoff','shoreup','strengthsap','milkdrink','synthesis','moonlight','morningsun','healorder','wish','rest']);
const utility=new Set(['stealthrock','spikes','toxicspikes','stickyweb','rapidspin','defog','mortalspin','taunt','encore','thunderwave','willowisp','toxic','haze','leechseed','knockoff','uturn','voltswitch','flipturn','partingshot','protect','substitute','trick','switcheroo','reflect','lightscreen','auroraveil']);
const forbidden=new Set(['terablast','struggle','celebrate','holdhands','happyhour','splash','snowscapeplaceholder','metronome','assist','copycat','bestow','mimic','mirrormove','sketch','conversion2','revivalblessing']);
const choiceItems=new Set(['choiceband','choicespecs','choicescarf']);
const hpId=n=>id(n).startsWith('hiddenpower')?'hiddenpower':id(n);
const abilityNames=base=>Object.values(base.abilities||{}).filter(Boolean);
const hasAny=(ids,set)=>ids.some(m=>set.has(m));
const attack=m=>m.category==='Physical'||m.category==='Special';
export function coherentMoves(dex,moves,ability='',item='',types=[]){
 const ms=moves.map(m=>typeof m==='string'?dex.moves.get(m):m),ids=ms.map(m=>m.id),a=id(ability),held=id(item),has=m=>ids.includes(m);
 if(ids.some(m=>forbidden.has(m)))return false;
 if(new Set(ids.map(hpId)).size!==ids.length)return false;
 if(hasAny(ids,new Set(['dreameater','nightmare']))&&!hasAny(ids,sleep))return false;
 if((has('sleeptalk')||has('snore'))&&!has('rest')&&a!=='comatose')return false;
 if((has('spitup')||has('swallow'))&&!has('stockpile'))return false;
 if(has('recycle')&&!/berry$/.test(held))return false;
 if(has('belch')&&!/berry$/.test(held))return false;
 if(has('naturalgift')&&!/berry$/.test(held))return false;
 if(has('fling')&&!held)return false;
 if(has('focuspunch')&&!has('substitute')&&a!=='innerfocus')return false;
 if(has('lastresort')&&ids.length>2)return false;
 if(has('storedpower')&&!hasAny(ids,setup)&&!['moody','speedboost','simple'].includes(a))return false;
 if(has('powertrip')&&!hasAny(ids,setup)&&!['moody','speedboost','simple'].includes(a))return false;
 if(has('auroraveil')&&!['snowwarning'].includes(a)&&!has('snowscape')&&!has('hail'))return false;
 if((has('solarbeam')||has('solarblade'))&&!['drought','desolateland','megasol'].includes(a)&&!has('sunnyday')&&held!=='powerherb')return false;
 if((has('weatherball'))&&!['drought','desolateland','drizzle','primordialsea','sandstream','snowwarning','megasol'].includes(a)&&!['sunnyday','raindance','sandstorm','hail','snowscape'].some(has))return false;
 if(held==='assaultvest'&&ms.some(m=>!attack(m)))return false;
 if(choiceItems.has(held)&&ms.some(m=>!attack(m)&&!['trick','switcheroo','healingwish','lunardance','memento'].includes(m.id)))return false;
 if(held==='choiceband'&&ms.filter(m=>m.category==='Special').length>1)return false;
 if(held==='choicespecs'&&ms.filter(m=>m.category==='Physical'&&!['uturn','flipturn','knockoff','rapidspin'].includes(m.id)).length>1)return false;
 if(held==='lightclay'&&!['reflect','lightscreen','auroraveil'].some(has))return false;
 if(held==='chestoberry'&&!has('rest'))return false;
 if(held==='flameorb'&&!['guts','flareboost','magicguard','quickfeet','marvelscale'].includes(a)&&!has('trick')&&!has('switcheroo'))return false;
 if(held==='toxicorb'&&!['guts','poisonheal','toxicboost','magicguard','quickfeet'].includes(a)&&!has('trick')&&!has('switcheroo'))return false;
 if(hasAny(ids,physicalSetup)&&!ms.some(m=>m.category==='Physical')&&!types.includes('Ghost'))return false;
 if(hasAny(ids,specialSetup)&&!ms.some(m=>m.category==='Special')&&!has('storedpower')&&!has('bodypress'))return false;
 if((has('irondefense')||has('acidarmor'))&&!has('bodypress')&&!has('storedpower')&&!has('powertrip')&&!hasAny(ids,recovery))return false;
 if(has('rest')&&!has('sleeptalk')&&!has('snore')&&!['chestoberry','lumberry'].includes(held)&&!['naturalcure','hydration','shedskin','earlybird'].includes(a))return false;
 return true;
}
function sourceRows(base,form,mega,doubles=false){
 if(doubles){const rows=doubles9[form.id]||doubles9[base.id];return rows?[{gen:9,rows,source:mega?'Gen 9 Doubles Randbats (Mega adaptation)':'Gen 9 Doubles Randbats',adapted:mega}]:[];}
 const exact=[];
 for(const [gen,data] of sources){
  if(data[form.id])exact.push({gen,rows:data[form.id],source:'Gen '+gen+' Randbats',adapted:false});
  if(!mega&&data[form.id+'gmax'])exact.push({gen,rows:data[form.id+'gmax'],source:'Gen '+gen+' Randbats (regular-form adaptation)',adapted:true});
 }
 if(!mega&&form.baseSpecies&&id(form.baseSpecies)!==form.id)for(const [gen,data] of sources){if(data[id(form.baseSpecies)])exact.push({gen,rows:data[id(form.baseSpecies)],source:'Gen '+gen+' Randbats (related-form adaptation)',adapted:true});}
 if(mega)for(const [gen,data] of sources){const rows=data[base.id]||data[id(base.baseSpecies)];if(rows)exact.push({gen,rows,source:'Gen '+gen+' Randbats (Mega adaptation)',adapted:true});}
 return exact;
}
function combos(xs,n,visit,start=0,picked=[]){
 if(picked.length===n){visit(picked);return;}
 for(let i=start;i<=xs.length-(n-picked.length);i++)combos(xs,n,visit,i+1,[...picked,xs[i]]);
}
const primary=(form,ability)=>['Huge Power','Pure Power'].includes(ability)?'Physical':form.baseStats.atk>=form.baseStats.spa?'Physical':'Special';
function score(ms,form,role,ability,item,preferred){
 const a=id(ability),held=id(item),ids=ms.map(m=>m.id),attacks=ms.filter(attack),status=ms.filter(m=>!attack(m)),category=primary(form,ability);
 const effectiveType=m=>m.type==='Normal'&&['aerilate','pixilate','refrigerate','galvanize'].includes(a)?{aerilate:'Flying',pixilate:'Fairy',refrigerate:'Ice',galvanize:'Electric'}[a]:m.type;
 let value=0;const coverage=new Set();
 for(const m of attacks){
  const type=effectiveType(m),stab=form.types.includes(type),power=m.basePower||75;
  const mixed=category!==m.category&&Math.max(form.baseStats.atk,form.baseStats.spa)>1.25*Math.min(form.baseStats.atk,form.baseStats.spa);
  const specialPower=['bodypress','foulplay','seismictoss','nightshade','counter','mirrorcoat','metalburst','finalgambit'].includes(m.id);
  let v=Math.min(power,130)/10*(m.accuracy===true?1:(m.accuracy||100)/100)+(stab?9:0)+(coverage.has(type)?-7:5);
  if(mixed&&!specialPower)v-=7;
  if(m.priority>0)v+=3;
  if(m.flags?.charge&&!['solarbeam','solarblade'].includes(m.id)&&held!=='powerherb')v-=10;
  if(m.recoil&&a!=='rockhead')v-=2;
  if(utility.has(m.id))v+=3;
  if(a==='technician'&&m.basePower<=60||a==='strongjaw'&&m.flags?.bite||a==='toughclaws'&&m.flags?.contact||a==='sharpness'&&m.flags?.slicing)v+=5;
  if(m.multihit&&a==='skilllink')v+=12;
  if(m.ohko)v-=20;
  if(['fakeout','firstimpression','suckerpunch'].includes(m.id)&&attacks.length===1)v-=12;
  value+=v;coverage.add(type);
 }
 for(const m of status){
  if(setup.has(m.id))value+=/setup|sweeper/i.test(role)?22:12;
  else if(recovery.has(m.id))value+=/bulky|stall/i.test(role)?21:12;
  else if(sleep.has(m.id)||utility.has(m.id))value+=/support|stall/i.test(role)?16:9;
  else value+=7;
 }
 if(/setup|sweeper/i.test(role)&&!hasAny(ids,setup))value-=24;
 if(/support|stall/i.test(role)&&status.length===0)value-=15;
 if(/attacker|wallbreaker|sweeper/i.test(role)&&attacks.length<2)value-=16;
 if(/stall/i.test(role)&&hasAny(ids,recovery))value+=8;
 if(ms.filter(m=>setup.has(m.id)).length>1&&!ids.includes('irondefense')&&!ids.includes('bodypress'))value-=12;
 if(attacks.length&&form.types.every(t=>!coverage.has(t)))value-=18;
 if(!attacks.length&&!ids.some(m=>['transform','destinybond','counter','mirrorcoat','toxic','spore','stealthrock','spikes','stickyweb','batonpass'].includes(m)))value-=40;
 if(ids.includes('rest')&&ids.includes('sleeptalk'))value+=15;
 if(ids.includes('wish')&&ids.includes('protect'))value+=10;
 if(ids.includes('dreameater')&&hasAny(ids,sleep))value+=2;
 if(held==='whiteherb'&&ids.includes('shellsmash'))value+=9;
 if(held==='lightclay'&&(ids.includes('reflect')&&ids.includes('lightscreen')||ids.includes('auroraveil')))value+=9;
 if(held==='choiceband'||held==='choicespecs')value+=status.length===0?3:-2;
 if(preferred)value+=ids.filter(m=>preferred.has(m)).length*2;
 return value;
}
function roleFor(form,role,ms,ability){
 const physical=ms.filter(m=>m.category==='Physical'&&!['uturn','flipturn','rapidspin'].includes(m.id)).length,special=ms.filter(m=>m.category==='Special').length;
 const category=physical>special?'Physical':special>physical?'Special':primary(form,ability);
 const s=form.baseStats,bulky=/bulky|stall|av pivot/i.test(role)||s.spe<60;
 if(/support|stall/i.test(role)&&ms.filter(m=>!attack(m)).length>=2){
  if(/fast/i.test(role)&&s.spe>=75)return 'fastSupport';
  return s.def>=s.spd?'physicalwall':'specialwall';
 }
 return category==='Physical'?(bulky?'bulkyPhysical':'physical'):(bulky?'bulkySpecial':'special');
}
export function randbatsBuild(dex,base,form,pool,{stone='',mega=false,preferred=[],doubles=false,roleAware=false}={}){
 const available=abilityNames(base),preferredIds=new Set(preferred.map(id));
 const legal=name=>{const m=dex.moves.get(name);return m.exists&&pool.has(hpId(name))&&!isOtherGimmickMove(m)&&(!m.isNonstandard||['Past','Unobtainable'].includes(m.isNonstandard))&&!forbidden.has(m.id);};
 for(const source of sourceRows(base,form,mega,doubles)){
  let best=null;
  for(const [role,names,abilities,items] of source.rows){
   if(/tera blast|z-move/i.test(role))continue;
   const legalAbilities=abilities.filter(a=>available.some(x=>id(x)===id(a)));
   const preAbility=legalAbilities.map(a=>available.find(x=>id(x)===id(a)))[0]||available[0];
   if(!preAbility)continue;
   const effective=mega?form.abilities[0]:preAbility;
   let usable=names.filter(legal);
   if(source.adapted&&mega)usable=[...usable,...preferred.filter(legal)];
   if(form.requiredMove&&mega&&legal(form.requiredMove))usable.push(form.requiredMove);
   const poolMoves=[...new Map(usable.map(n=>[id(n),dex.moves.get(n)])).values()].slice(0,22);
   if(!poolMoves.length)continue;
   const forced=stone||base.requiredItem||base.requiredItems?.[0];
   let held=forced?[forced]:items.filter(n=>{const it=dex.items.get(n);return it.exists&&!isOtherGimmickItem(it)&&!isMegaEquivalentItem(it)&&(!it.isNonstandard||['Past','Unobtainable'].includes(it.isNonstandard));});
   if(!held.length)held=['Leftovers','Life Orb'];
   if(mega&&!stone)held=['Life Orb'];
   // If a source has only fewer than four usable moves, defer to other gens unless
   // the species is inherently restricted (e.g. Ditto or Unown).
   const restricted=['ditto','unown','cosmog','cosmoem','magikarp','beldum','wynaut','wobbuffet'].includes(base.id);
   if(poolMoves.length<4&&!restricted)continue;
   for(const item of held){
    combos(poolMoves,Math.min(4,poolMoves.length),ms=>{
     if(mega&&form.requiredMove&&!ms.some(m=>id(m.name)===id(form.requiredMove)))return;
     if(!coherentMoves(dex,ms,effective,item,form.types))return;
     const value=score(ms,form,role,effective,item,preferredIds)+(doubles?ms.reduce((sum,m)=>sum+(['protect','detect','fakeout','followme','ragepowder','tailwind','helpinghand','wideguard','trickroom','icywind','electroweb','snarl'].includes(m.id)?12:0)+(['allAdjacentFoes','allAdjacent'].includes(m.target)&&attack(m)?5:0),0):0);
     const reviewed=value+(doubles&&roleAware?doublesRoleBonus(ms,form,role,effective,item):0);
     if(!best||reviewed>best.value)best={value:reviewed,moves:ms.map(m=>m.name),ability:preAbility,item,role:roleFor(form,role,ms,effective),source:source.source,sourceRole:role,adapted:source.adapted};
    });
   }
  }
  if(best)return best;
 }
 return null;
}

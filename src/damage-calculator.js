// Advisory, deterministic estimate using only the public battle snapshot and
// the player's own request. Never reads the battle stream or RNG.
import {id} from './roster.js';
import {spearheadMoves,tripleThreatEligible} from './abilities.js';
const stage=n=>n>=0?(2+Math.min(6,n))/2:2/(2-Math.max(-6,n));
const mod=(n,m)=>Math.max(1,Math.floor(n*m));
const has=(list,k)=>list.includes(k);
const round=(n,m)=>Math.max(1,Math.floor(n*m+0.499999));
const weatherIs=(w,...v)=>v.includes(w);
const grounded=p=>!p.types.includes('Flying')&&id(p.ability)!=='levitate'&&id(p.item)!=='airballoon'&&!p.effects?.magnetrise&&!p.effects?.telekinesis;
const immunityAbilities={ground:['levitate','eartheater'],electric:['voltabsorb','lightningrod','motordrive'],water:['waterabsorb','stormdrain','dryskin'],fire:['flashfire','wellbakedbody'],grass:['sapsipper']};
const breakableAttackers=['moldbreaker','teravolt','turboblaze'];
const typeItems={charcoal:'Fire',mysticwater:'Water',magnet:'Electric',miracleseed:'Grass',nevermeltice:'Ice',blackbelt:'Fighting',poisonbarb:'Poison',softsand:'Ground',sharpbeak:'Flying',twistedspoon:'Psychic',silverpowder:'Bug',hardstone:'Rock',spelltag:'Ghost',dragonfang:'Dragon',blackglasses:'Dark',metalcoat:'Steel',silkscarf:'Normal',pixieplate:'Fairy'};
const physicalDefenseMoves=['psyshock','psystrike','secretsword'];
const unsupportedMoves=['beatup','foulplay','bodypress','storedpower','powertrip','electroball','gyroball','lowkick','grassknot','heavyslam','heatcrash','flail','reversal','eruption','waterspout','dragonenergy','crushgrip','wringout','ragefist','lastrespects','trumpcard','return','frustration','present','magnitude','weatherball','terrainpulse','naturalgift','fling','synchronoise','flyingpress','shellsidearm','terablast','populationbomb','tripleaxel','triplekick','pursuit','future sight','futuresight','doomdesire','assurance','payback','revenge','avalanche','brine','hex','venoshock','acrobatics','facade','knockoff','fishiousrend','boltbeak','stompingtantrum','lashout','expandingforce','risingvoltage','mistyexplosion','thunderclap','suckerpunch','counter','mirrorcoat','metalburst','comeuppance','endeavor','superfang','ruination','naturesmadness','finalgambit','bide'];
const unsupportedAbilities=['facsimile','imposter','illusion','protean','libero','normalize','pixilate','aerilate','refrigerate','galvanize','liquidvoice','sandforce','toughclaws','supremeoverlord','stakeout','analytic','sheerforce','technician','rivalry','download','waterbubble','neuroforce','punkrock','steelworker','steelyspirit','dragonsmaw','transistor','rockypayload','sharpness','toxicboost','flareboost','gorillatactics','hustle','defeatist','slowstart','flowergift','battery','powerspot','friendguard','aurabreak','darkaura','fairyaura','swordofruin','tabletsofruin','beadsofruin','vesselofruin','premonition','iceface','disguise','multiscale','shadowshield','sturdy','wonderguard','purifyingsalt','fullmetalbody','terashell','protosynthesis','quarkdrive','flashfire','unaware','furcoat','icescales','marvelscale','grasspelt','thickfat','heatproof','fluffy','filter','solidrock','prismarmor','dryskin'];
const supported=new Set(['sandforce','toughclaws','sheerforce','technician','waterbubble','sharpness','hustle','unaware','furcoat','icescales','marvelscale','thickfat','heatproof','fluffy','filter','solidrock','prismarmor','dryskin','wonderguard','purifyingsalt','steelworker','dragonsmaw','transistor','rockypayload','toxicboost','flareboost','gorillatactics','defeatist','slowstart','multiscale','shadowshield','sturdy']);
function unavailable(reason){return {available:false,reason};}
function distribution(perHit){let dist=new Map([[0,1]]);for(const hits of perHit){const next=new Map();for(const [a,n] of dist)for(const b of hits)next.set(a+b,(next.get(a+b)||0)+n);dist=next;}return dist;}
export function estimateDamage(dex,attacker,defender,moveName,ctx={}){
 const m=dex.moves.get(moveName),a=attacker,d=defender;
 if(!m?.exists||m.category==='Status')return unavailable('No direct damage.');
 const aa=id(a.ability),da=id(d.ability),ai=id(a.item),di=id(d.item),mid=m.id;
 if(!a.stats||!d.stats||!['atk','spa'].every(k=>Number.isFinite(a.stats[k])&&a.stats[k]>0)||!['def','spd','hp'].every(k=>Number.isFinite(d.stats[k])&&d.stats[k]>0)||!Number.isFinite(a.level)||!d.hpFraction||!a.types?.length||!d.types?.length)return unavailable('Stats or target HP unavailable.');
 if(m.ohko||m.damageCallback||m.basePowerCallback||m.onBasePower||m.onModifyMove||unsupportedMoves.includes(mid))return unavailable('Variable power or special move mechanics are not supported.');
 if((m.multihit&&typeof m.multihit!=='number')||m.multiaccuracy)return unavailable('Variable hit count or separate accuracy checks are not supported.');
 if([aa,da].some(x=>unsupportedAbilities.includes(x)&&!supported.has(x)))return unavailable('This ability has a conditional damage interaction not modeled.');
 if(a.effects?.substitute||d.effects?.substitute||a.effects?.gastroacid||d.effects?.gastroacid||a.effects?.transform||d.effects?.transform)return unavailable('Substitute or temporary ability/form effects are not modeled.');
 if(ai==='metronome'||ai==='lightball'||ai==='thickclub'||ai==='deepseatooth'||di==='deepseascale'||/^.*berry$/.test(di)&&['occa','passho','wacan','rindo','yache','chople','kebia','shuca','coba','payapa','tanga','charti','kasib','haban','colbur','babiri','chilan','roseli'].some(b=>di===b+'berry'))return unavailable('This held-item damage interaction is not modeled.');
 const physical=m.category==='Physical',attack=physical?'atk':'spa',defense=physical||physicalDefenseMoves.includes(mid)?'def':'spd';
 const bypass=breakableAttackers.includes(aa)||!!m.ignoreAbility;
 let type=0;
 try{type=dex.getImmunity(m.type,d.types)?2**dex.getEffectiveness(m.type,d.types):0;}catch{return unavailable('Type interaction unavailable.');}
 if(m.type==='Ground'&&(ctx.gravity||d.effects?.smackdown||di==='ironball')&&d.types.includes('Flying')){try{const types=d.types.filter(t=>t!=='Flying');type=types.length?(dex.getImmunity(m.type,types)?2**dex.getEffectiveness(m.type,types):0):1;}catch{}}
 const isGrounded=ctx.gravity||d.effects?.smackdown||di==='ironball'||grounded(d);
 if(m.type==='Ground'&&!isGrounded&&!bypass&&da==='levitate'||m.type==='Ground'&&!ctx.gravity&&!d.effects?.smackdown&&di==='airballoon')type=0;
 const absorbed=!bypass&&has(immunityAbilities[m.type.toLowerCase()]||[],da)&&!(m.type==='Ground'&&da==='levitate'&&isGrounded);
 const blocked=type===0||absorbed||(!bypass&&da==='wonderguard'&&type<=1)||m.flags?.sound&&!bypass&&da==='soundproof'||m.flags?.bullet&&!bypass&&da==='bulletproof'||(ctx.weather==='desolateland'&&m.type==='Water')||(ctx.weather==='primordialsea'&&m.type==='Fire');
 const hp=Math.max(1,Math.ceil(d.stats.hp*Math.min(1,d.hpFraction)));
 const stab=a.types.includes(m.type)?aa==='adaptability'?2:1.5:1;
 if(blocked)return {available:true,min:0,max:0,percentMin:0,percentMax:0,ko:0,type,stab,hits:1,critical:false,notes:['Immune or blocked under the selected assumptions.']};
 const critical=!!m.willCrit||aa==='spearhead'&&spearheadMoves.has(mid);
 let atk=mod(a.stats[attack],stage((!bypass&&da==='unaware')||critical&&(a.boosts?.[attack]||0)<0?0:a.boosts?.[attack]||0));
 let def=mod(d.stats[defense],stage(aa==='unaware'||critical&&(d.boosts?.[defense]||0)>0?0:d.boosts?.[defense]||0));
 if(physical&&['hugepower','purepower'].includes(aa))atk*=2;
 if(physical&&aa==='hustle')atk=round(atk,1.5);
 if(physical&&aa==='guts'&&a.status)atk=round(atk,1.5);
 if(physical&&aa==='gorillatactics')atk=round(atk,1.5);
 if(physical&&ai==='choiceband'||!physical&&ai==='choicespecs')atk=round(atk,1.5);
 if(!physical&&aa==='solarpower'&&weatherIs(ctx.weather,'sunnyday','desolateland'))atk=round(atk,1.5);
 if(aa==='defeatist'&&a.hpFraction<=.5)atk=round(atk,.5);
 if(aa==='slowstart')return unavailable('Slow Start remaining turns are not modeled.');
 if(defense==='def'&&weatherIs(ctx.weather,'snow','snowscape')&&d.types.includes('Ice'))def=round(def,1.5);
 if(defense==='spd'&&ctx.weather==='sandstorm'&&d.types.includes('Rock'))def=round(def,1.5);
 if(defense==='spd'&&di==='assaultvest'||di==='eviolite')def=round(def,1.5);
 if(!bypass){if(defense==='def'&&da==='furcoat')def*=2;if(defense==='def'&&da==='marvelscale'&&d.status)def=round(def,1.5);}
 let power=m.basePower;
 if(aa==='technician'&&power<=60)power=round(power,1.5);
 if(aa==='strongjaw'&&m.flags?.bite||aa==='sharpness'&&m.flags?.slicing||aa==='heavyweight'&&m.flags?.punch)power=round(power,1.5);
 if(aa==='ironfist'&&m.flags?.punch)power=round(power,1.2);
 if(aa==='toughclaws'&&m.flags?.contact)power=round(power,1.3);
 if(aa==='megalauncher'&&m.flags?.pulse)power=round(power,1.5);
 if(aa==='bonemastery'&&['boneclub','bonemerang','bonerush','shadowbone','gravebone'].includes(mid))power*=2;
 if(aa==='sheerforce'&&(m.secondary||m.secondaries?.length))power=round(power,1.3);
 if(aa==='reckless'&&(m.recoil||m.hasCrashDamage))power=round(power,1.2);
 if(aa==='sandforce'&&ctx.weather==='sandstorm'&&['Rock','Ground','Steel'].includes(m.type))power=round(power,1.3);
 if(aa==='steelworker'&&m.type==='Steel'||aa==='dragonsmaw'&&m.type==='Dragon'||aa==='rockypayload'&&m.type==='Rock')power=round(power,1.5);
 if(aa==='transistor'&&m.type==='Electric')power=round(power,1.3);
 if(aa==='waterbubble'&&m.type==='Water')power*=2;
 if(aa==='flareboost'&&a.status==='brn'&&!physical||aa==='toxicboost'&&['psn','tox'].includes(a.status)&&physical)power=round(power,1.5);
 if(a.hpFraction<=1/3&&({blaze:'Fire',torrent:'Water',overgrow:'Grass',swarm:'Bug'})[aa]===m.type)power=round(power,1.5);
 if(typeItems[ai]===m.type)power=round(power,1.2);
 if(ai==='muscleband'&&physical||ai==='wiseglasses'&&!physical)power=round(power,1.1);
 if(grounded(a)&&({electricterrain:'Electric',grassyterrain:'Grass',psychicterrain:'Psychic'})[ctx.terrain]===m.type)power=round(power,1.3);
 if(isGrounded&&ctx.terrain==='mistyterrain'&&m.type==='Dragon')power=round(power,.5);
 if(isGrounded&&ctx.terrain==='grassyterrain'&&['earthquake','bulldoze','magnitude'].includes(mid))power=round(power,.5);
 if(a.effects?.charge&&m.type==='Electric')power*=2;
 if(a.turnEffects?.helpinghand)power=round(power,1.5);
 if(!bypass&&da==='thickfat'&&['Fire','Ice'].includes(m.type))atk=round(atk,.5);
 if(!bypass&&da==='heatproof'&&m.type==='Fire')power=round(power,.5);
 if(!bypass&&da==='waterbubble'&&m.type==='Fire')atk=round(atk,.5);
 if(!m.damage&&power<=0)return unavailable('No supported base power.');
 const fixed=typeof m.damage==='number'?m.damage:m.damage==='level'?a.level:null;
 let hitCount=typeof m.multihit==='number'?m.multihit:1,hitFactors=Array(hitCount).fill(1);
 if(aa==='triplethreat'&&tripleThreatEligible(m)){hitCount=3;hitFactors=[.4,.4,.4];}
 if(['fourarmed','parentalbond'].includes(aa)&&tripleThreatEligible(m)){if(ctx.doubles&&['allAdjacent','allAdjacentFoes','all'].includes(m.target))return unavailable('Spread and multihit interaction not modeled.');hitCount=2;hitFactors=[1,.25];}
 if(hitCount>1&&(!bypass&&['multiscale','shadowshield','sturdy'].includes(da)||aa==='ambush'))return unavailable('HP-dependent multihit interaction not modeled.');
 let base=Math.floor(Math.floor((Math.floor(2*a.level/5)+2)*power*atk/def)/50)+2;
 if(ctx.spread&&['allAdjacent','allAdjacentFoes','all'].includes(m.target))base=round(base,.75);
 if(weatherIs(ctx.weather,'sunnyday','desolateland')){if(m.type==='Fire')base=round(base,1.5);if(m.type==='Water')base=round(base,.5);}
 if(weatherIs(ctx.weather,'raindance','primordialsea')){if(m.type==='Water')base=round(base,1.5);if(m.type==='Fire')base=round(base,.5);}
 if(critical)base=round(base,aa==='sniper'?2.25:1.5);
 const screen=!critical&&aa!=='infiltrator'&&(ctx.screens?.auroraveil||ctx.screens?.[physical?'reflect':'lightscreen']);
 const hitRolls=hitFactors.map(f=>Array.from({length:16},(_,i)=>{
  if(fixed!==null)return Math.max(1,Math.floor(fixed*f));
  let n=Math.floor(base*(85+i)/100);n=round(n,stab);n=mod(n,type);
  if(physical&&a.status==='brn'&&aa!=='guts')n=mod(n,.5);
  if(screen)n=round(n,ctx.doubles?2/3:.5);
  if(ai==='lifeorb')n=round(n,1.3);
  if(ai==='expertbelt'&&type>1)n=round(n,1.2);
  if(aa==='tintedlens'&&type<1)n*=2;
  if(aa==='ambush'&&d.hpFraction>=1)n=round(n,1.5);
  if(!bypass){
   if(['filter','solidrock','prismarmor'].includes(da)&&type>1)n=round(n,.75);
   if(da==='petrifiedwood')n=round(n,(['Fire','Water'].includes(m.type)?.5:1)*(type>1?.75:1));
   if(da==='fluffy'){if(m.flags?.contact)n=round(n,.5);if(m.type==='Fire')n*=2;}
   if(da==='dryskin'&&m.type==='Fire')n=round(n,1.25);
   if(da==='icescales'&&!physical)n=round(n,.5);
   if(da==='purifyingsalt'&&m.type==='Ghost')n=round(n,.5);
   if(['multiscale','shadowshield'].includes(da)&&d.hpFraction>=1)n=round(n,.5);
  }
  return round(n,f);
 }));
 const dist=distribution(hitRolls),values=[...dist.keys()],total=[...dist.values()].reduce((a,b)=>a+b,0);
 const min=Math.min(...values),max=Math.max(...values);
 const protectedKO=d.hpFraction>=1&&hitCount===1&&(di==='focussash'||!bypass&&da==='sturdy');
 const ko=protectedKO?0:100*[...dist].reduce((sum,[v,n])=>sum+(v>=hp?n:0),0)/total;
 return {available:true,min,max,percentMin:100*min/d.stats.hp,percentMax:100*max/d.stats.hp,ko,type,stab,hits:hitCount,critical,notes:protectedKO?['Focus Sash or Sturdy prevents the one-hit KO under these assumptions.']:[]};
}

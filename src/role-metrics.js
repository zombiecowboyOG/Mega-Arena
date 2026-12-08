// Versioned observational telemetry. Counts actual protocol outcomes, not
// predicted damage, hypothetical saved allies, or inferred competitive value.
import {id} from './roster.js';
import {battleIdentity,findFieldSlot} from './field.js';
import {parseCondition} from './protocol.js';
export const roleFields=['activeTurns','switchIns','attackAttempts','damagingActions','directKOs','setupKOs','revengeKOs','priorityKOs','physicalTaken','specialTaken','healing','allyHealing','friendlyDamage','selfBoostStages','allyBoostStages','foeDebuffStages','foeStatuses','protectionEvents','pivotExits','hazardsSet','hazardsRemoved','hazardDamage','damage','multiKOBattles'];
export const blankRole=()=>Object.fromEntries(roleFields.map(k=>[k,0]));
const roles={
 swalotmega:["Bottomless Stomach bulkySpecial","Bottomless Stomach doubles utility/offense"],
 wailordmega:["Water Bubble bulkySpecial","Water Bubble doubles utility/offense"],
 torkoalmega:["White Smoke physicalwall","White Smoke doubles utility/offense"],
 grumpigmega:["Psychic Surge bulkySpecial","Psychic Surge doubles utility/offense"],
 spindamega:["Contrary physical","Contrary doubles utility/offense"],
 flygonmega:["Sand Song mixed","Sand Song doubles utility/offense"],
 cacturnemega:["Stakeout bulkyPhysical","Stakeout doubles utility/offense"],
 zangoosemega:["Tough Claws physical","Tough Claws doubles utility/offense"],
 sevipermega:["Merciless bulkySpecial","Merciless doubles utility/offense"],
 solrockmega:["Solar Cycle bulkyPhysical","Solar Cycle doubles utility/offense"],
 whiscashmega:["Tremor Sense bulkyPhysical","Tremor Sense doubles utility/offense"],
 crawdauntmega:["Adaptability bulkyPhysical","Adaptability doubles utility/offense"],
 claydolmega:["Levitate bulkySpecial","Levitate doubles utility/offense"],
 cradilymega:["Holdfast physicalwall","Holdfast doubles utility/offense"],
 armaldomega:["Ancient Hunter bulkyPhysical","Ancient Hunter doubles utility/offense"],
 miloticmega:["Competitive bulkySpecial","Competitive doubles utility/offense"],
 castformmega:["Weatherlock bulkySpecial","Weatherlock doubles utility/offense"],
 kecleonmega:["Chromatophore bulkyPhysical","Chromatophore doubles utility/offense"],
 tropiusmega:["Verdant Bounty bulkySpecial","Verdant Bounty doubles utility/offense"],
 lunatonemega:["Lunar Phase bulkySpecial","Lunar Phase doubles utility/offense"],
 slakingmega:["Defeatist bulkyPhysical","Defeatist doubles utility/offense"],
 ninjaskmega:["Tinted Lens physical","Tinted Lens doubles utility/offense"],
 shedinjamega:["Wonder Guard physical","Wonder Guard doubles utility/offense"],
 exploudmega:["Punk Rock special","Punk Rock doubles utility/offense"],
 hariyamamega:["Thick Fat bulkyPhysical","Thick Fat doubles utility/offense"],
 delcattymega:["Normalize special","Normalize doubles utility/offense"],
 pluslemega:["Positive Charge special","Positive Charge doubles utility/offense"],
 minunmega:["Negative Charge bulkySpecial","Negative Charge doubles utility/offense"],
 volbeatmega:["Prankster special","Prankster doubles utility/offense"],
 illumisemega:["Dance Master bulkySpecial","Dance Master doubles utility/offense"],
 mightyenamega:['Moxie physical sweeper','Moxie physical offense'],
 linoonemega:['Straightaway priority offense','Straightaway fast offense'],
 beautiflymega:['Bloodsucker draining setup','Bloodsucker draining offense'],
 dustoxmega:['Toxic Dust special disruption','Toxic Dust redirection'],
 ludicolomega:['Rain Rhythm bulky rain attacker','Rain Rhythm rain offense'],
 shiftrymega:['Gale Fan physical setup','Gale Fan priority wind support'],
 swellowmega:['Aerilate fast physical offense','Aerilate speed control'],
 pelippermega:['Storm Front rain pivot','Storm Front rain support'],
 masquerainmega:['Startle special setup','Startle special disruption'],
 breloommega:['Technician physical setup','Technician priority offense'],
 miltankmega:['Fur Coat physical wall','Fur Coat bulky support'],
 blisseymega:['Special wall','Friend Guard ally protection'],
 raikoumega:['Transistor fast special offense','Transistor fast offense'],
 enteimega:['Volcanic physical offense and hazard removal','Volcanic physical offense'],
 suicunemega:['Purifying Water bulky setup','Purifying Water bulky support'],
 lugiamega:['Multiscale defensive setup','Multiscale bulky speed control'],
 hoohmega:['Magic Guard physical offense','Magic Guard bulky offense'],
 celebimega:['Natural Cure fast special setup','Natural Cure fast support'],
 shucklemega:['Fermentation hazard support','Fermentation disruption support'],
 magcargomega:['Desolate Land special wallbreaker','Desolate Land bulky spread offense'],
 corsolamega:['Sap Sipper defensive recovery','Sap Sipper bulky support'],
 octillerymega:['Mega Launcher special wallbreaker','Mega Launcher spread offense'],
 delibirdmega:['Special Delivery fast attacker','Special Delivery fast offense'],
 mantinemega:['Volt Absorb defensive utility','Volt Absorb Tailwind support'],
 kingdramega:['Sniper critical-hit special offense','Sniper special offense'],
 donphanmega:['Rolling Force physical tank / hazard removal','Rolling Force physical offense'],
 smearglemega:['Magic Bounce hazard support','Magic Bounce redirection support'],
 hitmontopmega:['Technician physical offense / utility','Technician Fake Out offense'],
 sunfloramega:['Sun-dependent special wallbreaker','Slow Solar Power special attacker'],
 quagsiremega:['Unaware physical wall / recovery','Unaware bulky attacker'],
 espeonmega:['Fast Magic Bounce special sweeper','Fast special attacker / ally support'],
 umbreonmega:['Multiscale defensive Wish support','Multiscale special pressure mitigation / support'],
 slowkingmega:['Bulky special attacker / recovery','Aroma Veil Trick Room setter'],
 unownmega:['Adaptive Hidden Power special attacker','Adaptive Hidden Power special attacker'],
 wobbuffetmega:['Shadow Tag counterattacker','Shadow Tag counterattacker'],
 forretressmega:['Filter hazard control / physical wall','Filter Body Press physical wall'],
 granbullmega:['Intimidate bulky physical attacker','Intimidate physical attacker'],
 qwilfishmega:['Inflatable physical setup attacker','Inflatable bulky physical attacker'],
 jumpluffmega:['Fast offensive pivot / U-turn and Strength Sap','Wind Rider Tailwind support / physical offense'],
 politoedmega:['Rain setter / bulky special attacker','Rain setter / spread Water damage and speed control'],
 sudowoodomega:['Physical tank / Horn Leech and Sucker Punch','Slow physical attacker / spread Rock damage and sustain'],
 azumarillmega:['Huge Power bulky attacker / Knock Off and Aqua Jet','Huge Power bulky attacker / Aqua Jet and Protect'],
 bellossommega:['Quiver Dance special sweeper / Strength Sap','Dancer special attacker / Pollen Puff and Volcarona'],
 xatumega:['Premonition special pivot / U-turn and Roost','Premonition special attacker / Tailwind'],
 lanturnmega:['Regenerator special pivot / Volt Switch and Scald','Regenerator special pivot / Electroweb and Muddy Water'],
 crobatmega:['Infiltrator physical pivot / U-turn and Roost','Infiltrator physical attacker / Tailwind'],
 ariadosmega:['Arena Trap physical attacker / First Impression and Leech Life','Arena Trap physical attacker / Leech Life under Trick Room'],
 ledianmega:['Huge Power physical pivot / U-turn and Bullet Punch','Huge Power physical attacker / priority and Ice coverage'],
 noctowlmega:['Tinted Lens special attacker / Boomburst and Nasty Plot','Tinted Lens spread attacker / Hyper Voice and Tailwind'],
 furretmega:['Stakeout physical attacker / U-turn and Tidy Up','Stakeout physical attacker / Follow Me'],
 typhlosionmega:['Fast White Smoke special attacker / Eruption','Fast White Smoke spread attacker / Eruption and Heat Wave'],
 mewmega:['Protean physical attacker / U-turn','Protean special attacker / spread coverage'],
 moltresmega:['Flame Body special attacker / Roost','Flame Body special attacker / Heat Wave'],
 zapdosmega:['Wind Power special attacker / Hurricane and Roost','Wind Power special attacker / Tailwind'],
 articunomega:['Magic Guard special attacker / Roost and U-turn','Magic Guard special attacker / Tailwind'],
 snorlaxmega:['Comatose physical tank / Curse','Comatose physical tank / minimum Speed'],
 kabutopsmega:['Sharpness physical attacker / Stone Axe and Swords Dance','Sharpness physical attacker / Stone Axe and Aqua Jet'],
 omastarmega:['Filter special attacker / Shell Smash','Filter bulky special attacker / Muddy Water'],
 flareonmega:['Fur Coat physical attacker / Trailblaze and Wish','Fur Coat bulky mixed attacker / Heat Wave'],
 vaporeonmega:['Regenerator special pivot / Wish','Regenerator special pivot / Icy Wind'],
 dittomega:['Facsimile copy attacker','Facsimile copy attacker'],
 laprasmega:['Ice Scales bulky special attacker / Body Press coverage','Ice Scales bulky special attacker / Icy Wind'],
 taurosmega:['Fast Rock Head physical attacker / recoil-free coverage','Fast Rock Head physical attacker / Intimidate before Mega Evolution'],
 jynxmega:['Fast special attacker / Lovely Kiss','Fast special attacker / priority protection and Fake Out'],
 mrmimemega:['Fast Magic Bounce special attacker / Recover','Fast Magic Bounce special attacker / Icy Wind and Fake Out'],
 seakingmega:['Motor Drive physical attacker / Swords Dance','Motor Drive bulky physical attacker / Knock Off'],
 weezingmega:['Bulky special attacker / burn and Pain Split','Bulky special attacker / Heat Wave and burn'],
 hitmonchanmega:['Heavyweight punch attacker / sustain and priority','Heavyweight punch attacker / sustain and Steel priority'],
 hitmonleemega:['Fast Reckless physical wallbreaker / priority','Fast Reckless physical attacker / Fake Out'],
 marowakmega:['Bone Mastery physical wallbreaker / setup','Bone Mastery bulky physical attacker'],
 electrodemega:['Fast special pivot / disruption','Fast special pivot / Galvanize Explosion'],
 exeggutormega:['Grassy Terrain special wallbreaker / sleep support','Grassy Terrain special attacker / Trick Room setter'],
 kinglermega:['Tough Claws physical wallbreaker / setup','Tough Claws bulky physical attacker'],
 meganiummega:['Bulky Mega Sol attacker / Synthesis recovery','Mega Sol special attacker / spread offense or support'],
 altariamega:['Pixilate physical setup or bulky special attacker','Pixilate spread attacker / Tailwind support'],
 aggronmega:['Physical tank / hazard support / Filter','Physical tank / Body Press / Filter'],
 emboarmega:['Physical wallbreaker / Mold Breaker','Bulky physical attacker / Mold Breaker'],
 froslassmega:['Fast snow attacker / hazard and screen support','Fast snow spread attacker / speed or screen support'],
 dragonitemega:['Bulky special attacker / Multiscale recovery','Special attacker / Tailwind support / Multiscale'],
 drampamega:['Bulky special wallbreaker / Berserk recovery','Slow special spread attacker / Berserk'],
 steelixmega:['Physical wall / hazard support','Bulky physical attacker / Wide Guard / Sand Force'],
 cameruptmega:['Slow special wallbreaker / Sheer Force','Bulky special attacker / Storm Drain partnership'],
 dragalgemega:['Bulky special attacker / Regenerator','Slow special attacker / Regenerator / Trick Room'],
 meowsticmmega:['Fast special attacker / utility / Trace','Fast special attacker / Fake Out support / Trace'],
 hypnomega:['Unaware special wall / setup counter / speed disruption','Unaware special wall / bulky special attacker'],
 gengarmega:['Fast special wallbreaker / trapping and disruption','Fast special attacker / trapping pressure'],
 cloystermega:['Physical Shell Smash sweeper / multi-hit wallbreaker','Physical Shell Smash attacker / multi-hit pressure'],
 mukmega:['Stamina physical tank / bulky attacker / priority','Stamina physical tank / bulky attacker'],
 dewgongmega:['Special wall / snow and screen support','Bulky snow and screen support / spread attacker'],
 dodriomega:['Fast physical multi-hit wallbreaker / revenge killer','Fast physical multi-hit attacker'],
 farfetchdmega:['Physical slicing wallbreaker / coverage attacker','Physical slicing attacker / coverage'],
 slowbromega:['Physical wall / defensive sustain / Calm Mind setup','Physical tank / bulky special attacker'],
 venusaurmega:['Bulky attacker / defensive sustain','Bulky attacker / support'],
 charizardmegax:['Physical setup sweeper','Physical setup sweeper'],
 charizardmegay:['Special wallbreaker','Weather setter / special wallbreaker'],
 blastoisemega:['Special wallbreaker','Special attacker / spread pressure'],
 butterfreemega:['Special setup sweeper','Special setup sweeper'],
 beedrillmega:['Fast offensive pivot','Fast physical attacker'],
 pidgeotmega:['Fast special attacker','Fast special attacker'],
 raticatemega:['Fast physical wallbreaker / revenge killer','Fast physical attacker'],
 fearowmega:['Fast physical wallbreaker / revenge killer / offensive pivot','Fast physical attacker / revenge killer'],
 arbokmega:['Fast physical attacker / physical disruption','Physical suppression / offensive support'],
 sandslashmega:['Physical tank / defensive setup attacker / hazard control','Physical tank / offensive support'],
 nidoqueenmega:['Bulky hazard setter / tank','Partner protection / bulky offensive support'],
 nidokingmega:['Special wallbreaker / coverage attacker','Special attacker / offensive coverage'],
 ninetalesmega:['Fast disruptive attacker / defensive sustain','Priority disruption / special offensive support'],
 wigglytuffmega:['Physical wall / defensive sustain','Bulky spread attacker / defensive sustain'],
 vileplumemega:['Bulky priority draining attacker / defensive sustain','Bulky priority attacker / defensive sustain'],
 parasectmega:['Status-resistant physical tank / sleep disruption','Status-resistant sleep support / bulky physical attacker'],
 venomothmega:['Fast special setup sweeper / sleep disruption','Fast special attacker / sleep disruption'],
 dugtriomega:['Fast physical revenge killer / ability bypass','Fast physical attacker / ability bypass'],
 persianmega:['Fast physical opener / offensive pivot','Fast Fake Out pressure / physical attacker'],
 golduckmega:['Psychic Terrain special attacker / setup sweeper','Psychic Terrain special attacker / spread pressure'],
 arcaninemega:['Fast physical bruiser / priority / recovery','Physical bruiser / priority / Intimidate resistance'],
 poliwrathmega:['Bulky physical tank / draining attacks','Bulky physical tank / offensive support'],
 victreebelmega:['Mixed wallbreaker / retaliatory damage','Bulky offensive attacker / retaliatory damage'],
 tentacruelmega:['Fast special tank / poison disruption / hazard control','Fast special tank / poison-based speed control'],
 alakazammega:['Fast special sweeper / revenge killer','Fast special attacker / revenge killer'],
 machampmega:['Bulky physical wallbreaker / secondary hit pressure','Bulky physical attacker / priority pressure'],
 golemmega:['Physical tank / recoil-free wallbreaker / hazard setter','Physical tank / recoil-free wallbreaker'],
 rapidashmega:['Fast recoil-free physical attacker / revenge killer','Fast recoil-free physical attacker']
};
export const intendedRole=(mega,format)=>roles[mega]?.[format==='doubles'?1:0]||'Not yet assigned';
const hazardNames=new Set(['stealthrock','spikes','toxicspikes','stickyweb','gmaxsteelsurge']);
const pivotNames=new Set(['uturn','voltswitch','flipturn','partingshot','batonpass','shedtail','chillyreception','teleport']);
const identity=x=>{const r=battleIdentity(x?.ident);return r?r.side+':'+r.name:null;};
const hp=x=>x?.max>0?100*x.hp/x.max:0;
const amount=(before,condition)=>hp(before)-hp(parseCondition(condition));
export function createRoleMetrics(dex,side,focus,active){
 const totals=blankRole();const foe=side==='p1'?'p2':'p1';
 let action=null,turn=0,boost=0,lastAllyKO=null,revengeTarget=null,pivotPending=false;
 const directHits=new Set(),hazards=new Set();
 let focusIdent=null;
 const ownFocus=x=>!!focus&&battleIdentity(x?.ident)?.side===side&&(focusIdent?identity(x)===focusIdent:[id(focus.set?.species||focus.base),id(focus.label)].includes(id(x.species)));
 function event(line,prior,transformed){
  const [,kind,a='',b='',c='',...rest]=line.split('|'),flags=[c,...rest],ref=battleIdentity(a),key=findFieldSlot(active,a),x=key&&active[key],actor=ownFocus(prior)||ownFocus(x);
  if(kind==='turn'){turn=Number(a)||turn;action=null;directHits.clear();if(transformed&&Object.values(active).some(p=>ownFocus(p)&&p.hp>0&&p.status!=='fnt'))totals.activeTurns++;return;}
  if(['switch','drag','replace'].includes(kind)){
   if(kind!=='replace'&&prior&&ownFocus(prior)&&!ownFocus(x)){if(pivotPending&&transformed&&kind==='switch')totals.pivotExits++;boost=0;revengeTarget=null;pivotPending=false;}
   if(ownFocus(x)){focusIdent=identity(x);if(kind!=='replace'){if(transformed&&turn>0)totals.switchIns++;if(lastAllyKO&&turn-lastAllyKO.turn<=1)revengeTarget=lastAllyKO.enemy;lastAllyKO=null;}}
   if(!ownFocus(x)&&ref?.side===foe&&prior&&identity(prior)===revengeTarget)revengeTarget=null;
   action=null;directHits.clear();return;
  }
  if(kind==='-mega'||kind==='-primal'||kind==='detailschange'||kind==='-formechange')return;
  if(kind==='move'){
   const move=dex?.moves?.get(b);
   action={own:actor&&transformed,actor:identity(x),side:ref?.side,category:move?.category,priority:move?.priority||0,move:id(b),damaged:false,boosted:boost>0,revenge:revengeTarget};
   directHits.clear();
   if(action.own){if(['Physical','Special'].includes(action.category))totals.attackAttempts++;pivotPending=pivotNames.has(action.move);revengeTarget=null;}
   return;
  }
  if(kind==='cant'){action=null;directHits.clear();return;}
  const direct=!flags.some(f=>f.startsWith('[from]'));
  if(kind==='-damage'&&prior){
   const loss=Math.max(0,amount(prior,b));
   if(action?.own&&ref?.side===foe&&direct&&loss>0){totals.damage+=loss;if(!action.damaged){totals.damagingActions++;action.damaged=true;}if(parseCondition(b).hp===0)directHits.add(identity(prior));}
   if(action?.own&&ref?.side===side&&!actor&&direct)totals.friendlyDamage+=loss;
   if(transformed&&actor&&action?.side===foe&&direct){if(action.category==='Physical')totals.physicalTaken+=loss;else if(action.category==='Special')totals.specialTaken+=loss;}
   const source=flags.find(f=>f.startsWith('[from]'))?.replace(/^\[from\]\s*(?:move:\s*)?/,'');
   if(ref?.side===foe&&source&&hazards.has(foe+':'+id(source)))totals.hazardDamage+=loss;
  }
  if(kind==='faint'){
   if(ref?.side===foe&&action?.own&&directHits.has(identity(prior||x))){totals.directKOs++;if(totals.directKOs===2)totals.multiKOBattles=1;if(action.boosted)totals.setupKOs++;if(action.priority>0)totals.priorityKOs++;if(action.revenge===identity(prior||x))totals.revengeKOs++;directHits.delete(identity(prior||x));}
   if(ref?.side===side&&!actor&&action?.side===foe&&action.actor)lastAllyKO={enemy:action.actor,turn};
   return;
  }
  if(kind==='-heal'&&prior&&transformed){const gain=Math.max(0,-amount(prior,b));if(actor)totals.healing+=gain;else if(ref?.side===side&&action?.own)totals.allyHealing+=gain;}
  if(kind==='-boost'||kind==='-unboost'){
   const stages=Math.max(0,Number(c)||0);
   if(actor&&['atk','spa','spe'].includes(b))boost=Math.max(0,boost+(kind==='-boost'?stages:-stages));
   if(action?.own){if(actor&&kind==='-boost')totals.selfBoostStages+=stages;else if(ref?.side===side&&kind==='-boost')totals.allyBoostStages+=stages;else if(ref?.side===foe&&kind==='-unboost')totals.foeDebuffStages+=stages;}
  }
  if(actor&&['-clearboost','-clearallboost','-invertboost','-setboost'].includes(kind)||kind==='-clearallboost')boost=0;
  if(action?.own&&kind==='-status'&&ref?.side===foe)totals.foeStatuses++;
  if(kind==='-activate'&&transformed&&(actor||ref?.side===side&&action?.own)&&/^(?:move: )?(protect|detect|wide guard|quick guard|spiky shield|king's shield|baneful bunker|silk trap|obstruct|burning bulwark|mat block)$/i.test(b))totals.protectionEvents++;
  if(kind==='-sidestart'||kind==='-sideend'){
   const target=a.slice(0,2),hazard=id(b.replace(/^move:\s*/i,'')),h=target+':'+hazard;
   if(hazardNames.has(hazard)){
    if(kind==='-sidestart'){if(action?.own&&target===foe){totals.hazardsSet++;hazards.add(h);}else hazards.delete(h);}
    else{hazards.delete(h);if(action?.own&&target===side)totals.hazardsRemoved++;}
   }
  }
 }
 return {totals,event};
}
export function summarizeRole(rows){
 const evolved=rows.filter(r=>r.transformed&&r.roleMetrics&&r.roleMetricsVersion===1),totals=blankRole();
 for(const r of evolved)for(const k of roleFields)totals[k]+=Number(r.roleMetrics[k])||0;
 return roleSummary(totals,evolved.length);
}
export function roleSummary(totals,samples){
 return {samples,totals,averages:Object.fromEntries(roleFields.map(k=>[k,samples?totals[k]/samples:null])),damagePerAttack:totals.attackAttempts?totals.damage/totals.attackAttempts:null};
}
export const roleDisplay=r=>r?.samples?[['Role-tracked Mega battles',r.samples],['Mean direct KOs',r.averages.directKOs],['Multi-KO battle rate (%)',100*r.averages.multiKOBattles],['Damage per attack attempt (% HP)',r.damagePerAttack],['Mean setup KOs',r.averages.setupKOs],['Mean revenge KOs (observed)',r.averages.revengeKOs],['Mean priority KOs',r.averages.priorityKOs],['Mean active turns',r.averages.activeTurns],['Mean switch-ins after evolution',r.averages.switchIns],['Mean physical damage taken (% HP)',r.averages.physicalTaken],['Mean special damage taken (% HP)',r.averages.specialTaken],['Mean HP restored (% HP)',r.averages.healing],['Mean ally HP restored (% HP)',r.averages.allyHealing],['Mean friendly damage (% HP)',r.averages.friendlyDamage],['Mean self boost stages',r.averages.selfBoostStages],['Mean ally boost stages',r.averages.allyBoostStages],['Mean foe debuff stages',r.averages.foeDebuffStages],['Mean foe statuses',r.averages.foeStatuses],['Mean protection events',r.averages.protectionEvents],['Mean pivot exits',r.averages.pivotExits],['Mean hazards set',r.averages.hazardsSet],['Mean hazards removed',r.averages.hazardsRemoved],['Mean attributable hazard damage (% HP)',r.averages.hazardDamage]]:[['Role-tracked Mega battles',0]];

// Public-information strategic estimates. Scores use the same scale as the
// tactical damage scorer (100 damage-score points ~= 35% opposing HP).
import {id} from './roster.js';
import {movesFirst,estimatedFraction,speedEstimate,setupMove} from './tactics.js';
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const stage=n=>n>=0?(2+n)/2:2/(2-n);
const physical=m=>m?.category==='Physical',damaging=m=>physical(m)||m?.category==='Special';
const statusIds=new Set(['spore','sleeppowder','hypnosis','lovelykiss','sing','darkvoid','yawn','willowisp','thunderwave','stunspore','glare','toxic']);
const powder=new Set(['spore','sleeppowder','stunspore','poisonpowder']);
const sleep=new Set(['spore','sleeppowder','hypnosis','lovelykiss','sing','darkvoid','yawn']);
const pivots=new Set(['uturn','voltswitch','flipturn','partingshot','teleport','chillyreception','shedtail']);
const screens=new Set(['reflect','lightscreen','auroraveil']);
const hazards=new Set(['stealthrock','spikes','toxicspikes','stickyweb']);
const healMoves=new Set(['recover','roost','softboiled','slackoff','shoreup','synthesis','moonlight','morningsun','healorder','milkdrink','strengthsap','rest','wish']);
const phaze=new Set(['roar','whirlwind','dragontail','circlethrow']);
const weatherMoves={raindance:'raindance',sunnyday:'sunnyday',sandstorm:'sandstorm',snowscape:'snowscape',hail:'hail'};
const weatherAbilities={raindance:['swiftswim','raindish','hydration','dryskin'],sunnyday:['chlorophyll','solarpower','harvest','flowergift'],sandstorm:['sandrush','sandforce','sandveil'],snow:['slushrush','icebody','snowcloak'],snowscape:['slushrush','icebody','snowcloak'],hail:['slushrush','icebody','snowcloak']};
export function hazardCost(dex,p,conditions={}){
 const a=id(p.ability||''),item=id(p.item||'');
 if(item==='heavydutyboots'||a==='magicguard')return 0;
 let cost=0;
 const grounded=p.grounded??(!p.types?.includes('Flying')&&a!=='levitate'&&item!=='airballoon');
 if(conditions.stealthrock){try{cost+=.125*2**dex.getEffectiveness('Rock',p.types||[]);}catch{cost+=.125;}}
 if(grounded&&conditions.spikes){const n=conditions.spikes.layers||1;cost+=n>=3?.25:n===2?1/6:.125;}
 return cost;
}
export function hazardValue(move,ctx){
 const n=ctx.foeRemaining||1,condition=ctx.foeConditions?.[move.id],cap={spikes:3,toxicspikes:2,stealthrock:1,stickyweb:1}[move.id]||1;
 const layers=condition?(condition.layers||1):0;
 if(layers>=cap||n<2)return -130;
 const factor=ctx.doubles?.35:1;
 return (38+Math.max(0,n-2)*17)*(layers===0?1:.65)*factor-(ctx.incoming>.65?35:0);
}
export function statusBlocked(move,foe,ctx={}){
 const m=move.id,a=id(foe.ability||''),item=id(foe.item||''),types=foe.types||[];
 if(foe.status||['deadhost','goodasgold','magicbounce','comatose','purifyingsalt'].includes(a)||foe.substitute||ctx.foeConditions?.safeguard)return true;
 if(ctx.terrain==='mistyterrain'&&foe.grounded)return true;
 if(id(ctx.ability||'')==='prankster'&&types.includes('Dark'))return true;
 if(powder.has(m)&&(types.includes('Grass')||a==='overcoat'||item==='safetygoggles'))return true;
 if(sleep.has(m)&&(['insomnia','vitalspirit','sweetveil'].includes(a)||ctx.terrain==='electricterrain'&&foe.grounded||foe.yawn&&m==='yawn'))return true;
 if(m==='willowisp'&&(types.includes('Fire')||a==='waterveil'||a==='waterbubble'||a==='thermalexchange'))return true;
 if(['thunderwave','glare','stunspore'].includes(m)&&(types.includes('Electric')||a==='limber'||m==='thunderwave'&&(types.includes('Ground')||['lightningrod','voltabsorb','motordrive'].includes(a))))return true;
 if(m==='toxic'&&((types.includes('Steel')||types.includes('Poison'))&&id(ctx.ability||'')!=='corrosion'||a==='immunity'||a==='pastelveil'))return true;
 return false;
}
export function setupValue(move,self,foe,ctx={}){
 const hp=self.hp??1,inc=ctx.incoming??.25,damage=ctx.bestDamage??0;
 if(hp<.42||inc>=hp*.75||damage<.10||id(foe.ability||'')==='unaware')return -115;
 if(move.id==='filletaway'){const old=self.boosts||{};if(hp<=.5||hp-.5-inc<.15||Math.max(old.atk||0,old.spa||0,old.spe||0)>=2||damage>=foe.hp*.92&&movesFirst(self,foe,ctx)||foe.moves?.some(m=>['haze','clearsmog','roar','whirlwind','encore','taunt'].includes(m.id)))return -120;return 85+Math.min(105,damage*220)+(ctx.speedDisadvantage?45:0)+(inc<.12?30:0)-inc*180-(ctx.doubles?20:0);}
 const boost=move.boosts||{},old=self.boosts||{};
 const relevant=Object.keys(boost).filter(k=>boost[k]>0);
 if(relevant.length&&relevant.every(k=>(old[k]||0)>=4))return -120;
 if(move.id==='bellydrum'&&(hp<.78||inc>.16)||move.id==='shellsmash'&&inc>.24)return -120;
 if(damage>=foe.hp*.92&&movesFirst(self,foe,ctx))return -60;
 if(foe.lastMoveCategory==='Status'&&foe.moves?.some(m=>['haze','clearsmog','roar','whirlwind','encore','taunt'].includes(m.id)))return -35;
 const offensiveBoost=Math.max(old.atk||0,old.spa||0),speedGain=(boost.spe||0)>0&&ctx.speedDisadvantage;
 const predictedDamage=damage*(1+Math.max(boost.atk||0,boost.spa||0)*.5);
 const payoff=55+Math.min(95,predictedDamage*125)+(speedGain?52:0)+(inc<.18?45:0)-inc*125-offensiveBoost*24;
 return payoff-(ctx.doubles?15:0);
}
export function strategicMoveScore(move,score,self,foe,ctx={}){
 if(score<=-500||ctx.difficulty==='easy')return score;
 const hp=self.hp??1,targetHP=foe.hp??1,inc=ctx.incoming??.25,hard=ctx.difficulty==='hard',a=id(ctx.ability||''),fa=id(foe.ability||''),m=move.id;
 const boosts=foe.boosts||{},positive=Math.max(0,boosts.atk||0,boosts.spa||0,boosts.spe||0);
 const ownBoost=Math.max(0,self.boosts?.atk||0,self.boosts?.spa||0,self.boosts?.spe||0);
 const before=movesFirst(self,foe,ctx,move.priority||0);
 if(setupMove(move)||m==='bellydrum'||m==='filletaway')return setupValue(move,self,foe,ctx);
 if(hazards.has(m))return hazardValue(move,ctx);
 if(statusIds.has(m)){
  if(statusBlocked(move,foe,ctx))return -180;
  let value=score;
  if(sleep.has(m))value+=foe.yawn?-80:55+(positive>0?25:0);
  if(m==='willowisp'&&foe.baseStats?.atk>=foe.baseStats?.spa&& !['guts','quickfeet','flareboost'].includes(fa))value+=48+positive*12;
  if(['thunderwave','glare','stunspore'].includes(m)&&ctx.speedDisadvantage)value+=45;
  if(m==='toxic'&&targetHP>.65&&ctx.foeRemaining>1&&Math.max(foe.baseStats?.def||0,foe.baseStats?.spd||0)>105)value+=40;
  return value+(hard?10:0)-(inc>=hp&&!before?75:0);
 }
 if(screens.has(m)){
  if(ctx.ownConditions?.[m]||m==='auroraveil'&&!['snow','snowscape','hail'].includes(ctx.weather))return -150;
  if(m==='reflect'&&ctx.ownConditions?.auroraveil||m==='lightscreen'&&ctx.ownConditions?.auroraveil)return -100;
  const likelyPhysical=(foe.baseStats?.atk||0)>=(foe.baseStats?.spa||0),relevant=m==='auroraveil'||m==='reflect'&&likelyPhysical||m==='lightscreen'&&!likelyPhysical;
  return 35+(ctx.doubles?45:25)+(relevant?40:0)+(id(ctx.item||'')==='lightclay'?20:0)-(inc>=hp&&!before?65:0);
 }
 if(m==='tailwind'){
  if(self.tailwind||ctx.trickRoom)return -130;
  return ctx.speedDisadvantage||ctx.allySpeedDisadvantage?(ctx.doubles?155:100):ctx.doubles?65:15;
 }
 if(m==='trickroom'){
  const edge=ctx.trickRoomAdvantage??0;
  if(ctx.trickRoom)return edge<-.25?145:-130;
  return edge>.25?120+edge*45:edge<-.2?-100:15;
 }
 if(weatherMoves[m]){
  const w=weatherMoves[m];if(ctx.weather===w||w==='snowscape'&&ctx.weather==='snow')return -100;
  const benefit=(ctx.teamAbilities||[]).filter(x=>weatherAbilities[w]?.includes(id(x))).length;
  return benefit?65+benefit*35:20;
 }
 if(m==='haze'||m==='clearsmog'){
  if(m==='clearsmog'&&(foe.types?.includes('Steel')||fa==='goodasgold'&&move.category==='Status'||foe.substitute))return score;
  return positive>=2?Math.max(score,145+positive*18-ownBoost*(m==='haze'?35:0)):m==='haze'?-90:score;
 }
 if(phaze.has(m))return ctx.foeRemaining>1&&positive>=2?Math.max(score,160+positive*15):ctx.foeRemaining<=1&&!damaging(move)?-150:score;
 if(m==='taunt')return foe.taunt||foe.substitute||fa==='magicbounce'||fa==='goodasgold'||fa==='oblivious'||a==='prankster'&&foe.types?.includes('Dark')?-130:foe.lastMoveCategory==='Status'?155:foe.moves?.some(x=>x.category==='Status')?100:40;
 if(m==='encore')return foe.encore||foe.substitute||fa==='goodasgold'||a==='prankster'&&foe.types?.includes('Dark')?-130:foe.lastMoveCategory==='Status'?160:foe.lastMove?45:-110;
 if(m==='leechseed')return foe.seeded||foe.substitute||foe.types?.includes('Grass')||fa==='magicbounce'||fa==='goodasgold'?-130:75+(ctx.incoming<.3?30:0);
 if(m==='substitute')return ctx.substitute||hp<=.25?-140:inc<.2&&hp>.55?115:score;
 if(m==='protect'||m==='detect'){
  if(ctx.protectLast)return -130;
  const residual=ctx.residualBenefit||ctx.wish||ctx.status==='tox'&&a==='poisonheal';
  if(ctx.doubles)return score+(ctx.allyCanAttack&&inc>=hp*.6?50:0)+(residual?30:0);
  return residual?Math.max(score,90):score;
 }
 if(healMoves.has(m)){
  if(hp>.83)return -110;
  if(m==='rest'&&!ctx.canRest)return -140;
  if(m==='wish'&&ctx.wish)return -110;
  if(inc>=hp&&!before)return -120;
  if(inc>.5&&m!=='strengthsap'&&m!=='rest')return score-65;
  return Math.max(score,Math.min(210,(1-hp)*245+(inc<.3?30:0)));
 }
 if(pivots.has(m)&&ctx.hasBench){
  const advantage=Math.max(0,ctx.switchGain||0);
  return score+Math.min(95,advantage*.8)+(inc>.45&&before?25:0)-(ownBoost>=2?45:0);
 }
 if(m==='defog'||m==='rapidspin'||m==='mortalspin'||m==='tidyup'){
  const n=Object.keys(ctx.ownConditions||{}).filter(k=>hazards.has(k)).length;
  const enemy=Object.keys(ctx.foeConditions||{}).filter(k=>hazards.has(k)).length;
  if(m==='defog'&&fa==='goodasgold'||m==='rapidspin'&&foe.types?.includes('Ghost'))return -130;
  return n&&ctx.hasBench?Math.max(score,(ctx.doubles?45:100)+n*24-(m==='defog'?enemy*20:0)):score;
 }
 if(m==='fakeout'&&ctx.doubles){
  if(ctx.activeTurns>1||fa==='innerfocus'||fa==='shielddust'||fa==='armor tail'.replace(' ','')||fa==='queenlymajesty'||fa==='dazzling'||id(foe.item||'')==='covertcloak')return -1000;
  return score+(ctx.speedDisadvantage?38:18);
 }
 if(damaging(move)){
  const damage=estimatedFraction(score);
  if(move.drain&&hp<.75)score+=Math.min(60,damage*85);
  if(move.self?.boosts&&Object.values(move.self.boosts).some(n=>n<0)&&ownBoost>=2&&damage<targetHP)score-=35;
  if(foe.protectLast&&ctx.doubles)score+=8;
 }
 return score;
}
export function trickRoomEdge(own,foes,ctx={}){
 const a=own.filter(Boolean),b=foes.filter(Boolean);
 if(!a.length||!b.length)return 0;
 let slow=0,total=0;
 for(const x of a)for(const y of b){const xs=speedEstimate(x,ctx),ys=speedEstimate(y,ctx);slow+=xs<ys?1:xs>ys?-1:0;total++;}
 return slow/total;
}

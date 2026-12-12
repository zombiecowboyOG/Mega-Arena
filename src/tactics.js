// Tactical estimates, not exact damage rolls. Opponent information must be
// publicly observable or inferred from species base stats and revealed moves.
import {id} from './roster.js';
const stage=n=>n>=0?(2+n)/2:2/(2-n);
const damaging=m=>m?.category==='Physical'||m?.category==='Special';
const weatherSpeeds={swiftswim:['raindance','primordialsea'],chlorophyll:['sunnyday','desolateland'],sandrush:['sandstorm'],slushrush:['snow','snowscape','hail']};
export function speedEstimate(p,ctx={}){
 let speed=Math.max(1,p?.speed||((p?.baseStats?.spe||80)*2+85))*stage(p?.boosts?.spe||0);
 const ability=id(p?.ability||'');
 if(p?.status==='par'&&ability!=='quickfeet')speed*=.5;
 if(p?.status&&ability==='quickfeet')speed*=1.5;
 if(weatherSpeeds[ability]?.includes(ctx.weather))speed*=2;
 if(ctx.terrain==='solarterrain'&&p?.types?.includes('Steel'))speed*=1.5;
 if(ability==='surgesurfer'&&ctx.terrain==='electricterrain')speed*=2;
 if(p?.tailwind)speed*=2;
 if(id(p?.item||'')==='choicescarf')speed*=1.5;
 if(id(p?.item||'')==='ironball')speed*=.5;
 return speed;
}
export function movesFirst(self,foe,ctx={},priority=0){
 const foePriority=ctx.foePriority||0;
 if(priority!==foePriority)return priority>foePriority;
 const a=speedEstimate(self,ctx),b=speedEstimate(foe,ctx);
 return ctx.trickRoom?a<b:a>b;
}
const heals=new Set(['recover','roost','softboiled','slackoff','shoreup','synthesis','moonlight','morningsun','healorder','milkdrink','strengthsap','rest','healorder']);
const setups=new Set(['bellydrum','dragondance','swordsdance','nastyplot','quiverdance','calmmind','cosmicpower','bulkup','coil','shellsmash','agility','rockpolish','irondefense','amnesia','curse','growth','tailglow','workup']);
const speedControl=new Set(['tailwind','trickroom','icywind','electroweb','bulldoze','glaciate','scaryface','thunderwave','stringshot','quash']);
const guards=new Set(['protect','detect','spikyshield','kingsshield','banefulbunker','silktrap','burningbulwark','obstruct']);
export const guardMove=m=>guards.has(m?.id);
export const setupMove=m=>setups.has(m?.id);
export const redirectMove=m=>['ragepowder','followme'].includes(m?.id);
export const spreadMove=m=>['allAdjacent','allAdjacentFoes','all'].includes(m?.target);
export const allySpread=m=>['allAdjacent','all'].includes(m?.target);
export const supportMove=m=>['helpinghand','followme','ragepowder','wideguard','quickguard','tailwind','trickroom','decorate','coaching','healpulse','floralhealing'].includes(m?.id);
export const estimatedFraction=score=>Math.max(0,Math.min(2.5,score*.0035));
export function tacticalScore(move,baseScore,self,foe,ctx={}){
 const hp=self.hp??1,targetHP=foe.hp??1,incoming=ctx.incoming??.25,first=movesFirst(self,foe,ctx,move.priority||0),hard=ctx.difficulty==='hard';
 if(baseScore<=-500)return baseScore;
 if(move.id==='thunderwave'&&baseScore<0)return baseScore;
 const threatening=incoming>=hp*.88;
 let value=baseScore;
 if(damaging(move)){
  const damage=estimatedFraction(baseScore/(move.accuracy===true?1:Math.max(.3,(move.accuracy||100)/100)));
  // Value damage actually needed to finish a target, not excess damage.
  if(damage>=targetHP){value=Math.min(value,targetHP/.0035+45)+ (first?110:threatening?15:65);}
  else if(!first&&threatening)value*=.62;
  if(speedControl.has(move.id)&&targetHP>damage&&ctx.speedDisadvantage)value+=hard?40:22;
  if(move.id==='fakeout'&&ctx.doubles&&ctx.activeTurns<=1&&!foe.protectedLast)value+=60;
  if(move.id==='knockoff'&&foe.itemKnown&&foe.item==='')value-=12;
  if(move.id==='facade'&&self.status)value+=30;
  if(move.recoil&&hp<.25&&damage<targetHP)value-=45;
  return value;
 }
 if(heals.has(move.id)){
  if(hp>.85)return -90;
  if(!first&&threatening)return -100;
  if(incoming>.55&&move.id!=='strengthsap')return baseScore-60;
  return baseScore+(incoming<.3&&hp<.65?45:0);
 }
 if(setups.has(move.id)){
  if(move.id==='cosmicpower'&&(self.boosts?.def||0)>=6&&(self.boosts?.spd||0)>=6)return -120;
  if(threatening||incoming>.48||hp<.48)return -85;
  if(ctx.bestDamage>=targetHP*.95)return -40;
  const offensive=Math.max(self.boosts?.atk||0,self.boosts?.spa||0),speed=self.boosts?.spe||0;
  if(offensive>=4||speed>=4)return -40;
  if(move.id==='shellsmash'&&incoming>.24)return -60;
  return baseScore+(incoming<.22?65:20)+(ctx.speedDisadvantage&&['dragondance','quiverdance','agility','rockpolish','shellsmash'].includes(move.id)?40:0);
 }
 if(speedControl.has(move.id)){
  if(move.id==='tailwind'&&self.tailwind||move.id==='trickroom'&&ctx.trickRoom&&!ctx.speedDisadvantage)return -120;
  if(move.id==='trickroom'&&ctx.trickRoom)return ctx.speedDisadvantage?80:-100;
  return Math.max(baseScore,ctx.speedDisadvantage?(ctx.doubles?120:80):10);
 }
 if(guards.has(move.id)){
  if(ctx.protectLast)return -120;
  if(!ctx.doubles)return ctx.residualBenefit?60:baseScore;
  return threatening?100:incoming>.4?55:5;
 }
 if(move.id==='wideguard'||move.id==='quickguard')return ctx.doubles&&ctx.revealedSpread?100:0;
 if(['followme','ragepowder'].includes(move.id))return ctx.doubles&&hp>.6&&ctx.allyThreatened?115:5;
 if(move.id==='willowisp'&&foe.baseStats?.atk>foe.baseStats?.spa+15&&!foe.status)return baseScore+45;
 if(['encore','taunt'].includes(move.id)&&foe.lastMoveCategory==='Status')return baseScore+80;
 if(move.id==='substitute'&&hp>.55&&incoming<.18)return 95;
 return value;
}
// Evaluate the setup turn as a pair, not two isolated moves. Redirection
// is not a guarantee: spread attacks and powder-immune opponents may bypass it.
export function coordinatedSetupBonus(setupAction,redirectAction){
 const q=setupAction.setup,r=redirectAction.redirection;
 if(!q||!r||!r.eligible||q.hp<.4||q.boost>=3||q.speedBoost>=3||q.immediateKO||q.bestDamage<.12)return 0;
 if(r.residual>=q.hp*.85||r.residual>.48||r.redirectable<.12)return 0;
 if(q.move==='shellsmash'&&r.residual>.24)return 0;
 // Replace the stand-alone "unsafe setup" penalty with its protected
 // value, then credit the next-turn offensive/speed payoff.
 const payoff=85+Math.min(105,q.bestDamage*180)+(q.speedGain?45:0);
 const protectedScore=payoff+(r.residual<.22?45:0)-r.residual*110-q.boost*25;
 const redirectValue=55+Math.min(85,r.redirectable*95);
 return Math.max(0,protectedScore-setupAction.score)+Math.max(0,redirectValue-redirectAction.score);
}
// Jointly rank both actions. The callers provide damage estimates and friendly
// fire estimates; avoid double switches to the same bench slot, or two Megas.
// Instruct is scored only against the AI's own jointly selected attack.
// Opposing requests, selected moves and unrevealed sets are never read.
export function instructableAttack(m){
 return damaging(m)&&!m.flags?.charge&&!m.flags?.recharge&&!m.flags?.noinstruct&&!m.flags?.futuremove&&!m.ohko&&!m.selfSwitch&&!m.selfdestruct&&!['struggle','fakeout','firstimpression','outrage','thrash','petaldance','rollout','iceball','bide','focuspunch','shelltrap','beakblast','gigatonhammer','bloodmoon','hyperbeam','gigaimpact','relicsong','uproar'].includes(m.id);
}
export function instructPairBonus(a,b,foes=[]){
 const q=a.instruct,r=b.repeatAttack;
 if(!q)return 0;
 if(!r||b.switchIndex||b.damage<=0||q.hp<.15||!movesFirst(q.partner,q.self,{...q.context,foePriority:0},r.priority))return -130;
 // Repeated attacks are only valuable if a living target is likely to remain.
 let useful=0;
 for(let i=0;i<foes.length;i++){const f=foes[i];if(!f)continue;const d=b.damageByTarget?.[i]??(b.target===i+1?b.damage:0);if(d>0)useful+=Math.min(d,Math.max(0,f.hp-d));}
 if(useful<=0)return -100;
 const safety=q.incoming>=q.hp*.85?.65:1;
 return Math.min(235,65+useful*250)*safety;
}

export function choosePair(left,right,{rng=Math.random,level='hard',foes=[],own=[]}={}){
 let best=null;
 for(const a of left)for(const b of right){
  if(a.switchIndex&&a.switchIndex===b.switchIndex||a.mega&&b.mega)continue;
  let score=a.score+b.score;
  if(level!=='easy'){
   // Protect can make an otherwise dangerous partner spread attack viable.
   if(a.friendlyFire&&b.protect)score+=a.friendlyFire;
   if(b.friendlyFire&&a.protect)score+=b.friendlyFire;
   if(a.target>0&&a.target===b.target&&a.damage&&b.damage){
    const hp=foes[a.target-1]?.hp??1,total=a.damage+b.damage;
    if(total>=hp&&Math.max(a.damage,b.damage)<hp)score+=65;
    else if(Math.max(a.damage,b.damage)>=hp)score-=Math.min(95,Math.min(a.damage,b.damage)*100);
   }
   if(a.damageByTarget||b.damageByTarget){
    for(let i=0;i<foes.length;i++){
     if(!foes[i])continue;
     const da=a.damageByTarget?.[i]??(a.target===i+1?a.damage||0:0),db=b.damageByTarget?.[i]??(b.target===i+1?b.damage||0:0),hp=foes[i].hp??1;
     if(da<=0||db<=0)continue;
     if(da+db>=hp&&Math.max(da,db)<hp)score+=45;
     else if(Math.max(da,db)>=hp)score-=Math.min(75,Math.min(da,db)*90);
    }
   }
   score+=coordinatedSetupBonus(a,b)+coordinatedSetupBonus(b,a)+instructPairBonus(a,b,foes)+instructPairBonus(b,a,foes);
   // Fake Out can buy a free setup turn or prevent the other foe from acting
   // while the partner attacks. Avoid spending it on a target already KO'd
   // by the partner, and do not give credit for an immune/blocked target.
   for(const [f,partner] of [[a,b],[b,a]])if(f.flinch){
    const hp=foes[f.flinch.target-1]?.hp??1;
    if(partner.target===f.flinch.target&&partner.damage>=hp)score-=45;
    else{
     score+=Math.min(80,f.flinch.threat*140);
     if(partner.setup)score+=coordinatedSetupBonus(partner,{score:f.score,redirection:{eligible:f.flinch.threat>.12,residual:Math.max(0,(partner.setup.incoming||.4)-f.flinch.threat),redirectable:f.flinch.threat}})*.85;
    }
   }
   if(a.flinch&&b.flinch&&a.flinch.target===b.flinch.target)score-=100;
   if(a.protect&&b.target>0&&b.damage&&a.threatTarget===b.target)score+=45;
   if(b.protect&&a.target>0&&a.damage&&b.threatTarget===a.target)score+=45;
   if(a.helping&&b.damage)score+=Math.min(75,b.damage*90);
   if(b.helping&&a.damage)score+=Math.min(75,a.damage*90);
   if(a.supportKey&&a.supportKey===b.supportKey)score-=110;
   if(a.target===b.target&&a.target>0&&a.status&&b.status)score-=70;
   if(a.protect&&b.protect)score-=65;
   if(a.switchIndex&&b.switchIndex)score-=35;
  }
  score+=rng()*(level==='normal'?15:4);
  if(!best||score>best.score)best={a,b,score};
 }
 return best?[best.a,best.b]:null;
}

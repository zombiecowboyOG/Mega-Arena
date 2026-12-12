// Damage and action estimates use only own stats, revealed facts and public
// species/field state. No opposing EVs, unrevealed items, moves or choices.
import {id} from './roster.js';
import {movesFirst,speedEstimate} from './tactics.js';
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const damaging=m=>m.category==='Physical'||m.category==='Special';
const rain=['raindance','primordialsea'],sun=['sunnyday','desolateland'],snow=['snow','snowscape','hail'];
export function hitChance(move,self,foe,ctx={}){
 const a=id(ctx.ability||self?.ability||''),f=id(foe?.ability||'');
 if(move.accuracy===true||a==='noguard'||f==='noguard'||a==='desertprison'&&move.volatileStatus==='partiallytrapped')return 1;
 if(['thunder','hurricane'].includes(move.id)&&rain.includes(ctx.weather)||move.id==='blizzard'&&snow.includes(ctx.weather)||move.id==='toxic'&&self?.types?.includes('Poison'))return 1;
 let accuracy=['thunder','hurricane'].includes(move.id)&&sun.includes(ctx.weather)?50:move.accuracy||100;
 const stage=clamp((ctx.boosts?.accuracy||0)-(foe?.boosts?.evasion||0),-6,6);
 accuracy*=stage>=0?(3+stage)/3:3/(3-stage);
 if(a==='compoundeyes')accuracy*=1.3;
 if(a==='hustle'&&move.category==='Physical')accuracy*=.8;
 if(id(ctx.item||'')==='widelens')accuracy*=1.1;
 return clamp(accuracy/100,.01,1);
}
export function conditionalPower(move,form,foe,ctx={}){
 const m=move.id,a=id(ctx.ability||''),item=id(ctx.item||''),hp=ctx.hp??1;
 let power=move.basePower||0;
 const self={baseStats:form.baseStats,speed:ctx.stats?.spe,boosts:ctx.boosts,ability:a,status:ctx.status,item,tailwind:!!ctx.ownConditions?.tailwind};
 switch(m){
  case 'eruption':case 'waterspout':case 'dragonenergy':return Math.max(1,Math.floor(150*hp));
  case 'flail':case 'reversal':return hp<=.0417?200:hp<=.1042?150:hp<=.2083?100:hp<=.3542?80:hp<=.6875?40:20;
  case 'storedpower':case 'powertrip':return 20+20*Object.values(ctx.boosts||{}).reduce((n,v)=>n+Math.max(0,v),0);
  case 'electroball':{const ratio=speedEstimate(self,ctx)/speedEstimate(foe,ctx);return ratio>=4?150:ratio>=3?120:ratio>=2?80:ratio>=1?60:40;}
  case 'gyroball':return clamp(Math.floor(25*speedEstimate(foe,ctx)/speedEstimate(self,ctx))+1,1,150);
  case 'grassknot':case 'lowkick':{const w=foe.weightkg||85;return w<10?20:w<25?40:w<50?60:w<100?80:w<200?100:120;}
  case 'heavyslam':case 'heatcrash':{const ratio=(form.weightkg||100)/(foe.weightkg||85);return ratio>=5?120:ratio>=4?100:ratio>=3?80:ratio>=2?60:40;}
  case 'acrobatics':return item?55:110;
  case 'hex':return foe.status?130:65;
  case 'venoshock':return ['psn','tox'].includes(foe.status)?130:65;
  case 'brine':return foe.hp<=.5?130:65;
  case 'facade':return ctx.status?140:70;
  case 'knockoff':return foe.itemKnown&&foe.item&&!foe.mega?65*1.5:65;
  case 'fishiousrend':case 'boltbeak':return movesFirst(self,foe,ctx,move.priority||0)?170:85;
  case 'avalanche':case 'revenge':return (ctx.incoming||0)>.15?120:60;
  case 'payback':return movesFirst(self,foe,ctx,move.priority||0)?50:100;
  case 'assurance':return ctx.doubles?75:60;
  case 'expandingforce':return ctx.terrain==='psychicterrain'&&ctx.grounded?120:80;
  case 'risingvoltage':return ctx.terrain==='electricterrain'&&foe.grounded?140:70;
  case 'terrainpulse':return ctx.terrain&&ctx.grounded?100:50;
  case 'lashout':return ctx.statDropped?150:75;
  case 'punishment':return Math.min(200,60+20*Object.values(foe.boosts||{}).reduce((n,v)=>n+Math.max(0,v),0));
 }
 if(!power&&['foulplay','bodypress'].includes(m))power=80;
 return power;
}
export function attackBlocked(move,foe,ctx={}){
 const m=move.id,a=id(ctx.ability||''),f=id(foe.ability||'');
 if(!damaging(move))return false;
 if(foe.grounded&&ctx.terrain==='psychicterrain'&&move.priority>0)return true;
 if(m==='fakeout'&&ctx.activeTurns>1)return true;
 if(m==='lastresort'&&!ctx.lastResortReady)return true;
 if(m==='suckerpunch'&&foe.status==='slp')return true;
 if(['moldbreaker','teravolt','turboblaze'].includes(a)||move.ignoreAbility)return false;
 if(move.priority>0&&['dazzling','queenlymajesty','armortail'].includes(f))return true;
 if(move.flags?.wind&&f==='windsrider')return true;
 if(move.type==='Ground'&&id(foe.item||'')==='airballoon'&&!move.ignoreImmunity)return true;
 return false;
}
// A KO is worth the HP actually removed, not the nominal base power.
// Reward a reliable early finish, but account for a failed hit, survival
// abilities, and the chance of taking a lethal counterattack.
export function finishValue(move,damage,self,foe,ctx={}){
 const chance=hitChance(move,self,foe,ctx),hp=foe.hp??1;
 if(damage<=0||hp<=0)return -1000;
 const onHit=damage/Math.max(.01,chance),first=movesFirst(self,foe,ctx,move.priority||0);
 const f=id(foe.ability||''),bypass=move.ignoreAbility||['moldbreaker','teravolt','turboblaze'].includes(id(ctx.ability||''));
 const survival=hp>=.999&&!move.multihit&&(id(foe.item||'')==='focussash'||!bypass&&(f==='sturdy'||f==='disguise'||f==='iceface'&&move.category==='Physical'));
 let score=Math.min(onHit,hp)*chance/.0035;
 const ko=onHit>=hp&&!survival&&!foe.substitute;
 if(ko)score+=chance*(first?105:(ctx.incoming||0)>=(self.hp??1)*.9?18:65);
 if(!first&&(ctx.incoming||0)>=(self.hp??1)*.9)score*=.55;
 if(move.recoil&&onHit*move.recoil[0]/move.recoil[1]>= (self.hp??1)*.9&&ctx.hasBench===false&&ctx.foeRemaining>1)score-=80;
 return score;
}
export function usefulSwitch({gain,currentHP,incoming,bestScore,canFinishFirst=false,boosts={},entryRisk=0,difficulty='hard'}){
 if(canFinishFirst||entryRisk>=.9||Math.max(0,...Object.values(boosts))>=2)return false;
 const hard=difficulty==='hard';
 return gain>(hard?35:65)&&(incoming>=currentHP*(hard?.65:.95)||bestScore<15);
}

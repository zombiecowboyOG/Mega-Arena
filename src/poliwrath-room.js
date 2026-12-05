import {createFieldTracker,battleIdentity,findFieldSlot} from './field.js';
import {id} from './roster.js';
import {parseCondition} from './protocol.js';
export const cresseliaSet=()=>({species:'Cresselia',item:'Sitrus Berry',ability:'Levitate',nature:'Sassy',evs:{hp:252,def:156,spd:100},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:0},moves:['Trick Room','Psychic','Helping Hand','Lunar Blessing'],level:100});
export function trickRoomPair(team){
 const focus={...team[0],nature:'Sassy',ivs:{...team[0].ivs,spe:0}};
 const rest=team.slice(1),existing=rest.findIndex(s=>id(s.species)==='cresselia');
 if(existing>=0)rest.splice(existing,1);else rest.shift();
 return [focus,cresseliaSet(),...rest];
}
const blank=()=>({roomStarts:0,ownSetterStarts:0,activeTurns:0,attacks:0,damage:0,kos:0,partnerTurns:0});
export function createRoomMetrics(dex,side='p1',focus='poliwrathmega',partner='cresselia'){
 const field=createFieldTracker(dex),totals=blank();let room=false,action=false,lastMove=null;
 const own=x=>x&&battleIdentity(x.ident)?.side===side&&x.hp>0;
 const mega=x=>own(x)&&id(x.species)===focus;
 function event(line){
  const [,kind,a='',b='',c='',...rest]=line.split('|'),ref=battleIdentity(a),slot=findFieldSlot(field.state,a),prior=slot&&field.state[slot];
  if(kind==='turn'){
   action=false;lastMove=null;
   if(room&&Object.values(field.state).some(mega))totals.activeTurns++;
   if(Object.values(field.state).some(mega)&&Object.values(field.state).some(x=>own(x)&&id(x.species)===partner))totals.partnerTurns++;
  }
  if(['switch','drag','replace','cant','move'].includes(kind))action=false;
  if(kind==='move'){
   lastMove={side:ref?.side,move:id(b)};
   if(room&&mega(prior)&&dex.moves.get(b).category!=='Status'){action=true;totals.attacks++;}
  }
  if(kind==='-fieldstart'&&id(a.replace(/^move:\s*/i,''))==='trickroom'){
   room=true;totals.roomStarts++;
   if(lastMove?.side===side&&lastMove.move==='trickroom')totals.ownSetterStarts++;
  }
  if(kind==='-fieldend'&&id(a.replace(/^move:\s*/i,''))==='trickroom')room=false;
  if(room&&action&&kind==='-damage'&&prior&&ref?.side!==side&&![c,...rest].some(x=>x.startsWith('[from]'))){
   const next=parseCondition(b),loss=Math.max(0,100*(prior.hp/prior.max-next.hp/next.max));
   totals.damage+=loss;if(loss>0&&next.hp===0)totals.kos++;
  }
  field.event(line);
 }
 return {totals,event};
}
export function summarizeRoom(rows){
 const samples=rows.filter(r=>r.room),totals=blank();
 for(const r of samples)for(const k of Object.keys(totals))totals[k]+=Number(r.room[k])||0;
 return {samples:samples.length,totals,roomGames:samples.filter(r=>r.room.roomStarts>0).length,ownSetterGames:samples.filter(r=>r.room.ownSetterStarts>0).length,megaRoomGames:samples.filter(r=>r.room.activeTurns>0||r.room.attacks>0).length,averages:Object.fromEntries(Object.keys(totals).map(k=>[k,samples.length?totals[k]/samples.length:null]))};
}

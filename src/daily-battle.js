// Observe only actual player battle events. No progress for spectator games,
// failed battles, forced replacements or passive healing.
import {formGeneration} from './specialized-leagues.js';
import {parseCondition} from './protocol.js';
const id=x=>String(x||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const rawSide=x=>/^p([1-4])[a-d]?: /.exec(x||'')?.[1];
const position=x=>/^p1([a-d])?: /.exec(x||'')?.[1]||'a';
const name=x=>String(x||'').replace(/^p[1-4][a-d]?: /,'');
const identity=x=>(/^p([1-4])/.exec(x||'')?.[1]||'')+':'+name(x);
const weatherKeys={raindance:'rain',primordialsea:'rain',sunnyday:'sun',desolateland:'sun',sandstorm:'sand',snow:'snow',hail:'snow',snowscape:'snow'};
export function createDailyBattle(dex,team,{difficulty='normal',named=false,freeforall=false}={}){
 const side=x=>{const n=rawSide(x);return n==='4'||freeforall&&n==='3'?'2':n;};
 const members=team.map(s=>dex.species.get(s.species)).filter(s=>s.exists);
 const common=members.length>=3?members[0].types.filter(t=>members.every(s=>s.types.includes(t))):[];
 const gen=members.length>=3?formGeneration(dex,members[0].name):0;
 const metrics={types:new Set(),generations:new Set(),monotype:new Set(common),teamGenerations:gen&&members.every(s=>formGeneration(dex,s.name)===gen)?[gen]:[],mega:false,recovery:false,weather:new Set(),statuses:0,noFaint:true,hard:difficulty==='hard',underdog:false,superKOs:0,switches:0,doubleKO:false,named:!!named};
 let weather='',action=null,voluntary=new Map();const used=new Set();
 function enter(species){
  const s=dex.species.get(species);if(!s.exists)return;
  used.add(s.id);
  for(const t of s.types)metrics.types.add(t);
  const g=formGeneration(dex,s.name);if(g)metrics.generations.add(g);
  if(Object.values(s.baseStats||{}).reduce((a,b)=>a+b,0)<450)metrics.underdog=true;
 }
 function choice(command,request){
  voluntary=new Map();if(!request||request.teamPreview||request.wait)return;
  String(command).split(',').forEach((part,i)=>{const match=/^\s*switch\s+(\d+)\s*$/.exec(part);if(!match||request.forceSwitch?.[i]||!request.active?.[i])return;const p=request.side?.pokemon?.[Number(match[1])-1];if(p?.ident&&!p.active)voluntary.set('abcd'[i],name(p.ident));});
 }
 function event(line){
  const [,kind,a='',b='',c='',...rest]=String(line).split('|'),actor=side(a),key=identity(a),tags=[c,...rest],source=tags.find(x=>x.startsWith('[of] '))?.slice(5),from=tags.find(x=>x.startsWith('[from] '));
  if(kind==='turn'){action=null;voluntary.clear();return;}
  if(kind==='-weather'){weather=weatherKeys[id(a)]||'';return;}
  if(kind==='switch'||kind==='drag'){
   if(kind==='switch'&&actor==='1'&&voluntary.get(position(a))===name(a)){metrics.switches++;voluntary.delete(position(a));}
   action=null;return;
  }
  if(kind==='move'){
   const move=dex.moves.get(b);action=actor==='1'?{actor:key,move,kos:0,effective:new Set(),lethal:new Set()}:null;
   if(action&&weather)metrics.weather.add(weather);
   return;
  }
  if(kind==='-mega'||kind==='-primal'){
   if(actor==='1'){metrics.mega=true;const s=dex.species.get(kind==='-mega'?c:b);const known=s.exists&&s.types; if(known)for(const t of [...metrics.monotype])if(!known.includes(t))metrics.monotype.delete(t);}
   return;
  }
  if(kind==='detailschange'&&actor==='1'){
   const s=dex.species.get(b.split(',')[0]);if(s.exists&&(s.isMega||/^mega/i.test(s.forme||'')||s.forme==='Primal')){metrics.mega=true;for(const t of [...metrics.monotype])if(!s.types.includes(t))metrics.monotype.delete(t);}
   return;
  }
  if(kind==='-supereffective'&&actor==='2'&&action)action.effective.add(key);
  if(kind==='-damage'&&actor==='2'&&action&&parseCondition(b).hp===0&&!from)action.lethal.add(key);
  if(kind==='-heal'&&actor==='1'&&action&&key===action.actor&&action.move.category==='Status'&&(action.move.heal||action.move.flags?.heal)&&!from)metrics.recovery=true;
  if(kind==='-status'){
   if(actor==='1'&&b==='slp'&&action?.actor===key&&action.move.id==='rest')metrics.recovery=true;
   if(actor==='2'&&['brn','par','slp','frz','psn','tox'].includes(b)&&(source?side(source)==='1':!from&&!!action))metrics.statuses++;
  }
  if(kind==='faint'){
   if(actor==='1')metrics.noFaint=false;
   if(actor==='2'&&action?.lethal.has(key)){action.lethal.delete(key);action.kos++;if(action.effective.has(key))metrics.superKOs++;if(action.kos>=2)metrics.doubleKO=true;}
  }
 }
 function summary(){return {...metrics,types:[...metrics.types],generations:[...metrics.generations],monotype:[...metrics.monotype],weather:[...metrics.weather],hardNoFaint:metrics.hard&&metrics.noFaint,teamUse:used.size>=2};}
 return {event,enter,choice,summary};
}

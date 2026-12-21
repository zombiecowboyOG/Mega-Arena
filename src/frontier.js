import {carriedStatuses,validCarriedStatuses,applyCarriedStatuses} from './carried-status.js';
// Short, independently saved Battle Frontier streaks. Symbols and reward
// snapshots are bounded by facility/format/rank; no raw histories are kept.
import {id,occupiesMegaSlot} from './roster.js';
import {randomTeam} from './builds.js';
import {makeTrainerTeam,trainerAceMega} from './trainers.js';
import {requireValidTeam} from './validation.js';
import {minimumSurvivors} from './nuzlocke.js';
export const FRONTIER_KEY='mega.frontier.v1';
export const facilities=Object.freeze([
 {id:'tower',name:'Battle Tower',description:'Bring an owned team and keep it for the entire streak.'},
 {id:'factory',name:'Battle Factory',description:'Choose one of three rental teams. After each win before Gold, optionally exchange one Pokémon with the defeated opponent.'},
 {id:'dome',name:'Battle Dome',description:'Bring an owned team into four-round, 16-entrant knockout tournaments. Inspect the bracket and your next opponent.'},
 {id:'pike',name:'Battle Pike',description:'Choose among three mysterious doors before each ordinary battle. Hints suggest possible dangers; each room changes the upcoming encounter.'},
 {id:'pyramid',name:'Battle Pyramid',description:'Explore dark floors, collect limited healing supplies and preserve your team’s HP across battles.'},
 {id:'arena',name:'Battle Arena',description:'Win three-turn matchups judged on Mind, Skill and Body. Voluntary switching is disabled; normal knockouts reset the judging round.'},
 {id:'palace',name:'Battle Palace',description:'Pokémon choose moves and targets according to their nature and remaining HP. Choose when to fight or switch, but not the individual moves.'},
 {id:'arcade',name:'Battle Arcade',description:'Spin a roulette before every encounter to reveal a beneficial, harmful or neutral battle modifier.'},
 {id:'castle',name:'Battle Castle',description:'Spend Castle Points on healing, reviving and scouting. HP and fainted teammates carry over between battles.'},
 {id:'hall',name:'Battle Hall',description:'Lock one owned Pokémon and challenge every type in any order. Defeat Hall Matron Argenta after nine and eighteen type victories.'}
]);
export const frontierFormats=['singles','doubles'];
export const frontierFormatsFor=facility=>facility==='hall'?['singles']:frontierFormats;
export const frontierSize=(f,facility)=>facility==='hall'?1:f==='doubles'?4:3;
export const HALL_SILVER_WINS=10,HALL_GOLD_WINS=20;
export const hallTypes=Object.freeze('Normal Fire Water Electric Grass Ice Fighting Poison Ground Flying Psychic Bug Rock Ghost Dragon Dark Steel Fairy'.split(' '));
export const SILVER_WINS=7,GOLD_WINS=14;
export const DOME_ROUNDS=4,DOME_SILVER_WINS=8,DOME_GOLD_WINS=16;
export const frontierThresholds=facility=>facility==='dome'?{silver:DOME_SILVER_WINS,gold:DOME_GOLD_WINS}:facility==='hall'?{silver:HALL_SILVER_WINS,gold:HALL_GOLD_WINS}:{silver:SILVER_WINS,gold:GOLD_WINS};
// Each Brain has a unique assigned ace, distinct from all regional trainer
// ace species. Pending Mega aces battle in base form until their approved
// Mega appears in the released catalog.
export const frontierBrains=Object.freeze([
 {key:'frontier-anabel',name:'Anabel',role:'Salon Maiden',facility:'tower',rank:'silver',battle:SILVER_WINS,ace:'Snorlax',preferredMega:'snorlaxmega',party:['Alakazam','Entei','Snorlax'],doublesExtra:'Amoonguss'},
 {key:'frontier-palmer',name:'Palmer',role:'Tower Tycoon',facility:'tower',rank:'gold',battle:GOLD_WINS,ace:'Rhyperior',preferredMega:'rhyperiormega',pendingMega:true,party:['Cresselia','Excadrill','Rhyperior'],doublesExtra:'Rotom-Wash'},
 {key:'frontier-noland',name:'Noland',role:'Factory Head',facility:'factory',rank:'silver',battle:SILVER_WINS,ace:'Articuno',preferredMega:'articunomega',party:['Infernape','Swampert','Articuno'],doublesExtra:'Hitmontop'},
 {key:'frontier-thorton',name:'Thorton',role:'Factory Head',facility:'factory',rank:'gold',battle:GOLD_WINS,ace:'Magnezone',preferredMega:'magnezonemega',pendingMega:true,party:['Rotom-Wash','Hydreigon','Magnezone'],doublesExtra:'Togekiss'},
 {key:'frontier-tucker',name:'Tucker',role:'Dome Ace',facility:'dome',rank:'silver',battle:DOME_SILVER_WINS,ace:'Swampert',preferredMega:'swampertmega',party:['Charizard','Salamence','Swampert'],doublesExtra:'Pelipper'},
 {key:'frontier-tucker',name:'Tucker',role:'Dome Ace',facility:'dome',rank:'gold',battle:DOME_GOLD_WINS,ace:'Swampert',preferredMega:'swampertmega',party:['Latias','Metagross','Swampert'],doublesExtra:'Pelipper'},
 {key:'frontier-lucy',name:'Lucy',role:'Pike Queen',facility:'pike',rank:'silver',battle:SILVER_WINS,ace:'Seviper',preferredMega:'sevipermega',pendingMega:true,party:['Arbok','Milotic','Seviper'],doublesExtra:'Shuckle'},
 {key:'frontier-lucy',name:'Lucy',role:'Pike Queen',facility:'pike',rank:'gold',battle:GOLD_WINS,ace:'Seviper',preferredMega:'sevipermega',pendingMega:true,party:['Steelix','Gyarados','Seviper'],doublesExtra:'Arbok'},
 {key:'frontier-brandon',name:'Brandon',role:'Pyramid King',facility:'pyramid',rank:'silver',battle:SILVER_WINS,ace:'Regirock',preferredMega:'regirockmega',pendingMega:true,party:['Registeel','Regice','Regirock'],doublesExtra:'Aerodactyl'},
 {key:'frontier-brandon',name:'Brandon',role:'Pyramid King',facility:'pyramid',rank:'gold',battle:GOLD_WINS,ace:'Regirock',preferredMega:'regirockmega',pendingMega:true,party:['Registeel','Regigigas','Regirock'],doublesExtra:'Regice'},
 {key:'frontier-greta',name:'Greta',role:'Arena Tycoon',facility:'arena',rank:'silver',battle:SILVER_WINS,ace:'Heracross',preferredMega:'heracrossmega',party:['Umbreon','Shedinja','Heracross'],doublesExtra:'Breloom'},
 {key:'frontier-greta',name:'Greta',role:'Arena Tycoon',facility:'arena',rank:'gold',battle:GOLD_WINS,ace:'Heracross',preferredMega:'heracrossmega',party:['Umbreon','Gengar','Heracross'],doublesExtra:'Breloom'},
 {key:'frontier-spenser',name:'Spenser',role:'Palace Maven',facility:'palace',rank:'silver',battle:SILVER_WINS,ace:'Suicune',preferredMega:'suicunemega',pendingMega:true,party:['Crobat','Lapras','Suicune'],doublesExtra:'Slaking'},
 {key:'frontier-spenser',name:'Spenser',role:'Palace Maven',facility:'palace',rank:'gold',battle:GOLD_WINS,ace:'Suicune',preferredMega:'suicunemega',pendingMega:true,party:['Arcanine','Sceptile','Suicune'],doublesExtra:'Slaking'},
 {key:'frontier-dahlia',name:'Dahlia',role:'Arcade Star',facility:'arcade',rank:'silver',battle:SILVER_WINS,ace:'Ludicolo',preferredMega:'ludicolomega',pendingMega:true,party:['Dusknoir','Medicham','Ludicolo'],doublesExtra:'Togekiss'},
 {key:'frontier-dahlia',name:'Dahlia',role:'Arcade Star',facility:'arcade',rank:'gold',battle:GOLD_WINS,ace:'Ludicolo',preferredMega:'ludicolomega',pendingMega:true,party:['Zapdos','Blaziken','Ludicolo'],doublesExtra:'Togekiss'},
 {key:'frontier-darach',name:'Darach',role:'Castle Valet',facility:'castle',rank:'silver',battle:SILVER_WINS,ace:'Empoleon',preferredMega:'empoleonmega',pendingMega:true,party:['Staraptor','Houndoom','Empoleon'],doublesExtra:'Gallade'},
 {key:'frontier-darach',name:'Darach',role:'Castle Valet',facility:'castle',rank:'gold',battle:GOLD_WINS,ace:'Empoleon',preferredMega:'empoleonmega',pendingMega:true,party:['Entei','Gallade','Empoleon'],doublesExtra:'Staraptor'},
 {key:'frontier-argenta',name:'Argenta',role:'Hall Matron',facility:'hall',rank:'silver',battle:HALL_SILVER_WINS,ace:'Skarmory',preferredMega:'skarmorymega',party:['Skarmory']},
 {key:'frontier-argenta',name:'Argenta',role:'Hall Matron',facility:'hall',rank:'gold',battle:HALL_GOLD_WINS,ace:'Skarmory',preferredMega:'skarmorymega',party:['Skarmory']}
]);
export function frontierBrain(run){
 const brain=frontierBrains.find(b=>b.facility===run?.facility&&b.battle===run.wins+1);
 if(!brain)return null;
 const party=run.format==='doubles'?[...brain.party.slice(0,-1),brain.doublesExtra,brain.ace]:[...brain.party];
 return {...brain,party};
}
function domeRng(seed){
 let n=seed>>>0;
 return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
}
// One encounter per modern type, plus two Argenta challenges. The committed
// type and deterministic opponent survive technical retries and reloads.
export function chooseHallType(p,type){
 const r=p.run;
 if(r?.facility!=='hall'||r.status!=='halltype'||!hallTypes.includes(type)||r.hallCleared.includes(type)||frontierBrain(r))throw Error('Choose an uncleared Hall type.');
 return {...p,run:{...r,status:'ready',hallType:type}};
}
export function hallOpponent(dex,catalog,run){
 if(!hallTypes.includes(run.hallType)||run.hallCleared.includes(run.hallType))throw Error('Choose a Hall type first.');
 const late=run.wins>=HALL_SILVER_WINS;
 const matches=catalog.filter(p=>(!p.mega||late)&&dex.species.get(p.set.species).types.includes(run.hallType)&&dex.species.get(p.label).types.includes(run.hallType));
 const eligible=matches.filter(p=>p.bst>=(late?450:350));
 const pool=eligible.length?eligible:matches;
 if(!pool.length)throw Error('No eligible Pokémon for '+run.hallType+'.');
 const rng=domeRng((run.hallSeed^Math.imul(run.wins+1,0x85ebca6b)^Math.imul(hallTypes.indexOf(run.hallType)+1,0x9e3779b9))>>>0);
 const selected=pool[Math.floor(rng()*pool.length)];
 return [{...clone(selected.set),level:late?100:90}];
}

// The roulette is committed once per encounter, including Symbol battles.
export const arcadeEvents=Object.freeze([
 {id:'clear',name:'No effect',description:'Battle starts normally.'},
 {id:'playerhp',name:'Player HP reduced',description:'Your team starts at 80% HP.',side:'p1',hp:80},
 {id:'foehp',name:'Opponent HP reduced',description:'The opponent starts at 80% HP.',side:'p2',hp:80},
 {id:'playerspikes',name:'Player Spikes',description:'One layer of Spikes on your field.',side:'p1',hazard:'spikes'},
 {id:'foespikes',name:'Opponent Spikes',description:'One layer of Spikes on the opponent’s field.',side:'p2',hazard:'spikes'},
 {id:'playerrocks',name:'Player Stealth Rock',description:'Stealth Rock on your field.',side:'p1',hazard:'stealthrock'},
 {id:'foerocks',name:'Opponent Stealth Rock',description:'Stealth Rock on the opponent’s field.',side:'p2',hazard:'stealthrock'},
 {id:'rain',name:'Rain',description:'Rain starts the battle for five turns.',weather:'raindance',label:'RainDance'},
 {id:'sun',name:'Harsh sunlight',description:'Sun starts the battle for five turns.',weather:'sunnyday',label:'SunnyDay'},
 {id:'sand',name:'Sandstorm',description:'Sandstorm starts the battle for five turns.',weather:'sandstorm',label:'Sandstorm'},
 {id:'snow',name:'Snow',description:'Snow starts the battle for five turns.',weather:'snowscape',label:'Snowscape'},
 {id:'trickroom',name:'Trick Room',description:'Trick Room starts the battle for five turns.',field:'trickroom',label:'move: Trick Room'}
]);
export function arcadeEvent(run){
 if(run?.facility!=='arcade')return null;
 return arcadeEvents.find(e=>e.id===run.arcadeEvent)||null;
}
export function spinArcade(p){
 const r=p.run;if(r?.facility!=='arcade'||r.status!=='roulette'||r.arcadeEvent!==undefined)throw Error('No unspun Arcade roulette.');
 const rng=domeRng((r.arcadeSeed^Math.imul(r.wins+1,0x9e3779b9))>>>0);
 const selected=arcadeEvents[Math.floor(rng()*arcadeEvents.length)];
 return {...p,run:{...r,status:'ready',arcadeEvent:selected.id}};
}
export function applyArcadeEvent(battle,run){
 const event=arcadeEvent(run);if(!event)return false;
 const target=event.side?battle[event.side]:null;
 if(event.hp)for(const mon of target.pokemon)mon.hp=Math.max(1,Math.floor(mon.maxhp*event.hp/100));
 if(event.hazard){
  const source=battle[event.side==='p1'?'p2':'p1'].pokemon[0];
  target.sideConditions[event.hazard]=battle.initEffectState({id:event.hazard,target,source,sourceSlot:source.getSlot(),layers:1});
  battle.add('-sidestart',target,event.hazard==='spikes'?'Spikes':'move: Stealth Rock');
 }
 // Seed field state before the initial switch, like Pike hazards, so
 // entry abilities and later weather changes use ordinary engine mechanics.
 const source=battle.p1.pokemon[0];
 if(event.weather){
  battle.field.weather=event.weather;
  battle.field.weatherState=battle.initEffectState({id:event.weather,source,sourceSlot:source.getSlot(),duration:5});
  battle.add('-weather',event.label);
 }
 if(event.field){
  battle.field.pseudoWeather[event.field]=battle.initEffectState({id:event.field,source,sourceSlot:source.getSlot(),duration:5});
  battle.add('-fieldstart',event.label);
 }
 battle.add('message','Arcade roulette: '+event.name+' — '+event.description);
 return true;
}

// Door results are generated from the saved seed and stage. Only one door
// can be opened per stage, and a technical retry cannot reroll the room.
const pikeRooms=[
 {id:'clear',hint:'The corridor is strangely quiet.',name:'Safe passage',description:'No special field conditions.'},
 {id:'ambush',hint:'The corridor is strangely quiet.',name:'Ambush',description:'A strong opponent awaits: Hard AI.'},
 {id:'spikes',hint:'You hear a scraping sound.',name:'Spiked floor',description:'Spikes on your side of the field.',hazard:'spikes',side:'p1'},
 {id:'rocks',hint:'You hear a scraping sound.',name:'Rockfall',description:'Stealth Rock on your side of the field.',hazard:'stealthrock',side:'p1'},
 {id:'poison',hint:'A strange smell drifts from the room.',name:'Venom trap',description:'Toxic Spikes on your side of the field.',hazard:'toxicspikes',side:'p1'},
 {id:'advantage',hint:'A strange smell drifts from the room.',name:'Lucky passage',description:'Toxic Spikes on the opposing side of the field.',hazard:'toxicspikes',side:'p2'}
];
export function pikeRoomChoices(run){
 if(run?.facility!=='pike'||frontierBrain(run)||run.status==='complete')return [];
 const rooms=[...pikeRooms],rng=domeRng((run.pikeSeed^Math.imul(run.wins+1,0xc2b2ae35))>>>0);
 for(let i=rooms.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[rooms[i],rooms[j]]=[rooms[j],rooms[i]];}
 return rooms.slice(0,3);
}
export function pikeRoom(run){return pikeRoomChoices(run)[run?.pikeDoor]||null;}
export function choosePikeDoor(p,index){
 if(p.run?.status!=='room'||!int(index,0,2)||!pikeRoomChoices(p.run)[index])throw Error('Choose an unopened Pike door.');
 return {...p,run:{...p.run,status:'ready',pikeDoor:index}};
}
export function applyPikeHazard(battle,run){
 const room=pikeRoom(run);
 if(!room?.hazard)return false;
 // onBegin runs before either side has an active Pokémon. The ordinary
 // move-time addSideCondition path dispatches events that assume active
 // Pokémon. Seed the real side-condition state directly for this room.
 const target=battle[room.side],source=battle[room.side==='p1'?'p2':'p1'].pokemon[0];
 if(target.sideConditions[room.hazard])return false;
 const state={id:room.hazard,target,source,sourceSlot:source.getSlot(),layers:1};
 target.sideConditions[room.hazard]=battle.initEffectState(state);
 const label={spikes:'Spikes',stealthrock:'move: Stealth Rock',toxicspikes:'move: Toxic Spikes'}[room.hazard];
 battle.add('-sidestart',target,label);
 return true;
}
// Compact expedition: one persistent 3x3 map per floor. A tile can reward
// supplies or inflict attrition only on its first visit.
export const PYRAMID_WIDTH=3,PYRAMID_EXIT=8,PYRAMID_MAX_SUPPLIES=4;
export function pyramidFloor(run){
 if(run?.facility!=='pyramid')return [];
 const rng=domeRng((run.pyramidSeed^Math.imul(run.wins+1,0x27d4eb2d))>>>0),middle=['cache','trap','trap','trap','clear','clear','clear'];
 for(let i=middle.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[middle[i],middle[j]]=[middle[j],middle[i]];}
 return ['start',...middle,'exit'];
}
const adjacent=(a,b)=>Math.abs(a%3-b%3)+Math.abs(Math.floor(a/3)-Math.floor(b/3))===1;
export function pyramidNeighbors(run){
 if(!['explore','ready'].includes(run?.status)||run.facility!=='pyramid')return [];
 return Array.from({length:9},(_,i)=>i).filter(i=>adjacent(run.pyramid.position,i));
}
export function movePyramid(p,index){
 const r=p.run;
 if(!int(index,0,8)||!pyramidNeighbors(r).includes(index))throw Error('Choose an adjacent Pyramid tile.');
 const q=r.pyramid,seen=q.visited.includes(index),tile=pyramidFloor(r)[index];
 const next={...q,position:index,visited:seen?[...q.visited]:[...q.visited,index],hp:[...q.hp],notice:seen?'Returned to a cleared tile.':'Explored a quiet passage.'};
 if(!seen&&tile==='cache'){next.supplies=Math.min(PYRAMID_MAX_SUPPLIES,q.supplies+1);next.notice=next.supplies===q.supplies?'Supply bag already full.':'Found one healing supply.';}
 if(!seen&&tile==='trap'){next.hp=next.hp.map(h=>h===0?0:Math.max(1,h-15));next.notice='A trap drains 15% of every team member’s maximum HP.';}
 if(tile==='exit')next.notice=frontierBrain(r)?'Reached the summit chamber. Pyramid King Brandon awaits.':'Found the staircase. Defeat its guardian to ascend.';
 return {...p,run:{...r,pyramid:next,status:tile==='exit'?'ready':'explore'}};
}
export function usePyramidSupply(p,index){
 const r=p.run,q=r?.pyramid;
 if(r?.facility!=='pyramid'||!['explore','ready'].includes(r.status)||!int(index,0,r.team.length-1)||!q.supplies||q.hp[index]>=100&&!q.conditions?.[index])throw Error('No healing supply can be used on that Pokémon.');
 return {...p,run:{...r,pyramid:{...q,supplies:q.supplies-1,hp:q.hp.map((h,i)=>i===index?Math.min(100,h+50):h),conditions:carriedStatuses(q.conditions,r.team.length,[index]),notice:'Restored up to 50% maximum HP and cured status on '+r.team[index].species+'.'}}};
}
// The stored HP is a rounded-down integer percent. Restore with ceil so
// saving and restoring without taking damage cannot repeatedly drain HP.
// Store references to the original simulator party, not its reordered active
// slots, so Mega Evolution, switching and Transform cannot misattribute HP.
export function pyramidSurvivors(run){return (run?.pyramid?.hp||[]).flatMap((hp,i)=>hp>0?[i]:[]);}
export function applyPyramidHealth(battle,run){
 if(run?.facility!=='pyramid')return [];
 const party=battle.p1.pokemon.filter(mon=>!mon.fainted),indices=pyramidSurvivors(run);
 if(party.length!==indices.length)throw Error('Pyramid party size changed.');
 party.forEach((mon,i)=>{mon.hp=Math.max(1,Math.ceil(mon.maxhp*run.pyramid.hp[indices[i]]/100));});
 return applyCarriedStatuses(battle,party,indices,run.pyramid.conditions,run.team.length);
}
export function pyramidHealthSnapshot(party,run=null){
 const hp=party.map(mon=>mon.hp<=0||mon.fainted?0:Math.max(1,Math.min(100,Math.floor(100*mon.hp/mon.maxhp))));
 if(!run)return hp;
 const result=[...run.pyramid.hp];pyramidSurvivors(run).forEach((slot,i)=>{result[slot]=hp[i];});return result;
}
// Castle uses a bounded, run-local CP budget. Health and scouting are
// committed before a battle; a technical retry preserves both purchases.
export const CASTLE_START_CP=10,CASTLE_MAX_CP=200;
export const CASTLE_COSTS=Object.freeze({heal:5,revive:10,scout:4});
export function castleSurvivors(run){return (run?.castle?.hp||[]).flatMap((hp,i)=>hp>0?[i]:[]);}
export function castlePurchase(p,service,index){
 const r=p.run,q=r?.castle,cost=CASTLE_COSTS[service];
 if(r?.facility!=='castle'||r.status!=='ready'||!Object.hasOwn(CASTLE_COSTS,service)||q.cp<cost)throw Error('Castle service unavailable or insufficient CP.');
 const next={...q,cp:q.cp-cost,hp:[...q.hp]};
 if(service==='scout'){
  if(q.scouted)throw Error('This opponent has already been scouted.');
  next.scouted=true;
 }else{
  if(!int(index,0,r.team.length-1))throw Error('Choose a team member.');
  const hp=q.hp[index];
  if(service==='heal'&&(hp===0||hp===100&&!q.conditions?.[index])||service==='revive'&&hp!==0)throw Error('That Pokémon does not need this service.');
  next.hp[index]=service==='revive'?50:Math.min(100,hp+50);
  next.conditions=carriedStatuses(q.conditions,r.team.length,[index]);
 }
 return {...p,run:{...r,castle:next}};
}
export function applyCastleHealth(battle,run){
 if(run?.facility!=='castle')return [];
 const party=battle.p1.pokemon.filter(mon=>!mon.fainted),indices=castleSurvivors(run);
 if(party.length!==indices.length)throw Error('Castle party size changed.');
 party.forEach((mon,i)=>{mon.hp=Math.max(1,Math.ceil(mon.maxhp*run.castle.hp[indices[i]]/100));});
 return applyCarriedStatuses(battle,party,indices,run.castle.conditions,run.team.length);
}
export function castleHealthSnapshot(party,run){
 const hp=pyramidHealthSnapshot(party),result=[...run.castle.hp];
 castleSurvivors(run).forEach((slot,i)=>{result[slot]=hp[i];});return result;
}
export const castleWinPoints=hp=>8+2*hp.filter(h=>h>0).length;

export const domeRoundNames=['Round of 16','Quarterfinal','Semifinal','Final'];
export const domeEntrantName=n=>n===0?'Player':n===16?'Dome Ace Tucker':'Dome Trainer '+String(n).padStart(2,'0');
export function domeBracket(run){
 if(run?.facility!=='dome')return null;
 const complete=run.status==='complete',tournament=Math.min(3,Math.floor(run.wins/DOME_ROUNDS)),played=complete?DOME_ROUNDS:run.wins%DOME_ROUNDS;
 const rng=domeRng((run.domeSeed^Math.imul(tournament+1,0x9e3779b9))>>>0);
 const boss=tournament===1||tournament===3;
 const ids=Array.from({length:15},(_,i)=>i+1);
 if(boss)ids[14]=16;
 // Player and Tucker start in opposite halves. Shuffle all other entrants.
 const others=boss?ids.slice(0,-1):ids;
 for(let i=others.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[others[i],others[j]]=[others[j],others[i]];}
 let entries=[0,...others,...(boss?[16]:[])],rounds=[],opponent=null;
 for(let r=0;r<DOME_ROUNDS;r++){
  if(r>played){rounds.push({name:domeRoundNames[r],matches:[]});continue;}
  const matches=[],next=[];
  for(let i=0;i<entries.length;i+=2){
   const a=entries[i],b=entries[i+1],player=a===0||b===0;
   let winner=null;
   if(r<played)winner=player?0:a===16||b===16?16:rng()<.5?a:b;
   else if(player){opponent=a===0?b:a;if(run.status==='failed')winner=opponent;}
   matches.push({a,b,winner});next.push(winner);
  }
  rounds.push({name:domeRoundNames[r],matches});
  if(r===played)continue;
  entries=next;
 }
 return {tournament:tournament+1,round:Math.min(played+1,DOME_ROUNDS),rounds,opponent,champion:complete?0:null};
}
export function frontierOpponentName(run){
 const brain=frontierBrain(run);if(brain)return brain.name;
 return run.facility==='hall'?(run.hallType||'Type')+' Hall opponent':run.facility==='dome'?domeEntrantName(domeBracket(run).opponent):frontierFacility(run.facility).name+' opponent '+(run.wins+1);
}
// Derive a stable per-encounter seed from the run ID for older facilities as
// well. No migration is required for existing saves without a facility seed.
function frontierRunSeed(run){
 let n=2166136261;for(const ch of String(run.id||'')){n=Math.imul(n^ch.charCodeAt(0),16777619);}
 return (n^Math.imul(run.wins+1,0x85ebca6b))>>>0;
}
export function frontierOpponentTeam(Dex,dex,catalog,run,rng=Math.random){
 const brain=frontierBrain(run);
 if(run.facility==='hall'&&!brain)return hallOpponent(dex,catalog,run);
 if(!brain)return randomTeam(catalog,frontierSize(run.format),run.facility==='dome'?domeRng((run.domeSeed^Math.imul(run.wins+1,0x85ebca6b))>>>0):run.facility==='pike'?domeRng((run.pikeSeed^Math.imul(run.wins+1,0x85ebca6b)^Math.imul((run.pikeDoor??0)+1,0x9e3779b9))>>>0):run.facility==='pyramid'?domeRng((run.pyramidSeed^Math.imul(run.wins+1,0x85ebca6b))>>>0):run.facility==='arcade'?domeRng((run.arcadeSeed^Math.imul(run.wins+1,0x85ebca6b))>>>0):run.facility==='castle'?domeRng((run.castleSeed^Math.imul(run.wins+1,0x85ebca6b))>>>0):run.id?domeRng(frontierRunSeed(run)):rng,null,{rarityWeighted:true});
 const missing=trainerAceMega(brain,catalog)==='none';
 if(missing&&!brain.pendingMega)throw Error(brain.name+"'s assigned Mega is unavailable.");
 // Only a specifically reserved, unreleased Brain ace may use zero Mega slots.
 // The assigned Mega is selected automatically as soon as its build is released.
 return normalizeTeam(dex,makeTrainerTeam(Dex,dex,catalog,brain),run.format,missing&&brain.pendingMega,run.facility);
}
export const frontierFacility=k=>facilities.find(f=>f.id===k);
export const frontierRecordKey=(facility,format)=>facility+':'+format;
const clone=x=>JSON.parse(JSON.stringify(x));
const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const int=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
const str=x=>typeof x==='string'&&x.length>0&&x.length<=150;
const safeId=x=>typeof x==='string'&&/^[a-z0-9]+$/.test(x);
const validSet=s=>obj(s)&&str(s.species)&&Array.isArray(s.moves)&&s.moves.length>=1&&s.moves.length<=4&&s.moves.every(str);
const validTeam=(team,format,facility)=>Array.isArray(team)&&team.length===frontierSize(format,facility)&&team.every(validSet)&&new Set(team.map(s=>id(s.species))).size===team.length;
export const freshFrontier=()=>({version:1,run:null,records:{}});
const recordKeys=facilities.flatMap(f=>frontierFormatsFor(f.id).map(format=>frontierRecordKey(f.id,format)));
export const frontierActive=p=>['choose','ready','exchange','room','explore','roulette','halltype','battle'].includes(p?.run?.status);
export function validFrontier(p,{allowBattle=false}={}){
 if(!obj(p)||p.version!==1||!obj(p.records)||!Object.entries(p.records).every(([k,r])=>{
  if(!recordKeys.includes(k)||!obj(r)||!int(r.best,0,frontierThresholds(k.split(':')[0]).gold))return false;
  const format=k.split(':')[1];
  for(const [rank,threshold] of Object.entries(frontierThresholds(k.split(':')[0]))){
   const entry=r[rank];if(entry==null){if(r.best>=threshold)return false;continue;}
   if(r.best<threshold||!obj(entry)||!str(entry.date)||!Number.isFinite(Date.parse(entry.date))||!Array.isArray(entry.team)||entry.team.length!==frontierSize(format,k.split(':')[0])||!entry.team.every(safeId)||new Set(entry.team).size!==entry.team.length||!(entry.mega===null||safeId(entry.mega)))return false;
  }
  return true;
 }))return false;
 if(p.run===null)return true;
 const r=p.run;if(!obj(r)||!str(r.id)||!frontierFacility(r.facility)||!frontierFormatsFor(r.facility).includes(r.format)||!int(r.wins,0,frontierThresholds(r.facility).gold)||!['choose','ready','exchange','room','explore','roulette','halltype','failed','complete',...(allowBattle?['battle']:[])].includes(r.status)||!Array.isArray(r.offers)||!(r.mega===null||safeId(r.mega)))return false;
 if(r.facility==='dome'?!int(r.domeSeed,0,0xffffffff):r.domeSeed!==undefined)return false;
 if(r.facility==='hall'){
  const count=r.wins-Number(r.wins>=HALL_SILVER_WINS)-Number(r.wins>=HALL_GOLD_WINS);
  if(!int(r.hallSeed,0,0xffffffff)||!Array.isArray(r.hallCleared)||r.hallCleared.length!==count||new Set(r.hallCleared).size!==count||!r.hallCleared.every(x=>hallTypes.includes(x))||r.hallType!==undefined&&(!hallTypes.includes(r.hallType)||r.hallCleared.includes(r.hallType))||!['halltype','ready','battle','complete','failed'].includes(r.status))return false;
  if(r.status==='halltype'&&(r.hallType!==undefined||frontierBrain(r)))return false;
  if(['ready','battle'].includes(r.status)&&(frontierBrain(r)?r.hallType!==undefined:!hallTypes.includes(r.hallType)))return false;
  if(r.status==='complete'&&r.hallType!==undefined)return false;
 }else if(r.hallSeed!==undefined||r.hallCleared!==undefined||r.hallType!==undefined||r.status==='halltype')return false;
 if(r.facility==='castle'){
  const q=r.castle;if(!int(r.castleSeed,0,0xffffffff)||!obj(q)||!int(q.cp,0,CASTLE_MAX_CP)||!Array.isArray(q.hp)||q.hp.length!==frontierSize(r.format)||!q.hp.every(h=>int(h,0,100))||!validCarriedStatuses(q.conditions,frontierSize(r.format))||q.conditions?.some((s,i)=>s!==null&&q.hp[i]===0)||typeof q.scouted!=='boolean'||!int(q.lastEarned,0,16)||!['ready','battle','complete','failed'].includes(r.status))return false;
 }else if(r.castleSeed!==undefined||r.castle!==undefined)return false;
 if(r.facility==='arcade'){
  if(!int(r.arcadeSeed,0,0xffffffff)||r.arcadeEvent!==undefined&&!arcadeEvent(r))return false;
  if(r.status==='roulette'&&r.arcadeEvent!==undefined)return false;
  if(['ready','battle'].includes(r.status)&&!arcadeEvent(r))return false;
  if(r.status==='complete'&&r.arcadeEvent!==undefined)return false;
  if(!['roulette','ready','battle','failed','complete'].includes(r.status))return false;
 }else if(r.arcadeSeed!==undefined||r.arcadeEvent!==undefined||r.status==='roulette')return false;
 if(r.facility==='pike'){
  if(!int(r.pikeSeed,0,0xffffffff)||r.pikeDoor!==undefined&&!int(r.pikeDoor,0,2))return false;
  if(r.status==='room'&&(frontierBrain(r)||r.pikeDoor!==undefined))return false;
  if(['ready','battle'].includes(r.status)&&(frontierBrain(r)?r.pikeDoor!==undefined:!int(r.pikeDoor,0,2)))return false;
  if(r.status==='complete'&&r.pikeDoor!==undefined)return false;
 }else if(r.pikeSeed!==undefined||r.pikeDoor!==undefined||r.status==='room')return false;
 if(r.facility==='pyramid'){
  const q=r.pyramid;
  if(!int(r.pyramidSeed,0,0xffffffff)||!obj(q)||!int(q.position,0,8)||!int(q.supplies,0,PYRAMID_MAX_SUPPLIES)||!Array.isArray(q.hp)||q.hp.length!==frontierSize(r.format)||!q.hp.every(h=>int(h,0,100))||!validCarriedStatuses(q.conditions,frontierSize(r.format))||q.conditions?.some((s,i)=>s!==null&&q.hp[i]===0)||!Array.isArray(q.visited)||!q.visited.includes(0)||!q.visited.includes(q.position)||new Set(q.visited).size!==q.visited.length||!q.visited.every(i=>int(i,0,8))||!str(q.notice))return false;
  if(r.status==='explore'&&q.position===PYRAMID_EXIT)return false;
  if(['ready','battle','complete'].includes(r.status)&&q.position!==PYRAMID_EXIT)return false;
  if(!['explore','ready','battle','complete','failed'].includes(r.status))return false;
 }else if(r.pyramid!==undefined||r.pyramidSeed!==undefined||r.status==='explore')return false;
 if(r.status==='exchange'){
  if(r.facility!=='factory'||!int(r.wins,1,GOLD_WINS-1)||!validTeam(r.exchange?.opponent,r.format))return false;
 }else if(r.exchange!==undefined)return false;
 if(r.status==='choose')return r.facility==='factory'&&r.wins===0&&r.team===null&&r.mega===null&&r.offers.length===3&&r.offers.every(t=>validTeam(t,r.format));
 if(r.offers.length!==0)return false;
 if(r.team===null)return r.status==='failed'&&r.wins===0&&r.mega===null;
 return validTeam(r.team,r.format,r.facility)&&(r.status==='complete'?r.wins===frontierThresholds(r.facility).gold:r.wins<frontierThresholds(r.facility).gold);
}
export function loadFrontier(raw,canResume=()=>false){
 try{const p=JSON.parse(raw);if(validFrontier(p,{allowBattle:true})){
  if(p.run?.status==='battle'&&!canResume(p.run))p.run={...p.run,status:'failed',reason:'Battle interrupted; streak ended.'};
  return p;
 }}catch{}return freshFrontier();
}
function normalizeTeam(dex,team,format,allowNoMega=false,facility){
 if(!validTeam(team,format,facility))throw Error('Choose exactly '+frontierSize(format,facility)+' distinct Pokémon.');
 const megaCount=team.filter(s=>occupiesMegaSlot(dex,s)).length;
 if(megaCount!==1&&!(allowNoMega&&megaCount===0))throw Error('Frontier teams require exactly one Mega or Primal slot.');
 return clone(team).map(s=>({...s,level:100}));
}
const runID=()=>globalThis.crypto?.randomUUID?.()||'frontier-'+Date.now()+'-'+Math.random().toString(36).slice(2);
export function beginFrontier(p,dex,catalog,{facility,format,team=null,rng=Math.random}){
 if(frontierActive(p))throw Error('Finish or abandon the current Frontier streak first.');
 if(!frontierFacility(facility)||!frontierFormatsFor(facility).includes(format))throw Error('Choose a valid Frontier facility and format.');
 const base={id:runID(),facility,format,wins:0,mega:null,reason:'',offers:[],team:null};
 if(facility!=='factory'){
  const locked=normalizeTeam(dex,team,format,facility==='hall',facility);
  return {...p,run:{...base,status:facility==='pike'?'room':facility==='pyramid'?'explore':facility==='arcade'?'roulette':facility==='hall'?'halltype':'ready',team:locked,mega:facility==='hall'&&!locked.some(s=>occupiesMegaSlot(dex,s))?null:megaID(dex,catalog,locked),...(facility==='pyramid'?{pyramid:{position:0,visited:[0],hp:locked.map(()=>100),conditions:locked.map(()=>null),supplies:2,notice:'Entered the Pyramid.'}}:{}),...(facility==='castle'?{castle:{cp:CASTLE_START_CP,hp:locked.map(()=>100),conditions:locked.map(()=>null),scouted:false,lastEarned:0}}:{}),...(facility==='hall'?{hallCleared:[]}:{}),...(['dome','pike','pyramid','arcade','castle','hall'].includes(facility)?{[facility+'Seed']:Math.floor(Math.max(0,Math.min(1-Number.EPSILON,rng()))*4294967296)}:{})}};
 }
 const offers=Array.from({length:3},()=>normalizeTeam(dex,randomTeam(catalog,frontierSize(format),rng,null,{rarityWeighted:true}),format));
 return {...p,run:{...base,status:'choose',offers}};
}
function megaID(dex,catalog,team){
 const set=team.find(s=>occupiesMegaSlot(dex,s));
 const p=catalog.find(p=>p.mega&&id(p.set.species)===id(set?.species)&&id(p.set.item)===id(set?.item)&&(p.id!=='rayquazamega'||set.moves.some(m=>id(m)==='dragonascent')));
 if(!p)throw Error('Frontier Mega form not available.');
 return p.id;
}
export function chooseRental(p,dex,catalog,index){
 const r=p.run;if(r?.status!=='choose'||!int(index,0,2))throw Error('Choose an offered rental team.');
 const team=normalizeTeam(dex,r.offers[index],r.format);
 return {...p,run:{...r,status:'ready',team,mega:megaID(dex,catalog,team),offers:[]}};
}
// Only the exact opponent defeated in the last battle is eligible. Copy the
// original set, including its item, nature and moves, never battle mutations.
function exchangedTeam(Dex,dex,catalog,r,outgoing,incoming){
 if(r?.status!=='exchange'||!int(outgoing,0,r.team.length-1)||!int(incoming,0,r.exchange.opponent.length-1))throw Error('Choose an available rental exchange.');
 const team=normalizeTeam(dex,r.team.map((s,i)=>i===outgoing?r.exchange.opponent[incoming]:s),r.format);
 requireValidTeam(Dex,dex,team);
 return {team,mega:megaID(dex,catalog,team)};
}
export function frontierExchangeChoices(Dex,dex,catalog,run){
 if(run?.status!=='exchange')return [];
 const options=[];
 for(let outgoing=0;outgoing<run.team.length;outgoing++)for(let incoming=0;incoming<run.exchange.opponent.length;incoming++){
  try{exchangedTeam(Dex,dex,catalog,run,outgoing,incoming);options.push({outgoing,incoming});}catch{}
 }
 return options;
}
export function resolveFrontierExchange(p,Dex,dex,catalog,choice=null){
 const r=p.run;if(r?.status!=='exchange')throw Error('No rental exchange is pending.');
 const {exchange,...rest}=r;
 const replacement=choice===null?{}:exchangedTeam(Dex,dex,catalog,r,choice.outgoing,choice.incoming);
 return {...p,run:{...rest,...replacement,status:'ready',reason:''}};
}
export function enterFrontier(p){
 if(p.run?.status!=='ready')throw Error('No Frontier battle is ready.');
 if((p.run.facility==='pyramid'&&pyramidSurvivors(p.run).length<minimumSurvivors(p.run.format))||(p.run.facility==='castle'&&!castleSurvivors(p.run).length))throw Error('Revive a teammate before beginning this battle.');
 return {...p,run:{...p.run,status:'battle'}};
}
export const frontierDifficulty=r=>r.wins>=frontierThresholds(r.facility).silver-1||pikeRoom(r)?.id==='ambush'?'hard':'normal';
export function finishFrontier(p,outcome,date=new Date().toISOString(),opponent=null,pyramidHP=null,conditions=undefined){
 const r=p.run;if(r?.status!=='battle')return p;
 if(outcome==='error')return {...p,run:{...r,status:'ready',reason:'Technical error; retry this battle.'}};
 if(outcome!=='win')return {...p,run:{...r,status:'failed',reason:outcome==='forfeit'?'Streak forfeited.':outcome==='draw'?'Draw ended the streak.':'Streak ended in defeat.'}};
 const wins=r.wins+1,key=frontierRecordKey(r.facility,r.format),record={best:0,...p.records[key]},next={...record,best:Math.max(record.best,wins)};
 const {silver,gold}=frontierThresholds(r.facility),snapshot=()=>({date,team:r.team.map(s=>id(s.species)),mega:r.mega});
 if(wins===silver&&!next.silver)next.silver=snapshot();
 if(wins===gold&&!next.gold)next.gold=snapshot();
 // Snapshot the team that actually earned the Symbol before any exchange.
 const exchange=r.facility==='factory'&&wins<GOLD_WINS&&validTeam(opponent,r.format)?{opponent:clone(opponent)}:null;
 const {pikeDoor,arcadeEvent:discardedArcadeEvent,hallType:completedHallType,...rest}=r;
 const hall=r.facility==='hall'?{hallCleared:completedHallType?[...r.hallCleared,completedHallType]:[...r.hallCleared]}:null;
 const expedition=r.facility==='pyramid',hp=expedition&&Array.isArray(pyramidHP)&&pyramidHP.length===r.team.length&&pyramidHP.every(h=>int(h,0,100))?pyramidHP:r.pyramid?.hp;
 const castleHP=r.facility==='castle'?(Array.isArray(pyramidHP)&&pyramidHP.length===r.team.length&&pyramidHP.every(h=>int(h,0,100))?pyramidHP:r.castle.hp):null;
 const earned=castleHP?castleWinPoints(castleHP):0,castle=castleHP?{hp:[...castleHP],conditions:carriedStatuses(conditions??r.castle.conditions,r.team.length,castleHP.flatMap((h,i)=>h===0?[i]:[])),cp:Math.min(CASTLE_MAX_CP,r.castle.cp+earned),lastEarned:Math.min(earned,CASTLE_MAX_CP-r.castle.cp),scouted:false}:null;
 const pyramid=expedition?{...r.pyramid,hp:[...hp],conditions:carriedStatuses(conditions??r.pyramid.conditions,r.team.length,hp.flatMap((h,i)=>h===0?[i]:[])),...(wins===gold?{notice:'Reached the top of the Pyramid.'}:{position:0,visited:[0],notice:'Ascended to the next floor. HP carries over.'})}:null;
 return {...p,records:{...p.records,[key]:next},run:{...rest,wins,status:wins===gold?'complete':exchange?'exchange':expedition?'explore':r.facility==='arcade'?'roulette':r.facility==='hall'&&!frontierBrain({...r,wins})?'halltype':r.facility==='pike'&&!frontierBrain({...r,wins})?'room':'ready',reason:'',...(exchange?{exchange}:{}),...(pyramid?{pyramid}:{}),...(castle?{castle}:{}),...(hall||{})}};
}
export function abandonFrontier(p){
 if(!frontierActive(p)||p.run.status==='battle')throw Error('No idle Frontier streak to abandon.');
 const {exchange,...run}=p.run;
 return {...p,run:{...run,status:'failed',offers:[],reason:'Streak abandoned.'}};
}
export function frontierRewardSources(p){
 const out=[];
 for(const f of facilities)for(const format of frontierFormatsFor(f.id)){
  const key=frontierRecordKey(f.id,format),record=p?.records?.[key];
  for(const rank of ['silver','gold']){
   const entry=record?.[rank];if(!entry)continue;
   out.push({key:'frontier:'+key+':'+rank,label:f.name+' · '+format+' · '+(rank==='silver'?'Silver':'Gold')+' Symbol',team:[...entry.team],mega:entry.mega,pokemon:rank==='silver'?1:2,megas:1});
  }
 }
 return out;
}
export const frontierSymbolCount=p=>frontierRewardSources(p).length;

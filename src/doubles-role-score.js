// Role-aware Doubles selection. Use the pinned Doubles source roles first;
// fallback sets preserve defining moves rather than blindly replacing setup.
import {id} from './roster.js';
export const protectedDoubles=new Set([
 'venusaurmega','charizardmegax','charizardmegay','blastoisemega','butterfreemega','beedrillmega','pidgeotmega','raticatemega','fearowmega','arbokmega','sandslashmega','nidoqueenmega','nidokingmega','ninetalesmega','wigglytuffmega','vileplumemega','parasectmega','venomothmega','persianmega','golduckmega','arcaninemega','poliwrathmega','victreebelmega','tentacruelmega','alakazammega','machampmega','golemmega','rapidashmega','dodriomega','dewgongmega','mukmega','cloystermega','hypnomega','kinglermega','electrodemega','exeggutormega','marowakmega','hitmonleemega','hitmonchanmega','weezingmega','seakingmega','mrmimemega','jynxmega','taurosmega','laprasmega','dittomega','vaporeonmega','flareonmega','omastarmega','kabutopsmega','snorlaxmega','articunomega','zapdosmega','moltresmega','mewmega','typhlosionmega','furretmega','noctowlmega','ledianmega','ariadosmega','crobatmega','lanturnmega','xatumega','bellossommega','azumarillmega','sudowoodomega','politoedmega','jumpluffmega','sunfloramega','quagsiremega','espeonmega','umbreonmega','slowkingmega','unownmega','wobbuffetmega','forretressmega','granbullmega','qwilfishmega','shucklemega','magcargomega','corsolamega','octillerymega','delibirdmega','mantinemega','kingdramega','donphanmega','smearglemega','hitmontopmega','miltankmega','blisseymega','raikoumega','enteimega','suicunemega','lugiamega','hoohmega','celebimega','mightyenamega','linoonemega','beautiflymega','dustoxmega','ludicolomega','shiftrymega','swellowmega','pelippermega','masquerainmega','breloommega','slakingmega','ninjaskmega','shedinjamega','exploudmega','hariyamamega','delcattymega','pluslemega','minunmega','volbeatmega','illumisemega','swalotmega','wailordmega','torkoalmega','grumpigmega','spindamega','flygonmega','cacturnemega','zangoosemega','sevipermega','lunatonemega','solrockmega','whiscashmega','crawdauntmega','claydolmega','cradilymega','armaldomega','miloticmega','castformmega','kecleonmega','tropiusmega','pheromosa','zygardemega'
]);
const guard=new Set(['protect','detect','spikyshield','kingsshield','banefulbunker','obstruct','silktrap','burningbulwark']);
const setup=new Set(['quiverdance','dragondance','swordsdance','nastyplot','calmmind','bulkup','coil','shellsmash','bellydrum','growth','shiftgear','victorydance','takeheart','irondefense','clangoroussoul']);
const recovery=new Set(['recover','roost','softboiled','slackoff','shoreup','strengthsap','synthesis','moonlight','morningsun','milkdrink','healorder','wish']);
const disruption=new Set(['spore','sleeppowder','willowisp','thunderwave','glare','taunt','encore','haze','clearsmog','yawn','disable','imprison']);
const speedControl=new Set(['tailwind','trickroom','icywind','electroweb','thunderwave','glare','bulldoze','stringshot']);
const allySupport=new Set(['followme','ragepowder','helpinghand','wideguard','quickguard','pollenpuff','healpulse','floralhealing','lifedew','decorate','coaching','lunarblessing','afteryou']);
const pivot=new Set(['uturn','voltswitch','flipturn','partingshot']);
const lowValue=new Set(['stealthrock','spikes','toxicspikes','stickyweb','defog','rapidspin','toxic','substitute','rest','sleeptalk','memento','dragon tail'.replace(' ',''),'roar','whirlwind']);
const damage=m=>m.category==='Physical'||m.category==='Special';
const slowNature=new Set(['Brave','Quiet','Relaxed','Sassy']);
const lockedItem=s=>['choiceband','choicespecs','choicescarf','assaultvest'].includes(id(s));
export function doublesRoleBonus(ms,form,role,ability,item){
 const a=id(ability),ids=new Set(ms.map(m=>m.id)),bs=form.baseStats,hasAny=set=>[...ids].some(k=>set.has(k));
 const support=/support/i.test(role),setupRole=/setup|sweeper/i.test(role),bulky=/bulky|support|protect/i.test(role);
 let value=0;
 if(setupRole)value+=hasAny(setup)?19:-40;
 if(/protect/i.test(role)&&!lockedItem(item))value+=hasAny(guard)?20:-22;
 if(support){
  const tools=ms.filter(m=>allySupport.has(m.id)||speedControl.has(m.id)||disruption.has(m.id)||m.id==='fakeout'||pivot.has(m.id));
  value+=tools.length*10+(tools.length>=2?12:-12);
  if(hasAny(allySupport))value+=9;
  if(hasAny(speedControl))value+=9;
 }
 for(const m of ms){
  if(m.target==='allAdjacentFoes'&&damage(m))value+=7;
  if(m.target==='allAdjacent'&&damage(m))value-=12;
  if(lowValue.has(m.id))value-=m.id==='rest'&&ids.has('sleeptalk')?0:17;
  if(m.id==='fakeout')value+=a==='technician'?18:13;
  if(pivot.has(m.id)&&a==='intimidate')value+=12;
  if(recovery.has(m.id)&&bulky)value+=6;
  if(m.id==='strengthsap'&&a==='triage')value+=20;
  if(m.id==='trickroom')value+=bs.spe<=70?12:bs.spe>=100?-9:2;
  if(m.id==='tailwind')value+=bs.spe>=80||a==='prankster'?9:2;
  if(m.id==='followme'||m.id==='ragepowder')value+=support?18:bs.hp+Math.min(bs.def,bs.spd)>=150?10:2;
  if(m.id==='grassyglide'&&a==='grassysurge')value+=18;
  if(m.id==='expandingforce'&&a==='psychicsurge')value+=22;
  if(m.id==='fakeout'&&a==='psychicsurge')value-=30;
  if(m.id==='blizzard'&&a==='snowwarning'||m.id==='hurricane'&&a==='drizzle'||m.id==='thunder'&&a==='drizzle')value+=15;
  if(m.id==='hurricane'&&a==='drought')value-=28;
 }
 if(a==='intimidate'&&ids.has('fakeout'))value+=6;
 if(a==='prankster'&&hasAny(speedControl))value+=8;
 return value;
}

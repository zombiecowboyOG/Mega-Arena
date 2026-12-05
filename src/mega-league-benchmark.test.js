// One Mega at a time, 100 six-member battles in each format.
// The fixed opponent panel is drawn reproducibly from the complete released
// roster; all focus Megas face the same panel, including valid mirror matches.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {Dex} from '@pkmn/sim';
import {customMegas,id,makeMod} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {complementaryTeam} from './team-modes.js';
import {simulateBattle,summarize} from './playtest.js';
import {requireValidTeam} from './validation.js';
import {intendedRole} from './role-metrics.js';
import {createDreadPatternMetrics,summarizeDreadPattern} from './dread-pattern-metrics.js';
import {createIronCurlMetrics,summarizeIronCurl} from './iron-curl-metrics.js';
import {createFriendGuardMetrics,summarizeFriendGuard} from './friend-guard-metrics.js';
import {createFluffyMetrics,summarizeFluffy} from './fluffy-metrics.js';
import {createTriageMetrics,summarizeTriage} from './triage-metrics.js';
import {createDeadHostMetrics,summarizeDeadHost} from './dead-host-metrics.js';
import {createTintedLensMetrics,summarizeTintedLens} from './tinted-lens-metrics.js';
import {createStakeoutMetrics,summarizeStakeout} from './stakeout-metrics.js';
import {createOpeningMetrics,summarizeOpening} from './opening-metrics.js';
import {createBruiserMetrics,summarizeBruiser} from './bruiser-metrics.js';
import {trickRoomPair,cresseliaSet,createRoomMetrics,summarizeRoom} from './poliwrath-room.js';
import {createPoisonMetrics,summarizePoison} from './poison-metrics.js';
import {feedingGround} from './feeding-ground-trial.js';
const focusIds=(process.env.MEGA_LEAGUE_FOCUS||'charizardmegay,blastoisemega').split(',').map(s=>s.trim()).filter(Boolean);
function rng(seed){return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};}
function shuffled(xs,random){const out=[...xs];for(let i=out.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;}
for(const focusId of focusIds){
const reportPath=new URL('../reports/league-v1-'+focusId+'.json',import.meta.url);
test('Complementary-team league benchmark: '+focusId,{timeout:300000,skip:!process.env.MEGA_LEAGUE_FOCUS&&existsSync(reportPath)},async()=>{
 const variant=focusId==='dugtriomega'?process.env.MEGA_LEAGUE_DUGTRIO_ABILITY:null;
 const feedingTrial=focusId==='parasectmega'?process.env.MEGA_LEAGUE_PARASECT_ABILITY:null;
 if(feedingTrial)assert.ok(['Dead Host','Feeding Ground'].includes(feedingTrial));
 const mod=makeMod(Dex);
 if(feedingTrial==='Feeding Ground'){
  mod.Abilities.feedingground=feedingGround;
  mod.Pokedex.parasectmega={...mod.Pokedex.parasectmega,abilities:{0:'Feeding Ground'}};
 }
 if(variant){
  assert.ok(['Arena Trap','Mold Breaker'].includes(variant));
  assert.equal(mod.Pokedex.dugtriomega.abilities[0],'Mold Breaker');
  mod.Pokedex.dugtriomega={...mod.Pokedex.dugtriomega,abilities:{0:variant}};
 }
 const dex=Dex.mod('megaarena',mod),singles=buildCatalog(Dex,dex),custom=new Set(customMegas.map(m=>id(m.name)));
 if(variant)assert.equal(dex.species.get('Dugtrio-Mega').abilities[0],variant);
 const megas=singles.filter(p=>p.mega);
 const focus=megas.find(p=>p.id===focusId);assert.ok(focus,'Unknown released Mega');
 // Preserve the already-tested V2 opponent panel even when new Megas are added or deferred.
 const panel=["pidgeotmega","blazikenmega","garchompmegaz","manectricmega","ampharosmega","gardevoirmega","charizardmegax","dragalgemega","slowbromega","salamencemega","greninjamega","emboarmega","scraftymega","venusaurmega","absolmegaz","venomothmega","dugtriomega","machampmega","golemmega","tentacruelmega"];
 assert.ok(panel.every(key=>megas.some(p=>p.id===key)),'V2 opponent panel must remain playable');
 assert.equal(panel.length,20);
 const panelReport={focus:focusId,roster:megas.length,panel,method:'15 official and 5 custom opponents; 5 battles per opponent; fixed seeds; Hard vs Hard; six-member complementary teams'};
 const reportDir=process.env.MEGA_LEAGUE_OUTPUT_DIR;
 if(reportDir){mkdirSync(reportDir,{recursive:true});writeFileSync(join(reportDir,focusId+'-panel.json'),JSON.stringify(panelReport)+'\n');}
 console.log('LEAGUE_PANEL '+JSON.stringify(panelReport));
 for(const [format,builds] of [['singles',singles],['doubles',doublesCatalog(Dex,dex,singles)]]){
  if(process.env.MEGA_LEAGUE_FORMAT&&process.env.MEGA_LEAGUE_FORMAT!==format)continue;
  const original=builds.find(p=>p.id===focusId),offset=format==='doubles'?100000:0;
  const mothTrial=focusId==='venomothmega'&&format==='doubles'?process.env.MEGA_LEAGUE_VENOMOTH_PARTNER:null;
  if(mothTrial)assert.ok(['control','forced-lead','clefairy','incineroar'].includes(mothTrial));
  const ratTrial=focusId==='raticatemega'&&format==='singles'?process.env.MEGA_LEAGUE_RATICATE_PARTNER:null;
  if(ratTrial)assert.ok(['control','corviknight'].includes(ratTrial));
  const snakeTrial=focusId==='arbokmega'&&format==='singles'?process.env.MEGA_LEAGUE_ARBOK_VARIANT:null;
  if(snakeTrial)assert.ok(['control','accurate','bulky'].includes(snakeTrial));
  const queenTrial=focusId==='nidoqueenmega'&&format==='singles'?process.env.MEGA_LEAGUE_NIDOQUEEN_VARIANT:null;
  if(queenTrial)assert.ok(['control','coverage','bulky-attacker'].includes(queenTrial));
  const roomTrial=focusId==='poliwrathmega'&&format==='doubles'?process.env.MEGA_LEAGUE_POLIWRATH_VARIANT:null;
  const parasite=focusId==='parasectmega'&&format==='doubles'?process.env.MEGA_LEAGUE_PARASECT_VARIANT:null;
  if(parasite)assert.ok(['control','trick-room'].includes(parasite));
  const defensiveParasect=focusId==='parasectmega'&&format==='doubles'&&process.env.MEGA_LEAGUE_PARASECT_DEFENSIVE==='1';
  const setupVenomoth=focusId==='venomothmega'&&format==='doubles'&&process.env.MEGA_LEAGUE_VENOMOTH_SETUP==='1';
  const butterfly=focusId==='butterfreemega'&&format==='doubles'?process.env.MEGA_LEAGUE_BUTTERFREE_VARIANT:null;
  if(butterfly)assert.ok(['control','offensive','support','paired-lead'].includes(butterfly));
  const slowbroTrial=focusId==='slowbromega'&&format==='doubles'&&process.env.MEGA_LEAGUE_SLOWBRO_RETEST==='1';
  const latiasTrial=focusId==='latiasmega'?process.env.MEGA_LEAGUE_LATIAS_VARIANT:null;
  if(latiasTrial)assert.ok((format==='singles'?['control','dragon-pulse']:['control','tailwind','dragon-pulse']).includes(latiasTrial));
  const latiasBaseline=latiasTrial?JSON.parse(readFileSync(new URL('../reports/official-baseline-v2/47543266470/latiasmega.json',import.meta.url),'utf8')).results.find(r=>r.format===format):null;
  const latiasSet=!latiasTrial?null:latiasTrial==='control'?latiasBaseline.set:{
   ...latiasBaseline.set,moves:latiasBaseline.set.moves.map(move=>{
    if(move==='Draco Meteor'&&latiasTrial==='dragon-pulse')return 'Dragon Pulse';
    if(move==='Roost'&&format==='doubles')return 'Tailwind';
    return move;
   })
  };
  const metagrossTrial=focusId==='metagrossmega'?process.env.MEGA_LEAGUE_METAGROSS_VARIANT:null;
  const metagrossMoves={priority:'Bullet Punch',protect:'Protect'};
  if(metagrossTrial)assert.ok((format==='singles'?['control','priority']:['control',...Object.keys(metagrossMoves)]).includes(metagrossTrial));
  const metagrossBaseline=metagrossTrial?JSON.parse(readFileSync(new URL('../reports/official-baseline-v2/47543266470/metagrossmega.json',import.meta.url),'utf8')).results.find(r=>r.format===format):null;
  const metagrossSet=!metagrossTrial?null:metagrossTrial==='control'?metagrossBaseline.set:{
   ...metagrossBaseline.set,moves:metagrossBaseline.set.moves.map(move=>move==='Hammer Arm'?metagrossMoves[metagrossTrial]:move)
  };
  const salamenceTrial=focusId==='salamencemega'?process.env.MEGA_LEAGUE_SALAMENCE_VARIANT:null;
  if(salamenceTrial)assert.ok((format==='singles'?['control','adamant']:['control','special']).includes(salamenceTrial));
  const salamenceBaseline=salamenceTrial?JSON.parse(readFileSync(new URL('../reports/official-baseline-v2/47543266470/salamencemega.json',import.meta.url),'utf8')).results.find(r=>r.format===format):null;
  const salamenceSet=!salamenceTrial?null:salamenceTrial==='control'?salamenceBaseline.set:salamenceTrial==='adamant'?
   {...salamenceBaseline.set,nature:'Adamant'}:{
    ...salamenceBaseline.set,nature:'Timid',evs:{spa:252,spe:252,spd:4},ivs:{...salamenceBaseline.set.ivs,atk:0},
    moves:salamenceBaseline.set.moves.map(move=>move==='Double-Edge'?'Hyper Voice':move)
   };
  const glalieTrial=focusId==='glaliemega'?process.env.MEGA_LEAGUE_GLALIE_VARIANT:null;
  if(glalieTrial)assert.ok((format==='singles'?['control','double-edge']:['control','double-edge','offense']).includes(glalieTrial));
  const glalieBaseline=glalieTrial?JSON.parse(readFileSync(new URL('../reports/official-baseline-v2/47543266470/glaliemega.json',import.meta.url),'utf8')).results.find(r=>r.format===format):null;
  const glalieSet=!glalieTrial?null:glalieTrial==='control'?glalieBaseline.set:{
   ...glalieBaseline.set,moves:glalieBaseline.set.moves.map(move=>['Return','Disable'].includes(move)?'Double-Edge':move),
   ...(format==='doubles'?{ivs:{...glalieBaseline.set.ivs,atk:31}}:{}),
   ...(glalieTrial==='offense'?{nature:'Jolly',evs:{atk:252,spe:252,spd:4}}:{})
  };
  const absolZTrial=focusId==='absolmegaz'?process.env.MEGA_LEAGUE_ABSOL_Z_VARIANT:null;
  if(absolZTrial)assert.ok((format==='singles'?['control','night-slash']:['control','night-slash','protect']).includes(absolZTrial));
  const absolZBaseline=absolZTrial?JSON.parse(readFileSync(new URL('../reports/official-baseline-v2/47543266470/absolmegaz.json',import.meta.url),'utf8')).results.find(r=>r.format===format):null;
  const absolZSet=!absolZTrial?null:absolZTrial==='control'?absolZBaseline.set:{
   ...absolZBaseline.set,moves:absolZBaseline.set.moves.map(move=>{
    if(move===(format==='singles'?'Sucker Punch':'Snarl'))return 'Night Slash';
    if(absolZTrial==='protect'&&move==='Play Rough')return 'Protect';
    return move;
   })
  };
  const absolTrial=focusId==='absolmega'?process.env.MEGA_LEAGUE_ABSOL_VARIANT:null;
  if(absolTrial)assert.ok((format==='singles'?['control','knock-off']:['control','knock-off','protect']).includes(absolTrial));
  const absolBaseline=absolTrial?JSON.parse(readFileSync(new URL('../reports/official-baseline-v2/47543266470/absolmega.json',import.meta.url),'utf8')).results.find(r=>r.format===format):null;
  const absolSet=!absolTrial?null:absolTrial==='control'?absolBaseline.set:{
   ...absolBaseline.set,moves:absolBaseline.set.moves.map(move=>{
    if(move===(format==='singles'?'Superpower':'Snarl'))return 'Knock Off';
    if(absolTrial==='protect'&&move==='Swords Dance')return 'Protect';
    return move;
   })
  };
  const chimechoTrial=focusId==='chimechomega'?process.env.MEGA_LEAGUE_CHIMECHO_VARIANT:null;
  const chimechoMoves={protect:'Protect',gleam:'Dazzling Gleam',terrain:'Dazzling Gleam','terrain-control':'Dazzling Gleam'};
  if(chimechoTrial)assert.ok((format==='singles'?['control']:['control',...Object.keys(chimechoMoves)]).includes(chimechoTrial));
  const chimechoBaseline=chimechoTrial?JSON.parse(readFileSync(new URL('../reports/official-baseline-v2/47543266470/chimechomega.json',import.meta.url),'utf8')).results.find(r=>r.format===format):null;
  const chimechoSet=!chimechoTrial?null:chimechoTrial==='control'?chimechoBaseline.set:{
   ...chimechoBaseline.set,moves:chimechoBaseline.set.moves.map(move=>move==='Snarl'?chimechoMoves[chimechoTrial]:move)
  };
  const banetteTrial=focusId==='banettemega'?process.env.MEGA_LEAGUE_BANETTE_VARIANT:null;
  const banetteMoves={poltergeist:'Poltergeist',burn:'Will-O-Wisp',taunt:'Taunt'};
  if(banetteTrial)assert.ok((format==='singles'?['control','poltergeist']:['control','burn','taunt']).includes(banetteTrial));
  const banetteBaseline=banetteTrial?JSON.parse(readFileSync(new URL('../reports/official-baseline-v2/47543266470/banettemega.json',import.meta.url),'utf8')).results.find(r=>r.format===format):null;
  const banetteSet=!banetteTrial?null:banetteTrial==='control'?banetteBaseline.set:{
   ...banetteBaseline.set,moves:banetteBaseline.set.moves.map(move=>move==='Shadow Claw'?banetteMoves[banetteTrial]:move)
  };
  const sharpedoTrial=focusId==='sharpedomega'?process.env.MEGA_LEAGUE_SHARPEDO_VARIANT:null;
  if(sharpedoTrial)assert.ok((format==='singles'?['control','adamant']:['control','fangs','adamant']).includes(sharpedoTrial));
  const sharpedoBaseline=sharpedoTrial?JSON.parse(readFileSync(new URL('../reports/official-baseline-v2/47543266470/sharpedomega.json',import.meta.url),'utf8')).results.find(r=>r.format===format):null;
  const sharpedoSet=!sharpedoTrial?null:sharpedoTrial==='control'?sharpedoBaseline.set:{
   ...sharpedoBaseline.set,nature:sharpedoTrial==='adamant'?'Adamant':sharpedoBaseline.set.nature,
   moves:sharpedoBaseline.set.moves.map(move=>move==='Snarl'?'Psychic Fangs':move)
  };
  const manectricTrial=focusId==='manectricmega'?process.env.MEGA_LEAGUE_MANECTRIC_VARIANT:null;
  const manectricUtility={'thunder-wave':'Thunder Wave',snarl:'Snarl'};
  if(manectricTrial)assert.ok((format==='singles'?['control','flamethrower']:['control',...Object.keys(manectricUtility)]).includes(manectricTrial));
  const manectricBaseline=manectricTrial?JSON.parse(readFileSync(new URL('../reports/official-baseline-v2/47543266470/manectricmega.json',import.meta.url),'utf8')).results.find(r=>r.format===format):null;
  const manectricSet=!manectricTrial?null:manectricTrial==='control'?manectricBaseline.set:{
   ...manectricBaseline.set,moves:manectricBaseline.set.moves.map(move=>{
    if(format==='singles'&&move==='Overheat')return 'Flamethrower';
    if(format==='doubles'&&move==='Thunderbolt')return manectricUtility[manectricTrial];
    return move;
   })
  };
  const medichamTrial=focusId==='medichammega'?process.env.MEGA_LEAGUE_MEDICHAM_VARIANT:null;
  const medichamStab={'close-combat':'Close Combat','drain-punch':'Drain Punch'};
  if(medichamTrial)assert.ok((format==='singles'?['control','close-combat']:['control',...Object.keys(medichamStab)]).includes(medichamTrial));
  const medichamBaseline=medichamTrial?JSON.parse(readFileSync(new URL('../reports/official-baseline-v2/47543266470/medichammega.json',import.meta.url),'utf8')).results.find(r=>r.format===format):null;
  const medichamSet=!medichamTrial?null:medichamTrial==='control'?medichamBaseline.set:{
   ...medichamBaseline.set,moves:medichamBaseline.set.moves.map(move=>move==='High Jump Kick'?medichamStab[medichamTrial]:move)
  };
  const mawileTrial=focusId==='mawilemega'?process.env.MEGA_LEAGUE_MAWILE_VARIANT:null;
  if(mawileTrial)assert.ok((format==='singles'?['control']:['control','knock-off','partner-control','trick-room']).includes(mawileTrial));
  const mawileBaseline=mawileTrial?JSON.parse(readFileSync(new URL('../reports/official-baseline-v2/47543266470/mawilemega.json',import.meta.url),'utf8')).results.find(r=>r.format===format):null;
  const mawilePartnerTrial=['partner-control','trick-room'].includes(mawileTrial);
  const mawileSet=!mawileTrial?null:mawileTrial==='control'?mawileBaseline.set:mawilePartnerTrial?
   {...mawileBaseline.set,nature:'Brave',ivs:{...mawileBaseline.set.ivs,spe:0}}:
   {...mawileBaseline.set,moves:mawileBaseline.set.moves.map(move=>move==='Sucker Punch'?'Knock Off':move)};
  const sableyeTrial=focusId==='sableyemega'?process.env.MEGA_LEAGUE_SABLEYE_VARIANT:null;
  const sableyeDoublesMoves={recover:'Recover','foul-play':'Foul Play'};
  if(sableyeTrial)assert.ok((format==='singles'?['control','utility']:['control',...Object.keys(sableyeDoublesMoves)]).includes(sableyeTrial));
  const sableyeBaseline=sableyeTrial?JSON.parse(readFileSync(new URL('../reports/official-baseline-v2/47543266470/sableyemega.json',import.meta.url),'utf8')).results.find(r=>r.format===format):null;
  const sableyeSet=!sableyeTrial?null:sableyeTrial==='control'?sableyeBaseline.set:format==='singles'?
   {...sableyeBaseline.set,nature:'Careful',evs:{hp:252,spd:252,def:4},ivs:{...sableyeBaseline.set.ivs,atk:31},moves:['Foul Play','Knock Off','Recover','Will-O-Wisp']}:
   {...sableyeBaseline.set,moves:sableyeBaseline.set.moves.map(move=>move==='Dark Pulse'?sableyeDoublesMoves[sableyeTrial]:move)};
  const gardevoirTrial=focusId==='gardevoirmega'?process.env.MEGA_LEAGUE_GARDEVOIR_VARIANT:null;
  const gardevoirUtility={protect:'Protect','helping-hand':'Helping Hand'};
  if(gardevoirTrial)assert.ok((format==='singles'?['control']:['control',...Object.keys(gardevoirUtility)]).includes(gardevoirTrial));
  const gardevoirBaseline=gardevoirTrial?JSON.parse(readFileSync(new URL('../reports/official-baseline-v2/47543266470/gardevoirmega.json',import.meta.url),'utf8')).results.find(r=>r.format===format):null;
  const gardevoirSet=!gardevoirTrial?null:gardevoirTrial==='control'?gardevoirBaseline.set:{
   ...gardevoirBaseline.set,moves:gardevoirBaseline.set.moves.map(move=>move==='Dazzling Gleam'?gardevoirUtility[gardevoirTrial]:move)
  };
  const swampertTrial=focusId==='swampertmega'?process.env.MEGA_LEAGUE_SWAMPERT_VARIANT:null;
  if(swampertTrial)assert.ok((format==='singles'?['control']:['control','physical','keen-eye','drizzle']).includes(swampertTrial));
  const swampertBaseline=swampertTrial?JSON.parse(readFileSync(new URL('../reports/official-baseline-v2/47543266470/swampertmega.json',import.meta.url),'utf8')).results.find(r=>r.format===format):null;
  const swampertSet=!swampertTrial?null:swampertTrial==='control'?swampertBaseline.set:{
   ...swampertBaseline.set,moves:['Waterfall','High Horsepower','Ice Punch','Protect']
  };
  const blazikenTrial=focusId==='blazikenmega'?process.env.MEGA_LEAGUE_BLAZIKEN_VARIANT:null;
  if(blazikenTrial)assert.ok((format==='singles'?['control','close-combat']:['control','close-combat','adamant']).includes(blazikenTrial));
  const blazikenBaseline=blazikenTrial?JSON.parse(readFileSync(new URL('../reports/official-baseline-v2/47543266470/blazikenmega.json',import.meta.url),'utf8')).results.find(r=>r.format===format):null;
  const blazikenSet=!blazikenTrial?null:blazikenTrial==='control'?blazikenBaseline.set:{
   ...blazikenBaseline.set,nature:blazikenTrial==='adamant'?'Adamant':blazikenBaseline.set.nature,
   moves:blazikenBaseline.set.moves.map(move=>move==='High Jump Kick'?'Close Combat':move)
  };
  const sceptileTrial=focusId==='sceptilemega'?process.env.MEGA_LEAGUE_SCEPTILE_VARIANT:null;
  if(sceptileTrial)assert.ok((format==='singles'?['control']:['control','leaf-storm','energy-ball']).includes(sceptileTrial));
  const sceptileBaseline=sceptileTrial?JSON.parse(readFileSync(new URL('../reports/official-baseline-v2/47543266470/sceptilemega.json',import.meta.url),'utf8')).results.find(r=>r.format===format):null;
  const sceptileSet=!sceptileTrial?null:sceptileTrial==='control'?sceptileBaseline.set:{
   ...sceptileBaseline.set,ability:'Overgrow',nature:'Timid',ivs:{...sceptileBaseline.set.ivs,atk:0},
   moves:['Dragon Pulse','Focus Blast',sceptileTrial==='energy-ball'?'Energy Ball':'Leaf Storm','Protect']
  };
  const tyranitarTrial=focusId==='tyranitarmega'?process.env.MEGA_LEAGUE_TYRANITAR_VARIANT:null;
  const tyranitarCoverage={'low-kick':'Low Kick','high-horsepower':'High Horsepower'};
  if(tyranitarTrial)assert.ok((format==='singles'?['control']:['control',...Object.keys(tyranitarCoverage)]).includes(tyranitarTrial));
  const tyranitarBaseline=tyranitarTrial?JSON.parse(readFileSync(new URL('../reports/official-baseline-v2/47543266470/tyranitarmega.json',import.meta.url),'utf8')).results.find(r=>r.format===format):null;
  const tyranitarSet=!tyranitarTrial?null:tyranitarTrial==='control'?tyranitarBaseline.set:{
   ...tyranitarBaseline.set,moves:tyranitarBaseline.set.moves.map(move=>move==='Dragon Dance'?tyranitarCoverage[tyranitarTrial]:move)
  };
  const houndoomTrial=focusId==='houndoommega'?process.env.MEGA_LEAGUE_HOUNDOOM_VARIANT:null;
  if(houndoomTrial)assert.ok((format==='singles'?['control','flamethrower']:['control','flash-fire','drought']).includes(houndoomTrial));
  const houndoomBaseline=houndoomTrial?JSON.parse(readFileSync(new URL('../reports/official-baseline-v2/47543266470/houndoommega.json',import.meta.url),'utf8')).results.find(r=>r.format===format):null;
  const houndoomSet=!houndoomTrial?null:houndoomTrial==='flamethrower'?{
   ...houndoomBaseline.set,moves:houndoomBaseline.set.moves.map(move=>move==='Fire Blast'?'Flamethrower':move)
  }:houndoomBaseline.set;
  const skarmoryTrial=focusId==='skarmorymega'?process.env.MEGA_LEAGUE_SKARMORY_VARIANT:null;
  if(skarmoryTrial)assert.ok((format==='singles'?['control','offense']:['control','protect','steel']).includes(skarmoryTrial));
  const skarmoryBaseline=skarmoryTrial?JSON.parse(readFileSync(new URL('../reports/official-baseline-v2/47543266470/skarmorymega.json',import.meta.url),'utf8')).results.find(r=>r.format===format):null;
  const skarmorySet=!skarmoryTrial?null:skarmoryTrial==='control'?skarmoryBaseline.set:{
   ...skarmoryBaseline.set,
   moves:format==='singles'?['Iron Head','Brave Bird','Spikes','Roost']:
    skarmoryBaseline.set.moves.map(move=>move==='Iron Defense'?(skarmoryTrial==='protect'?'Protect':'Iron Head'):move)
  };
  const heracrossTrial=focusId==='heracrossmega'?process.env.MEGA_LEAGUE_HERACROSS_VARIANT:null;
  if(heracrossTrial)assert.ok((format==='singles'?['control']:['control','adamant','bulky']).includes(heracrossTrial));
  const heracrossBaseline=heracrossTrial?JSON.parse(readFileSync(new URL('../reports/official-baseline-v2/47543266470/heracrossmega.json',import.meta.url),'utf8')).results.find(r=>r.format===format):null;
  const heracrossSet=!heracrossTrial?null:heracrossTrial==='control'?heracrossBaseline.set:{
   ...heracrossBaseline.set,nature:'Adamant',
   evs:heracrossTrial==='bulky'?{hp:252,atk:252,spd:4}:heracrossBaseline.set.evs
  };
  const scizorTrial=focusId==='scizormega'?process.env.MEGA_LEAGUE_SCIZOR_VARIANT:null;
  if(scizorTrial)assert.ok((format==='singles'?['control']:['control','protect','offense']).includes(scizorTrial));
  const scizorBaseline=scizorTrial?JSON.parse(readFileSync(new URL('../reports/official-baseline-v2/47543266470/scizormega.json',import.meta.url),'utf8')).results.find(r=>r.format===format):null;
  const scizorSet=!scizorTrial?null:scizorTrial==='control'?scizorBaseline.set:{
   ...scizorBaseline.set,
   moves:scizorBaseline.set.moves.map(move=>move==='Roost'?'Protect':move),
   ...(scizorTrial==='offense'?{nature:'Adamant',evs:{hp:252,atk:252,spd:4}}:{})
  };
  const ampharosTrial=focusId==='ampharosmega'?process.env.MEGA_LEAGUE_AMPHAROS_VARIANT:null;
  if(ampharosTrial)assert.ok((format==='singles'?['control','pivot']:['control','protect']).includes(ampharosTrial));
  const ampharosBaseline=ampharosTrial?JSON.parse(readFileSync(new URL('../reports/official-baseline-v2/47543266470/ampharosmega.json',import.meta.url),'utf8')).results.find(r=>r.format===format):null;
  const ampharosSet=!ampharosTrial?null:ampharosTrial==='control'?ampharosBaseline.set:format==='singles'?
   {...ampharosBaseline.set,nature:'Modest',evs:{hp:252,spa:252,spd:4},moves:['Dragon Pulse','Thunderbolt','Focus Blast','Volt Switch']}:
   {...ampharosBaseline.set,moves:ampharosBaseline.set.moves.map(move=>move==='Helping Hand'?'Protect':move)};
  const feraligatrTrial=focusId==='feraligatrmega'?process.env.MEGA_LEAGUE_FERALIGATR_VARIANT:null;
  if(feraligatrTrial)assert.ok((format==='singles'?['control','dragonize']:['control','dragonize','protect','ice-protect']).includes(feraligatrTrial));
  const feraligatrBaseline=feraligatrTrial?JSON.parse(readFileSync(new URL('../reports/official-baseline-v2/47543266470/feraligatrmega.json',import.meta.url),'utf8')).results.find(r=>r.format===format):null;
  const feraligatrSet=feraligatrTrial?{...feraligatrBaseline.set,moves:feraligatrBaseline.set.moves.map(move=>{
   if(['dragonize','protect'].includes(feraligatrTrial)&&move==='Ice Punch')return 'Body Slam';
   if(['protect','ice-protect'].includes(feraligatrTrial)&&move==='Dragon Dance')return 'Protect';
   return move;
  })}:null;
  const meganiumTrial=focusId==='meganiummega'?process.env.MEGA_LEAGUE_MEGANIUM_VARIANT:null;
  if(meganiumTrial)assert.ok((format==='singles'?['control','solar','energy']:['control','solar','support','support-lead']).includes(meganiumTrial));
  const meganiumBaseline=meganiumTrial?JSON.parse(readFileSync(new URL('../reports/official-baseline-v2/47543266470/meganiummega.json',import.meta.url),'utf8')).results.find(r=>r.format===format):null;
  const meganiumSet=meganiumTrial?(meganiumTrial==='control'?meganiumBaseline.set:{...meganiumBaseline.set,ivs:{...meganiumBaseline.set.ivs,atk:0},moves:format==='singles'?[meganiumTrial==='energy'?'Energy Ball':'Solar Beam','Weather Ball','Encore','Synthesis']:['Solar Beam','Weather Ball',['support','support-lead'].includes(meganiumTrial)?'Helping Hand':'Encore','Protect']}):null;
  const altariaTrial=focusId==='altariamega'?process.env.MEGA_LEAGUE_ALTARIA_VARIANT:null;
  if(altariaTrial)assert.ok((format==='singles'?['control','physical','special']:['control','special','support']).includes(altariaTrial));
  const altariaBaseline=altariaTrial?JSON.parse(readFileSync(new URL('../reports/official-baseline-v2/47543266470/altariamega.json',import.meta.url),'utf8')).results.find(r=>r.format===format):null;
  const altariaSet=altariaTrial?(altariaTrial==='control'?altariaBaseline.set:altariaTrial==='physical'?{...altariaBaseline.set,moves:['Dragon Dance','Earthquake','Double-Edge','Roost']}:{...altariaBaseline.set,nature:'Modest',evs:{hp:252,spa:252,spd:4},ivs:{...altariaBaseline.set.ivs,atk:0},moves:format==='singles'?['Hyper Voice','Flamethrower','Dragon Pulse','Roost']:['Hyper Voice',altariaTrial==='support'?'Helping Hand':'Flamethrower','Tailwind','Protect']}):null;
  const aggronTrial=focusId==='aggronmega'?process.env.MEGA_LEAGUE_AGGRON_VARIANT:null;
  if(aggronTrial){assert.equal(format,'doubles');assert.ok(['control','coverage','bulk','iron-defense'].includes(aggronTrial));}
  const aggronBaseline=aggronTrial?JSON.parse(readFileSync(new URL('../reports/official-baseline-v2/47543266470/aggronmega.json',import.meta.url),'utf8')).results.find(r=>r.format===format):null;
  const aggronSet=aggronTrial?(aggronTrial==='control'?aggronBaseline.set:{...aggronBaseline.set,nature:aggronTrial==='coverage'?'Adamant':'Careful',evs:aggronTrial==='coverage'?{hp:252,atk:252,spd:4}:{hp:252,spd:252,def:4},moves:['Heavy Slam','Protect',aggronTrial==='iron-defense'?'Iron Defense':'High Horsepower','Body Press']}):null;
  const emboarTrial=focusId==='emboarmega'?process.env.MEGA_LEAGUE_EMBOAR_VARIANT:null;
  if(emboarTrial)assert.ok((format==='singles'?['control','sustain']:['control','fast-protect','sustain']).includes(emboarTrial));
  const emboarBaseline=emboarTrial?JSON.parse(readFileSync(new URL('../reports/official-baseline-v2/47543266470/emboarmega.json',import.meta.url),'utf8')).results.find(r=>r.format===format):null;
  const emboarSet=emboarTrial?(emboarTrial==='control'?emboarBaseline.set:{...emboarBaseline.set,nature:emboarTrial==='fast-protect'?'Jolly':'Adamant',evs:emboarTrial==='fast-protect'?{atk:252,spe:252,spd:4}:{hp:252,atk:252,spd:4},moves:format==='singles'?['Drain Punch','Flare Blitz','Knock Off','Earthquake']:emboarTrial==='fast-protect'?['Close Combat','Flare Blitz','Knock Off','Protect']:['Drain Punch','Flare Blitz','High Horsepower','Protect']}):null;
  const froslassTrial=focusId==='froslassmega'?process.env.MEGA_LEAGUE_FROSLASS_VARIANT:null;
  if(froslassTrial)assert.ok(['control','offense','veil'].includes(froslassTrial));
  const froslassBaseline=froslassTrial?JSON.parse(readFileSync(new URL('../reports/official-baseline-v2/47543266470/froslassmega.json',import.meta.url),'utf8')).results.find(r=>r.format===format):null;
  const froslassSet=froslassTrial&&froslassTrial!=='control'?{...froslassBaseline.set,nature:'Timid',evs:{spa:252,spe:252,spd:4},ivs:{...froslassBaseline.set.ivs,atk:0},moves:format==='singles'?(froslassTrial==='veil'?['Blizzard','Shadow Ball','Aurora Veil','Spikes']:['Blizzard','Shadow Ball','Thunderbolt','Spikes']):(froslassTrial==='veil'?['Blizzard','Shadow Ball','Aurora Veil','Protect']:['Blizzard','Shadow Ball','Icy Wind','Protect'])}:froslassBaseline?.set;
  const dragoniteTrial=focusId==='dragonitemega'?process.env.MEGA_LEAGUE_DRAGONITE_VARIANT:null;
  if(dragoniteTrial)assert.ok((format==='singles'?['control','bulky-special','fast-special']:['control','special-tailwind']).includes(dragoniteTrial));
  const dragoniteBaseline=dragoniteTrial?JSON.parse(readFileSync(new URL('../reports/official-baseline-v2/47543266470/dragonitemega.json',import.meta.url),'utf8')).results.find(r=>r.format===format):null;
  const dragoniteSet=dragoniteTrial&&dragoniteTrial!=='control'?{...dragoniteBaseline.set,nature:dragoniteTrial==='fast-special'?'Timid':'Modest',evs:dragoniteTrial==='fast-special'?{spa:252,spe:252,spd:4}:{hp:252,spa:252,spd:4},ivs:{...dragoniteBaseline.set.ivs,atk:0},moves:format==='singles'?['Dragon Pulse','Air Slash','Flamethrower','Roost']:['Dragon Pulse','Heat Wave','Tailwind','Protect']}:dragoniteBaseline?.set;
  const drampaTrial=focusId==='drampamega'?process.env.MEGA_LEAGUE_DRAMPA_VARIANT:null;
  if(drampaTrial)assert.ok((format==='singles'?['control','sustain']:['control','spread','room-partner']).includes(drampaTrial));
  const drampaBaseline=drampaTrial?JSON.parse(readFileSync(new URL('../reports/official-baseline-v2/47543266470/drampamega.json',import.meta.url),'utf8')).results.find(r=>r.format===format):null;
  const drampaSet=drampaTrial&&drampaTrial!=='control'?{...drampaBaseline.set,...(format==='singles'?{moves:['Dragon Pulse','Fire Blast','Hyper Voice','Roost']}:{nature:'Quiet',ivs:{...drampaBaseline.set.ivs,spe:0},moves:['Dragon Pulse','Heat Wave','Hyper Voice','Protect']})}:drampaBaseline?.set;
  const steelixTrial=focusId==='steelixmega'?process.env.MEGA_LEAGUE_STEELIX_VARIANT:null;
  if(steelixTrial){assert.equal(format,'doubles');assert.ok(['control','bulk','sand-natural','sand-lead'].includes(steelixTrial));}
  const steelixBaseline=steelixTrial?JSON.parse(readFileSync(new URL('../reports/official-baseline-v2/47543266470/steelixmega.json',import.meta.url),'utf8')).results.find(r=>r.format===format):null;
  const steelixSet=steelixTrial&&steelixTrial!=='control'?{...steelixBaseline.set,nature:'Sassy',evs:{hp:252,spd:252,atk:4},ivs:{...steelixBaseline.set.ivs,spe:0},moves:['Heavy Slam','High Horsepower','Wide Guard','Protect']}:steelixBaseline?.set;
  const steelixSandTrial=['sand-natural','sand-lead'].includes(steelixTrial);
  const cameruptTrial=focusId==='cameruptmega'?process.env.MEGA_LEAGUE_CAMERUPT_VARIANT:null;
  if(cameruptTrial)assert.ok((format==='singles'?['control','yawn']:['control','room-build','room-partner','partner-control','jellicent','cresselia','storm-control','storm-natural','storm-lead']).includes(cameruptTrial));
  const cameruptPartnerTrial=['partner-control','jellicent','cresselia'].includes(cameruptTrial);
  const cameruptStormTrial=['storm-control','storm-natural','storm-lead'].includes(cameruptTrial);
  const cameruptBaseline=cameruptStormTrial?JSON.parse(readFileSync(new URL('../reports/official-retests/camerupt/camerupt-doubles-control.json',import.meta.url),'utf8')):cameruptPartnerTrial?JSON.parse(readFileSync(new URL('../reports/official-retests/camerupt/camerupt-doubles-room-partner.json',import.meta.url),'utf8')):cameruptTrial?JSON.parse(readFileSync(new URL('../reports/official-baseline-v2/47543266470/cameruptmega.json',import.meta.url),'utf8')).results.find(r=>r.format===format):null;
  let cameruptSet=cameruptBaseline?.set;
  if(cameruptTrial==='yawn'){
   cameruptSet={...cameruptSet,moves:cameruptSet.moves.map(n=>n==='Stealth Rock'?'Yawn':n)};
   requireValidTeam(Dex,dex,[cameruptSet]);
  }else if(cameruptTrial&&cameruptTrial!=='control'&&!cameruptStormTrial){
   cameruptSet={...cameruptSet,nature:'Quiet',evs:{hp:252,spa:252,spd:4},ivs:{...cameruptSet.ivs,spe:0}};
   requireValidTeam(Dex,dex,[cameruptSet]);
  }
  const meowsticTrial=focusId==='meowsticmmega'?process.env.MEGA_LEAGUE_MEOWSTIC_VARIANT:null;
  if(meowsticTrial)assert.ok(['control','offense','coverage-control','coverage'].includes(meowsticTrial));
  const meowsticCoverage=!!meowsticTrial&&meowsticTrial.startsWith('coverage');
  const meowsticBaseline=meowsticCoverage?JSON.parse(readFileSync(new URL('../reports/official-retests/meowstic-m/meowstic-m-'+format+'-offense.json',import.meta.url),'utf8')):meowsticTrial?JSON.parse(readFileSync(new URL('../reports/official-baseline-v2/47543266470/meowsticmmega.json',import.meta.url),'utf8')).results.find(r=>r.format===format):null;
  let meowsticSet=meowsticBaseline?.set;
  if(meowsticTrial==='offense'){
   const pool=poolFor(Dex,Dex.species.get('Meowstic'));
   const candidates=format==='singles'?[['Psychic','Shadow Ball','Calm Mind','Thunder Wave'],['Psychic Noise','Shadow Ball','Calm Mind','Thunder Wave'],['Psychic','Thunderbolt','Calm Mind','Thunder Wave'],['Psychic','Energy Ball','Calm Mind','Thunder Wave'],['Psychic Noise','Thunderbolt','Calm Mind','Thunder Wave']]:[['Psychic','Shadow Ball','Fake Out','Protect'],['Psychic','Thunderbolt','Fake Out','Protect'],['Psychic','Energy Ball','Fake Out','Protect'],['Psychic Noise','Shadow Ball','Fake Out','Protect'],['Psychic Noise','Thunderbolt','Fake Out','Protect']];
   const moves=candidates.find(ms=>ms.every(n=>pool.has(id(n))));
   assert.ok(moves,'No legal male Meowstic offensive candidate');
   meowsticSet={...meowsticBaseline.set,nature:'Timid',evs:{spa:252,spe:252,spd:4},ivs:{hp:31,atk:format==='doubles'?31:0,def:31,spa:31,spd:31,spe:31},moves};
   requireValidTeam(Dex,dex,[meowsticSet]);
  }
  if(meowsticTrial==='coverage'){
   const moves=meowsticBaseline.set.moves.map(n=>n===(format==='singles'?'Calm Mind':'Fake Out')?(format==='singles'?'Thunderbolt':'Helping Hand'):n);
   meowsticSet={...meowsticBaseline.set,moves};
   requireValidTeam(Dex,dex,[meowsticSet]);
  }
  const dragalgeTrial=focusId==='dragalgemega'?process.env.MEGA_LEAGUE_DRAGALGE_VARIANT:null;
  if(dragalgeTrial)assert.ok(['control','pivot','room-control','room-build','room-partner'].includes(dragalgeTrial));
  const dragalgeRoom=!!dragalgeTrial&&dragalgeTrial.startsWith('room-');
  if(dragalgeRoom)assert.equal(format,'doubles');
  const officialBaseline=dragalgeRoom?JSON.parse(readFileSync(new URL('../reports/official-retests/dragalge/dragalge-doubles-pivot.json',import.meta.url),'utf8')):dragalgeTrial?JSON.parse(readFileSync(new URL('../reports/official-baseline-v2/47543266470/dragalgemega.json',import.meta.url),'utf8')).results.find(r=>r.format===format):null;
  const p=latiasTrial?{...original,set:latiasSet}:metagrossTrial?{...original,set:metagrossSet}:salamenceTrial?{...original,set:salamenceSet}:glalieTrial?{...original,set:glalieSet}:absolZTrial?{...original,set:absolZSet}:absolTrial?{...original,set:absolSet}:chimechoTrial?{...original,set:chimechoSet}:banetteTrial?{...original,set:banetteSet}:sharpedoTrial?{...original,set:sharpedoSet}:manectricTrial?{...original,set:manectricSet}:medichamTrial?{...original,set:medichamSet}:mawileTrial?{...original,set:mawileSet}:sableyeTrial?{...original,set:sableyeSet}:gardevoirTrial?{...original,set:gardevoirSet}:swampertTrial?{...original,set:swampertSet}:blazikenTrial?{...original,set:blazikenSet}:sceptileTrial?{...original,set:sceptileSet}:tyranitarTrial?{...original,set:tyranitarSet}:houndoomTrial?{...original,set:houndoomSet}:skarmoryTrial?{...original,set:skarmorySet}:heracrossTrial?{...original,set:heracrossSet}:scizorTrial?{...original,set:scizorSet}:ampharosTrial?{...original,set:ampharosSet}:feraligatrTrial?{...original,set:feraligatrSet}:meganiumTrial?{...original,set:meganiumSet}:altariaTrial?{...original,set:altariaSet}:aggronTrial?{...original,set:aggronSet}:emboarTrial?{...original,set:emboarSet}:froslassTrial?{...original,set:froslassSet}:dragoniteTrial?{...original,set:dragoniteSet}:drampaTrial?{...original,set:drampaSet}:steelixTrial?{...original,set:steelixSet}:cameruptTrial?{...original,set:cameruptSet}:meowsticTrial?{...original,set:meowsticSet}:dragalgeRoom?{...original,set:dragalgeTrial==='room-control'?officialBaseline.set:{...officialBaseline.set,nature:'Quiet',ivs:{...officialBaseline.set.ivs,spe:0},moves:['Dragon Pulse','Sludge Bomb','Flip Turn','Protect']}}:dragalgeTrial?{...original,set:{...officialBaseline.set,moves:dragalgeTrial==='control'?officialBaseline.set.moves:officialBaseline.set.moves.map(n=>n===(format==='doubles'?'Focus Blast':'Toxic')?'Flip Turn':n)}}:slowbroTrial?{...original,set:{...original.set,moves:['Muddy Water','Psyshock','Trick Room','Protect'],nature:'Quiet',evs:{hp:252,spa:252,spd:4},ivs:{...original.set.ivs,spe:0}}}:mothTrial?{...original,set:{...original.set,moves:['Protect','Sleep Powder','Bug Buzz','Quiver Dance'],nature:'Timid',evs:{spa:252,spe:252,spd:4}}}:snakeTrial?{...original,set:{...original.set,moves:[snakeTrial==='accurate'?'Poison Jab':'Gunk Shot','Crunch','Earthquake','Glare'],nature:snakeTrial==='bulky'?'Adamant':'Jolly',evs:snakeTrial==='bulky'?{hp:252,atk:252,spd:4}:{atk:252,spe:252,spd:4}}}:queenTrial?{...original,set:{...original.set,moves:['Earth Power','Sludge Wave','Stealth Rock',queenTrial==='control'?'Toxic Spikes':'Ice Beam'],nature:queenTrial==='bulky-attacker'?'Modest':'Bold',evs:queenTrial==='bulky-attacker'?{hp:252,spa:252,spd:4}:{hp:252,def:252,spd:4}}}:parasite?{...original,set:{...original.set,nature:'Sassy',evs:{hp:252,atk:4,spd:252},ivs:{...original.set.ivs,spe:0},moves:['Spore','Poltergeist','Strength Sap','Protect']}}:butterfly?{...original,set:{...original.set,moves:['control','paired-lead'].includes(butterfly)?['Quiver Dance','Bug Buzz','Psychic','Protect']:butterfly==='offensive'?['Sleep Powder','Bug Buzz','Psychic','Protect']:['Sleep Powder','Bug Buzz','Tailwind','Protect'],evs:butterfly==='support'?{hp:252,spe:252,spd:4}:{spa:252,spe:252,spd:4}}}:setupVenomoth?{...original,set:{...original.set,moves:['Protect','Sleep Powder','Bug Buzz','Quiver Dance']}}:defensiveParasect?{...original,set:{...original.set,nature:'Sassy',evs:{hp:252,atk:4,spd:252},ivs:{...original.set.ivs,spe:0}}}:original;
  if(defensiveParasect||setupVenomoth||butterfly||parasite||queenTrial||snakeTrial||mothTrial)requireValidTeam(Dex,dex,[p.set]);
  const make=(key,seed)=>requireValidTeam(Dex,dex,complementaryTeam(dex,builds,key,6,rng(seed+offset),format));
  let focusTeams=Array.from({length:10},(_,i)=>make(focusId,714339+i*193));
  let opponents=panel.map((key,i)=>make(key,418927+i*293));
  // Paired Raticate retest: reconstruct original lineups with the current
  // Mega build. Regular presets are unchanged by this revision.
  const baselinePath=new URL('../reports/league-v2-'+focusId+(process.env.MEGA_LEAGUE_ROLE_BASELINE_SUFFIX||'')+'.json',import.meta.url);
  if((slowbroTrial||process.env.MEGA_LEAGUE_ROLE_RETEST==='1'||focusId==='raticatemega'&&process.env.MEGA_LEAGUE_RATICATE_RETEST==='1')&&existsSync(baselinePath)){
   const baseline=JSON.parse(readFileSync(baselinePath,'utf8')).results.find(r=>r.format===format);
   const restore=(names,megaId)=>requireValidTeam(Dex,dex,names.map((name,i)=>{
    const preset=i===0?builds.find(x=>x.id===megaId):builds.find(x=>!x.mega&&id(x.set.species)===id(name));
    assert.ok(preset&&id(preset.set.species)===id(name),'Original lineup unavailable: '+name);
    return {...preset.set,moves:[...preset.set.moves],evs:{...preset.set.evs},...(preset.set.ivs?{ivs:{...preset.set.ivs}}:{})};
   }));
   focusTeams=baseline.focusTeamSets?baseline.focusTeamSets.map(team=>requireValidTeam(Dex,dex,[{...p.set,moves:[...p.set.moves],evs:{...p.set.evs},...(p.set.ivs?{ivs:{...p.set.ivs}}:{})},...team.slice(1)])):baseline.focusTeams.map(names=>{const team=restore(names,focusId);return butterfly?requireValidTeam(Dex,dex,[p.set,...team.slice(1)]):team;});
   opponents=baseline.opponentTeamSets?baseline.opponentTeamSets.map(team=>requireValidTeam(Dex,dex,team)):baseline.opponentTeams.map((names,i)=>restore(names,panel[i]));
  }
  const pairedBaseline=latiasBaseline||metagrossBaseline||salamenceBaseline||glalieBaseline||absolZBaseline||absolBaseline||chimechoBaseline||banetteBaseline||sharpedoBaseline||manectricBaseline||medichamBaseline||mawileBaseline||sableyeBaseline||gardevoirBaseline||swampertBaseline||blazikenBaseline||sceptileBaseline||tyranitarBaseline||houndoomBaseline||skarmoryBaseline||heracrossBaseline||scizorBaseline||ampharosBaseline||feraligatrBaseline;
  if(pairedBaseline){
   assert.equal(p.megaAbility,pairedBaseline.megaAbility);
   assert.deepEqual(dex.species.get(p.label).baseStats,pairedBaseline.megaStats);
   focusTeams=pairedBaseline.focusTeamSets.map(team=>requireValidTeam(Dex,dex,[p.set,...team.slice(1)]));
   opponents=pairedBaseline.opponentTeamSets.map(team=>requireValidTeam(Dex,dex,team));
   assert.deepEqual(opponents,pairedBaseline.opponentTeamSets);
   assert.deepEqual(focusTeams.map(team=>team.slice(1)),pairedBaseline.focusTeamSets.map(team=>team.slice(1)));
  }
  if(['terrain','terrain-control'].includes(chimechoTrial)){
   const partner={species:'Indeedee-F',ability:chimechoTrial==='terrain'?'Psychic Surge':'Own Tempo',
    item:'Sitrus Berry',nature:'Bold',evs:{hp:252,def:252,spd:4},moves:['Psychic','Follow Me','Helping Hand','Protect']};
   focusTeams=focusTeams.map(team=>requireValidTeam(Dex,dex,[team[0],partner,...team.slice(2)]));
  }
  if(mawilePartnerTrial){
   const partner=cresseliaSet();
   if(mawileTrial==='partner-control')partner.moves=partner.moves.map(move=>move==='Trick Room'?'Protect':move);
   focusTeams=focusTeams.map(team=>requireValidTeam(Dex,dex,[team[0],partner,...team.slice(2)]));
  }
  if(['keen-eye','drizzle'].includes(swampertTrial)){
   const partner={species:'Pelipper',ability:swampertTrial==='drizzle'?'Drizzle':'Keen Eye',item:'Sitrus Berry',
    nature:'Bold',evs:{hp:252,def:252,spd:4},moves:['Scald','Hurricane','Tailwind','Protect']};
   focusTeams=focusTeams.map(team=>requireValidTeam(Dex,dex,[team[0],partner,...team.slice(2)]));
  }
  if(['flash-fire','drought'].includes(houndoomTrial)){
   const partner={species:'Ninetales',ability:houndoomTrial==='drought'?'Drought':'Flash Fire',item:'Sitrus Berry',
    nature:'Timid',evs:{hp:252,spe:252,spd:4},moves:['Heat Wave','Will-O-Wisp','Helping Hand','Protect']};
   focusTeams=focusTeams.map(team=>requireValidTeam(Dex,dex,[team[0],partner,...team.slice(2)]));
  }
  if(meganiumTrial){
   requireValidTeam(Dex,dex,[p.set]);
   assert.equal(p.megaAbility,meganiumBaseline.megaAbility);assert.deepEqual(dex.species.get(p.label).baseStats,meganiumBaseline.megaStats);
   focusTeams=meganiumBaseline.focusTeamSets.map(t=>requireValidTeam(Dex,dex,[p.set,...t.slice(1)]));
   opponents=meganiumBaseline.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
   assert.deepEqual(opponents,meganiumBaseline.opponentTeamSets);
   assert.deepEqual(focusTeams.map(t=>t.slice(1)),meganiumBaseline.focusTeamSets.map(t=>t.slice(1)));
  }
  if(altariaTrial){
   requireValidTeam(Dex,dex,[p.set]);
   assert.equal(p.megaAbility,altariaBaseline.megaAbility);assert.deepEqual(dex.species.get(p.label).baseStats,altariaBaseline.megaStats);
   focusTeams=altariaBaseline.focusTeamSets.map(t=>requireValidTeam(Dex,dex,[p.set,...t.slice(1)]));
   opponents=altariaBaseline.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
   assert.deepEqual(opponents,altariaBaseline.opponentTeamSets);
   assert.deepEqual(focusTeams.map(t=>t.slice(1)),altariaBaseline.focusTeamSets.map(t=>t.slice(1)));
  }
  if(aggronTrial){
   requireValidTeam(Dex,dex,[p.set]);
   assert.equal(p.megaAbility,aggronBaseline.megaAbility);assert.deepEqual(dex.species.get(p.label).baseStats,aggronBaseline.megaStats);
   focusTeams=aggronBaseline.focusTeamSets.map(t=>requireValidTeam(Dex,dex,[p.set,...t.slice(1)]));
   opponents=aggronBaseline.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
   assert.deepEqual(opponents,aggronBaseline.opponentTeamSets);
   assert.deepEqual(focusTeams.map(t=>t.slice(1)),aggronBaseline.focusTeamSets.map(t=>t.slice(1)));
  }
  if(emboarTrial){
   requireValidTeam(Dex,dex,[p.set]);
   assert.equal(p.megaAbility,emboarBaseline.megaAbility);assert.deepEqual(dex.species.get(p.label).baseStats,emboarBaseline.megaStats);
   focusTeams=emboarBaseline.focusTeamSets.map(t=>requireValidTeam(Dex,dex,[p.set,...t.slice(1)]));
   opponents=emboarBaseline.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
   assert.deepEqual(opponents,emboarBaseline.opponentTeamSets);
   assert.deepEqual(focusTeams.map(t=>t.slice(1)),emboarBaseline.focusTeamSets.map(t=>t.slice(1)));
  }
  if(froslassTrial){
   requireValidTeam(Dex,dex,[p.set]);
   assert.equal(p.megaAbility,froslassBaseline.megaAbility);assert.deepEqual(dex.species.get(p.label).baseStats,froslassBaseline.megaStats);
   focusTeams=froslassBaseline.focusTeamSets.map(t=>requireValidTeam(Dex,dex,[p.set,...t.slice(1)]));
   opponents=froslassBaseline.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
   assert.deepEqual(opponents,froslassBaseline.opponentTeamSets);
   assert.deepEqual(focusTeams.map(t=>t.slice(1)),froslassBaseline.focusTeamSets.map(t=>t.slice(1)));
  }
  if(dragoniteTrial){
   requireValidTeam(Dex,dex,[p.set]);
   assert.equal(p.megaAbility,dragoniteBaseline.megaAbility);assert.deepEqual(dex.species.get(p.label).baseStats,dragoniteBaseline.megaStats);
   focusTeams=dragoniteBaseline.focusTeamSets.map(t=>requireValidTeam(Dex,dex,[p.set,...t.slice(1)]));
   opponents=dragoniteBaseline.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
   assert.deepEqual(opponents,dragoniteBaseline.opponentTeamSets);
   assert.deepEqual(focusTeams.map(t=>t.slice(1)),dragoniteBaseline.focusTeamSets.map(t=>t.slice(1)));
  }
  if(drampaTrial){
   requireValidTeam(Dex,dex,[p.set]);
   assert.equal(p.megaAbility,drampaBaseline.megaAbility);assert.deepEqual(dex.species.get(p.label).baseStats,drampaBaseline.megaStats);
   focusTeams=drampaBaseline.focusTeamSets.map(t=>requireValidTeam(Dex,dex,[p.set,...t.slice(1)]));
   opponents=drampaBaseline.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
   assert.deepEqual(opponents,drampaBaseline.opponentTeamSets);
   assert.deepEqual(focusTeams.map(t=>t.slice(1)),drampaBaseline.focusTeamSets.map(t=>t.slice(1)));
   if(drampaTrial==='room-partner'){
    const partner=cresseliaSet();requireValidTeam(Dex,dex,[partner]);
    focusTeams=focusTeams.map(t=>{
     const rest=t.slice(1),existing=rest.findIndex(x=>id(x.species)==='cresselia');rest.splice(existing>=0?existing:0,1);
     return requireValidTeam(Dex,dex,[t[0],partner,...rest]);
    });
   }
  }
  if(steelixTrial){
   requireValidTeam(Dex,dex,[p.set]);
   assert.equal(p.megaAbility,steelixBaseline.megaAbility);assert.deepEqual(dex.species.get(p.label).baseStats,steelixBaseline.megaStats);
   focusTeams=steelixBaseline.focusTeamSets.map(t=>requireValidTeam(Dex,dex,[p.set,...t.slice(1)]));
   opponents=steelixBaseline.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
   assert.deepEqual(opponents,steelixBaseline.opponentTeamSets);
   assert.deepEqual(focusTeams.map(t=>t.slice(1)),steelixBaseline.focusTeamSets.map(t=>t.slice(1)));
   if(steelixSandTrial){
    const partner={species:'Tyranitar',item:'Sitrus Berry',ability:'Sand Stream',nature:'Careful',evs:{hp:252,atk:252,spd:4},ivs:{hp:31,atk:31,def:31,spa:31,spd:31,spe:31},moves:['Rock Slide','Crunch','Ice Punch','Protect'],level:100};
    requireValidTeam(Dex,dex,[partner]);
    focusTeams=focusTeams.map(t=>{
     const rest=t.slice(1),existing=rest.findIndex(x=>id(x.species)==='tyranitar');rest.splice(existing>=0?existing:0,1);
     return requireValidTeam(Dex,dex,[t[0],partner,...rest]);
    });
   }
  }
  if(cameruptTrial){
   requireValidTeam(Dex,dex,[p.set]);
   assert.equal(p.megaAbility,cameruptBaseline.megaAbility);assert.deepEqual(dex.species.get(p.label).baseStats,cameruptBaseline.megaStats);
   focusTeams=cameruptBaseline.focusTeamSets.map(t=>requireValidTeam(Dex,dex,[p.set,...t.slice(1)]));
   opponents=cameruptBaseline.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
   assert.deepEqual(focusTeams.map(t=>t.slice(1)),cameruptBaseline.focusTeamSets.map(t=>t.slice(1)));
   assert.deepEqual(opponents,cameruptBaseline.opponentTeamSets);
   if(cameruptStormTrial&&cameruptTrial!=='storm-control'){
    const partner={species:'Gastrodon',item:'Leftovers',ability:'Storm Drain',nature:'Relaxed',evs:{hp:252,def:252,spd:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:0},moves:['Earth Power','Ice Beam','Recover','Protect'],level:100};
    requireValidTeam(Dex,dex,[partner]);
    focusTeams=focusTeams.map(t=>{
     const rest=t.slice(1),existing=rest.findIndex(x=>id(dex.species.get(x.species).baseSpecies||x.species)==='gastrodon');
     rest.splice(existing>=0?existing:0,1);
     return requireValidTeam(Dex,dex,[t[0],partner,...rest]);
    });
   }else if(cameruptPartnerTrial){
    const partner=cameruptTrial==='partner-control'?cameruptBaseline.focusTeamSets[0][1]:cameruptTrial==='cresselia'?cresseliaSet():{species:'Jellicent',item:'Sitrus Berry',ability:'Water Absorb',nature:'Relaxed',evs:{hp:252,def:252,spd:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:0},moves:['Trick Room','Scald','Recover','Strength Sap'],level:100};
    requireValidTeam(Dex,dex,[partner]);
    focusTeams=focusTeams.map(t=>requireValidTeam(Dex,dex,[t[0],partner,...t.slice(2)]));
    assert.deepEqual(focusTeams.map(t=>t.slice(2)),cameruptBaseline.focusTeamSets.map(t=>t.slice(2)));
   }else if(cameruptTrial==='room-partner'){
    const partner=cameruptBaseline.focusTeamSets[0][1];assert.equal(partner.species,'Exeggutor-Alola');assert.ok(partner.moves.includes('Trick Room'));
    focusTeams=focusTeams.map(t=>{
     const rest=t.slice(1),existing=rest.findIndex(x=>id(x.species)==='exeggutoralola'||id(x.species)==='exeggutor');
     rest.splice(existing>=0?existing:0,1);
     return requireValidTeam(Dex,dex,[t[0],partner,...rest]);
    });
   }
  }
  if(meowsticTrial){
   requireValidTeam(Dex,dex,[p.set]);assert.equal(p.set.gender,'M');
   assert.equal(p.megaAbility,meowsticBaseline.megaAbility);assert.deepEqual(dex.species.get(p.label).baseStats,meowsticBaseline.megaStats);
   focusTeams=meowsticBaseline.focusTeamSets.map(t=>requireValidTeam(Dex,dex,[p.set,...t.slice(1)]));
   opponents=meowsticBaseline.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
   assert.deepEqual(focusTeams.map(t=>t.slice(1)),meowsticBaseline.focusTeamSets.map(t=>t.slice(1)));
   assert.deepEqual(opponents,meowsticBaseline.opponentTeamSets);
  }
  if(dragalgeTrial){
   requireValidTeam(Dex,dex,[p.set]);
   assert.equal(p.megaAbility,officialBaseline.megaAbility);
   assert.deepEqual(dex.species.get(p.label).baseStats,officialBaseline.megaStats);
   focusTeams=officialBaseline.focusTeamSets.map(t=>requireValidTeam(Dex,dex,[p.set,...t.slice(1)]));
   opponents=officialBaseline.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
   assert.deepEqual(focusTeams.map(t=>t.slice(1)),officialBaseline.focusTeamSets.map(t=>t.slice(1)));
   assert.deepEqual(opponents,officialBaseline.opponentTeamSets);
   if(dragalgeTrial==='room-partner'){
    const partner=cresseliaSet();requireValidTeam(Dex,dex,[partner]);
    focusTeams=focusTeams.map(t=>{
     const rest=t.slice(1),existing=rest.findIndex(x=>id(x.species)==='cresselia');
     if(existing>=0)rest.splice(existing,1);else rest.shift();
     return requireValidTeam(Dex,dex,[t[0],partner,...rest]);
    });
   }
  }
  if(butterfly){
   const baseline=JSON.parse(readFileSync(baselinePath,'utf8')).results.find(r=>r.format===format);
   assert.deepEqual(opponents.map(t=>t.map(x=>x.species)),baseline.opponentTeams);
   assert.deepEqual(focusTeams.map(t=>t.map(x=>x.species)),baseline.focusTeams);
   assert.ok(focusTeams.every(t=>JSON.stringify(t[0])===JSON.stringify(p.set)));
   assert.equal(p.megaAbility,'Magic Guard');assert.deepEqual(dex.species.get(p.label).baseStats,baseline.megaStats);
  }
  if(defensiveParasect||setupVenomoth||variant){
   const baseline=JSON.parse(readFileSync(baselinePath,'utf8')).results.find(r=>r.format===format);
   assert.ok(baseline.focusTeamSets&&baseline.opponentTeamSets,'Exact paired baseline required');
   assert.deepEqual(opponents,baseline.opponentTeamSets);
   assert.deepEqual(focusTeams.map(team=>team.slice(1)),baseline.focusTeamSets.map(team=>team.slice(1)));
   if(defensiveParasect)assert.ok(focusTeams.every(team=>team[0].nature==='Sassy'&&team[0].evs.spd===252&&team[0].evs.atk===4));
   if(setupVenomoth)assert.ok(focusTeams.every(team=>team[0].moves.join('|')==='Protect|Sleep Powder|Bug Buzz|Quiver Dance'));
   if(variant){assert.deepEqual(focusTeams,baseline.focusTeamSets);assert.deepEqual(p.set,baseline.set);assert.equal(p.megaAbility,variant);assert.deepEqual(dex.species.get(p.label).baseStats,baseline.megaStats);}
  }
  const reference=pairedBaseline||meganiumBaseline||altariaBaseline||aggronBaseline||emboarBaseline||froslassBaseline||dragoniteBaseline||drampaBaseline||steelixBaseline||cameruptBaseline||meowsticBaseline||officialBaseline||(slowbroTrial||variant||roomTrial||butterfly||parasite||feedingTrial||queenTrial||snakeTrial||ratTrial||mothTrial?JSON.parse(readFileSync(baselinePath,'utf8')).results.find(r=>r.format===format):null);
  if(slowbroTrial){
   assert.ok(reference.focusTeamSets&&reference.opponentTeamSets,'Exact paired Slowbro baseline required');
   assert.deepEqual(opponents,reference.opponentTeamSets);
   assert.deepEqual(focusTeams.map(t=>t.slice(1)),reference.focusTeamSets.map(t=>t.slice(1)));
   assert.ok(focusTeams.every(t=>JSON.stringify(t[0])===JSON.stringify(p.set)));
   assert.equal(p.megaAbility,reference.megaAbility);assert.deepEqual(dex.species.get(p.label).baseStats,reference.megaStats);
  }
  if(roomTrial){
   assert.ok(['revised','trick-room'].includes(roomTrial));assert.deepEqual(opponents,reference.opponentTeamSets);
   assert.deepEqual(focusTeams.map(team=>team.slice(1)),reference.focusTeamSets.map(team=>team.slice(1)));
   assert.ok(focusTeams.every(team=>team[0].moves.join('|')==='Drain Punch|Liquidation|Protect|Encore'));
   if(roomTrial==='trick-room')focusTeams=focusTeams.map(team=>requireValidTeam(Dex,dex,trickRoomPair(team)));
  }
  if(mothTrial){
   assert.deepEqual(focusTeams,reference.focusTeamSets);
   assert.deepEqual(opponents,reference.opponentTeamSets);
   assert.deepEqual(p.set,reference.set);
   assert.equal(p.megaAbility,'Tinted Lens');
   assert.deepEqual(dex.species.get(p.label).baseStats,reference.megaStats);
   if(['clefairy','incineroar'].includes(mothTrial)){
    const partner=mothTrial==='clefairy'?{species:'Clefairy',item:'Eviolite',ability:'Friend Guard',nature:'Bold',evs:{hp:252,def:252,spd:4},moves:['Follow Me','Helping Hand','Moonblast','Protect'],level:100,ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:31}}:{species:'Incineroar',item:'Heavy-Duty Boots',ability:'Intimidate',nature:'Adamant',evs:{hp:252,atk:252,spd:4},moves:['Fake Out','Flare Blitz','Knock Off','Parting Shot'],level:100,ivs:{hp:31,atk:31,def:31,spa:31,spd:31,spe:31}};
    focusTeams=focusTeams.map(team=>{
     const existing=team.findIndex(x=>id(x.species)===id(partner.species));
     assert.ok(existing<=1,'Unexpected duplicate partner outside designated slot');
     return requireValidTeam(Dex,dex,[team[0],{...partner,moves:[...partner.moves],evs:{...partner.evs},ivs:{...partner.ivs}},...team.slice(2)]);
    });
   }
  }
  if(ratTrial){
   assert.deepEqual(focusTeams.map(t=>t.map(x=>x.species)),reference.focusTeams);
   assert.deepEqual(opponents.map(t=>t.map(x=>x.species)),reference.opponentTeams);
   assert.deepEqual(p.set,reference.set);
   assert.equal(p.megaAbility,'Strong Jaw');
   assert.deepEqual(dex.species.get(p.label).baseStats,reference.megaStats);
   if(ratTrial==='corviknight'){
    const partner={species:'Corviknight',item:'Leftovers',ability:'Pressure',nature:'Impish',evs:{hp:252,def:252,spd:4},moves:['Roost','U-turn','Defog','Body Press'],level:100,ivs:{hp:31,atk:31,def:31,spa:31,spd:31,spe:0}};
    focusTeams=focusTeams.map(team=>{
     const existing=team.findIndex(x=>id(x.species)==='corviknight');
     const slot=existing>=1?existing:1;
     return requireValidTeam(Dex,dex,team.map((x,i)=>i===slot?{...partner,evs:{...partner.evs},moves:[...partner.moves],ivs:{...partner.ivs}}:x));
    });
   }
  }
  if(snakeTrial){
   assert.deepEqual(opponents,reference.opponentTeamSets);
   assert.deepEqual(focusTeams.map(t=>t.slice(1)),reference.focusTeamSets.map(t=>t.slice(1)));
   if(snakeTrial==='control')assert.deepEqual(focusTeams,reference.focusTeamSets);
   assert.equal(p.megaAbility,'Dread Pattern');
   assert.deepEqual(dex.species.get(p.label).baseStats,reference.megaStats);
  }
  if(queenTrial){
   assert.deepEqual(opponents,reference.opponentTeamSets);
   assert.deepEqual(focusTeams.map(t=>t.slice(1)),reference.focusTeamSets.map(t=>t.slice(1)));
   if(queenTrial==='control')assert.deepEqual(focusTeams,reference.focusTeamSets);
   assert.equal(p.megaAbility,'Friend Guard');
   assert.deepEqual(dex.species.get(p.label).baseStats,reference.megaStats);
  }
  if(feedingTrial){
   assert.deepEqual(focusTeams,reference.focusTeamSets);
   assert.deepEqual(opponents,reference.opponentTeamSets);
   assert.deepEqual(p.set,reference.set);
   assert.equal(p.megaAbility,feedingTrial);
   assert.deepEqual(dex.species.get(p.label).baseStats,reference.megaStats);
  }
  if(parasite){
   assert.deepEqual(opponents,reference.opponentTeamSets);
   assert.deepEqual(focusTeams,reference.focusTeamSets);
   if(parasite==='trick-room')focusTeams=focusTeams.map(team=>requireValidTeam(Dex,dex,trickRoomPair(team)));
  }
  if(butterfly==='paired-lead'){
   assert.deepEqual(opponents,reference.opponentTeamSets);
   assert.deepEqual(focusTeams,reference.focusTeamSets);
   focusTeams=focusTeams.map(team=>{
    assert.equal(id(team[1].species),'amoonguss');
    const partner={...team[1],moves:['Rage Powder','Spore','Pollen Puff','Protect']};
    return requireValidTeam(Dex,dex,[team[0],partner,...team.slice(2)]);
   });
  }
  const rows=[],errors=[];
  for(let i=0;i<100;i++){
   const index=i%panel.length,round=Math.floor(i/panel.length),lineup=(index+round*3)%focusTeams.length,one=focusTeams[lineup],two=opponents[index],random=rng(527193+offset+i*1109);
   const seed=Array.from({length:4},()=>Math.floor(random()*65536));
   if(reference){assert.deepEqual(seed,reference.rows[i].seed);assert.equal(panel[index],reference.rows[i].opponent);assert.equal(lineup,reference.rows[i].lineup);}
   try{
    const leads=[],opponentLeads=[];let turn=0,participated=false;
    const feeding={selfBoostedHits:0,allyBoostedHits:0};
    const mothPartnerMoves={followMe:0,helpingHand:0,fakeOut:0,partingShot:0,protect:0};
    const butterflyMoves={sleepPowderUses:0,sleepInflictions:0,tailwindUses:0,tailwindStarts:0,quiverDanceUses:0,ragePowderUses:0,pollenPuffUses:0,amoongussSporeUses:0};let butterflyAction='';
    const dread=focusId==='arbokmega'?createDreadPatternMetrics():null;
    const iron=focusId==='sandslashmega'?createIronCurlMetrics():null;
    const guard=focusId==='nidoqueenmega'?createFriendGuardMetrics(dex):null;
    const fluffy=focusId==='wigglytuffmega'?createFluffyMetrics(dex):null;
    const triage=focusId==='vileplumemega'?createTriageMetrics(dex):null;
    const deadHost=focusId==='parasectmega'?createDeadHostMetrics(dex):null;
    const tintedLens=focusId==='venomothmega'?createTintedLensMetrics(dex):null;
    const stakeout=focusId==='dugtriomega'?createStakeoutMetrics(dex):null;
    const opening=['persianmega','golduckmega'].includes(focusId)?createOpeningMetrics(dex,focusId):null;
    const bruiser=['arcaninemega','poliwrathmega'].includes(focusId)?createBruiserMetrics(dex,focusId):null;
    const room=drampaTrial&&format==='doubles'||cameruptTrial&&format==='doubles'||dragalgeRoom||slowbroTrial||roomTrial||parasite?createRoomMetrics(dex,'p1',focusId,cameruptStormTrial?'gastrodon':cameruptPartnerTrial?id(focusTeams[0][1].species):'cresselia'):null;
    const snowSupport=focusId==='dewgongmega'?{snowStarts:0,veilAttempts:0,veilStarts:0,blizzardUses:0}:null;
    const storm=cameruptStormTrial?{activations:0,boosts:0}:null;
    let dewgongMove=false;
    const poison=['victreebelmega','tentacruelmega'].includes(focusId)?createPoisonMetrics(dex,focusId):null;
    const focusSpecies=id(p.set.species),focusForm=id(p.label);
    const result=await simulateBattle(dex,one,two,p,{difficulty:'hard',format,turnLimit:150,seed,rng1:rng(76129+i*79+offset),rng2:rng(82771+i*97+offset),previewLeads1:meganiumTrial==='support-lead'||drampaTrial==='room-partner'||steelixTrial==='sand-lead'||cameruptTrial==='storm-lead'||cameruptPartnerTrial||cameruptTrial==='room-partner'||dragalgeTrial==='room-partner'||roomTrial==='trick-room'||butterfly==='paired-lead'||parasite==='trick-room'||mothTrial&&mothTrial!=='control'?[1,2]:null,onEvent:line=>{
      if(snowSupport){const [,kind,a='',b='',...rest]=line.split('|');const ownDewgong=a.startsWith('p1')&&/Dewgong/i.test(a);if(kind==='move'){dewgongMove=ownDewgong&&b==='Aurora Veil';if(dewgongMove)snowSupport.veilAttempts++;if(ownDewgong&&b==='Blizzard')snowSupport.blizzardUses++;}if(kind==='-weather'&&['snow','snowscape'].includes(id(a))&&[b,...rest].some(x=>/\[of\] p1[a-z]?: Dewgong/i.test(x)))snowSupport.snowStarts++;if(kind==='-sidestart'&&a.startsWith('p1')&&id(b.replace(/^move: /i,''))==='auroraveil'&&dewgongMove)snowSupport.veilStarts++;}
     dread?.event(line);iron?.event(line);guard?.event(line);fluffy?.event(line);triage?.event(line);deadHost?.event(line);tintedLens?.event(line);stakeout?.event(line);opening?.event(line);bruiser?.event(line);room?.event(line);poison?.event(line);
     const [,kind,actor,details]=line.split('|');
     if(storm&&/^p1[a-z]?: Gastrodon(?:-East)?$/i.test(actor||'')){
      if(kind==='-activate'&&/storm drain/i.test(details||''))storm.activations++;
      if(kind==='-boost'&&details==='spa'&&/Storm Drain/i.test(line))storm.boosts++;
     }
     if(feedingTrial&&kind==='-activate'&&/^p1/.test(actor)&&details==='ability: Feeding Ground'){const source=line.split('|').slice(4).join('|');feeding[/Parasect/i.test(source)?'selfBoostedHits':'allyBoostedHits']++;}
     if(mothTrial&&kind==='move'&&/^p1[a-z]?: (Clefairy|Incineroar)$/i.test(actor)){const key={followme:'followMe',helpinghand:'helpingHand',fakeout:'fakeOut',partingshot:'partingShot',protect:'protect'}[id(details)];if(key)mothPartnerMoves[key]++;}
     if(butterfly){
      if(['turn','switch','drag','cant','move'].includes(kind))butterflyAction='';
      if(kind==='move'&&/^p1[a-z]?: Butterfree(?:-Mega)?$/i.test(actor)){butterflyAction=id(details);const key={sleeppowder:'sleepPowderUses',tailwind:'tailwindUses',quiverdance:'quiverDanceUses'}[butterflyAction];if(key)butterflyMoves[key]++;}
      if(kind==='move'&&/^p1[a-z]?: Amoonguss$/i.test(actor)){const key={ragepowder:'ragePowderUses',pollenpuff:'pollenPuffUses',spore:'amoongussSporeUses'}[id(details)];if(key)butterflyMoves[key]++;}
      if(kind==='-status'&&/^p2/.test(actor)&&details==='slp'&&butterflyAction==='sleeppowder')butterflyMoves.sleepInflictions++;
      if(kind==='-sidestart'&&/^p1/.test(actor)&&/Tailwind/i.test(details)&&butterflyAction==='tailwind')butterflyMoves.tailwindStarts++;
     }
     if(kind==='turn')turn=Number(actor);
     if(kind==='switch'||kind==='drag'){
      const species=String(details||'').split(',')[0],isOwn=/^p1[a-z]?: /.test(actor),isFoe=/^p2[a-z]?: /.test(actor);
      if(!turn&&kind==='switch'){if(isOwn)leads.push(species);if(isFoe)opponentLeads.push(species);}
      if(isOwn&&[focusSpecies,focusForm].includes(id(species)))participated=true;
     }
    }});
    rows.push({...result,...(storm?{storm}:{}),...(snowSupport?{snowSupport}:{}),...(mothTrial?{mothPartnerMoves}:{}),...(feedingTrial?{feeding}:{}),...(butterfly?{butterflyMoves}:{}),...(dread?{dreadPattern:dread.totals}:{}),...(iron?{ironCurl:iron.totals}:{}),...(guard?{friendGuard:guard.totals}:{}),...(fluffy?{fluffy:fluffy.totals}:{}),...(triage?{triage:triage.totals}:{}),...(deadHost?{deadHost:deadHost.totals}:{}),...(tintedLens?{tintedLens:tintedLens.totals}:{}),...(stakeout?{stakeout:stakeout.totals}:{}),...(opening?{opening:opening.totals}:{}),...(bruiser?{bruiser:bruiser.totals}:{}),...(room?{room:room.totals}:{}),...(poison?{poison:poison.totals}:{}),scenario:i,opponent:panel[index],lineup,seed,leads,opponentLeads,focusLed:leads.some(n=>[focusSpecies,focusForm].includes(id(n))),participated});
   }catch(e){errors.push({scenario:i,opponent:panel[index],message:String(e.message||e)});}
  }
  const matchups=panel.map(key=>({mega:key,...summarize(rows.filter(r=>r.opponent===key))}));
  const result={focus:focusId,format,difficulty:'hard',requested:100,set:roomTrial==='trick-room'?focusTeams[0][0]:p.set,megaStats:dex.species.get(p.label).baseStats,megaAbility:p.megaAbility,intendedRole:intendedRole(focusId,format),...summarize(rows),...(focusId==='dewgongmega'?{snowSupportPerformance:Object.fromEntries(['snowStarts','veilAttempts','veilStarts','blizzardUses'].map(k=>[k,rows.reduce((sum,r)=>sum+(r.snowSupport?.[k]||0),0)]))}:{}),...(focusId==='arbokmega'?{dreadPatternPerformance:summarizeDreadPattern(rows)}:{}),...(focusId==='sandslashmega'?{ironCurlPerformance:summarizeIronCurl(rows)}:{}),...(focusId==='nidoqueenmega'?{friendGuardPerformance:summarizeFriendGuard(rows)}:{}),...(focusId==='wigglytuffmega'?{fluffyPerformance:summarizeFluffy(rows)}:{}),...(focusId==='vileplumemega'?{triagePerformance:summarizeTriage(rows)}:{}),...(focusId==='parasectmega'?{deadHostPerformance:summarizeDeadHost(rows)}:{}),...(focusId==='venomothmega'?{tintedLensPerformance:summarizeTintedLens(rows)}:{}),...(focusId==='dugtriomega'?{stakeoutPerformance:summarizeStakeout(rows),...(variant?{comparisonNote:'Experimental ability applies to both Dugtrio-Mega forms in mirrors; non-mirror subset is the isolated comparison.'}:{})}:{}),...(['persianmega','golduckmega'].includes(focusId)?{openingPerformance:summarizeOpening(rows)}:{}),...(['arcaninemega','poliwrathmega'].includes(focusId)?{bruiserPerformance:summarizeBruiser(rows)}:{}),...(slowbroTrial||roomTrial||parasite?{roomTrial:slowbroTrial?'slowbro-moveset':roomTrial||parasite,roomPerformance:summarizeRoom(rows)}:{}),...(['victreebelmega','tentacruelmega'].includes(focusId)?{poisonPerformance:summarizePoison(rows)}:{}),...(mothTrial?{mothTrial,mothPartnerPerformance:Object.fromEntries(Object.keys(rows[0]?.mothPartnerMoves||{}).map(k=>[k,rows.reduce((sum,r)=>sum+(r.mothPartnerMoves?.[k]||0),0)]))}:{}),...(ratTrial?{ratTrial}:{}),...(snakeTrial?{snakeTrial}:{}),...(queenTrial?{queenTrial}:{}),...(feedingTrial?{feedingTrial,feedingPerformance:{selfBoostedHits:rows.reduce((sum,r)=>sum+r.feeding.selfBoostedHits,0),allyBoostedHits:rows.reduce((sum,r)=>sum+r.feeding.allyBoostedHits,0),boostedGames:rows.filter(r=>r.feeding.selfBoostedHits+r.feeding.allyBoostedHits>0).length}}:{}),...(butterfly?{butterflyVariant:butterfly,butterflyPerformance:Object.fromEntries(Object.keys(rows[0]?.butterflyMoves||{}).map(k=>[k,rows.reduce((sum,r)=>sum+(r.butterflyMoves?.[k]||0),0)]))}:{}),...(latiasTrial?{latiasTrial}:{}),...(metagrossTrial?{metagrossTrial}:{}),...(salamenceTrial?{salamenceTrial}:{}),...(glalieTrial?{glalieTrial}:{}),...(absolZTrial?{absolZTrial}:{}),...(absolTrial?{absolTrial}:{}),...(chimechoTrial?{chimechoTrial}:{}),...(banetteTrial?{banetteTrial}:{}),...(sharpedoTrial?{sharpedoTrial}:{}),...(manectricTrial?{manectricTrial}:{}),...(medichamTrial?{medichamTrial}:{}),...(mawileTrial?{mawileTrial}:{}),...(sableyeTrial?{sableyeTrial}:{}),...(gardevoirTrial?{gardevoirTrial}:{}),...(swampertTrial?{swampertTrial}:{}),...(blazikenTrial?{blazikenTrial}:{}),...(sceptileTrial?{sceptileTrial}:{}),...(tyranitarTrial?{tyranitarTrial}:{}),...(houndoomTrial?{houndoomTrial}:{}),...(skarmoryTrial?{skarmoryTrial}:{}),...(heracrossTrial?{heracrossTrial}:{}),...(scizorTrial?{scizorTrial}:{}),...(ampharosTrial?{ampharosTrial}:{}),...(feraligatrTrial?{feraligatrTrial}:{}),...(meganiumTrial?{meganiumTrial}:{}),...(altariaTrial?{altariaTrial}:{}),...(aggronTrial?{aggronTrial}:{}),...(emboarTrial?{emboarTrial}:{}),...(froslassTrial?{froslassTrial}:{}),...(dragoniteTrial?{dragoniteTrial}:{}),...(drampaTrial?{drampaTrial,...(format==='doubles'?{drampaRoomPerformance:summarizeRoom(rows)}:{})}:{}),...(steelixTrial?{steelixTrial}:{}),...(cameruptStormTrial?{stormPerformance:{activations:rows.reduce((sum,r)=>sum+(r.storm?.activations||0),0),boosts:rows.reduce((sum,r)=>sum+(r.storm?.boosts||0),0),activationGames:rows.filter(r=>r.storm?.activations||r.storm?.boosts).length}}:{}),...(cameruptTrial?{cameruptTrial,...(format==='doubles'?{cameruptRoomPerformance:summarizeRoom(rows)}:{})}:{}),...(meowsticTrial?{meowsticTrial}:{}),...(dragalgeTrial?{dragalgeTrial,...(dragalgeRoom?{dragalgeRoomPerformance:summarizeRoom(rows)}:{})}:{}),focusLed:rows.filter(r=>r.focusLed).length,participated:rows.filter(r=>r.participated).length,errors,matchups,focusTeams:focusTeams.map(t=>t.map(s=>s.species)),opponentTeams:opponents.map(t=>t.map(s=>s.species)),focusTeamSets:focusTeams,opponentTeamSets:opponents,rows};
  if(reportDir){writeFileSync(join(reportDir,focusId+'-'+format+'.json'),JSON.stringify(result,null,2)+'\n');console.log('LEAGUE_SUMMARY '+JSON.stringify({focus:focusId,format,games:result.games,wins:result.wins,losses:result.losses,limited:result.limited,winRate:result.winRate,errors:result.errors,rolePerformance:result.rolePerformance}));}
  else console.log('LEAGUE_RESULT '+JSON.stringify(result));
  assert.equal(rows.length+errors.length,100);
  assert.equal(errors.length,0,'Benchmark simulator errors');
 }
});

}

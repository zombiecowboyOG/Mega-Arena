import {Dex,BattleStreams,Teams} from '@pkmn/sim';
import {customMegas,makeMod,id,releasedMegas,checkReleaseSet} from './roster.js';
import {trainers,getTrainer,trainerMegaOptions,trainerAceMega,makeTrainerTeam} from './trainers.js';
import {createPartyTracker} from './party.js';
import {validateTeam,requireValidTeam} from './validation.js';
import {runPlaytest} from './playtest.js';
import {complementaryTeam,draftOptions,draftMegas,finishDraft} from './team-modes.js';
import {regions,getRegion,loadProgress,beginRun,pickPokemon,lockTeam,nextTrainer,enterBattle,finishBattle,abandonRun,badgesFor} from './nuzlocke.js';
import {ArenaAI} from './arena-ai.js';
import {createPlayback} from './playback.js';
import {buildCatalog,randomTeam} from './builds.js';
import {parseCondition,sideOf,speciesOf,spriteURL,createBattleLog,displaySpecies} from './protocol.js';
const $=x=>document.getElementById(x);const setStatus=s=>$('status').textContent=s;
const arenaMessage=s=>{$('arena-message').textContent=s||' ';$('arena-message').classList.toggle('active-message',!!s);};
for(const key of ['difficulty','difficulty1','battle-speed']){const el=$(key),saved=localStorageSafe('mega.'+key);if(saved&&Array.from(el.options).some(o=>o.value===saved))el.value=saved;el.onchange=()=>{try{localStorage.setItem('mega.'+key,el.value)}catch{}};}
function localStorageSafe(key){try{return localStorage.getItem(key)}catch{return null}}
const sample1=['Jolteon @ Jolteonite','Ability: Volt Absorb','EVs: 4 Def / 252 SpA / 252 Spe','Timid Nature','- Thunderbolt','- Shadow Ball','- Volt Switch','- Protect','','Blastoise @ Leftovers','Ability: Torrent','EVs: 252 HP / 252 Def / 4 SpD','Bold Nature','- Surf','- Ice Beam','- Rapid Spin','- Protect'].join('\n');
let partyTracker=null,catalog=[],currentTeam=[],dex,battleLog=createBattleLog(),session=null,serial=0;const active={p1:null,p2:null};
const button=(label,fn,disabled=false)=>{const b=document.createElement('button');b.textContent=label;b.disabled=disabled;b.onclick=fn;return b};
function log(s){if(!s)return;const d=document.createElement('div');d.textContent=s;if(/^Turn \d+$/.test(s))d.className='log-turn';else if(/Mega Evolved|Electromorphosis|ability,/.test(s))d.className='log-effect';$('log').append(d);$('log').scrollTop=$('log').scrollHeight;}
function storageGet(k,f){try{return localStorage.getItem(k)||f}catch{return f}}
function element(tag,value){const el=document.createElement(tag);if(value!==undefined)el.textContent=value;return el}
function showReference(kind,name){
 const data=dex[kind]?.get(name);if(!data?.exists)return;
 $('reference-title').textContent=kind==='species'?displaySpecies(data.name):data.name;
 const body=$('reference-body');body.replaceChildren();
 if(kind==='species'){
  body.append(element('p',data.types.join(' / ')));
  for(const [stat,value] of Object.entries(data.baseStats||{}))body.append(element('p',stat.toUpperCase()+': '+value));
  body.append(element('p','Base stat total: '+Object.values(data.baseStats||{}).reduce((a,b)=>a+b,0)));
  for(const ability of new Set(Object.values(data.abilities||{})))body.append(refButton('abilities',ability));
 }else{
  if(kind==='moves')body.append(element('p',data.type+' · '+data.category+' · Power '+(data.basePower||'—')+' · Accuracy '+(data.accuracy===true?'Always hits':data.accuracy+'%')+' · PP '+data.pp+' · Priority '+data.priority));
  body.append(element('p',data.desc||data.shortDesc||'No detailed description is available in the simulator data.'));
 }
 const dialog=$('reference-dialog');if(!dialog.open)dialog.showModal();
}
function refButton(kind,name,label=name){const b=button(label,()=>showReference(kind,name));b.className='reference-button';return b;}
$('close-reference').onclick=()=>$('reference-dialog').close();
let testController=null,testReport=null;
function renderReport(summary){
 const el=$('test-results');el.replaceChildren();
 const metrics=[['Battles run',summary.games],['Wins / losses / draws',summary.wins+' / '+summary.losses+' / '+summary.draws],['Turn-limit / incomplete',summary.limited],['Win rate (decided games)',summary.winRate===null?'—':summary.winRate.toFixed(1)+'%'],['Mega transformations',summary.transformed+' / '+summary.games],['Mega survival (completed games)',summary.survived+' / '+summary.transformedCompleted],['Mean direct damage after Mega Evolution',summary.averageDamage===null?'—':summary.averageDamage.toFixed(1)+'% max HP'],['Mean explicit ability activations',summary.averageActivations===null?'—':summary.averageActivations.toFixed(2)],['Mean turns',summary.averageTurns===null?'—':summary.averageTurns.toFixed(1)]];
 for(const [key,value] of metrics){const row=element('div');row.className='report-row';row.append(element('span',key),element('strong',value));el.append(row)}
}
function initPlaytest(){
 const mega=$('test-mega'),foe=$('test-opponent');
 for(const p of catalog.filter(p=>p.mega)){const o=element('option',displaySpecies(p.label));o.value=p.id;mega.append(o)}
 sourceSelect(foe,false);
 $('run-test').onclick=async()=>{
  if(testController)return;
  const focus=catalog.find(p=>p.id===mega.value);if(!focus)return;
  const opponent=getTrainer(foe.value),count=Number($('test-count').value),size=opponent?6:Number($('test-size').value),difficulty=$('test-difficulty').value;
  const controller=new AbortController();testController=controller;testReport=null;
  $('run-test').disabled=true;$('cancel-test').disabled=false;$('export-test').disabled=true;
  for(const k of ['test-mega','test-opponent','test-count','test-size','test-difficulty'])$(k).disabled=true;
  $('test-results').replaceChildren();$('test-status').textContent='Running 0 / '+count+' battles…';
  try{
   const report=await runPlaytest(dex,catalog,{focus,opponent,count,size,difficulty,signal:controller.signal,onProgress:(summary,rows)=>{renderReport(summary);testReport={mega:focus.label,opponent:opponent?.name||'Random',difficulty,size,requested:count,summary,rows:[...rows]};$('test-status').textContent='Completed '+summary.games+' / '+count+' battles';}});
   testReport={mega:focus.label,opponent:opponent?.name||'Random',difficulty,size,requested:count,...report};
   renderReport(report.summary);$('test-status').textContent=controller.signal.aborted?'Stopped after '+report.summary.games+' battles.':'Playtest complete.';
  }catch(e){$('test-status').textContent='Playtest stopped: '+e.message}
  finally{testController=null;$('run-test').disabled=false;$('cancel-test').disabled=true;$('export-test').disabled=!testReport;
   for(const k of ['test-mega','test-opponent','test-count','test-size','test-difficulty'])$(k).disabled=false;
  }
 };
 $('cancel-test').onclick=()=>{testController?.abort();$('cancel-test').disabled=true;$('test-status').textContent='Stopping…'};
 $('export-test').onclick=()=>{if(!testReport)return;const url=URL.createObjectURL(new Blob([JSON.stringify(testReport,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='mega-playtest-'+id(testReport.mega)+'.json';a.click();URL.revokeObjectURL(url)};
}
function describeSet(set,megaAbility){
 const wrap=element('div');wrap.className='build-description';const links=element('div');links.className='reference-links';
 if(set.item)links.append(refButton('items',set.item));if(set.ability)links.append(refButton('abilities',set.ability));if(megaAbility)links.append(refButton('abilities',megaAbility));links.append(element('small',set.nature||''));
 wrap.append(links);const ev=Object.entries(set.evs||{}).filter(([,n])=>n>0).map(([k,n])=>n+' '+k.toUpperCase()).join(' / ');wrap.append(element('small',ev||'Default EVs'));const moves=element('div');moves.className='reference-links';for(const m of set.moves)moves.append(refButton('moves',m));wrap.append(moves);return wrap;
}
function spectating(){return $('battle-mode').value==='spectate'}
function sourceName(key,fallback){return getTrainer(key)?.name||fallback}
function sourceSelect(el,first){
 el.replaceChildren();
 for(const [v,label] of first?[['current','Current team from Teams'],['random','Random team']]:[['random','Random opponent']]){const o=element('option',label);o.value=v;el.append(o)}
 for(const t of trainers){const o=element('option',t.name+' — '+t.role);o.value=t.key;el.append(o)}
}
function sourceInfo(key,ai,megaKey){
 const t=getTrainer(key);if(!t)return key==='random'?'Random final-stage Pokémon; one Mega-equivalent slot.':'Your saved or edited team.';
 const selected=ai?trainerAceMega(t,catalog):megaKey;
 const mega=trainerMegaOptions(t,catalog).find(x=>x.key===selected);
 return t.version+(t.adapted?' · Expanded Arena lineup':' · Arena builds')+' · '+t.party.join(', ')+' · Ace: '+t.ace+' · '+(mega?'Mega: '+displaySpecies(mega.preset.label):ai?'Ace Mega unavailable — no Mega Stone':'No Mega selected');
}
function updateBattleSetup(){
 const watch=spectating(),key=$('side1-source').value,t=getTrainer(key),sel=$('player-mega'),prev=sel.value;
 $('side1-label').childNodes[0].textContent=watch?'Side 1 team':'Your team source';
 $('difficulty1-label').hidden=!watch;$('player-mega-label').hidden=watch||!t;$('load-trainer').hidden=watch||!t;
 sel.replaceChildren();const none=element('option','No Mega Stone');none.value='none';sel.append(none);
 if(t&&!watch){for(const x of trainerMegaOptions(t,catalog)){const o=element('option',displaySpecies(x.preset.label)+' (slot '+(x.index+1)+')');o.value=x.key;sel.append(o)}if(Array.from(sel.options).some(o=>o.value===prev))sel.value=prev;}
 $('side1-info').textContent=sourceInfo(key,watch,sel.value);$('side2-info').textContent=sourceInfo($('side2-source').value,true);
}
function initBattleSetup(){
 sourceSelect($('side1-source'),true);sourceSelect($('side2-source'),false);
 for(const k of ['battle-mode','side1-source','side2-source','player-mega'])$(k).onchange=updateBattleSetup;
 $('load-trainer').onclick=()=>{try{const t=getTrainer($('side1-source').value);if(!t)return;currentTeam=makeTrainerTeam(Dex,dex,catalog,t,{ai:false,mega:$('player-mega').value});syncTeam();$('side1-source').value='current';updateBattleSetup();document.querySelector('[data-tab="teams"]').click();$('saveinfo').textContent=t.name+"'s team loaded. Edit or save it here."}catch(e){setStatus(e.message)}};
 updateBattleSetup();
}
function lockSetup(locked){for(const k of ['difficulty','difficulty1','battle-mode','side1-source','side2-source','player-mega','load-trainer'])$(k).disabled=locked}
function battleTeam(key,side,watch,size=6){
 const t=getTrainer(key);
 if(t)return makeTrainerTeam(Dex,dex,catalog,t,{ai:side==='p2'||watch,mega:$('player-mega').value});
 if(key==='current')return Teams.import($('team1').value)||[];
 return randomTeam(catalog,size);
}
function chosen(){return catalog.find(p=>p.id===$('build-choice').value)}
function updatePreview(){const p=chosen(),box=$('build-preview');box.replaceChildren();$('build-add').disabled=!p||currentTeam.length>=6;$('random-with-mega').disabled=!p?.mega;if(!p)return;const title=element('h3',displaySpecies(p.label));box.append(refButton('species',p.label,displaySpecies(p.label)),element('small',p.types.join(' / ')+' · '+(p.source||'Arena build')),describeSet(p.set,p.megaAbility));if(p.mega){const crests=element('div');crests.dataset.megaCrests=p.id;crests.append(crestList(p.id));box.append(crests)}}
function updatePicker(){const query=id($('build-search').value),filter=$('build-filter').value,sel=$('build-choice'),prev=sel.value;sel.replaceChildren();for(const p of catalog){if(filter==='mega'&&!p.mega||filter==='normal'&&p.mega||query&&!id(displaySpecies(p.label)).includes(query)&&!id(p.base).includes(query))continue;const option=element('option',displaySpecies(p.label));option.value=p.id;sel.append(option)}if(Array.from(sel.options).some(o=>o.value===prev))sel.value=prev;else if(sel.options.length)sel.selectedIndex=0;updatePreview()}
function syncTeam(){const box=$('team-slots');box.replaceChildren();$('team-count').textContent='Your team ('+currentTeam.length+'/6)';for(let i=0;i<6;i++){const set=currentTeam[i],row=element('article');row.className='team-slot';if(!set){row.classList.add('empty-slot');row.append(element('span','Empty slot '+(i+1)));box.append(row);continue}const preset=catalog.find(p=>id(p.set.species)===id(set.species)&&id(p.set.item)===id(set.item));const h=element('div');h.className='slot-header';h.append(element('strong',displaySpecies(preset?.label||set.species)),button('Remove',()=>{currentTeam.splice(i,1);syncTeam()}));row.append(h,describeSet(set,preset?.megaAbility));box.append(row)}
 $('team1').value=currentTeam.length?Teams.export(currentTeam):'';updatePreview();
}
function restoreTeam(){const picks=['jolteonmega','blastoise','nidoking','arcanine','clefable','dugtrio'];currentTeam=picks.map(x=>catalog.find(p=>p.id===x)?.set).filter(Boolean).map(s=>({...s,moves:[...s.moves]}));syncTeam()}
let draftPicks=[],draftChoices=[];
function renderDraft(){
 const picks=$('draft-picked'),choices=$('draft-options'),final=$('draft-final'),select=$('draft-mega');picks.replaceChildren();choices.replaceChildren();
 for(const p of draftPicks){const b=refButton('species',p.label,displaySpecies(p.label));picks.append(b)}
 final.hidden=draftPicks.length!==6;
 if(draftPicks.length===6){
  select.replaceChildren();for(const x of draftMegas(catalog,draftPicks)){const o=element('option',displaySpecies(x.preset.label));o.value=x.key;select.append(o)}
  $('draft-status').textContent='Six Pokémon selected. Choose their Mega form.';return;
 }
 $('draft-status').textContent='Round '+(draftPicks.length+1)+' of 6 — select one Pokémon.';
 for(const p of draftChoices){
  const card=element('article');card.className='draft-card';const img=element('img');img.src=spriteURL(p.base);img.alt='';img.onerror=()=>img.hidden=true;
  card.append(img,refButton('species',p.label,displaySpecies(p.label)),element('small',p.types.join(' / ')+' · '+(p.source||'Arena build')),describeSet(p.set),button('Choose '+p.label,()=>{draftPicks.push(p);draftChoices=draftOptions(dex,catalog,draftPicks);renderDraft()}));choices.append(card)
 }
}
function initDraft(){
 $('start-draft').onclick=()=>{draftPicks=[];draftChoices=draftOptions(dex,catalog);renderDraft()};
 $('finish-draft').onclick=()=>{try{const next=finishDraft(catalog,draftPicks,$('draft-mega').value);requireValidTeam(Dex,dex,next);currentTeam=next;syncTeam();$('draft-status').textContent='Drafted team loaded into your team slots.';$('draft-final').hidden=true}catch(e){$('draft-status').textContent=e.message}};
}
function initBuilder(){catalog=buildCatalog(Dex,dex);let saved;try{saved=Teams.import(storageGet('mega.team1',''))}catch{}if(saved?.length&&saved.length<=6){currentTeam=saved;syncTeam();const problems=validateTeam(Dex,dex,saved);if(problems.length)$('saveinfo').textContent='Saved team needs updating: '+problems.join(' ')}else restoreTeam();$('build-search').oninput=updatePicker;$('build-filter').onchange=updatePicker;$('build-choice').onchange=updatePreview;$('build-add').onclick=()=>{const p=chosen();if(!p||currentTeam.length>=6)return;const next=[...currentTeam,{...p.set,moves:[...p.set.moves]}];const problems=validateTeam(Dex,dex,next);if(problems.length){$('saveinfo').textContent=problems.join(' ');return}currentTeam=next;syncTeam()};$('random-with-mega').onclick=()=>{const p=chosen();if(!p?.mega)return;try{currentTeam=complementaryTeam(dex,catalog,p.id);syncTeam();$('saveinfo').textContent='Complementary team generated around '+displaySpecies(p.label)+'.'}catch(e){$('saveinfo').textContent=e.message}};$('clear-team').onclick=()=>{currentTeam=[];syncTeam()};$('save').onclick=()=>{try{parseTeam($('team1').value);localStorage.setItem('mega.team1',$('team1').value);$('saveinfo').textContent='Team saved in this browser.'}catch(e){$('saveinfo').textContent=e.message||'Browser storage unavailable.'}};$('reset').onclick=()=>{restoreTeam();$('saveinfo').textContent='Sample team restored.'};$('apply-text').onclick=()=>{try{const raw=$('team1').value;parseTeam(raw);currentTeam=Teams.import(raw);syncTeam();$('saveinfo').textContent='Imported team applied.'}catch(e){$('saveinfo').textContent=e.message}};updatePicker()}
for(const b of document.querySelectorAll('[data-tab]'))b.onclick=()=>{for(const tab of document.querySelectorAll('[data-tab]')){tab.classList.toggle('selected',tab===b);$(tab.dataset.tab).hidden=tab!==b}};
function renderParties(){
 if(!partyTracker)return;
 for(const side of ['p1','p2']){
  const list=$('party-'+side);list.replaceChildren();
  for(const [i,p] of partyTracker.state[side].entries()){
   const row=element('div');row.className='party-member'+(p.active?' party-active':'')+(p.status==='fnt'?' party-fainted':'');
   if(!p.revealed){row.classList.add('party-unknown');row.append(element('span','?'));row.title='Unrevealed Pokémon '+(i+1);list.append(row);continue;}
   const img=element('img');img.src=spriteURL(p.species);img.alt='';img.onerror=()=>{img.hidden=true};
   const name=element('span',displaySpecies(p.species));name.className='party-name';
   const percent=p.max?Math.max(0,Math.min(100,Math.round(100*p.hp/p.max))):null;
   const h=element('div');h.className='party-hp'+(percent<25?' party-low':'');
   const fill=element('i');fill.style.width=(percent??100)+'%';h.append(fill);
   const info=element('small',p.status==='fnt'?'FNT':(percent===null?'—':percent+'%')+(p.status?' '+p.status.toUpperCase():''));
   row.title=displaySpecies(p.species)+' · '+info.textContent+(p.active?' · Active':'');
   row.append(img,name,h,info);row.tabIndex=0;row.setAttribute('role','button');row.onclick=()=>showReference('species',p.species);row.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();showReference('species',p.species)}};list.append(row);
  }
 }
}
function paint(side){const a=active[side],box=$(side+'health'),img=$(side+'sprite');if(!a){box.textContent=side==='p1'?'Your Pokémon':'Opponent';img.hidden=true;return}box.replaceChildren();const name=document.createElement('div');name.append(refButton('species',a.species,displaySpecies(a.species)));const h=document.createElement('div');h.className='hp'+(a.hp/a.max<.25?' low':'');const fill=document.createElement('i');fill.style.width=Math.max(0,Math.min(100,100*a.hp/a.max))+'%';h.append(fill);const condition=document.createElement('div');condition.className='condition';condition.textContent=(side==='p1'?a.hp+' / '+a.max:Math.round(100*a.hp/a.max)+'%')+(a.status?' · '+a.status:'');box.append(name,h,condition);img.hidden=a.hp===0;const url=spriteURL(a.species,side==='p1');if(img.getAttribute('src')!==url){img.onerror=()=>{img.hidden=true};img.src=url;img.alt=a.species+' (static sprite)'}}
function event(line){if(partyTracker?.event(line))renderParties();const [,kind,a,b,c]=line.split('|');const side=sideOf(a);if(!['p1','p2'].includes(side)){const message=battleLog.format(line);log(message);return message}if(kind==='switch'||kind==='drag'||kind==='replace'){active[side]={species:speciesOf(b),...parseCondition(c)};paint(side)}else if(active[side]){if(kind==='-damage'||kind==='-heal'||kind==='-sethp'){Object.assign(active[side],parseCondition(b));paint(side)}else if(kind==='detailschange'||kind==='-formechange'){active[side].species=speciesOf(b);paint(side)}else if(kind==='-mega'){const item=dex.items.get(c);if(item.megaStone)active[side].species=typeof item.megaStone==='string'?item.megaStone:item.megaStone[b]||Object.values(item.megaStone)[0];paint(side)}else if(kind==='faint'){active[side].hp=0;active[side].status='fnt';paint(side)}else if(kind==='-status'||kind==='-curestatus'){active[side].status=kind==='-status'?b:'';paint(side)}}const message=battleLog.format(line);log(message);return message;}
function clearActions(text){$('prompt').textContent=text;$('actions').replaceChildren();$('mega').replaceChildren();$('switches').replaceChildren()}
function send(choice){if(!session)return;clearActions('Resolving turn…');session.streams.p1.write(choice)}
function request(r){if(!r||r.wait){clearActions('Waiting for opponent…');return}clearActions(r.teamPreview?'Choose your lead':r.forceSwitch?'Choose a replacement':'Choose your move');const party=r.side?.pokemon||[];if(r.teamPreview){party.forEach((p,i)=>$('actions').append(button(speciesOf(p.details),()=>send('team '+[i+1,...party.map((_,j)=>j+1).filter(n=>n!==i+1)].join('')))));return}const a=r.active?.[0];const forced=!!r.forceSwitch?.[0];let mega=null;if(a?.canMegaEvo||a?.canMegaEvoX||a?.canMegaEvoY){const label=document.createElement('label');mega=document.createElement('input');mega.type='checkbox';mega.style.accentColor='#b5e28e';label.append(mega,document.createTextNode(' Mega Evolve (select, then choose a move)'));$('mega').append(label)}if(a&&!forced){a.moves.forEach((m,i)=>{const b=button(m.move,()=>send('move '+(i+1)+(mega?.checked?(a.canMegaEvo?' mega':a.canMegaEvoX?' megax':' megay'):'')),m.disabled||m.pp===0);const d=dex.moves.get(m.id);const info=document.createElement('small');info.textContent=(d.type||'')+' · PP '+(m.pp??'—')+'/'+(m.maxpp??'—');b.append(info);const group=element('div');group.className='move-option';group.append(b,refButton('moves',m.id||m.move,'Info'));$('actions').append(group)})}party.forEach((p,i)=>{if(!p.active&&!p.condition.includes('fnt'))$('switches').append(button('Switch: '+speciesOf(p.details),()=>send('switch '+(i+1)),!forced&&!!a?.trapped))})}
function parseTeam(raw){const sets=Teams.import(raw);return Teams.pack(requireValidTeam(Dex,dex,sets));}
$('validate-team').onclick=()=>{try{const errors=validateTeam(Dex,dex,Teams.import($('team1').value));$('validation-result').textContent=errors.length?errors.join('\n'):'Team passed Arena validation.'}catch(e){$('validation-result').textContent=e.message}};
let challengeProgress=loadProgress(localStorageSafe('mega.nuzlocke.v1')),challengeStorageError=false;
function saveChallenge(next){
 challengeProgress=next;
 try{localStorage.setItem('mega.nuzlocke.v1',JSON.stringify(next));challengeStorageError=false}catch{challengeStorageError=true}
 renderChallenge();refreshCrests();
}
function crestList(megaId){
 const wrap=element('div');wrap.className='mega-crests';
 for(const b of badgesFor(challengeProgress,megaId)){
  const crest=element('span',b.region.symbol+' · '+b.region.badge);crest.className='league-crest crest-'+b.region.id;crest.title=b.difficulty+' difficulty · '+b.clears+' clear(s)';wrap.append(crest);
 }
 return wrap;
}
function refreshCrests(){
 for(const box of document.querySelectorAll('[data-mega-crests]'))box.replaceChildren(crestList(box.dataset.megaCrests));
}
function renderChallenge(){
 const r=challengeProgress.run,region=getRegion(r?.region),live=r&&['draft','ready','battle'].includes(r.status),draft=r?.status==='draft';
 $('challenge-start').disabled=!!live||!!session;$('challenge-region').disabled=!!live||!!session;$('challenge-difficulty').disabled=!!live||!!session;
 $('challenge-abandon').hidden=!live;$('challenge-abandon').disabled=!!session;
 $('challenge-draft').hidden=!draft;$('challenge-run').hidden=!r?.team;
 $('challenge-next').hidden=r?.status!=='ready';$('challenge-next').disabled=!!session;
 $('challenge-battle').hidden=!session?.challenge&&!(r&&['ready','complete','failed'].includes(r.status)&&r.team);
 $('challenge-battle-label').textContent=r?.team?(region?.name+' challenge · '+r.stage+'/'+region?.trainers.length+' defeated'+(r.status==='battle'?' · '+(getTrainer(nextTrainer(r))?.name||''):'')+(r.status==='complete'?' · Crest earned':r.status==='failed'?' · Run ended':'')):'';
 if(r){$('challenge-region').value=r.region;$('challenge-difficulty').value=r.difficulty;}
 $('challenge-status').textContent=(r?({draft:'Draft in progress.',ready:'Team healed. Next opponent: '+(getTrainer(nextTrainer(r))?.name||''),battle:'Challenge battle in progress.',failed:r.reason||'Challenge ended.',complete:'League cleared! '+region.badge+' awarded to '+displaySpecies(catalog.find(p=>p.id===r.mega)?.label||r.mega)+'.'}[r.status]||''):'Choose a region and start a new draft.')+(challengeStorageError?' Browser storage is unavailable; progress may be lost when you close the page.':'');
 const badges=$('challenge-badges');badges.replaceChildren();
 for(const [megaId,records] of Object.entries(challengeProgress.badges)){
  const p=catalog.find(x=>x.id===megaId);const row=element('div');row.className='crest-record';row.append(element('strong',displaySpecies(p?.label||megaId)),crestList(megaId));badges.append(row);
 }
 if(!badges.childElementCount)badges.append(element('p','No regional crests earned yet.'));
 if(draft){
  const picks=r.picks.map(x=>catalog.find(p=>p.id===x)).filter(Boolean),picked=$('challenge-picks'),choices=$('challenge-choices'),select=$('challenge-mega');picked.replaceChildren();choices.replaceChildren();
  for(const p of picks)picked.append(refButton('species',p.label,displaySpecies(p.label)));
  $('challenge-round').textContent=picks.length===6?'Select the team’s Mega':'Round '+(picks.length+1)+' of 6';
  $('challenge-mega-step').hidden=picks.length!==6;
  if(picks.length===6){
   select.replaceChildren();for(const x of draftMegas(catalog,picks)){const o=element('option',displaySpecies(x.preset.label));o.value=x.key;select.append(o);}
  }else for(const key of r.choices){
   const p=catalog.find(x=>x.id===key);if(!p)continue;
   const card=element('article');card.className='draft-card';const img=element('img');img.src=spriteURL(p.base);img.alt='';img.onerror=()=>img.hidden=true;
   card.append(img,refButton('species',p.label,displaySpecies(p.label)),element('small',p.types.join(' / ')),describeSet(p.set),button('Choose '+p.label,()=>{
    try{const next=[...picks,p];saveChallenge(pickPokemon(challengeProgress,key,draftOptions(dex,catalog,next).map(x=>x.id)))}catch(e){$('challenge-status').textContent=e.message}
   }));choices.append(card);
  }
 }
 if(r?.team){
  $('challenge-heading').textContent=region.name+' · '+r.stage+' / '+region.trainers.length+' victories';
  const party=$('challenge-team');party.replaceChildren();
  for(const set of r.team){const mega=catalog.find(p=>p.id===r.mega&&id(p.set.species)===id(set.species));party.append(refButton('species',mega?.label||set.species,displaySpecies(mega?.label||set.species)));}
  const route=$('challenge-route');route.replaceChildren();
  for(const [i,key] of region.trainers.entries()){
   const t=getTrainer(key),row=element('div');row.className='challenge-stage'+(i<r.stage?' cleared':i===r.stage&&r.status!=='complete'?' current':'');
   const group=i<8?'Gym '+(i+1):i<12?'Elite Four '+(i-7):'Champion';
   row.append(element('span',group+' · '+(t?.name||key)),element('strong',i<r.stage?'Cleared':i===r.stage?(r.status==='failed'?'Run ended':r.status==='battle'?'Battling':'Next'):'Locked'));route.append(row);
  }
  $('challenge-next').textContent='Battle '+(getTrainer(nextTrainer(r))?.name||'next trainer');
 }
}
function initChallenge(){
 for(const region of regions){const o=element('option',region.name+(region.trainers.length?'':' — coming later'));o.value=region.id;o.disabled=!region.trainers.length;$('challenge-region').append(o)}
 $('challenge-start').onclick=()=>{try{saveChallenge(beginRun(challengeProgress,$('challenge-region').value,$('challenge-difficulty').value,draftOptions(dex,catalog).map(x=>x.id)))}catch(e){$('challenge-status').textContent=e.message}};
 $('challenge-abandon').onclick=()=>{if(!session&&confirm('Abandon this run? Earned crests will be kept.'))saveChallenge(abandonRun(challengeProgress))};
 $('challenge-lock').onclick=()=>{try{const picks=challengeProgress.run.picks.map(x=>catalog.find(p=>p.id===x)),key=$('challenge-mega').value,team=finishDraft(catalog,picks,key),mega=draftMegas(catalog,picks).find(x=>x.key===key);requireValidTeam(Dex,dex,team);saveChallenge(lockTeam(challengeProgress,team,mega.preset.id))}catch(e){$('challenge-status').textContent=e.message}};
 $('challenge-next').onclick=()=>{if(session)return;document.querySelector('[data-tab="battle"]').click();void start(true)};
 $('challenge-return').onclick=()=>document.querySelector('[data-tab="nuzlocke"]').click();
 saveChallenge(challengeProgress);
}
function finish(message,outcome='error'){const challenge=session?.challenge;serial++;session=null;lockSetup(false);arenaMessage(message);$('start').disabled=false;$('stop').disabled=true;clearActions(message);setStatus(message);if(challenge)saveChallenge(finishBattle(challengeProgress,outcome));else renderChallenge()}
async function start(challenge=false){
 if(session)return;
 try{
  const run=challenge?challengeProgress.run:null;if(challenge&&run?.status!=='ready')throw Error('No challenge battle is ready.');
  const watch=challenge?false:spectating(),key1=challenge?'current':$('side1-source').value,key2=challenge?nextTrainer(run):$('side2-source').value;
  const side1=challenge?JSON.parse(JSON.stringify(run.team)):battleTeam(key1,'p1',watch),side2=battleTeam(key2,'p2',watch,side1.length);
  const team1=parseTeam(Teams.export(side1)),team2=parseTeam(Teams.export(side2));
  const name1=watch?sourceName(key1,'Computer 1'):'Player',name2=sourceName(key2,watch?'Computer 2':'Computer');
  const label1=challenge?'Locked draft team':sourceName(key1,watch?'Computer 1':'Your team'),label2=sourceName(key2,watch?'Computer 2':'Random computer');
  $('matchup').textContent=label1+' vs '+label2;$('matchup').hidden=false;
  const token=++serial;partyTracker=createPartyTracker(dex,side1,side2,watch);$('party-p1-title').textContent=label1;$('party-p2-title').textContent=label2;renderParties();$('log').replaceChildren();battleLog=createBattleLog({dex,names:{p1:name1,p2:name2},spectator:watch});
  active.p1=active.p2=null;paint('p1');paint('p2');
  const battleStream=new BattleStreams.BattleStream({},dex),streams=BattleStreams.getPlayerStreams(battleStream);
  session={streams,challenge};if(challenge)saveChallenge(enterBattle(challengeProgress));else renderChallenge();$('match-settings').open=false;lockSetup(true);arenaMessage('Preparing battle…');$('start').disabled=true;$('stop').disabled=false;
  clearActions(watch?'Watching AI battle…':'Preparing battle…');setStatus('Battle in progress');$('matchup').scrollIntoView({block:'start',behavior:'instant'});
  const ai2=new ArenaAI(streams.p2,dex,battleStream,{difficulty:challenge?run.difficulty:$('difficulty').value});
  const ai1=watch?new ArenaAI(streams.p1,dex,battleStream,{difficulty:$('difficulty1').value}):null;
  const failed=e=>{if(token===serial){log(String(e));const old=session;finish('Battle error');Promise.resolve(old?.streams.omniscient.writeEnd()).catch(()=>{})}};
  Promise.resolve(ai2.start()).catch(failed);
  // Only one reader consumes p1. Spectator AI choices are made AFTER visible playback.
  const playback=createPlayback({alive:()=>token===serial,getSpeed:()=>$('battle-speed').value,present:line=>{
   if(ai1)ai1.observe(line);
   if(ai1&&line.startsWith('|error|')){ai1.receiveError(new Error(line.slice(7)));return ''}
   const message=event(line);if(message)arenaMessage(message);return message;
  },request:r=>{
   if(watch){clearActions('Watching AI battle…');ai1.receiveRequest(r);return}
   partyTracker?.syncOwn(r);renderParties();
   if(!r.wait)arenaMessage(r.teamPreview?'Choose your lead':r.forceSwitch?'Choose a replacement':'Choose your move');request(r)
  },onEnd:(message,line)=>finish(message,line?.startsWith('|tie|')?'draw':line==='|win|Player'?'win':'loss'),onError:failed});
  (async()=>{for await(const chunk of streams.p1){if(token!==serial)return;playback.push(chunk)}})().catch(failed);
  await streams.omniscient.write('>start '+JSON.stringify({formatid:'gen9megaarena'})+'\n>player p1 '+JSON.stringify({name:name1,team:team1})+'\n>player p2 '+JSON.stringify({name:name2,team:team2}));
 }catch(e){log(String(e));finish('Could not start battle: '+e.message)}
}
$('start').onclick=()=>start(false);$('stop').onclick=()=>{const old=session;if(old?.challenge&&!confirm('Forfeit this battle and end the regional challenge?'))return;finish('Battle ended','forfeit');try{old?.streams.omniscient.write('>forcewin p2')}catch{}};
$('exportlog').onclick=()=>{const url=URL.createObjectURL(new Blob([$('log').innerText],{type:'text/plain'}));const a=document.createElement('a');a.href=url;a.download='mega-arena-battle.txt';a.click();URL.revokeObjectURL(url)};
try{dex=Dex.mod('megaarena',makeMod(Dex));battleLog=createBattleLog({dex});if(!dex.species.get('Jolteon-Mega').exists||!dex.items.get('Jolteonite').exists)throw Error('Custom Dex did not load.');initBuilder();initDraft();initBattleSetup();initPlaytest();initChallenge();for(const m of releasedMegas(Dex,dex)){const card=document.createElement('article');card.className='roster-card';const title=document.createElement('h2');title.textContent='#'+String(m.num).padStart(3,'0')+' '+displaySpecies(m.name);const p=document.createElement('p');p.textContent=m.types.join(' / ')+' · '+m.ability+' · '+m.stone+(m.official?' · Official':' · Custom (provisional stone name)');card.append(title,p);const crests=element('div');crests.dataset.megaCrests=id(m.name);crests.append(crestList(id(m.name)));card.append(crests);const abilityText=document.createElement('p');abilityText.textContent=dex.abilities.get(m.ability).desc||dex.abilities.get(m.ability).shortDesc||'';card.append(abilityText);if(m.addedMoves.length||m.removedMoves.length){const moves=document.createElement('p');moves.textContent=[m.addedMoves.length?'Added moves: '+m.addedMoves.join(', '):'',m.removedMoves.length?'Removed moves: '+m.removedMoves.join(', '):''].filter(Boolean).join(' · ');card.append(moves)}for(const [k,v] of Object.entries(m.stats)){const row=document.createElement('div');row.className='stat';const a=document.createElement('span');a.textContent=k.toUpperCase();const b=document.createElement('span');b.textContent=v;const bar=document.createElement('div');bar.className='bar';const fill=document.createElement('i');fill.style.width=v/180*100+'%';bar.append(fill);row.append(a,b,bar);card.append(row)}const total=document.createElement('p');total.textContent='BST '+Object.values(m.stats).reduce((a,b)=>a+b,0)+' · '+m.source;card.append(total);$('roster').append(card)}}catch(e){setStatus('Engine initialization error');log(String(e));$('start').disabled=true}
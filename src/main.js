import {Dex,BattleStreams,Teams} from '@pkmn/sim';
import {customMegas,makeMod,id,releasedMegas,checkReleaseSet} from './roster.js';
import {trainers,getTrainer,trainerMegaOptions,trainerAceMega,makeTrainerTeam} from './trainers.js';
import {createPartyTracker} from './party.js';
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
function describeSet(set,megaAbility){const wrap=element('div');wrap.className='build-description';wrap.append(element('p',set.item+' · '+set.ability+(megaAbility?' → '+megaAbility:'')+' · '+set.nature));const ev=Object.entries(set.evs||{}).filter(([,n])=>n>0).map(([k,n])=>n+' '+k.toUpperCase()).join(' / ');wrap.append(element('small',ev||'Default EVs'));wrap.append(element('p',set.moves.join(' · ')));return wrap}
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
function updatePreview(){const p=chosen(),box=$('build-preview');box.replaceChildren();$('build-add').disabled=!p||currentTeam.length>=6;$('random-with-mega').disabled=!p?.mega;if(!p)return;const title=element('h3',displaySpecies(p.label));box.append(title,element('small',p.types.join(' / ')+' · '+(p.curated?'Curated competitive preset':'Suggested build from learnset')),describeSet(p.set,p.megaAbility))}
function updatePicker(){const query=id($('build-search').value),filter=$('build-filter').value,sel=$('build-choice'),prev=sel.value;sel.replaceChildren();for(const p of catalog){if(filter==='mega'&&!p.mega||filter==='normal'&&p.mega||query&&!id(displaySpecies(p.label)).includes(query)&&!id(p.base).includes(query))continue;const option=element('option',displaySpecies(p.label));option.value=p.id;sel.append(option)}if(Array.from(sel.options).some(o=>o.value===prev))sel.value=prev;else if(sel.options.length)sel.selectedIndex=0;updatePreview()}
function syncTeam(){const box=$('team-slots');box.replaceChildren();$('team-count').textContent='Your team ('+currentTeam.length+'/6)';for(let i=0;i<6;i++){const set=currentTeam[i],row=element('article');row.className='team-slot';if(!set){row.classList.add('empty-slot');row.append(element('span','Empty slot '+(i+1)));box.append(row);continue}const preset=catalog.find(p=>id(p.set.species)===id(set.species)&&id(p.set.item)===id(set.item));const h=element('div');h.className='slot-header';h.append(element('strong',displaySpecies(preset?.label||set.species)),button('Remove',()=>{currentTeam.splice(i,1);syncTeam()}));row.append(h,describeSet(set,preset?.megaAbility));box.append(row)}
 $('team1').value=currentTeam.length?Teams.export(currentTeam):'';updatePreview();
}
function restoreTeam(){const picks=['jolteonmega','blastoise','nidoking','arcanine','clefable','dugtrio'];currentTeam=picks.map(x=>catalog.find(p=>p.id===x)?.set).filter(Boolean).map(s=>({...s,moves:[...s.moves]}));syncTeam()}
function initBuilder(){catalog=buildCatalog(Dex,dex);let saved;try{saved=Teams.import(storageGet('mega.team1',''))}catch{}if(saved?.length&&saved.length<=6){currentTeam=saved;syncTeam()}else restoreTeam();$('build-search').oninput=updatePicker;$('build-filter').onchange=updatePicker;$('build-choice').onchange=updatePreview;$('build-add').onclick=()=>{const p=chosen();if(!p||currentTeam.length>=6)return;currentTeam.push({...p.set,moves:[...p.set.moves]});syncTeam()};$('random-with-mega').onclick=()=>{const p=chosen();if(!p?.mega)return;try{currentTeam=randomTeam(catalog,6,Math.random,p.id);syncTeam();$('saveinfo').textContent='Random team generated around '+displaySpecies(p.label)+'.'}catch(e){$('saveinfo').textContent=e.message}};$('clear-team').onclick=()=>{currentTeam=[];syncTeam()};$('save').onclick=()=>{try{localStorage.setItem('mega.team1',$('team1').value);$('saveinfo').textContent='Team saved in this browser.'}catch{$('saveinfo').textContent='Browser storage unavailable.'}};$('reset').onclick=()=>{restoreTeam();$('saveinfo').textContent='Sample team restored.'};$('apply-text').onclick=()=>{try{const raw=$('team1').value;parseTeam(raw);currentTeam=Teams.import(raw);syncTeam();$('saveinfo').textContent='Imported team applied.'}catch(e){$('saveinfo').textContent=e.message}};updatePicker()}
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
   row.append(img,name,h,info);list.append(row);
  }
 }
}
function paint(side){const a=active[side],box=$(side+'health'),img=$(side+'sprite');if(!a){box.textContent=side==='p1'?'Your Pokémon':'Opponent';img.hidden=true;return}box.replaceChildren();const name=document.createElement('div');name.textContent=displaySpecies(a.species);const h=document.createElement('div');h.className='hp'+(a.hp/a.max<.25?' low':'');const fill=document.createElement('i');fill.style.width=Math.max(0,Math.min(100,100*a.hp/a.max))+'%';h.append(fill);const condition=document.createElement('div');condition.className='condition';condition.textContent=(side==='p1'?a.hp+' / '+a.max:Math.round(100*a.hp/a.max)+'%')+(a.status?' · '+a.status:'');box.append(name,h,condition);img.hidden=a.hp===0;const url=spriteURL(a.species,side==='p1');if(img.getAttribute('src')!==url){img.onerror=()=>{img.hidden=true};img.src=url;img.alt=a.species+' (static sprite)'}}
function event(line){if(partyTracker?.event(line))renderParties();const [,kind,a,b,c]=line.split('|');const side=sideOf(a);if(!['p1','p2'].includes(side)){const message=battleLog.format(line);log(message);return message}if(kind==='switch'||kind==='drag'||kind==='replace'){active[side]={species:speciesOf(b),...parseCondition(c)};paint(side)}else if(active[side]){if(kind==='-damage'||kind==='-heal'||kind==='-sethp'){Object.assign(active[side],parseCondition(b));paint(side)}else if(kind==='detailschange'||kind==='-formechange'){active[side].species=speciesOf(b);paint(side)}else if(kind==='-mega'){const item=dex.items.get(c);if(item.megaStone)active[side].species=typeof item.megaStone==='string'?item.megaStone:item.megaStone[b]||Object.values(item.megaStone)[0];paint(side)}else if(kind==='faint'){active[side].hp=0;active[side].status='fnt';paint(side)}else if(kind==='-status'||kind==='-curestatus'){active[side].status=kind==='-status'?b:'';paint(side)}}const message=battleLog.format(line);log(message);return message;}
function clearActions(text){$('prompt').textContent=text;$('actions').replaceChildren();$('mega').replaceChildren();$('switches').replaceChildren()}
function send(choice){if(!session)return;clearActions('Resolving turn…');session.streams.p1.write(choice)}
function request(r){if(!r||r.wait){clearActions('Waiting for opponent…');return}clearActions(r.teamPreview?'Choose your lead':r.forceSwitch?'Choose a replacement':'Choose your move');const party=r.side?.pokemon||[];if(r.teamPreview){party.forEach((p,i)=>$('actions').append(button(speciesOf(p.details),()=>send('team '+[i+1,...party.map((_,j)=>j+1).filter(n=>n!==i+1)].join('')))));return}const a=r.active?.[0];const forced=!!r.forceSwitch?.[0];let mega=null;if(a?.canMegaEvo||a?.canMegaEvoX||a?.canMegaEvoY){const label=document.createElement('label');mega=document.createElement('input');mega.type='checkbox';mega.style.accentColor='#b5e28e';label.append(mega,document.createTextNode(' Mega Evolve (select, then choose a move)'));$('mega').append(label)}if(a&&!forced){a.moves.forEach((m,i)=>{const b=button(m.move,()=>send('move '+(i+1)+(mega?.checked?(a.canMegaEvo?' mega':a.canMegaEvoX?' megax':' megay'):'')),m.disabled||m.pp===0);const d=dex.moves.get(m.id);const info=document.createElement('small');info.textContent=(d.type||'')+' · PP '+(m.pp??'—')+'/'+(m.maxpp??'—');b.append(info);$('actions').append(b)})}party.forEach((p,i)=>{if(!p.active&&!p.condition.includes('fnt'))$('switches').append(button('Switch: '+speciesOf(p.details),()=>send('switch '+(i+1)),!forced&&!!a?.trapped))})}
function parseTeam(raw){const sets=Teams.import(raw);if(!sets?.length||sets.length>6)throw Error('Each side needs 1–6 Pokémon.');for(const s of sets){if(!dex.species.get(s.species).exists)throw Error('Unknown species: '+s.species);if(s.item&&!dex.items.get(s.item).exists)throw Error('Unknown item: '+s.item);if(s.ability&&!dex.abilities.get(s.ability).exists)throw Error('Unknown ability: '+s.ability);if(!s.moves?.length||s.moves.length>4||s.moves.some(m=>!dex.moves.get(m).exists))throw Error('Invalid moves for '+s.species); }for(const s of sets)checkReleaseSet(Dex,dex,s);return Teams.pack(sets)}
function finish(message){serial++;session=null;lockSetup(false);arenaMessage(message);$('start').disabled=false;$('stop').disabled=true;clearActions(message);setStatus(message)}
async function start(){
 try{
  const watch=spectating(),key1=$('side1-source').value,key2=$('side2-source').value;
  const side1=battleTeam(key1,'p1',watch),side2=battleTeam(key2,'p2',watch,side1.length);
  const team1=parseTeam(Teams.export(side1)),team2=parseTeam(Teams.export(side2));
  const name1=watch?sourceName(key1,'Computer 1'):'Player',name2=sourceName(key2,watch?'Computer 2':'Computer');
  const label1=sourceName(key1,watch?'Computer 1':'Your team'),label2=sourceName(key2,watch?'Computer 2':'Random computer');
  $('matchup').textContent=label1+' vs '+label2;$('matchup').hidden=false;
  const token=++serial;partyTracker=createPartyTracker(dex,side1,side2,watch);$('party-p1-title').textContent=label1;$('party-p2-title').textContent=label2;renderParties();$('log').replaceChildren();battleLog=createBattleLog({dex,names:{p1:name1,p2:name2},spectator:watch});
  active.p1=active.p2=null;paint('p1');paint('p2');
  const battleStream=new BattleStreams.BattleStream({},dex),streams=BattleStreams.getPlayerStreams(battleStream);
  session={streams};lockSetup(true);arenaMessage('Preparing battle…');$('start').disabled=true;$('stop').disabled=false;
  clearActions(watch?'Watching AI battle…':'Preparing battle…');setStatus('Battle in progress');
  const ai2=new ArenaAI(streams.p2,dex,battleStream,{difficulty:$('difficulty').value});
  const ai1=watch?new ArenaAI(streams.p1,dex,battleStream,{difficulty:$('difficulty1').value}):null;
  const failed=e=>{if(token===serial){log(String(e));const old=session;finish('Battle error');Promise.resolve(old?.streams.omniscient.writeEnd()).catch(()=>{})}};
  Promise.resolve(ai2.start()).catch(failed);
  // Only one reader consumes p1. Spectator AI choices are made AFTER visible playback.
  const playback=createPlayback({alive:()=>token===serial,getSpeed:()=>$('battle-speed').value,present:line=>{
   if(ai1&&line.startsWith('|error|')){ai1.receiveError(new Error(line.slice(7)));return ''}
   const message=event(line);if(message)arenaMessage(message);return message;
  },request:r=>{
   if(watch){clearActions('Watching AI battle…');ai1.receiveRequest(r);return}
   partyTracker?.syncOwn(r);renderParties();
   if(!r.wait)arenaMessage(r.teamPreview?'Choose your lead':r.forceSwitch?'Choose a replacement':'Choose your move');request(r)
  },onEnd:finish,onError:failed});
  (async()=>{for await(const chunk of streams.p1){if(token!==serial)return;playback.push(chunk)}})().catch(failed);
  await streams.omniscient.write('>start '+JSON.stringify({formatid:'gen9megaarena'})+'\n>player p1 '+JSON.stringify({name:name1,team:team1})+'\n>player p2 '+JSON.stringify({name:name2,team:team2}));
 }catch(e){log(String(e));finish('Could not start battle: '+e.message)}
}
$('start').onclick=start;$('stop').onclick=()=>{const old=session;finish('Battle ended');try{old?.streams.omniscient.write('>forcewin p2')}catch{}};
$('exportlog').onclick=()=>{const url=URL.createObjectURL(new Blob([$('log').innerText],{type:'text/plain'}));const a=document.createElement('a');a.href=url;a.download='mega-arena-battle.txt';a.click();URL.revokeObjectURL(url)};
try{dex=Dex.mod('megaarena',makeMod(Dex));battleLog=createBattleLog({dex});if(!dex.species.get('Jolteon-Mega').exists||!dex.items.get('Jolteonite').exists)throw Error('Custom Dex did not load.');initBuilder();initBattleSetup();for(const m of releasedMegas(Dex,dex)){const card=document.createElement('article');card.className='roster-card';const title=document.createElement('h2');title.textContent='#'+String(m.num).padStart(3,'0')+' '+displaySpecies(m.name);const p=document.createElement('p');p.textContent=m.types.join(' / ')+' · '+m.ability+' · '+m.stone+(m.official?' · Official':' · Custom (provisional stone name)');card.append(title,p);const abilityText=document.createElement('p');abilityText.textContent=dex.abilities.get(m.ability).desc||dex.abilities.get(m.ability).shortDesc||'';card.append(abilityText);if(m.addedMoves.length||m.removedMoves.length){const moves=document.createElement('p');moves.textContent=[m.addedMoves.length?'Added moves: '+m.addedMoves.join(', '):'',m.removedMoves.length?'Removed moves: '+m.removedMoves.join(', '):''].filter(Boolean).join(' · ');card.append(moves)}for(const [k,v] of Object.entries(m.stats)){const row=document.createElement('div');row.className='stat';const a=document.createElement('span');a.textContent=k.toUpperCase();const b=document.createElement('span');b.textContent=v;const bar=document.createElement('div');bar.className='bar';const fill=document.createElement('i');fill.style.width=v/180*100+'%';bar.append(fill);row.append(a,b,bar);card.append(row)}const total=document.createElement('p');total.textContent='BST '+Object.values(m.stats).reduce((a,b)=>a+b,0)+' · '+m.source;card.append(total);$('roster').append(card)}}catch(e){setStatus('Engine initialization error');log(String(e));$('start').disabled=true}
// Run against the production bundle, not just draft engine functions.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {Dex} from '@pkmn/sim';
import {makeMod} from '../src/roster.js';
import {buildCatalog,doublesCatalog} from '../src/builds.js';
import {frontierOpponentTeam,beginFrontier,enterFrontier,finishFrontier,pikeRoomChoices,choosePikeDoor,movePyramid,pyramidFloor} from '../src/frontier.js';
const exchangeDex=Dex.mod('megaarena',makeMod(Dex)),exchangeCatalog=buildCatalog(Dex,exchangeDex);
import {trainerSpriteData} from '../src/trainer-sprite-data.generated.js';
for(const key of ['frontier-anabel','frontier-palmer','frontier-noland','frontier-thorton','frontier-tucker','frontier-lucy','frontier-brandon','frontier-greta','frontier-spenser'])assert.match(trainerSpriteData[key]?.src||'',/^data:image\/png;base64,/,key+' portrait must be bundled');
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
const root=resolve('dist'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.json':'application/json'};
const server=createServer(async(req,res)=>{
 try{let file=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(file!==root&&!file.startsWith(root+sep))throw Error('Invalid path');if((await stat(file)).isDirectory())file=resolve(file,'index.html');res.setHeader('Content-Type',types[extname(file)]||'application/octet-stream');res.end(await readFile(file));}catch{res.statusCode=404;res.end('Not found');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({headless:true});
try{
 for(const format of ['singles','doubles']){
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await context.addInitScript(()=>{if(!localStorage.getItem('smoke.legacy-seeded')){localStorage.setItem('smoke.legacy-seeded','1');localStorage.setItem('mega.stats.v1',JSON.stringify({version:1,rows:{legacyPractice:{mode:'human',battles:3},legacySpectator:{mode:'spectate',battles:4},legacyPlaytest:{mode:'playtest',battles:100},legacyChallenge:{mode:'challenge',mega:'none',format:'singles',difficulty:'normal',opponentKey:'brock',opponent:'Brock',battles:2,wins:2}}}));}});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('Browser exception:',e.message)});page.on('console',m=>{if(m.type()==='error'&&!m.text().startsWith('Failed to load resource'))console.error('Browser console:',m.text())});
  const url='http://127.0.0.1:'+server.address().port+'/';
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('[data-tab="teams"]').click();await page.locator('#collection-panel > summary').click();
  assert.match(await page.locator('#collection-count').textContent(),/^36 \/ \d+ Pokémon · 6 \/ \d+ Megas$/);
  assert.equal(await page.locator('#build-choice option').count(),42);
  assert.equal(await page.locator('#build-choice option[value="charizardmegax"]').count(),0);
  assert.equal(await page.locator('#build-choice option[value="jolteonmega"]').count(),1);
  assert.equal(await page.locator('#build-choice option[value="gigalith"]').count(),1);
  assert.equal(await page.locator('#collection-list option').count()>42,true);
  assert.match(await page.locator('#collection-pending').textContent(),/^1 Pokémon and 0 Mega unlocks available$/);
  await page.locator('[data-tab="nuzlocke"]').click();
  await page.locator('#challenge-region option[value="kanto"]').waitFor({state:'attached'});
  await page.selectOption('#challenge-region','kanto');await page.selectOption('#challenge-format',format);
  assert.deepEqual(await page.evaluate(()=>Object.keys(JSON.parse(localStorage.getItem('mega.stats.v1')).rows)),['legacyChallenge']);
  assert.ok(await page.locator('#challenge-start').isEnabled(),await page.locator('#challenge-status').textContent());
  await page.locator('#challenge-permanent-fainting').check();
  await page.locator('#challenge-start').click();
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.nuzlocke.v1')).run.permanentFainting),true);
  assert.ok(await page.locator('#challenge-permanent-fainting').isDisabled());
  await page.locator('#challenge-draft').waitFor({state:'visible'});
  assert.equal(await page.locator('#challenge-choices .draft-card').count(),3,await page.locator('#challenge-status').textContent());
  await page.locator('#challenge-choices .draft-card').first().getByRole('button',{name:'Choose',exact:true}).click();
  assert.match(await page.locator('#challenge-round').textContent(),/Round 2/);
  const snapshot=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.nuzlocke.v1')));
  assert.equal(snapshot.run.picks.length,1);
  // Simulate an old/incomplete saved draft; reopening should regenerate only offers.
  await page.evaluate(()=>{const p=JSON.parse(localStorage.getItem('mega.nuzlocke.v1'));p.run.choices=[];localStorage.setItem('mega.nuzlocke.v1',JSON.stringify(p));});
  await page.reload({waitUntil:'domcontentloaded'});await page.locator('[data-tab="nuzlocke"]').click();
  await page.locator('#challenge-draft').waitFor({state:'visible'});
  assert.equal(await page.locator('#challenge-choices .draft-card').count(),3,await page.locator('#challenge-status').textContent());
  await page.locator('#challenge-resume-draft').click();
  const recovered=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.nuzlocke.v1')));
  assert.deepEqual(recovered.run.picks,snapshot.run.picks);assert.deepEqual(recovered.run.route,snapshot.run.route);assert.deepEqual(recovered.badges,snapshot.badges);
  for(let i=1;i<6;i++)await page.locator('#challenge-choices .draft-card').first().getByRole('button',{name:'Choose',exact:true}).click();
  await page.locator('#challenge-mega-step').waitFor({state:'visible'});
  assert.ok(await page.locator('#challenge-mega option').count()>0);
  assert.equal(await page.locator('#challenge-loadout .team-slot').count(),6);
  const preview=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.nuzlocke.v1')).run.draftLoadout);
  const nickname='DraftTest';
  await page.locator('#challenge-loadout .team-slot').first().getByRole('button',{name:'Edit',exact:true}).click();
  await page.locator('#set-editor').waitFor({state:'visible'});
  assert.equal(await page.locator('#set-editor [aria-label="Pokémon or Mega form"]').count(),0);
  await page.getByLabel('Nickname (optional)').fill(nickname);
  await page.locator('#set-editor').getByLabel('Nature',{exact:true}).selectOption('Serious');
  assert.ok(await page.locator('#set-editor-default').isHidden());
  assert.equal(await page.getByRole('button',{name:'Restore original default',exact:true}).count(),0);
  const defaultsBefore=await page.evaluate(()=>localStorage.getItem('mega.personal-presets.v1'));
  await page.locator('#set-editor-apply').click();
  await page.locator('#set-editor').waitFor({state:'hidden'});
  await page.reload({waitUntil:'domcontentloaded'});await page.locator('[data-tab="nuzlocke"]').click();
  await page.locator('#challenge-loadout .team-slot').first().waitFor({state:'visible'});
  const edited=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.nuzlocke.v1')).run.draftLoadout);
  const defaultsAfter=await page.evaluate(()=>localStorage.getItem('mega.personal-presets.v1'));
  assert.equal(defaultsAfter,defaultsBefore,'Draft edits must never write personal defaults');
  assert.equal(edited.team[0].name,nickname);assert.equal(edited.team[0].nature,'Serious');assert.deepEqual(edited.team.map(s=>s.species),preview.team.map(s=>s.species));assert.equal(edited.key,preview.key);
  page.once('dialog',d=>d.accept());
  await page.locator('#challenge-lock').click();await page.locator('#challenge-next').waitFor({state:'visible'});
  const locked=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.nuzlocke.v1')).run);
  assert.deepEqual(locked.team,edited.team);assert.equal(locked.draftLoadout,undefined);assert.ok(await page.locator('#challenge-draft').isHidden());
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.nuzlocke.v1')).run.status),'ready');
  await page.locator('#challenge-next').click();
  await page.locator('#battle').waitFor({state:'visible'});
  assert.equal(await page.locator('#opponent-trainer-sprite').getAttribute('alt'),'Brock trainer sprite');
  assert.ok(await page.locator('#opponent-trainer-sprite').isVisible());
  assert.ok(await page.locator('#p2sprite').isHidden());
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.nuzlocke.v1')).run.status),'ready');
  await page.locator('#challenge-return').click();
  await page.locator('[data-tab="battle"]').click();
  // Native option.disabled is the actual selection gate; Playwright's actionability checks are not reliable for hidden option elements on mobile.
  assert.equal(await page.locator('#side2-source option[value="sinnoh-cynthia"]').evaluate(el=>el.disabled),true);
  assert.equal(await page.locator('#side2-source option[value="unova-marshall"]').evaluate(el=>el.disabled),true);
  assert.equal(await page.locator('#side1-source option[value="sinnoh-cynthia"]').evaluate(el=>el.disabled),true);
  assert.equal(await page.locator('#side2-source option[value="brock"]').evaluate(el=>el.disabled),false);
  await page.selectOption('#side2-source','brock');
  assert.equal(await page.locator('#opponent-trainer-sprite').getAttribute('alt'),'Brock trainer sprite');
  assert.ok(await page.locator('#opponent-trainer-sprite').isVisible());
  // Development playtests intentionally remain unrestricted.
  assert.equal(await page.locator('#test-opponent option[value="sinnoh-cynthia"]').evaluate(el=>el.disabled),false);
  await page.selectOption('#side2-source','random');
  assert.ok(await page.locator('#opponent-trainer-frame').isHidden());
  // Reopen the preview and start a real regional battle. Merely opening it must not forfeit or advance the run.
  await page.locator('[data-tab="nuzlocke"]').click();await page.locator('#challenge-next').click();
  await page.locator('#start').click();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('mega.nuzlocke.v1')).run.status==='battle');
  await page.waitForFunction(()=>/Choose (your lead|two leads)/.test(document.getElementById('prompt').textContent));
  assert.equal(await page.locator('#arena-message').textContent(),'Gym Leader Brock wants to battle');
  assert.ok(await page.locator('#opponent-trainer-sprite').isVisible());
  page.once('dialog',d=>d.accept());await page.locator('#stop').click();
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.nuzlocke.v1')).run.status),'failed');
  const recorded=await page.evaluate(()=>localStorage.getItem('mega.stats.v1'));
  assert.ok(Object.values(JSON.parse(recorded).rows).some(row=>row.mode==='challenge'&&row.forfeits===1));
  // A normal Battle-tab match is practice, even if the player forfeits.
  // Starting a battle intentionally collapses the settings panel; reopen it as a player would.
  if(!await page.locator('#match-settings').evaluate(el=>el.open))await page.locator('#match-settings > summary').click();
  await page.selectOption('#battle-mode','human');await page.selectOption('#battle-format',format);await page.selectOption('#side1-source','random');await page.selectOption('#side2-source','brock');
  await page.locator('#start').click();await page.waitForFunction(()=>/Choose (your lead|two leads)/.test(document.getElementById('prompt').textContent));
  assert.equal(await page.locator('#arena-message').textContent(),'Gym Leader Brock wants to battle');
  assert.ok(await page.locator('#opponent-trainer-sprite').isVisible());
  assert.equal(await page.locator('#damage-calculator').evaluate(el=>el.open),false);
  if(format==='singles'){await page.locator('#actions button').first().click();}else{await page.locator('#double-selection .double-options button').first().click();assert.equal(await page.locator('#arena-message').textContent(),'Gym Leader Brock wants to battle');assert.ok(await page.locator('#opponent-trainer-sprite').isVisible());await page.locator('#double-selection .double-options button').first().click();}
  await page.waitForFunction(()=>/Choose (your move|actions for both Pokémon)/.test(document.getElementById('prompt').textContent));
  assert.ok(await page.locator('#opponent-trainer-frame').isHidden());
  assert.ok(!(await page.locator('#arena-message').textContent()).includes('wants to battle'));
  await page.locator('#damage-calculator > summary').click();
  await page.locator('#damage-calc-controls').waitFor({state:'visible'});
  assert.ok(await page.locator('#damage-calc-attacker option').count()>0);
  assert.ok(await page.locator('#damage-calc-target option').count()>0);
  assert.ok(await page.locator('#damage-calc-results h3').count()>0,await page.locator('#damage-calc-results').textContent());
  await page.locator('#damage-calculator > summary').click();
  await page.locator('#stop').click();assert.equal(await page.evaluate(()=>localStorage.getItem('mega.stats.v1')),recorded);
  const replays=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.replays.v1')));assert.ok(replays.replays.length>=1&&replays.replays.length<=5);assert.equal(replays.replays[0].mode,'practice');
  await page.locator('#open-replays').click();await page.locator('#replay-dialog').waitFor({state:'visible'});
  await page.locator('#replay-list .replay-card').first().getByRole('button',{name:'Watch',exact:true}).click();
  assert.ok(await page.locator('#replay-viewer').isVisible());await page.locator('#replay-next').click();
  const replayDownload=page.waitForEvent('download');await page.locator('#replay-list .replay-card').first().getByRole('button',{name:'Save to device',exact:true}).click();const replayBytes=await readFile(await (await replayDownload).path());
  assert.equal(JSON.parse(replayBytes).format,'mega-arena-replay');
  await page.locator('#replay-import').setInputFiles({name:'saved-replay.json',mimeType:'application/json',buffer:replayBytes});await page.waitForFunction(()=>document.getElementById('replay-status').textContent.includes('Imported for viewing only'));
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.replays.v1'))),replays);
  await page.locator('#close-replays').click();
  assert.equal(await page.evaluate(()=>localStorage.getItem('mega.stats.v1')),recorded);
  await page.locator('[data-tab="stats"]').click();assert.equal(await page.locator('#stats-mode').count(),0);
  assert.equal(await page.evaluate(()=>localStorage.getItem('mega.stats.v1')),recorded);
  // Achievements are retroactive: legacy Brock wins earn First Victory,
  // not a full league clear. Filtered cards and reload must preserve this.
  await page.locator('[data-tab="hall"]').click();await page.locator('#achievement-panel > summary').click();
  assert.equal(await page.locator('[data-achievement="trainers-1"]').getAttribute('data-earned'),'true');
  assert.equal(await page.locator('[data-achievement="clears-1"]').getAttribute('data-earned'),'false');
  assert.equal(await page.locator('#achievement-list .achievement-card').count(),90);
  await page.selectOption('#achievement-category','Battle Feats');assert.equal(await page.locator('#achievement-list .achievement-card').count(),25);
  assert.equal(await page.locator('[data-achievement="feat-horn-to-horn"]').getAttribute('data-earned'),'false');
  assert.equal(await page.locator('[data-achievement="feat-positive-negative"]').getAttribute('data-earned'),'false');
  await page.selectOption('#achievement-category','all');
  await page.selectOption('#achievement-filter','earned');
  assert.equal(await page.locator('#achievement-list [data-earned="false"]').count(),0);
  assert.ok(await page.locator('[data-achievement="trainers-1"]').isVisible());
  // Download an actual complete save, reject a malformed file, restore after a deliberate stats change.
  await page.locator('[data-tab="teams"]').click();await page.locator('#full-backup summary').click();
  console.log('Regional statistics and practice isolation verified:',format);
  const downloaded=page.waitForEvent('download',{timeout:15000});
  // Attach a rejection handler immediately, including when the export button reports a validation error.
  const downloadResult=downloaded.catch(e=>e);
  await page.locator('#full-backup-export').click();
  const backupFile=await downloadResult;
  if(backupFile instanceof Error)throw Error('Full save export failed: '+await page.locator('#full-backup-status').textContent()+'; '+backupFile.message);
  const backupBytes=await readFile(await backupFile.path()),backup=JSON.parse(backupBytes);
  assert.equal(backup.format,'mega-arena-save');assert.equal(backup.data.nuzlocke.run.id,locked.id);assert.deepEqual(backup.data.stats,JSON.parse(recorded));assert.deepEqual(backup.data.replays,replays);
  await page.locator('#full-backup-file').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{}')});
  await page.waitForFunction(()=>document.getElementById('full-backup-status').textContent.includes('Invalid backup'));
  assert.equal(await page.evaluate(()=>localStorage.getItem('mega.stats.v1')),recorded);
  await page.evaluate(()=>localStorage.setItem('mega.stats.v1',JSON.stringify({version:1,rows:{}})));
  await page.locator('#full-backup-file').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:backupBytes});
  await page.locator('#full-backup-review').waitFor({state:'visible'});
  page.once('dialog',d=>d.accept());
  await Promise.all([page.waitForEvent('framenavigated',{predicate:frame=>frame===page.mainFrame(),timeout:15000}),page.locator('#full-backup-restore').click()]);
  await page.locator('#challenge-region option[value="kanto"]').waitFor({state:'attached'});
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('mega.stats.v1')).rows&&Object.keys(JSON.parse(localStorage.getItem('mega.stats.v1')).rows).length>0);
  await page.locator('[data-tab="nuzlocke"]').click();
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.nuzlocke.v1')).run),backup.data.nuzlocke.run);
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.stats.v1'))),backup.data.stats);
  await page.locator('[data-tab="hall"]').click();await page.locator('#achievement-panel > summary').click();
  assert.equal(await page.locator('[data-achievement="trainers-1"]').getAttribute('data-earned'),'true');
  // Simulate a historical aggregate-only crest. It proves one clear but
  // contains no recoverable draft; one random Pokémon and Mega are claimable.
  // It also proves enough distinct trainer wins for Rising Challenger (two credits).
  // Isolate this reward fixture from random shiny discoveries in the earlier battles.
  await page.evaluate(()=>{const p=JSON.parse(localStorage.getItem('mega.nuzlocke.v1'));p.badges={...p.badges,jolteonmega:{kanto:{difficulty:'easy',flawless:false,clears:1}}};localStorage.setItem('mega.nuzlocke.v1',JSON.stringify(p));localStorage.removeItem('mega.shinies.v1');localStorage.removeItem('mega.feats.v1');});
  await page.reload({waitUntil:'domcontentloaded'});await page.locator('[data-tab="teams"]').click();await page.locator('#collection-panel > summary').click();
  assert.match(await page.locator('#collection-pending').textContent(),/^4 Pokémon and 1 Mega unlocks available$/);
  assert.deepEqual(await page.locator('#collection-source option').evaluateAll(options=>options.map(o=>o.value).sort()),['achievement:trainers-1','achievement:trainers-10','legacy:jolteonmega:kanto']);
  await page.selectOption('#collection-source','legacy:jolteonmega:kanto');
  assert.equal(await page.locator('#collection-choice option').count(),1);
  const {displaySpecies}=await import('../src/protocol.js');
  async function claimAndReveal(kind){
   const before=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.collection.v1'))||null);
   await page.locator('#collection-claim').click();
   const dialog=page.locator('#unlock-reveal');await dialog.waitFor({state:'visible'});
   const after=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.collection.v1')));
   const initial=before||(await import('../src/collection.js')).freshCollection();
   const unlocked=after[kind].filter(id=>!initial[kind].includes(id));
   assert.equal(unlocked.length,1);
   const selected=exchangeCatalog.find(p=>p.id===unlocked[0]);assert.ok(selected);
   assert.equal(await page.locator('#unlock-reveal-name').textContent(),displaySpecies(selected.label));
   assert.equal(await page.locator('#unlock-reveal-title').textContent(),kind==='megas'?'Mega / Primal unlocked!':'Pokémon unlocked!');
   assert.equal(await page.locator('#unlock-reveal-art img').getAttribute('alt'),displaySpecies(selected.label));
   assert.ok(await page.locator('#unlock-reveal-art img').isVisible());
   await page.locator('#unlock-reveal-close').click();await dialog.waitFor({state:'hidden'});
   return after;
  }
  await claimAndReveal('pokemon');
  const firstClaim=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.collection.v1')));
  assert.equal(firstClaim.pokemon.length,37);assert.equal(firstClaim.megas.length,6);
  assert.equal(firstClaim.claimed['legacy:jolteonmega:kanto'].pokemon,1);
  assert.match(await page.locator('#collection-pending').textContent(),/^3 Pokémon and 1 Mega unlocks available$/);
  assert.equal(await page.locator('#collection-claim').isDisabled(),true);
  await page.selectOption('#collection-kind','megas');await claimAndReveal('megas');
  const secondClaim=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.collection.v1')));
  assert.equal(secondClaim.megas.length,7);assert.ok(secondClaim.pokemon.length===37||secondClaim.pokemon.length===38);
  assert.equal(secondClaim.claimed['legacy:jolteonmega:kanto'].megas,1);
  assert.equal(new Set(secondClaim.pokemon).size,secondClaim.pokemon.length);
  await page.reload({waitUntil:'domcontentloaded'});await page.locator('[data-tab="teams"]').click();await page.locator('#collection-panel > summary').click();
  assert.match(await page.locator('#collection-pending').textContent(),/^3 Pokémon and 0 Mega unlocks available$/);
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.collection.v1'))),secondClaim);
  await page.locator('[data-tab="hall"]').click();await page.locator('#achievement-panel > summary').click();
  await page.locator('[data-achievement="trainers-1"]').getByRole('button',{name:'Claim reward'}).click();
  assert.equal(await page.locator('#collection-source').inputValue(),'achievement:trainers-1');
  await claimAndReveal('pokemon');
  const achievementClaim=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.collection.v1')));
  assert.equal(achievementClaim.claimed['achievement:trainers-1'].pokemon,1);assert.equal(achievementClaim.pokemon.length,secondClaim.pokemon.length+1);
  assert.match(await page.locator('#collection-pending').textContent(),/^2 Pokémon and 0 Mega unlocks available$/);
  await page.locator('[data-tab="hall"]').click();
  await page.locator('[data-achievement="trainers-10"]').getByRole('button',{name:'Claim reward'}).click();
  assert.equal(await page.locator('#collection-source').inputValue(),'achievement:trainers-10');
  await claimAndReveal('pokemon');
  assert.match(await page.locator('#collection-pending').textContent(),/^1 Pokémon and 0 Mega unlocks available$/);
  await claimAndReveal('pokemon');
  const milestoneClaim=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.collection.v1')));
  assert.equal(milestoneClaim.claimed['achievement:trainers-10'].pokemon,2);
  assert.equal(milestoneClaim.pokemon.length,achievementClaim.pokemon.length+2);
  assert.match(await page.locator('#collection-pending').textContent(),/^0 Pokémon and 0 Mega unlocks available$/);
  await page.reload({waitUntil:'domcontentloaded'});await page.locator('[data-tab="hall"]').click();await page.locator('#achievement-panel > summary').click();
  assert.equal(await page.locator('[data-achievement="trainers-1"]').getByRole('button',{name:'Claim reward'}).count(),0);
  assert.match(await page.locator('[data-achievement="trainers-1"]').textContent(),/Claimed/);
  assert.equal(await page.locator('[data-achievement="trainers-10"]').getByRole('button',{name:'Claim reward'}).count(),0);
  assert.match(await page.locator('[data-achievement="trainers-10"]').textContent(),/Claimed/);
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.collection.v1'))),milestoneClaim);
  // Factory is accessible without owning rentals, and a real forfeited
  // Frontier battle never changes Nuzlocke stats or consumes credits.
  const beforeFrontier=await page.evaluate(()=>localStorage.getItem('mega.stats.v1'));
  await page.locator('[data-tab="frontier"]').click();await page.selectOption('#frontier-facility','factory');await page.selectOption('#frontier-format',format);
  await page.locator('#frontier-start').click();assert.equal(await page.locator('#frontier-offers button').count(),3);
  await page.locator('#frontier-offers button').first().click();await page.locator('#frontier-next').waitFor({state:'visible'});
  const rental=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.frontier.v1')).run);
  assert.equal(rental.team.length,format==='singles'?3:4);
  await page.reload({waitUntil:'domcontentloaded'});await page.locator('[data-tab="frontier"]').click();
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.frontier.v1')).run),rental);
  await page.locator('#frontier-next').click();await page.locator('#start').click();
  await page.waitForFunction(()=>/Choose (your lead|two leads)/.test(document.getElementById('prompt').textContent));
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.frontier.v1')).run.status),'battle');
  page.once('dialog',d=>d.accept());await page.locator('#stop').click();
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.frontier.v1')).run.status),'failed');
  assert.equal(await page.evaluate(()=>localStorage.getItem('mega.stats.v1')),beforeFrontier);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.replays.v1')).replays[0].mode),'frontier');
  // Generate a legal post-victory fixture with the same engine transition as
  // a real win, then exercise exchange UI, reload, skip and collection isolation.
  const exchangeBuilds=format==='doubles'?doublesCatalog(Dex,exchangeDex,exchangeCatalog):exchangeCatalog;
  const opponent=frontierOpponentTeam(Dex,exchangeDex,exchangeBuilds,{facility:'factory',format,wins:6});
  const beforeExchange=await page.evaluate(()=>localStorage.getItem('mega.collection.v1'));
  const readyFixture={version:1,records:{},run:rental};
  const exchangeFixture=finishFrontier(enterFrontier(readyFixture),'win',undefined,opponent);
  await page.evaluate(p=>localStorage.setItem('mega.frontier.v1',JSON.stringify(p)),exchangeFixture);
  await page.reload({waitUntil:'domcontentloaded'});await page.locator('[data-tab="frontier"]').click();
  assert.ok(await page.locator('#frontier-exchange').isVisible());assert.ok(await page.locator('#frontier-next').isHidden());
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.frontier.v1'))),exchangeFixture);
  const out=Number(await page.locator('#frontier-exchange-out').inputValue()),incoming=Number(await page.locator('#frontier-exchange-in').inputValue());
  assert.ok(await page.locator('#frontier-exchange-confirm').isEnabled());
  await page.locator('#frontier-exchange-confirm').click();
  const swapped=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.frontier.v1')));
  assert.equal(swapped.run.status,'ready');assert.equal(swapped.run.wins,1);assert.deepEqual(swapped.run.team[out],opponent[incoming]);assert.equal(swapped.run.exchange,undefined);
  assert.ok(await page.locator('#frontier-exchange').isHidden());assert.ok(await page.locator('#frontier-next').isVisible());
  const secondOffer=finishFrontier(enterFrontier(swapped),'win',undefined,opponent);
  await page.evaluate(p=>localStorage.setItem('mega.frontier.v1',JSON.stringify(p)),secondOffer);
  await page.reload({waitUntil:'domcontentloaded'});await page.locator('[data-tab="frontier"]').click();
  await page.locator('#frontier-exchange-skip').click();
  const kept=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.frontier.v1')));
  assert.equal(kept.run.status,'ready');assert.equal(kept.run.wins,2);assert.deepEqual(kept.run.team,swapped.run.team);assert.equal(kept.run.exchange,undefined);
  assert.equal(await page.evaluate(()=>localStorage.getItem('mega.collection.v1')),beforeExchange);
  assert.equal(await page.evaluate(()=>localStorage.getItem('mega.stats.v1')),beforeFrontier);
  // Advance a test-only rental fixture to each boss threshold. Preview,
  // actual battle and replay must identify the same fixed named opponent.
  for(const [wins,name,rank] of [[6,'Noland','Silver'],[13,'Thorton','Gold']]){
   await page.evaluate(({wins,rental})=>{const p=JSON.parse(localStorage.getItem('mega.frontier.v1'));p.run={...rental,wins,status:'ready'};if(wins===13)p.records['factory:'+rental.format]={best:7,silver:{date:new Date().toISOString(),team:rental.team.map(s=>s.species.toLowerCase().replace(/[^a-z0-9]/g,'')),mega:rental.mega}};localStorage.setItem('mega.frontier.v1',JSON.stringify(p));},{wins,rental});
   await page.reload({waitUntil:'domcontentloaded'});await page.locator('[data-tab="frontier"]').click();
   assert.ok((await page.locator('#frontier-status').textContent()).includes(name));
   await page.locator('#frontier-next').click();
   assert.ok((await page.locator('#p2health').textContent()).includes(name));
   assert.ok((await page.locator('#p2health').textContent()).includes(rank));
   assert.equal(await page.locator('#opponent-trainer-sprite').getAttribute('alt'),name+' trainer sprite');
   assert.ok(await page.locator('#opponent-trainer-sprite').isVisible());
   await page.locator('#start').click();
   await page.waitForFunction(()=>/Choose (your lead|two leads)/.test(document.getElementById('prompt').textContent));
   assert.ok((await page.locator('#matchup').textContent()).includes(name));
   assert.equal(await page.locator('#arena-message').textContent(),'Factory Head '+name+' wants to battle');
   assert.ok(await page.locator('#opponent-trainer-sprite').isVisible());
   page.once('dialog',d=>d.accept());await page.locator('#stop').click();
   const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.replays.v1')).replays[0]);
   assert.equal(saved.mode,'frontier');assert.equal(saved.p2,name);
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.frontier.v1')).run.status),'failed');
   assert.equal(await page.evaluate(()=>localStorage.getItem('mega.stats.v1')),beforeFrontier);
  }
  // Test the Dome bracket and named final using a valid owned-team fixture.
  // Use the starter collection to generate the same legal player-facing team.
  const {freshCollection,ownedCatalog}=await import('../src/collection.js');
  const {randomTeam}=await import('../src/builds.js');
  const dome=beginFrontier({version:1,run:null,records:{}},exchangeDex,exchangeBuilds,{facility:'dome',format,team:randomTeam(ownedCatalog(freshCollection(),exchangeBuilds),format==='singles'?3:4,()=>.4),rng:()=>.4});
  let domeFinal=dome;for(let i=0;i<7;i++)domeFinal=finishFrontier(enterFrontier(domeFinal),'win');
  await page.evaluate(p=>localStorage.setItem('mega.frontier.v1',JSON.stringify(p)),domeFinal);
  await page.reload({waitUntil:'domcontentloaded'});await page.locator('[data-tab="frontier"]').click();
  assert.ok(await page.locator('#dome-bracket').isVisible());assert.match(await page.locator('#dome-bracket').textContent(),/Tournament 2 of 4/);assert.match(await page.locator('#dome-bracket').textContent(),/Dome Ace Tucker/);
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.frontier.v1'))),domeFinal);
  await page.locator('#frontier-next').click();await page.locator('#start').click();
  await page.waitForFunction(()=>/Choose (your lead|two leads)/.test(document.getElementById('prompt').textContent));
  assert.equal(await page.locator('#arena-message').textContent(),'Dome Ace Tucker wants to battle');assert.ok(await page.locator('#opponent-trainer-sprite').isVisible());
  page.once('dialog',d=>d.accept());await page.locator('#stop').click();
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.frontier.v1')).run.status),'failed');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.replays.v1')).replays[0].p2),'Tucker');
  assert.equal(await page.evaluate(()=>localStorage.getItem('mega.stats.v1')),beforeFrontier);
  // Exercise a genuine Pike hazard in the production battle engine.
  const pike=beginFrontier({version:1,run:null,records:{}},exchangeDex,exchangeBuilds,{facility:'pike',format,team:dome.run.team,rng:()=>.47});
  let hazardDoor=pikeRoomChoices(pike.run).findIndex(r=>r.hazard),fixture=pike;
  for(let seed=1;hazardDoor<0&&seed<20;seed++){fixture={...pike,run:{...pike.run,pikeSeed:seed}};hazardDoor=pikeRoomChoices(fixture.run).findIndex(r=>r.hazard);}
  assert.ok(hazardDoor>=0);const hazard=pikeRoomChoices(fixture.run)[hazardDoor];
  await page.evaluate(p=>localStorage.setItem('mega.frontier.v1',JSON.stringify(p)),fixture);
  await page.reload({waitUntil:'domcontentloaded'});await page.locator('[data-tab="frontier"]').click();
  assert.equal(await page.locator('#pike-rooms button').count(),3);assert.ok(await page.locator('#frontier-next').isHidden());
  await page.locator('#pike-rooms button').nth(hazardDoor).click();
  assert.match(await page.locator('#pike-rooms').textContent(),new RegExp(hazard.name));
  const opened=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.frontier.v1')));
  assert.equal(opened.run.pikeDoor,hazardDoor);
  await page.reload({waitUntil:'domcontentloaded'});await page.locator('[data-tab="frontier"]').click();
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.frontier.v1'))),opened);
  await page.locator('#frontier-next').click();await page.locator('#start').click();
  try{await page.waitForFunction(()=>/Choose (your lead|two leads)/.test(document.getElementById('prompt').textContent));}
  catch(e){throw Error('Pike hazard setup failed: '+await page.locator('#status').textContent()+' | '+await page.locator('#log').textContent()+' | '+errors.join(' | '),{cause:e});}
  const hazardName={spikes:'Spikes',stealthrock:'Stealth Rock',toxicspikes:'Toxic Spikes'}[hazard.hazard];
  assert.ok((await page.locator('#effects-'+hazard.side).textContent()).includes(hazardName));
  const hazardGraphic=page.locator('#hazards-'+hazard.side+' svg[data-hazard="'+hazard.hazard+'"][data-layer="1"]');
  assert.equal(await hazardGraphic.count(),1);assert.ok(await hazardGraphic.isVisible());
  const bounds=await hazardGraphic.boundingBox();assert.ok(bounds.width>0&&bounds.height>0);
  assert.equal(await page.locator('#hazards-'+(hazard.side==='p1'?'p2':'p1')+' svg').count(),0);
  page.once('dialog',d=>d.accept());await page.locator('#stop').click();
  assert.equal(await page.locator('.battlefield-hazards svg').count(),0);
  assert.ok(!(await page.locator('#effects-'+hazard.side).textContent()).includes(hazardName));
  const lucy={...pike,run:{...pike.run,status:'ready',wins:6},records:{['pike:'+format]:{best:6}}};
  await page.evaluate(p=>localStorage.setItem('mega.frontier.v1',JSON.stringify(p)),lucy);
  await page.reload({waitUntil:'domcontentloaded'});await page.locator('[data-tab="frontier"]').click();
  assert.match(await page.locator('#pike-rooms').textContent(),/Pike Queen Lucy/);assert.ok(await page.locator('#frontier-next').isVisible());
  await page.locator('#frontier-next').click();await page.locator('#start').click();
  await page.waitForFunction(()=>/Choose (your lead|two leads)/.test(document.getElementById('prompt').textContent));
  assert.equal(await page.locator('#arena-message').textContent(),'Pike Queen Lucy wants to battle');assert.ok(await page.locator('#opponent-trainer-sprite').isVisible());
  page.once('dialog',d=>d.accept());await page.locator('#stop').click();
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.replays.v1')).replays[0].p2),'Lucy');
  assert.equal(await page.evaluate(()=>localStorage.getItem('mega.stats.v1')),beforeFrontier);
  let pyramid=beginFrontier({version:1,run:null,records:{}},exchangeDex,exchangeBuilds,{facility:'pyramid',format,team:dome.run.team,rng:()=>.47});
  pyramid={...pyramid,run:{...pyramid.run,pyramid:{...pyramid.run.pyramid,hp:pyramid.run.team.map((_,i)=>i===0?0:50)}}};
  await page.evaluate(p=>localStorage.setItem('mega.frontier.v1',JSON.stringify(p)),pyramid);
  await page.reload({waitUntil:'domcontentloaded'});await page.locator('[data-tab="frontier"]').click();
  assert.equal(await page.locator('#pyramid-explore [data-pyramid-tile]').count(),9);assert.ok(await page.locator('#frontier-next').isHidden());
  for(const tile of [1,2,5,8]){await page.locator('[data-pyramid-tile="'+tile+'"]').click();pyramid=movePyramid(pyramid,tile);}
  const explored=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.frontier.v1')));assert.deepEqual(explored,pyramid);
  assert.ok(await page.locator('#frontier-next').isVisible());assert.ok(await page.locator('#pyramid-explore').getByText('Healing supplies:',{exact:false}).isVisible());
  const supply=page.locator('#pyramid-explore .pyramid-health button').first();assert.ok(await supply.isEnabled());await supply.click();
  const healed=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.frontier.v1')));assert.equal(healed.run.pyramid.supplies,explored.run.pyramid.supplies-1);assert.equal(healed.run.pyramid.hp[0],50);
  await page.reload({waitUntil:'domcontentloaded'});await page.locator('[data-tab="frontier"]').click();
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.frontier.v1'))),healed);
  await page.locator('#frontier-next').click();await page.locator('#start').click();
  await page.waitForFunction(()=>/Choose (your lead|two leads)/.test(document.getElementById('prompt').textContent));
  page.once('dialog',d=>d.accept());await page.locator('#stop').click();
  const brandon={...healed,run:{...healed.run,wins:6},records:{['pyramid:'+format]:{best:6}}};
  await page.evaluate(p=>localStorage.setItem('mega.frontier.v1',JSON.stringify(p)),brandon);
  await page.reload({waitUntil:'domcontentloaded'});await page.locator('[data-tab="frontier"]').click();
  assert.match(await page.locator('#frontier-status').textContent(),/Brandon/);
  await page.locator('#frontier-next').click();await page.locator('#start').click();
  await page.waitForFunction(()=>/Choose (your lead|two leads)/.test(document.getElementById('prompt').textContent));
  assert.equal(await page.locator('#arena-message').textContent(),'Pyramid King Brandon wants to battle');assert.ok(await page.locator('#opponent-trainer-sprite').isVisible());
  page.once('dialog',d=>d.accept());await page.locator('#stop').click();
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.replays.v1')).replays[0].p2),'Brandon');
  assert.equal(await page.evaluate(()=>localStorage.getItem('mega.stats.v1')),beforeFrontier);
  let arena=beginFrontier({version:1,run:null,records:{}},exchangeDex,exchangeBuilds,{facility:'arena',format,team:dome.run.team});
  for(let i=0;i<6;i++)arena=finishFrontier(enterFrontier(arena),'win');
  await page.evaluate(p=>localStorage.setItem('mega.frontier.v1',JSON.stringify(p)),arena);
  await page.reload({waitUntil:'domcontentloaded'});await page.locator('[data-tab="frontier"]').click();
  assert.match(await page.locator('#frontier-status').textContent(),/Greta/);
  await page.locator('#frontier-next').click();await page.locator('#start').click();
  await page.waitForFunction(()=>/Choose (your lead|two leads)/.test(document.getElementById('prompt').textContent));
  assert.equal(await page.locator('#arena-message').textContent(),'Arena Tycoon Greta wants to battle');assert.ok(await page.locator('#opponent-trainer-sprite').isVisible());
  assert.ok(await page.locator('#arena-judging').isVisible());
  if(format==='singles')await page.locator('#actions button').first().click();
  else{await page.locator('#double-selection .double-options button').first().click();await page.locator('#double-selection .double-options button').first().click();}
  await page.waitForFunction(()=>/Choose (your move|actions for both Pokémon)/.test(document.getElementById('prompt').textContent));
  assert.match(await page.locator('#arena-judging').textContent(),/Round 1\/3|Mind · Skill · Body/);
  assert.equal(await page.locator('#switches button:not([disabled])').count(),0);
  page.once('dialog',d=>d.accept());await page.locator('#stop').click();
  assert.ok(await page.locator('#arena-judging').isHidden());
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.replays.v1')).replays[0].p2),'Greta');
  assert.equal(await page.evaluate(()=>localStorage.getItem('mega.stats.v1')),beforeFrontier);
  let palace=beginFrontier({version:1,run:null,records:{}},exchangeDex,exchangeBuilds,{facility:'palace',format,team:dome.run.team});
  for(let i=0;i<6;i++)palace=finishFrontier(enterFrontier(palace),'win');
  await page.evaluate(p=>localStorage.setItem('mega.frontier.v1',JSON.stringify(p)),palace);
  await page.reload({waitUntil:'domcontentloaded'});await page.locator('[data-tab="frontier"]').click();
  assert.match(await page.locator('#frontier-status').textContent(),/Spenser/);
  await page.locator('#frontier-next').click();await page.locator('#start').click();
  await page.waitForFunction(()=>/Choose (your lead|two leads)/.test(document.getElementById('prompt').textContent));
  assert.equal(await page.locator('#arena-message').textContent(),'Palace Maven Spenser wants to battle');assert.ok(await page.locator('#opponent-trainer-sprite').isVisible());
  if(format==='singles')await page.locator('#actions button').first().click();
  else{await page.locator('#double-selection .double-options button').first().click();await page.locator('#double-selection .double-options button').first().click();}
  const act=page.getByRole('button',{name:'Let Pokémon act',exact:true});
  await act.waitFor({state:'visible'});
  assert.equal(await page.locator('.battle-move').count(),0);
  await act.click();
  if(format==='doubles'){await act.click();await page.getByRole('button',{name:'Confirm both actions',exact:true}).click();}
  await page.waitForFunction(()=>/Your Pokémon choose|Choose a replacement|Choose replacements/.test(document.getElementById('prompt').textContent));
  page.once('dialog',d=>d.accept());await page.locator('#stop').click();
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.replays.v1')).replays[0].p2),'Spenser');
  assert.equal(await page.evaluate(()=>localStorage.getItem('mega.stats.v1')),beforeFrontier);
  if(format==='doubles'){
   // A real one-survivor Pyramid match must offer only one lead and start 1v2.
   const solo={...healed,run:{...healed.run,pyramid:{...healed.run.pyramid,hp:healed.run.team.map((_,i)=>i===0?100:0)}}};
   await page.evaluate(p=>localStorage.setItem('mega.frontier.v1',JSON.stringify(p)),solo);
   await page.reload({waitUntil:'domcontentloaded'});await page.locator('[data-tab="frontier"]').click();
   assert.ok(await page.locator('#frontier-next').isEnabled());await page.locator('#frontier-next').click();await page.locator('#start').click();
   await page.waitForFunction(()=>document.getElementById('prompt').textContent==='Choose your lead');
   assert.equal(await page.locator('#double-selection .double-options button').count(),1);
   await page.locator('#double-selection .double-options button').first().click();
   await page.waitForFunction(()=>document.getElementById('prompt').textContent==='Choose your move');
   assert.ok(await page.locator('#p1sprite').isVisible());assert.ok(await page.locator('#p1bsprite').isHidden());
   assert.ok(await page.locator('#p2sprite').isVisible());assert.ok(await page.locator('#p2bsprite').isVisible());
   assert.equal(await page.locator('#p1bhealth').textContent(),'Empty position');
   page.once('dialog',d=>d.accept());await page.locator('#stop').click();
   assert.equal(await page.evaluate(()=>localStorage.getItem('mega.stats.v1')),beforeFrontier);
   // Use the actual locked six-member draft; five slots are permanently fainted.
   await page.evaluate(run=>{const p=JSON.parse(localStorage.getItem('mega.nuzlocke.v1'));p.run={...run,permanentFainting:true,faintedSlots:[1,2,3,4,5],faints:5,status:'ready'};localStorage.setItem('mega.nuzlocke.v1',JSON.stringify(p));},locked);
   await page.reload({waitUntil:'domcontentloaded'});await page.locator('[data-tab="nuzlocke"]').click();
   assert.match(await page.locator('#challenge-faint-status').textContent(),/1\/6 available/);assert.equal(await page.locator('#challenge-team .party-fainted').count(),5);
   await page.locator('#challenge-next').click();await page.locator('#start').click();
   await page.waitForFunction(()=>document.getElementById('prompt').textContent==='Choose your lead');
   assert.equal(await page.locator('#double-selection .double-options button').count(),1);
   await page.locator('#double-selection .double-options button').first().click();
   await page.waitForFunction(()=>document.getElementById('prompt').textContent==='Choose your move');
   assert.ok(await page.locator('#p1sprite').isVisible());assert.ok(await page.locator('#p1bsprite').isHidden());
   assert.ok(await page.locator('#p2sprite').isVisible());assert.ok(await page.locator('#p2bsprite').isVisible());
   page.once('dialog',d=>d.accept());await page.locator('#stop').click();
  }
  assert.deepEqual(errors,[]);console.log('Browser regional, collection, Factory, Dome, Pike, Pyramid and lone-survivor Doubles tests passed:',format);
  await context.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}

// Run against the production bundle, not just draft engine functions.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {LEGACY_SAVE_KEYS,SAVE_ERA} from '../src/save-era.js';
import {Dex,Teams} from '@pkmn/sim';
import {freshRoyale,royaleEncounter,finishRoyale} from '../src/royale.js';
import {infinitePool} from '../src/infinite-royale.js';
import {makeMod} from '../src/roster.js';
import {buildCatalog,doublesCatalog} from '../src/builds.js';
import {frontierOpponentTeam,beginFrontier,enterFrontier,finishFrontier,pikeRoomChoices,choosePikeDoor,movePyramid,pyramidFloor,spinArcade,arcadeEvent,castlePurchase,chooseHallType,hallTypes} from '../src/frontier.js';
const exchangeDex=Dex.mod('megaarena',makeMod(Dex)),exchangeCatalog=buildCatalog(Dex,exchangeDex);
import {trainerSpriteData} from '../src/trainer-sprite-data.generated.js';
for(const key of ['frontier-anabel','frontier-palmer','frontier-noland','frontier-thorton','frontier-tucker','frontier-lucy','frontier-brandon','frontier-greta','frontier-spenser','frontier-dahlia','frontier-darach','frontier-argenta'])assert.match(trainerSpriteData[key]?.src||'',/^data:image\/png;base64,/,key+' portrait must be bundled');
import {trainerSpriteCandidates} from '../src/trainer-sprites.js';
const infinitePortraitFiles=[];
for(const t of infinitePool()){
 const key=t.portraitKey||t.key,data=trainerSpriteData[key];
 assert.match(data?.src||'',/^data:image\/png;base64,/,t.name+' Infinite portrait must be bundled');
 if(t.key.startsWith('infinite-')){
  assert.ok(trainerSpriteCandidates[key].some(c=>c.file===data.file&&c.artist===data.artist),t.name+' bundled portrait must match a credited candidate');
  infinitePortraitFiles.push(data.file);
 }
}
assert.equal(new Set(infinitePortraitFiles).size,infinitePortraitFiles.length,'Named Infinite bundled portraits must remain distinct');
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
const root=resolve('dist'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.json':'application/json'};
const server=createServer(async(req,res)=>{
 try{let file=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(file!==root&&!file.startsWith(root+sep))throw Error('Invalid path');if((await stat(file)).isDirectory())file=resolve(file,'index.html');res.setHeader('Content-Type',types[extname(file)]||'application/octet-stream');res.end(await readFile(file));}catch{res.statusCode=404;res.end('Not found');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
async function assertCurrentTab(page,key){
 const tab=page.locator('[data-tab="'+key+'"]');
 assert.ok(await page.locator('#'+key).isVisible(),'Expected active tab: '+key);
 assert.equal(await tab.getAttribute('aria-current'),'page');
 assert.equal(await page.locator('#game-nav [data-tab][aria-current="page"]').count(),1);
 const group=await tab.evaluate(el=>el.closest('[data-nav-panel]').dataset.navPanel);
 assert.equal(await page.locator('[data-nav-group="'+group+'"]').getAttribute('aria-pressed'),'true');
 assert.equal(await page.locator('#game-nav [data-nav-group][aria-pressed="true"]').count(),1);
}
async function navigate(page,key){
 const tab=page.locator('[data-tab="'+key+'"]');
 if(!await tab.isVisible()){const group=await tab.evaluate(el=>el.closest('[data-nav-panel]').dataset.navPanel);await page.locator('[data-nav-group="'+group+'"]').click();}
 await tab.click();
 await assertCurrentTab(page,key);
}
try{
 // Verify the reset against the production bundle before ordinary battle fixtures.
 {
  const context=await browser.newContext();
  await context.addInitScript(keys=>{
   if(localStorage.getItem('smoke.reset-seeded'))return;
   localStorage.setItem('smoke.reset-seeded','1');localStorage.setItem('other.app','keep');
   for(const key of keys)localStorage.setItem(key,'old save');
   localStorage.setItem('mega.collection.v1',JSON.stringify({version:1,pokemon:['charizard'],megas:['charizardmegax'],claimed:{},history:[]}));
   localStorage.setItem('mega.difficulty','hard');
  },LEGACY_SAVE_KEYS);
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});
  await page.locator('#challenge-region option[value="kanto"]').waitFor({state:'attached'});
  assert.equal(await page.locator('#world-reset-notice').count(),0);
  assert.equal(await page.evaluate(keys=>keys.every(k=>localStorage.getItem(k)===null),LEGACY_SAVE_KEYS),true);
  assert.equal(await page.evaluate(()=>localStorage.getItem('other.app')),'keep');
  assert.match(await page.locator('#collection-count').textContent(),/^36 \/ \d+ Pokémon · 6 \/ \d+ Megas$/);
  assert.equal(await page.locator('#build-choice option[value="charizardmegax"]').count(),0);
  assert.equal(await page.locator('#difficulty').inputValue(),'normal');
  await page.evaluate(()=>{localStorage.setItem('mega.world-1.difficulty','hard');localStorage.setItem('mega.difficulty','easy');});
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('#challenge-region option[value="kanto"]').waitFor({state:'attached'});
  assert.equal(await page.locator('#difficulty').inputValue(),'hard');
  assert.equal(await page.evaluate(()=>localStorage.getItem('mega.difficulty')),null);
  assert.equal(await page.locator('#world-reset-notice').count(),0);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('#challenge-region option[value="kanto"]').waitFor({state:'attached'});
  assert.equal(await page.locator('#difficulty').inputValue(),'hard');
  assert.equal(await page.locator('#world-reset-notice').count(),0);
  assert.deepEqual(errors,[]);
  await navigate(page,'dex');assert.equal(await page.locator('#roster-filter').inputValue(),'discovered');assert.equal(await page.locator('#roster [data-state="unseen"]').count(),0);
  await navigate(page,'stats');await navigate(page,'battle');
  await page.goto('http://127.0.0.1:'+server.address().port+'/?lab=1',{waitUntil:'domcontentloaded'});
  await page.locator('#challenge-region option[value="kanto"]').waitFor({state:'attached'});
  await navigate(page,'playtest');assert.equal(await page.locator('#test-opponent option[value="sinnoh-cynthia"]').evaluate(el=>el.disabled),false);assert.deepEqual(errors,[]);
  await context.close();
  console.log('Save era isolation, new save persistence and optional test lab verified.');
 }
 for(const format of ['singles','doubles']){
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await context.addInitScript(()=>{if(!localStorage.getItem('smoke.legacy-seeded')){localStorage.setItem('smoke.legacy-seeded','1');localStorage.setItem('mega.world-1.stats.v1',JSON.stringify({version:1,rows:{legacyPractice:{mode:'human',battles:3},legacySpectator:{mode:'spectate',battles:4},legacyPlaytest:{mode:'playtest',battles:100},legacyChallenge:{mode:'challenge',mega:'none',format:'singles',difficulty:'normal',opponentKey:'brock',opponent:'Brock',battles:2,wins:2}}}));}});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('Browser exception:',e.message)});page.on('console',m=>{if(m.type()==='error'&&!m.text().startsWith('Failed to load resource'))console.error('Browser console:',m.text())});
  const url='http://127.0.0.1:'+server.address().port+'/';
  await page.goto(url,{waitUntil:'domcontentloaded'});
  assert.equal(await page.locator('#game-nav [data-tab]').count(),14);
  assert.ok(await page.locator('#game-nav').evaluate(el=>el.scrollWidth<=el.clientWidth),'Mobile navigation fits the viewport');
  assert.equal(await page.locator('#game-nav [data-tab]:visible').count(),8);
  assert.equal(await page.locator('[data-tab="playtest"]').isVisible(),false);
  assert.ok(await page.locator('#game-nav [data-tab="battle"]').evaluate(el=>el.getBoundingClientRect().height>=44),'Navigation has touch-sized controls');
  assert.equal(await page.locator('#collection-panel .compact-rules').evaluate(el=>el.open),false);
  await navigate(page,'pwt');assert.equal(await page.locator('#pwt-ace-count').count(),0);assert.ok(await page.locator('#pwt-start').isDisabled());assert.match(await page.locator('#pwt-unlock').textContent(),/seven trainers/);
  await navigate(page,'multi');assert.ok(await page.locator('#multi-start').isDisabled());assert.match(await page.locator('#multi-completion').textContent(),/\/3 distinct trainers unlocked/);
  await navigate(page,'battleroyal');assert.ok(await page.locator('#multi-start').isDisabled());assert.equal(await page.locator('#four-arena').isVisible(),false);

  await navigate(page,'teams');await page.locator('#collection-panel > summary').click();
  assert.match(await page.locator('#collection-count').textContent(),/^36 \/ \d+ Pokémon · 6 \/ \d+ Megas$/);
  assert.equal(await page.locator('#build-choice option').count(),42);
  assert.equal(await page.locator('#build-choice option[value="charizardmegax"]').count(),0);
  assert.equal(await page.locator('#build-choice option[value="jolteonmega"]').count(),1);
  assert.equal(await page.locator('#build-choice option[value="gigalith"]').count(),1);
  assert.equal(await page.locator('#collection-list').count(),0,'Duplicate collection browser must not leak names');
  await page.locator('#collection-browse').click();
  await page.locator('#dex').waitFor({state:'visible'});
  assert.match(await page.locator('#dex-overview').textContent(),/36 \/ \d+/);assert.equal(await page.locator('#roster-filter').inputValue(),'discovered');assert.equal(await page.locator('#roster [data-state="unseen"]').count(),0);
  assert.ok(await page.locator('#dex-regions .dex-progress-row').count()>=9);
  await page.selectOption('#roster-filter','unseen');
  assert.ok(await page.locator('#roster .dex-card').count()>0);
  assert.equal(await page.locator('#roster .dex-card img').count(),0);
  assert.equal(await page.locator('#roster .dex-card button').count(),0);
  assert.ok((await page.locator('#roster .dex-card h3').allTextContents()).every(x=>x==='Unknown'));
  await page.selectOption('#roster-filter','all');await page.locator('#roster-search').fill('Charizard');
  assert.equal(await page.locator('#roster .dex-card').count(),0);
  await page.locator('#roster-search').fill('Jolteon');await page.selectOption('#dex-form','normal');
  await page.locator('#roster .dex-card button').first().click();
  await page.locator('#dex-entry').waitFor({state:'visible'});
  assert.doesNotMatch(await page.locator('#dex-entry-body').textContent(),/Pokédex entry|Species descriptions:|No English species description/);
  assert.match(await page.locator('#dex-entry-body').textContent(),/Height:.*Weight:/s);
  assert.match(await page.locator('#dex-entry-body').textContent(),/Abilities.*Volt Absorb/s);
  await page.locator('#dex-entry-body details').first().locator('summary').click();
  await page.locator('#dex-entry-body .dex-move').first().waitFor({state:'visible'});
  assert.ok((await page.locator('#dex-entry-body .dex-move').allTextContents()).some(x=>x.includes('Thunderbolt')));
  await page.locator('#dex-entry-close').click();
  // Simulate a persisted encountered form; its identity is visible, battle data is not.
  await page.evaluate(()=>{const c=JSON.parse(localStorage.getItem('mega.world-1.collection.v1'));localStorage.setItem('mega.world-1.collection.v1',JSON.stringify({...c,seen:['charizard']}));});
  await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'dex');
  await page.selectOption('#roster-filter','encountered');await page.locator('#roster-search').fill('Charizard');
  assert.equal(await page.locator('#roster .dex-card').count(),1);
  assert.equal(await page.locator('#roster .dex-card h3').textContent(),'Charizard');
  assert.equal(await page.locator('#roster .dex-card img').count(),1);
  assert.equal(await page.locator('#roster .dex-card button').count(),0);
  await navigate(page,'teams');if(!await page.locator('#collection-panel').evaluate(el=>el.open))await page.locator('#collection-panel > summary').click();
  assert.match(await page.locator('#collection-pending').textContent(),/^1 Pokémon and 0 Mega unlocks available$/);
  await navigate(page,'nuzlocke');
  await page.locator('#challenge-region option[value="kanto"]').waitFor({state:'attached'});
  await page.selectOption('#challenge-region','kanto');await page.selectOption('#challenge-format',format);
  assert.deepEqual(await page.evaluate(()=>Object.keys(JSON.parse(localStorage.getItem('mega.world-1.stats.v1')).rows)),['legacyChallenge']);
  assert.ok(await page.locator('#challenge-start').isEnabled(),await page.locator('#challenge-status').textContent());
  await page.locator('#challenge-permanent-fainting').check();
  await page.locator('#challenge-start').click();
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.nuzlocke.v1')).run.permanentFainting),true);
  const firstOwnedDraft=await page.evaluate(()=>({run:JSON.parse(localStorage.getItem('mega.world-1.nuzlocke.v1')).run,collection:JSON.parse(localStorage.getItem('mega.world-1.collection.v1'))}));
  const initialOwned=firstOwnedDraft.collection||(await import('../src/collection.js')).freshCollection();
  assert.ok(firstOwnedDraft.run.choices.every(k=>initialOwned.pokemon.includes(k)), 'Nuzlocke choices must be unlocked');

  assert.ok(await page.locator('#challenge-permanent-fainting').isDisabled());
  await page.locator('#challenge-draft').waitFor({state:'visible'});
  assert.equal(await page.locator('#challenge-choices .draft-card').count(),3,await page.locator('#challenge-status').textContent());
  await page.locator('#challenge-choices .draft-card').first().getByRole('button',{name:'Choose',exact:true}).click();
  assert.match(await page.locator('#challenge-round').textContent(),/Round 2/);
  const snapshot=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.nuzlocke.v1')));
  assert.equal(snapshot.run.picks.length,1);
  // Simulate an old/incomplete saved draft; reopening should regenerate only offers.
  await page.evaluate(()=>{const p=JSON.parse(localStorage.getItem('mega.world-1.nuzlocke.v1'));p.run.choices=[];localStorage.setItem('mega.world-1.nuzlocke.v1',JSON.stringify(p));});
  await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'nuzlocke');
  await page.locator('#challenge-draft').waitFor({state:'visible'});
  assert.equal(await page.locator('#challenge-choices .draft-card').count(),3,await page.locator('#challenge-status').textContent());
  await page.locator('#challenge-resume-draft').click();
  const recovered=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.nuzlocke.v1')));
  assert.deepEqual(recovered.run.picks,snapshot.run.picks);assert.deepEqual(recovered.run.route,snapshot.run.route);assert.deepEqual(recovered.badges,snapshot.badges);
  for(let i=1;i<6;i++)await page.locator('#challenge-choices .draft-card').first().getByRole('button',{name:'Choose',exact:true}).click();
  await page.locator('#challenge-mega-step').waitFor({state:'visible'});
  assert.ok(await page.locator('#challenge-mega option').count()>0);
  const ownedDraft=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.nuzlocke.v1')).run);
  assert.ok(ownedDraft.picks.every(k=>initialOwned.pokemon.includes(k)));
  assert.ok(initialOwned.megas.includes(ownedDraft.draftLoadout.key.split(':').at(-1)));

  assert.equal(await page.locator('#challenge-loadout .team-slot').count(),6);
  const preview=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.nuzlocke.v1')).run.draftLoadout);
  const nickname='DraftTest';
  await page.locator('#challenge-loadout .team-slot').first().getByRole('button',{name:'Edit',exact:true}).click();
  await page.locator('#set-editor').waitFor({state:'visible'});
  assert.equal(await page.locator('#set-editor [aria-label="Pokémon or Mega form"]').count(),0);
  await page.getByLabel('Nickname (optional)').fill(nickname);
  await page.locator('#set-editor').getByLabel('Nature',{exact:true}).selectOption('Serious');
  assert.ok(await page.locator('#set-editor-default').isHidden());
  assert.equal(await page.getByRole('button',{name:'Restore original default',exact:true}).count(),0);
  const defaultsBefore=await page.evaluate(()=>localStorage.getItem('mega.world-1.personal-presets.v1'));
  await page.locator('#set-editor-apply').click();
  await page.locator('#set-editor').waitFor({state:'hidden'});
  await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'nuzlocke');
  await page.locator('#challenge-loadout .team-slot').first().waitFor({state:'visible'});
  const edited=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.nuzlocke.v1')).run.draftLoadout);
  const defaultsAfter=await page.evaluate(()=>localStorage.getItem('mega.world-1.personal-presets.v1'));
  assert.equal(defaultsAfter,defaultsBefore,'Draft edits must never write personal defaults');
  assert.equal(edited.team[0].name,nickname);assert.equal(edited.team[0].nature,'Serious');assert.deepEqual(edited.team.map(s=>s.species),preview.team.map(s=>s.species));assert.equal(edited.key,preview.key);
  page.once('dialog',d=>d.accept());
  await page.locator('#challenge-lock').click();await page.locator('#challenge-next').waitFor({state:'visible'});
  const locked=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.nuzlocke.v1')).run);
  assert.deepEqual(locked.team,edited.team);assert.equal(locked.draftLoadout,undefined);assert.ok(await page.locator('#challenge-draft').isHidden());
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.nuzlocke.v1')).run.status),'ready');
  await page.locator('#challenge-next').click();
  await page.locator('#battle').waitFor({state:'visible'});
  assert.equal(await page.locator('#opponent-trainer-sprite').getAttribute('alt'),'Brock trainer sprite');
  assert.ok(await page.locator('#opponent-trainer-sprite').isVisible());
  assert.equal(await page.locator('#battle').getAttribute('data-battle-view'),'opponent');assert.ok(await page.locator('#battle-arena .platform').first().evaluate(el=>getComputedStyle(el,'::before').display==='none'));
  assert.ok(await page.locator('#p2sprite').isHidden());
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.nuzlocke.v1')).run.status),'ready');
  await page.locator('#challenge-return').click();
  await navigate(page,'battle');
  assert.equal(await page.locator('#side2-source option').count(),1);
  assert.equal(await page.locator('#side2-source option[value="random"]').count(),1);
  assert.equal(await page.locator('#side1-source option[value="brock"]').count(),0);
  assert.equal(await page.locator('#side1-source option[value="sinnoh-cynthia"]').count(),0);
  // Public launch does not initialise the developer lab.
  assert.equal(await page.locator('#test-opponent option[value="sinnoh-cynthia"]').count(),0);
  assert.ok(await page.locator('#opponent-trainer-frame').isHidden());
  // Reopen the preview and start a real regional battle. Merely opening it must not forfeit or advance the run.
  await navigate(page,'nuzlocke');await page.locator('#challenge-next').click();
  await page.locator('#start').click();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('mega.world-1.nuzlocke.v1')).run.status==='battle');
  await page.waitForFunction(()=>/Choose (your lead|two leads)/.test(document.getElementById('prompt').textContent));
  assert.equal(await page.locator('#arena-message').textContent(),'Gym Leader Brock wants to battle');
  const previewSeen=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.collection.v1')).seen||[]);
  assert.deepEqual(previewSeen,['charizard'],'Team preview must not count as an encounter');

  assert.ok(await page.locator('#opponent-trainer-sprite').isVisible());
  // Browser reload must preserve the actual active battle, not merely its run.
  const resumePreview=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.active-battle.v1')));
  assert.equal(resumePreview.config.mode,'challenge');
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>/Choose (your lead|two leads)/.test(document.getElementById('prompt').textContent));
  await assertCurrentTab(page,'battle');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.nuzlocke.v1')).run.status),'battle');
  if(format==='singles')await page.locator('#actions button').first().click();
  else{await page.locator('#double-selection .double-options button').first().click();await page.locator('#double-selection .double-options button').first().click();}
  await page.waitForFunction(()=>/Choose (your move|actions for both Pokémon)/.test(document.getElementById('prompt').textContent));
  const beforeResume=await page.locator('#p1health,#p2health,#p1bhealth,#p2bhealth').allTextContents();
  const savedAfterLead=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.active-battle.v1')));
  assert.equal(savedAfterLead.id,resumePreview.id);assert.deepEqual(savedAfterLead.seed,resumePreview.seed);assert.ok(savedAfterLead.commands.p1.length>0);
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>/Choose (your move|actions for both Pokémon)/.test(document.getElementById('prompt').textContent));
  assert.deepEqual(await page.locator('#p1health,#p2health,#p1bhealth,#p2bhealth').allTextContents(),beforeResume);
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.active-battle.v1')).commands.p1),savedAfterLead.commands.p1);
  if(format==='singles'){
   // Verify a resolved turn (damage, conditions, turn count), not just the preview.
   await page.locator('#actions .battle-move:not([disabled])').first().click();
   await page.waitForFunction(()=>/Choose your move|Choose a replacement/.test(document.getElementById('prompt').textContent));
   const turnState=await page.locator('#p1health,#p2health,#prompt').allTextContents();
   const resolved=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.active-battle.v1')));
   assert.ok(resolved.commands.p1.length>savedAfterLead.commands.p1.length);
   await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>document.querySelector('#stop').disabled===false&&/Choose your move|Choose a replacement/.test(document.getElementById('prompt').textContent)&&JSON.parse(localStorage.getItem('mega.world-1.active-battle.v1')).commands.p1.length>=2);
   // Wait for replay catch-up, since an intermediate request can be presented briefly.
   await page.waitForFunction(expected=>['p2health','p1health','prompt'].map(id=>document.getElementById(id).textContent).join('|')===expected.join('|'),turnState);
   assert.deepEqual(await page.locator('#p1health,#p2health,#prompt').allTextContents(),turnState);
  }
  page.once('dialog',d=>d.accept());await page.locator('#stop').click();
  assert.equal(await page.evaluate(()=>localStorage.getItem('mega.world-1.active-battle.v1')),null);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.nuzlocke.v1')).run.status),'failed');
  let recorded=await page.evaluate(()=>localStorage.getItem('mega.world-1.stats.v1'));
  assert.ok(Object.values(JSON.parse(recorded).rows).some(row=>row.mode==='challenge'&&row.forfeits===1));
  await assertCurrentTab(page,'nuzlocke');
  assert.match(await page.locator('#challenge-status').textContent(),/Battle ended/);
  // A normal Battle-tab match is randomized practice, even if the player forfeits.
  await navigate(page,'battle');
  if(!await page.locator('#match-settings').evaluate(el=>el.open))await page.locator('#match-settings > summary').click();
  await page.selectOption('#battle-mode','human');await page.selectOption('#battle-format',format);await page.selectOption('#side1-source','random');await page.selectOption('#side2-source','random');
  await page.locator('#start').click();await page.waitForFunction(()=>/Choose (your lead|two leads)/.test(document.getElementById('prompt').textContent));
  assert.ok(await page.locator('#opponent-trainer-frame').isHidden());
  assert.equal(await page.locator('#damage-calculator').evaluate(el=>el.open),false);
  if(format==='singles'){await page.locator('#actions button').first().click();}else{await page.locator('#double-selection .double-options button').first().click();await page.locator('#double-selection .double-options button').first().click();}
  await page.waitForFunction(()=>/Choose (your move|actions for both Pokémon)/.test(document.getElementById('prompt').textContent));
  assert.ok(await page.locator('#opponent-trainer-frame').isHidden());
  assert.ok(!(await page.locator('#arena-message').textContent()).includes('wants to battle'));
  const actualSeen=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.collection.v1')).seen||[]);
  assert.ok(actualSeen.includes('charizard'));
  // The actual active opposing Pokémon is now either already owned or encountered.
  assert.ok(actualSeen.length>=previewSeen.length);

  await page.locator('#damage-calculator > summary').click();
  await page.locator('#damage-calc-controls').waitFor({state:'visible'});
  assert.ok(await page.locator('#damage-calc-attacker option').count()>0);
  assert.ok(await page.locator('#damage-calc-target option').count()>0);
  assert.ok(await page.locator('#damage-calc-results h3').count()>0,await page.locator('#damage-calc-results').textContent());
  await page.locator('#damage-calculator > summary').click();
  await page.locator('#stop').click();await assertCurrentTab(page,'battle');const afterPractice=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.stats.v1')));assert.deepEqual(afterPractice.rows,JSON.parse(recorded).rows);assert.ok(Object.values(afterPractice.expanded.battles).some(r=>r.mode==='practice'&&r.forfeits===1));recorded=JSON.stringify(afterPractice);
  const replays=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.replays.v1')));assert.ok(replays.replays.length>=1&&replays.replays.length<=5);assert.equal(replays.replays[0].mode,'practice');
  await page.locator('#open-replays').click();await page.locator('#replay-dialog').waitFor({state:'visible'});
  await page.locator('#replay-list .replay-card').first().getByRole('button',{name:'Watch',exact:true}).click();
  assert.ok(await page.locator('#replay-viewer').isVisible());await page.locator('#replay-next').click();
  const replayDownload=page.waitForEvent('download');await page.locator('#replay-list .replay-card').first().getByRole('button',{name:'Save to device',exact:true}).click();const replayBytes=await readFile(await (await replayDownload).path());
  assert.equal(JSON.parse(replayBytes).format,'mega-arena-replay');
  await page.locator('#replay-import').setInputFiles({name:'saved-replay.json',mimeType:'application/json',buffer:replayBytes});await page.waitForFunction(()=>document.getElementById('replay-status').textContent.includes('Imported for viewing only'));
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.replays.v1'))),replays);
  await page.locator('#close-replays').click();
  assert.equal(await page.evaluate(()=>localStorage.getItem('mega.world-1.stats.v1')),recorded);
  await navigate(page,'stats');assert.equal(await page.locator('#records-mode').count(),1);
  assert.equal(await page.evaluate(()=>localStorage.getItem('mega.world-1.stats.v1')),recorded);
  // Achievements are retroactive: legacy Brock wins earn First Victory,
  // not a full league clear. Filtered cards and reload must preserve this.
  await navigate(page,'achievements');
  assert.equal(await page.locator('[data-achievement="trainers-1"]').getAttribute('data-earned'),'true');
  assert.equal(await page.locator('[data-achievement="clears-1"]').getAttribute('data-earned'),'false');
  assert.equal(await page.locator('#achievement-list .achievement-card').count(),24);assert.match(await page.locator('#achievement-page-label').textContent(),/181 achievements/);await page.locator('#achievement-next').click();assert.match(await page.locator('#achievement-page-label').textContent(),/Page 2/);await page.locator('#achievement-prev').click();
  await page.selectOption('#achievement-category','Specialized Leagues');assert.equal(await page.locator('#achievement-list .achievement-card').count(),43);assert.equal(await page.locator('[data-achievement="specialized-all-monotype-singles-masterball"] progress').getAttribute('max'),'18');assert.equal(await page.locator('[data-achievement="specialized-all-generation-doubles-pokeball"] progress').getAttribute('max'),'9');
  await page.selectOption('#achievement-category','Battle Feats');assert.equal(await page.locator('#achievement-list .achievement-card').count(),25);
  assert.equal(await page.locator('[data-achievement="feat-horn-to-horn"]').getAttribute('data-earned'),'false');
  assert.equal(await page.locator('[data-achievement="feat-positive-negative"]').getAttribute('data-earned'),'false');
  await page.selectOption('#achievement-category','all');
  await page.selectOption('#achievement-filter','earned');
  assert.equal(await page.locator('#achievement-list [data-earned="false"]').count(),0);
  assert.ok(await page.locator('[data-achievement="trainers-1"]').isVisible());
  // Download an actual complete save, reject a malformed file, restore after a deliberate stats change.
  await navigate(page,'teams');await page.locator('#full-backup summary').click();
  console.log('Regional statistics and practice isolation verified:',format);
  const downloaded=page.waitForEvent('download',{timeout:15000});
  // Attach a rejection handler immediately, including when the export button reports a validation error.
  const downloadResult=downloaded.catch(e=>e);
  await page.locator('#full-backup-export').click();
  const backupFile=await downloadResult;
  if(backupFile instanceof Error)throw Error('Full save export failed: '+await page.locator('#full-backup-status').textContent()+'; '+backupFile.message);
  const backupBytes=await readFile(await backupFile.path()),backup=JSON.parse(backupBytes);
  assert.equal(backup.format,'mega-arena-save');assert.equal(backup.saveEra,SAVE_ERA);assert.equal(backup.data.nuzlocke.run.id,locked.id);assert.deepEqual(backup.data.stats,JSON.parse(recorded));assert.deepEqual(backup.data.replays,replays);
  await page.locator('#full-backup-file').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{}')});
  await page.waitForFunction(()=>document.getElementById('full-backup-status').textContent.includes('Invalid backup'));
  assert.equal(await page.evaluate(()=>localStorage.getItem('mega.world-1.stats.v1')),recorded);
  const {saveEra:oldEra,...preResetBackup}=backup;
  await page.locator('#full-backup-file').setInputFiles({name:'pre-reset.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(preResetBackup))});
  await page.waitForFunction(()=>document.getElementById('full-backup-status').textContent.includes('not compatible'));
  assert.equal(await page.evaluate(()=>localStorage.getItem('mega.world-1.stats.v1')),recorded);
  await page.evaluate(()=>localStorage.setItem('mega.world-1.stats.v1',JSON.stringify({version:1,rows:{}})));
  await page.locator('#full-backup-file').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:backupBytes});
  await page.locator('#full-backup-review').waitFor({state:'visible'});
  page.once('dialog',d=>d.accept());
  await Promise.all([page.waitForEvent('framenavigated',{predicate:frame=>frame===page.mainFrame(),timeout:15000}),page.locator('#full-backup-restore').click()]);
  await page.locator('#challenge-region option[value="kanto"]').waitFor({state:'attached'});
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('mega.world-1.stats.v1')).rows&&Object.keys(JSON.parse(localStorage.getItem('mega.world-1.stats.v1')).rows).length>0);
  await navigate(page,'nuzlocke');
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.nuzlocke.v1')).run),backup.data.nuzlocke.run);
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.stats.v1'))),backup.data.stats);
  await navigate(page,'achievements');
  assert.equal(await page.locator('[data-achievement="trainers-1"]').getAttribute('data-earned'),'true');
  // Simulate a historical aggregate-only crest. It proves one clear but
  // contains no recoverable draft; one random Pokémon and Mega are claimable.
  // It also proves enough distinct trainer wins for Rising Challenger (two credits).
  // Isolate this reward fixture from random shiny discoveries in the earlier battles.
  await page.evaluate(()=>{const p=JSON.parse(localStorage.getItem('mega.world-1.nuzlocke.v1'));p.badges={...p.badges,jolteonmega:{kanto:{difficulty:'easy',flawless:false,clears:1}}};localStorage.setItem('mega.world-1.nuzlocke.v1',JSON.stringify(p));localStorage.removeItem('mega.world-1.shinies.v1');localStorage.removeItem('mega.world-1.feats.v1');});
  await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'teams');await page.locator('#collection-panel > summary').click();
  assert.match(await page.locator('#collection-pending').textContent(),/^2 Pokémon and 1 Mega unlocks available$/);
  assert.deepEqual(await page.locator('#collection-source option').evaluateAll(options=>options.map(o=>o.value).sort()),['achievement:trainers-1','legacy:jolteonmega:kanto']);
  await page.selectOption('#collection-source','legacy:jolteonmega:kanto');
  assert.equal(await page.locator('#collection-choice option').count(),1);
  assert.equal(await page.locator('#collection-choice').inputValue(),'random');
  const {displaySpecies}=await import('../src/protocol.js');
  async function claimAndReveal(kind){
   const before=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.collection.v1'))||null);
   await page.locator('#collection-claim').click();
   const dialog=page.locator('#unlock-reveal');await dialog.waitFor({state:'visible'});
   const after=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.collection.v1')));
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
  const firstClaim=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.collection.v1')));
  assert.equal(firstClaim.pokemon.length,37);assert.equal(firstClaim.megas.length,6);
  assert.equal(firstClaim.claimed['legacy:jolteonmega:kanto'].pokemon,1);
  assert.match(await page.locator('#collection-pending').textContent(),/^1 Pokémon and 1 Mega unlocks available$/);
  assert.equal(await page.locator('#collection-claim').isDisabled(),true);
  await page.selectOption('#collection-kind','megas');await claimAndReveal('megas');
  const secondClaim=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.collection.v1')));
  assert.equal(secondClaim.megas.length,7);assert.equal(secondClaim.pokemon.length,37);
  assert.equal(secondClaim.claimed['legacy:jolteonmega:kanto'].megas,1);
  assert.equal(new Set(secondClaim.pokemon).size,secondClaim.pokemon.length);
  assert.deepEqual(secondClaim.history.map(e=>e.kind),['pokemon','megas']);
  await navigate(page,'stats');assert.equal(await page.locator('#acquisition-list [data-acquisition]').count(),2);
  await page.selectOption('#acquisition-kind','megas');assert.equal(await page.locator('#acquisition-list [data-acquisition]').count(),1);assert.equal(await page.locator('#acquisition-list [data-acquisition]').getAttribute('data-acquisition'),'2');
  await page.selectOption('#acquisition-kind','all');await page.selectOption('#acquisition-order','newest');assert.equal(await page.locator('#acquisition-list [data-acquisition]').first().getAttribute('data-acquisition'),'2');
  await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'teams');await page.locator('#collection-panel > summary').click();
  assert.match(await page.locator('#collection-pending').textContent(),/^1 Pokémon and 0 Mega unlocks available$/);
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.collection.v1'))),secondClaim);
  await navigate(page,'achievements');
  assert.equal(await page.locator('[data-achievement="trainers-1"]').getByRole('button',{name:'Claim reward'}).count(),0);
  assert.doesNotMatch(await page.locator('[data-achievement="trainers-1"]').textContent(),/Completion record only/);
  assert.equal(await page.locator('[data-achievement="trainers-10"]').getByRole('button',{name:'Claim reward'}).count(),0);
  await navigate(page,'teams');
  await page.selectOption('#collection-source','achievement:trainers-1');await page.selectOption('#collection-kind','pokemon');await claimAndReveal('pokemon');
  const milestoneClaim=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.collection.v1')));
  assert.equal(milestoneClaim.claimed['achievement:trainers-1'].pokemon,1);assert.equal(milestoneClaim.claimed['achievement:trainers-10'],undefined);
  assert.match(await page.locator('#collection-pending').textContent(),/^No rewards to claim yet/);
  await page.reload({waitUntil:'domcontentloaded'});assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.collection.v1'))),milestoneClaim);
  // Factory is accessible without owning rentals, and a real forfeited
  // Frontier battle never changes Nuzlocke stats or consumes credits.
  const beforeFrontier=await page.evaluate(()=>localStorage.getItem('mega.world-1.stats.v1'));
  await navigate(page,'frontier');await page.selectOption('#frontier-facility','factory');await page.selectOption('#frontier-format',format);
  await page.locator('#frontier-start').click();assert.equal(await page.locator('#frontier-offers button').count(),3);
  await page.locator('#frontier-offers button').first().click();await page.locator('#frontier-next').waitFor({state:'visible'});
  const rental=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.frontier.v1')).run);
  assert.equal(rental.team.length,format==='singles'?3:4);
  await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'frontier');
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.frontier.v1')).run),rental);
  await page.locator('#frontier-next').click();await page.locator('#start').click();
  await page.waitForFunction(()=>/Choose (your lead|two leads)/.test(document.getElementById('prompt').textContent));
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.frontier.v1')).run.status),'battle');
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>/Choose (your lead|two leads)/.test(document.getElementById('prompt').textContent));
  await assertCurrentTab(page,'battle');assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.frontier.v1')).run.status),'battle');
  page.once('dialog',d=>d.accept());await page.locator('#stop').click();await assertCurrentTab(page,'frontier');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.frontier.v1')).run.status),'failed');
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.stats.v1')).rows),JSON.parse(beforeFrontier).rows);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.replays.v1')).replays[0].mode),'frontier');
  // Generate a legal post-victory fixture with the same engine transition as
  // a real win, then exercise exchange UI, reload, skip and collection isolation.
  const exchangeBuilds=format==='doubles'?doublesCatalog(Dex,exchangeDex,exchangeCatalog):exchangeCatalog;
  const opponent=frontierOpponentTeam(Dex,exchangeDex,exchangeBuilds,{facility:'factory',format,wins:6});
  const beforeExchange=await page.evaluate(()=>localStorage.getItem('mega.world-1.collection.v1'));
  const readyFixture={version:1,records:{},run:rental};
  const exchangeFixture=finishFrontier(enterFrontier(readyFixture),'win',undefined,opponent);
  await page.evaluate(p=>localStorage.setItem('mega.world-1.frontier.v1',JSON.stringify(p)),exchangeFixture);
  await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'frontier');
  assert.ok(await page.locator('#frontier-exchange').isVisible());assert.ok(await page.locator('#frontier-next').isHidden());
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.frontier.v1'))),exchangeFixture);
  const out=Number(await page.locator('#frontier-exchange-out').inputValue()),incoming=Number(await page.locator('#frontier-exchange-in').inputValue());
  assert.ok(await page.locator('#frontier-exchange-confirm').isEnabled());
  await page.locator('#frontier-exchange-confirm').click();
  const swapped=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.frontier.v1')));
  assert.equal(swapped.run.status,'ready');assert.equal(swapped.run.wins,1);assert.deepEqual(swapped.run.team[out],opponent[incoming]);assert.equal(swapped.run.exchange,undefined);
  assert.ok(await page.locator('#frontier-exchange').isHidden());assert.ok(await page.locator('#frontier-next').isVisible());
  const secondOffer=finishFrontier(enterFrontier(swapped),'win',undefined,opponent);
  await page.evaluate(p=>localStorage.setItem('mega.world-1.frontier.v1',JSON.stringify(p)),secondOffer);
  await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'frontier');
  await page.locator('#frontier-exchange-skip').click();
  const kept=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.frontier.v1')));
  assert.equal(kept.run.status,'ready');assert.equal(kept.run.wins,2);assert.deepEqual(kept.run.team,swapped.run.team);assert.equal(kept.run.exchange,undefined);
  assert.equal(await page.evaluate(()=>localStorage.getItem('mega.world-1.collection.v1')),beforeExchange);
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.stats.v1')).rows),JSON.parse(beforeFrontier).rows);
  // Advance a test-only rental fixture to each boss threshold. Preview,
  // actual battle and replay must identify the same fixed named opponent.
  for(const [wins,name,rank] of [[6,'Noland','Silver'],[13,'Thorton','Gold']]){
   await page.evaluate(({wins,rental})=>{const p=JSON.parse(localStorage.getItem('mega.world-1.frontier.v1'));p.run={...rental,wins,status:'ready'};if(wins===13)p.records['factory:'+rental.format]={best:7,silver:{date:new Date().toISOString(),team:rental.team.map(s=>s.species.toLowerCase().replace(/[^a-z0-9]/g,'')),mega:rental.mega}};localStorage.setItem('mega.world-1.frontier.v1',JSON.stringify(p));},{wins,rental});
   await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'frontier');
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
   page.once('dialog',d=>d.accept());await page.locator('#stop').click();await assertCurrentTab(page,'frontier');
   const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.replays.v1')).replays[0]);
   assert.equal(saved.mode,'frontier');assert.equal(saved.p2,name);
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.frontier.v1')).run.status),'failed');
   assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.stats.v1')).rows),JSON.parse(beforeFrontier).rows);
  }
  // Test the Dome bracket and named final using a valid owned-team fixture.
  // Use the starter collection to generate the same legal player-facing team.
  const {freshCollection,ownedCatalog}=await import('../src/collection.js');
  const {randomTeam}=await import('../src/builds.js');
  const dome=beginFrontier({version:1,run:null,records:{}},exchangeDex,exchangeBuilds,{facility:'dome',format,team:randomTeam(ownedCatalog(freshCollection(),exchangeBuilds),format==='singles'?3:4,()=>.4),rng:()=>.4});
  let domeFinal=dome;for(let i=0;i<7;i++)domeFinal=finishFrontier(enterFrontier(domeFinal),'win');
  await page.evaluate(p=>localStorage.setItem('mega.world-1.frontier.v1',JSON.stringify(p)),domeFinal);
  await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'frontier');
  assert.ok(await page.locator('#dome-bracket').isVisible());assert.match(await page.locator('#dome-bracket').textContent(),/Tournament 2 of 4/);assert.match(await page.locator('#dome-bracket').textContent(),/Dome Ace Tucker/);
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.frontier.v1'))),domeFinal);
  await page.locator('#frontier-next').click();await page.locator('#start').click();
  await page.waitForFunction(()=>/Choose (your lead|two leads)/.test(document.getElementById('prompt').textContent));
  assert.equal(await page.locator('#arena-message').textContent(),'Dome Ace Tucker wants to battle');assert.ok(await page.locator('#opponent-trainer-sprite').isVisible());
  page.once('dialog',d=>d.accept());await page.locator('#stop').click();await assertCurrentTab(page,'frontier');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.frontier.v1')).run.status),'failed');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.replays.v1')).replays[0].p2),'Tucker');
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.stats.v1')).rows),JSON.parse(beforeFrontier).rows);
  // Exercise a genuine Pike hazard in the production battle engine.
  const pike=beginFrontier({version:1,run:null,records:{}},exchangeDex,exchangeBuilds,{facility:'pike',format,team:dome.run.team,rng:()=>.47});
  let hazardDoor=pikeRoomChoices(pike.run).findIndex(r=>r.hazard),fixture=pike;
  for(let seed=1;hazardDoor<0&&seed<20;seed++){fixture={...pike,run:{...pike.run,pikeSeed:seed}};hazardDoor=pikeRoomChoices(fixture.run).findIndex(r=>r.hazard);}
  assert.ok(hazardDoor>=0);const hazard=pikeRoomChoices(fixture.run)[hazardDoor];
  await page.evaluate(p=>localStorage.setItem('mega.world-1.frontier.v1',JSON.stringify(p)),fixture);
  await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'frontier');
  assert.equal(await page.locator('#pike-rooms button').count(),3);assert.ok(await page.locator('#frontier-next').isHidden());
  await page.locator('#pike-rooms button').nth(hazardDoor).click();
  assert.match(await page.locator('#pike-rooms').textContent(),new RegExp(hazard.name));
  const opened=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.frontier.v1')));
  assert.equal(opened.run.pikeDoor,hazardDoor);
  await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'frontier');
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.frontier.v1'))),opened);
  await page.locator('#frontier-next').click();await page.locator('#start').click();
  try{await page.waitForFunction(()=>/Choose (your lead|two leads)/.test(document.getElementById('prompt').textContent));}
  catch(e){throw Error('Pike hazard setup failed: '+await page.locator('#status').textContent()+' | '+await page.locator('#log').textContent()+' | '+errors.join(' | '),{cause:e});}
  const hazardName={spikes:'Spikes',stealthrock:'Stealth Rock',toxicspikes:'Toxic Spikes'}[hazard.hazard];
  assert.ok((await page.locator('#effects-'+hazard.side).textContent()).includes(hazardName));
  const hazardGraphic=page.locator('#hazards-'+hazard.side+' svg[data-hazard="'+hazard.hazard+'"][data-layer="1"]');
  assert.equal(await hazardGraphic.count(),1);assert.ok(await hazardGraphic.isVisible());
  const bounds=await hazardGraphic.boundingBox();assert.ok(bounds.width>0&&bounds.height>0);
  assert.equal(await page.locator('#hazards-'+(hazard.side==='p1'?'p2':'p1')+' svg').count(),0);
  page.once('dialog',d=>d.accept());await page.locator('#stop').click();await assertCurrentTab(page,'frontier');
  assert.equal(await page.locator('.battlefield-hazards svg').count(),0);
  assert.ok(!(await page.locator('#effects-'+hazard.side).textContent()).includes(hazardName));
  const lucy={...pike,run:{...pike.run,status:'ready',wins:6},records:{['pike:'+format]:{best:6}}};
  await page.evaluate(p=>localStorage.setItem('mega.world-1.frontier.v1',JSON.stringify(p)),lucy);
  await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'frontier');
  assert.match(await page.locator('#pike-rooms').textContent(),/Pike Queen Lucy/);assert.ok(await page.locator('#frontier-next').isVisible());
  await page.locator('#frontier-next').click();await page.locator('#start').click();
  await page.waitForFunction(()=>/Choose (your lead|two leads)/.test(document.getElementById('prompt').textContent));
  assert.equal(await page.locator('#arena-message').textContent(),'Pike Queen Lucy wants to battle');assert.ok(await page.locator('#opponent-trainer-sprite').isVisible());
  page.once('dialog',d=>d.accept());await page.locator('#stop').click();await assertCurrentTab(page,'frontier');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.replays.v1')).replays[0].p2),'Lucy');
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.stats.v1')).rows),JSON.parse(beforeFrontier).rows);
  let pyramid=beginFrontier({version:1,run:null,records:{}},exchangeDex,exchangeBuilds,{facility:'pyramid',format,team:dome.run.team,rng:()=>.47});
  pyramid={...pyramid,run:{...pyramid.run,pyramid:{...pyramid.run.pyramid,hp:pyramid.run.team.map((_,i)=>i===0?0:50)}}};
  await page.evaluate(p=>localStorage.setItem('mega.world-1.frontier.v1',JSON.stringify(p)),pyramid);
  await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'frontier');
  assert.equal(await page.locator('#pyramid-explore [data-pyramid-tile]').count(),9);assert.ok(await page.locator('#frontier-next').isHidden());
  for(const tile of [1,2,5,8]){await page.locator('[data-pyramid-tile="'+tile+'"]').click();pyramid=movePyramid(pyramid,tile);}
  const explored=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.frontier.v1')));assert.deepEqual(explored,pyramid);
  assert.ok(await page.locator('#frontier-next').isVisible());assert.ok(await page.locator('#pyramid-explore').getByText('Healing supplies:',{exact:false}).isVisible());
  const supply=page.locator('#pyramid-explore .pyramid-health button').first();assert.ok(await supply.isEnabled());await supply.click();
  const healed=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.frontier.v1')));assert.equal(healed.run.pyramid.supplies,explored.run.pyramid.supplies-1);assert.equal(healed.run.pyramid.hp[0],50);
  await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'frontier');
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.frontier.v1'))),healed);
  await page.locator('#frontier-next').click();await page.locator('#start').click();
  await page.waitForFunction(()=>/Choose (your lead|two leads)/.test(document.getElementById('prompt').textContent));
  page.once('dialog',d=>d.accept());await page.locator('#stop').click();await assertCurrentTab(page,'frontier');
  const brandon={...healed,run:{...healed.run,wins:6},records:{['pyramid:'+format]:{best:6}}};
  await page.evaluate(p=>localStorage.setItem('mega.world-1.frontier.v1',JSON.stringify(p)),brandon);
  await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'frontier');
  assert.match(await page.locator('#frontier-status').textContent(),/Brandon/);
  await page.locator('#frontier-next').click();await page.locator('#start').click();
  await page.waitForFunction(()=>/Choose (your lead|two leads)/.test(document.getElementById('prompt').textContent));
  assert.equal(await page.locator('#arena-message').textContent(),'Pyramid King Brandon wants to battle');assert.ok(await page.locator('#opponent-trainer-sprite').isVisible());
  page.once('dialog',d=>d.accept());await page.locator('#stop').click();await assertCurrentTab(page,'frontier');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.replays.v1')).replays[0].p2),'Brandon');
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.stats.v1')).rows),JSON.parse(beforeFrontier).rows);
  let arena=beginFrontier({version:1,run:null,records:{}},exchangeDex,exchangeBuilds,{facility:'arena',format,team:dome.run.team});
  for(let i=0;i<6;i++)arena=finishFrontier(enterFrontier(arena),'win');
  await page.evaluate(p=>localStorage.setItem('mega.world-1.frontier.v1',JSON.stringify(p)),arena);
  await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'frontier');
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
  page.once('dialog',d=>d.accept());await page.locator('#stop').click();await assertCurrentTab(page,'frontier');
  assert.ok(await page.locator('#arena-judging').isHidden());
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.replays.v1')).replays[0].p2),'Greta');
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.stats.v1')).rows),JSON.parse(beforeFrontier).rows);
  let palace=beginFrontier({version:1,run:null,records:{}},exchangeDex,exchangeBuilds,{facility:'palace',format,team:dome.run.team});
  for(let i=0;i<6;i++)palace=finishFrontier(enterFrontier(palace),'win');
  await page.evaluate(p=>localStorage.setItem('mega.world-1.frontier.v1',JSON.stringify(p)),palace);
  await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'frontier');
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
  page.once('dialog',d=>d.accept());await page.locator('#stop').click();await assertCurrentTab(page,'frontier');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.replays.v1')).replays[0].p2),'Spenser');
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.stats.v1')).rows),JSON.parse(beforeFrontier).rows);
  let arcade=beginFrontier({version:1,run:null,records:{}},exchangeDex,exchangeBuilds,{facility:'arcade',format,team:dome.run.team,rng:()=>.47});
  for(let i=0;i<6;i++)arcade=finishFrontier(enterFrontier(spinArcade(arcade)),'win');
  await page.evaluate(p=>localStorage.setItem('mega.world-1.frontier.v1',JSON.stringify(p)),arcade);
  await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'frontier');
  assert.match(await page.locator('#frontier-status').textContent(),/Dahlia/);
  assert.equal(await page.locator('#arcade-roulette .arcade-tile').count(),12);assert.ok(await page.locator('#frontier-next').isHidden());
  await page.getByRole('button',{name:'Spin roulette',exact:true}).click();arcade=spinArcade(arcade);
  assert.equal(await page.locator('#arcade-roulette .arcade-selected').textContent(),arcadeEvent(arcade.run).name);
  await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'frontier');
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.frontier.v1'))),arcade);
  assert.equal(await page.getByRole('button',{name:'Spin roulette',exact:true}).count(),0);
  await page.locator('#frontier-next').click();await page.locator('#start').click();
  await page.waitForFunction(()=>/Choose (your lead|two leads)/.test(document.getElementById('prompt').textContent));
  assert.equal(await page.locator('#arena-message').textContent(),'Arcade Star Dahlia wants to battle');
  if(trainerSpriteData['frontier-dahlia']){assert.ok(await page.locator('#opponent-trainer-sprite').isVisible());assert.equal(await page.locator('#opponent-trainer-sprite').getAttribute('alt'),'Dahlia trainer sprite');assert.match(trainerSpriteData['frontier-dahlia'].src,/^data:image\/png;base64,/);}else{assert.ok(await page.locator('#opponent-trainer-sprite').isHidden());console.warn('Dahlia archive portrait unavailable; verified name-only fallback');}
  assert.ok(await page.locator('#arcade-modifier').isVisible());assert.ok((await page.locator('#arcade-modifier').textContent()).includes(arcadeEvent(arcade.run).name));
  page.once('dialog',d=>d.accept());await page.locator('#stop').click();await assertCurrentTab(page,'frontier');
  assert.ok(await page.locator('#arcade-modifier').isHidden());
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.replays.v1')).replays[0].p2),'Dahlia');
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.stats.v1')).rows),JSON.parse(beforeFrontier).rows);
  let castle=beginFrontier({version:1,run:null,records:{}},exchangeDex,exchangeBuilds,{facility:'castle',format,team:dome.run.team,rng:()=>.47});
  for(let i=0;i<6;i++)castle=finishFrontier(enterFrontier(castle),'win');
  castle={...castle,run:{...castle.run,castle:{...castle.run.castle,hp:castle.run.team.map((_,i)=>i===0?0:50),conditions:castle.run.team.map((_,i)=>i===1?{id:'par'}:null)}}};
  await page.evaluate(p=>localStorage.setItem('mega.world-1.frontier.v1',JSON.stringify(p)),castle);
  await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'frontier');
  assert.match(await page.locator('#frontier-status').textContent(),/Darach/);
  await page.getByRole('button',{name:'Revive to 50% · 10 CP',exact:true}).click();castle=castlePurchase(castle,'revive',0);
  await page.getByRole('button',{name:'Scout opponent · 4 CP',exact:true}).click();castle=castlePurchase(castle,'scout');
  assert.match(await page.locator('#castle-services').textContent(),/Scouted opponent: Darach/);assert.match(await page.locator('#castle-services').textContent(),/Paralysis/);
  await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'frontier');
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.frontier.v1'))),castle);
  await page.locator('#frontier-next').click();await page.locator('#start').click();
  await page.waitForFunction(()=>/Choose (your lead|two leads)/.test(document.getElementById('prompt').textContent));
  assert.equal(await page.locator('#arena-message').textContent(),'Castle Valet Darach wants to battle');
  assert.match(await page.locator('#party-p1').textContent(),/PAR/);
  if(trainerSpriteData['frontier-darach'])assert.ok(await page.locator('#opponent-trainer-sprite').isVisible());
  page.once('dialog',d=>d.accept());await page.locator('#stop').click();await assertCurrentTab(page,'frontier');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.replays.v1')).replays[0].p2),'Darach');
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.stats.v1')).rows),JSON.parse(beforeFrontier).rows);
  if(format==='singles'){
   let hall=beginFrontier({version:1,run:null,records:{}},exchangeDex,exchangeBuilds,{facility:'hall',format,team:[dome.run.team[0]],rng:()=>.47});
   await page.evaluate(p=>localStorage.setItem('mega.world-1.frontier.v1',JSON.stringify(p)),hall);
   await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'frontier');
   assert.equal(await page.locator('#battle-hall-types [data-hall-type]').count(),18);assert.ok(await page.locator('#frontier-format').isDisabled());assert.ok(await page.locator('#frontier-next').isHidden());
   await page.locator('#battle-hall-types [data-hall-type="Fire"]').click();hall=chooseHallType(hall,'Fire');
   assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.frontier.v1'))),hall);
   await page.locator('#frontier-next').click();await page.locator('#start').click();
   await page.waitForFunction(()=>document.getElementById('prompt').textContent==='Choose your lead');
   assert.equal(await page.locator('#actions button').count(),1);await page.locator('#actions button').first().click();
   await page.waitForFunction(()=>document.getElementById('prompt').textContent==='Choose your move');
   assert.equal(await page.locator('#party-p1 .party-member').count(),1);assert.equal(await page.locator('#party-p2 .party-member').count(),1);
   page.once('dialog',d=>d.accept());await page.locator('#stop').click();await assertCurrentTab(page,'frontier');
   for(let i=0;i<9;i++){if(hall.run.status==='halltype')hall=chooseHallType(hall,hallTypes.find(type=>!hall.run.hallCleared.includes(type)));hall=finishFrontier(enterFrontier(hall),'win');}
   await page.evaluate(p=>localStorage.setItem('mega.world-1.frontier.v1',JSON.stringify(p)),hall);
   await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'frontier');
   assert.match(await page.locator('#frontier-status').textContent(),/Argenta/);
   await page.locator('#frontier-next').click();await page.locator('#start').click();
   await page.waitForFunction(()=>document.getElementById('prompt').textContent==='Choose your lead');
   assert.equal(await page.locator('#arena-message').textContent(),'Hall Matron Argenta wants to battle');
   if(trainerSpriteData['frontier-argenta'])assert.ok(await page.locator('#opponent-trainer-sprite').isVisible());
   page.once('dialog',d=>d.accept());await page.locator('#stop').click();await assertCurrentTab(page,'frontier');
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.replays.v1')).replays[0].p2),'Argenta');
  }
  if(format==='doubles'){
   // A real one-survivor Pyramid match must offer only one lead and start 1v2.
   const solo={...healed,run:{...healed.run,pyramid:{...healed.run.pyramid,hp:healed.run.team.map((_,i)=>i===0?100:0),conditions:healed.run.team.map((_,i)=>i===0?{id:'brn'}:null)}}};
   await page.evaluate(p=>localStorage.setItem('mega.world-1.frontier.v1',JSON.stringify(p)),solo);
   await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'frontier');
   assert.ok(await page.locator('#frontier-next').isEnabled());await page.locator('#frontier-next').click();await page.locator('#start').click();
   await page.waitForFunction(()=>document.getElementById('prompt').textContent==='Choose your lead');
   assert.equal(await page.locator('#double-selection .double-options button').count(),1);
   await page.locator('#double-selection .double-options button').first().click();
   await page.waitForFunction(()=>document.getElementById('prompt').textContent==='Choose your move');
   assert.ok(await page.locator('#p1sprite').isVisible());assert.ok(await page.locator('#p1bsprite').isHidden());
   assert.ok(await page.locator('#p2sprite').isVisible());assert.ok(await page.locator('#p2bsprite').isVisible());
   assert.equal(await page.locator('#p1bhealth').textContent(),'Empty position');assert.match(await page.locator('#p1health').textContent(),/brn/i);
   page.once('dialog',d=>d.accept());await page.locator('#stop').click();await assertCurrentTab(page,'frontier');
   assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.stats.v1')).rows),JSON.parse(beforeFrontier).rows);
  }
  // Recover a saved permanent-fainting run, draft five replacements, and
  // verify the surviving slot, conditions, route and offers survive a reload.
  await page.evaluate(run=>{const p=JSON.parse(localStorage.getItem('mega.world-1.nuzlocke.v1'));p.run={...run,permanentFainting:true,faintedSlots:[1,2,3,4,5],conditions:[{id:'tox'},null,null,null,null,null],faints:5,stage:1,status:'ready'};localStorage.setItem('mega.world-1.nuzlocke.v1',JSON.stringify(p));},locked);
  await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'nuzlocke');
  assert.match(await page.locator('#challenge-faint-status').textContent(),/1\/6 available/);
  assert.ok(await page.locator('#challenge-next').isHidden());assert.ok(await page.locator('#challenge-draft').isVisible());
  assert.equal(await page.locator('#challenge-team .party-fainted').count(),5);assert.match(await page.locator('#challenge-team').textContent(),/Bad poison/);
  const refillBefore=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.nuzlocke.v1')).run);
  assert.equal(refillBefore.status,'refill');assert.equal(refillBefore.bannedFamilies.length,5);assert.ok(refillBefore.refillChoices.length>0);
  await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'nuzlocke');
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.nuzlocke.v1')).run.refillChoices),refillBefore.refillChoices);
  for(let i=0;i<6&&await page.locator('#challenge-draft').isVisible();i++)await page.locator('#challenge-choices .draft-card').first().getByRole('button',{name:'Choose',exact:true}).click();
  const refilled=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.nuzlocke.v1')).run);
  assert.equal(refilled.status,'ready');assert.equal(refilled.stage,1);assert.equal(refilled.team.length,6);assert.deepEqual(refilled.faintedSlots,[]);
  assert.deepEqual(refilled.bannedFamilies,refillBefore.bannedFamilies);assert.deepEqual(refilled.conditions,[{id:'tox'},null,null,null,null,null]);
  assert.equal(refilled.team[0].species,locked.team[0].species);assert.equal(await page.locator('#challenge-team .party-fainted').count(),0);
  assert.ok(await page.locator('#challenge-next').isVisible());
  const outage=/^https:\/\/(?:play\.pokemonshowdown\.com\/sprites\/gen5|raw\.githubusercontent\.com\/PokeAPI\/sprites\/)/i;
  const abortArtwork=route=>route.abort();
  await page.route(outage,abortArtwork);await page.route('**/pokeapi-sprites/**',abortArtwork);
  await page.locator('#challenge-next').click();await page.locator('#start').click();
  await page.waitForFunction(()=>/Choose (your lead|two leads)/.test(document.getElementById('prompt').textContent));
  if(format==='singles')await page.locator('#actions button').first().click();
  else{await page.locator('#double-selection .double-options button').first().click();await page.locator('#double-selection .double-options button').first().click();}
  await page.waitForFunction(()=>/Choose (your move|actions for both Pokémon)/.test(document.getElementById('prompt').textContent));
  const spriteIds=format==='singles'?['p1sprite','p2sprite']:['p1sprite','p1bsprite','p2sprite','p2bsprite'];
  await page.waitForFunction(ids=>ids.every(id=>{const img=document.getElementById(id);return !img.hidden&&img.complete&&img.naturalWidth>0;}),spriteIds);
  await page.unroute(outage,abortArtwork);await page.unroute('**/pokeapi-sprites/**',abortArtwork);
  page.once('dialog',d=>d.accept());await page.locator('#stop').click();await assertCurrentTab(page,'nuzlocke');
  // Separate Royale ladder, actual battle preview, forfeit, collection and reload.
  const starterBuilds=format==='doubles'?doublesCatalog(Dex,exchangeDex,exchangeCatalog):exchangeCatalog;
  const royaleTeam=Teams.export(['jolteonmega','blastoise','nidoking'].map(id=>starterBuilds.find(p=>p.id===id).set));
  let royale=freshRoyale();for(let i=0;i<5;i++)royale=finishRoyale(royale,royaleEncounter(royale,format),'win');
  await page.evaluate(({royale,format,royaleTeam})=>{localStorage.setItem('mega.world-1.royale.v1',JSON.stringify(royale));const lib=JSON.parse(localStorage.getItem('mega.world-1.teams.v1'))||{version:1,teams:[],selected:{singles:null,doubles:null},format};lib.teams.push({id:'royale-smoke',name:'Royale smoke',format,text:royaleTeam});localStorage.setItem('mega.world-1.teams.v1',JSON.stringify(lib));},{royale,format,royaleTeam});
  await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'royale');await page.locator('#royale-format').selectOption(format);
  assert.equal(await page.locator('#royale-ranks li').count(),26);assert.match(await page.locator('#royale-progress').textContent(),/5\/26 rank clears/);assert.match(await page.locator('#royale-opponent').textContent(),/6 Pokémon/);
  await page.locator('#royale-format').selectOption(format==='singles'?'doubles':'singles');assert.match(await page.locator('#royale-progress').textContent(),/0\/26 rank clears/);assert.match(await page.locator('#royale-opponent').textContent(),/6 Pokémon/);await page.locator('#royale-format').selectOption(format);
  await page.locator('#royale-team-source').selectOption('royale-smoke');await page.locator('#royale-next').click();await page.locator('#start').click();
  await page.waitForFunction(()=>['Choose your lead','Choose two leads'].includes(document.getElementById('prompt').textContent));
  assert.equal(await page.locator('#arena-message').textContent(),'Grade-Schooler Hugo wants to battle');
  page.once('dialog',d=>d.accept());await page.locator('#stop').click();
  await assertCurrentTab(page,'royale');assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.royale.v1'))),royale);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.replays.v1')).replays[0].mode),'royale');
  await page.locator('#royale-rewards').click();assert.ok(await page.locator('#collection-source option[value="royale:'+format+':V"]').count());
  for(let i=5;i<26;i++)royale=finishRoyale(royale,royaleEncounter(royale,format),'win');await page.evaluate(p=>localStorage.setItem('mega.world-1.royale.v1',JSON.stringify(p)),royale);await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'royale');await page.locator('#royale-format').selectOption(format);assert.match(await page.locator('#royale-progress').textContent(),/Infinite Royale/);
  // PWT: locked team, bracket, actual trainer preview, forfeit and isolated replay.
  const pwtTeam=Teams.export(['jolteonmega','blastoise','nidoking','arcanine'].slice(0,format==='doubles'?4:3).map(id=>starterBuilds.find(p=>p.id===id).set));
  await page.evaluate(({format,pwtTeam})=>{const lib=JSON.parse(localStorage.getItem('mega.world-1.teams.v1'));lib.teams.push({id:'pwt-smoke',name:'PWT smoke',format,text:pwtTeam});localStorage.setItem('mega.world-1.teams.v1',JSON.stringify(lib));},{format,pwtTeam});
  await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'pwt');await page.locator('#pwt-format').selectOption(format);
  assert.equal(await page.locator('#pwt-division option').count(),1);assert.equal(await page.locator('#pwt-division').inputValue(),'masters');
  await page.locator('#pwt-team-source').selectOption('pwt-smoke');await page.locator('#pwt-start').click();
  assert.match(await page.locator('#pwt-progress').textContent(),/Round 1\/3/);assert.equal(await page.locator('#pwt-bracket .panel').count(),3);
  await page.locator('#pwt-next').click();await page.locator('#start').click();await page.waitForFunction(()=>['Choose your lead','Choose two leads'].includes(document.getElementById('prompt').textContent));
  assert.match(await page.locator('#arena-message').textContent(),/wants to battle/);
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>/Choose (your lead|two leads)/.test(document.getElementById('prompt').textContent));
  await assertCurrentTab(page,'battle');assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.pwt.v1')).run.status),'battle');
  page.once('dialog',d=>d.accept());await page.locator('#stop').click();await assertCurrentTab(page,'pwt');assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.pwt.v1')).run.status),'failed');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.replays.v1')).replays[0].mode),'pwt');
  // Restricted drafts use the actual UI and stay separate from standard progress.
  await page.evaluate(()=>{const p=JSON.parse(localStorage.getItem('mega.world-1.nuzlocke.v1'));p.run=null;localStorage.setItem('mega.world-1.nuzlocke.v1',JSON.stringify(p));});
  await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'nuzlocke');
  await page.selectOption('#challenge-region','kanto');await page.selectOption('#challenge-format',format);
  // With only starter ownership, a generation with no compatible Mega stays locked.
  await page.selectOption('#challenge-league','generation');await page.selectOption('#challenge-league-value','9');
  assert.ok(await page.locator('#challenge-start').isDisabled());
  // Give the restricted Water league enough owned families, not temporary rentals.
  await page.evaluate(({pokemon,megas})=>{const c=JSON.parse(localStorage.getItem('mega.world-1.collection.v1'))||{version:1,claimed:{}};localStorage.setItem('mega.world-1.collection.v1',JSON.stringify({...c,pokemon,megas}));},{pokemon:exchangeCatalog.filter(p=>!p.mega).map(p=>p.id),megas:exchangeCatalog.filter(p=>p.mega).map(p=>p.id)});
  await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'nuzlocke');
  await page.selectOption('#challenge-region','kanto');await page.selectOption('#challenge-format',format);
  await page.selectOption('#challenge-league','monotype');await page.selectOption('#challenge-league-value','Water');
  assert.ok(await page.locator('#challenge-start').isEnabled());await page.locator('#challenge-start').click();
  for(let i=0;i<6;i++)await page.locator('#challenge-choices .draft-card').first().getByRole('button',{name:'Choose',exact:true}).click();
  const restricted=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.nuzlocke.v1')).run);
  assert.deepEqual(restricted.league,{kind:'monotype',value:'Water'});assert.ok(restricted.draftLoadout.team.every(s=>exchangeDex.species.get(s.species).types.includes('Water')));
  await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'nuzlocke');
  assert.equal(await page.locator('#challenge-league-value').inputValue(),'Water');assert.equal(await page.locator('#challenge-loadout .team-slot').count(),6);
  // Give the browser test a complete collection to test a restricted owned draft.
  await page.evaluate(({pokemon,megas})=>{const c=JSON.parse(localStorage.getItem('mega.world-1.collection.v1'))||{version:1,claimed:{}};localStorage.setItem('mega.world-1.collection.v1',JSON.stringify({...c,pokemon,megas}));},{pokemon:exchangeCatalog.filter(p=>!p.mega).map(p=>p.id),megas:exchangeCatalog.filter(p=>p.mega).map(p=>p.id)});
  await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'teams');
  await page.locator('#start-draft').evaluate(b=>{for(let p=b.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;});
  await page.selectOption('#draft-league','generation');await page.selectOption('#draft-league-value','1');
  await page.locator('#start-draft').click();
  for(let i=0;i<6;i++)await page.locator('#draft-options .draft-card').first().getByRole('button',{name:'Choose',exact:true}).click();
  assert.ok(await page.locator('#draft-mega option').count()>0);assert.equal(await page.locator('#draft-picked button').count(),6);
  // New daily objectives are fixed, categorized and survive browser reload.
  await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('mega.world-1.shinies.v1'))||{version:1,unlocked:{}};delete s.daily;localStorage.setItem('mega.world-1.shinies.v1',JSON.stringify(s));});
  await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'achievements');
  const selectedDaily=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.shinies.v1')).daily);
  assert.equal(selectedDaily.tasks.length,3);assert.deepEqual(await page.locator('#daily-tasks .achievement-card > small:first-child').allTextContents(),['Easy','Intermediate','Advanced']);
  await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'achievements');
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.shinies.v1')).daily),selectedDaily);
  // Daily credit claim is persisted with the shiny collection and restricted to owned forms.
  await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('mega.world-1.shinies.v1'))||{version:1,unlocked:{}};s.daily={day:new Date().toISOString().slice(0,10),counts:[0,0,0],credits:1};delete s.unlocked.jolteon;localStorage.setItem('mega.world-1.shinies.v1',JSON.stringify(s));});
  await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'achievements');
  assert.equal(await page.locator('#daily-tasks .achievement-card').count(),3);assert.match(await page.locator('#daily-credits').textContent(),/^1 shiny/);
  const beforeDailyClaim=await page.evaluate(()=>({shinies:JSON.parse(localStorage.getItem('mega.world-1.shinies.v1')),owned:JSON.parse(localStorage.getItem('mega.world-1.collection.v1')).pokemon}));
  assert.equal(await page.locator('#daily-shiny-choice').count(),0);
  await page.locator('#daily-claim').click();
  const dailySave=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.shinies.v1')));
  const newShinies=Object.keys(dailySave.unlocked).filter(k=>!Object.hasOwn(beforeDailyClaim.shinies.unlocked,k));
  assert.equal(dailySave.daily.credits,0);assert.equal(newShinies.length,1);assert.ok(beforeDailyClaim.owned.includes(newShinies[0]));assert.ok(exchangeCatalog.some(p=>!p.mega&&p.id===newShinies[0]));assert.equal(dailySave.unlocked[newShinies[0]],true);
  for(const [key,value] of Object.entries(beforeDailyClaim.shinies.unlocked))assert.deepEqual(dailySave.unlocked[key],value);
  const shinyDialog=page.locator('#unlock-reveal');await shinyDialog.waitFor({state:'visible'});
  const shinyLabel='Shiny '+displaySpecies(exchangeCatalog.find(p=>p.id===newShinies[0]).label);
  assert.equal(await page.locator('#unlock-reveal-title').textContent(),'Shiny unlocked!');
  assert.equal(await page.locator('#unlock-reveal-name').textContent(),shinyLabel);
  assert.equal(await page.locator('#unlock-reveal-art img').getAttribute('alt'),shinyLabel);
  assert.ok(await page.locator('#unlock-reveal-art img').isVisible());
  await page.locator('#unlock-reveal-close').click();await shinyDialog.waitFor({state:'hidden'});
  assert.ok(await page.locator('#daily-claim').isDisabled());
  await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'achievements');
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.shinies.v1'))),dailySave);
  // Multi Battle starts a native four-player encounter from an owned Doubles team.
  const multiBuilds=doublesCatalog(Dex,exchangeDex,exchangeCatalog),multiTeam=Teams.export(['jolteonmega','blastoise','nidoking'].map(k=>multiBuilds.find(p=>p.id===k).set));
  await page.evaluate(team=>{const lib=JSON.parse(localStorage.getItem('mega.world-1.teams.v1'));lib.teams.push({id:'multi-smoke',name:'Multi smoke',format:'doubles',text:team});localStorage.setItem('mega.world-1.teams.v1',JSON.stringify(lib));},multiTeam);
  await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'multi');
  await page.selectOption('#multi-team-source','multi-smoke');await page.locator('#multi-start').click();
  await page.locator('#multi-actions button').first().waitFor({state:'visible'});assert.match(await page.locator('#multi-status').textContent(),/Choose your lead/);
  await page.locator('#multi-actions button').first().click();await page.waitForFunction(()=>document.querySelector('#multi-status').textContent==='Choose your move or switch.');
  assert.equal(await page.locator('#multi-p1 progress,#multi-p2 progress,#multi-p3 progress,#multi-p4 progress').count(),4);
  assert.ok(await page.locator('#multi-actions input[type="checkbox"]').count());
  const beforeMultiResume=await page.locator('#multi-p1,#multi-p2,#multi-p3,#multi-p4').allTextContents();
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>document.querySelector('#multi-status').textContent==='Choose your move or switch.');
  await assertCurrentTab(page,'multi');assert.deepEqual(await page.locator('#multi-p1,#multi-p2,#multi-p3,#multi-p4').allTextContents(),beforeMultiResume);
  const attack=page.locator('#multi-actions .tactical-multi-move').first();if(await attack.count()){await attack.click();const target=page.locator('#multi-actions .tactical-target').first();if(await target.count())await target.click();}else await page.locator('#multi-actions button').first().click();
  await page.waitForFunction(()=>document.querySelector('#multi-actions button')||document.querySelector('#multi-stop').hidden);
  if(await page.locator('#multi-stop').isVisible()){page.once('dialog',d=>d.accept());await page.locator('#multi-stop').click();}
  await assertCurrentTab(page,'multi');
  const multiRecord=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.pwt.v1')).multi);
  assert.ok(multiRecord?.records,'Multi Battle did not record a result: '+await page.locator('#multi-status').textContent());
  assert.equal(Object.values(multiRecord.records).reduce((n,r)=>n+r.win+r.loss+r.draw+r.forfeit,0),1);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.replays.v1')).replays[0].mode),'multi');
  // Battle Royal shares the controls but not the alliances, score or records.
  await navigate(page,'battleroyal');
  assert.equal(await page.locator('#battleroyal #four-title').textContent(),'Battle Royal');assert.ok(await page.locator('#multi-partner-label').isHidden());
  await page.selectOption('#multi-team-source','multi-smoke');await page.locator('#multi-start').click();
  await page.locator('#multi-actions button').first().waitFor({state:'visible'});assert.match(await page.locator('#multi-status').textContent(),/Choose your lead/);
  await page.locator('#multi-actions button').first().click();await page.waitForFunction(()=>document.querySelector('#multi-status').textContent==='Choose your move or switch.');
  assert.equal(await page.locator('#royal-scores li').count(),4);
  assert.equal(await page.locator('#multi-p1 progress,#multi-p2 progress,#multi-p3 progress,#multi-p4 progress').count(),4);
  assert.equal((await page.locator('#multi-actions button').allTextContents()).some(s=>s.includes('(ally)')),false);
  const beforeRoyalResume=await page.locator('#royal-scores li').allTextContents();
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>document.querySelector('#multi-status').textContent==='Choose your move or switch.');
  await assertCurrentTab(page,'battleroyal');assert.deepEqual(await page.locator('#royal-scores li').allTextContents(),beforeRoyalResume);
  await page.locator('#multi-actions .tactical-multi-move').filter({hasText:'Choose target'}).first().click();
  await page.locator('#multi-actions .tactical-target').first().click();
  await page.waitForFunction(()=>document.querySelector('#multi-actions button')||document.querySelector('#multi-stop').hidden);
  if(await page.locator('#multi-stop').isVisible()){page.once('dialog',d=>d.accept());await page.locator('#multi-stop').click();}
  await assertCurrentTab(page,'battleroyal');
  const royalRecord=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.pwt.v1')).battleRoyal);
  assert.ok(royalRecord?.records,'Battle Royal did not record a result: '+await page.locator('#multi-status').textContent());
  assert.equal(Object.values(royalRecord.records).reduce((n,r)=>n+r.win+r.loss+r.draw+r.forfeit,0),1);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.replays.v1')).replays[0].mode),'battleroyal');
  await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'battleroyal');
  assert.equal(await page.locator('#multi-records li').count(),2);
  await navigate(page,'multi');assert.ok(await page.locator('#multi-partner-label').isVisible());
  // Legendary battles use the normal battle interface with a distinct save and replay.
   await navigate(page,'legendary');assert.equal(await page.locator('#legendary-boss option').count(),32);
    await page.selectOption('#legendary-boss','mewtwo');assert.ok(await page.locator('#legendary-start').isDisabled());assert.match(await page.locator('#legendary-detail').textContent(),/Normal or Hard/);
    await page.evaluate(()=>{const p=JSON.parse(localStorage.getItem('mega.world-1.nuzlocke.v1'));p.badges={...p.badges,jolteonmega:{...p.badges.jolteonmega,kanto:{difficulty:'normal',flawless:false,clears:1}}};localStorage.setItem('mega.world-1.nuzlocke.v1',JSON.stringify(p));});
   const legendaryTeam=Teams.export(['jolteonmega','blastoise','nidoking'].map(k=>exchangeCatalog.find(p=>p.id===k).set));
   await page.evaluate(team=>{const lib=JSON.parse(localStorage.getItem('mega.world-1.teams.v1'));lib.teams.push({id:'legendary-smoke',name:'Legendary smoke',format:'singles',text:team});localStorage.setItem('mega.world-1.teams.v1',JSON.stringify(lib));},legendaryTeam);
   await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'legendary');
   await page.selectOption('#legendary-team-source','legendary-smoke');await page.selectOption('#legendary-boss','mewtwo');await page.locator('#legendary-start').click();await page.locator('#start').click();
   await page.waitForFunction(()=>document.getElementById('prompt').textContent==='Choose your lead');
   await page.locator('#actions button').first().click();await page.waitForFunction(()=>document.getElementById('prompt').textContent==='Choose your move');
   page.once('dialog',d=>d.accept());await page.locator('#stop').click();
   await assertCurrentTab(page,'legendary');
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.pwt.v1')).legendary.records.mewtwo.forfeit),1);
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.replays.v1')).replays[0].mode),'legendary');
   await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'legendary');assert.match(await page.locator('#legendary-records').textContent(),/Mewtwo · 0 W.*1 forfeits/);
   assert.deepEqual(errors,[]);console.log('Browser regional, collection, Factory, Dome, Pike, Pyramid and lone-survivor Doubles tests passed:',format);
  await context.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}

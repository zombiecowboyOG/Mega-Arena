// Release gate: open a previous production build, then resume on the candidate at the same origin.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {Dex,Teams} from '@pkmn/sim';
import {makeMod} from '../src/roster.js';
import {buildCatalog,doublesCatalog} from '../src/builds.js';
import {freshProgress} from '../src/nuzlocke.js';
import {freshCollection} from '../src/collection.js';
import {trainers} from '../src/trainers.js';
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
const candidate=resolve('dist'),baseline=resolve(process.env.RELEASE_BASELINE_DIR||'dist');
const verifiedBaseline=baseline!==candidate&&await stat(resolve(baseline,'index.html')).then(x=>x.isFile(),()=>false);
const initial=verifiedBaseline?baseline:candidate;
console.log(verifiedBaseline?'Upgrade check using previous production build: '+baseline:'No prior artifact available; same-build restart check only.');
if(process.env.RELEASE_BASELINE_REQUIRED==='1')assert.ok(verifiedBaseline,'A previous production artifact is required for this release review');
let root=initial;
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const server=createServer(async(req,res)=>{try{
 const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 if(!path.startsWith('/Mega-Arena/'))throw Error('Outside deployment scope');
 let f=resolve(root,'.'+path.slice('/Mega-Arena'.length));if(f!==root&&!f.startsWith(root+sep))throw Error('Invalid path');
 if((await stat(f)).isDirectory())f=resolve(f,'index.html');
 res.setHeader('Content-Type',types[extname(f)]||'application/octet-stream');res.setHeader('Cache-Control','no-store');res.end(await readFile(f));
 }catch{res.statusCode=404;res.end('Not found');}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
const url='http://127.0.0.1:'+server.address().port+'/Mega-Arena/',key='mega.world-1.active-battle.v1';
const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex),builds=doublesCatalog(Dex,dex,catalog);
const team=Teams.export(['jolteonmega','blastoise','nidoking'].map(k=>builds.find(p=>p.id===k).set));
const unlocks=['brock','misty','surge'].filter(k=>trainers.some(t=>t.key===k));
assert.equal(unlocks.length,3);
const journal=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
const stableKeys=['teams.v1','collection.v1','nuzlocke.v1','shinies.v1','personal-presets.v1'];
const snapshot=page=>page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,JSON.parse(localStorage.getItem('mega.world-1.'+k))])),stableKeys);
const waitPrompt=(page,pattern)=>page.waitForFunction(re=>new RegExp(re).test(document.querySelector('#prompt').textContent),pattern);
async function newPage(context,errors){
 const page=await context.newPage();page.setDefaultTimeout(60000);page.setDefaultNavigationTimeout(90000);
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.goto(url,{waitUntil:'domcontentloaded'});await page.locator('#challenge-region option[value=kanto]').waitFor({state:'attached'});
 return page;
}
async function navigate(page,group,tab){
 if(!await page.locator('[data-tab='+tab+']').isVisible())await page.locator('[data-nav-group='+group+']').click();
 await page.locator('[data-tab='+tab+']').click();
}
async function setupFour(page){
 await page.evaluate(({team,unlocks,owned,progress})=>{
  const root='mega.world-1.';
  localStorage.setItem(root+'nuzlocke.v1',JSON.stringify({...progress,defeatedTrainers:unlocks}));
  const c=JSON.parse(localStorage.getItem(root+'collection.v1'))||owned;
  localStorage.setItem(root+'collection.v1',JSON.stringify({...c,pokemon:[...new Set([...(c.pokemon||[]),'jolteon','blastoise','nidoking'])],megas:[...new Set([...(c.megas||[]),'jolteonmega'])]}));
  const lib=JSON.parse(localStorage.getItem(root+'teams.v1'))||{version:1,teams:[]};
  lib.teams.push({id:'release-four',name:'Release four-trainer team',format:'doubles',text:team});localStorage.setItem(root+'teams.v1',JSON.stringify(lib));
 },{team,unlocks,owned:freshCollection(),progress:freshProgress()});
 await page.reload({waitUntil:'domcontentloaded'});await page.locator('#challenge-region option[value=kanto]').waitFor({state:'attached'});
}
async function saveTeam(page){
 await navigate(page,'collection','teams');
 await page.locator('#team-name').fill('Phase 8 saved team');
 await page.locator('#save').click();
 assert.equal(await page.locator('#team-editor-status').getAttribute('data-state'),'saved');
}
const four=mode=>mode==='multi'||mode==='battleroyal';
async function ready(page,mode){
 if(four(mode))await page.waitForFunction(()=>document.querySelector('#multi-status').textContent==='Choose your move or switch.');
 else if(mode==='singles')await waitPrompt(page,'Choose your move');
 else await page.locator('#double-selection .battle-move:not([disabled])').first().waitFor();
}
async function start(page,mode){
 if(four(mode)){
  await setupFour(page);await navigate(page,'play',mode);await page.locator('#multi-team-source').selectOption('release-four');
  await page.locator('#multi-start').click();await page.locator('#multi-actions .single-party-choice').first().click();
 }else{
  await navigate(page,'play','battle');await page.locator('#battle-format').selectOption(mode);await page.locator('#battle-speed').selectOption('fast');await page.locator('#start').click();
  if(mode==='singles'){await waitPrompt(page,'Choose your lead');await page.locator('#actions .single-party-choice').first().click();}
  else {await waitPrompt(page,'Choose two leads');await page.locator('#double-selection .single-party-choice').first().click();await page.locator('#double-selection .single-party-choice').first().click();}
 }
 await ready(page,mode);
}
async function continueBattle(page,mode,before){
 if(four(mode)){
  await page.locator('#multi-actions .tactical-multi-move').first().click();
  const targets=page.locator('#multi-actions .tactical-target');if(await targets.count())await targets.first().click();
 }else if(mode==='singles')await page.locator('#actions .battle-move:not([disabled])').first().click();
 else{
  const moves=page.locator('#double-selection .battle-move:not([disabled])'),targets=page.locator('#double-selection .tactical-target');
  await moves.first().click();if(await targets.count())await targets.first().click();
  if(await moves.count()){await moves.first().click();if(await targets.count())await targets.first().click();}
  await page.locator('#double-selection .tactical-confirm').click();
 }
 await page.waitForFunction(({key,n})=>JSON.parse(localStorage.getItem(key))?.commands.p1.length>n,{key,n:before.commands.p1.length});
 const after=await journal(page);assert.equal(after.id,before.id);assert.deepEqual(after.commands.p1.slice(0,before.commands.p1.length),before.commands.p1);
 await page.locator(four(mode)?'#multi-stop':'#stop').click();
 await page.waitForFunction(key=>localStorage.getItem(key)===null,key);
}
const modes=['singles','doubles','multi','battleroyal'];
const scenarios=process.env.RELEASE_MATRIX==='quick'?modes.map((mode,i)=>({mode,width:i%2?1440:390,height:i%2?900:844})):
 [[390,844],[1440,900]].flatMap(([width,height])=>modes.map(mode=>({mode,width,height})));
try{
 for(const {mode,width,height} of scenarios){
  root=initial;
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<1000,reducedMotion:'reduce'}),errors=[];
  let page=await newPage(context,errors);
  await saveTeam(page);await start(page,mode);
  const old=await journal(page);assert.ok(old?.commands.p1.length,'Player lead must already be recorded');
  const saves=await snapshot(page);assert.ok(saves['teams.v1'].teams.some(t=>t.name==='Phase 8 saved team'));
  const scoreBefore=mode==='battleroyal'?await page.locator('#royal-scores li').allTextContents():null;
  if(process.env.SHELL_SCREENSHOTS)await page.screenshot({path:process.env.SHELL_SCREENSHOTS+'/'+width+'x'+height+'-'+mode+'-before.png'});
  // Simulate closing the game before a release. Do not click any end-battle button.
  await page.close();root=candidate;page=await newPage(context,errors);await ready(page,mode);
  const restored=await journal(page);assert.ok(restored);
  assert.equal(restored.id,old.id);assert.deepEqual(restored.seed,old.seed);assert.deepEqual(restored.config,old.config);
  assert.deepEqual(restored.commands.p1,old.commands.p1);
  for(const side of ['p2','p3','p4'])assert.deepEqual(restored.commands[side].slice(0,old.commands[side].length),old.commands[side]);
  const next=await snapshot(page);
  for(const k of ['teams.v1','nuzlocke.v1','personal-presets.v1'])assert.deepEqual(next[k],saves[k],k+' changed during resume');
  if(saves['collection.v1']){
   for(const field of ['pokemon','megas'])assert.deepEqual(next['collection.v1'][field],saves['collection.v1'][field]);
   for(const seen of saves['collection.v1'].seen||[])assert.ok(next['collection.v1'].seen.includes(seen));
  }
  if(saves['shinies.v1'])for(const [k,v] of Object.entries(saves['shinies.v1'].unlocked))assert.equal(next['shinies.v1'].unlocked[k],v);
  if(scoreBefore)assert.deepEqual(await page.locator('#royal-scores li').allTextContents(),scoreBefore);
  assert.ok(await page.locator('body').evaluate((el,focus)=>el.classList.contains(focus),mode==='battleroyal'?'royal-focus':mode+'-focus'));
  assert.ok(await page.locator('#install-open').isHidden(),'Install control must not interrupt an active battle');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Horizontal overflow after upgrade');
  if(process.env.SHELL_SCREENSHOTS)await page.screenshot({path:process.env.SHELL_SCREENSHOTS+'/'+width+'x'+height+'-'+mode+'-after.png'});
  await continueBattle(page,mode,restored);
  await navigate(page,'collection','teams');assert.ok((await page.locator('#saved-team option').allTextContents()).some(x=>x.includes('Phase 8 saved team')));
  assert.deepEqual(errors,[]);await context.close();
  console.log('Release restart verified: '+mode+' at '+width+'x'+height);
 }
}finally{await browser.close();server.close();}

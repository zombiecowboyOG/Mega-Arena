// Verify Doubles and cooperative Multi presentation and simulator command continuity.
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
const root=resolve('dist'), types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml'};
const server=createServer(async(req,res)=>{try{let f=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(f!==root&&!f.startsWith(root+sep))throw Error('Invalid path');if((await stat(f)).isDirectory())f=resolve(f,'index.html');res.setHeader('Content-Type',types[extname(f)]||'application/octet-stream');res.end(await readFile(f));}catch{res.statusCode=404;res.end('Not found');}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
const url='http://127.0.0.1:'+server.address().port+'/',key='mega.world-1.active-battle.v1';
const sizes=[[320,568],[390,844],[430,932],[844,390],[768,1024],[1440,900]].filter(([w])=>!process.env.PHASE3_WIDTH||w===Number(process.env.PHASE3_WIDTH));
const journal=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
const waitPrompt=(page,pattern)=>page.waitForFunction(re=>new RegExp(re).test(document.querySelector('#prompt').textContent),pattern);

const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex),builds=doublesCatalog(Dex,dex,catalog);
const team=Teams.export(['jolteonmega','blastoise','nidoking'].map(k=>builds.find(p=>p.id===k).set));
const unlocks=['brock','misty','surge'].filter(k=>trainers.some(t=>t.key===k));
assert.equal(unlocks.length,3);
const shot=async(page,width,height,stage)=>{if(process.env.SHELL_SCREENSHOTS){await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:process.env.SHELL_SCREENSHOTS+'/'+width+'x'+height+'-'+stage+'.png',fullPage:true});}};
async function check(page,selector,focus){
 assert.ok(await page.locator('body').evaluate((e,c)=>e.classList.contains(c),focus));
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow');
 for(const b of await page.locator(selector).all()){const rect=await b.boundingBox();assert.ok(rect&&rect.width>=44&&rect.height>=44,'small target '+await b.textContent());}
}
async function setupMulti(page){
 await page.evaluate(({team,unlocks,owned,progress})=>{
  const root='mega.world-1.';
  localStorage.setItem(root+'nuzlocke.v1',JSON.stringify({...progress,defeatedTrainers:unlocks}));
  const c=JSON.parse(localStorage.getItem(root+'collection.v1'))||owned;
  localStorage.setItem(root+'collection.v1',JSON.stringify({...c,pokemon:[...new Set([...(c.pokemon||[]),'jolteon','blastoise','nidoking'])],megas:[...new Set([...(c.megas||[]),'jolteonmega'])]}));
  const lib=JSON.parse(localStorage.getItem(root+'teams.v1'))||{version:1,teams:[]};
  lib.teams.push({id:'phase3-multi',name:'Phase 3 test',format:'doubles',text:team});localStorage.setItem(root+'teams.v1',JSON.stringify(lib));
 },{team,unlocks,owned:freshCollection(),progress:freshProgress()});
 await page.reload({waitUntil:'domcontentloaded'});
}
async function navigate(page,key){
 if(!await page.locator('[data-tab='+key+']').isVisible())await page.locator('[data-nav-group=play]').click();
 await page.locator('[data-tab='+key+']').click();
}
try{
 for(const [width,height] of sizes){
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:width<1000});const page=await ctx.newPage(),errors=[];page.setDefaultNavigationTimeout(90000);page.setDefaultTimeout(60000);page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.locator('#challenge-region option[value=kanto]').waitFor({state:'attached'});
  await navigate(page,'battle');assert.equal(await page.locator('#battle').getAttribute('data-battle-view'),'setup');assert.ok(await page.locator('#battle-arena').isHidden());assert.ok(await page.locator('#start').isVisible());await shot(page,width,height,'setup');await page.locator('#battle-format').selectOption('doubles');await page.locator('#battle-speed').selectOption('fast');await page.locator('#start').click();await waitPrompt(page,'Choose two leads');assert.ok(await page.locator('#battle-arena').isVisible());
  await check(page,'#double-selection button:visible','doubles-focus');await shot(page,width,height,'doubles-lead');
  await page.locator('#double-selection .single-party-choice').first().click();
  assert.match(await page.locator('#double-selection').textContent(),/Selected:/);
  await page.locator('#double-selection .single-party-choice').first().click();
  await page.locator('#double-selection .battle-move').first().waitFor();
  await check(page,'#double-selection button:visible','doubles-focus');
  for(const k of ['p1','p1b','p2','p2b'])assert.ok(await page.locator('#'+k+'health .hp').isVisible());
  await shot(page,width,height,'doubles-move');
  const before=await journal(page);
  await page.locator('#double-selection .move-option .reference-button').first().click();assert.ok(await page.locator('#reference-dialog').isVisible());await page.locator('#reference-dialog').evaluate(d=>d.close());assert.deepEqual((await journal(page)).commands.p1,before.commands.p1);
  await page.locator('#double-selection .battle-move:not([disabled])').first().click();
  const target=page.locator('#double-selection .tactical-target').first();
  if(await target.count()){await shot(page,width,height,'doubles-target');await target.click();}
  if(await page.locator('#double-selection .battle-move:not([disabled])').count()){await page.locator('#double-selection .battle-move:not([disabled])').first().click();if(await target.count())await target.click();}
  await page.locator('#double-selection .tactical-confirm').waitFor();assert.deepEqual((await journal(page)).commands.p1,before.commands.p1);
  await shot(page,width,height,'doubles-confirm');
  await page.getByRole('button',{name:'Change last action'}).click();assert.ok(await page.locator('#double-selection .tactical-current').count());
  await page.locator('#double-selection .battle-move:not([disabled])').first().click();if(await target.count())await target.click();
  await page.locator('#double-selection .tactical-confirm').click();
  await page.waitForFunction(n=>JSON.parse(localStorage.getItem('mega.world-1.active-battle.v1'))?.commands.p1.length>n,before.commands.p1.length);
  if(width===390||width===1440){const j=await journal(page);await page.reload({waitUntil:'domcontentloaded'});await page.locator('#double-selection button').first().waitFor();assert.equal((await journal(page)).id,j.id);}
  await page.locator('#stop').click();assert.ok(await page.locator('#battle-arena').isHidden());assert.ok(await page.locator('#log').isVisible()||await page.locator('#log-details').isVisible());
  await setupMulti(page);await navigate(page,'multi');await page.locator('#multi-team-source').selectOption('phase3-multi');await page.locator('#multi-start').click();
  await page.locator('#multi-actions button').first().waitFor();assert.match(await page.locator('#multi-status').textContent(),/Choose your lead/);
  await check(page,'#multi-actions button:visible,#multi-stop:visible','multi-focus');
  await page.locator('#multi-actions button').first().click();await page.waitForFunction(()=>document.querySelector('#multi-status').textContent==='Choose your move or switch.');
  assert.equal(await page.locator('#multi .four-field progress').count(),4);assert.equal(await page.locator('#multi .four-field [data-side=ally]').count(),2);
  await check(page,'#multi-actions button:visible,#multi-stop:visible','multi-focus');await shot(page,width,height,'multi-move');
  const j=await journal(page);assert.ok(j);
  if(width===390||width===1440){await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>document.querySelector('#multi-status').textContent==='Choose your move or switch.');assert.equal((await journal(page)).id,j.id);}
  const attack=page.locator('#multi-actions .tactical-multi-move').first();
  await page.locator('#multi-actions .reference-button').first().click();assert.ok(await page.locator('#reference-dialog').isVisible());await page.locator('#reference-dialog').evaluate(d=>d.close());assert.deepEqual((await journal(page)).commands.p1,j.commands.p1);
  const useMega=width===390&&await page.locator('#multi-actions input').count()>0;if(useMega)await page.locator('#multi-actions input').check();
  await attack.click();const multiTarget=page.locator('#multi-actions .tactical-target').first();if(await multiTarget.count()){
   assert.deepEqual((await journal(page)).commands.p1,j.commands.p1);await shot(page,width,height,'multi-target');
   await page.locator('#multi-actions .tactical-back').click();assert.deepEqual((await journal(page)).commands.p1,j.commands.p1);
   await attack.click();await multiTarget.click();
  }
  await page.waitForFunction(n=>JSON.parse(localStorage.getItem('mega.world-1.active-battle.v1'))?.commands.p1.length>n,j.commands.p1.length);if(useMega)assert.match(String((await journal(page)).commands.p1[j.commands.p1.length]),/ mega[x-y]?$/);
  await page.locator('#multi-stop').click();assert.equal(await journal(page),null);
  assert.ok(!await page.locator('body').evaluate(e=>e.classList.contains('multi-focus')));
  if(width===390){await navigate(page,'battleroyal');await page.locator('#multi-team-source').selectOption('phase3-multi');await page.locator('#multi-start').click();await page.locator('#multi-actions button').first().waitFor();assert.ok(!await page.locator('body').evaluate(e=>e.classList.contains('multi-focus')||e.classList.contains('doubles-focus')));assert.ok(await page.locator('#royal-scoreboard').isVisible());await page.locator('#multi-stop').click();}
  assert.deepEqual(errors,[]);await ctx.close();console.log('Doubles and Multi verified: '+width+' × '+height);
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}

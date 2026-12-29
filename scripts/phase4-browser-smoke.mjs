// Verify Battle Royal visual presentation and existing simulator command continuity.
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
const sizes=[[320,568],[390,844],[430,932],[844,390],[768,1024],[1440,900]].filter(([w])=>!process.env.PHASE4_WIDTH||w===Number(process.env.PHASE4_WIDTH));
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
  lib.teams.push({id:'phase4-royal',name:'Phase 4 test',format:'doubles',text:team});localStorage.setItem(root+'teams.v1',JSON.stringify(lib));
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
  await navigate(page,'battleroyal');assert.ok(await page.locator('#multi-start').isDisabled());assert.ok(await page.locator('#four-arena').isHidden());
  await setupMulti(page);await navigate(page,'battleroyal');await page.selectOption('#multi-team-source','phase4-royal');
  assert.ok(await page.locator('#four-arena').isHidden());await shot(page,width,height,'royal-setup');
  await page.locator('#multi-start').click();await page.locator('#multi-actions button').first().waitFor();assert.match(await page.locator('#multi-status').textContent(),/Choose your lead/);
  await check(page,'#multi-actions button:visible,#multi-stop:visible','royal-focus');assert.equal(await page.locator('#battleroyal .four-field .royal-role').count(),4);
  assert.equal(await page.locator('#royal-scores li').count(),4);assert.equal(await page.locator('#royal-scores .royal-points').first().textContent(),'3 pts');
  await shot(page,width,height,'royal-lead');
  await page.locator('#multi-actions .single-party-choice').first().click();await page.waitForFunction(()=>document.querySelector('#multi-status').textContent==='Choose your move or switch.');
  assert.equal(await page.locator('#battleroyal .four-field progress').count(),4);assert.equal(await page.locator('#battleroyal .four-field [data-side=p1]').count(),1);
  assert.equal(await page.locator('#battleroyal .four-field .royal-role').filter({hasText:'Rival'}).count(),3);
  assert.equal(await page.locator('#multi-own-party li').count(),3);assert.equal(await page.locator('#royal-turn').textContent(),'Turn 1');
  await check(page,'#multi-actions button:visible,#multi-stop:visible','royal-focus');await shot(page,width,height,'royal-move');
  const j=await journal(page);assert.ok(j?.config.royal);
  const attack=page.locator('#multi-actions .tactical-multi-move').filter({hasText:'Choose target'}).first();
  await page.locator('#multi-actions .reference-button').first().click();assert.ok(await page.locator('#reference-dialog').isVisible());await page.locator('#reference-dialog').evaluate(d=>d.close());assert.deepEqual((await journal(page)).commands.p1,j.commands.p1);
  await attack.click();const targets=page.locator('#multi-actions .tactical-target');assert.ok(await targets.count()>0);
  assert.equal(await page.locator('#battleroyal .four-field [data-targetable=true]').count(),await targets.count());
  assert.deepEqual((await journal(page)).commands.p1,j.commands.p1);await check(page,'#multi-actions button:visible','royal-focus');await shot(page,width,height,'royal-target');
  await page.locator('#multi-actions .tactical-back').click();assert.equal(await page.locator('#battleroyal [data-targetable=true]').count(),0);assert.deepEqual((await journal(page)).commands.p1,j.commands.p1);
  if(width===390||width===1440){const scores=await page.locator('#royal-scores li').allTextContents();await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>document.querySelector('#multi-status').textContent==='Choose your move or switch.');assert.equal((await journal(page)).id,j.id);assert.deepEqual(await page.locator('#royal-scores li').allTextContents(),scores);}
  const useMega=width===390&&await page.locator('#multi-actions input').count()>0;if(useMega)await page.locator('#multi-actions input').check();
  await attack.click();await targets.first().click();
  await page.waitForFunction(n=>JSON.parse(localStorage.getItem('mega.world-1.active-battle.v1'))?.commands.p1.length>n,j.commands.p1.length);if(useMega)assert.match(String((await journal(page)).commands.p1[j.commands.p1.length]),/ mega[x-y]?$/);
  await page.waitForFunction(()=>document.querySelector('#multi-actions button')||document.querySelector('#multi-stop').hidden);
  if(width===1440){
   // Play the actual battle to a score-based conclusion, using only legal UI choices.
   for(let t=0;t<65&&await page.locator('#multi-stop').isVisible();t++){
    const moves=page.locator('#multi-actions .tactical-multi-move'),choices=page.locator('#multi-actions .single-party-choice');
    if(await moves.count()){const a=moves.filter({hasText:'Choose target'});await (await a.count()?a.first():moves.first()).click();if(await targets.count())await targets.first().click();}
    else if(await choices.count())await choices.first().click();
    await page.waitForFunction(()=>document.querySelector('#multi-actions button')||document.querySelector('#multi-stop').hidden);
   }
   assert.ok(await page.locator('#multi-stop').isHidden(),'Royal did not finish in 65 actions');
   assert.equal(await page.locator('#royal-standing-title').textContent(),'Final standings');assert.ok(await page.locator('#royal-scores [data-winner=true]').count()>=1);
   for(const li of await page.locator('#royal-scores li').all()){const text=await li.textContent(),m=text.match(/(\d+) pts(\d+) KO · (\d+)\/3 surviving/);assert.ok(m,text);assert.equal(Number(m[1]),Number(m[2])+Number(m[3]));}
   const own=await page.locator('#royal-scores li[data-side=p1]').textContent(),remaining=Number(own.match(/(\d+)\/3 surviving/)[1]);
   assert.equal(await page.locator('#multi-own-party li').count(),3);
   assert.equal(await page.locator('#multi-own-party li:not(.party-fainted)').count(),remaining);
   assert.equal(await page.locator('#multi-own-party .tactical-ready').count(),0);
   await shot(page,width,height,'royal-result');
  }else if(await page.locator('#multi-stop').isVisible())await page.locator('#multi-stop').click();
  assert.equal(await journal(page),null);assert.ok(!await page.locator('body').evaluate(e=>e.classList.contains('royal-focus')));
  const record=await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.pwt.v1')).battleRoyal);
  assert.equal(Object.values(record.records).reduce((n,r)=>n+r.win+r.loss+r.draw+r.forfeit,0),1);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.replays.v1')).replays[0].mode),'battleroyal');
  await navigate(page,'multi');assert.ok(await page.locator('#multi-partner-label').isVisible());assert.ok(await page.locator('#royal-scoreboard').isHidden());
  assert.deepEqual(errors,[]);await ctx.close();console.log('Battle Royal verified: '+width+' × '+height);
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}

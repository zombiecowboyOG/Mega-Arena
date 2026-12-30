// Phase 1 shell review: exercise the production build with disposable profiles.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
const root=resolve('dist'), types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml'};
const server=createServer(async(req,res)=>{
 try{let file=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(file!==root&&!file.startsWith(root+sep))throw Error('Invalid path');if((await stat(file)).isDirectory())file=resolve(file,'index.html');res.setHeader('Content-Type',types[extname(file)]||'application/octet-stream');res.end(await readFile(file));}catch{res.statusCode=404;res.end('Not found');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
const url='http://127.0.0.1:'+server.address().port+'/';
const viewports=[[320,568],[390,844],[430,932],[844,390],[768,1024],[1440,900]];
const group=(page,name)=>page.locator('[data-nav-group="'+name+'"]');
const tab=(page,name)=>page.locator('[data-tab="'+name+'"]');
async function layout(page,w,label){
 const sizes=await page.evaluate(()=>({viewport:innerWidth,document:document.documentElement.scrollWidth,nav:document.querySelector('.nav-groups').getBoundingClientRect().width}));
 assert.ok(sizes.document<=sizes.viewport+1,label+' exceeds viewport: '+JSON.stringify(sizes));
 assert.equal(sizes.viewport,w);
}
async function checkWorkspace(page,width,height){
 async function inspect(name){
  await layout(page,width,name);
  if(!process.env.SHELL_SCREENSHOTS||![390,1440].includes(width))return;
  await page.evaluate(()=>Promise.all(document.getAnimations().filter(a=>a.animationName==='polish-enter').map(a=>a.finished)));
  await page.screenshot({path:process.env.SHELL_SCREENSHOTS+'/'+width+'x'+height+'-'+name+'.png'});
 }
 // Hidden history and achievement cards should be deferred until first visit.
 for(const id of ['stats-summary','hall-summary','achievement-list']){
  assert.equal(await page.locator('#'+id+' > *').count(),0,id);
 }
 const routes={
  play:['battle','nuzlocke','frontier','royale','pwt','multi','battleroyal','legendary'],
  collection:['teams','dex'],
  progress:['stats','achievements','hall']
 };
 for(const [hub,keys] of Object.entries(routes)){
  await group(page,hub).click();
  await inspect(hub+'-menu');
  for(const key of keys){
   await tab(page,key).click();
   assert.ok(await page.locator('#'+key).isVisible(),key);
   assert.equal(await page.locator('.page:visible').count(),1);
   await inspect(key);
   if(key==='multi'||key==='battleroyal'){
    assert.ok(await page.locator('#multi-partner-label').isHidden());
    assert.ok(await page.locator('#multi-start').isDisabled());
    const lockedColor=await page.locator('#multi-start').evaluate(b=>getComputedStyle(b).backgroundColor);
    const activeColor=await page.locator('#start').evaluate(b=>getComputedStyle(b).backgroundColor);
    assert.notEqual(lockedColor,activeColor,'A locked start button must look different from a playable one');
    assert.ok(await page.locator('#four-unlock').isVisible());
    assert.match(await page.locator('#four-unlock-label').textContent(),/distinct trainers unlocked/);
   }
   if(key==='stats')assert.ok(await page.locator('#stats-summary > *').count());
   if(key==='hall')assert.ok(await page.locator('#hall-summary > *').count());
   if(key==='achievements'){
    assert.ok(await page.locator('#achievement-list > *').count());
    const tiers=await page.locator('#daily-tasks article').evaluateAll(cards=>cards.map(card=>
     card.querySelector('small').getBoundingClientRect().bottom<=card.querySelector('strong').getBoundingClientRect().top));
    assert.ok(tiers.length&&tiers.every(Boolean));
   }
   await page.locator('#hub-back').click();
  }
 }
 await group(page,'collection').click();
 await tab(page,'teams').click();
 await page.locator('#build-next').click();
 const selected=page.locator('#build-cards [aria-pressed=true]');
 assert.equal(await selected.getAttribute('data-build'),await page.locator('#build-choice').inputValue());
 await page.locator('#build-cards button').nth(1).press('Enter');
 assert.ok(await page.locator('#build-preview:focus').count());
 await inspect('preview');
 await page.locator('#build-return').click();
 assert.equal(await selected.evaluate(node=>node===document.activeElement),true);
 await page.locator('#build-search').fill('no-such-build');
 assert.equal(await page.locator('.build-card').count(),0);
 assert.ok(await page.locator('#build-add').isDisabled());
 await page.locator('#build-reset').click();
 assert.equal(await page.locator('.build-card').count(),12);
 await page.locator('#build-manage').click();
 assert.ok(await page.locator('#team-count:focus').count());
 await group(page,'progress').click();
 await tab(page,'hall').click();
 await page.locator('#collection-from-hall').click();
 assert.ok(await page.locator('#collection-panel[open] > summary:focus').count());
}
try{
 for(const [width,height] of viewports){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<=844});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('#challenge-region option[value=kanto]').waitFor({state:'attached'});
  assert.equal(await page.locator('body').getAttribute('data-shell-view'),'hub');
  assert.equal(await page.locator('#nav-play button:visible').count(),8);
  assert.ok(await page.locator('#battle').isHidden());
  await layout(page,width,'Play hub');
  await checkWorkspace(page,width,height);
  for(const name of ['play','collection','progress']){
   await group(page,name).click();
   assert.equal(await group(page,name).getAttribute('aria-pressed'),'true');
   const rect=await group(page,name).boundingBox();assert.ok(rect.width>=44&&rect.height>=44);
   await layout(page,width,name+' hub');
  }
  await tab(page,'stats').click();assert.ok(await page.locator('#stats').isVisible());
  await page.locator('#hub-back').click();assert.ok(await page.locator('#nav-progress').isVisible());
  await group(page,'collection').click();await tab(page,'dex').click();assert.ok(await page.locator('#dex').isVisible());
  await group(page,'play').click();await tab(page,'battleroyal').click();assert.ok(await page.locator('#battleroyal').isVisible());
  await group(page,'play').click();await tab(page,'battle').click();assert.ok(await page.locator('#battle').isVisible());
  await layout(page,width,'Practice setup');
  if(process.env.SHELL_SCREENSHOTS){await group(page,'play').click();await page.screenshot({path:process.env.SHELL_SCREENSHOTS+'/'+width+'x'+height+'-hub.png',fullPage:true});await tab(page,'battle').click();}
  if(width===390||width===1440){
   await page.locator('#battle-format').selectOption(width===390?'singles':'doubles');
   await page.locator('#start').click();
   await page.waitForFunction(()=>/Choose (your lead|two leads)/.test(document.getElementById('prompt').textContent));
   assert.ok(await page.locator('#game-nav').isHidden());assert.ok(await page.locator('body').evaluate(el=>el.classList.contains('battle-focus')));
   const journal=await page.evaluate(()=>localStorage.getItem('mega.world-1.active-battle.v1'));assert.ok(journal);
   await page.locator('#battle-hub').click();assert.ok(await page.locator('#hub-resume').isVisible());
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.active-battle.v1')).id),JSON.parse(journal).id);
   await page.locator('#hub-resume').click();assert.ok(await page.locator('#game-nav').isHidden());
   await page.reload({waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>/Choose (your lead|two leads)/.test(document.getElementById('prompt').textContent));
   assert.ok(await page.locator('#game-nav').isHidden());assert.ok(await page.locator('#battle').isVisible());
   const restored=await page.evaluate(()=>localStorage.getItem('mega.world-1.active-battle.v1'));
   assert.equal(JSON.parse(restored).id,JSON.parse(journal).id);
   page.once('dialog',d=>d.accept());await page.locator('#stop').click();
   assert.ok(await page.locator('.nav-groups').isVisible());assert.ok(await page.locator('#app-page-bar').isVisible());
   assert.equal(await page.evaluate(()=>localStorage.getItem('mega.world-1.active-battle.v1')),null);
  }
  assert.deepEqual(errors,[]);
  console.log('Shell verified: '+width+' × '+height);
  await context.close();
 }
} finally {await browser.close();await new Promise(r=>server.close(r));}

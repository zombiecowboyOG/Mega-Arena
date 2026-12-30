// Phase 5 collection workspace review: exercise the production build with disposable profiles.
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
const shot=async(page,w,h,name)=>{if(process.env.SHELL_SCREENSHOTS){await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:process.env.SHELL_SCREENSHOTS+'/'+w+'x'+h+'-'+name+'.png',fullPage:true});}};
try{
 for(const [width,height] of viewports){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<=844});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('#build-choice option[value=jolteonmega]').waitFor({state:'attached'});
  await group(page,'collection').click();await tab(page,'teams').click();
  await layout(page,width,'Teams workspace');
  assert.equal(await page.locator('#team-capacity span').count(),6);
  assert.equal(await page.locator('#team-capacity .filled').count(),6);
  for(const button of await page.locator('[data-team-jump]').all()){
   const target=await button.getAttribute('data-team-jump');await button.click();
   const rect=await button.boundingBox();assert.ok(rect.width>=44&&rect.height>=44);
   assert.equal(await page.evaluate(()=>document.activeElement.id),target);
  }
  await shot(page,width,height,'teams');
  if(width===390||width===1440){
   await page.locator('#team-name').fill('Phase 5 test team');
   assert.equal(await page.locator('#team-editor-status').getAttribute('data-state'),'dirty');
   await page.locator('#save').click();
   assert.equal(await page.locator('#team-editor-status').getAttribute('data-state'),'saved');
   await page.reload({waitUntil:'domcontentloaded'});
   await page.locator('#build-choice option[value=jolteonmega]').waitFor({state:'attached'});
   await group(page,'collection').click();await tab(page,'teams').click();
   assert.equal(await page.locator('#team-name').inputValue(),'Phase 5 test team');
   assert.equal(await page.locator('#team-capacity .filled').count(),6);
  }
  await group(page,'collection').click();await tab(page,'dex').click();
  await layout(page,width,'Pokédex workspace');await shot(page,width,height,'dex');
  await page.selectOption('#roster-filter','unseen');
  assert.ok(await page.locator('#roster .dex-card').count()>0);
  assert.equal(await page.locator('#roster .dex-card img,#roster .dex-card button').count(),0);
  assert.ok((await page.locator('#roster .dex-card h3').allTextContents()).every(x=>x==='Unknown'));
  await page.locator('#dex-clear-filters').click();
  assert.equal(await page.locator('#roster-filter').inputValue(),'discovered');
  // Owned Mega front art has one crisp, substantially larger sprite, not a composite.
  await page.locator('#roster-search').fill('Jolteon');await page.selectOption('#dex-form','mega');
  // Display names may use 'Jolteon-Mega'; the filtered list has exactly one owned form.
  const card=page.locator('#roster .dex-card');assert.equal(await card.count(),1);
  assert.equal(await card.locator('img').count(),1);
  const art=card.locator('img');await art.scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>{const i=document.querySelector('#roster .dex-card img');return i?.complete&&i.naturalWidth>0;});
  const sprite=await art.boundingBox();assert.ok(sprite.width>=128&&sprite.height>=128,JSON.stringify(sprite));
  assert.ok(['pixelated','crisp-edges'].includes(await art.evaluate(el=>getComputedStyle(el).imageRendering)));
  assert.equal(await art.evaluate(el=>getComputedStyle(el).scale),'none','Pokédex must not apply the battle-scale reduction');
  await shot(page,width,height,'mega-front-card');
  await card.getByRole('button',{name:'View entry'}).click();
  const entryArt=page.locator('#dex-entry .roster-heading img');assert.equal(await entryArt.count(),1);
  await page.waitForFunction(()=>{const i=document.querySelector('#dex-entry .roster-heading img');return i?.complete&&i.naturalWidth>0;});
  const enlarged=await entryArt.boundingBox();assert.ok(enlarged.width>=sprite.width);
  assert.equal(await entryArt.getAttribute('src'),await art.getAttribute('src'));
  assert.equal(await entryArt.evaluate(el=>getComputedStyle(el).scale),'none');
  await shot(page,width,height,'mega-front-entry');
  assert.ok(['pixelated','crisp-edges'].includes(await entryArt.evaluate(el=>getComputedStyle(el).imageRendering)));
  await page.locator('#dex-entry-close').click();
  // Compare an official Mega with the custom Mega in the same inspection view.
  await page.locator('#roster-search').fill('Blastoise');
  const official=page.locator('#roster .dex-card img');
  await official.waitFor({state:'visible'});
  await official.scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>{const i=document.querySelector('#roster .dex-card img');return i?.complete&&i.naturalWidth>0;});
  assert.ok(['pixelated','crisp-edges'].includes(await official.evaluate(el=>getComputedStyle(el).imageRendering)));
  assert.equal(await official.evaluate(el=>getComputedStyle(el).scale),'none');
  await shot(page,width,height,'official-mega-front-card');
  await page.locator('#roster-search').fill('Jolteon');
  await page.selectOption('#dex-form','normal');
  await page.locator('#roster .dex-card button').first().click();
  await page.locator('#dex-entry').waitFor({state:'visible'});
  const dialog=await page.locator('#dex-entry').boundingBox();assert.ok(dialog.width<=width+1);
  assert.match(await page.locator('#dex-entry-body').textContent(),/Abilities.*Volt Absorb/s);
  await shot(page,width,height,'dex-entry');
  await page.locator('#dex-entry-close').click();await page.locator('#dex-clear-filters').click();
  assert.equal(await page.locator('#dex-form').inputValue(),'all');
  assert.equal(await page.locator('#roster-search').inputValue(),'');
  await page.locator('#dex-rewards').click();
  assert.ok(await page.locator('#collection-panel').evaluate(el=>el.open));
  await page.locator('#collection-browse').click();assert.ok(await page.locator('#dex').isVisible());
  assert.deepEqual(errors,[]);await context.close();console.log('Phase 5 workspace passed '+width+'x'+height);
 }
}finally{await browser.close();server.close();}

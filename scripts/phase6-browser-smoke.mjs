// Phase 6 collection interaction and visual regression with disposable profiles.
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
  assert.equal(await page.locator('#build-cards .build-card').count(),12);
  await page.locator('#build-next').click();
  assert.match(await page.locator('#build-page').textContent(),/Page 2/);
  await page.locator('#build-search').fill('Jolteon');
  await page.selectOption('#build-filter','mega');
  const card=page.locator('#build-cards .build-card');assert.equal(await card.count(),1);
  await card.click();assert.equal(await card.getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('#build-choice').inputValue(),'jolteonmega');
  assert.equal(await page.locator('#build-preview img').count(),1);
  assert.equal(await page.locator('#build-preview img').evaluate(el=>getComputedStyle(el).scale),'1');
  await layout(page,width,'Build cards');
  await shot(page,width,height,'build-cards');
  // Existing 6-member team still has its members and supports set editing.
  assert.equal(await page.locator('#team-slots .team-slot:not(.empty-slot)').count(),6);
  await page.locator('#team-slots .team-slot').first().getByRole('button',{name:'Edit',exact:true}).click();
  const editor=page.locator('#set-editor');await editor.waitFor({state:'visible'});
  const rect=await editor.boundingBox();assert.ok(rect.width<=width+1);
  await editor.getByRole('button',{name:'Moves',exact:true}).click();
  await editor.getByLabel('Search Move 1',{exact:true}).fill('Thunder');
  assert.ok(await editor.getByLabel('Move 1',{exact:true}).locator('option').count()>0);
  await editor.getByLabel('Search Move 1',{exact:true}).fill('');
  await editor.getByRole('button',{name:'Stats',exact:true}).click();
  assert.ok(await editor.locator('.ev-budget-track').isVisible());
  const cap=await editor.locator('.ev-budget-track').evaluate(el=>({max:el.max,value:el.value}));assert.equal(cap.max,510);assert.ok(cap.value<=510);
  if(process.env.SHELL_SCREENSHOTS)await page.screenshot({path:process.env.SHELL_SCREENSHOTS+'/'+width+'x'+height+'-editor.png'});
  await page.locator('#set-editor-cancel').click();
  // Hidden select is only the legacy selection state; UI is actual interactive cards.
  await page.locator('#team-slots .team-slot').last().getByRole('button',{name:'Remove',exact:true}).click();
  await page.locator('#build-search').fill('Blastoise');await page.selectOption('#build-filter','normal');
  await page.locator('#build-cards .build-card').first().click();
  // Add the previously removed Dugtrio instead of duplicating a species.
  await page.locator('#build-search').fill('Dugtrio');
  await page.locator('#build-cards .build-card').first().click();await page.locator('#build-add').click();
  assert.equal(await page.locator('#team-capacity .filled').count(),6);
  await page.locator('#start-draft').click();
  assert.equal(await page.locator('#draft-options .draft-card').count(),3);
  await layout(page,width,'Active draft');
  await page.locator('#draft-options .draft-card').first().getByRole('button',{name:'Choose',exact:true}).click();
  assert.equal(await page.locator('#draft-picked .draft-pick-chip').count(),1);
  assert.equal(await page.locator('#draft-progress .done').count(),1);
  if(process.env.SHELL_SCREENSHOTS){await page.locator('#draft-heading').scrollIntoViewIfNeeded();await page.screenshot({path:process.env.SHELL_SCREENSHOTS+'/'+width+'x'+height+'-active-draft.png'});}
  await group(page,'collection').click();await tab(page,'dex').click();
  await page.locator('#roster-search').fill('Jolteon');await page.selectOption('#dex-form','mega');
  await page.locator('#roster .dex-card').getByRole('button',{name:'View entry'}).click();
  const entry=page.locator('#dex-entry'),art=entry.locator('.roster-heading img');
  assert.equal(await entry.locator('.shiny-toggle').count(),1);
  assert.equal(await art.count(),1);
  const before=await art.boundingBox();await entry.getByRole('button',{name:'Enlarge sprite'}).click();
  const after=await art.boundingBox();assert.ok(after.width>=before.width);
  assert.equal(await entry.getByRole('button',{name:'Reduce sprite'}).getAttribute('aria-pressed'),'true');
  if(process.env.SHELL_SCREENSHOTS)await page.screenshot({path:process.env.SHELL_SCREENSHOTS+'/'+width+'x'+height+'-dex-detail.png'});
  await page.locator('#dex-entry-close').click();
  await layout(page,width,'Dex');
  assert.deepEqual(errors,[]);await context.close();console.log('Phase 6 collections passed '+width+'x'+height);
 }
}finally{await browser.close();server.close();}

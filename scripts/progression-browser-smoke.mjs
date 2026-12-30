// Original Phase 5: progression-mode screens and reward presentation.
import assert from 'node:assert/strict';
import {freshRoyale,royaleEncounter,finishRoyale} from '../src/royale.js';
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
const seed=(()=>{let r=freshRoyale();for(let i=0;i<5;i++)r=finishRoyale(r,royaleEncounter(r,'singles'),'win');return r;})();
const pages=[['play','nuzlocke'],['play','frontier'],['play','royale'],['play','pwt'],['play','legendary'],['progress','achievements'],['progress','hall'],['progress','stats']];
const shot=async(page,w,h,key)=>{if(process.env.SHELL_SCREENSHOTS){await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:process.env.SHELL_SCREENSHOTS+'/'+w+'x'+h+'-'+key+'.png',fullPage:w===390||w===1440});}};
async function navigate(page,section,key){await group(page,section).click();await tab(page,key).click();assert.ok(await page.locator('#'+key).isVisible());}
async function meter(page,key){return page.locator('#'+key).evaluate(e=>({value:e.value,max:e.max}));}
try{
 for(const [width,height] of viewports){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<=844});
  await context.addInitScript(royale=>{if(!localStorage.getItem('progression-smoke-seeded')){localStorage.setItem('progression-smoke-seeded','1');localStorage.setItem('mega.world-1.royale.v1',JSON.stringify(royale));}},seed);
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('#legendary-boss option').first().waitFor({state:'attached'});
  const saved=await page.evaluate(()=>localStorage.getItem('mega.world-1.royale.v1'));assert.ok(saved);
  for(const [section,key] of pages){
   await navigate(page,section,key);await layout(page,width,key+' progression page');
   assert.ok(await page.locator('#'+key+'.progression-page').isVisible());
   await shot(page,width,height,key);
  }
  await navigate(page,'play','royale');await page.locator('#royale-format').selectOption('singles');
  assert.deepEqual(await meter(page,'royale-rank-meter'),{value:5,max:26});
  assert.equal(await page.locator('#royale-ranks [data-rank-state=cleared]').count(),5);
  assert.equal(await page.locator('#royale-ranks [data-rank-state=current]').count(),1);
  assert.equal(await page.locator('#royale-infinite-meter-group').isHidden(),true);
  await page.locator('#royale-format').selectOption('doubles');assert.deepEqual(await meter(page,'royale-rank-meter'),{value:0,max:26});
  await page.locator('#royale-rewards').click();assert.ok(await page.locator('#collection-panel').evaluate(e=>e.open));
  assert.ok(Number(await page.locator('#reward-wallet-pokemon').textContent())>=1);
  assert.ok(Number(await page.locator('#reward-wallet-megas').textContent())>=1);
  await shot(page,width,height,'reward-wallet');
  await navigate(page,'play','pwt');assert.equal((await meter(page,'pwt-unlock-meter')).max,7);assert.deepEqual(await meter(page,'pwt-round-meter'),{value:0,max:3});
  await navigate(page,'play','frontier');
  assert.equal((await meter(page,'frontier-symbol-meter')).value,0);assert.ok((await meter(page,'frontier-symbol-meter')).max>0);
  await page.locator('#frontier-facility').selectOption('hall');assert.equal(await page.locator('#frontier-format').inputValue(),'singles');
  await navigate(page,'play','legendary');await page.locator('#legendary-boss').selectOption('mewtwo');assert.ok(await page.locator('#legendary-start').isDisabled());
  const forms=await meter(page,'legendary-form-meter');assert.equal(forms.value,await page.locator('#legendary-forms [data-form-state=cleared]').count());assert.equal(forms.max,await page.locator('#legendary-forms li').count());
  await navigate(page,'progress','achievements');assert.equal(await page.locator('#daily-tasks progress[aria-label]').count(),3);
  await page.locator('#achievement-filter').selectOption('earned');assert.ok((await page.locator('#achievement-list [data-earned=false]').count())===0);
  await navigate(page,'play','nuzlocke');await page.locator('#challenge-rewards').click();assert.ok(await page.locator('#collection-panel').evaluate(e=>e.open));
  await page.reload({waitUntil:'domcontentloaded'});await page.locator('#legendary-boss option').first().waitFor({state:'attached'});
  assert.equal(await page.evaluate(()=>localStorage.getItem('mega.world-1.royale.v1')),saved,'Browsing and filtering must not change saved progression');
  assert.deepEqual(errors,[]);await context.close();console.log('Revised Phase 5 progression passed '+width+'x'+height);
 }
}finally{await browser.close();server.close();}

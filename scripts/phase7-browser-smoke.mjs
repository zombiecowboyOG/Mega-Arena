// Phase 7: actual build at its GitHub Pages subpath, with disposable profiles.
import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
const root=resolve('dist'), types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
let failNavigation=false;
const server=createServer(async(req,res)=>{
 try{const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);if(failNavigation&&path==='/Mega-Arena/'){res.destroy();return;}if(!path.startsWith('/Mega-Arena/'))throw Error('Outside app scope');let file=resolve(root,'.'+path.slice('/Mega-Arena'.length));if(file!==root&&!file.startsWith(root+sep))throw Error('Invalid path');if((await stat(file)).isDirectory())file=resolve(file,'index.html');res.setHeader('Content-Type',types[extname(file)]||'application/octet-stream');res.end(await readFile(file));}catch{res.statusCode=404;res.end('Not found');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
const url='http://127.0.0.1:'+server.address().port+'/Mega-Arena/';
const viewports=[[320,568],[390,844],[430,932],[844,390],[768,1024],[1440,900]];
const group=(page,name)=>page.locator('[data-nav-group="'+name+'"]');
const tab=(page,name)=>page.locator('[data-tab="'+name+'"]');
async function layout(page,w,label){
 const sizes=await page.evaluate(()=>({viewport:innerWidth,document:document.documentElement.scrollWidth,nav:document.querySelector('.nav-groups').getBoundingClientRect().width}));
 assert.ok(sizes.document<=sizes.viewport+1,label+' exceeds viewport: '+JSON.stringify(sizes));
 assert.equal(sizes.viewport,w);
}
async function checkHomeScreen(engine){
 // Desktop runners have zero hardware insets. Model a status bar and a landscape cutout.
 for(const [width,height,top,left,right] of [[390,844,59,0,0],[844,390,0,59,59]]){
  const context=await engine.newContext({viewport:{width,height},isMobile:true,hasTouch:true});
  try{
   await context.addInitScript(()=>Object.defineProperty(navigator,'standalone',{value:true}));
   const page=await context.newPage();
   await page.goto(url,{waitUntil:'domcontentloaded'});
   await page.locator('#challenge-region option[value=kanto]').waitFor({state:'attached'});
   assert.ok(await page.locator('#install-open').isHidden());
   const link=page.locator('.skip-link');
   await link.evaluate((el,insets)=>{
    for(const [edge,px] of Object.entries(insets))el.style.setProperty('--safe-'+edge,px+'px');
   },{top,left,right});
   const hidden=()=>link.evaluate(el=>{
    const style=getComputedStyle(el);
    return el.offsetWidth===1&&el.offsetHeight===1&&style.clipPath!=='none'&&style.pointerEvents==='none';
   });
   assert.ok(await hidden(),'Skip link must be fully clipped on launch');
   await link.focus();
   const box=await link.boundingBox();
   assert.ok(box.x>=left+6&&box.y>=top+6&&box.x+box.width<=width-right-6&&box.height>=44);
   if(process.env.SHELL_SCREENSHOTS)await page.screenshot({path:process.env.SHELL_SCREENSHOTS+'/'+engine.browserType().name()+'-'+width+'-skip-focus.png'});
   await link.tap({timeout:5000});
   assert.equal(await page.evaluate(()=>document.activeElement.id),'main-content');
   assert.ok(await hidden(),'Skip link must hide again after activation');
   console.log('Home Screen skip link passed',engine.browserType().name(),width,height);
  }finally{await context.close();}
 }
}
try{
 await checkHomeScreen(browser);
 if(process.env.CHECK_WEBKIT==='1'){
  const safariEngine=await webkit.launch();
  try{await checkHomeScreen(safariEngine);}finally{await safariEngine.close();}
 }
 for(const [width,height] of viewports){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<=844,reducedMotion:'reduce'});
  // Headless does not present actual operating-system install UI. Exercise
  // both manual help and a controlled, dismissed native-prompt event.
  await context.addInitScript(()=>window.addEventListener('beforeinstallprompt',e=>{if(e.isTrusted){e.preventDefault();e.stopImmediatePropagation();}},{capture:true}));
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('#challenge-region option[value=kanto]').waitFor({state:'attached'});
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  const manifest=await page.evaluate(async()=>{const link=document.querySelector('link[rel=manifest]');return (await fetch(link.href)).json()});
  assert.equal(manifest.display,'standalone');assert.equal(manifest.scope,'./');assert.equal(manifest.start_url,'./');
  for(const icon of manifest.icons){
   const result=await page.evaluate(async src=>{const img=new Image();img.src=new URL(src,document.querySelector('link[rel=manifest]').href);await img.decode();return [img.naturalWidth,img.naturalHeight]},icon.src);
   assert.deepEqual(result,icon.sizes.split('x').map(Number));
  }
  await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement.className),'skip-link');
  await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>document.activeElement.id),'main-content');
  assert.equal(await page.locator('#nav-play').evaluate(el=>getComputedStyle(el).animationName),'none');
  await layout(page,width,'Polished hub');
  const open=page.locator('#install-open');assert.ok(await open.isVisible());
  await open.click();const dialog=page.locator('#install-dialog');await dialog.waitFor({state:'visible'});
  const bounds=await dialog.boundingBox();assert.ok(bounds.width<=width&&bounds.height<=height);
  assert.match(await page.locator('#install-help').textContent(),/Install|Home Screen/i);
  assert.equal(await page.evaluate(()=>document.activeElement.id),'install-close');
  if(process.env.SHELL_SCREENSHOTS)await page.screenshot({path:process.env.SHELL_SCREENSHOTS+'/'+width+'x'+height+'-install.png'});
  await page.keyboard.press('Escape');assert.ok(await dialog.isHidden());assert.equal(await page.evaluate(()=>document.activeElement.id),'install-open');
  await page.evaluate(()=>{window.__installCalls=0;const event=new Event('beforeinstallprompt',{cancelable:true});event.prompt=async()=>{window.__installCalls++};event.userChoice=Promise.resolve({outcome:'dismissed'});window.dispatchEvent(event)});
  await open.click();await page.waitForFunction(()=>window.__installCalls===1);assert.ok(await dialog.isHidden());
  await page.evaluate(()=>window.dispatchEvent(new Event('appinstalled')));assert.ok(await open.isHidden());
  await group(page,'collection').click();await tab(page,'dex').click();await layout(page,width,'Pokédex');
  await page.locator('#dex-overview').evaluate(el=>el.firstElementChild.dataset.cacheProbe='keep');
  await page.locator('#roster-search').fill('Jolteon');
  assert.equal(await page.locator('#dex-overview > :first-child').getAttribute('data-cache-probe'),'keep','Search should reuse collection summary');
  await page.selectOption('#dex-form','mega');assert.equal(await page.locator('#roster .dex-card h3').count(),1);
  assert.equal(await page.locator('#roster .dex-card img').getAttribute('decoding'),'async');
  await page.locator('#dex-clear-filters').click();await page.selectOption('#roster-filter','unseen');
  assert.equal(await page.locator('#roster img,#roster button').count(),0);
  if(width===390){
   // A second online load populates only scope-owned hashed assets.
   const existing=await page.evaluate(()=>localStorage.getItem('mega.world-1.teams.v1'));
   await page.reload({waitUntil:'domcontentloaded'});
   await page.locator('#challenge-region option[value=kanto]').waitFor({state:'attached'});
   await page.waitForFunction(async()=>{const keys=await caches.keys();const name=keys.find(k=>k.startsWith('mega-arena-build:'));return name&&(await (await caches.open(name)).keys()).length>0});
   const cached=await page.evaluate(async()=>{const names=await caches.keys(),name=names.find(k=>k.startsWith('mega-arena-build:'));return (await (await caches.open(name)).keys()).map(r=>r.url)});
   assert.ok(cached.length<=8);assert.ok(cached.every(x=>x.startsWith(locationOrigin(url)+'/Mega-Arena/assets/')));
   assert.ok(existing,'A current save must exist before the network-failure test');failNavigation=true;await page.goto(url,{waitUntil:'domcontentloaded'});
   assert.match(await page.locator('h1').textContent(),/offline/i);
   failNavigation=false;await page.goto(url,{waitUntil:'domcontentloaded'});
   await page.locator('#challenge-region option[value=kanto]').waitFor({state:'attached'});
   assert.equal(await page.evaluate(()=>localStorage.getItem('mega.world-1.teams.v1')),existing);
  }
  assert.deepEqual(errors,[]);await context.close();console.log('Phase 7 polish passed '+width+'x'+height);
 }
}finally{await browser.close();server.close();}
function locationOrigin(url){return new URL(url).origin}

// Phase 7: actual build at its GitHub Pages subpath, with disposable profiles.
import assert from 'node:assert/strict';
import {firebaseConfig} from '../src/cloud-config.js';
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
async function exportBrowserSave(){
 const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true});
 try{
  await context.addInitScript(()=>{
   window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();e.stopImmediatePropagation();},{capture:true});
   localStorage.setItem('mega.world-1.nuzlocke.v1',JSON.stringify({version:1,run:null,hall:[],badges:{jolteonmega:{kanto:{difficulty:'easy',clears:1}}}}));
   localStorage.setItem('mega.world-1.feats.v1',JSON.stringify({version:1,earned:['feat-horn-to-horn']}));
   localStorage.setItem('mega.world-1.collection.v1',JSON.stringify({version:1,pokemon:['charizard'],megas:[],claimed:{},history:[]}));
  });
  const page=await context.newPage();
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('#challenge-region option[value=kanto]').waitFor({state:'attached'});
  await group(page,'progress').click();await tab(page,'achievements').click();
  const earned=await page.locator('#achievement-total').evaluate(el=>el.value);
  assert.ok(earned>=3);
  await page.locator('#install-open').click();
  await page.locator('#install-dialog [data-open-backup]').click();
  assert.ok(await page.locator('#full-backup-export').isVisible());
  const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#full-backup-export').click()]);
  const buffer=await readFile(await download.path());
  assert.ok(JSON.parse(buffer).data.collection.pokemon.includes('charizard'));
  return {earned,buffer};
 }finally{await context.close();}
}
async function checkTransfer(page,{earned,buffer}){
 // A separate profile with matching ownership but no Safari achievements or crests.
 await page.evaluate(()=>localStorage.setItem('mega.world-1.collection.v1',JSON.stringify({version:1,pokemon:['charizard'],megas:[],claimed:{},history:[]})));
 await page.reload({waitUntil:'domcontentloaded'});
 const ready=()=>page.locator('#challenge-region option[value=kanto]').waitFor({state:'attached'});
 await ready();
 await group(page,'progress').click();await tab(page,'achievements').click();
 assert.equal(await page.locator('#achievement-total').evaluate(el=>el.value),0);
 await page.locator('#app-transfer [data-open-backup]').click();
 const choose=async bytes=>{
  await page.locator('#full-backup-file').setInputFiles({name:'browser.json',mimeType:'application/json',buffer:bytes});
  await page.locator('#full-backup-review').waitFor({state:'visible'});
 };
 const other=JSON.parse(buffer);
 other.data.collection.pokemon=other.data.collection.pokemon.map(id=>id==='charizard'?'pikachu':id);
 await choose(Buffer.from(JSON.stringify(other)));
 assert.match(await page.locator('.save-loss').innerText(),/Owned Pokémon missing from backup: 1/);
 await page.locator('#full-backup-cancel').click();
 assert.ok(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.collection.v1')).pokemon.includes('charizard')));
 await choose(buffer);
 assert.equal(await page.locator('.save-loss').count(),0);
 const values=await page.locator('.save-comparison tr').evaluateAll(rows=>rows.map(row=>[...row.cells].map(c=>c.textContent)));
 assert.deepEqual(values[1],['Achievements','0',String(earned)]);
 assert.deepEqual(values[2],['Regional crests','0','1']);
 await layout(page,390,'Save comparison');
 if(process.env.SHELL_SCREENSHOTS){
  await page.locator('.save-comparison').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  await page.screenshot({path:process.env.SHELL_SCREENSHOTS+'/'+page.context().browser().browserType().name()+'-transfer.png'});
 }
 page.once('dialog',d=>d.accept());
 await Promise.all([page.waitForEvent('framenavigated',{predicate:f=>f===page.mainFrame()}),page.locator('#full-backup-restore').click()]);
 await ready();
 await group(page,'progress').click();await tab(page,'achievements').click();
 assert.equal(await page.locator('#achievement-total').evaluate(el=>el.value),earned);
 assert.equal(await page.locator('[data-achievement="clears-1"]').getAttribute('data-earned'),'true');
 await page.selectOption('#achievement-category','Battle Feats');
 assert.equal(await page.locator('[data-achievement="feat-horn-to-horn"]').getAttribute('data-earned'),'true');
 await group(page,'play').click();await tab(page,'nuzlocke').click();
 assert.equal(await page.locator('#challenge-badges .crest-kanto').count(),1);
 assert.ok(await page.evaluate(()=>JSON.parse(localStorage.getItem('mega.world-1.collection.v1')).pokemon.includes('charizard')));
 console.log('Separate Home Screen save transfer passed',earned,'achievements, 1 crest, same Pokémon');
}
async function checkHomeScreen(engine,source){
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
   if(width===390)await checkTransfer(page,source);
  }finally{await context.close();}
 }
}
try{
 const source=await exportBrowserSave();
 await checkHomeScreen(browser,source);
 if(process.env.CHECK_WEBKIT==='1'){
  const safariEngine=await webkit.launch();
  try{await checkHomeScreen(safariEngine,source);}finally{await safariEngine.close();}
 }
 for(const [width,height] of viewports){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<=844,reducedMotion:'reduce'});
  // Headless does not present actual operating-system install UI. Exercise
  // both manual help and a controlled, dismissed native-prompt event.
  await context.addInitScript(()=>window.addEventListener('beforeinstallprompt',e=>{if(e.isTrusted){e.preventDefault();e.stopImmediatePropagation();}},{capture:true}));
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('#challenge-region option[value=kanto]').waitFor({state:'attached'});
  if(!firebaseConfig)assert.ok(await page.locator('#cloud-save').isHidden(),'Unconfigured cloud saves must stay disabled');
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
   // The preview, large Pokédex display and battle renderer all use the same sprite path.
   await page.locator('#dex-clear-filters').click();
   await page.locator('#roster-search').fill('Butterfree');
   await page.selectOption('#dex-form','mega');
   await page.locator('#roster .dex-card').getByRole('button',{name:'View entry'}).click();
   const entry=page.locator('#dex-entry'),art=entry.locator('.roster-sprite');
   await page.waitForFunction(()=>document.querySelector('#dex-entry .roster-sprite')?.naturalWidth===1312);
   const source=await art.getAttribute('src');assert.equal(source,'./sprites/butterfree-mega.png');
   await entry.getByRole('button',{name:'Enlarge sprite'}).click();assert.equal(await art.getAttribute('src'),source);
   const pane=entry.locator('.dex-battle-preview');
   await pane.locator('summary').click();
   await page.waitForFunction(()=>[...document.querySelectorAll('#dex-entry .dex-battle-grid img')].length===2&&[...document.querySelectorAll('#dex-entry .dex-battle-grid img')].every(img=>img.naturalWidth===1312));
   const sources=()=>pane.locator('img').evaluateAll(imgs=>imgs.map(i=>i.getAttribute('src')));
   assert.deepEqual(await sources(),['./sprites/butterfree-mega.png','./sprites/butterfree-mega-back.png']);
   const saveBefore=await page.evaluate(()=>Object.entries(localStorage).sort());
   await pane.getByRole('button',{name:'Preview shiny'}).click();
   assert.deepEqual(await sources(),['./sprites/butterfree-mega-shiny.png','./sprites/butterfree-mega-back-shiny.png']);
   assert.deepEqual(await page.evaluate(()=>Object.entries(localStorage).sort()),saveBefore);
   await layout(page,width,'Battle sprite preview');
   await page.locator('#dex-entry-close').click();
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

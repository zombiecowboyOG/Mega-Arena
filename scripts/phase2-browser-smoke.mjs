// Verify active Singles presentation and command continuity in the built app.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
const root=resolve('dist'), types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml'};
const server=createServer(async(req,res)=>{try{let f=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(f!==root&&!f.startsWith(root+sep))throw Error('Invalid path');if((await stat(f)).isDirectory())f=resolve(f,'index.html');res.setHeader('Content-Type',types[extname(f)]||'application/octet-stream');res.end(await readFile(f));}catch{res.statusCode=404;res.end('Not found');}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
const url='http://127.0.0.1:'+server.address().port+'/',key='mega.world-1.active-battle.v1';
const sizes=[[320,568],[390,844],[430,932],[844,390],[768,1024],[1440,900]];
const journal=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
const waitPrompt=(page,pattern)=>page.waitForFunction(re=>new RegExp(re).test(document.querySelector('#prompt').textContent),pattern);
async function checkLayout(page,w){
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow at '+w);
 const arena=await page.locator('#battle-arena').boundingBox();assert.ok(arena.width>=w*(w>1000?.50:w>700&&await page.evaluate(()=>innerHeight<=520)?.45:.80));
 const nav=await page.locator('#game-nav').isHidden();assert.ok(nav);
 for(const b of await page.locator('#actions button:visible,#switches button:visible,#mega label:visible').all()){
  const rect=await b.boundingBox();assert.ok(rect.width>=44&&rect.height>=44,'small target '+await b.textContent());
 }
}
try{
 for(const [width,height] of sizes){
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:width<1000});const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.locator('#challenge-region option[value=kanto]').waitFor({state:'attached'});
  await page.locator('[data-tab=battle]').click();await page.locator('#battle-format').selectOption('singles');await page.locator('#battle-speed').selectOption('fast');await page.locator('#start').click();await waitPrompt(page,'Choose your lead');
  assert.ok(await page.locator('body').evaluate(e=>e.classList.contains('singles-focus')));assert.ok(await page.locator('#actions .single-party-choice').count()>0);await checkLayout(page,width);
  if(process.env.SHELL_SCREENSHOTS)await page.screenshot({path:process.env.SHELL_SCREENSHOTS+'/'+width+'x'+height+'-lead.png',fullPage:true});
  await page.locator('#actions .single-party-choice').first().click();await waitPrompt(page,'Choose your move');await checkLayout(page,width);
  for(const side of ['p1','p2']){assert.ok(await page.locator('#'+side+'sprite').isVisible());assert.ok(await page.locator('#'+side+'health .hp').isVisible());}
  assert.ok(await page.locator('#actions .battle-move').count()>0);assert.ok(await page.locator('#switches .single-party-choice').count()>0);
  const move=page.locator('#actions .battle-move:not([disabled])').first();assert.ok(await move.isEnabled());
  if(process.env.SHELL_SCREENSHOTS){await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:process.env.SHELL_SCREENSHOTS+'/'+width+'x'+height+'-moves.png',fullPage:true});}
  if(width===390||width===1440){
   const bench=await page.locator('#party-p1 .party-member:not(.party-active)').last().elementHandle();
   const before=await journal(page);await page.locator('#actions .move-option .reference-button').first().click();assert.ok(await page.locator('#reference-dialog').isVisible());await page.locator('#reference-dialog').evaluate(d=>d.close());
   assert.deepEqual((await journal(page)).commands.p1,before.commands.p1,'Info must not send a player action');
   const mega=page.locator('#mega input');const useMega=width===390&&await mega.count()>0;if(useMega)await mega.check();
   await move.click();await waitPrompt(page,'Choose your move|Choose a replacement');const after=await journal(page);assert.ok(after.commands.p1.length>before.commands.p1.length);if(useMega)assert.match(String(after.commands.p1[before.commands.p1.length]),/ mega[x-y]?$/);
   assert.ok(await bench.evaluate(node=>node.isConnected),'A move should preserve unchanged party rows');
   await page.locator('#battle-hub').click();assert.ok(await page.locator('#hub-resume').isVisible());assert.ok(!await page.locator('body').evaluate(e=>e.classList.contains('singles-focus')));await page.locator('#hub-resume').click();assert.ok(await page.locator('body').evaluate(e=>e.classList.contains('singles-focus')));
   await page.reload({waitUntil:'domcontentloaded'});await waitPrompt(page,'Choose your move|Choose a replacement');assert.equal((await journal(page)).id,after.id);await checkLayout(page,width);
   const sw=page.locator('#switches .single-party-choice:not([disabled])').first();if(await sw.count()){const n=(await journal(page)).commands.p1.length;await sw.click();await waitPrompt(page,'Choose your move|Choose a replacement');assert.ok((await journal(page)).commands.p1.length>n);}
  }
  page.once('dialog',d=>d.accept());await page.locator('#stop').click();assert.equal(await journal(page),null);assert.ok(!await page.locator('body').evaluate(e=>e.classList.contains('singles-focus')));
  assert.deepEqual(errors,[]);await ctx.close();console.log('Singles verified: '+width+' × '+height);
 }
 // Verify that Doubles is excluded from Phase 2 styling.
 const p=await browser.newPage({viewport:{width:390,height:844}});await p.goto(url,{waitUntil:'domcontentloaded'});await p.locator('#challenge-region option[value=kanto]').waitFor({state:'attached'});await p.locator('[data-tab=battle]').click();await p.locator('#battle-format').selectOption('doubles');await p.locator('#start').click();await waitPrompt(p,'Choose two leads');assert.ok(!await p.locator('body').evaluate(e=>e.classList.contains('singles-focus')));assert.ok(await p.locator('#battle-arena').evaluate(e=>e.classList.contains('is-doubles')));await p.close();console.log('Doubles styling isolation verified');
}finally{await browser.close();await new Promise(r=>server.close(r));}

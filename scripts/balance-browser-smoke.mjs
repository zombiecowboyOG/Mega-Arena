// Browser exercise with fake account/store, never a live Firebase connection.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile,readdir} from 'node:fs/promises';
const markup=await readFile('index.html','utf8');
const cssFiles=(await readdir('dist/assets')).filter(f=>f.endsWith('.css'));
const css=(await Promise.all(cssFiles.map(f=>readFile('dist/assets/'+f,'utf8')))).join('\n');
const allowed=new Set(['balance-panel.js','balance-core.js','expanded-records.js']);
const server=createServer(async(req,res)=>{
 try{
  const path=req.url.slice(1);
  if(path===''){
   res.setHeader('content-type','text/html');res.end('<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+css+'</style></head><body><main id="fixture"></main></body></html>');
  }else if(allowed.has(path)){
   res.setHeader('content-type','text/javascript');res.end((await readFile('src/'+path,'utf8')).replace("import './balance.css';",''));
  }else{res.statusCode=404;res.end();}
 }catch{res.statusCode=500;res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({headless:true});
try{
 for(const [width,height] of [[320,568],[390,844],[1440,900]]){
  const page=await browser.newPage({viewport:{width,height}});
  await page.goto('http://127.0.0.1:'+server.address().port+'/');
  await page.evaluate(async markup=>{
   const node=new DOMParser().parseFromString(markup,'text/html').getElementById('balance-panel');
   document.querySelector('#fixture').append(node);
   const {createBalancePanel}=await import('/balance-panel.js');
   const {contribution}=await import('/balance-core.js');
   const fixture=contribution({stats:{expanded:{battles:{a:{mode:'challenge',format:'singles',difficulty:'normal',wins:20,losses:10}},pokemon:{a:{mode:'challenge',format:'singles',difficulty:'normal',species:'charizardmegax',wins:20,losses:10,kos:35,fainted:10,megaUses:30}}}}});
   const user={uid:'test',emailVerified:true};
   let enabled=false;
   const api={access:async()=>({enabled,admin:true}),consent:async(_,value)=>{enabled=value;},report:async()=>({payloads:[fixture],capped:false})};
   const controller=createBalancePanel({getUser:()=>user,getApi:()=>api,check:async()=>{}});
   await controller.refreshAccess(user);
  },markup);
  await page.locator('#balance-report > summary').click();
  await page.locator('#balance-refresh').click();
  await page.getByText('Charizard Mega X',{exact:true}).waitFor();
  assert.ok((await page.locator('#balance-results').innerText()).includes('66.7%'));
  assert.ok((await page.locator('#balance-results').innerText()).includes('Small sample'));
  await page.locator('#balance-format').selectOption('doubles');
  await page.getByText('No matching Mega statistics yet.').waitFor();
  await page.locator('#balance-format').selectOption('singles');
  await page.locator('#balance-consent').click();
  await page.getByRole('button',{name:'Stop sharing and remove contribution'}).waitFor();
  await page.locator('#balance-consent').click();
  await page.getByRole('button',{name:'Share balance statistics'}).waitFor();
  const sizes=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));
  assert.ok(sizes.scroll<=sizes.width+1,JSON.stringify(sizes));
  await page.close();
 }
 console.log('Balance dashboard passed 320px, 390px and 1440px fixture layouts, filters and consent controls.');
}finally{await browser.close();await new Promise(r=>server.close(r));}

import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
import {parseSpriteCatalog} from '../src/sprite-lab-data.js';

const port=4197;
const url='http://127.0.0.1:'+port;
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port',String(port),'--strictPort'],{stdio:'inherit'});
let browser;
try {
 for(let attempt=0;attempt<80;attempt++){try{if((await fetch(url+'/sprite-lab.html')).ok)break;}catch{}if(attempt===79)throw new Error('Vite did not start');await new Promise(r=>setTimeout(r,250));}
 browser=await chromium.launch({headless:true});
 const page=await browser.newPage({viewport:{width:1280,height:950}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url+'/sprite-lab.html');
 await page.waitForFunction(()=>document.querySelector('#metrics').textContent.includes('Current normal/shiny'));
 const catalog=parseSpriteCatalog(readFileSync('src/protocol.js','utf8'));
 assert.equal(await page.locator('#custom option').count(),catalog.length);
 assert.ok(await page.locator('#benchmark option').count()>50);
 assert.equal(await page.locator('.sprite-tile').count(),12);
 assert.equal(await page.locator('.field img').first().evaluate(e=>getComputedStyle(e).imageRendering),'pixelated');
 assert.equal(await page.locator('.details').filter({hasText:'3,669 colors'}).count(),1);
 await page.selectOption('#filter','urgent');
 assert.equal(await page.locator('#custom option').count(),2);
 await page.selectOption('#custom','golem-mega');
 await page.waitForFunction(()=>document.querySelector('#metrics').textContent.includes('Current normal/shiny'));
 assert.equal(await page.locator('.details').filter({hasText:'2,739 colors'}).count(),1);
 await page.selectOption('#mode','108');
 assert.equal(await page.locator('.field img').first().evaluate(e=>getComputedStyle(e).width),'108px');
 await page.selectOption('#sampling','snap');
 await page.waitForFunction(()=>document.querySelector('.field img').style.width==='96px');
 assert.equal(await page.locator('.field img').first().evaluate(e=>getComputedStyle(e).scale),'1');
 assert.equal(await page.locator('.details').filter({hasText:'isolated interior colors'}).count()>0,true);
 await page.selectOption('#sampling','current');
 await page.waitForFunction(()=>getComputedStyle(document.querySelector('.field img')).width==='108px');
 await page.locator('#uploads input').first().setInputFiles('public/sprites/golem-mega.png');
 assert.equal(await page.locator('.sprite-tile').count(),16);
 await page.locator('#clear').click();
 assert.equal(await page.locator('.sprite-tile').count(),12);
 await page.selectOption('#filter','all');
 for(const stem of ['espeon-mega','carracosta-mega','butterfree-mega']){
  await page.selectOption('#custom',stem);
  const pilot=page.locator('.sprite-tile').filter({hasText:'Pilot front · approved'});
  await pilot.locator('.details').filter({hasText:stem==='butterfree-mega'?'37.7% isolated':stem==='espeon-mega'?'24.5% isolated':'16.1% isolated'}).waitFor();
  assert.equal(await pilot.locator('img').evaluate(e=>e.naturalWidth),96);
  const rear=page.locator('.sprite-tile').filter({hasText:'Pilot rear · approved'});
  await rear.locator('.details').filter({hasText:stem==='butterfree-mega'?'40.2% isolated':stem==='espeon-mega'?'22.2% isolated':'13.7% isolated'}).waitFor();
  assert.equal(await rear.locator('img').evaluate(e=>e.naturalWidth),96);
  const sf=page.locator('.sprite-tile').filter({hasText:'Pilot shiny front · pending approval'});
  const sr=page.locator('.sprite-tile').filter({hasText:'Pilot shiny rear · pending approval'});
  await sf.locator('.details').filter({hasText:stem==='espeon-mega'?'24.5% isolated':'16.1% isolated'}).waitFor();
  await sr.locator('.details').filter({hasText:stem==='espeon-mega'?'22.2% isolated':'13.7% isolated'}).waitFor();
  await page.waitForFunction(()=>document.querySelector('#metrics').textContent.includes('Candidate normal/shiny alpha differences: front 0, rear 0 pixels.'));
  assert.equal(await page.locator('.sprite-tile').count(),16);
 }
 await page.setViewportSize({width:390,height:844});
 assert.deepEqual(await page.evaluate(()=>({viewport:innerWidth,documentWidth:document.documentElement.scrollWidth})),{viewport:390,documentWidth:390});
 assert.deepEqual(errors,[]);
 console.log('Sprite Lab: catalog, benchmark choices, native metrics, queue, local candidate and mobile layout passed.');
} finally {await browser?.close();server.kill();}

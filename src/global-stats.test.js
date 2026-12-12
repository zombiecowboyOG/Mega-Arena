import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {createStatsReporter,CONSENT_KEY} from './global-stats.js';
import {handle,validBattle} from '../telemetry/worker.js';
const origin='https://zombiecowboyog.github.io',endpoint='https://mega-arena-stats.example.workers.dev',revision='a'.repeat(40);
const meta={mode:'practice',format:'singles',difficulty:'hard',facility:''};
function store(){const data=new Map();return {getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};}
function database(){
 const sql=new DatabaseSync(':memory:');sql.exec(readFileSync(new URL('../telemetry/schema.sql',import.meta.url),'utf8'));
 return {sql,prepare(query){return {bind(...values){return {async run(){return {meta:sql.prepare(query).run(...values)};},async first(){return sql.prepare(query).get(...values)||null;},async all(){return {results:sql.prepare(query).all(...values)};}};}};}};
}
const fresh=()=>({version:1,event:crypto.randomUUID(),installation:crypto.randomUUID(),revision,mega:'butterfreemega',category:'custom',...meta,outcome:'win',turns:12,activated:true,survived:true,kos:2,dealt:145.5,received:45});
const now=new Date('2026-12-12T10:00:00Z');
const request=(body,headers={})=>new Request(endpoint+'/api/battles',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...headers},body:JSON.stringify(body)});
const token='a-secure-test-token-not-for-production-123456';
test('no sharing by default; disabled builds make no calls; opt-out cancels unsent tickets',async()=>{
 const storage=store(),calls=[],fetcher=async(...args)=>{calls.push(args);return new Response('{}',{status:201});};
 const unavailable=createStatsReporter({endpoint:'',revision,storage,fetcher});
 assert.equal(unavailable.configured,false);assert.equal(unavailable.setConsent(true),false);assert.equal(unavailable.begin(),null);
 const r=createStatsReporter({endpoint,revision,storage,fetcher});
 assert.equal(r.enabled(),false);assert.equal(r.begin(),null);assert.equal(await r.report(null,{meta,outcome:'win'}),false);assert.equal(calls.length,0);
 assert.ok(r.setConsent(true));assert.ok(storage.getItem(CONSENT_KEY));const ticket=r.begin();
 assert.equal(await r.report(ticket,{meta,outcome:'error'}),false);
 assert.equal(await r.report(ticket,{mega:'butterfreemega',category:'custom',meta,outcome:'win',forms:{butterfreemega:{kos:2,dealt:145.5,received:45,fainted:0}},turns:12}),true);
 const body=JSON.parse(calls[0][1].body);assert.ok(validBattle(body));assert.equal(body.survived,true);assert.equal(body.dealt,145.5);
 assert.equal(await r.report(ticket,{meta,outcome:'win'}),false);const next=r.begin();assert.ok(r.setConsent(false));assert.equal(await r.report(next,{meta,outcome:'win'}),false);assert.equal(calls.length,1);
});
test('no-Mega and nonactivated records; network errors are harmless',async()=>{
 const calls=[],r=createStatsReporter({endpoint,revision,storage:store(),fetcher:async(_url,opts)=>{calls.push(JSON.parse(opts.body));throw Error('offline');}});
 r.setConsent(true);assert.equal(await r.report(r.begin(),{meta,outcome:'loss',mega:'charizardmegax',category:'official',forms:{}}),false);
 assert.equal(await r.report(r.begin(),{meta,outcome:'forfeit'}),false);assert.equal(calls.length,2);assert.ok(calls.every(validBattle));assert.ok(calls.every(x=>!x.activated&&!x.survived&&x.kos===0));
});
test('SQLite schema, CORS, private auth, strict payload, deduplication and revision isolation',async()=>{
 const DB=database(),env={DB,ADMIN_TOKEN:token,ALLOWED_ORIGIN:origin},x=fresh();
 try{
  assert.equal((await handle(request(x),{...env,ADMIN_TOKEN:undefined},now)).status,503);
  assert.equal((await handle(request(x,{Origin:'https://example.org'}),env,now)).status,403);
  assert.equal((await handle(request({...x,team:['Jolteon']}),env,now)).status,400);
  assert.equal((await handle(request({...x,activated:false}),env,now)).status,400);
  assert.equal((await handle(request(x),env,now)).status,201);
  assert.equal((await handle(request(x),env,now)).status,200);
  assert.equal((await handle(request({...x,event:crypto.randomUUID(),outcome:'loss'}),env,now)).status,201);
  assert.equal((await handle(request({...x,event:crypto.randomUUID(),revision:'b'.repeat(40)}),env,now)).status,201);
  const saved=DB.sql.prepare('SELECT * FROM battles').all();assert.equal(saved.length,3);assert.notEqual(saved[0].player,x.installation);
  const read=url=>handle(new Request(endpoint+url,{headers:{Authorization:'Bearer '+token}}),env,now);
  assert.equal((await handle(new Request(endpoint+'/api/stats'),env,now)).status,401);
  assert.equal((await handle(new Request(endpoint+'/api/stats',{headers:{Authorization:'Bearer wrong'}}),env,now)).status,401);
  const data=await (await read('/api/stats?revision='+revision+'&format=singles')).json();
  assert.equal(data.rows.length,1);assert.equal(data.rows[0].battles,2);assert.equal(data.rows[0].installations,1);assert.equal(data.rows[0].wins,1);assert.equal(data.rows[0].dealt,291);
  assert.equal((await (await read('/api/stats?revision='+revision+'&format=doubles')).json()).rows.length,0);
  assert.equal((await read('/api/stats?days=100')).status,400);
 }finally{DB.sql.close();}
});
test('daily installation limit; quota errors do not become successful submissions',async()=>{
 const DB=database(),env={DB,ADMIN_TOKEN:token,ALLOWED_ORIGIN:origin},x=fresh();
 try{
  for(let i=0;i<120;i++)assert.equal((await handle(request({...x,event:crypto.randomUUID()}),env,now)).status,201);
  assert.equal((await handle(request(x),env,now)).status,429);
  assert.equal((await handle(request(x),env,new Date('2026-12-13T00:00:00Z'))).status,201);
  assert.equal((await handle(request({...x,event:crypto.randomUUID()}),{...env,DB:{prepare(){throw Error('quota');}}},now)).status,503);
 }finally{DB.sql.close();}
});

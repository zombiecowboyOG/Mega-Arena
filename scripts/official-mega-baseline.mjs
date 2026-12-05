import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,existsSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
const ref=JSON.parse(readFileSync(new URL('../src/official-mega-reference.json',import.meta.url),'utf8'));
const command=process.argv[2];
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const write=(p,v)=>writeFileSync(p,JSON.stringify(v,null,2)+'\n');
if(command==='plan'){
 const {Dex}=await import('@pkmn/sim');
 const {officialMegas,makeMod,releasedMegas,id,deferredOfficialMegas}=await import('../src/roster.js');
 const {buildCatalog,doublesCatalog}=await import('../src/builds.js');
 const dex=Dex.mod('megaarena',makeMod(Dex)),s=buildCatalog(Dex,dex),d=doublesCatalog(Dex,dex,s);
 const release=releasedMegas(Dex,dex).filter(r=>r.official);
 const forms=officialMegas(Dex).map(x=>x.id).sort();
 assert.deepEqual(forms,ref.rows.filter(r=>!deferredOfficialMegas.has(r.id)).map(r=>r.id).sort());
 assert.deepEqual(forms,release.map(r=>id(r.name)).sort());
 for(const focus of forms)for(const catalog of [s,d])assert.ok(catalog.some(p=>p.mega&&p.id===focus),'Missing preset '+focus);
 const include=forms.flatMap(focus=>['singles','doubles'].map(format=>({focus,format})));
 assert.ok(include.length<=256,'Matrix capacity exceeded');
 const plan={forms,include,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 write('official-plan.json',plan);
 console.log('matrix='+JSON.stringify({include}));
 console.log('count='+forms.length);
}else if(command==='verify'){
 const focus=process.env.MEGA_LEAGUE_FOCUS,format=process.env.MEGA_LEAGUE_FORMAT;
 const expected=ref.rows.find(r=>r.id===focus);assert.ok(expected,'Missing official reference');
 const dir=process.env.MEGA_LEAGUE_OUTPUT_DIR;
 const panel=read(join(dir,focus+'-panel.json')),result=read(join(dir,focus+'-'+format+'.json'));
 assert.equal(result.focus,focus);assert.equal(result.format,format);assert.equal(result.games,100);assert.equal(result.errors.length,0);
 assert.equal(result.megaAbility,expected.ability);assert.deepEqual(result.megaStats,expected.stats);
 assert.equal(result.rolePerformance.samples,result.transformed);
 assert.equal(result.matchups.length,20);assert.ok(result.matchups.every(m=>m.games===5));
 assert.equal(result.focusTeamSets.length,10);assert.equal(result.opponentTeamSets.length,20);
 assert.equal(result.wins+result.losses+result.draws+result.limited,100);
 mkdirSync('out',{recursive:true});
 write(join('out',focus+'-'+format+'.json'),{version:2,benchmark:'official-baseline-v2',focus,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID,panel,results:[result]});
 console.log(JSON.stringify({focus,format,wins:result.wins,losses:result.losses,limited:result.limited,winRate:result.winRate,transformed:result.transformed,set:result.set}));
}else if(command==='assemble'){
 const plan=read('official-plan/official-plan.json'),out='reports/official-baseline-v2/'+plan.workflowRun;
 mkdirSync(out,{recursive:true});
 const missing=[],entries=[];let panel=null;
 const summarize=r=>({games:r.games,wins:r.wins,losses:r.losses,draws:r.draws,limited:r.limited,winRate:r.winRate,transformed:r.transformed,survived:r.survived,transformedCompleted:r.transformedCompleted,averageDamage:r.averageDamage,directKOs:r.rolePerformance.totals.directKOs,averageActiveTurns:r.rolePerformance.averages.activeTurns,averageHealing:r.rolePerformance.averages.healing,rolePerformance:r.rolePerformance,set:r.set});
 for(const focus of plan.forms){
  const expected=ref.rows.find(r=>r.id===focus),reports=[];
  for(const format of ['singles','doubles']){
   const path=join('official-results',focus+'-'+format+'.json');
   if(!existsSync(path)){missing.push({focus,format});continue;}
   const j=read(path);assert.equal(j.sourceCommit,plan.sourceCommit);assert.equal(j.workflowRun,plan.workflowRun);
   assert.equal(j.focus,focus);assert.equal(j.results[0].format,format);
   if(panel)assert.deepEqual(j.panel.panel,panel);else panel=j.panel.panel;
   reports.push(j);
  }
  if(!reports.length)continue;
  const results=reports.map(j=>j.results[0]);
  const s=results.find(r=>r.format==='singles'),d=results.find(r=>r.format==='doubles');
  if(s&&d)assert.deepEqual(reports[0].panel,reports[1].panel);
  write(join(out,focus+'.json'),{...reports[0],results});
  entries.push({id:focus,name:expected.name,kind:focus.endsWith('primal')?'Primal':'Mega',ability:expected.ability,stats:expected.stats,singles:s?summarize(s):null,doubles:d?summarize(d):null,combinedWinRate:s&&d&&s.winRate!==null&&d.winRate!==null?(s.winRate+d.winRate)/2:null});
 }
 const complete=missing.length===0;
 const ranked=entries.filter(e=>e.combinedWinRate!==null).sort((a,b)=>b.combinedWinRate-a.combinedWinRate||a.id.localeCompare(b.id));
 const formatRows=f=>entries.map(e=>e[f]).filter(Boolean);
 const avg=xs=>xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:null;
 const stats=f=>{const rs=formatRows(f),rates=rs.map(r=>r.winRate).filter(x=>x!==null).sort((a,b)=>a-b);const n=rates.length;return {forms:rs.length,games:rs.reduce((a,r)=>a+r.games,0),wins:rs.reduce((a,r)=>a+r.wins,0),losses:rs.reduce((a,r)=>a+r.losses,0),draws:rs.reduce((a,r)=>a+r.draws,0),limited:rs.reduce((a,r)=>a+r.limited,0),meanWinRate:avg(rates),medianWinRate:n?(rates[Math.floor((n-1)/2)]+rates[Math.floor(n/2)])/2:null,minWinRate:n?rates[0]:null,maxWinRate:n?rates[n-1]:null};};
 const summary={version:2,benchmark:'official-baseline-v2',sourceCommit:plan.sourceCommit,workflowRun:plan.workflowRun,complete,expectedForms:plan.forms.length,expectedBattles:plan.include.length*100,completedForms:ranked.length,completedBattles:entries.reduce((a,e)=>a+(e.singles?.games||0)+(e.doubles?.games||0),0),panel,missing,singles:stats('singles'),doubles:stats('doubles'),combinedMeanWinRate:avg(ranked.map(e=>e.combinedWinRate)),entries:[...ranked,...entries.filter(e=>e.combinedWinRate===null)]};
 write(join(out,'summary.json'),summary);
 write('reports/official-baseline-v2/latest-summary.json',summary);
 const csv=['id,name,kind,ability,singles_win_rate,doubles_win_rate,combined_win_rate,singles_games,doubles_games,singles_limited,doubles_limited',...summary.entries.map(e=>[e.id,e.name,e.kind,e.ability,e.singles?.winRate,e.doubles?.winRate,e.combinedWinRate,e.singles?.games,e.doubles?.games,e.singles?.limited,e.doubles?.limited].map(x=>x==null?'':JSON.stringify(x)).join(','))].join('\n')+'\n';
 writeFileSync(join(out,'leaderboard.csv'),csv);
 console.log(JSON.stringify({complete,expectedForms:summary.expectedForms,completedForms:summary.completedForms,completedBattles:summary.completedBattles,singles:summary.singles,doubles:summary.doubles,combinedMeanWinRate:summary.combinedMeanWinRate,missing}));
}else throw Error('Unknown command '+command);

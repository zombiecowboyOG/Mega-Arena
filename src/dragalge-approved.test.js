import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {complementaryTeam} from './team-modes.js';
import {chooseLeads} from './arena-ai.js';
import {validateTeam} from './validation.js';
import {cresseliaSet} from './poliwrath-room.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
test('Approved Dragalge retains Singles and uses exact Trick Room Doubles build',()=>{
 const s=buildCatalog(Dex,dex),d=doublesCatalog(Dex,dex,s);
 const a=s.find(p=>p.id==='dragalgemega'),b=d.find(p=>p.id==='dragalgemega');
 assert.deepEqual(a.set.moves,['Draco Meteor','Focus Blast','Sludge Wave','Toxic']);
 assert.deepEqual(b.set.moves,['Dragon Pulse','Sludge Bomb','Flip Turn','Protect']);
 assert.equal(b.set.nature,'Quiet');assert.equal(b.set.ivs.spe,0);
 assert.deepEqual(b.set.evs,{hp:252,spa:252,spd:4});
 assert.equal(b.set.ability,'Adaptability');assert.equal(b.megaAbility,'Regenerator');
 assert.deepEqual(dex.species.get('Dragalge-Mega').baseStats,{hp:65,atk:85,def:105,spa:132,spd:163,spe:44});
 for(const p of [a,b])assert.deepEqual(validateTeam(Dex,dex,[p.set]),[]);
 for(const roll of [.1,.5,.9]){
  const team=complementaryTeam(dex,d,'dragalgemega',6,()=>roll,'doubles');
  assert.deepEqual(validateTeam(Dex,dex,team),[]);assert.deepEqual(team[1],cresseliaSet());
  const party=team.map(p=>({...p,details:p.species+', L100',ident:'p1: '+p.species,condition:'100/100',hp:100,maxhp:100}));
  for(const difficulty of ['normal','hard'])assert.deepEqual(chooseLeads(dex,party,['Golem','Salamence','Pidgeot'],{doubles:true,difficulty}),[1,2]);
 }
});

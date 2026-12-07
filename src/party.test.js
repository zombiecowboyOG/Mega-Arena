import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createPartyTracker} from './party.js';
const dex={items:{get:()=>({megaStone:'Jolteon-Mega'})}};
test('party tracker hides opponents until revealed, remembers HP, tracks Mega and fainting',()=>{
 const t=createPartyTracker(dex,[{species:'Jolteon'},{species:'Blastoise'}],[{species:'Charizard'},{species:'Golem'}]);
 assert.deepEqual(t.state.p2.map(x=>x.species),[null,null]);
 assert.equal(t.state.p1[0].species,'Jolteon');
 t.event('|switch|p2a: Charizard|Charizard, L100|100/100');
 t.event('|-damage|p2a: Charizard|45/100');
 t.event('|switch|p2a: Golem|Golem, L100|100/100');
 assert.equal(t.state.p2[0].hp,45);
 assert.equal(t.state.p2[0].active,false);
 t.event('|-status|p2a: Golem|brn');
 t.event('|faint|p2a: Golem');
 assert.equal(t.state.p2[1].status,'fnt');
 t.event('|switch|p2a: Charizard|Charizard, L100|45/100');
 assert.equal(t.state.p2[0].active,true);
 t.event('|switch|p1a: Jolteon|Jolteon, L100|271/271');
 t.event('|detailschange|p1a: Jolteon|Jolteon-Mega, L100');
 assert.equal(t.state.p1[0].species,'Jolteon-Mega');
 t.event('|-damage|p1a: Jolteon|200/271');
 assert.equal(t.state.p1[0].hp,200);
});
test('spectator mode does not leak unrevealed team identities',()=>{
 const t=createPartyTracker(dex,[{species:'Jolteon'}],[{species:'Golem'}],true);
 t.syncOwn({side:{pokemon:[{ident:'p1: Jolteon',details:'Jolteon',condition:'271/271'}]}});
 assert.equal(t.state.p1[0].species,null);
 t.event('|switch|p1a: Jolteon|Jolteon|271/271');
 assert.equal(t.state.p1[0].species,'Jolteon');
 assert.equal(t.state.p2[0].species,null);
});

test('own party tracks held item and current ability through requests, battle changes and Mega Evolution',()=>{
 const d={items:{get:()=>({megaStone:'Jolteon-Mega'})},species:{get:()=>({abilities:{0:'Electromorphosis'}})}};
 const t=createPartyTracker(d,[{species:'Jolteon',item:'Jolteonite',ability:'Volt Absorb'},{species:'Blastoise',item:'Sitrus Berry',ability:'Torrent'}],[{species:'Golem',item:'Leftovers',ability:'Sturdy'}]);
 const [j,b]=t.state.p1;
 assert.equal(j.item,'Jolteonite');assert.equal(j.ability,'Volt Absorb');
 assert.equal(b.item,'Sitrus Berry');assert.equal(t.state.p2[0].item,null);
 t.event('|switch|p1a: Jolteon|Jolteon|100/100');
 t.event('|detailschange|p1a: Jolteon|Jolteon-Mega|100/100');
 assert.equal(j.ability,'Electromorphosis');assert.equal(j.item,'Jolteonite');
 t.event('|-ability|p1a: Jolteon|Mummy');
 assert.equal(j.ability,'Mummy');
 t.event('|switch|p1a: Blastoise|Blastoise|100/100');
 assert.equal(j.ability,'Electromorphosis');
 t.event('|-enditem|p1a: Blastoise|Sitrus Berry|[eat]');
 assert.equal(b.item,'');
 t.event('|-item|p1a: Blastoise|Leftovers|[from] move: Trick');
 assert.equal(b.item,'Leftovers');
 t.syncOwn({side:{pokemon:[{ident:'p1: Blastoise',details:'Blastoise',condition:'90/100',active:true,item:'',baseAbility:'torrent',ability:'waterabsorb'},{ident:'p1: Jolteon',details:'Jolteon-Mega',condition:'100/100',active:false,item:'jolteonite',baseAbility:'electromorphosis',ability:'electromorphosis'}]}});
 assert.equal(b.item,'');assert.equal(b.ability,'waterabsorb');assert.equal(j.ability,'electromorphosis');
 t.event('|switch|p2a: Golem|Golem|100/100');
 t.event('|-item|p2a: Golem|Leftovers');
 assert.equal(t.state.p2[0].item,null);assert.equal(t.state.p2[0].publicItem,'Leftovers');
});
test('spectators do not receive private party item or ability information',()=>{
 const t=createPartyTracker(dex,[{species:'Jolteon',item:'Jolteonite',ability:'Volt Absorb'}],[],true);
 assert.equal(t.spectator,true);
 t.event('|switch|p1a: Jolteon|Jolteon|100/100');
 t.event('|-ability|p1a: Jolteon|Volt Absorb');
 t.syncOwn({side:{pokemon:[{ident:'p1: Jolteon',details:'Jolteon',condition:'100/100',item:'jolteonite',ability:'voltabsorb'}]}});
 assert.equal(t.state.p1[0].item,null);assert.equal(t.state.p1[0].ability,null);assert.equal(t.state.p1[0].publicAbility,'Volt Absorb');assert.equal(t.state.p1[0].publicItem,null);
});

test('individual stats use private simulator requests and refresh after Mega Evolution',()=>{
 const t=createPartyTracker(dex,[{species:'Jolteon'}],[{species:'Golem'}]);
 const j=t.state.p1[0];
 const before={atk:149,def:157,spa:319,spd:226,spe:394};
 const after={atk:179,def:207,spa:379,spd:246,spe:449};
 const request=(details,condition,stats)=>({side:{pokemon:[{ident:'p1: Jolteon',details,condition,stats,active:true}]}});
 t.syncOwn(request('Jolteon, L100','271/271',before));
 assert.deepEqual(j.stats,before);assert.equal(j.maxHP,271);assert.equal(j.level,100);
 t.event('|switch|p1a: Jolteon|Jolteon, L100|271/271');
 t.event('|-boost|p1a: Jolteon|spa|2');
 assert.deepEqual(j.stats,before);
 t.event('|detailschange|p1a: Jolteon|Jolteon-Mega, L100');
 assert.equal(j.stats,null);
 t.syncOwn(request('Jolteon-Mega, L100','200/271',after));
 assert.deepEqual(j.stats,after);assert.equal(j.maxHP,271);
 t.event('|-mega|p1a: Jolteon|Jolteon|Jolteonite');
 assert.deepEqual(j.stats,after);
 t.event('|faint|p1a: Jolteon');
 t.syncOwn(request('Jolteon-Mega, L100','0 fnt',after));
 assert.equal(j.maxHP,271);assert.deepEqual(j.stats,after);
 assert.equal(t.state.p2[0].stats,null);
 const watch=createPartyTracker(dex,[{species:'Jolteon'}],[],true);
 watch.syncOwn(request('Jolteon, L50','140/140',before));
 assert.equal(watch.state.p1[0].stats,null);
});

test('own party exposes current moves and refreshes them from private requests without leaking opponents',()=>{
 const original=['Thunderbolt','Volt Switch','Protect','Shadow Ball'];
 const t=createPartyTracker(dex,[{species:'Jolteon',moves:original},{species:'Blastoise',moves:['Surf','Ice Beam']}],[{species:'Golem',moves:['Earthquake']}]);
 const [j,b]=t.state.p1;
 assert.deepEqual(j.moves,original);assert.notEqual(j.moves,original);
 assert.deepEqual(b.moves,['Surf','Ice Beam']);assert.equal(t.state.p2[0].moves,null);
 const request={side:{pokemon:[{ident:'p1: Blastoise',details:'Blastoise',condition:'100/100',active:false,moves:['surf','icebeam']},{ident:'p1: Jolteon',details:'Jolteon-Mega',condition:'100/100',active:true,moves:['thunderbolt','voltswitch','substitute','shadowball']}]}};
 t.syncOwn(request);
 assert.deepEqual(j.moves,['thunderbolt','voltswitch','substitute','shadowball']);assert.deepEqual(b.moves,['surf','icebeam']);
 t.event('|switch|p2a: Golem|Golem|100/100');t.event('|move|p2a: Golem|Earthquake|p1a: Jolteon');assert.equal(t.state.p2[0].moves,null);
 t.syncOwn({wait:true});assert.equal(j.moves[2],'substitute');
 const spectator=createPartyTracker(dex,[{species:'Jolteon',moves:original}],[],true);spectator.syncOwn(request);assert.equal(spectator.state.p1[0].moves,null);
});

test('public opponent observations remain separate from private sets',()=>{const t=createPartyTracker(dex,[],[{species:'Golem',item:'Leftovers',ability:'Sturdy'}]);t.event('|switch|p2a: Golem|Golem, L75|100/100');const p=t.state.p2[0];assert.equal(p.publicItem,null);assert.equal(p.publicAbility,null);assert.equal(p.stats,null);assert.equal(p.level,75);t.event('|-ability|p2a: Golem|Sturdy');t.event('|-item|p2a: Golem|Leftovers');assert.equal(p.publicAbility,'Sturdy');assert.equal(p.publicItem,'Leftovers');assert.equal(p.ability,null);assert.equal(p.item,null);t.event('|-enditem|p2a: Golem|Leftovers');assert.equal(p.publicItem,'');});

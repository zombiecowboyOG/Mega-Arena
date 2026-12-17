import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod,customMegas,id} from './roster.js';
import {buildCatalog} from './builds.js';
import {coherentMoves} from './randbats.js';
import {validateTeam} from './validation.js';
import {remainingMegaEntries} from './remaining-mega-entries.generated.js';
const pendingBalance=new Set(remainingMegaEntries.map(([base])=>base).filter(base=>!['Wishiwashi','Araquanid','Mudsdale','Lurantis','Shiinotic','Emolga','Toxapex','Passimian','Bewear','Comfey','Salazzle','Tsareena','Oranguru','Palossand','Pyukumuku','Silvally','Minior','Minior-Meteor','Komala','Turtonator','Mimikyu','Togedemaru','Bruxish','Dhelmise','Kommo-o','Tapu Bulu','Tapu Fini','Tapu Koko','Tapu Lele','Solgaleo','Lunala','Nihilego','Xurkitree','Buzzwole','Pheromosa','Celesteela','Kartana','Guzzlord','Necrozma','Marshadow','Naganadel','Necrozma-Dusk-Mane','Necrozma-Dawn-Wings','Stakataka','Blacephalon','Melmetal','Rillaboom','Cinderace','Inteleon','Corviknight','Orbeetle','Greedent','Eldegoss','Drednaw','Dubwool','Coalossal','Thievul','Boltund','Appletun','Barraskewda','Toxtricity','Cramorant','Flapple','Sandaconda','Centiskorch','Hatterene','Grimmsnarl','Grapploct','Alcremie','Polteageist','Eiscue','Eiscue-Noice','Indeedee','Morpeko','Pincurchin','Frosmoth','Stonjourner','Indeedee-F','Sirfetch’d','Mr. Rime','Runerigus','Obstagoon','Perrserker','Cursola','Dracozolt','Dracovish','Arctovish','Dragapult','Arctozolt','Copperajah','Zacian','Urshifu','Urshifu-Rapid-Strike','Zarude','Zamazenta','Eternatus','Regieleki','Regidrago','Glastrier','Spectrier','Calyrex','Wyrdeer','Ursaluna','Basculegion','Basculegion-F','Kleavor','Sneasler','Overqwil','Enamorus-Therian','Ursaluna-Bloodmoon','Enamorus','Skeledirge','Quaquaval','Oinkologne-F','Meowscarada','Oinkologne','Maushold','Dachsbun','Lokix','Pawmot','Spidops','Squawkabilly','Ceruledge','Arboliva','Garganacl','Armarouge','Mabosstiff','Bellibolt','Kilowattrel','Brambleghast','Grafaiai','Toedscruel','Klawf','Rabsca','Tinkaton','Espathra','Bombirdier','Palafin','Palafin-Hero','Revavroom','Wugtrio','Cyclizar','Orthworm','Houndstone','Flamigo','Cetitan','Veluza','Annihilape','Clodsire','Dondozo','Farigiraf','Dudunsparce','Kingambit','Great Tusk','Brute Bonnet','Flutter Mane','Scream Tail','Iron Treads','Slither Wing','Sandy Shocks','Iron Bundle','Iron Hands'].includes(base)));
const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex);
const custom=new Set(customMegas.map(m=>id(m.name)));
test('official builds are sourced from Randbats whenever compatible data is available',()=>{
 const official=catalog.filter(p=>!custom.has(p.id)),sourced=official.filter(p=>p.source.includes('Randbats'));
 console.log('Randbats coverage: '+sourced.length+'/'+official.length+'; dedicated: '+sourced.filter(p=>!p.source.includes('adaptation')).length+'; adaptations: '+sourced.filter(p=>p.source.includes('adaptation')).length);
 console.log('Fallback species: '+official.filter(p=>!p.source.includes('Randbats')).map(p=>p.label).join(', '));
 assert.ok(sourced.length>official.length*.8);
 for(const p of catalog.filter(p=>custom.has(p.id)))assert.equal(p.source,pendingBalance.has(p.base)?'Approved design · competitive playtest pending':'Approved custom Mega build',p.label);
 for(const name of ['gengarmega','venusaurmega','charizardmegax','groudonprimal','kyogreprimal','hypno','garchomp']){
  const p=catalog.find(p=>p.id===name);assert.ok(p?.source.includes('Randbats'),name+' must use Randbats');
 }
});
test('no catalog build has Dream Eater without sleep or uses Tera Blast',()=>{
 const sleep=['spore','sleeppowder','hypnosis','sing','lovelykiss','darkvoid','yawn','grasswhistle'];
 for(const p of catalog){
  const moves=p.set.moves.map(id);
  assert.ok(!moves.includes('dreameater')||moves.some(m=>sleep.includes(m)),p.label+' Dream Eater without sleep');
  assert.ok(!moves.includes('terablast'),p.label+' Tera Blast');
  if(p.source.includes('Randbats'))assert.ok(coherentMoves(dex,p.set.moves,p.megaAbility||p.set.ability,p.set.item,p.types),p.label+' incoherent set');
 }
});
test('all Randbats presets are legal under Arena validation',()=>{
 for(const p of catalog.filter(p=>p.source.includes('Randbats')))assert.deepEqual(validateTeam(Dex,dex,[p.set]),[],p.label);
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {Dex} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {pokeapiRows} from './pokeapi-sprite-index.js';
import {cachedPokeapiFiles} from './pokeapi-sprite-cache.generated.js';
import {exactPokeapiId,pokeapiSpriteTarget,localPokeapiSprite,pokeapiFile} from './pokeapi-sprites.js';
test('PokeAPI form IDs preserve regional and multi-form identities',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex));
 const expected={'Pikachu':25,'Porygon-Z':474,'Oricorio':741,'Oricorio-Pom-Pom':10123,'Oricorio-Pa\'u':10124,'Oricorio-Sensu':10125,'Lycanroc-Midnight':10126,'Lycanroc-Dusk':10152,'Tauros-Paldea-Combat':10250,'Tauros-Paldea-Blaze':10251,'Tauros-Paldea-Aqua':10252,'Raichu-Alola':10100,'Darmanitan-Galar':10177,'Darmanitan-Galar-Zen':10178,'Goodra-Hisui':10242,'Gourgeist-Super':10032,'Tatsugiri-Droopy':10258,'Basculegion-F':10248,'Charizard-Mega-X':10034};
 for(const [name,num] of Object.entries(expected)){const s=dex.species.get(name);assert.ok(s.exists,name);assert.equal(exactPokeapiId(s),num,name);}
 assert.deepEqual(pokeapiSpriteTarget(dex,'Oricorio-Sensu-Mega'),{id:10125,marked:true,base:'Oricorio-Sensu'});
 assert.equal(pokeapiSpriteTarget(dex,'Jolteon-Mega').id,135);
 assert.equal(pokeapiSpriteTarget(dex,'Jolteon-Mega').marked,true);
 assert.equal(pokeapiSpriteTarget(dex,'Charizard-Mega-X').marked,false);
 assert.equal(exactPokeapiId({exists:true,name:'Raichu-Unknown',baseSpecies:'Raichu',num:26,forme:'Unknown'}),null);
 assert.equal(new Set(pokeapiRows.map(r=>r[0])).size,pokeapiRows.length);
});
test('every committed cache PNG exists and uses static Gen V canvas',()=>{
 assert.equal(new Set(cachedPokeapiFiles).size,cachedPokeapiFiles.length);
 for(const file of cachedPokeapiFiles){assert.match(file,/^\d+(?:-back)?(?:-shiny)?\.png$/);const p=PNG.sync.read(readFileSync('public/pokeapi-sprites/'+file));assert.equal(p.width,96,file);assert.equal(p.height,96,file);}
 const dex=Dex.mod('megaarena',makeMod(Dex));
 for(const back of [false,true])for(const shiny of [false,true]){const file=pokeapiFile(25,back,shiny),candidate=localPokeapiSprite(dex,'Pikachu',back,shiny);if(cachedPokeapiFiles.includes(file))assert.deepEqual(candidate,{url:'./pokeapi-sprites/'+file,marked:false});else assert.equal(candidate,null);}
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {PNG} from 'pngjs';
import {expandedDexArtworkURL} from './dex-art.js';

test('expanded Butterfree Pokédex uses exact approved master artwork without altering battle sprites',()=>{
 const hashes=['49d9443cf7f3c8558df73b6847b66674bfa130305f12ab81ca26882d6ca84885','60d2b7bd6c629bcc86b5f67a235a4cc0251fb91e83f799a7c99271d3c19d6927'];
 for(const shiny of [false,true]){
  const url=expandedDexArtworkURL('Butterfree-Mega',shiny);
  const bytes=readFileSync(new URL('../public/'+url.slice(2),import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),hashes[Number(shiny)]);
  const {width,height}=PNG.sync.read(bytes);assert.equal(width,1312);assert.equal(height,1199);
  assert.equal(url,'./dex-art/butterfree-mega'+(shiny?'-shiny':'')+'.png');
 }
 assert.equal(expandedDexArtworkURL('Butterfree'),null);
 assert.equal(expandedDexArtworkURL('Raticate-Mega',true),null);
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {spriteURL,spriteNeedsMegaMark} from './protocol.js';

test('approved Butterfree original-resolution quartet uses shared sprite routes and matching shiny silhouettes',()=>{
  for(const back of [false,true]){
    const variants=[false,true].map(shiny=>{
      const url=spriteURL('Butterfree-Mega',back,{shiny});
      const suffix=(back?'-back':'')+(shiny?'-shiny':'');
      assert.equal(url,'./sprites/butterfree-mega'+suffix+'.png');
      assert.equal(spriteNeedsMegaMark('Butterfree-Mega',back,{shiny}),false);
      assert.equal(spriteNeedsMegaMark('Butterfree-Mega',back,{shiny,fallback:true}),true);
      const image=PNG.sync.read(readFileSync(new URL('../public/'+url.slice(2),import.meta.url)));
      assert.deepEqual([image.width,image.height],back?[1254,1254]:[1341,1173]);
      const alpha=Buffer.from(image.data.filter((_,i)=>i%4===3));
      assert.ok(alpha.includes(0)&&alpha.includes(255));
      return {image,alpha};
    });
    // Shiny variants recolor the matching approved original without changing any alpha values.
    assert.deepEqual(variants[0].alpha,variants[1].alpha);
    assert.notDeepEqual(variants[0].image.data,variants[1].image.data);
  }
});

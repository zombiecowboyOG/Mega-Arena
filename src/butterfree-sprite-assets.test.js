import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {spriteURL,spriteNeedsMegaMark} from './protocol.js';

test('approved legacy Butterfree artwork is a transparent native-scale four-view set',()=>{
  for(const back of [false,true]){
    const variants=[false,true].map(shiny=>{
      const url=spriteURL('Butterfree-Mega',back,{shiny});
      const suffix=(back?'-back':'')+(shiny?'-shiny':'');
      assert.equal(url,'./sprites/butterfree-mega'+suffix+'.png');
      assert.equal(spriteNeedsMegaMark('Butterfree-Mega',back,{shiny}),false);
      assert.equal(spriteNeedsMegaMark('Butterfree-Mega',back,{shiny,fallback:true}),true);
      const image=PNG.sync.read(readFileSync(new URL('../public/'+url.slice(2),import.meta.url)));
      assert.equal(image.width,96);assert.equal(image.height,96);
      const alpha=Buffer.from(image.data.filter((_,i)=>i%4===3));
      assert.ok(alpha.includes(0)&&alpha.includes(255));
      assert.ok(alpha.every(v=>v===0||v===255));
      return {image,alpha};
    });
    // The approved archived quartet was restored while the remake is pending.
    // Its independently drawn shinies have these exact known silhouette differences.
    // batch01-polished-sprite-assets.test.js additionally pins all four PNG byte hashes.
    const alphaDifferences=variants[0].alpha.reduce((count,value,i)=>count+Number(value!==variants[1].alpha[i]),0);
    assert.equal(alphaDifferences,back?232:362);
    assert.notDeepEqual(variants[0].image.data,variants[1].image.data);
  }
});

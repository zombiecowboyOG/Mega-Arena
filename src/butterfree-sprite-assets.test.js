import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {spriteURL,spriteNeedsMegaMark} from './protocol.js';

test('approved prism Butterfree artwork is a transparent shared original-art four-view set',()=>{
  for(const back of [false,true]){
    const variants=[false,true].map(shiny=>{
      const url=spriteURL('Butterfree-Mega',back,{shiny});
      const suffix=(back?'-back':'')+(shiny?'-shiny':'');
      assert.equal(url,'./sprites/butterfree-mega'+suffix+'.png');
      assert.equal(spriteNeedsMegaMark('Butterfree-Mega',back,{shiny}),false);
      assert.equal(spriteNeedsMegaMark('Butterfree-Mega',back,{shiny,fallback:true}),true);
      const image=PNG.sync.read(readFileSync(new URL('../public/'+url.slice(2),import.meta.url)));
      assert.equal(image.width,1312);assert.equal(image.height,1199);
      const alpha=Buffer.from(image.data.filter((_,i)=>i%4===3));
      assert.ok(alpha.includes(0)&&alpha.includes(255));
      assert.ok(alpha.some(v=>v>0&&v<255),'preserve the approved master transparency');
      return {image,alpha};
    });
    // Shiny artwork is a palette-only remap of the approved normal pose.
    const alphaDifferences=variants[0].alpha.reduce((count,value,i)=>count+Number(value!==variants[1].alpha[i]),0);
    assert.equal(alphaDifferences,0);
    assert.notDeepEqual(variants[0].image.data,variants[1].image.data);
  }
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {spriteURL,spriteNeedsMegaMark} from './protocol.js';

test('Butterfree original front master and three archived views use the normal sprite routes',()=>{
  for(const back of [false,true]){
    const variants=[false,true].map(shiny=>{
      const url=spriteURL('Butterfree-Mega',back,{shiny});
      const suffix=(back?'-back':'')+(shiny?'-shiny':'');
      assert.equal(url,'./sprites/butterfree-mega'+suffix+'.png');
      assert.equal(spriteNeedsMegaMark('Butterfree-Mega',back,{shiny}),false);
      assert.equal(spriteNeedsMegaMark('Butterfree-Mega',back,{shiny,fallback:true}),true);
      const image=PNG.sync.read(readFileSync(new URL('../public/'+url.slice(2),import.meta.url)));
      const master=!back&&!shiny;
      assert.equal(image.width,master?1254:96);assert.equal(image.height,master?1254:96);
      const alpha=Buffer.from(image.data.filter((_,i)=>i%4===3));
      assert.ok(alpha.includes(0)&&alpha.includes(255));
      if(!master)assert.ok(alpha.every(v=>v===0||v===255));
      return {image,alpha};
    });
    // The original front master is the user's visual trial; the archived shiny and both rear views stay intact until their remakes are approved.
    if(back){
      const alphaDifferences=variants[0].alpha.reduce((count,value,i)=>count+Number(value!==variants[1].alpha[i]),0);
      assert.equal(alphaDifferences,232);
    }
    assert.notDeepEqual(variants[0].image.data,variants[1].image.data);
  }
});

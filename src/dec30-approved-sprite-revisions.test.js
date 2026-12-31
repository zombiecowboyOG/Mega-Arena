import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {PNG} from 'pngjs';
import {spriteURL,spriteNeedsMegaMark} from './protocol.js';
const expected={
  "hitmonchan-mega-back-shiny.png": "d9893ff7cceb2c3c616d0a974d00e37c51f93310de46db7edaa8726b02c23e07",
  "hitmonchan-mega-back.png": "d9807576966fbeb9c9fba84580689d0d8df4a610d5b09ea9e820fb5aa8a686ac",
  "hitmonchan-mega-shiny.png": "14b980b1c287efd91341f88a06bf7d5ed54ae37127b56cdffc12d088eacbf40a",
  "hitmonchan-mega.png": "4cbd1e58fab9406560e44ad88007c77db9455b9abe0d9bd1101b94ee562cedb0",
  "hitmonlee-mega-back-shiny.png": "b74543f58d1308f669d7fbfd60a7ceb76e08cf3f4f6bd4dfd575f637e9e71135",
  "hitmonlee-mega-back.png": "fbd1f0a48c67935bb10df1d3b70a2f0a301d4d190f725d2330b31f3b9c17d500",
  "hitmonlee-mega-shiny.png": "36757119d12f995c298fcd3014b8ef55fc0a474d32a47beb993ae296f038b392",
  "hitmonlee-mega.png": "73e2be91c33322cd4603467068c5cc71b844dbd3f9d43b051657eb4e2c6c51d1",
  "weezing-mega-back-shiny.png": "0e6f1e2bc30ceec46346358ce5ba548df973b6c74c6e0177c04423321f314a6c",
  "weezing-mega-back.png": "fd897fdd4a9ababea2958661378100ab23509e714a50746d518c3f474ecf73dc",
  "weezing-mega-shiny.png": "7e084bee446bafe9516b9fb3afe17054b3f5669469f4be533821cb47aae2b971",
  "weezing-mega.png": "4931b5e77d2824d47c77cb1060237b43f2a454bc44c1f74c3b88f1b60fb3016f",
  "butterfree-mega-back-shiny.png": "2dddedf38358f61057dd6a36444df0d2d14952c623d1fcc866a4873aea4377ca",
  "butterfree-mega-back.png": "d499d1417fcb988cb1208567ef03eb4f289ef76084629feeb0116fdbe89aa22b",
  "butterfree-mega-shiny.png": "60d2b7bd6c629bcc86b5f67a235a4cc0251fb91e83f799a7c99271d3c19d6927",
  "butterfree-mega.png": "49d9443cf7f3c8558df73b6847b66674bfa130305f12ab81ca26882d6ca84885",
  "carracosta-mega-back-shiny.png": "3066cbf5c9fa59cba9431c0f602f85436bda3bf3a275d0818339952a85847a2a",
  "carracosta-mega-back.png": "3597f526420a072bec5e4ef5c201d7dc6f148aa3c0351b80c46c9fd7f55e3f6d",
  "carracosta-mega-shiny.png": "105c187fb310a77d8a329d074907f5840306e04d06caa401ae4707b925368bc3",
  "carracosta-mega.png": "4e5bb52d50c1be9c3b88fccb9e214f61f62d56fdaab0247e63741cb64e411d31",
  "espeon-mega-back-shiny.png": "f418684745439b328dd716bf9a05b75e661dcb2b1c84adffac02fc0a198370e7",
  "espeon-mega-back.png": "cba8fb98739d3914e23959f5afc4d85c48e9fde7b38d185657f84818ccc68e90",
  "espeon-mega-shiny.png": "5c0dc5ed108524a42f6e53226ca4275c704470bd7fead55818f7cf35a9906663",
  "espeon-mega.png": "9f1efb85295ebbb8e3632886cf715310450b9e52c55057fca740e3fe002d5e30",
  "lapras-mega-back-shiny.png": "d7bbe8b845f2f4c2c7d4fe5138a612c906f9e27e3d20b5fee42fd3941f960127",
  "lapras-mega-back.png": "42deb2ea204cd0715d5d4fa81953ceea15954f56090f417b25f8fb8d8eb4ae0e",
  "lapras-mega-shiny.png": "46005d6c862ec3e11a52277aeb187ce28b45097d43fbfef81d89127dab047592",
  "lapras-mega.png": "26c81cb801aa1bf2b8e5b4b0a25aef8c0c848fef15751bf7f69fb87a6fde5c93",
  "weezing-galar-mega-back-shiny.png": "d3a35fb8685cc7ff92bd74c43e1f293faa45937eed49f1ab533747351025f2a2",
  "weezing-galar-mega-back.png": "3a04e5332e4844c8474d65a09e512d65bb7c7852866f5b68825018e332c511b1",
  "weezing-galar-mega-shiny.png": "4c86298abf6a6b372598ce5e8e7ede0a85c7c160c3884800ad6e8753007fbb9f",
  "weezing-galar-mega.png": "a8aa4d395a0db894b97bde8d4d51415c994dbafec8934cb2cfa777ab4f9e456b"
};
const forms=[['Butterfree-Mega','butterfree',96,0,0],['Espeon-Mega','espeon',96,550,788],['Lapras-Mega','lapras',96,383,497],['Carracosta-Mega','carracosta',96,418,194],['Weezing-Galar-Mega','weezing-galar',112,190,511],['Hitmonlee-Mega','hitmonlee',96,0,0],['Hitmonchan-Mega','hitmonchan',96,0,0],['Weezing-Mega','weezing',96,0,0]];
test('approved December 30 sprite revisions retain native dimensions, explicit alpha differences and exact asset hashes',()=>{
 for(const [species,stem,size,frontDiff,backDiff] of forms)for(const back of [false,true]){
  const images=[];
  for(const shiny of [false,true]){
   const name=stem+'-mega'+(back?'-back':'')+(shiny?'-shiny':'')+'.png';
   assert.equal(spriteURL(species,back,{shiny}),'./sprites/'+name);
   assert.equal(spriteNeedsMegaMark(species,back,{shiny}),false);
   const bytes=readFileSync(new URL('../public/sprites/'+name,import.meta.url));
   assert.equal(createHash('sha256').update(bytes).digest('hex'),expected[name]);
   const img=PNG.sync.read(bytes); assert.equal(img.width,stem==='butterfree'?1312:size);assert.equal(img.height,stem==='butterfree'?1199:size);
   const alpha=img.data.filter((_,i)=>i%4===3);
   assert.ok(alpha.includes(0)&&alpha.includes(255));
   if(stem!=='butterfree')assert.ok(alpha.every(v=>v===0||v===255));
   const colors=new Set();for(let i=0;i<img.data.length;i+=4)if(img.data[i+3]===255) colors.add((img.data[i]<<16)|(img.data[i+1]<<8)|img.data[i+2]);
   // Butterfree uses the exact approved high-resolution artwork shared by every view.
   // Exact hashes above pin every pixel; retain the existing palette guard for other revisions.
   if(stem!=='butterfree')assert.ok(colors.size<=36,name+' must retain a disciplined native palette');
   images.push(img);
  }
  let differences=0;for(let i=3;i<images[0].data.length;i+=4) differences+=Number(images[0].data[i]!==images[1].data[i]);
  assert.equal(differences,back?backDiff:frontDiff);assert.notDeepEqual(images[0].data,images[1].data);
 }
});

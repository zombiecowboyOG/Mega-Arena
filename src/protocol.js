export function parseCondition(c=''){const [value,status='']=c.split(' ');const [hp,max]=value.split('/').map(Number);return {hp:Number.isFinite(hp)?hp:0,max:Number.isFinite(max)&&max>0?max:100,status};}
export function sideOf(s=''){return s.slice(0,2)}
export function speciesOf(s=''){return s.split(',')[0]}
import {customMegas} from './roster.js';
import {zaSpriteKeys,zaSprites,zaSpriteSource} from './za-sprites.js';
const customBattleSprites=new Map([['butterfreemega','butterfree-mega'],['raticatemega','raticate-mega'],['raticatealolamega','raticate-alola-mega'],['arbokmega','arbok-mega'],['sandslashmega','sandslash-mega'],['sandslashalolamega','sandslash-alola-mega'],['arcaninemega','arcanine-mega'],['jolteonmega','jolteon-mega'],['roserademega','roserade-mega'],['miltankmega','miltank-mega'],['carracostamega','carracosta-mega'],['fearowmega','fearow-mega'],['pluslemega','plusle-mega'],['golemmega','golem-mega'],['vileplumemega','vileplume-mega'],['mukmega','muk-mega'],['nidoqueenmega','nidoqueen-mega'],['nidokingmega','nidoking-mega'],['ninetalesmega','ninetales-mega'],['ninetalesalolamega','ninetales-alola-mega'],['wigglytuffmega','wigglytuff-mega'],['laprasmega','lapras-mega'],['machampmega','machamp-mega'],['poliwrathmega','poliwrath-mega'],['espeonmega','espeon-mega'],['xatumega','xatu-mega'],['crobatmega','crobat-mega'],['ariadosmega','ariados-mega'],['beautiflymega','beautifly-mega'],['kingdramega','kingdra-mega'],['diggersbymega','diggersby-mega'],['bouffalantmega','bouffalant-mega'],['emolgamega','emolga-mega'],['leavannymega','leavanny-mega'],['mamoswinemega','mamoswine-mega'],['sirfetchdmega','sirfetchd-mega'],['hitmonleemega','hitmonlee-mega'],['hitmonchanmega','hitmonchan-mega'],['weezingmega','weezing-mega'],['weezinggalarmega','weezing-galar-mega'],['seakingmega','seaking-mega'],['slurpuffmega','slurpuff-mega'],['clawitzermega','clawitzer-mega']]);
const zaByKey=new Map(zaSprites.map(s=>[s.key,s.id]));
const spriteId=species=>speciesOf(species).toLowerCase().replace(/[^a-z0-9]/g,'');
// Exact alternate-form filenames, shared by base and custom Mega lookup.
const lateSpriteKeys={wishiwashischool:'wishiwashi-school',miniormeteor:'minior-meteor',necrozmaduskmane:'necrozma-duskmane',necrozmadawnwings:'necrozma-dawnwings',eiscuenoice:'eiscue-noice',indeedeef:'indeedee-f',urshifurapidstrike:'urshifu-rapidstrike',basculegionf:'basculegion-f',enamorustherian:'enamorus-therian',ursalunabloodmoon:'ursaluna-bloodmoon',oinkolognef:'oinkologne-f',palafinhero:'palafin-hero',terapagosterastal:'terapagos-terastal'};
const customSpriteBases=new Map(customMegas.map(m=>[spriteId(m.name),(lateSpriteKeys[spriteId(m.base)]||(m.base.startsWith('Oricorio-')?'oricorio-'+spriteId(m.base.slice(9)):m.base.startsWith('Lycanroc-')?m.base.toLowerCase():m.base.startsWith('Tauros-Paldea-')?m.base.toLowerCase().replace(/paldea-/,'paldea'):(/-(Alola|Galar|Hisui|Paldea)$/.test(m.base)||m.base.startsWith('Sawsbuck-')||m.base.startsWith('Gourgeist-')||m.base==='Hoopa-Unbound')?m.base.toLowerCase():m.base==='Darmanitan-Galar-Zen'?'darmanitan-galarzen':m.base==='Darmanitan-Zen'?'darmanitan-zen':m.base==='Basculin-Blue-Striped'?'basculin-bluestriped':(m.base.startsWith('Deoxys')||m.base.startsWith('Wormadam')||m.base.startsWith('Rotom')||m.base==='Shaymin-Sky'||['Dialga-Origin','Palkia-Origin','Giratina-Origin','Tornadus-Therian','Thundurus-Therian','Landorus-Therian','Kyurem-White','Kyurem-Black','Meloetta-Pirouette','Aegislash-Blade'].includes(m.base))?m.base.toLowerCase():spriteId(m.base)))]));
// Showdown sprite IDs omit punctuation in species names, but keep the
// separator between a base species and a genuine alternate form.
const punctuationBases=['ho-oh','porygon-z','jangmo-o','hakamo-o','kommo-o','wo-chien','chien-pao','ting-lu','chi-yu'];
function spriteFileKey(key,dexSpecies){
 if(dexSpecies?.exists&&dexSpecies.baseSpecies){
  const base=spriteId(dexSpecies.baseSpecies);
  const form=spriteId(dexSpecies.forme||'');
  return base+(form?'-'+form:'');
 }
 for(const base of punctuationBases)if(key===base||key.startsWith(base+'-'))return spriteId(base)+key.slice(base.length);
 return key;
}
export function spriteURL(species,back=false,{fallback=false,shiny=false,dexSpecies}={}){
 const raw=speciesOf(species).toLowerCase().trim();
 const key=raw.replace(/[^a-z0-9-]/g,'');
 const normalized=raw.replace(/[^a-z0-9]/g,'');
 // Accept both simulator names and normalized IDs.
 const aliases={meowsticmalemega:'meowstic-m-mega',meowsticfemalemega:'meowstic-f-mega',meowsticmega:'meowstic-m-mega',floetteeternalmega:'floette-mega',tatsugirimega:'tatsugiri-curly-mega'};
 const sharedMeowsticMega=['meowsticmega','meowsticmmega','meowsticfmega','meowsticmalemega','meowsticfemalemega'].includes(normalized);
 const customBattle=customBattleSprites.get(normalized);
 const bundled=customBattle || (sharedMeowsticMega ? 'meowstic-m-mega' : zaSpriteKeys.get(normalized) || aliases[normalized]);
 if(!fallback&&bundled&&(!shiny||customBattle))return './sprites/'+bundled+(back?'-back':'')+(shiny?'-shiny':'')+'.png';
 if(!fallback&&shiny&&zaByKey.has(bundled))return 'https://raw.githubusercontent.com/PokeAPI/sprites/'+zaSpriteSource+'/sprites/pokemon/'+(back?'back/':'')+'shiny/'+zaByKey.get(bundled)+'.png';
 // Showdown uses megax/megay/megaz (without a second hyphen) for named Mega variants.
 const baseAliases={oricoriopompom:'oricorio-pompom',oricoriopau:'oricorio-pau',oricoriosensu:'oricorio-sensu',taurospaldeacombat:'tauros-paldeacombat',taurospaldeablaze:'tauros-paldeablaze',taurospaldeaaqua:'tauros-paldeaaqua',darmanitangalarzen:'darmanitan-galarzen',basculinbluestriped:'basculin-bluestriped',meowsticm:'meowstic',meowsticmale:'meowstic',meowsticf:'meowstic-f',meowsticfemale:'meowstic-f',tatsugiricurly:'tatsugiri',tatsugiridroopy:'tatsugiri-droopy',tatsugiristretchy:'tatsugiri-stretchy'};
 const custom=(sharedMeowsticMega?'meowstic-m-mega':baseAliases[normalized]||lateSpriteKeys[normalized]||customSpriteBases.get(normalized)||spriteFileKey(key,dexSpecies)).replace(/-mega-([xyz])$/,'-mega$1');
 return 'https://play.pokemonshowdown.com/sprites/gen5'+(back?'-back':'')+(shiny?'-shiny':'')+'/'+custom+'.png';
}

// Independent sprite mirror, restricted to known exact-form IDs. Never show a different regional form.
export function mirrorSpriteURLs(species,back=false,{shiny=false}={}){
 if(!species?.exists)return [];
 const formKey=zaSpriteKeys.get(spriteId(species.name));
 const explicit=zaByKey.get(formKey);
 const num=explicit||(!species.forme&&Number.isInteger(species.num)&&species.num>0&&species.num<=1025?species.num:null);
 if(!num)return [];
 const root='https://raw.githubusercontent.com/PokeAPI/sprites/'+zaSpriteSource+'/sprites/pokemon/';
 const dirs=back?['back/','']:[''];
 const palettes=shiny?['shiny/','']:[''];
 const urls=[];
 for(const palette of palettes)for(const dir of dirs){
  if(num<=649)urls.push(root+'versions/generation-v/black-white/'+dir+palette+num+'.png');
  urls.push(root+dir+palette+num+'.png');
 }
 return [...new Set(urls)];
}
export function missingSpriteArtwork(species){
 const label=displaySpecies(species).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><title>'+label+' — artwork unavailable</title><rect x="5" y="5" width="86" height="86" rx="10" fill="#26364b" stroke="#8093ab" stroke-width="2" stroke-dasharray="5 4"/><circle cx="48" cy="39" r="19" fill="#dbe4ef" stroke="#71829a" stroke-width="3"/><path d="M29 39h38" stroke="#71829a" stroke-width="3"/><circle cx="48" cy="39" r="6" fill="#26364b" stroke="#71829a" stroke-width="2"/><text x="48" y="70" fill="#dbe4ef" font-family="sans-serif" font-size="10" text-anchor="middle">Art unavailable</text></svg>';
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
}

// A mark is needed only when a custom Mega is displayed using its regular sprite.
export function spriteNeedsMegaMark(species,back=false,{fallback=false,shiny=false}={}){
 const normalized=spriteId(species);
 return customSpriteBases.has(normalized)&&!spriteURL(species,back,{fallback,shiny}).startsWith('./sprites/');
}

// Resolve stone events by the actual starting form. A later -mega event must not overwrite a form already reported by detailschange.
export function megaEventTarget(dex,stoneName,currentSpecies,eventSpecies){
 const current=dex?.species?.get(currentSpecies);
 if(current?.isMega||/-mega(?:-[xyz])?$/i.test(currentSpecies||''))return current?.name||currentSpecies;
 const stone=dex?.items?.get(stoneName),targets=stone?.megaStone;
 if(typeof targets==='string')return targets;
 if(!targets)return null;
 const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const key=norm(current?.name||currentSpecies||eventSpecies);
 return Object.entries(targets).find(([base])=>norm(base)===key)?.[1]||Object.values(targets).find(name=>{const target=dex?.species?.get(name),bases=Array.isArray(target?.battleOnly)?target.battleOnly:[target?.battleOnly||target?.baseSpecies];return bases.some(base=>norm(base)===key);})||(Object.keys(targets).length===1?Object.values(targets)[0]:null);
}
export function displaySpecies(value=''){
 const raw=speciesOf(value);
 const forms={meowstic:'Meowstic (Male)',meowsticm:'Meowstic (Male)',meowsticmale:'Meowstic (Male)',meowsticf:'Meowstic (Female)',meowsticfemale:'Meowstic (Female)',meowsticmmega:'Mega Meowstic (Male)',meowsticmalemega:'Mega Meowstic (Male)',meowsticfmega:'Mega Meowstic (Female)',meowsticfemalemega:'Mega Meowstic (Female)',tatsugiri:'Tatsugiri (Curly)',tatsugiricurly:'Tatsugiri (Curly)',tatsugiridroopy:'Tatsugiri (Droopy)',tatsugiristretchy:'Tatsugiri (Stretchy)',tatsugiricurlymega:'Mega Tatsugiri (Curly)',tatsugiridroopymega:'Mega Tatsugiri (Droopy)',tatsugiristretchymega:'Mega Tatsugiri (Stretchy)'};
 return forms[raw.toLowerCase().replace(/[^a-z0-9]/g,'')]||raw.replace(/^(.*)-Primal$/i,(_,base)=>'Primal '+base).replace(/^(.*)-Mega(?:-([XY]))?$/i,(_,base,variant)=>'Mega '+base+(variant?' '+variant:''));
}
const statusNames={brn:'burned',par:'paralyzed',psn:'poisoned',tox:'badly poisoned',slp:'asleep',frz:'frozen'};
const stats={atk:'Attack',def:'Defense',spa:'Special Attack',spd:'Special Defense',spe:'Speed',accuracy:'accuracy',evasion:'evasion'};
const effectName=s=>String(s||'').replace(/^(ability|move|item):\s*/i,'');
const readable=(s='')=>effectName(s).replace(/^(p[12][a-z]?: )/,'');
const possessive=s=>s.endsWith('s')?s+"'":s+"'s";
const weatherNames={raindance:'rain',sunnyday:'harsh sunlight',sandstorm:'a sandstorm',hail:'hail',snow:'snow',deltastream:'strong winds',desolateland:'extremely harsh sunlight',primordialsea:'heavy rain'};
const effectKey=s=>effectName(s).toLowerCase().replace(/[^a-z0-9]/g,'');
export function createBattleLog({dex,names={p1:'Player',p2:'Computer'},spectator=false}={}){
 const active={};const resolve=(kind,value)=>{
  const clean=effectName(value);const e=dex?.[kind]?.get(clean);
  return e?.exists?e.name:clean;
 };
 const actor=ident=>{
  const side=sideOf(ident);
  if(!['p1','p2'].includes(side))return readable(ident);
  const entry=active[ident.slice(0,3)], nickname=readable(ident);
  const label=entry?.ident===ident?entry.name:displaySpecies(nickname);
  return spectator?(names[side]||side)+"'s "+label:(side==='p2'?'The opposing ':'')+label;
 };
 const source=(parts)=>{
  const from=parts.find(s=>s.startsWith('[from] '))?.slice(7)||'';
  const of=parts.find(s=>s.startsWith('[of] '))?.slice(5)||'';
  return {from,of,key:effectKey(from),name:effectName(from)};
 };
 const out=(line)=>{
  const p=line.split('|'),kind=p[1],a=p[2]||'',b=p[3]||'',c=p[4]||'';
  const side=sideOf(a),position=a.slice(0,3),prev=active[position],who=actor(a),origin=source(p.slice(4)),eff=effectName(b),key=effectKey(b);
  const owner=origin.of?actor(origin.of):who;
  const effectText=origin.from?origin.from.startsWith('ability:')?resolve('abilities',origin.name):origin.from.startsWith('item:')?resolve('items',origin.name):origin.name:'';
  switch(kind){
   case 'start':return 'The battle began!';
   case 'turn':return 'Turn '+a;
   case 'switch':case 'drag':case 'replace':{
    const name=displaySpecies(b);const nickname=readable(a);
    active[position]={ident:a,name:nickname===speciesOf(b)||/^(Mega|Primal) /.test(name)?name:nickname,species:name,rawSpecies:speciesOf(b),...parseCondition(c)};
    return spectator?(names[side]||side)+' sent out '+name+'!':side==='p2'?(names.p2==='Computer'?'The opponent':names.p2)+' sent out '+name+'!':'Go! '+name+'!';
   }
   case 'detailschange':case '-formechange':{
    if(p.includes('[silent]')||!/^p[12][ab]: /.test(a)||prev?.ident!==a)return '';
    const name=displaySpecies(b);
    if(prev?.species===name)return '';
    if(prev){prev.name=name;prev.species=name;prev.rawSpecies=speciesOf(b)}
    return name.startsWith('Mega ')&&kind==='detailschange'?who+' Mega Evolved into '+name+'!':name.startsWith('Primal ')?who+' underwent Primal Reversion into '+name+'!':who+' transformed into '+name+'!';
   }
   case '-mega':{
    if(!/^p[12][ab]: /.test(a)||prev?.ident!==a)return '';
    if(prev?.species?.startsWith('Mega '))return '';
    const target=megaEventTarget(dex,c,prev.rawSpecies,b);
    if(target){const name=displaySpecies(target);if(prev){prev.name=name;prev.species=name;prev.rawSpecies=target}return who+' Mega Evolved into '+name+'!'}
    return who+' Mega Evolved!';
   }
   case 'swap':{if(prev&&/^[01]$/.test(b)){const target=side+(b==='1'?'b':'a');if(target!==position){[active[position],active[target]]=[active[target],active[position]];for(const k of [position,target])if(active[k])active[k].ident=k+': '+readable(active[k].ident);}}return who+' changed position!';}
   case 'move':return who+' used '+resolve('moves',b)+'!';
   case '-transform':{
    const target=active[b.slice(0,3)];
    const form=target?.ident===b?target.species:displaySpecies(readable(b));
    return who+' transformed into '+form+'!'+(origin.key==='facsimile'?' Facsimile enhanced its copied stats.':'');
   }
   case '-damage':case '-heal':case '-sethp':{
    const next=parseCondition(b);const prior=prev?.ident===a?prev:null;
    const exactDelta=prior?Math.abs(next.hp/next.max-prior.hp/prior.max)*100:null;
    const delta=exactDelta===null?null:Math.round(exactDelta);
    if(prior)Object.assign(prior,next);
    if(kind==='-sethp')return who+"'s HP changed to "+Math.round(100*next.hp/next.max)+'%.';
    const healing=kind==='-heal';
    if(!healing&&origin.key==='brn')return who+' was hurt by its burn'+(delta?' (−'+delta+'% HP)':'')+'!';
    if(!healing&&['psn','tox'].includes(origin.key))return who+' was hurt by poison'+(delta?' (−'+delta+'% HP)':'')+'!';
    if(!healing&&origin.key==='recoil')return who+' was hurt by recoil'+(delta?' (−'+delta+'% HP)':'')+'!';
    const amount=delta===null?'':delta===0&&exactDelta>0?' less than 1%':' '+delta+'%';
    return who+(healing?' recovered':' lost')+amount+' HP'+(effectText?' from '+effectText:'')+'!';
   }
   case '-block':return who+' was protected by '+effectName(b)+'!';
   case '-ability':return possessive(who)+' ability, '+resolve('abilities',b)+', activated!';
   case '-activate':{
    if(key==='electromorphosis')return possessive(who)+' Electromorphosis activated!';
    if(key==='dreadpattern')return possessive(who)+' Dread Pattern prevented the Attack increase!';
    if(key==='ironcurl')return possessive(who)+' Iron Curl reinforced its armor!';
    if(key==='ambush')return possessive(who)+' Ambush boosted damage against the full-HP target!';
    if(key==='neurotoxin')return possessive(who)+' Neurotoxin slowed the poisoned target!';
    if(key==='protect'||key==='detect'||key==='kingsshield'||key==='spikyshield'||key==='banefulbunker')return who+' protected itself!';
    if(key==='substitute')return possessive(who)+' substitute took the hit!';
    if(key==='confusion')return who+' is confused!';
    if(b.startsWith('ability:'))return possessive(who)+' '+resolve('abilities',eff)+' activated!';
    if(b.startsWith('item:'))return who+' activated its '+resolve('items',eff)+'!';
    return who+' activated '+eff+'!';
   }
   case '-start':{
    if(key==='charge')return who+' became charged! Its next Electric-type attack will deal double damage.';
    if(key==='substitute')return who+' created a substitute!';
    if(key==='confusion')return who+' became confused!';
    if(key==='leechseed')return who+' was seeded!';
    if(key==='taunt')return who+' fell for the taunt!';
    if(key==='encore')return who+' received an encore!';
    if(key==='perish3'||key==='perish2'||key==='perish1'||key==='perish0')return possessive(who)+' perish count fell to '+key.slice(-1)+'!';
    return who+' is now affected by '+eff+(effectText?' ('+effectText+')':'')+'!';
   }
   case '-end':
    if(key==='charge')return possessive(who)+' electric charge was used up!';
    if(key==='substitute')return possessive(who)+' substitute faded!';
    if(key==='confusion')return who+' snapped out of confusion!';
    return who+' is no longer affected by '+eff+'!';
   case '-singleturn':return key==='protect'||key==='detect'?who+' is protecting itself!':who+' is using '+eff+' this turn.';
   case '-singlemove':return who+' prepared '+eff+'!';
   case '-status':return who+' became '+(statusNames[b]||b)+'!';
   case '-curestatus':return who+' recovered from '+({brn:'its burn',par:'paralysis',psn:'poison',tox:'poison',slp:'sleep',frz:'being frozen'}[b]||b)+'!';
   case 'cant':{
    const why=effectKey(b);
    return why==='slp'?who+' is fast asleep.':why==='par'?who+' is fully paralyzed!':why==='frz'?who+' is frozen solid!':why==='flinch'?who+' flinched and could not move!':why==='recharge'?who+' must recharge!':who+' could not move because of '+eff+'!';
   }
   case '-boost':case '-unboost':{
    const n=Number(c),verb=kind==='-boost'?'rose':'fell';
    return possessive(who)+' '+(stats[b]||b)+' '+(n>=3?'drastically ':n===2?'sharply ':'')+verb+'!';
   }
   case '-setboost':return possessive(who)+' '+(stats[b]||b)+' was set to stage '+c+'.';
   case '-clearboost':return possessive(who)+' stat changes were reset!';
   case '-clearallboost':return 'All stat changes were reset!';
   case '-item':return who+' obtained '+resolve('items',b)+'!';
   case '-enditem':return who+(p.includes('[eat]')?' ate its ':' lost its ')+resolve('items',b)+'!';
   case '-weather':{
    if(a==='none')return 'The weather returned to normal.';
    const w=weatherNames[effectKey(a)]||effectName(a);
    return p.includes('[upkeep]')?'The '+w+' continues.':'The weather changed to '+w+'!';
   }
   case '-fieldstart':return effectName(a)+' began!';
   case '-fieldend':return effectName(a)+' ended!';
   case '-sidestart':return eff+' appeared on '+(side==='p2'?"the opponent's":"your")+' side!';
   case '-sideend':return eff+' disappeared from '+(side==='p2'?"the opponent's":"your")+' side!';
   case 'faint':return who+' fainted!';
   case '-supereffective':return 'It was super effective!';
   case '-resisted':return 'It was not very effective.';
   case '-immune':return 'It had no effect on '+who+'!'+(effectText?' ('+effectText+')':'');
   case '-crit':return 'A critical hit!';
   case '-miss':return who+' missed!';
   case '-fail':return who+"'s action failed!";
   case '-notarget':return 'There was no target!';
   case '-hitcount':return 'Hit '+b+' times!';
   case 'win':return a==='Player'?'You won the battle!':a==='Computer'?'The computer won the battle.':a+' won the battle!';
   case 'tie':return 'The battle ended in a tie.';
   case 'error':return 'Battle error: '+a;
   case '-message':case 'message':case '-hint':return a;
   // Technical and rendering-only events do not belong in the readable log.
   default:return '';
  }
 };
 return {format:out,reset(){for(const side of Object.keys(active))delete active[side]}};
}
export function humanLine(line){return createBattleLog().format(line)}

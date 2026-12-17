// Independent regression expectations: historical approvals plus subsequent checked-in approval records.
import {existsSync,readdirSync,readFileSync} from 'node:fs';
import {remainingMegaEntries} from './remaining-mega-entries.generated.js';
const legacyApproved=new Set(["Wishiwashi","Araquanid","Mudsdale","Lurantis","Shiinotic","Emolga","Toxapex","Passimian","Bewear","Comfey","Salazzle","Tsareena","Oranguru","Palossand","Pyukumuku","Silvally","Minior","Minior-Meteor","Komala","Turtonator","Mimikyu","Togedemaru","Bruxish","Dhelmise","Kommo-o","Tapu Bulu","Tapu Fini","Tapu Koko","Tapu Lele","Solgaleo","Lunala","Nihilego","Xurkitree","Buzzwole","Pheromosa","Celesteela","Kartana","Guzzlord","Necrozma","Marshadow","Naganadel","Necrozma-Dusk-Mane","Necrozma-Dawn-Wings","Stakataka","Blacephalon","Melmetal","Rillaboom","Cinderace","Inteleon","Corviknight","Orbeetle","Greedent","Eldegoss","Drednaw","Dubwool","Coalossal","Thievul","Boltund","Appletun","Barraskewda","Toxtricity","Cramorant","Flapple","Sandaconda","Centiskorch","Hatterene","Grimmsnarl","Grapploct","Alcremie","Polteageist","Eiscue","Eiscue-Noice","Indeedee","Morpeko","Pincurchin","Frosmoth","Stonjourner","Indeedee-F","Sirfetch’d","Mr. Rime","Runerigus","Obstagoon","Perrserker","Cursola","Dracozolt","Dracovish","Arctovish","Dragapult","Arctozolt","Copperajah","Zacian","Urshifu","Urshifu-Rapid-Strike","Zarude","Zamazenta","Eternatus","Regieleki","Regidrago","Glastrier","Spectrier","Calyrex","Wyrdeer","Ursaluna","Basculegion","Basculegion-F","Kleavor","Sneasler","Overqwil","Enamorus-Therian","Ursaluna-Bloodmoon","Enamorus","Skeledirge","Quaquaval","Oinkologne-F","Meowscarada","Oinkologne","Maushold","Dachsbun","Lokix","Pawmot","Spidops","Squawkabilly","Ceruledge","Arboliva","Garganacl","Armarouge","Mabosstiff","Bellibolt","Kilowattrel","Brambleghast","Grafaiai","Toedscruel","Klawf","Rabsca","Tinkaton","Espathra","Bombirdier","Palafin","Palafin-Hero","Revavroom","Wugtrio","Cyclizar","Orthworm","Houndstone","Flamigo","Cetitan","Veluza","Annihilape","Clodsire","Dondozo","Farigiraf","Dudunsparce","Kingambit","Great Tusk","Brute Bonnet","Flutter Mane","Scream Tail","Iron Treads","Slither Wing","Sandy Shocks","Iron Bundle","Iron Hands"]);
const baseByMega=new Map(remainingMegaEntries.map(([base])=>[base.toLowerCase().replace(/[^a-z0-9]/g,'')+'mega',base]));
const reports=new URL('../reports/',import.meta.url);
for(const entry of readdirSync(reports,{withFileTypes:true})){
 const match=entry.name.match(/^paldea-batch-(\d+)$/);
 if(!entry.isDirectory()||!match||Number(match[1])<11)continue;
 const file=new URL(entry.name+'/approvals.json',reports);
 if(!existsSync(file))continue;
 const approval=JSON.parse(readFileSync(file,'utf8'));
 for(const key of approval.approved){
  const base=baseByMega.get(key);
  if(!base)throw new Error('Unknown approved Mega in '+entry.name+': '+key);
  legacyApproved.add(base);
 }
}
export const pendingBalance=new Set(remainingMegaEntries.map(([base])=>base).filter(base=>!legacyApproved.has(base)));

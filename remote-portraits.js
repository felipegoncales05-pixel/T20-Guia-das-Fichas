/* Recuperação gradual de retratos ainda simbólicos (Fate/JoJo).
   Somente substitui um pôster quando nome e franquia/classe correspondem.
   Sem imagens genéricas ou associações por similaridade ambígua. */
(()=>{"use strict";
const pending=new Map(),resolved=new Map(),unavailable=new Set();
const cacheKey="t20-verified-portrait-cache-v2",cacheDuration=30*24*60*60*1000;
let cache={};
try{cache=JSON.parse(localStorage.getItem(cacheKey)||"{}")||{}}catch{cache={}}
for(const [key,art] of Object.entries(cache))if(Date.now()-art?.stored>=cacheDuration)delete cache[key];
function saveArt(key,art){
 if(!art)return;
 cache[key]={...art,stored:Date.now()};
 try{localStorage.setItem(cacheKey,JSON.stringify(cache))}catch{}
}
// Nunca iniciar dezenas de pedidos de imagem ao mesmo tempo. Evita saturar APIs e navegador.
const MAX_REMOTE_REQUESTS=2,workQueue=[];let activeRequests=0;
function drain(){
 while(activeRequests<MAX_REMOTE_REQUESTS&&workQueue.length){
  const job=workQueue.shift();activeRequests++;
  Promise.resolve().then(job.task).then(job.resolve,()=>job.resolve(null)).finally(()=>{
   activeRequests--;drain();
  });
 }
}
function limited(task){return new Promise(resolve=>{workQueue.push({task,resolve});drain()})}
const normalize=value=>String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase()
 .replace(/[’']/g,"").replace(/\(fate\)|\(strange fake\)/g,"").replace(/[^a-z0-9]+/g," ").trim();
const sameTokens=(a,b)=>normalize(a).split(" ").filter(Boolean).sort().join(" ")===normalize(b).split(" ").filter(Boolean).sort().join(" ");
const aliases={
 "fate-artoria":["Altria Pendragon"],
 "fate-cu-chulainn":["Cu Chulainn"],
 "fate-sasakikojirou":["Sasaki Kojirou","Sasaki Kojiro"],
 "fate-hassan-hundred":["Hassan of the Hundred Faces"],
 "fate-jeanne":["Jeanne d'Arc"],
 "fate-amakusa":["Amakusa Shirou Tokisada"],
 "fate-king-hassan":["King Hassan"],
 "fate-quatz":["Quetzalcoatl"],
 "fate-scathach":["Scathach"],
 "fate-skadi":["Scathach-Skadi"],
 "fate-koyanskaya":["Koyanskaya of Light"],
 "fate-arthur-proto":["Arthur Pendragon (Prototype)"],
 "fate-ivan":["Ivan the Terrible"],
 "fate-holmes":["Sherlock Holmes"],
 "fate-yamato":["Yamato Takeru"]
};
function safeImage(value,kind){
 if(typeof value!=="string"||!/^https:\/\/[^\s<>"']+\.(?:png|jpe?g|webp)(?:\?.*)?$/i.test(value))return null;
 if(!URL.canParse(value))return null;
 const {hostname}=new URL(value);
 return (kind==="jojo"?/^(?:s[1-9]|cdn)\.anilist\.co$/:/^static\.atlasacademy\.io$/).test(hostname)?value:null;
}
const provider=c=>c.id.startsWith("fate-")?"fate":c.id.startsWith("jb-")?"jojo":"";
async function request(kind,url,options){
 if(unavailable.has(kind)||navigator.onLine===false)return null;
 try{
  const response=await fetch(url,{mode:"cors",signal:AbortSignal.timeout(5000),...options});
  if([401,403,429,503].includes(response.status))unavailable.add(kind);
  return response.ok?await response.json():null;
 }catch{
  unavailable.add(kind);
  return null;
 }
}
let servantList;
async function servants(){
 if(!servantList)servantList=request("fate","https://api.atlasacademy.io/export/JP/basic_servant_lang_en.json")
  .then(data=>Array.isArray(data)?data:[]);
 return servantList;
}
async function fatePortrait(c){
 const all=await servants();
 const names=[c.name,...(aliases[c.id]||[])];
 const possible=all.filter(s=>names.some(name=>sameTokens(s.name,name)));
 if(!possible.length)return null;
 const role=normalize(c._wave7?.fateClass||"");
 const matching=role?possible.filter(s=>normalize(s.className)===role):possible;
 if(matching.length!==1)return null;
 const selected=matching[0];
 if(!Number.isInteger(selected.id)||selected.id<=0)return null;
 const detail=await request("fate","https://api.atlasacademy.io/nice/JP/servant/"+selected.id);
 const images=detail?.extraAssets?.narrowFigure?.ascension||detail?.extraAssets?.charaGraph?.ascension||{};
 const image=safeImage(images["0"]||images["1"]||Object.values(images)[0],"fate");
 return image?{url:image,credit:"Fate/Grand Order · TYPE-MOON / Lasengle (via Atlas Academy)",source:image}:null;
}
const jojoQuery="query ($search: String) { Page(perPage: 8) { characters(search: $search) { id name { full alternative } image { large } media(perPage: 10) { nodes { title { romaji english } } } } } }";
const jojoContinuities={
 1:["jojo no kimyou na bouken the animation","jojos bizarre adventure the animation","phantom blood"],
 2:["jojo no kimyou na bouken the animation","jojos bizarre adventure the animation","battle tendency"],
 3:["stardust crusaders"],4:["diamond is unbreakable","diamond wa kudakenai"],
 5:["golden wind","ougon no kaze"],6:["stone ocean"],7:["steel ball run"],8:["jojolion"],9:["the jojolands"]
};
const jojoPart=c=>Number(/\bparte (\d+)\b/.exec(normalize(c.universe))?.[1]);
async function jojoPortrait(c){
 const works=jojoContinuities[jojoPart(c)];
 if(!works)return null;
 const json=await request("jojo","https://graphql.anilist.co",{method:"POST",
  headers:{"Content-Type":"application/json","Accept":"application/json"},
  body:JSON.stringify({query:jojoQuery,variables:{search:c.name}})});
 const candidates=json?.data?.Page?.characters||[];
 const matches=candidates.filter(x=>
  [x.name?.full,...(x.name?.alternative||[])].some(name=>sameTokens(name,c.name))&&
  (x.media?.nodes||[]).some(m=>[m.title?.romaji,m.title?.english].some(title=>{
   const work=normalize(title);
   return work.includes("jojo")&&works.some(known=>work.includes(known));
  })));
 if(matches.length!==1||!Number.isInteger(matches[0].id))return null;
 const [matched]=matches;
 const image=safeImage(matched.image?.large,"jojo");
 return image?{url:image,credit:"JoJo's Bizarre Adventure · retrato de referência via AniList",source:"https://anilist.co/character/"+matched.id}:null;
}
const cacheId=(c,key)=>[c.id,key,c.name,c.universe,c._wave7?.fateClass].join("|");
const supports=(c,key)=>provider(c)==="fate"||(provider(c)==="jojo"&&key==="principal");
function reference(c,key){
 const entry=window.T20_PORTRAIT_SOURCES?.jojo?.[c.id];
 return key==="principal"&&entry?.part===jojoPart(c)?entry:null;
}
function result(c,key){
 const id=cacheId(c,key);
 if(resolved.has(id))return resolved.get(id);
 const hit=cache[id];
 if(hit&&Date.now()-hit.stored<cacheDuration&&safeImage(hit.url,provider(c)))return hit;
 return unavailable.has(provider(c))?null:undefined;
}
function lookup(c,variant){
 const known=result(c,variant);
 if(known!==undefined||!supports(c,variant))return Promise.resolve(known||null);
 const key=cacheId(c,variant);
 if(!pending.has(key)){
  pending.set(key,limited(()=>provider(c)==="fate"?fatePortrait(c):jojoPortrait(c)).then(art=>{
   resolved.set(key,art);
   saveArt(key,art);
   pending.delete(key);
   return art;
  }));
 }
 return pending.get(key);
}
window.T20_PORTRAIT_RECOVERY={supports,reference,result,lookup};
})();

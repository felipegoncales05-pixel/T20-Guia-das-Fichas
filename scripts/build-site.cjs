/* O Sistema // T20 — reconstrução determinística dos bundles de produção.
 * node scripts/build-site.cjs [--check]
 * Arquivos fonte permanecem editáveis; bundles são ativos no GitHub Pages. */
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const crypto=require("node:crypto");
const root=path.resolve(__dirname,"..");
const css=["styles.css","responsive.css","rentarou.css","expansion.css","mega.css","catalog.css","character-art.css","card-worlds.css","review.css","visual-direction.css","signature-finish.css","planned.css","art-portraits.css","build-lab.css","performance.css"];
const js=["data.js","guide.js","rentarou-guide.js","expansion.js","expansion-runtime.js","mega-data.js","mega-runtime.js","catalog-media.js","acheron-samurai.js","heroes-custom.js","d-salvage.js","user-gallery.js","local-media.js","character-art.js","catalog-cover-art.js","review-data.js","visual-direction.js","planned-data.js","build-concepts.js","rules-catalog.js","class-options.js","herois-variants.js","build-engine.js","build-presets.js","automatic-dossiers.js","archive-revisions.js","catalog-revision.js","umamusume-data.js","umamusume-runtime.js","crossovers-data.js","crossovers-runtime.js","wave7-data.js","wave7-fate.js","wave8-data.js","wave7-forms.js","wave7-art.js","cosmos-rules.js","cosmos-builds.js","cosmos-art.js","cosmos-data.js","wave7-runtime.js","build-lab.js","remote-portraits.js","app.js","card-worlds.js"];
function read(p){return fs.readFileSync(path.join(root,p),"utf8")}
function portraitSources(){
 const readList=file=>JSON.parse(read(file));
 const entries=[...readList("assets/card-art/sources.json"),...readList("assets/character-art/sources.json")];
 const local=Object.fromEntries(entries.filter(entry=>entry.source_image||entry.source_url).map(entry=>[
  "./"+entry.asset,{url:entry.source_image||entry.source_url,source:entry.source_page,credit:entry.credit,license:entry.license}
 ]));
 const jojo=Object.fromEntries(readList("assets/card-art/jojo-portrait-sources.json").map(({id,...reference})=>[id,reference]));
 const fate={};
 for(const {id,key,...entry} of readList("assets/card-art/fate-portrait-sources.json")){
  const identity=id+"--"+key;
  if(!/^fate-[a-z0-9-]+$/.test(id)||!(/^[a-z0-9-]+$/).test(key)||Object.hasOwn(fate,identity)||
   !(/^\.\/assets\/card-art\/fate\/[a-z0-9-]+\.(?:webp|jpg|png)$/.test(entry.url)||/^https:\/\//.test(entry.url))||
   !/^https:\/\//.test(entry.source)||!/^https:\/\//.test(entry.permission)||!entry.credit||!entry.license||
   !/^https:\/\//.test(entry.licenseUrl)||
   !Number.isInteger(entry.width)||entry.width<1||!Number.isInteger(entry.height)||entry.height<1||
   (entry.url.startsWith("./")&&!fs.existsSync(path.join(root,entry.url)))){
   throw Error("Origem de retrato Fate inválida: "+identity);
  }
  fate[identity]=entry;
 }
 const genshin={};
 for(const {id,key,stage,avatar} of readList("assets/card-art/genshin-portrait-sources.json")){
  const identity=id+"--"+key;
  if(!/^[a-z0-9-]+$/.test(id)||!/^[a-z0-9-]+$/.test(key)||Object.hasOwn(genshin,identity)||!(stage||avatar)){
   throw Error("Identidade de retrato Genshin inválida: "+identity);
  }
  for(const entry of [stage,avatar].filter(Boolean)){
   const localArt=/^\.\/assets\/card-art\/genshin\/[a-z0-9-]+\.(?:webp|png|jpg)$/.test(entry.url);
   const pathToAsset=localArt?path.join(root,entry.url):null;
   const fileExists=localArt&&fs.existsSync(pathToAsset);
   const provided=entry.permissionStatus==="provided-by-user";
   const providedValid=provided&&localArt&&fileExists&&
    entry.license==="Licença de redistribuição não verificada"&&!entry.permission&&!entry.licenseUrl&&
    /^[a-f0-9]{64}$/.test(entry.sha256)&&
    crypto.createHash("sha256").update(fs.readFileSync(pathToAsset)).digest("hex")===entry.sha256;
   const licensedValid=!provided&&(!entry.permissionStatus||entry.permissionStatus==="verified")&&
    [entry.licenseUrl,entry.permission].every(url=>/^https:\/\//.test(url));
   if((localArt?!fileExists:!/^https:\/\//.test(entry.url))||
    !entry.credit||!entry.license||!/^https:\/\//.test(entry.source)||
    ![entry.width,entry.height].every(value=>Number.isInteger(value)&&value>0)||
    !(providedValid||licensedValid)){
    throw Error("Origem de retrato Genshin inválida: "+identity);
   }
  }
  genshin[identity]={stage,avatar};
 }
 return "/* Fontes de retratos dos manifestos de mídia */\nwindow.T20_PORTRAIT_SOURCES="+JSON.stringify({local,jojo,fate,genshin})+";\n";
}
function assemble(){
 const cssOutput=css.map(p=>"/* "+p+" */\n"+read(p)+"\n").join("");
 const chunks=[[0,13,"site-core.bundle.js"],[13,26,"site-engine.bundle.js"],[26,js.length,"site-expansion.bundle.js"]];
 const output=[["site.min.css",cssOutput]];
 for(const [from,to,name] of chunks){
  const scripts=js.slice(from,to).map(p=>"\n/* "+p+" */\n"+read(p)+"\n").join("");
  const body=name==="site-expansion.bundle.js"?portraitSources()+scripts:scripts;
  new vm.Script(body,{filename:name});
  output.push([name,body]);
 }
 return output;
}
function main(){
 const check=process.argv.includes("--check");let errors=0;
 for(const [name,body] of assemble()){
  const pathname=path.join(root,name);
  const current=fs.existsSync(pathname)?fs.readFileSync(pathname,"utf8"):null;
  if(check){
   if(current!==body){console.error("DESATUALIZADO: "+name);errors++;}
  }else{fs.writeFileSync(pathname,body);console.log("GERADO: "+name+" ("+body.length+" caracteres)")}
 }
 if(check&&errors)process.exitCode=1;
 else if(check)console.log("Bundles consistentes.");
}
if(require.main===module)main();
module.exports={js,css,assemble};

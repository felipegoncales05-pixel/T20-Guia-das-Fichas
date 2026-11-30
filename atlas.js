/* O Sistema // T20 — Atlas Multiversal (camada de navegação; não altera fichas). */
(function(){
"use strict";
const PAGE_SIZE=24;
const DIRECTORY_PAGE_SIZE=12;
const JOJO="jojo-s-bizarre-adventure";
const ZZZ="zenless-zone-zero";
const FATE="fate";
const GENSHIN="genshin-impact";
const manhwaWorks=new Set(["the-greatest-estate-developer","swordmaster-s-youngest-son"]);
const highlights=["jojo-s-bizarre-adventure","cyberpunk","fate","honkai-star-rail","cavaleiros-do-zodiaco","uma-musume"];
const themes=window.T20_ATLAS_THEMES;
const art=window.T20_ATLAS_ART;
const zzz=window.T20_ATLAS_ZZZ;
const fate=window.T20_ATLAS_FATE;
const genshin=window.T20_ATLAS_GENSHIN;
const state={continuity:"",search:"",universe:"",classType:"",race:"",sort:"name",page:1,compare:[],faction:"",zzzLayout:"v2",fateClass:"",fateWork:"",fateLayout:"saint"};
const directoryViews=new Map();
const selectedEditions=new Map();
const filterDefaults={search:"",classType:"",race:"",sort:"name",continuity:""};
const filterMemory=new Map();
let tracenView="selection";
let cacheSource=null,cacheSize=-1,cache=[];
const {norm,groupFor}=themes;
const esc=s=>String(s??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const slug=s=>norm(s).replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"outros";
const sortBR=(a,b)=>String(a).localeCompare(String(b),"pt-BR",{sensitivity:"base",numeric:true});
function dossierMetadata(c){
  const className=String(c.info?.className||"Não informada");
  return {className,classType:className.split(/\s*[/+(]\s*/)[0].trim()||className,
    race:String(c.info?.race||"Não informada"),origin:String(c.info?.origin||"Não informada")};
}
function searchText(c,universe,metadata,...extra){
  const {className,race,origin}=metadata;
  return norm([c.name,c.id,c.universe,universe,c.label,c.excerpt,c.summary,className,race,origin,
    c.info?.role,c.info?.devotion,...(Array.isArray(c.initial)?c.initial:[]),
    ...(Array.isArray(c.techniques)?c.techniques.flatMap(t=>[t.name,t.mechanic]):[]),
    ...(Array.isArray(c.searchAliases)?c.searchAliases:[]),
    ...(Array.isArray(c.aliases)?c.aliases:[]),...extra].filter(Boolean).join(" "));
}
function createIndex(characters){
  const records=Array.isArray(characters)?characters:[];
  const seen=new Set();
  return records.filter(c=>c&&c.id&&!seen.has(c.id)&&seen.add(c.id)).map(c=>{
    const universe=groupFor(c);
    const universeSlug=slug(universe);
    const theme=themes.forWork(universeSlug,norm(c.universe));
    const faction=universeSlug===ZZZ?zzz?.factionFor(c):undefined;
    let editions=Object.entries(c.id==="goku"?(window.T20_GOKU_VARIANTS||{}):{}).map(([key,form])=>
      ({key,theme:themes.forWork(universeSlug,norm(form.universe),key),work:form.universe,
        portrait:form.portrait,label:form.label,...dossierMetadata(form)}));
    if(universeSlug===JOJO||universeSlug===ZZZ||universeSlug===FATE){
      const forms=c.id==="diego"?[
        ["normal","Scary Monsters",c],
        ["alternative","THE WORLD",window.T20_ALTERNATES?.diego?.alternative]
      ]:(window.T20_DOSSIER_VARIANTS?.[c.id]||window.T20_FATE_VARIANTS?.[c.id]||
        (universeSlug===FATE?[["principal",c._wave7?.fateClass||"Principal",c]]:[]));
      editions=forms.filter(([, ,form])=>form).map(([key,variantLabel,form])=>{
        const info=dossierMetadata(form);
        const editionFaction=faction?zzz.factionFor(form):undefined;
        const identity=universeSlug===FATE?fate?.profile(form,c.id,key):undefined;
        return {key,variantLabel,name:form.name,theme:themes.forWork(universeSlug,norm(form.universe),key),
          work:form.universe,portrait:form.portrait,label:form.label,faction:editionFaction,...info,...identity,
          search:searchText(form,universe,info,c.name,variantLabel,key,form._mega?.identity,editionFaction?.label,
            identity?.fateClass,identity?.fateAlias,identity?.fateIdentity)};
      });
    }
    const metadata=dossierMetadata(c);
    return {id:String(c.id),name:String(c.name||c.id),universe,universeSlug,theme,editions,
      record:c,work:String(c.universe||universe),portrait:c.portrait,label:c.label,number:c.number,faction,...metadata,
      isPending:c.status==="pendente",search:searchText(c,universe,metadata,
        universeSlug===JOJO?c._mega?.identity:null,faction?.label,...editions.map(edition=>edition.work))};
  });
}
function getIndex(){
  const source=window.T20_DATA?.characters||[];
  if(source!==cacheSource||source.length!==cacheSize){
    cache=createIndex(source);cacheSource=source;cacheSize=source.length;
  }
  return cache;
}
function groupIndex(items){
  const groups=new Map();
  for(const c of items){
    if(!groups.has(c.universeSlug))groups.set(c.universeSlug,{slug:c.universeSlug,name:c.universe,count:0,examples:[]});
    const group=groups.get(c.universeSlug);
    group.count++;
    if(group.examples.length<3)group.examples.push(c.name);
  }
  return Array.from(groups.values()).sort((a,b)=>b.count-a.count||sortBR(a.name,b.name));
}
function tokens(theme){
  return {"--atlas-bg":theme?.background,"--atlas-panel":theme?.panel,"--atlas-ink":theme?.ink,
    "--atlas-accent":theme?.accent,"--atlas-title":theme?.font,"--atlas-scheme":theme?.colorScheme,
    "--atlas-flare":theme?.flare};
}
function themeStyle(theme){
  return Object.entries(tokens(theme)).map(([name,value])=>name+":"+value).join(";");
}
function themeAttrs(theme){
  return ' data-atlas-theme="'+esc(theme.id)+'" data-atlas-layout="'+theme.layout+
    '" data-atlas-composition="'+theme.composition+'" style="'+esc(themeStyle(theme))+'"';
}
function applyChrome(theme,inAtlas){
  const header=document.getElementById("siteHeader");
  if(!header)return;
  if(inAtlas)header.dataset.atlasChrome=theme?.composition||"central";
  else delete header.dataset.atlasChrome;
  for(const [name,value] of Object.entries(tokens(theme))){
    if(value)header.style.setProperty(name,value);
    else header.style.removeProperty(name);
  }
}
function dossierLink(character,variant){
  const universe=groupFor(character);
  const universeSlug=slug(universe);
  const theme=themes.forWork(universeSlug,norm(character.universe),variant);
  if(universeSlug===FATE&&variant)selectedEditions.set(character.id,variant);
  const href=universeSlug===GENSHIN&&genshin?genshin.dossierReturn(character.id,variant):"#/atlas/"+encodeURIComponent(universeSlug);
  return '<a class="atlas-dossier-link"'+themeAttrs(theme)+' href="'+esc(href)+
    '"><span aria-hidden="true">◇</span><span>Atlas · '+esc(universe)+'</span><span aria-hidden="true">↗</span></a>';
}
function option(value,label,selected){
  return '<option value="'+esc(value)+'"'+(value===selected?' selected':'')+'>'+esc(label)+'</option>';
}
function dossierHref(item){
  return window.T20_CATALOG_VIEW?.dossierHref(item.id,item.key)||
    "#/"+encodeURIComponent(item.id)+(item.key?"/"+encodeURIComponent(item.key):"")+"/overview";
}
function displayEntry(item){
  const themeId=state.continuity||item.theme.id;
  const edition=item.editions.find(e=>e.theme.id===themeId);
  return edition?{...item,...edition}:item;
}
function comparisonLabel(item){
  return item.variantLabel || (item.key?item.work:item.universe);
}
function compareIndex(entry){
  return state.compare.findIndex(item=>item.id===entry.id&&item.key===entry.key);
}
function toggleComparison(entry){
  const index=compareIndex(entry);
  if(index!==-1)state.compare.splice(index,1);
  else if(state.compare.length<2)state.compare.push(entry);
  updateResults();
}
function comparisonControl(entry){
  return [...document.querySelectorAll(".atlas-directory:not([hidden]) [data-atlas-compare]")]
    .find(button=>!entry||(button.dataset.atlasCompare===entry.id&&button.dataset.atlasKey===(entry.key||"")))||
    document.querySelector(".atlas-tracen-training:not([hidden]) [data-tracen-compare]")||
    document.querySelector(".atlas-directory:not([hidden]) [data-atlas-reset]");
}
function compareCard(item){
  if(!item)return '<article class="atlas-compare-slot"><span>Espaço disponível</span><p>Adicione um dossiê ou versão pelos resultados.</p></article>';
  if(state.universe===FATE&&item.universeSlug===FATE&&fate){
    return fate.comparison(item,dossierHref(item),window.T20_CATALOG_VIEW?.portrait(item)||"");
  }
  const faction=state.universe===ZZZ?item.faction?.label:null;
  return '<article class="atlas-compare-slot"><span>'+esc(item.variantLabel||faction||comparisonLabel(item))+'</span><h3>'+esc(item.name)+'</h3>'+
    '<dl><div><dt>Classe</dt><dd>'+esc(item.className)+'</dd></div><div><dt>Raça</dt><dd>'+esc(item.race)+'</dd></div>'+
    '<div><dt>Origem</dt><dd>'+esc(item.origin)+'</dd></div></dl>'+
    '<a href="'+dossierHref(item)+'">ABRIR DOSSIÊ ↗</a></article>';
}
function renderComparison(){
  const slot=document.getElementById("atlasComparison");if(!slot)return;
  const choices=state.compare;
  if(slot.hasAttribute("data-atlas-compact-compare")){
    const open=slot.querySelector("[data-atlas-expand-compare]")?.getAttribute("aria-expanded")==="true"&&choices.length===2;
    slot.hidden=!choices.length;
    slot.innerHTML=choices.length?'<div class="atlas-compare-dock">'+
      '<strong>Comparação <span>'+choices.length+'/2</span></strong>'+
      '<ul>'+choices.map((item,index)=>'<li><span>'+esc(state.universe===FATE&&item.universeSlug===FATE?item.record.name:item.name)+(item.key?' · '+esc(comparisonLabel(item)):'')+'</span>'+
        '<button type="button" data-atlas-remove-compare="'+index+'" aria-label="Remover '+esc(item.name)+' da comparação">×</button></li>').join("")+'</ul>'+
      (choices.length===2?'<button type="button" data-atlas-expand-compare aria-expanded="'+open+
        '" aria-controls="atlasCompareDetails">Comparar fichas</button>':'')+
      '<button type="button" data-atlas-clear-compare>Limpar</button></div>'+
      (choices.length===2?'<div class="atlas-compare-details" id="atlasCompareDetails"'+(open?'':' hidden')+'>'+
        '<div class="atlas-compare-grid">'+choices.map(compareCard).join("")+'</div>'+
        '<p class="atlas-disclaimer">'+(state.universe===FATE?"Compare as informações registradas em cada dossiê.":
          "Comparação editorial de classe, raça e origem.")+'</p></div>':''):"";
    return;
  }
  slot.innerHTML='<div class="atlas-section-head"><h2>Comparação rápida</h2>'+
    (choices.length?'<button class="sys-button" type="button" data-atlas-clear-compare>LIMPAR</button>':'')+'</div>'+
    '<div class="atlas-compare-grid">'+compareCard(choices[0])+compareCard(choices[1])+'</div>'+
    '<p class="atlas-disclaimer">Comparação editorial, não de poder ou equilíbrio. A progressão e as regras de cada adaptação continuam nos dossiês e no Laboratório.</p>';
}
function renderUniverses(items){
  const slot=document.getElementById("atlasUniverseList");if(!slot)return;
  const groups=groupIndex(items).filter(group=>matchesUniverse(group.slug));
  const featured=highlights.map(id=>groups.find(group=>group.slug===id)).filter(Boolean);
  const rest=groups.filter(group=>!highlights.includes(group.slug));
  slot.innerHTML=[...featured,...rest].map(group=>{
    const theme=themes.resolve(group.slug);
    return '<a class="atlas-universe"'+themeAttrs(theme)+(featured.includes(group)?' data-atlas-featured':'')+
      ' data-atlas-portal="'+esc(group.slug)+'" href="#/atlas/'+encodeURIComponent(group.slug)+'">'+
      '<div class="atlas-portal-visual">'+art.scene(theme)+'</div>'+
      '<span class="atlas-universe-count">'+group.count+' '+(group.count===1?'dossiê':'dossiês')+'</span>'+
      '<strong>'+esc(group.name)+'</strong><span class="atlas-universe-action" aria-hidden="true">↗</span></a>';
  }).join("");
}
function matchesUniverse(slug){
  if(state.universe==="manhwa")return manhwaWorks.has(slug);
  return !state.universe||slug===state.universe;
}
function matchesWorld(c){
  return matchesUniverse(c.universeSlug)&&
    (!state.continuity||c.theme.id===state.continuity||c.editions.some(e=>e.theme.id===state.continuity));
}
function filtered(items,fateClass=state.fateClass){
  const words=norm(state.search).split(/\s+/).filter(Boolean);
  const matches=c=>(!state.classType||c.classType===state.classType)&&(!state.race||c.race===state.race)&&
    (state.universe!==ZZZ||!state.faction||c.faction?.id===state.faction)&&
    (state.universe!==FATE||((!fateClass||c.fateClasses?.includes(fateClass))&&(!state.fateWork||c.work===state.fateWork)))&&
    words.every(word=>c.search.includes(word));
  const result=items.filter(matchesWorld).flatMap(item=>{
    if((state.universe===JOJO||state.universe===ZZZ||state.universe===FATE)&&item.editions.length){
      const eligible=item.editions.filter(edition=>matches(edition)&&(!state.continuity||edition.theme.id===state.continuity));
      const persisted=state.universe===FATE?window.T20_CATALOG_VIEW?.selectedVariant(item.id):undefined;
      const key=selectedEditions.get(item.id)||persisted;
      const edition=eligible.find(candidate=>candidate.key===key)||eligible[0];
      return edition?[{...item,...edition,eligibleEditions:eligible.map(candidate=>candidate.key)}]:[];
    }
    const entry=displayEntry(item);
    return matches(entry)?[entry]:[];
  });
  result.sort((a,b)=>{
    if(state.sort==="part")return (a.theme.partNumber||Infinity)-(b.theme.partNumber||Infinity)||sortBR(a.name,b.name);
    if(state.sort==="universe")return sortBR(a.universe,b.universe)||sortBR(a.name,b.name);
    if(state.sort==="class")return sortBR(a.className,b.className)||sortBR(a.name,b.name);
    if(state.sort==="name-desc")return sortBR(b.name,a.name);
    if(state.sort==="work")return sortBR(a.work,b.work)||sortBR(a.name,b.name);
    if(state.sort==="fate-class")return sortBR(a.fateClasses?.[0],b.fateClasses?.[0])||sortBR(a.name,b.name);
    if(state.sort==="faction")return sortBR(a.faction?.label,b.faction?.label)||sortBR(a.name,b.name);
    return sortBR(a.name,b.name)||sortBR(a.universe,b.universe);
  });
  return result;
}
function resultActions(item,href,selected){
  const full=!selected&&state.compare.length>=2;
  return '<div class="atlas-result-actions"><a href="'+href+'" aria-label="Abrir ficha de '+esc(item.name)+'">VER FICHA ↗</a>'+
    '<button type="button" data-atlas-compare="'+esc(item.id)+'" data-atlas-key="'+esc(item.key||"")+'" aria-pressed="'+selected+'"'+
    ' aria-label="'+(selected?'Remover ':'Comparar ')+esc(item.name)+(selected?' da comparação':'')+'"'+
    (full?' disabled title="Remova uma escolha para adicionar outro dossiê ou versão"':'')+'>'+
    (selected?'REMOVER':'COMPARAR')+'</button></div>';
}
function portraitResult(item,href,selected,directory){
  const theme=item.theme;
  const part=theme.id.includes("/")?theme.label:item.universe;
  const portrait=window.T20_CATALOG_VIEW?.portrait(item)||"";
  const editorial=directory.partIndex;
  const register=editorial?'<div class="atlas-portrait-register"><span>'+
    esc(theme.partNumber?"Parte "+theme.partNumber+" · "+part:part)+'</span>'+
    (item.number?'<span>Dossiê '+esc(item.number)+'</span>':'')+'</div>':
    (["night-city","signalis"].includes(directory.style)&&item.number?'<div class="atlas-portrait-register">Dossiê // '+esc(item.number)+'</div>':'');
  const variants=item.eligibleEditions&&(directory.style!=="chaldea"||item.editions.length>1)?'<div class="atlas-variant-options" role="group" aria-label="Versões do dossiê">'+
    item.editions.map(edition=>'<button type="button" data-atlas-variant="'+esc(edition.key)+'" aria-pressed="'+
      (item.key===edition.key)+'"'+(item.eligibleEditions.includes(edition.key)?'':' disabled')+'>'+esc(edition.variantLabel)+'</button>').join("")+'</div>':"";
  if(directory.style==="chaldea"&&fate)return fate.card(item,{href,portrait,variants,actions:resultActions(item,href,selected),selected});
  const photo=portrait||'<span class="atlas-portrait-placeholder">'+art.emblem(theme)+'Retrato indisponível</span>';
  if(directory.style==="zzz"&&zzz)return zzz.card(item,{href,portrait:photo,variants,actions:resultActions(item,href,selected),selected});
  return '<article class="atlas-result"'+themeAttrs(theme)+' data-atlas-portrait-card data-atlas-record="'+esc(item.id)+'"'+
    (selected?' data-atlas-selected':'')+'>'+register+
    '<div class="atlas-result-portrait">'+photo+'<span class="atlas-portrait-part">'+esc(part)+'</span></div>'+
    '<div class="atlas-result-meta"><span>'+esc(item.label||part)+'</span>'+
    '<h3><a href="'+href+'">'+esc(item.name)+'</a></h3>'+
    '<p>'+esc(item.race)+' · '+esc(item.className)+'</p></div>'+variants+
    resultActions(item,href,selected)+'</article>';
}
function updateFateClassIndex(items){
  const slot=document.getElementById("atlasFateClasses");
  if(!slot)return;
  const focused=document.activeElement?.dataset.atlasFateClass;
  const fateItems=items.filter(item=>item.universeSlug===FATE);
  const eligible=filtered(fateItems,"");
  const counts=new Map();
  for(const item of fateItems){
    for(const name of item.editions.flatMap(edition=>edition.fateClasses||[]))counts.set(name,0);
  }
  for(const item of eligible){
    const classes=new Set(item.editions.filter(edition=>item.eligibleEditions?.includes(edition.key))
      .flatMap(edition=>edition.fateClasses||[]));
    for(const name of classes)counts.set(name,counts.get(name)+1);
  }
  slot.innerHTML=fate.classIndex(counts,eligible.length,state.fateClass);
  if(focused!==undefined)[...slot.querySelectorAll("[data-atlas-fate-class]")]
    .find(button=>button.dataset.atlasFateClass===focused)?.focus({preventScroll:true});
}
function updateResults(){
  const items=getIndex();
  const result=filtered(items);
  const directory=themes.resolve(state.universe).directory;
  const pageSize=directory?DIRECTORY_PAGE_SIZE:PAGE_SIZE;
  const pages=Math.max(1,Math.ceil(result.length/pageSize));
  state.page=Math.max(1,Math.min(state.page,pages));
  const pageItems=result.slice((state.page-1)*pageSize,state.page*pageSize);
  const region=document.getElementById("atlasResults");
  if(!region)return;
  region.innerHTML=pageItems.length?pageItems.map(c=>{
    const selected=compareIndex(c)!==-1;
    const theme=c.theme;
    const href=dossierHref(c);
    if(directory)return portraitResult(c,href,selected,directory);
    const attributes=state.universe?themeAttrs(theme):"";
    return '<article class="atlas-result"'+attributes+'>'+
      (state.universe?'<div class="atlas-result-ornament" aria-hidden="true">'+art.emblem(theme)+'</div>':'')+
      '<div class="atlas-result-meta"><span>'+esc(state.universe&&theme.id.includes("/")?theme.label:c.universe)+'</span>'+
      '<h3><a href="'+href+'">'+esc(c.name)+'</a></h3>'+
      '<p>'+esc(c.work)+' · '+esc(c.race)+' · '+esc(c.className)+'</p></div>'+
      resultActions(c,href,selected)+'</article>';
  }).join(""):'<p class="atlas-empty">Nenhuma ficha encontrada. Tente outro termo ou limpe os filtros.</p>';
  const count=document.getElementById("atlasResultCount");
  const total=state.universe===FATE?items.filter(item=>item.universeSlug===FATE).length:items.length;
  if(count)count.textContent=result.length+' DE '+total+' DOSSIÊS · PÁGINA '+state.page+' / '+pages;
  updateFateClassIndex(items);
  const pager=document.getElementById("atlasPager");
  if(pager)pager.innerHTML='<button type="button" data-atlas-page="-1"'+(state.page===1?' disabled':'')+'>← ANTERIOR</button>'+
    '<span>'+state.page+' / '+pages+'</span>'+
    '<button type="button" data-atlas-page="1"'+(state.page===pages?' disabled':'')+'>PRÓXIMA →</button>';
  renderComparison();
  renderTraining();
}
function worldHero(name,theme,count){
  const label=state.continuity?name:theme.label;
  const title=state.continuity?theme.label:name;
  return '<header class="atlas-hero atlas-world-hero" data-world-name="'+esc(name)+'">'+
    '<div class="atlas-world-visual">'+art.scene(theme)+'</div>'+
    '<div class="atlas-world-copy"><span class="atlas-eyebrow">'+esc(label)+'</span>'+
    '<h1 tabindex="-1">'+esc(title)+'</h1><div class="atlas-world-actions">'+
    '<button type="button" class="atlas-cta" data-atlas-jump="atlasDirectoryTitle">'+count+' '+(count===1?'dossiê':'dossiês')+' <span aria-hidden="true">↓</span></button>'+
    '</div></div></header>';
}
function directoryParts(directory,continuities,count){
  if(!continuities.length)return "";
  return '<div class="atlas-directory-parts" role="group" aria-label="'+(directory.partIndex?'Partes':'Continuidade')+'">'+
    [{id:"",label:"Todas",count},...continuities].map(part=>{
      const shortLabel=part.partNumber?"Parte "+part.partNumber:
        directory.partLabels?.[part.id.split("/").at(-1)]||part.label;
      const accessibleLabel=directory.partIndex?shortLabel+(part.partNumber?" · "+part.label:"")+
        " · "+part.count+" "+(part.count===1?"dossiê":"dossiês"):part.label;
      return '<button type="button" data-atlas-part="'+esc(part.id)+'" aria-label="'+esc(accessibleLabel)+
        '" aria-pressed="'+(state.continuity===part.id)+'">'+esc(shortLabel)+
        (directory.partIndex?'<span class="atlas-part-count" aria-hidden="true">'+part.count+'</span>':'')+'</button>';
    }).join("")+'</div>';
}
function directoryHero(name,theme,count,total,parts,view){
  const directory=theme.directory;
  const tracen=directory.style==="tracen";
  const modes=tracen?'<div class="atlas-tracen-views" role="group" aria-label="Área da Tracen">'+
    '<button type="button" data-atlas-tracen-view="selection" aria-controls="atlasDirectory" aria-pressed="'+(tracenView==="selection")+'">Seleção</button>'+
    '<button type="button" data-atlas-tracen-view="training" aria-controls="atlasTracenTraining" aria-pressed="'+(tracenView==="training")+'">Treinamento</button></div>':"";
  return '<header class="atlas-hero atlas-world-hero atlas-directory-hero" data-world-name="'+esc(name)+'">'+
    '<div class="atlas-world-visual">'+art.scene(theme)+'</div>'+
    '<div class="atlas-world-copy"><span class="atlas-eyebrow">'+esc(directory.label)+'</span>'+
    '<h1 tabindex="-1">'+esc(directory.title||name)+'</h1><p>'+esc(directory.description)+'</p>'+parts+'</div>'+
    '<div class="atlas-directory-tools"><button type="button" class="atlas-directory-count" data-atlas-jump="atlasDirectoryTitle">'+
    '<span data-atlas-world-count>'+count+' '+(count===1?'dossiê':'dossiês')+'</span><span>Acervo · '+total+' fichas</span></button>'+modes+
    directoryViewControls(view,tracen&&tracenView==="training")+'</div></header>';
}
function directoryViewControls(view,hidden=false){
  return '<div class="atlas-directory-views" role="group" aria-label="Modo de exibição"'+(hidden?' hidden':'')+'>'+
    '<button type="button" data-atlas-view-switch="gallery" aria-controls="atlasResults" aria-pressed="'+(view==="gallery")+'"><span aria-hidden="true">▦</span> Galeria</button>'+
    '<button type="button" data-atlas-view-switch="list" aria-controls="atlasResults" aria-pressed="'+(view==="list")+'"><span aria-hidden="true">≡</span> Lista</button></div>';
}
function centralHero(count,universes,isManhwa){
  return '<header class="atlas-hero atlas-central-hero">'+
    '<div class="atlas-central-visual">'+art.starMap()+'</div>'+
    '<div class="atlas-central-copy"><span class="atlas-eyebrow">Arquivo de Tormenta20</span>'+
    '<h1 tabindex="-1">'+(isManhwa?'Manhwa':'Atlas <em>Multiversal</em>')+'</h1>'+
    '<p>'+(isManhwa?'Explore os dossiês por obra.':'Escolha um universo ou encontre uma ficha no acervo.')+'</p>'+
    '<div class="atlas-hero-actions"><button type="button" class="atlas-cta" data-atlas-jump="atlasUniverseTitle">Explorar universos <span aria-hidden="true">↓</span></button>'+
    '<button type="button" class="atlas-cta atlas-cta-secondary" data-atlas-jump="atlasDirectoryTitle">Buscar fichas</button></div></div>'+
    '<div class="atlas-stats"><span><strong>'+count+'</strong> dossiês</span><span><strong>'+universes+'</strong> universos</span></div></header>';
}
function updateContinuity(){
  const shell=document.querySelector(".atlas-shell[data-atlas-theme]");
  if(!shell)return;
  const theme=themes.resolve(state.continuity||state.universe);
  shell.dataset.atlasTheme=theme.id;
  shell.dataset.atlasLayout=theme.layout;
  shell.dataset.atlasComposition=theme.composition;
  shell.style.cssText=themeStyle(theme);
  const previous=shell.querySelector(".atlas-world-hero");
  const name=previous.dataset.worldName;
  const title=state.continuity?theme.label:theme.directory?.title||name;
  const count=getIndex().filter(matchesWorld).length;
  if(theme.directory?.style==="chaldea"){
    previous.querySelector(".atlas-world-visual svg").outerHTML=art.scene(theme);
  }else if(theme.directory?.style==="zzz"){
    previous.querySelector("h1").textContent=title;
  }else if(theme.directory){
    previous.querySelector("h1").textContent=title;
    previous.querySelector(".atlas-world-visual").innerHTML=art.scene(theme);
    previous.querySelector("[data-atlas-world-count]").textContent=count+" "+(count===1?"dossiê":"dossiês");
    for(const button of shell.querySelectorAll("[data-atlas-part]")){
      button.setAttribute("aria-pressed",String(button.dataset.atlasPart===state.continuity));
    }
  }else previous.outerHTML=worldHero(name,theme,count);
  document.title=(state.universe===FATE?"Chaldea Saint Graph Archive":title)+" // O Sistema · T20";
  applyChrome(theme,true);
}
function selectContinuity(value){
  state.continuity=value;
  const select=document.getElementById("atlasContinuity");
  if(select)select.value=value;
  updateContinuity();
}
function selectFaction(value){
  state.faction=value;
  const shell=document.querySelector(".zzz-v2-section");
  if(!shell)return;
  const select=shell.querySelector("#atlasZzzFaction");
  select.value=value;
  shell.dataset.zzzFaction=value;
  shell.querySelector("[data-zzz-faction-label]").textContent=select.selectedOptions[0].textContent;
  for(const button of shell.querySelectorAll("[data-atlas-zzz-faction]")){
    button.setAttribute("aria-pressed",String(button.dataset.atlasZzzFaction===value));
  }
}
function renderTraining(){
  const slot=document.querySelector(".atlas-tracen-training:not([hidden])");
  if(!slot)return;
  window.T20_ATLAS_TRACEN?.render(slot,getIndex().filter(item=>item.universeSlug==="uma-musume"),{
    isCompared:item=>compareIndex(item)!==-1,
    canCompare:item=>compareIndex(item)!==-1||state.compare.length<2,
    toggleCompare:toggleComparison
  });
}
function setTracenView(view){
  tracenView=view;
  const shell=document.querySelector('.atlas-shell[data-atlas-directory="tracen"]');
  if(!shell)return;
  const training=view==="training";
  shell.querySelector("#atlasDirectory").hidden=training;
  shell.querySelector(".atlas-tracen-training").hidden=!training;
  shell.querySelector(".atlas-directory-views").hidden=training;
  for(const button of shell.querySelectorAll("[data-atlas-tracen-view]")){
    button.setAttribute("aria-pressed",String(button.dataset.atlasTracenView===view));
  }
  renderTraining();
}
function render(root,requestedSlug,routeParts=[]){
  const items=getIndex(),groups=groupIndex(items);
  const nextSlug=requestedSlug==="j-pop-cantora-japonesa"?"ado":String(requestedSlug||"");
  if(state.universe!==nextSlug){
    const wasFate=state.universe===FATE, nextFate=nextSlug===FATE;
    if(wasFate!==nextFate){
      filterMemory.set(wasFate,Object.fromEntries(Object.keys(filterDefaults).map(key=>[key,state[key]])));
      Object.assign(state,filterMemory.get(nextFate)||filterDefaults);
    }
    if(!nextFate)state.continuity="";
  }
  state.universe=nextSlug==="manhwa"||groups.some(g=>g.slug===nextSlug)?nextSlug:"";
  if(state.universe!==JOJO&&state.sort==="part")state.sort="name";
  if((state.universe!==ZZZ&&state.sort==="faction")||
      (state.universe!==ZZZ&&state.universe!==FATE&&state.sort==="name-desc")||
      (state.universe!==FATE&&["work","fate-class"].includes(state.sort)))state.sort="name";
  state.page=1;
  document.body.removeAttribute("data-theme");
  document.body.removeAttribute("data-world");
  document.body.removeAttribute("data-art");
  document.body.removeAttribute("data-family");
  document.body.removeAttribute("data-pattern");
  document.body.removeAttribute("data-finish");
  document.body.removeAttribute("data-lineage");
  document.body.removeAttribute("data-variant");
  document.body.style.removeProperty("--char-color");
  document.body.style.removeProperty("--art-accent");
  document.body.style.removeProperty("--art-dark");
  const selected=groups.find(g=>g.slug===state.universe);
  const theme=selected?themes.resolve(selected.slug):null;
  const directory=theme?.directory;
  if(directory?.style==="genshin-menu"&&genshin){
    applyChrome(theme,true);
    genshin.render(root,items.filter(item=>item.universeSlug===GENSHIN),routeParts,themeAttrs(theme));
    return;
  }
  genshin?.leave();
  const isZzz=directory?.style==="zzz"&&zzz;
  const isFate=directory?.style==="chaldea"&&fate;
  const view=directoryViews.get(state.universe)||"gallery";
  const isManhwa=state.universe==="manhwa";
  const worldItems=items.filter(c=>matchesUniverse(c.universeSlug));
  const factions=isZzz?zzz.factionCounts(worldItems):[];
  const works=isFate?[...new Set(worldItems.flatMap(item=>item.editions.map(edition=>edition.work)))].sort(sortBR):[];
  const continuities=directory?.partIndex?themes.partsFor(JOJO).map(part=>({...part,
    count:worldItems.filter(item=>item.theme.id===part.id||item.editions.some(edition=>edition.theme.id===part.id)).length
  })):[...new Map((selected?worldItems:[])
    .flatMap(c=>[c.theme,...c.editions.map(e=>e.theme)])
    .filter(theme=>theme.id.includes("/")).map(theme=>[theme.id,theme])).values()].sort((a,b)=>sortBR(a.label,b.label));
  document.title=(isFate?"Chaldea Saint Graph Archive":selected?.name||(isManhwa?"Manhwa":"Atlas Multiversal"))+" // O Sistema · T20";
  applyChrome(theme,true);
  const filterItems=directory?worldItems:items;
  const classes=[...new Set([state.classType,...filterItems.flatMap(c=>[c.classType,...c.editions.map(e=>e.classType)])])].filter(Boolean).sort(sortBR);
  const races=[...new Set([state.race,...filterItems.flatMap(c=>[c.race,...c.editions.map(e=>e.race)])])].filter(Boolean).sort(sortBR);
  const parts=directory&&!isFate?directoryParts(directory,continuities,selected.count):"";
  const hero=isZzz?zzz.hero(selected.name,selected.count,factions.find(faction=>faction.id===state.faction)?.label||"Todas as facções"):
    isFate?fate.hero(selected.count,worldItems.reduce((sum,item)=>sum+Math.max(0,item.editions.length-1),0),works.length,art.scene(theme)):
    directory?directoryHero(selected.name,theme,selected.count,items.length,directory.partIndex?"":parts,view):
    selected?worldHero(selected.name,theme,selected.count):
    centralHero(worldItems.length,isManhwa?manhwaWorks.size:groups.length,isManhwa);
  const directoryAttrs=directory?' data-atlas-directory="'+directory.style+'" data-atlas-view="'+view+'"':"";
  const tracen=directory?.style==="tracen";
  const training=tracen&&tracenView==="training";
  const jojoRoute=directory?.partIndex?'<div class="atlas-jojo-route" aria-label="Traçado da Steel Ball Run">'+
    '<strong>Steel Ball Run</strong><span>San Diego</span><span>Nova York</span></div>':"";
  root.innerHTML='<div class="atlas-shell'+(isZzz?' zzz-v2-section':isFate?' fate-archive-root':'')+'"'+(theme?themeAttrs(theme):"")+directoryAttrs+
    (isFate?' data-fate-layout="'+state.fateLayout+'"':"")+
    (isZzz?' data-zzz-layout="'+state.zzzLayout+'" data-zzz-faction="'+esc(state.faction)+'"':'')+'><div class="atlas-container">'+
    '<nav class="atlas-trail" aria-label="Navegação do Atlas"><a href="'+
    (state.universe?'#/atlas':'#/')+'" class="back-link">← '+(state.universe?'Voltar ao Atlas':'Guia das fichas')+'</a>'+
    '<div class="atlas-shortcuts"><a href="#/laboratorio">Laboratório</a><a href="#/arquivo">Fontes e revisões</a></div></nav>'+hero+jojoRoute+
    (isZzz?zzz.factions(factions,selected.count,state.faction):isFate?'<div id="atlasFateClasses"></div>':directory?.partIndex?parts:"")+
    (selected?'':'<section class="atlas-universe-section" aria-labelledby="atlasUniverseTitle">'+
      '<div class="atlas-section-head"><h2 id="atlasUniverseTitle" tabindex="-1">Universos</h2></div>'+
      '<div class="atlas-universe-grid" id="atlasUniverseList"></div></section>')+
    '<section class="atlas-directory" id="atlasDirectory" aria-labelledby="atlasDirectoryTitle"'+(training?' hidden':'')+'><div class="atlas-section-head">'+
    '<h2 id="atlasDirectoryTitle" tabindex="-1">'+(tracen?'Seleção de corredoras':isFate?'Registros de manifestações':'Dossiês')+'</h2></div>'+
    '<div class="atlas-dossier-index"><div class="atlas-controls"><label class="atlas-search">Buscar ficha'+
    '<input type="search" id="atlasSearch" aria-keyshortcuts="/" autocomplete="off" placeholder="Nome, classe ou técnica" value="'+esc(state.search)+'"></label>'+
    '<label>Universo<select id="atlasUniverse">'+option("","Todos os universos",state.universe)+
       (isManhwa?option("manhwa","Manhwa · 2 obras",state.universe):"")+
       groups.map(g=>option(g.slug,g.name+" ("+g.count+")",state.universe)).join("")+'</select></label>'+
    (continuities.length?'<label>Continuidade<select id="atlasContinuity">'+
      option("",directory?"Todas":"Todas as continuidades",state.continuity)+continuities
        .map(part=>option(part.id,part.label,state.continuity)).join("")+'</select></label>':'')+
    (isFate?'<label>Obra<select id="atlasFateWork">'+option("","Todas as obras",state.fateWork)+
      works.map(work=>option(work,work,state.fateWork)).join("")+'</select></label>':'')+
    (isZzz?'<label>Facção<select id="atlasZzzFaction">'+option("","Todas as facções",state.faction)+
      factions.map(faction=>option(faction.id,faction.label,state.faction)).join("")+'</select></label>':'')+
    '<label>'+(isFate?'Classe T20':'Classe')+'<select id="atlasClass">'+option("",directory?"Todas":"Todas as classes",state.classType)+
       classes.map(c=>option(c,c,state.classType)).join("")+'</select></label>'+
    '<label>'+(isFate?'Raça T20':'Raça')+'<select id="atlasRace">'+option("",directory?"Todas":"Todas as raças",state.race)+
       races.map(c=>option(c,c,state.race)).join("")+'</select></label>'+
    '<label>Ordenar<select id="atlasSort">'+option("name","Nome A–Z",state.sort)+
      (directory?.partIndex?option("part","Ordem das partes",state.sort):"")+
      (isZzz?option("name-desc","Nome Z–A",state.sort)+option("faction","Facção",state.sort):
        isFate?option("name-desc","Nome Z–A",state.sort)+option("work","Obra",state.sort)+option("fate-class","Classe Fate",state.sort):
        option("universe","Universo",state.sort))+
      option("class",isFate?"Classe T20":"Classe",state.sort)+'</select></label></div>'+
    (isZzz?zzz.controls(state.zzzLayout,directoryViewControls(view)):isFate?fate.controls(state.fateLayout,directoryViewControls(view)):"")+
    '<div class="atlas-records"><div class="atlas-results-head"><span id="atlasResultCount" role="status" aria-live="polite"></span>'+
    '<button type="button" data-atlas-reset>Limpar filtros</button></div>'+
    '<div class="atlas-results" id="atlasResults"></div><nav class="atlas-pager" id="atlasPager" aria-label="Paginação dos personagens"></nav></div></div></section>'+
    (tracen?'<section class="atlas-tracen-training" id="atlasTracenTraining" aria-label="Painel de treinamento"'+(training?'':' hidden')+'></section>':'')+
    '<section class="atlas-compare" id="atlasComparison" aria-label="Comparação de personagens"'+
    (directory?' data-atlas-compact-compare hidden':'')+'></section>'+
    '</div></div>';
  if(state.continuity)updateContinuity();
  renderUniverses(items);
  updateResults();
}
document.addEventListener("input",event=>{
  if(event.target.id==="atlasSearch"){
    state.search=event.target.value;state.page=1;updateResults();
  }
});
document.addEventListener("focusin",event=>{
  const target=event.target;
  const dock=target.closest(".atlas-shell[data-atlas-directory]")?.querySelector("[data-atlas-compact-compare]:not([hidden])");
  if(!dock||dock.contains(target))return;
  // Aguarda a rolagem nativa do foco antes de medir a sobreposição da barra.
  requestAnimationFrame(()=>{
    if(document.activeElement!==target||dock.hidden)return;
    const focus=target.getBoundingClientRect();
    const bar=dock.getBoundingClientRect();
    const inset=8;
    if(focus.bottom>bar.top-inset&&focus.top<bar.bottom&&focus.right>bar.left&&focus.left<bar.right){
      window.scrollBy({top:focus.bottom-bar.top+inset,behavior:"instant"});
    }
  });
});
document.addEventListener("change",event=>{
  const id=event.target.id;
  if(id==="atlasUniverse"){
    const chosen=event.target.value;
    const target="#/atlas"+(chosen?"/"+encodeURIComponent(chosen):"");
    if(location.hash===target){state.universe=chosen;state.page=1;renderUniverses(getIndex());updateResults()}
    else location.hash=target;
  }
  if(id==="atlasContinuity"||id==="atlasClass"||id==="atlasRace"||id==="atlasSort"||id==="atlasZzzFaction"||id==="atlasFateWork"){
    if(id==="atlasContinuity")selectContinuity(event.target.value);
    if(id==="atlasClass")state.classType=event.target.value;
    if(id==="atlasRace")state.race=event.target.value;
    if(id==="atlasSort")state.sort=event.target.value;
    if(id==="atlasZzzFaction")selectFaction(event.target.value);
    if(id==="atlasFateWork")state.fateWork=event.target.value;
    state.page=1;updateResults();
  }
});
document.addEventListener("click",event=>{
  if(!location.hash.startsWith("#/atlas"))return;
  const target=event.target.closest("[data-atlas-compare],[data-atlas-clear-compare],[data-atlas-remove-compare],"+
    "[data-atlas-expand-compare],[data-atlas-page],[data-atlas-reset],[data-atlas-jump],[data-atlas-part],"+
    "[data-atlas-view-switch],[data-atlas-tracen-view],[data-atlas-variant],[data-atlas-zzz-faction],[data-atlas-zzz-layout],"+
    "[data-atlas-fate-class],[data-atlas-fate-layout]");
  if(!target||target.disabled)return;
  if(target.hasAttribute("data-atlas-fate-class")){
    state.fateClass=target.dataset.atlasFateClass;state.page=1;updateResults();
  }else if(target.hasAttribute("data-atlas-fate-layout")){
    const shell=target.closest(".fate-archive-root");
    state.fateLayout=target.dataset.atlasFateLayout;
    shell.dataset.fateLayout=state.fateLayout;
    for(const button of shell.querySelectorAll("[data-atlas-fate-layout]")){
      button.setAttribute("aria-pressed",String(button===target));
    }
  }else if(target.hasAttribute("data-atlas-zzz-layout")){
    const shell=target.closest(".zzz-v2-section");
    state.zzzLayout=target.dataset.atlasZzzLayout;
    shell.dataset.zzzLayout=state.zzzLayout;
    for(const button of shell.querySelectorAll("[data-atlas-zzz-layout]")){
      button.setAttribute("aria-pressed",String(button===target));
    }
  }else if(target.hasAttribute("data-atlas-zzz-faction")){
    selectFaction(target.dataset.atlasZzzFaction);
    state.page=1;updateResults();
  }else if(target.hasAttribute("data-atlas-tracen-view")){
    setTracenView(target.dataset.atlasTracenView);
  }else if(target.hasAttribute("data-atlas-view-switch")){
    const shell=target.closest(".atlas-shell[data-atlas-directory]");
    const view=target.dataset.atlasViewSwitch;
    directoryViews.set(state.universe,view);
    shell.dataset.atlasView=view;
    for(const button of shell.querySelectorAll("[data-atlas-view-switch]")){
      button.setAttribute("aria-pressed",String(button===target));
    }
  }else if(target.hasAttribute("data-atlas-part")){
    if(state.continuity===target.dataset.atlasPart)return;
    selectContinuity(target.dataset.atlasPart);
    state.page=1;updateResults();
  }else if(target.hasAttribute("data-atlas-jump")){
    const heading=document.getElementById(target.dataset.atlasJump);
    if(heading?.closest("#atlasDirectory[hidden]"))setTracenView("selection");
    heading?.focus({preventScroll:true});
    heading?.scrollIntoView({block:"start"});
  }else if(target.hasAttribute("data-atlas-variant")){
    const id=target.closest("[data-atlas-record]")?.dataset.atlasRecord;
    const key=target.dataset.atlasVariant;
    if(!id||target.getAttribute("aria-pressed")==="true")return;
    selectedEditions.set(id,key);
    updateResults();
    [...document.querySelectorAll("[data-atlas-record]")].find(card=>card.dataset.atlasRecord===id)
      ?.querySelector('[data-atlas-variant][aria-pressed="true"]')?.focus({preventScroll:true});
  }else if(target.hasAttribute("data-atlas-compare")){
    const id=target.getAttribute("data-atlas-compare");
    const item=getIndex().find(c=>c.id===id);
    if(!item)return;
    const edition=item.editions.find(form=>form.key===target.dataset.atlasKey);
    const entry=edition?{...item,...edition}:item;
    toggleComparison(entry);
    comparisonControl(entry)?.focus({preventScroll:true});
  }else if(target.hasAttribute("data-atlas-expand-compare")){
    const open=target.getAttribute("aria-expanded")==="true";
    target.setAttribute("aria-expanded",String(!open));
    document.getElementById("atlasCompareDetails").hidden=open;
  }else if(target.hasAttribute("data-atlas-remove-compare")){
    const [removed]=state.compare.splice(Number(target.dataset.atlasRemoveCompare),1);
    updateResults();
    const remaining=document.querySelector("[data-atlas-remove-compare]");
    (remaining||comparisonControl(removed))?.focus();
  }else if(target.hasAttribute("data-atlas-clear-compare")){
    state.compare=[];updateResults();
    comparisonControl()?.focus();
  }else if(target.hasAttribute("data-atlas-page")){
    state.page+=Number(target.getAttribute("data-atlas-page"));
    updateResults();
    const heading=document.getElementById("atlasDirectoryTitle");
    heading?.focus({preventScroll:true});
    heading?.scrollIntoView({block:"start"});
  }else if(target.hasAttribute("data-atlas-reset")){
    state.search="";state.classType="";state.race="";state.sort="name";state.page=1;
    selectContinuity("");
    if(state.universe===ZZZ)selectFaction("");
    if(state.universe===FATE){state.fateClass="";state.fateWork="";}
    ["atlasSearch","atlasContinuity","atlasClass","atlasRace","atlasSort","atlasFateWork"].forEach(id=>{
      const select=document.getElementById(id);if(select)select.value=id==="atlasSort"?"name":"";
    });
    updateResults();
  }
});
window.T20_ATLAS={render,createIndex,groupFor,groupIndex,dossierLink,leave:()=>{genshin?.leave();applyChrome(null,false)}};
})();

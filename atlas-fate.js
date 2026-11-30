/* Chaldea: apresentação e classificação. O Atlas mantém busca, estado e navegação. */
(function(){
"use strict";
const {norm}=window.T20_ATLAS_THEMES;
const escape=value=>String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const classes=[
  ["Saber","⚔"],["Archer","➶"],["Lancer","⟐"],["Rider","♞"],
  ["Caster","✧"],["Assassin","◇"],["Berserker","✹"],["Ruler","♜"],
  ["Avenger","◆"],["Shielder","⬡"],["Alter Ego","◈"],["Moon Cancer","☾"],
  ["Foreigner","✷"],["Pretender","◬"],["Beast","✺"]
];
const icons=new Map(classes);
const layouts=[["saint","A · Saint Graph"],["database","B · Chaldea Database"],["spirit","C · Spirit Origin"]];
let specsSource, specs;
function profile(form,id,key){
  if(specsSource!==window.T20_WAVE7_ALT_SPECS||!specs){
    specsSource=window.T20_WAVE7_ALT_SPECS;
    specs=new Map((specsSource||[]).map(spec=>[spec.parentId+"--"+spec.key,spec]));
  }
  const spec=specs.get(id+"--"+key);
  const registeredClass=spec?.servantClass||form._wave7?.fateClass||"";
  const classMatches=classes.filter(([name])=>new RegExp("\\b"+norm(name)+"\\b").test(norm(registeredClass))).map(([name])=>name);
  const classesForForm=classMatches.length?classMatches:
    classes.find(([name])=>norm(name)===key)?.slice(0,1)||
    (icons.has(form._wave7?.fateClass)?[form._wave7.fateClass]:[]);
  const fateClass=classMatches.length?registeredClass:classesForForm[0]||registeredClass;
  return {fateClass,fateClasses:classesForForm,fateAlias:fateClass===registeredClass?"":registeredClass,
    fateIdentity:spec?.identity||form.label?.split(" // ").at(-1)};
}
function classIndex(counts,total,selected){
  return '<section class="fate-class-index" aria-labelledby="fateClassTitle">'+
    '<h2 id="fateClassTitle">Índice por classe de Servo</h2><div role="group" aria-labelledby="fateClassTitle">'+
    [["","✦",total],...classes.filter(([name])=>counts.has(name)).map(([name,icon])=>[name,icon,counts.get(name)])]
      .map(([name,icon,count])=>'<button type="button" data-atlas-fate-class="'+escape(name)+'" aria-pressed="'+
      (selected===name)+'" aria-label="'+escape(name||"Todas")+' · '+count+' '+(count===1?'dossiê':'dossiês')+
      '"><span aria-hidden="true">'+icon+'</span><strong>'+escape(name||"Todas")+
      '</strong><small aria-hidden="true">'+count+'</small></button>').join("")+'</div></section>';
}
function hero(count,forms,works,scene){
  return '<header class="atlas-hero atlas-world-hero fate-hero" data-world-name="Fate">'+
    '<div class="fate-hero-band"><span>Chaldea Security Organization / Spirit Origin Database</span><span>Fate · Atlas T20</span></div>'+
    '<div class="fate-hero-copy"><span class="fate-eyebrow">Arquivo dos Espíritos Heroicos · Fate</span>'+
    '<h1 tabindex="-1">Chaldea <span>Saint Graph Archive</span></h1>'+
    '<p>Consulte classes, obras e manifestações de Fate e acesse os dossiês jogáveis de Tormenta20.</p>'+
    '<dl class="fate-hero-stats"><div><dt>Dossiês</dt><dd>'+count+'</dd></div>'+
    '<div><dt>Formas adicionais</dt><dd>'+forms+'</dd></div><div><dt>Obras cadastradas</dt><dd>'+works+'</dd></div></dl></div>'+
    '<div class="atlas-world-visual fate-astrolabe" aria-hidden="true">'+scene+'<span>Spirit Origin<br>Chaldea</span></div></header>';
}
function controls(layout,viewControls){
  return '<div class="fate-toolbar"><div class="fate-layouts" role="group" aria-label="Estilo dos cards">'+
    layouts.map(([id,label])=>'<button type="button" data-atlas-fate-layout="'+id+'" aria-controls="atlasResults" aria-pressed="'+
      (layout===id)+'">'+label+'</button>').join("")+'</div>'+viewControls+'</div>';
}
function medallion(item){
  return '<span class="fate-seal" aria-hidden="true">'+(icons.get(item.fateClasses?.[0])||"✦")+'</span>';
}
function dossierPoster(item){
  const poster=item.portrait?.fallback;
  if(typeof poster!=="string"||!poster.startsWith("data:image/svg+xml;charset=utf-8,"))return "";
  return '<img class="fate-dossier-poster" src="'+escape(poster)+'"'+
    ' alt="Pôster editorial do dossiê de '+escape(item.name)+' · '+escape(item.variantLabel||item.fateClass)+
    ' (arte simbólica, não é retrato do Servo)" width="600" height="840" loading="lazy" decoding="async">';
}
function media(item,portrait){
  const initials=item.name.split(/[\\s—]+/).slice(0,2).map(word=>Array.from(word)[0]).join("");
  const credit=portrait&&window.T20_CATALOG_VIEW?.fatePortraitCredit?.(item.id,item.key);
  const poster=portrait?"":dossierPoster(item);
  return '<figure class="fate-portrait"><div class="fate-portrait-stage">'+portrait+poster+
    '<div class="fate-reserve" role="img" aria-label="Retrato pendente de '+escape(item.name)+' · '+escape(item.fateClass)+
    '"><span aria-hidden="true">'+escape(initials)+'</span><small aria-hidden="true">Retrato pendente</small></div>'+
    (poster?'<span class="fate-dossier-poster-label" aria-hidden="true">PÔSTER EDITORIAL DO DOSSIÊ</span>':"")+
    '</div><figcaption>'+escape(item.fateClass||"Classe Fate não cadastrada")+'</figcaption>'+
    (credit?'<span class="fate-art-credit">'+credit+'</span>':"")+'</figure>';
}
function details(item,compare=false){
  return '<dl class="fate-data"><div><dt>Classe T20</dt><dd>'+escape(item.className)+'</dd></div>'+
    '<div><dt>Raça T20</dt><dd>'+escape(item.race)+'</dd></div>'+
    (compare?'<div><dt>Origem T20</dt><dd>'+escape(item.origin)+'</dd></div>':"")+'</dl>';
}
function card(item,{href,portrait,variants,actions,selected}){
  return '<article class="atlas-result fate-card" data-atlas-record="'+escape(item.id)+'" data-fate-key="'+escape(item.key)+
    '"'+(selected?' data-atlas-selected':'')+'>'+
    '<header class="fate-card-register"><span>Spirit Origin</span><span>'+escape(item.work)+'</span></header>'+
    media(item,portrait)+
    '<div class="fate-card-name">'+medallion(item)+'<div><h3><a href="'+href+'">'+escape(item.record.name)+'</a></h3>'+
    '<p>'+escape(item.variantLabel)+(item.fateIdentity&&item.fateIdentity!==item.variantLabel?' · '+escape(item.fateIdentity):"")+
    '</p></div></div>'+
    '<div class="fate-card-drawer">'+variants+details(item)+actions+'</div></article>';
}
function comparison(item,href,portrait){
  return '<article class="atlas-compare-slot fate-compare-entry">'+media(item,portrait)+
    '<div><h3>'+escape(item.record.name)+'</h3><p>'+escape(item.variantLabel)+' · '+escape(item.work)+'</p>'+
    details(item,true)+'<a href="'+href+'">ABRIR DOSSIÊ ↗</a></div></article>';
}
window.T20_ATLAS_FATE={profile,classIndex,hero,controls,card,comparison,layouts};
})();

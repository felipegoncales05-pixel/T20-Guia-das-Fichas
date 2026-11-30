/* Menu de Teyvat. A estrutura visual é a do V1 anexado ao brief. */
(function(){
"use strict";
const route="#/atlas/genshin-impact";
const tabs=[
  ["attributes","Atributos"],["weapon","Arma"],["artifact","Artefatos"],
  ["constellation","Constelação"],["talents","Talentos"],["profile","Perfil"]
];
const franchise={
  "cx-raiden-shogun":{element:"Electro",region:"Inazuma",weapon:"Lança",stars:5,
    source:"https://genshin.hoyoverse.com/en/news/detail/104016"},
  "cx-xiao":{element:"Anemo",region:"Liyue",weapon:"Lança",stars:5,
    source:"https://genshin.hoyoverse.com/en/news/detail/8642"}
};
const icons={
  search:'<circle cx="10.8" cy="10.8" r="7"/><path d="m16 16 5 5"/>',
  attributes:'<path d="M4 19V9M10 19V5M16 19v-8M22 19V3"/>',
  weapon:'<path d="m4 20 5-5M7 18l-2-2M9 15 11-11 4-2-2 4L9 17M4 20l-2 2"/>',
  artifact:'<path d="M12 2 3 10l9 12 9-12-9-8Z M3 10h18 M12 2l5 8-5 12-5-12 5-8Z"/>',
  constellation:'<circle cx="5" cy="5" r="2"/><circle cx="20" cy="7" r="2"/><circle cx="11" cy="18" r="2"/><path d="m7 6 11 1M19 9l-7 7M10 17 5 7"/>',
  talents:'<path d="m12 2 2.7 7.3L22 12l-7.3 2.7L12 22l-2.7-7.3L2 12l7.3-2.7z"/>',
  profile:'<circle cx="12" cy="8" r="4"/><path d="M4 22v-3a8 8 0 0 1 16 0v3"/>'
};
const sigil='<svg viewBox="0 0 400 400"><circle cx="200" cy="200" r="126"/><circle cx="200" cy="200" r="108" stroke-dasharray="2 9"/><circle cx="200" cy="200" r="76"/><path d="M200 42L336 278H64L200 42Z M200 358L64 122H336L200 358Z"/></svg>';
const points=[[50,132],[96,40],[142,73],[192,32],[221,105],[159,155]];
const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const api=()=>window.T20_CATALOG_VIEW;
const official=id=>franchise[id]||{};
const icon=key=>'<span class="gs-glyph"><svg viewBox="0 0 24 24" aria-hidden="true">'+icons[key]+'</svg></span>';
const href=(id,key,tab,level)=>[route,id,key,tab,level].map((part,i)=>i?encodeURIComponent(part):part).join("/");
const remembered=new Map();
const failedMedia=new Set();
let session;
function mediaFor(id,key){
  return window.T20_PORTRAIT_SOURCES?.genshin?.[id+"--"+key];
}
function dossierReturn(id,key="principal"){
  return remembered.get(id+"--"+key)||href(id,key,tabs[0][0],1);
}
function row(label,value){
  return '<div class="gs-stat-row"><dt>'+esc(label)+'</dt><dd>'+esc(value??"Não informado")+'</dd></div>';
}
const rows=entries=>'<dl class="gs-stat-list">'+entries.map(([label,value])=>row(label,value)).join("")+'</dl>';
const note=copy=>'<p class="gs-info-note">'+esc(copy)+'</p>';
const sub=copy=>'<h2 class="gs-subheading">'+esc(copy)+'</h2>';
const cta=(state,tab,label,extra="")=>'<a class="gs-cta '+extra+'" href="'+
  api().dossierHref(state.record.id,state.key,tab)+'">'+esc(label)+' <span aria-hidden="true">↗</span></a>';
function stars(count){
  return count?'<div class="gs-stars" aria-label="Raridade em Genshin Impact: '+count+' estrelas">'+
    '<span aria-hidden="true">'+'✦'.repeat(count)+'</span></div>':"";
}
const longList=items=>'<ul class="gs-links">'+items.map(item=>'<li>'+esc(item)+'</li>').join("")+'</ul>';
const safeLink=(url,label)=>/^https:\/\//.test(url)?
  '<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+' ↗</a>':esc(label);
function levelPicker(level){
  return '<label for="gs-level">Nível T20</label><select id="gs-level" class="gs-level-select">'+
    Array.from({length:12},(_,i)=>'<option value="'+(i+1)+'"'+(i+1===level?' selected':'')+'>'+(i+1)+'</option>').join("")+'</select>';
}
function attributes(state){
  const {record,meta,level}=state;
  const stats=api().statsAt(record,level);
  const values=keys=>keys.map(key=>stats.attributes[key]??"—").join(" / ");
  return '<div class="gs-rankline"><strong>Genshin Impact'+(meta.element?' · '+esc(meta.element):"")+
    '</strong><small>'+esc(meta.region||"Nação não informada")+'</small></div>'+
    '<div class="gs-progress" aria-hidden="true" style="--level-progress:'+(level/12*100)+'%"><span></span></div>'+
    rows([["Classe T20",record.info.className],["Raça T20",record.info.race],["Origem T20",record.info.origin],
      ["FOR / DES / CON",values(["FOR","DES","CON"])],["INT / SAB / CAR",values(["INT","SAB","CAR"])],
      ["PV / PM / Defesa",stats.pv+" / "+stats.pm+" / "+stats.defense],["Deslocamento",stats.move]])+
    '<div class="gs-rankline gs-row-control">'+levelPicker(level)+'</div>'+
    cta(state,"progression","Detalhes da build","gs-detail-btn secondary")+
    '<p class="gs-info-desc">'+esc(record.excerpt)+'</p>'+note(stats.explanation)+cta(state,"overview","Ver ficha T20");
}
function weapon(state){
  const {record,meta}=state;
  const attack=record.attacks?.[0];
  const gear=record.gear?.find(item=>item.name===attack?.name);
  return sub("Arma em Genshin Impact")+rows([["Especialidade original",meta.weapon]])+
    '<div class="gs-gear-grid"><div class="gs-gear-slot gs-weapon-emblem" aria-hidden="true">⚔</div></div>'+
    sub("Equipamento e ataque inicial em Tormenta20")+
    rows([["Arma T20",attack?.name],["Ataque",attack?.test],["Dano",attack?.damage],["Gasto",attack?.cost]])+
    '<p class="gs-info-desc">'+esc(attack?.detail)+'</p>'+note(gear?.detail||record.notes?.equipment||"Detalhes não informados.")+
    cta(state,"equipment","Consultar equipamento T20");
}
function artifact(state){
  const slots=[["Flor","✿"],["Pluma","♜"],["Areia","⌛"],["Cálice","♛"],["Tiara","♧"]];
  return sub("Equipamentos e acessórios")+
    '<div class="gs-gear-grid">'+slots.map(([name,glyph])=>'<span class="gs-gear-slot" role="img" aria-label="'+
      name+'" title="'+name+'">'+glyph+'</span>').join("")+'</div>'+
    note("Os cinco espaços são uma referência visual a Genshin. Os itens da ficha T20 são listados abaixo.")+
    (state.record.gear||[]).map(item=>'<details class="gs-talent"><summary><strong>'+esc(item.name)+'</strong>'+
      '<small>'+esc(item.rule)+(item.qty?' · '+esc(item.qty):"")+'</small></summary><p>'+esc(item.detail)+'</p></details>').join("")+
    cta(state,"equipment","Ver inventário T20");
}
function constellation(state){
  return '<div class="gs-constellation" role="img" aria-label="Diagrama de referência com seis nós"><svg viewBox="0 0 260 185" fill="none" aria-hidden="true">'+
    '<path d="M50 132 96 40 142 73 192 32 221 105 159 155 50 132" stroke="#e1f8ffb0" stroke-width="1.3"/>'+
    '<g stroke="#cdeefc" stroke-width="2" fill="#dff5ff">'+points.map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="5"/>').join("")+
    '</g></svg></div>'+note("Os seis nós são uma referência visual. A evolução de Tormenta20 está registrada separadamente na ficha.")+
    sub("Avanço de nível registrado")+rows([["Nível T20",state.level]])+
    '<p class="gs-info-desc">'+esc(state.record.progression?.find(([level])=>Number(level)===state.level)?.[1]||"Não informado")+'</p>'+
    cta(state,"progression","Consultar progressão T20");
}
function talents(state){
  const {record,level}=state;
  const advance=record.progression?.find(([n])=>Number(n)===level)?.[1];
  return sub("Habilidades iniciais da ficha T20")+longList(record.initial||[])+
    sub("Técnicas da adaptação")+'<div class="gs-talentlist">'+(record.techniques||[]).map(technique=>
      '<details class="gs-talent"><summary><strong>'+esc(technique.name)+'</strong><small>Nível '+esc(technique.level)+
      ' · '+esc(technique.cost)+'</small></summary><p>'+esc(technique.mechanic)+'</p><p>'+esc(technique.effect)+'</p></details>').join("")+
    '</div>'+sub("Progressão · nível "+level)+'<p class="gs-info-desc">'+esc(advance||"Não informado")+'</p>'+
    cta(state,"progression","Consultar guia de níveis");
}
function profile(state){
  const {record,meta}=state;
  const links=record.sources||[];
  const sourceList=items=>'<ul class="gs-links">'+items.map(item=>'<li>'+safeLink(item.url,item.name)+'</li>').join("")+'</ul>';
  const franchiseLinks=links.filter(link=>link.url===record._crossover?.source);
  if(meta.source&&!franchiseLinks.some(link=>link.url===meta.source))franchiseLinks.unshift({url:meta.source,name:"Perfil e informações oficiais"});
  return sub("Registro de Teyvat")+rows([["Elemento",meta.element],["Nação",meta.region],["Arma original",meta.weapon],
    ["Obra",record.universe]])+sub("Adaptação de Tormenta20")+
    rows([["Classe T20",record.info.className],["Raça T20",record.info.race]])+
    '<p class="gs-info-desc">'+esc(record.summary)+'</p>'+sub("Fontes de Genshin Impact")+sourceList(franchiseLinks)+
    sub("Referências da ficha T20")+sourceList(links.filter(link=>link.url!==record._crossover?.source))+
    cta(state,"sources","Abrir fontes do dossiê");
}
const panels={attributes,weapon,artifact,constellation,talents,profile};

function showMedia(slot,record,key,kind,signal,label){
  const art=mediaFor(record.id,key)?.[kind];
  const poster=api().editorialPoster(record);
  const labelFor=(text,detail="")=>{if(label)label.innerHTML=esc(text)+detail;};
  const display=piece=>{
    if(signal.aborted)return;
    const template=document.createElement("template");
    template.innerHTML=api().image(piece.src,piece.poster?"Pôster editorial de "+record.name:"Arte de "+record.name,
      kind==="stage"?"gs-character-art":"",piece.poster?'data-poster=""':
      'width="'+piece.width+'" height="'+piece.height+'"',kind==="stage"?"eager":"lazy");
    const image=template.content.firstElementChild;
    const listeners=new AbortController();
    const end=()=>{clearTimeout(timer);listeners.abort();signal.removeEventListener("abort",cancel);};
    const cancel=()=>{end();image.remove();};
    const fail=()=>{
      cancel();
      if(signal.aborted)return;
      if(!piece.poster){
        failedMedia.add(piece.src);
        reserve();
      }
    };
    const options={once:true,signal:listeners.signal};
    const timer=!piece.poster&&kind==="stage"?setTimeout(fail,12000):undefined;
    signal.addEventListener("abort",cancel,{once:true});
    image.addEventListener("error",fail,options);
    image.addEventListener("load",async()=>{
      try{await image.decode();}catch{if(!listeners.signal.aborted)fail();return;}
      if(listeners.signal.aborted||signal.aborted||!image.isConnected)return;
      image.dataset.ready="";
      slot.dataset.mediaKind=piece.poster?"poster":"art";
      if(!piece.poster)labelFor("Ilustração de "+piece.credit, " · "+safeLink(piece.source,piece.permissionStatus==="provided-by-user"?"Arquivo":"Fonte")+(piece.license?" · "+safeLink(piece.licenseUrl,piece.license):""));
      end();
    },options);
    slot.append(image);
  };
  function reserve(){
    labelFor(poster?"Pôster editorial da ficha":"Arte de corpo inteiro pendente");
    if(poster)display({src:poster,poster:true});
  }
  if(art&&!failedMedia.has(art.url)){
    labelFor("Carregando arte");
    display({...art,src:art.url});
  }else reserve();
}

function leave(){
  if(!session)return;
  session.stageController?.abort();
  session.controller.abort();
  if(session.dialog.open)session.dialog.close();
  session=null;
}
function scaffold(root,items,themeAttributes){
  leave();
  root.innerHTML='<div class="atlas-shell gs-scene"'+themeAttributes+'>'+
    '<header class="gs-top"><div class="gs-brand"><a class="gs-back" href="#/atlas" aria-label="Voltar ao Atlas">‹</a>'+
    '<div class="gs-brandlabel">Atlas Multiversal T20<strong>Personagens</strong></div></div>'+
    '<nav class="gs-roster" aria-label="Escolher personagem">'+items.map(item=>
      '<button class="gs-rosterbtn" type="button" data-genshin-character="'+esc(item.id)+'" aria-label="Selecionar '+esc(item.name)+'" aria-pressed="false">'+
      '<span class="gs-avatar" aria-hidden="true"><span class="gs-fallback">'+esc(item.name[0])+'</span></span>'+
      '<span class="gs-avatar-name">'+esc(item.name)+'</span></button>').join("")+'</nav>'+
    '<div class="gs-top-actions"><button class="gs-round-icon" type="button" data-genshin-search aria-label="Buscar personagem">'+icon("search")+'</button>'+
    '<a class="gs-round-icon gs-close" href="#/atlas" aria-label="Fechar menu e voltar ao Atlas">×</a></div></header>'+
    '<div class="gs-viewport"><div class="gs-tabs" role="tablist" aria-label="Seções do personagem">'+tabs.map(([key,label])=>
      '<button class="gs-tab" type="button" role="tab" id="gs-tab-'+key+'" aria-controls="gs-panel" data-genshin-tab="'+key+'">'+icon(key)+'<span>'+label+'</span></button>').join("")+'</div>'+
    '<section class="gs-stage" aria-label="Arte do personagem selecionado"><div class="gs-sigil" aria-hidden="true">'+sigil+'</div>'+
    '<div class="gs-art-slot"></div><div class="gs-stage-label"></div></section>'+
    '<aside class="gs-side" id="gs-panel" role="tabpanel" tabindex="0"><div class="gs-side-inner"></div></aside></div>'+
    '<div class="gs-bottom-mark"><strong>GENSHIN</strong> · MENU DE PERSONAGENS ADAPTADO AO T20</div>'+
    '<div class="gs-footer-right">PROJETO DE FÃS · SEM AFILIAÇÃO À HOYOVERSE</div>'+
    '<p class="gs-sr" role="status" data-genshin-status></p>'+
    '<dialog class="gs-dialog" aria-labelledby="gs-search-title"><h2 id="gs-search-title">Buscar personagem</h2>'+
    '<input id="gs-query" type="search" aria-label="Nome, elemento, nação ou dados T20" placeholder="Nome, elemento, nação ou dados T20" autofocus>'+
    '<div class="gs-results" aria-live="polite"></div><form method="dialog"><button class="gs-dialog-close">Fechar</button></form></dialog></div>';
  const scene=root.firstElementChild;
  const find=selector=>scene.querySelector(selector);
  const view={scene,items,controller:new AbortController(),panel:find("#gs-panel"),inner:find(".gs-side-inner"),
    stage:find(".gs-art-slot"),label:find(".gs-stage-label"),dialog:find("dialog"),query:find("#gs-query"),
    results:find(".gs-results"),searchButton:find("[data-genshin-search]"),status:find("[data-genshin-status]"),
    buttons:[...scene.querySelectorAll("[data-genshin-character]")],tabs:[...scene.querySelectorAll("[data-genshin-tab]")]};
  const options={signal:view.controller.signal};
  for(const button of view.buttons){
    const [key,,record]=api().forms(button.dataset.genshinCharacter)[0];
    showMedia(button.querySelector(".gs-avatar"),record,key,"avatar",options.signal);
  }
  const search=()=>{
    const terms=window.T20_ATLAS_THEMES.norm(view.query.value).split(/\s+/).filter(Boolean);
    const matches=view.items.filter(item=>{
      const meta=official(item.id);
      const text=window.T20_ATLAS_THEMES.norm([item.search,meta.element,meta.region,meta.weapon].join(" "));
      return terms.every(term=>text.includes(term));
    });
    view.results.innerHTML=matches.length?matches.map(item=>{
      const meta=official(item.id);
      return '<button type="button" class="gs-result" data-genshin-result="'+esc(item.id)+'">'+
        [item.name,meta.element,meta.region].filter(Boolean).map(esc).join(" · ")+'</button>';
    }).join(""):'<p>Nenhum personagem encontrado.</p>';
  };
  const go=(id,key=view.state.key,tab=view.state.tab,level=view.state.level)=>{location.hash=href(id,key,tab,level);};
  const select=(id)=>go(id,api().forms(id)[0][0]);
  scene.addEventListener("click",event=>{
    const button=event.target.closest("button");
    if(!button)return;
    if(button===view.searchButton){
      view.query.value="";
      search();
      view.dialog.showModal();
      view.query.focus();
    }else if(button.dataset.genshinResult){
      view.dialog.close();
      select(button.dataset.genshinResult);
    }else if(button.dataset.genshinCharacter){
      select(button.dataset.genshinCharacter);
    }else if(button.dataset.genshinTab){
      go(view.state.record.id,view.state.key,button.dataset.genshinTab);
    }
  },options);
  scene.addEventListener("change",event=>{
    if(event.target.id==="gs-level")go(view.state.record.id,view.state.key,view.state.tab,event.target.value);
    if(event.target.id==="gs-variant")go(view.state.record.id,event.target.value);
  },options);
  scene.addEventListener("keydown",event=>{
    if(view.dialog.open){
      if(event.key==="Escape")event.stopPropagation();
      if(event.key==="Tab"){
        const focusable=view.dialog.querySelectorAll("input, button:not([disabled])");
        const boundary=event.shiftKey?focusable[0]:focusable[focusable.length-1];
        if(event.target===boundary){
          event.preventDefault();
          (event.shiftKey?focusable[focusable.length-1]:focusable[0]).focus();
        }
      }
      return;
    }
    const buttons=view.tabs.includes(event.target)?view.tabs:view.buttons.includes(event.target)?view.buttons:null;
    if(!buttons)return;
    const step={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[event.key];
    if(!step&&event.key!=="Home"&&event.key!=="End")return;
    event.preventDefault();
    const index=step?(buttons.indexOf(event.target)+step+buttons.length)%buttons.length:event.key==="Home"?0:buttons.length-1;
    buttons[index].focus();
    buttons[index].click();
  },options);
  view.query.addEventListener("input",search,options);
  view.dialog.addEventListener("close",()=>view.searchButton.focus({preventScroll:true}),options);
  return view;
}
function render(root,items,parts,themeAttributes){
  if(!items.length)return;
  const firstRender=!session||session.scene.parentElement!==root;
  if(firstRender)session=scaffold(root,items,themeAttributes);
  const s=session;
  const [id,key,tabPath,levelPath]=parts;
  const item=items.find(entry=>entry.id===id)||items[0];
  const forms=api().forms(item.id);
  const [selectedKey,,record]=forms.find(([form])=>form===key)||forms[0];
  const tab=tabs.some(([value])=>value===tabPath)?tabPath:tabs[0][0];
  const requestedLevel=Number(levelPath);
  const level=Number.isInteger(requestedLevel)&&requestedLevel>=1&&requestedLevel<=12?requestedLevel:1;
  const meta=official(record.id);
  const changedRecord=s.state?.record!==record;
  const changedTab=s.state?.tab!==tab;
  const maintainFocus=document.activeElement?.id==="gs-level";
  s.state={record,key:selectedKey,tab,level,meta};
  remembered.set(record.id+"--"+selectedKey,href(record.id,selectedKey,tab,level));
  s.scene.dataset.element=meta.element||"";
  s.scene.dataset.character=record.id;
  for(const button of s.buttons)button.setAttribute("aria-pressed",String(button.dataset.genshinCharacter===item.id));
  for(const button of s.tabs){
    const active=button.dataset.genshinTab===tab;
    button.setAttribute("aria-selected",String(active));
    button.tabIndex=active?0:-1;
  }
  s.panel.setAttribute("aria-labelledby","gs-tab-"+tab);
  s.inner.innerHTML='<h1 class="gs-char-name" tabindex="-1">'+
    esc(["attributes","profile"].includes(tab)?record.name:tabs.find(([name])=>name===tab)[1])+'</h1>'+stars(meta.stars)+
    (forms.length>1?'<label>Variante <select id="gs-variant">'+forms.map(([variant,label])=>
      '<option value="'+esc(variant)+'"'+(variant===selectedKey?' selected':'')+'>'+esc(label)+'</option>').join("")+'</select></label>':"")+
    panels[tab](s.state);
  if(maintainFocus)s.inner.querySelector("#gs-level")?.focus({preventScroll:true});
  if(changedRecord||changedTab)s.inner.scrollTop=0;
  if(changedRecord){
    s.stageController?.abort();
    s.stageController=new AbortController();
    s.stage.dataset.mediaKind="reserve";
    s.stage.innerHTML='<div class="gs-character-fallback">'+esc(record.name)+'</div>';
    showMedia(s.stage,record,selectedKey,"stage",s.stageController.signal,s.label);
  }
  s.status.textContent=record.name+" · "+tabs.find(([name])=>name===tab)[1]+" · nível "+level;
  document.title=record.name+" · Genshin Impact // O Sistema T20";
  if(firstRender)s.buttons.find(button=>button.dataset.genshinCharacter===item.id)?.focus({preventScroll:true});
}
window.T20_ATLAS_GENSHIN={render,leave,dossierReturn,mediaFor};
})();

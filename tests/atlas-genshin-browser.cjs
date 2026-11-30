/* Exercita o menu real de Genshin no mesmo roteador e catálogo dos dossiês. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");

const site = pathToFileURL(path.resolve(__dirname, "../index.html")).href;
const entry = "#/atlas/genshin-impact";
const shots = process.env.T20_GENSHIN_SCREENSHOTS;
const prototype = process.env.T20_GENSHIN_V1;
const manifest = require("../assets/card-art/genshin-portrait-sources.json");
const raiden = "cx-raiden-shogun";
const xiao = "cx-xiao";
const tabs = ["Atributos", "Arma", "Artefatos", "Constelação", "Talentos", "Perfil"];
const ids = [raiden, xiao];
const scene = page => page.locator(".gs-scene");
const panel = page => page.locator("#gs-panel");
const stage = page => page.locator(".gs-art-slot");
const roster = (page, id) => page.locator('[data-genshin-character="' + id + '"]');

async function snapshot(page, name, selector) {
  const width = page.viewportSize().width;
  if (!shots || ![390, 1440].includes(width)) return;
  await page.evaluate(selector => {
    const target = selector && document.querySelector(selector);
    window.scrollTo({top:target ? Math.max(0,window.scrollY + target.getBoundingClientRect().top - 16) : 0,behavior:"instant"});
  }, selector);
  fs.mkdirSync(shots, { recursive: true });
  await page.screenshot({ path: path.join(shots, width + "-" + name + ".jpg"), quality: 87, animations: "disabled" });
}
async function overflow(page, label) {
  const widths = await page.evaluate(() => [
    document.documentElement.clientWidth, document.documentElement.scrollWidth,
    document.body.scrollWidth, document.querySelector(".gs-scene").scrollWidth
  ]);
  assert.equal(Math.max(...widths), widths[0], label + " " + widths.join("/"));
}
async function goTab(page, name) {
  const button = page.getByRole("tab", { name, exact: true });
  await button.click();
  await page.waitForFunction(id => document.getElementById(id)?.getAttribute("aria-selected")==="true", await button.getAttribute("id"));
}
async function select(page, id) {
  await roster(page, id).click();
  await page.locator('.gs-scene[data-character="' + id + '"]').waitFor();
  assert.equal(await roster(page,id).getAttribute("aria-pressed"),"true");
}
async function row(page, text) {
  return panel(page).locator(".gs-stat-row").filter({has:page.locator("dt",{hasText:new RegExp("^"+text+"$")})}).locator("dd").textContent();
}
async function verifyStats(page, id, level) {
  const live=await page.evaluate(({id,level})=>{
    const record=window.T20_DATA.characters.find(row=>row.id===id);
    const metrics=window.T20_CROSSOVERS.stats(record,level);
    const attrs=Object.fromEntries(record.attrs.map(a=>[a.key,a.value]));
    return [
      record.info.className,record.info.race,record.info.origin,
      [attrs.FOR,attrs.DES,attrs.CON].join(" / "),[attrs.INT,attrs.SAB,attrs.CAR].join(" / "),
      [metrics.pv,metrics.pm,metrics.defense].join(" / "),metrics.move
    ];
  },{id,level});
  assert.deepEqual(await panel(page).locator(".gs-stat-row dd").allTextContents(),live);
  assert.equal(await page.locator("#gs-level").inputValue(),String(level));
}
async function verifyPublishedArt(page, id) {
  const art=manifest.find(item=>item.id===id&&item.key==="principal")?.stage;
  const image=stage(page).locator("img[data-ready]");
  await image.waitFor();
  const properties=await image.evaluate(async element=>{
    await element.decode();
    const css=getComputedStyle(element);
    return {src:element.getAttribute("src"),size:[element.naturalWidth,element.naturalHeight],fit:css.objectFit};
  });
  if(art){
    assert.deepEqual(properties,{src:art.url,size:[art.width,art.height],fit:"contain"});
    const label=page.locator(".gs-stage-label");
    assert.ok((await label.textContent()).includes(art.credit));
    assert.ok((await label.textContent()).includes(art.license));
    if(art.licenseUrl){
      assert.equal(await label.getByRole("link",{name:art.license}).getAttribute("href"),art.licenseUrl);
    }else{
      assert.equal(await label.getByRole("link",{name:art.license}).count(),0,
        "Licença não verificada não deve ser exibida como link autorizado");
    }
    const avatarArt=manifest.find(item=>item.id===id&&item.key==="principal")?.avatar;
    const avatar=page.locator('[data-genshin-character="'+id+'"] .gs-avatar img[data-ready]');
    await avatar.waitFor();
    assert.equal(await avatar.getAttribute("src"),avatarArt.url);
    assert.deepEqual(await avatar.evaluate(async element=>{await element.decode();return [element.naturalWidth,element.naturalHeight]}),[avatarArt.width,avatarArt.height]);
  }else{
    assert.deepEqual(properties.size,[500,700]);
    assert.match(properties.src,/^data:image\/svg\+xml/);
    assert.equal(await stage(page).getAttribute("data-media-kind"),"poster");
    assert.equal(await page.locator(".gs-stage-label").textContent(),"Pôster editorial da ficha");
  }
  return properties.src;
}

async function verifyLayout(browser, width) {
  const page = await browser.newPage({viewport:{width,height:width>1000?1040:920}, reducedMotion:"reduce"});
  const errors=[];
  const resources=new Set(manifest.flatMap(({stage,avatar})=>[stage?.url,avatar?.url]).filter(Boolean));
  page.on("pageerror", error=>errors.push(error.message));
  await page.route(/^https?:\/\//,route=>resources.has(route.request().url())?route.continue():route.abort());
  try {
    if(prototype&&shots&&[390,1440].includes(width)){
      await page.goto(pathToFileURL(path.resolve(prototype)).href);
      const fonts=["sans","serif"].map(style=>{
        const data=fs.readFileSync(path.resolve(__dirname,"../assets/fonts/genshin-noto-"+style+".woff2")).toString("base64");
        return "@font-face{font-family:'Noto "+(style==="sans"?"Sans":"Serif")+"';src:url(data:font/woff2;base64,"+data+");font-weight:400 700}";
      });
      await page.addStyleTag({content:fonts.join("\n")});
      await page.evaluate(()=>window.GenshinAtlasPreview.selectCharacter("raiden"));
      await page.evaluate(()=>document.fonts.ready);
      await page.waitForFunction(()=>getComputedStyle(document.getElementById("character-fallback")).display!=="none");
      await snapshot(page,"v1-raiden");
    }
    await page.goto(site+(width===1440?"#/atlas":entry));
    if(width===1440)await page.locator('[data-atlas-portal="genshin-impact"]').click();
    await scene(page).waitFor();
    assert.equal(new URL(page.url()).hash,entry);
    assert.deepEqual(await page.locator("[data-genshin-character]").evaluateAll(buttons=>buttons.map(button=>button.dataset.genshinCharacter)),ids);
    assert.deepEqual(await page.getByRole("tab").allTextContents(),tabs);
    assert.equal(await scene(page).getAttribute("data-element"),"Electro");
    assert.equal(await scene(page).evaluate(element=>getComputedStyle(element).transitionDuration),"0s");
    await verifyStats(page,raiden,1);
    const raidenArt=await verifyPublishedArt(page,raiden);
    await snapshot(page,"raiden");
    await overflow(page,width+" · atributos Raiden");
    const level=page.locator("#gs-level");
    assert.deepEqual(await level.locator("option").evaluateAll(options=>options.map(option=>Number(option.value))),Array.from({length:12},(_,i)=>i+1));
    await level.focus();
    for (const value of width===390?Array.from({length:11},(_,i)=>i+2):[12]) {
      await level.selectOption(String(value));
      await page.waitForFunction(level=>document.querySelector("[data-genshin-status]").textContent.endsWith("nível "+level),value);
      await verifyStats(page,raiden,value);
    }
    assert.equal(await page.evaluate(()=>document.activeElement.id),"gs-level");
    await goTab(page,"Arma");
    assert.equal(await row(page,"Especialidade original"),"Lança");
    assert.equal(await row(page,"Arma T20"),"Espada longa");
    await snapshot(page,"arma",width===390?"#gs-panel":undefined);
    await goTab(page,"Artefatos");
    assert.deepEqual(await panel(page).locator(".gs-gear-slot").evaluateAll(slots=>slots.map(slot=>slot.getAttribute("aria-label"))),["Flor","Pluma","Areia","Cálice","Tiara"]);
    assert.ok(await panel(page).getByText("Espada longa",{exact:true}).count());
    await overflow(page,width+" · artefatos");
    await snapshot(page,"artefatos",width===390?"#gs-panel":undefined);
    await goTab(page,"Constelação");
    assert.equal(await panel(page).locator(".gs-constellation circle").count(),6);
    assert.match(await panel(page).textContent(),/Nível 12 \/ Conclusão da Eutimia/);
    await snapshot(page,"constelacao",width===390?"#gs-panel":undefined);
    await goTab(page,"Talentos");
    assert.match(await panel(page).textContent(),/Golem de Eutimia/);
    assert.equal(await panel(page).getByRole("link",{name:"Consultar guia de níveis"}).getAttribute("href"),"#/"+raiden+"/progression");
    await snapshot(page,"talentos",width===390?"#gs-panel":undefined);
    await goTab(page,"Perfil");
    assert.equal(await row(page,"Nação"),"Inazuma");
    assert.equal(await panel(page).getByRole("link",{name:/Perfil e informações oficiais/}).getAttribute("href"),"https://genshin.hoyoverse.com/en/news/detail/104016");
    await snapshot(page,"perfil",width===390?"#gs-panel":undefined);
    await page.getByRole("tab",{name:"Perfil",exact:true}).focus();
    await page.keyboard.press("Home");
    await page.waitForFunction(()=>document.getElementById("gs-tab-attributes").getAttribute("aria-selected")==="true");
    assert.equal(await page.evaluate(()=>document.activeElement.id),"gs-tab-attributes");
    const raidenRoute=new URL(page.url()).hash;
    await page.getByRole("link",{name:"Ver ficha T20"}).click();
    await page.locator("#character-title").waitFor();
    assert.equal(new URL(page.url()).hash,"#/"+raiden+"/overview");
    assert.equal(await page.locator(".hero-portrait img").getAttribute("src"),raidenArt);
    assert.equal(await page.locator(".atlas-dossier-link").getAttribute("href"),raidenRoute);
    await page.goBack();
    await scene(page).waitFor();
    await verifyStats(page,raiden,12);
    await page.goForward();
    await page.locator(".atlas-dossier-link").click();
    await scene(page).waitFor();

    const searchButton=page.getByRole("button",{name:"Buscar personagem",exact:true});
    await searchButton.click();
    const input=page.locator("#gs-query");
    const dialog=page.getByRole("dialog");
    assert.ok(await dialog.isVisible());
    assert.equal(await page.evaluate(()=>document.activeElement.id),"gs-query");
    for (const query of ["Xiao","anemo"," Liyue ","guerreiro","suraggel sulfure"]) {
      await input.fill(query);
      assert.equal(await dialog.locator("[data-genshin-result]").count(),1);
      assert.equal(await dialog.locator("[data-genshin-result]").first().getAttribute("data-genshin-result"),xiao);
    }
    await input.fill("Furina");
    assert.match(await dialog.textContent(),/Nenhum personagem encontrado/);
    await input.fill("anemo");
    await snapshot(page,"busca");
    for(let i=0;i<4;i++){
      await page.keyboard.press("Tab");
      assert.ok(await page.evaluate(()=>document.querySelector("dialog").contains(document.activeElement)));
    }
    await page.keyboard.press("Escape");
    assert.equal(await dialog.count(),0);
    assert.ok(await searchButton.evaluate(element=>document.activeElement===element));
    await searchButton.click();
    await input.fill("Liyue");
    await page.locator('[data-genshin-result="'+xiao+'"]').click();
    await page.locator('.gs-scene[data-character="'+xiao+'"]').waitFor();
    assert.equal(await scene(page).getAttribute("data-element"),"Anemo");
    await verifyStats(page,xiao,12);
    const xiaoArt=await verifyPublishedArt(page,xiao);
    await snapshot(page,"xiao");
    await overflow(page,width+" · Xiao");
    await roster(page,xiao).focus();
    await page.keyboard.press("ArrowLeft");
    await page.locator('.gs-scene[data-character="'+raiden+'"]').waitFor();
    await select(page,xiao);
    await page.getByRole("link",{name:"Ver ficha T20"}).click();
    await page.locator("#character-title").waitFor();
    assert.equal(new URL(page.url()).hash,"#/"+xiao+"/overview");
    assert.equal(await page.locator(".hero-portrait img").getAttribute("src"),xiaoArt);
    assert.equal(await page.evaluate(()=>window.T20_DATA.characters.length),421);
    await page.locator(".atlas-dossier-link").click();
    await page.locator('.gs-scene[data-character="'+xiao+'"]').waitFor();
    await page.getByRole("link",{name:"Voltar ao Atlas",exact:true}).click();
    await page.locator('[data-atlas-portal="genshin-impact"]').waitFor();
    assert.equal(await scene(page).count(),0);
    assert.ok(await page.locator("#siteHeader").isVisible());
    assert.deepEqual(errors,[]);
    console.log("OK Genshin · "+width+"px · roster, seis abas, níveis, dossiês, histórico, teclado e busca");
  } finally {
    await page.close();
  }
}

async function verifyMediaFailures(browser,width) {
  const page=await browser.newPage({viewport:{width,height:920}, reducedMotion:"reduce"});
  const requests=new Map();
  const fixture="https://fixture.invalid/";
  let releaseSlow;
  const hold=new Promise(resolve=>{releaseSlow=resolve});
  const art='<svg xmlns="http://www.w3.org/2000/svg" width="420" height="660"><path fill="#817398" d="M0 0h420v660H0z"/><path fill="#14304e" d="M100 40h180v560H100z"/></svg>';
  await page.route(/^https?:\/\//,async route=>{
    const url=route.request().url();
    if(!url.startsWith(fixture))return route.abort();
    requests.set(url,(requests.get(url)||0)+1);
    if(url.endsWith("slow.svg"))await hold;
    if(url.endsWith("missing.svg"))return route.fulfill({status:404,body:"Ausente"});
    if(url.endsWith("offline.svg"))return route.abort("internetdisconnected");
    return route.fulfill({contentType:"image/svg+xml",body:art}).catch(()=>{});
  });
  const configure=(id,file)=>page.evaluate(({id,url})=>{
    window.T20_PORTRAIT_SOURCES.genshin[id+"--principal"]={stage:{
      url,credit:"Imagem de teste",source:"https://fixture.invalid/",width:420,height:660
    }};
  },{id,url:fixture+file});
  try {
    await page.goto(site+entry);
    await configure(raiden,"slow.svg");
    await configure(xiao,"good.svg");
    // Montagem nova aplica as fontes de teste mantendo os dados reais.
    await page.getByRole("link",{name:"Voltar ao Atlas",exact:true}).click();
    await page.locator('[data-atlas-portal="genshin-impact"]').waitFor();
    await Promise.all([
      page.waitForRequest(fixture+"slow.svg"),
      page.locator('[data-atlas-portal="genshin-impact"]').click()
    ]);
    assert.equal(await page.locator(".gs-stage-label").textContent(),"Carregando arte");
    const frame=await stage(page).boundingBox();
    await select(page,xiao);
    const image=stage(page).locator("img[data-ready]");
    await image.waitFor();
    assert.deepEqual(await image.evaluate(async el=>{await el.decode();return [el.naturalWidth,el.naturalHeight,el.alt]}),[420,660,"Arte de Xiao"]);
    assert.deepEqual(await stage(page).boundingBox(),frame);
    releaseSlow();
    assert.equal(await image.getAttribute("src"),fixture+"good.svg");
    assert.equal(await stage(page).locator("img").count(),1);
    await configure(raiden,"missing.svg");
    await select(page,raiden);
    await stage(page).locator("img[data-poster][data-ready]").waitFor();
    await snapshot(page,"erro-arte");
    await select(page,xiao);
    await select(page,raiden);
    await stage(page).locator("img[data-poster][data-ready]").waitFor();
    assert.equal(requests.get(fixture+"missing.svg"),1);
    await configure(xiao,"offline.svg");
    await select(page,xiao);
    await stage(page).locator("img[data-poster][data-ready]").waitFor();
    assert.match(await stage(page).locator("img").getAttribute("alt"),/Pôster editorial de Xiao/);
    assert.equal(await stage(page).locator("img").count(),1);
    assert.ok(await page.getByRole("link",{name:"Ver ficha T20"}).isEnabled());
    console.log("OK mídia Genshin · "+width+"px · resposta lenta, concorrência, 404, rede indisponível, cache e reserva");
  } finally {
    releaseSlow();
    await page.close();
  }
}

(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
  try {
    for(const width of [360,390,768,1024,1440])await verifyLayout(browser,width);
    for(const width of [390,1440])await verifyMediaFailures(browser,width);
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});

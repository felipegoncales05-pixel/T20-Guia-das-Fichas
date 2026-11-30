/* Aceitação do protótipo integrado no roteador e no catálogo reais. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");

const site = pathToFileURL(path.join(__dirname, "..", "index.html")).href;
const route = "#/atlas/zenless-zone-zero";
const widths = [360, 390, 768, 1024, 1440];
const screenshots = process.env.T20_ZZZ_SCREENSHOTS;
const portraits = {
  "zzz-miyabi": ["Hoshimi Miyabi", "./assets/card-art/zzz-miyabi-cosplay.webp", [480, 480]],
  "zzz-remielle": ["Remielle Dan", "./assets/card-art/zzz-remielle.webp", [383, 680]]
};
const shell = page => page.locator('.zzz-v2-section[data-atlas-directory="zzz"]');
const card = (page, id) => shell(page).locator('[data-atlas-record="' + id + '"]');
const active = (page, attribute, value) => shell(page).locator('[' + attribute + '="' + value + '"]');

async function assertLayout(page, mode, discVisible) {
  const screen = await shell(page).evaluate(root => ({
    overflow: document.documentElement.scrollWidth - innerWidth,
    circles: Array.from(root.querySelectorAll(".zzz-v2-portrait-circle"), circle => {
      const {width, height} = circle.getBoundingClientRect();
      return {width, height, fit: getComputedStyle(circle.querySelector("img")).objectFit};
    })
  }));
  assert.ok(screen.overflow <= 1, mode + " · overflow de " + screen.overflow + "px");
  assert.equal(screen.circles.length, 2);
  for (const {width, height, fit} of screen.circles) {
    assert.ok(width >= 70 && Math.abs(width - height) <= 1, mode + " · círculo deformado");
    assert.equal(fit, "cover");
  }
  const discs = shell(page).locator(".zzz-v2-signal-disc:visible");
  assert.equal(await discs.count(), discVisible ? 2 : 0);
  if (discVisible) for (const disc of await discs.all()) {
    assert.ok(await disc.evaluate(node => {
      const circle = node.previousElementSibling.getBoundingClientRect();
      const frame = node.parentElement.parentElement.getBoundingClientRect();
      const box = node.getBoundingClientRect();
      return box.left > circle.left && box.left < circle.right && box.right <= frame.right;
    }), mode + " · disco sem encaixe");
  }
}

async function assertPortraits(page) {
  for (const [id, [, src, dimensions]] of Object.entries(portraits)) {
    const image = card(page, id).locator(".zzz-v2-portrait-circle img");
    await image.scrollIntoViewIfNeeded();
    assert.equal(await image.getAttribute("src"), src);
    assert.equal(await image.getAttribute("loading"), "lazy");
    assert.equal(await image.getAttribute("decoding"), "async");
    assert.deepEqual(await image.evaluate(async img => {
      await img.decode();
      return [img.naturalWidth, img.naturalHeight];
    }), dimensions);
  }
}

async function capture(page, width, mode) {
  if (!screenshots || ![390, 1440].includes(width)) return;
  fs.mkdirSync(screenshots, {recursive:true});
  await page.evaluate(async () => { await document.fonts.ready; scrollTo(0, 0); });
  await page.screenshot({path:path.join(screenshots, "zzz-" + width + "-" + mode + ".jpg"), quality:87, fullPage:true});
}

async function exercise(page, width) {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  // Ambos os retratos e a tipografia de ZZZ devem funcionar sem requisições externas.
  await page.route(/^https?:\/\//, network => network.abort());
  await page.goto(site + "#/atlas");
  await page.locator('[data-atlas-portal="zenless-zone-zero"]').click();
  await page.waitForURL("**" + route);
  await page.locator(".zzz-v2-title").waitFor();
  assert.equal(await shell(page).getAttribute("data-zzz-layout"), "v2");
  assert.deepEqual((await shell(page).locator(".zzz-v2-card").evaluateAll(nodes =>
    nodes.map(node => node.dataset.atlasRecord))).sort(), Object.keys(portraits).sort());
  await assertPortraits(page);
  await assertLayout(page, "V2", true);
  assert.match(await card(page,"zzz-miyabi").locator(".zzz-v2-credit").textContent(), /VulcanSphere.*CC BY 4.0/s);
  await capture(page, width, "v2");

  await active(page,"data-atlas-zzz-layout","v1").click();
  assert.equal(await active(page,"data-atlas-zzz-layout","v1").getAttribute("aria-pressed"), "true");
  await assertLayout(page, "V1", false);
  await capture(page, width, "v1");
  await active(page,"data-atlas-view-switch","list").click();
  await assertLayout(page, "Lista", false);
  await assertPortraits(page);
  await active(page,"data-atlas-view-switch","gallery").click();

  await active(page,"data-atlas-zzz-faction","section-6").click();
  assert.equal(await page.locator("#atlasZzzFaction").inputValue(),"section-6");
  assert.equal(await card(page,"zzz-remielle").count(),0);
  await page.locator("#atlasZzzFaction").selectOption("covenant-of-dayat");
  assert.equal(await active(page,"data-atlas-zzz-faction","covenant-of-dayat").getAttribute("aria-pressed"),"true");
  assert.equal(await card(page,"zzz-miyabi").count(),0);
  await page.locator("#atlasClass").selectOption("Guerreiro");
  assert.ok(await page.locator(".atlas-empty").isVisible());
  await page.locator("[data-atlas-reset]").click();
  await page.locator("#atlasRace").selectOption("Eiradaan");
  assert.equal(await card(page,"zzz-remielle").count(),1);
  assert.equal(await card(page,"zzz-miyabi").count(),0);
  await page.locator("[data-atlas-reset]").click();
  const search = page.locator("#atlasSearch");
  await search.pressSequentially("Rémielle");
  assert.ok(await search.evaluate(input => input === document.activeElement));
  assert.equal(await card(page,"zzz-remielle").count(),1);
  assert.equal(await card(page,"zzz-miyabi").count(),0);
  await page.locator("[data-atlas-reset]").click();
  await page.locator("#atlasSort").selectOption("name-desc");
  assert.equal(await page.locator(".zzz-v2-card").first().getAttribute("data-atlas-record"),"zzz-remielle");

  for (const id of Object.keys(portraits)) await card(page,id).locator("[data-atlas-compare]").click();
  await page.locator("[data-atlas-expand-compare]").click();
  assert.equal(await page.locator(".atlas-compare-slot").count(),2);
  assert.match(await page.locator("#atlasComparison").textContent(),/Guerreiro/);
  assert.match(await page.locator("#atlasComparison").textContent(),/Bardo/);
  await page.locator("[data-atlas-clear-compare]").click();

  for (const [id, [name]] of Object.entries(portraits)) {
    await card(page,id).locator(".atlas-result-actions a").click();
    await page.waitForURL("**#/" + id + "/overview");
    assert.equal(await page.locator("#character-title").textContent(),name);
    await page.goBack();
    await shell(page).waitFor();
    assert.equal(await shell(page).getAttribute("data-zzz-layout"), "v1");
  }

  await page.reload();
  assert.equal(await shell(page).getAttribute("data-zzz-layout"), "v2");
  await assertPortraits(page);
  await page.locator('.atlas-trail a[href="#/atlas"]').click();
  await page.locator("#atlasUniverseList").waitFor();
  assert.equal(await shell(page).count(),0);
  await page.locator('[data-atlas-portal="signalis"]').click();
  await page.locator('.atlas-shell[data-atlas-directory="signalis"]').waitFor();
  assert.equal(await shell(page).count(),0);
  assert.deepEqual(errors,[]);
}

async function verifySlowPortrait(browser) {
  const page=await browser.newPage({viewport:{width:390,height:1000}});
  try {
    await page.route(/^https?:\/\//, network=>network.abort());
    let release;
    const delay=new Promise(resolve=>{release=resolve;});
    await page.route("**/assets/card-art/zzz-miyabi-cosplay.webp",async network=>{
      await delay;
      await network.continue();
    });
    await page.goto(site+route,{waitUntil:"domcontentloaded"});
    const entry=card(page,"zzz-miyabi");
    const portrait=entry.locator(".zzz-v2-portrait-circle");
    await portrait.scrollIntoViewIfNeeded();
    const before=await portrait.boundingBox();
    assert.equal(await entry.locator(".media-reserve:visible").count(),0);
    release();
    await assertPortraits(page);
    const after=await portrait.boundingBox();
    assert.equal(before.height,after.height);
    assert.equal(before.width,after.width);
  } finally {
    await page.close();
  }
}

async function verifyBrokenPortrait(browser) {
  const page=await browser.newPage({viewport:{width:390,height:1000}});
  try {
    await page.route(/^https?:\/\//, network=>network.abort());
    await page.route("**/assets/card-art/zzz-miyabi-cosplay.webp", network=>network.abort());
    await page.goto(site+route);
    const entry=card(page,"zzz-miyabi");
    await entry.locator(".zzz-v2-portrait-circle").scrollIntoViewIfNeeded();
    await entry.locator(".media-reserve:visible").waitFor();
    assert.equal(await entry.locator(".media-reserve").textContent(),"Pôster de reserva");
    assert.equal(await entry.locator(".zzz-v2-credit").isVisible(),false);
    assert.ok(await entry.getByRole("link",{name:"Abrir ficha de Hoshimi Miyabi"}).isVisible());
  } finally {
    await page.close();
  }
}

(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
  try {
    for(const width of widths){
      const page=await browser.newPage({viewport:{width,height:width<560?950:1000},reducedMotion:"reduce"});
      await exercise(page,width);
      await page.close();
      console.log("ZZZ · "+width+"px · retratos, V1/V2, Galeria/Lista, filtros, comparação e dossiês");
    }
    await verifySlowPortrait(browser);
    await verifyBrokenPortrait(browser);
    console.log("ZZZ · carregamento lento sem salto no quadro e pôster identificado em falha de mídia");
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});

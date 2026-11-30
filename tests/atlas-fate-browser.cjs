/* Exercita a rota publicada, todas as manifestações e falhas de mídia em Chromium. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");

const site = pathToFileURL(path.resolve(__dirname, "../index.html")).href;
const baseline = process.env.T20_FATE_BASELINE;
const captures = process.env.T20_FATE_SCREENSHOTS;
const widths = [360, 390, 768, 1024, 1440];
const card = (page, id) => page.locator('[data-atlas-record="fate-' + id + '"]');
const link = card => card.locator(".atlas-result-actions a");
const classChip = (page, name) => page.locator('[data-atlas-fate-class="' + name + '"]');
const variant = (card, key) => card.locator('[data-atlas-variant="' + key + '"]');
const search = (page, text) => page.locator("#atlasSearch").fill(text);
const reset = page => page.locator("[data-atlas-reset]").click();

async function capture(page, name, selector) {
  const width = page.viewportSize().width;
  if (!captures || ![390, 1440].includes(width)) return;
  await page.evaluate(selector => {
    const element = selector && document.querySelector(selector);
    window.scrollTo(0, element ? window.scrollY + element.getBoundingClientRect().top - 101 : 0);
  }, selector);
  fs.mkdirSync(captures, { recursive: true });
  await page.screenshot({ path: path.join(captures, width + "-" + name + ".jpg"), quality: 88, animations: "disabled" });
}

async function noOverflow(page, mode) {
  const metrics = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    body: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
    controls: [...document.querySelectorAll(".fate-archive-root :is(button,select,input)")].every(element => {
      const { left, right } = element.getBoundingClientRect();
      return !element.getClientRects().length || (left >= -1 && right <= document.documentElement.clientWidth + 1);
    })
  }));
  assert.ok(metrics.body <= metrics.viewport + 1 && metrics.controls, mode + " · " + JSON.stringify(metrics));
}

async function verifyForm(record, id, key, fateClass, t20Class) {
  assert.equal(await record.getAttribute("data-fate-key"), key);
  const href = await link(record).getAttribute("href");
  assert.equal(href, "#/fate-" + id + "/" + key + "/overview");
  assert.equal(await record.locator("figcaption").textContent(), fateClass);
  if (t20Class) assert.equal(await record.locator(".fate-data dd").first().textContent(), t20Class);
  assert.equal(await variant(record, key).getAttribute("aria-pressed"), "true");
}

async function verifyViewport(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: width > 900 ? 1040 : 920 }, reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route(/^https?:\/\//, route => route.abort());
  if (baseline && [390, 1440].includes(width)) {
    await page.goto(baseline + "#/atlas/fate");
    await capture(page, "antes", null);
  }
  const route = "#/atlas/fate";
  await page.goto(site + (width === 1440 ? "#/atlas" : route));
  if (width === 1440) await page.locator("#atlasUniverse").selectOption("fate");
  const archive = page.locator(".fate-archive-root");
  await archive.waitFor();
  assert.equal(new URL(page.url()).hash, route);
  assert.equal(await archive.getAttribute("data-fate-layout"), "saint");
  assert.equal(await page.locator("#atlasResultCount").textContent(), "98 DE 98 DOSSIÊS · PÁGINA 1 / 9");
  assert.equal(await page.locator("[data-atlas-record]").count(), 12);
  assert.equal(await page.locator(".fate-hero-stats dd").allTextContents().then(value => value.join("/")), "98/50/10");
  assert.equal(await classChip(page, "Saber").getAttribute("aria-label"), "Saber · 18 dossiês");
  assert.equal(await page.locator("#atlasResults img").count(), 0);
  await noOverflow(page, "Cabeçalho");
  await capture(page, "depois", null);

  if (width === 390) await search(page, "artoria pendragon");
  for (const layout of ["saint", "database", "spirit"]) {
    const switcher = page.locator('[data-atlas-fate-layout="' + layout + '"]');
    await switcher.click();
    assert.equal(await switcher.getAttribute("aria-pressed"), "true");
    assert.equal(await archive.getAttribute("data-fate-layout"), layout);
    await noOverflow(page, "Galeria " + layout);
    await capture(page, layout, "#atlasResults");
  }
  await page.locator('[data-atlas-view-switch="list"]').click();
  assert.equal(await archive.getAttribute("data-atlas-view"), "list");
  await noOverflow(page, "Lista");
  await capture(page, "lista", "#atlasResults");
  await page.locator('[data-atlas-view-switch="gallery"]').click();
  await reset(page);
  await page.locator('[data-atlas-page="1"]').click();
  assert.match(await page.locator("#atlasResultCount").textContent(), /2 \/ 9$/);
  assert.equal(await page.locator("[data-atlas-record]").count(), 12);
  await page.locator('[data-atlas-page="-1"]').click();

  await page.locator("#atlasContinuity").selectOption("fate/zero");
  assert.deepEqual([...new Set(await page.locator(".fate-card-register span:last-child").allTextContents())], ["Fate/Zero"]);
  await reset(page);
  await page.locator("#atlasFateWork").selectOption("Fate/Zero");
  assert.deepEqual([...new Set(await page.locator(".fate-card-register span:last-child").allTextContents())], ["Fate/Zero"]);
  await reset(page);
  await page.locator("#atlasClass").selectOption("Paladino");
  assert.ok((await page.locator(".fate-card .fate-data dd:nth-child(2)").allTextContents()).includes("Paladino"));
  assert.ok((await page.locator(".fate-card .fate-data>div:first-child dd").allTextContents()).every(value => /^Paladino\b/.test(value)));
  await reset(page);
  await page.locator("#atlasRace").selectOption("Suraggel Aggelus");
  assert.ok((await page.locator(".fate-card .fate-data>div:nth-child(2) dd").allTextContents()).every(value => value === "Suraggel Aggelus"));
  await reset(page);
  await page.locator("#atlasSort").selectOption("name-desc");
  const names = await page.locator(".fate-card h3").allTextContents();
  assert.deepEqual(names, [...names].sort((a, b) => b.localeCompare(a, "pt-BR", { sensitivity: "base", numeric: true })));
  await reset(page);

  await page.locator("#atlasSearch").focus();
  await page.keyboard.type("artoria avalon");
  assert.equal(await page.evaluate(() => document.activeElement.id), "atlasSearch");
  const artoria = card(page, "artoria");
  await verifyForm(artoria, "artoria", "caster", "Caster Artoria");
  assert.equal(await page.locator("[data-atlas-record]").count(), 1);
  assert.equal(await classChip(page, "Caster").getAttribute("aria-label"), "Caster · 1 dossiê");
  assert.equal(await classChip(page, "Saber").getAttribute("aria-label"), "Saber · 0 dossiês");
  await classChip(page, "Saber").press("Enter");
  assert.equal(await page.locator(".atlas-empty").count(), 1);
  assert.equal(await classChip(page, "Saber").getAttribute("aria-pressed"), "true");
  assert.ok(await classChip(page, "Saber").evaluate(element => element === document.activeElement && getComputedStyle(element).outlineStyle !== "none"));
  await reset(page);

  await search(page, "artoria pendragon");
  await verifyForm(artoria, "artoria", "principal", "Saber", "Paladino");
  await artoria.locator("[data-atlas-compare]").click();
  await variant(artoria, "alter").click();
  await verifyForm(artoria, "artoria", "alter", "Saber Alter", "Guerreiro");
  await capture(page, "manifestacao", "#atlasResults");
  await artoria.locator("[data-atlas-compare]").click();
  await page.locator("[data-atlas-expand-compare]").click();
  assert.deepEqual(await page.locator(".fate-compare-entry figcaption").allTextContents(), ["Saber", "Saber Alter"]);
  assert.deepEqual(await page.locator(".fate-compare-entry a").evaluateAll(links => links.map(link => link.hash)), [
    "#/fate-artoria/principal/overview", "#/fate-artoria/alter/overview"
  ]);
  await noOverflow(page, "Comparação");
  await capture(page, "comparacao", "#atlasComparison");
  await page.locator("[data-atlas-clear-compare]").click();
  await variant(artoria, "lancer").click();
  await verifyForm(artoria, "artoria", "lancer", "Lancer");
  await link(artoria).click();
  await page.locator("#character-title").waitFor();
  assert.equal(await page.locator("body").getAttribute("data-variant"), "lancer");
  await page.goBack();
  await archive.waitFor();
  await verifyForm(artoria, "artoria", "lancer", "Lancer");
  await page.goForward();
  await page.locator("#character-title").waitFor();
  await page.locator('[data-fate-mode="caster"]').click();
  await page.locator(".atlas-dossier-link").click();
  await verifyForm(artoria, "artoria", "caster", "Caster Artoria");

  await search(page, "gilgamesh");
  const gilgamesh = card(page, "gilgamesh");
  await variant(gilgamesh, "caster").click();
  await verifyForm(gilgamesh, "gilgamesh", "caster", "Caster de Uruk");
  await search(page, "kid gilgamesh");
  await verifyForm(gilgamesh, "gilgamesh", "kid", "Archer");
  await search(page, "maou nobunaga");
  await verifyForm(card(page, "nobunaga"), "nobunaga", "avenger", "Avenger");
  await search(page, "jeanne");
  const jeanne = card(page, "jeanne");
  await variant(jeanne, "alter").click();
  await verifyForm(jeanne, "jeanne", "alter", "Avenger Alter");
  await noOverflow(page, "Jeanne Alter");
  await page.locator("#atlasUniverse").selectOption("signalis");
  await page.locator('[data-atlas-directory="signalis"]').waitFor();
  assert.equal(await archive.count(), 0);
  assert.equal(await page.locator("#atlasSearch").inputValue(), "");
  await page.goBack();
  await archive.waitFor();
  assert.equal(await page.locator("#atlasSearch").inputValue(), "jeanne");
  await verifyForm(card(page, "jeanne"), "jeanne", "alter", "Avenger Alter");
  assert.deepEqual(errors, []);
  console.log("OK Chaldea · " + width + "px · catálogo, estilos, filtros, paginação, manifestações e rotas");
  await page.close();
}

async function verifyMedia(browser) {
  const page = await browser.newPage({ viewport: { width: 390, height: 920 }, reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const fixtures = "https://fixture.invalid/";
  let releaseSlow;
  const slow = new Promise(resolve => { releaseSlow = resolve; });
  let slowRequested;
  const started = new Promise(resolve => { slowRequested = resolve; });
  let failedRequests = 0;
  let legacyRequests = 0;
  await page.route(/^https?:\/\//, async route => {
    const url = route.request().url();
    if (!url.startsWith(fixtures)) {
      if (/fate-go.us\/ctlb6|livedoor.blogimg.jp|i.pinimg.com|i3.gamebiz.jp|atlasacademy/.test(url)) legacyRequests++;
      return route.abort();
    }
    if (url.endsWith("slow.svg")) {
      slowRequested();
      await slow;
    }
    if (url.endsWith("broken.svg")) {
      failedRequests++;
      return route.fulfill({ status: 404, body: "Indisponível" });
    }
    if (url.endsWith("offline.svg")) return route.abort("internetdisconnected");
    // Arquivo geométrico usado apenas pelo teste, sem representar personagem.
    const body = '<svg xmlns="http://www.w3.org/2000/svg" width="360" height="480"><path fill="#bad8e3" d="M0 0h360v480H0z"/><circle cx="180" cy="170" r="70" fill="#193957"/></svg>';
    return route.fulfill({ contentType: "image/svg+xml", body });
  });
  await page.goto(site + "#/atlas/fate");
  await page.evaluate(url => {
    const manifest = window.T20_PORTRAIT_SOURCES.fate;
    for (const [key, file] of [["principal", "ok"], ["alter", "slow"], ["lancer", "broken"], ["caster", "offline"]]) {
      manifest["fate-artoria--" + key] = { url: url + file + ".svg", source: url, credit: "Imagem de teste", license: "Teste", width: 360, height: 480 };
    }
  }, fixtures);
  await search(page, "artoria pendragon");
  const record = card(page, "artoria");
  await record.locator(".fate-portrait-stage").scrollIntoViewIfNeeded();
  const stage = record.locator(".fate-portrait-stage");
  const image = record.locator("img");
  const reserve = record.locator(".fate-reserve");
  await record.locator('img[data-fate-portrait="ready"]').waitFor();
  assert.deepEqual(await image.evaluate(async image => {
    await image.decode();
    return [image.src, image.naturalWidth, image.naturalHeight, getComputedStyle(image).opacity, getComputedStyle(image).objectFit];
  }), [fixtures + "ok.svg", 360, 480, "1", "contain"]);
  assert.equal(await image.getAttribute("alt"), "Retrato de Artoria Pendragon · Saber");
  assert.equal(await image.getAttribute("loading"), "lazy");
  assert.equal(await image.getAttribute("decoding"), "async");
  assert.ok(await record.locator(".fate-art-credit").isVisible());

  await variant(record, "alter").click();
  await stage.scrollIntoViewIfNeeded();
  await started;
  const box = await stage.boundingBox();
  assert.ok(await reserve.isVisible());
  assert.equal(await image.evaluate(element => getComputedStyle(element).opacity), "0");
  assert.ok(await link(record).isEnabled());
  await verifyForm(record, "artoria", "alter", "Saber Alter", "Guerreiro");
  releaseSlow();
  await record.locator('img[data-fate-portrait="ready"]').waitFor();
  assert.match(await image.getAttribute("alt"), /S\.Alter · Saber Alter/);
  assert.deepEqual(await stage.evaluate(el => [el.offsetWidth, el.offsetHeight]), [Math.round(box.width), Math.round(box.height)]);

  await variant(record, "lancer").click();
  await stage.scrollIntoViewIfNeeded();
  await image.waitFor({ state: "detached" });
  assert.ok(await reserve.isVisible());
  assert.equal(await record.locator(".fate-art-credit").isVisible(), false);
  await variant(record, "caster").click();
  await stage.scrollIntoViewIfNeeded();
  await image.waitFor({ state: "detached" });
  assert.ok(await reserve.isVisible());
  await variant(record, "lancer").click();
  assert.equal(await image.count(), 0, "A URL com falha não é requisitada novamente");
  assert.equal(failedRequests, 1);
  await variant(record, "principal").click();
  for (const layout of ["database", "spirit", "saint"]) {
    await page.locator('[data-atlas-fate-layout="' + layout + '"]').click();
    await stage.scrollIntoViewIfNeeded();
    await record.locator('img[data-fate-portrait="ready"]').waitFor();
    await noOverflow(page, "Imagem carregada em " + layout);
  }
  await record.locator("[data-atlas-compare]").click();
  await variant(record, "alter").click();
  await record.locator("[data-atlas-compare]").click();
  await page.locator("[data-atlas-expand-compare]").click();
  const comparison = page.locator('.fate-compare-entry img[data-fate-portrait="ready"]');
  await page.locator(".fate-compare-entry").last().scrollIntoViewIfNeeded();
  await comparison.last().waitFor();
  assert.deepEqual(await comparison.evaluateAll(images => images.map(image => image.src)), [fixtures + "ok.svg", fixtures + "slow.svg"]);
  await page.locator("[data-atlas-clear-compare]").click();
  await page.locator('[data-atlas-view-switch="list"]').click();
  await page.setViewportSize({ width: 1440, height: 1040 });
  await noOverflow(page, "Lista com retrato após resize");
  await variant(record, "lancer").click();
  await link(record).click();
  await page.locator("#character-title").waitFor();
  assert.equal(await page.locator("body").getAttribute("data-variant"), "lancer");
  await page.goto(site + "#/fate-gilgamesh/kid/overview");
  await page.locator('.hero-portrait img').waitFor();
  assert.match(await page.locator('.hero-portrait img').getAttribute("src"), /^data:image\/svg/);
  assert.equal(legacyRequests, 0, "Nenhum espelho antigo pode substituir uma manifestação");
  assert.deepEqual(errors, []);
  await page.close();
  console.log("OK mídia em Chromium · decode, lentidão, 404, rede indisponível e cache de falha");
}

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
  try {
    for (const width of widths) await verifyViewport(browser, width);
    await verifyMedia(browser);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });

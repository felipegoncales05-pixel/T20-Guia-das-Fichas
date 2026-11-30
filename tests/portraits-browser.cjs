/* Exercita o mesmo carregador de retratos no Arquivo, no Atlas e nos dossiês. */
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");
const official = require("../assets/card-art/jojo-portrait-sources.json");

const site = pathToFileURL(path.join(__dirname, "..", "index.html")).href;
const jojo = "#/atlas/jojo-s-bizarre-adventure";
const pixel = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jxzUAAAAASUVORK5CYII=", "base64");
const kak = official.find(entry => entry.id === "jb-kakyoin");
const imageRequest = () => ({ body: pixel, contentType: "image/png", headers: {"Access-Control-Allow-Origin": "*"} });

async function decoded(locator, source, terminal = false) {
  await locator.scrollIntoViewIfNeeded();
  await locator.evaluate(async (node, {source, terminal}) => {
    const expected = img => (source.startsWith("^") ? new RegExp(source).test(img.getAttribute("src")) :
      img.getAttribute("src") === source) && img.complete && img.naturalWidth && (!terminal || img.dataset.recovered === "true");
    if (expected(node)) return;
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Retrato não carregou: " + node.getAttribute("src")?.slice(0, 140))), 5000);
      node.addEventListener("load", () => {
        if (!expected(node)) return;
        clearTimeout(timer);
        resolve();
      });
    });
  }, {source, terminal});
  assert.equal(await locator.getAttribute("decoding"), "async");
}

async function goto(page, hash) {
  if (page.url().startsWith(site)) await page.evaluate(hash => { location.hash = hash; }, hash);
  else await page.goto(site + hash);
  await page.waitForURL(url => url.hash === hash);
}

async function archivePortrait(page, id, text) {
  await goto(page, "#/");
  await page.locator("#search").fill(text);
  return page.locator('#roster img[data-media-character="' + id + '"]');
}

const atlasPortrait = (page, id) => page.locator('#atlasResults img[data-media-character="' + id + '"]');
const singleDossier = page => page.locator(".hero-portrait img[data-media-character]");

async function verifyShared(page) {
  const portrait = await archivePortrait(page, kak.id, "Noriaki Kakyoin");
  await decoded(portrait, kak.url);
  assert.equal(await portrait.getAttribute("width"), String(kak.width));
  await goto(page, jojo);
  const search = page.locator("#atlasSearch");
  await search.fill("Noriaki Kakyoin");
  await decoded(atlasPortrait(page, kak.id), kak.url);
  await page.locator('[data-atlas-view-switch="list"]').click();
  await decoded(atlasPortrait(page, kak.id), kak.url);
  await page.locator('[data-atlas-record="' + kak.id + '"] .atlas-result-actions a').click();
  await decoded(singleDossier(page), kak.url);
  await page.locator(".media-card .media-photo img[data-media-character]").first().scrollIntoViewIfNeeded();
  assert.equal(await page.locator(".media-card .media-caption a").first().getAttribute("href"), kak.source);
  await page.goBack();
  await page.waitForURL(url => url.hash === jojo);
  await decoded(atlasPortrait(page, kak.id), kak.url);
  await search.fill("");
  await page.locator('[data-atlas-page="1"]').click();
  assert.match(await page.locator("#atlasResultCount").textContent(), /PÁGINA 2/);

  await goto(page, "#/atlas/signalis");
  await decoded(atlasPortrait(page, "elster"), "./assets/card-art/elster.webp");
  assert.equal(await atlasPortrait(page, "elster").getAttribute("height"), "600");
  await goto(page, "#/atlas/uma-musume");
  await page.locator('[data-atlas-tracen-view="training"]').click();
  const training = page.locator(".atlas-tracen-training img[data-media-character]");
  assert.equal(await training.getAttribute("data-media-character"), "uma-special-week");
  await decoded(training, "^https://images\\.microcms-assets\\.io/");
  await page.locator('[data-tracen-runner="uma-silence-suzuka"]').click();
  assert.equal(await training.getAttribute("data-media-character"), "uma-silence-suzuka");
  await decoded(training, "^https://images\\.microcms-assets\\.io/");
}

async function verifyVariants(page) {
  await goto(page, jojo);
  await page.locator("#atlasSearch").fill("Diego Brando");
  const diego = page.locator('[data-atlas-record="diego"]');
  for (const [key, suffix, className] of [["normal", "", "Druida"], ["alternative", "-alternative", "Guerreiro"]]) {
    await diego.locator('[data-atlas-variant="' + key + '"]').click();
    await decoded(atlasPortrait(page, "diego"), "./assets/card-art/diego" + suffix + ".webp");
    assert.equal(await atlasPortrait(page, "diego").getAttribute("data-media-variant"), key);
    assert.match(await diego.textContent(), new RegExp(className));
    const route = "#/diego/" + key + "/overview";
    assert.equal(await diego.locator(".atlas-result-actions a").getAttribute("href"), route);
    await goto(page, route);
    await decoded(singleDossier(page), "./assets/card-art/diego" + suffix + ".webp");
    await page.goBack();
    await page.waitForURL(url => url.hash === jojo);
  }
  await goto(page, "#/goku/gt/overview");
  await decoded(singleDossier(page), "./assets/card-art/goku-gt.webp");
  assert.equal(await singleDossier(page).getAttribute("data-media-variant"), "gt");
}

async function verifyFailures(context) {
  const page = await context.newPage();
  let brokenRequests = 0;
  let alternateRequests = 0;
  await page.route(/elster\.webp$/, route => route.abort());
  await page.route(/^https:\/\//, route => {
    const address = route.request().url();
    if (address === kak.url) brokenRequests++;
    if (address.startsWith("https://images.nintendolife.com/")) {
      alternateRequests++;
      return route.fulfill(imageRequest());
    }
    return route.abort();
  });
  await goto(page, "#/atlas/signalis");
  const elster = atlasPortrait(page, "elster");
  await decoded(elster, "^https://images\\.nintendolife\\.com/", true);
  await goto(page, "#/elster/overview");
  await decoded(singleDossier(page), "^https://images\\.nintendolife\\.com/", true);
  assert.ok(alternateRequests > 0);
  await goto(page, jojo);
  await page.locator("#atlasSearch").fill("Noriaki Kakyoin");
  const image = atlasPortrait(page, kak.id);
  await decoded(image, "^data:image/svg", true);
  assert.match(await image.getAttribute("alt"), /Pôster de reserva/);
  assert.equal(brokenRequests, 1);
  await page.locator("#atlasSearch").fill("Kakyoin");
  await decoded(image, "^data:image/svg");
  await goto(page, "#/jb-kakyoin/overview");
  await decoded(singleDossier(page), "^data:image/svg");
  assert.equal(brokenRequests, 1, "A fonte quebrada deve ficar em memória entre as telas");
  await page.close();
}

async function verifyProvider(context) {
  const page = await context.newPage();
  const calls = new Map();
  const candidates = {
    Poco: [
      {name: {full: "Poco"}, id: 11, title: "JoJo's Bizarre Adventure: Phantom Blood"},
      {name: {full: "Poco"}, id: 12, title: "JoJo's Bizarre Adventure: Vento Aureo"}
    ],
    Anne: [
      {name: {full: "Anne"}, id: 13, title: "JoJo's Bizarre Adventure: Stardust Crusaders"},
      {name: {full: "Anne"}, id: 14, title: "JoJo's Bizarre Adventure: Stardust Crusaders"}
    ]
  };
  const images = [];
  await page.route(/^https:\/\//, async route => {
    const address = route.request().url();
    if (address.includes("graphql.anilist.co")) {
      const name = route.request().postDataJSON().variables.search;
      calls.set(name, (calls.get(name) || 0) + 1);
      if (name === "Dire") return route.fulfill({status: 403, headers: {"Access-Control-Allow-Origin": "*"}});
      const characters = (candidates[name] || []).map(({title, ...record}) => ({...record,
        image: {large: "https://s4.anilist.co/portraits/test-" + record.id + ".png"}, media: {nodes: [{title: {english: title}}]}
      }));
      return route.fulfill({json: {data: {Page: {characters}}}, headers: {"Access-Control-Allow-Origin": "*"}});
    }
    if (address.includes("s4.anilist.co/portraits/test-")) {
      images.push(address);
      return route.fulfill(imageRequest());
    }
    return route.abort();
  });
  await goto(page, "#/jb-poco/overview");
  await decoded(singleDossier(page), "https://s4.anilist.co/portraits/test-11.png");
  const portrait = await archivePortrait(page, "jb-poco", "Poco");
  await decoded(portrait, "https://s4.anilist.co/portraits/test-11.png");
  assert.equal(calls.get("Poco"), 1);
  await goto(page, "#/jb-anne/overview");
  await decoded(singleDossier(page), "^data:image/svg");
  assert.ok(images.every(url => url.endsWith("test-11.png")), "Uma Parte diferente ou duas correspondências não podem fornecer retratos");
  await goto(page, "#/jb-dire/overview");
  await decoded(singleDossier(page), "^data:image/svg");
  await goto(page, "#/jb-straizo/overview");
  await decoded(singleDossier(page), "^data:image/svg");
  assert.equal(calls.get("Dire"), 1);
  assert.equal(calls.has("Straizo"), false, "HTTP 403 suspende novas consultas da sessão");
  await page.close();
}

async function verifyOffline(browser) {
  const context = await browser.newContext({offline: true, viewport: {width: 390, height: 900}});
  try {
    const page = await context.newPage();
    await goto(page, "#/atlas/uma-musume");
    await page.locator('[data-atlas-tracen-view="training"]').click();
    const training = page.locator(".atlas-tracen-training img[data-media-character]");
    await decoded(training, "^data:image/svg", true);
    assert.match(await training.getAttribute("alt"), /Pôster de reserva.*Special Week/);
    await goto(page, "#/atlas/signalis");
    await decoded(atlasPortrait(page, "elster"), "./assets/card-art/elster.webp");
    await page.goBack();
    await decoded(training, "^data:image/svg", true);
  } finally {
    await context.close();
  }
}

(async () => {
  const browser = await chromium.launch({headless: true, executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"]});
  try {
    for (const width of [390, 1440]) {
      const page = await browser.newPage({viewport: {width, height: 900}, reducedMotion: "reduce"});
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      await page.route(/^https:\/\//, route => {
        const address = route.request().url();
        return address === kak.url || address.startsWith("https://images.microcms-assets.io/") ?
          route.fulfill(imageRequest()) : route.abort();
      });
      await verifyShared(page);
      await verifyVariants(page);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.deepEqual(errors, []);
      await page.close();
    }
    const context = await browser.newContext({viewport: {width: 390, height: 900}, reducedMotion: "reduce"});
    await verifyFailures(context);
    await context.close();
    const provider = await browser.newContext({viewport: {width: 390, height: 900}, reducedMotion: "reduce"});
    await verifyProvider(provider);
    await provider.close();
    await verifyOffline(browser);
    console.log("OK: retratos compartilhados, histórico, paginação, variantes, Tracen, falhas, cache e recuperação inequívoca.");
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });

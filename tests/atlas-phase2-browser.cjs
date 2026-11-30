/* Aceitação dos diretórios SIGNALIS, Tracen e JoJo no site real. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");

const site = pathToFileURL(path.join(__dirname, "..", "index.html")).href;
const captures = process.env.T20_ATLAS_SCREENSHOTS;
const viewports = [360, 390, 768, 1024, 1440];
const worlds = [
  { slug: "signalis", directory: "signalis", record: "elster", verify: verifySignalis },
  { slug: "uma-musume", directory: "tracen", record: "uma-special-week", verify: verifyTracen },
  { slug: "jojo-s-bizarre-adventure", directory: "jojo", record: "gyro", verify: verifyJojo }
];
const normalize = text => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
const sortBR = new Intl.Collator("pt-BR", { sensitivity: "base", numeric: true }).compare;
const variantRoute = variant => "#/diego/" + variant + "/overview";

async function noOverflow(page, label) {
  const overflow = await page.evaluate(() =>
    Math.max(document.body.scrollWidth, document.documentElement.scrollWidth) - document.documentElement.clientWidth
  );
  assert.ok(overflow <= 2, label + " · " + page.viewportSize().width + "px · overflow de " + overflow + "px");
}

async function capture(page, world, screen, atTop = false) {
  const width = page.viewportSize().width;
  if (!captures || ![390, 1440].includes(width)) return;
  if (atTop) await page.evaluate(() => window.scrollTo(0, 0));
  fs.mkdirSync(captures, { recursive: true });
  await page.screenshot({ path: path.join(captures, "phase2-" + width + "-" + world + "-" + screen + ".jpg"), quality: 88 });
}

function cardFor(page, id) {
  return page.locator("#atlasResults .atlas-result").filter({
    has: page.locator('[data-atlas-compare="' + id + '"]')
  });
}

async function visitWorld(page, { slug, directory }, throughPortal = false) {
  if (throughPortal) {
    await page.goto(site + "#/atlas");
    await page.locator('[data-atlas-portal="' + slug + '"]').click();
  } else {
    await page.evaluate(slug => { location.hash = "#/atlas/" + slug; }, slug);
  }
  const shell = page.locator('.atlas-shell[data-atlas-directory="' + directory + '"]');
  await shell.locator(".atlas-world-hero h1").waitFor();
  assert.equal(new URL(page.url()).hash, "#/atlas/" + slug);
  assert.equal(await shell.getAttribute("data-atlas-theme"), slug);
  assert.equal(await page.locator("html[data-jojo-part], body[data-jojo-part], html[data-atlas-motion]").count(), 0);
  return shell;
}

async function verifyVisibleFocus(page, selector) {
  const visible = await page.evaluate(() => {
    const focused = document.activeElement;
    const style = getComputedStyle(focused);
    return {
      focused: focused.matches(":focus-visible"),
      marked: (style.outlineStyle !== "none" && parseFloat(style.outlineWidth) >= 2) || style.boxShadow !== "none",
      id: focused.id,
      switch: focused.dataset.atlasViewSwitch
    };
  });
  assert.ok(visible.focused && visible.marked, "Indicação de foco visível em " + selector);
  return visible;
}

async function verifyPortrait(card, world, id, variant) {
  const portrait = card.locator('.atlas-result-portrait img[data-media-character="' + id + '"]');
  if (world === "uma-musume") {
    // Os retratos oficiais são remotos. O teste bloqueia requisições externas
    // para exercitar a recuperação real e inspeciona a fonte no próprio catálogo.
    const realSource = await card.evaluate((_, id) =>
      window.T20_DATA.characters.find(record => record.id === id).portrait.url, id
    );
    assert.match(realSource, /^https:\/\//);
    const fallback = card.locator('.atlas-result-portrait [role="img"][aria-label]');
    await card.locator(".atlas-result-portrait").scrollIntoViewIfNeeded();
    await Promise.race([
      card.locator('img[data-recovered="true"]').waitFor(),
      fallback.waitFor()
    ]);
    if (await fallback.count()) {
      assert.match(await fallback.getAttribute("aria-label"), /Special Week/);
      return;
    }
  }
  await portrait.scrollIntoViewIfNeeded();
  await portrait.evaluate(image => image.decode());
  assert.equal(await portrait.getAttribute("loading"), "lazy");
  assert.equal(await portrait.getAttribute("decoding"), "async");
  assert.ok(await portrait.evaluate(image => image.naturalWidth > 0));
  if (world === "uma-musume") {
    assert.equal(await portrait.getAttribute("data-recovered"), "true");
    assert.match(await portrait.getAttribute("alt"), /reserva.*Special Week/);
  } else {
    assert.match(await portrait.getAttribute("src"), /^\.\/assets\//);
  }
  if (variant) assert.equal(await portrait.getAttribute("data-media-variant"), variant);
  return portrait;
}

async function verifyDirectory(page, world) {
  const { slug, record } = world;
  const shell = await visitWorld(page, world, true);
  const cards = shell.locator("#atlasResults .atlas-result");
  const count = shell.locator("#atlasResultCount");
  const search = shell.locator("#atlasSearch");
  const view = name => shell.locator('[data-atlas-view-switch="' + name + '"]');
  const reset = () => shell.locator("[data-atlas-reset]").click();
  const index = await page.evaluate(() => window.T20_ATLAS.createIndex(window.T20_DATA.characters)
    .map(({ id, universeSlug, name, search, className, classType, race }) => ({
      id, universeSlug, name, search, className, classType, race
    })));
  const records = index.filter(item => item.universeSlug === slug);
  const expected = records.find(item => item.id === record);
  assert.ok(expected, "Ficha de referência em " + slug);
  assert.equal(new Set(index.map(item => item.id)).size, index.length);
  assert.match(await count.textContent(), new RegExp("^" + records.length + " DE " + index.length + "\\b"));
  assert.equal(await view("gallery").getAttribute("aria-pressed"), "true");
  assert.ok(await cards.first().getAttribute("data-atlas-portrait-card") !== null);
  await noOverflow(page, slug + " galeria");
  await capture(page, slug, "entrada", true);

  await view("gallery").focus();
  await page.keyboard.press("Tab");
  assert.equal((await verifyVisibleFocus(page, slug + " Lista")).switch, "list");
  await page.keyboard.press("Enter");
  assert.equal(await view("list").getAttribute("aria-pressed"), "true");
  assert.equal(await shell.getAttribute("data-atlas-view"), "list");
  await noOverflow(page, slug + " lista");

  await page.keyboard.press("/");
  assert.equal((await verifyVisibleFocus(page, slug + " busca")).id, "atlasSearch");
  const query = expected.name.replace(/[aeo]/i, vowel => ({ a: "á", e: "é", o: "ó" })[vowel.toLowerCase()]);
  await search.pressSequentially(query);
  assert.equal(await search.inputValue(), query);
  assert.equal(await search.evaluate(input => input === document.activeElement), true);
  const words = normalize(query).split(" ");
  const matching = records.filter(item => words.every(word => item.search.includes(word)));
  const ids = () => cards.locator("[data-atlas-compare]").evaluateAll(actions => actions.map(action => action.dataset.atlasCompare).sort());
  assert.deepEqual(await ids(), matching.map(item => item.id).sort());
  await shell.locator("#atlasClass").selectOption(expected.classType);
  await shell.locator("#atlasRace").selectOption(expected.race);
  assert.deepEqual(await ids(), matching.filter(item => item.classType === expected.classType && item.race === expected.race)
    .map(item => item.id).sort());

  const card = cardFor(page, record);
  const portrait = await verifyPortrait(card, slug, record);
  if (portrait) await portrait.evaluate(node => { node.dataset.browserTestIdentity = "same"; });
  await capture(page, slug, "lista");
  await view("gallery").click();
  if (portrait) assert.equal(await portrait.getAttribute("data-browser-test-identity"), "same");
  await card.scrollIntoViewIfNeeded();
  await capture(page, slug, "galeria");
  if (portrait && slug === "signalis") {
    const original = await portrait.getAttribute("src");
    await portrait.evaluate(node => { node.src = "./assets/missing-phase2-portrait.webp"; });
    await page.waitForFunction(original => {
      const node = document.querySelector('#atlasResults img[data-media-character="elster"]');
      return node?.dataset.recovered === "true" && node.getAttribute("src") === original && node.naturalWidth > 0;
    }, original);
  }
  await search.fill("t20-sem-registro-para-este-termo");
  assert.ok(await shell.locator(".atlas-empty").isVisible());
  await reset();
  await shell.locator("#atlasSort").selectOption("class");
  const sorted = [...records].sort((a, b) => sortBR(a.className, b.className) || sortBR(a.name, b.name));
  const pageSize = await cards.count();
  assert.deepEqual(await cards.locator("h3").allTextContents(), sorted.slice(0, pageSize).map(item => item.name));
  const next = shell.locator('[data-atlas-page="1"]');
  if (records.length > pageSize) {
    await next.click();
    assert.match(await count.textContent(), /PÁGINA 2/);
    assert.deepEqual(await cards.locator("h3").allTextContents(), sorted.slice(pageSize, 2 * pageSize).map(item => item.name));
    await shell.locator('[data-atlas-page="-1"]').click();
    assert.match(await count.textContent(), /PÁGINA 1/);
  } else {
    assert.ok(await next.isDisabled(), "Paginação limitada ao número de fichas");
  }
  await reset();

  const comparison = shell.locator("#atlasComparison");
  const compare = card.locator("[data-atlas-compare]");
  await search.fill(expected.name);
  await compare.click();
  assert.equal(await compare.getAttribute("aria-pressed"), "true");
  assert.ok(await comparison.isVisible());
  await noOverflow(page, slug + " comparação");
  if (records.length > 1) {
    await reset();
    await cards.locator('[data-atlas-compare]:not([data-atlas-compare="' + record + '"])').first().click();
    await comparison.locator("[data-atlas-expand-compare]").click();
    assert.equal(await comparison.locator(".atlas-compare-slot a").count(), 2);
    await noOverflow(page, slug + " comparação aberta");
  }
  await comparison.locator("[data-atlas-clear-compare]").click();
  assert.ok(await comparison.isHidden());
  await search.fill(expected.name);
  const dossier = card.locator('.atlas-result-actions a[href^="#/' + record + '/"]');
  const href = await dossier.getAttribute("href");
  await dossier.click();
  await page.locator("#character-title").waitFor();
  assert.equal(new URL(page.url()).hash, href);
  assert.ok((await page.locator("#character-title").textContent()).includes(expected.name));
  assert.equal(await page.locator(".atlas-shell, [role=dialog]").count(), 0);
  await page.locator(".atlas-dossier-link").click();
  await shell.locator(".atlas-world-hero h1").waitFor();
  await reset();
}

async function verifySignalis(page) {
  assert.equal(await page.locator(".viewport-frame, .is-mobile, [data-viewport]").count(), 0);
  assert.doesNotMatch(await page.locator(".atlas-shell").innerText(), /\bprotótipo\b|dados vinculados na integração|viewport/i);
}

async function verifyTracen(page) {
  const selection = page.locator('[data-atlas-tracen-view="selection"]');
  const training = page.locator('[data-atlas-tracen-view="training"]');
  const panel = page.locator(".atlas-tracen-training");
  assert.equal(await selection.getAttribute("aria-pressed"), "true");
  assert.ok(await panel.count() === 0 || await panel.isHidden());
  await training.click();
  assert.equal(await training.getAttribute("aria-pressed"), "true");
  assert.ok(await panel.isVisible());
  const runner = panel.locator("[data-tracen-runner]").nth(1);
  const id = await runner.getAttribute("data-tracen-runner");
  const record = await page.evaluate(id => window.T20_DATA.characters.find(character => character.id === id), id);
  assert.ok(record);
  await runner.click();
  assert.equal(await runner.getAttribute("aria-pressed"), "true");
  assert.equal(await panel.locator("#atlasTracenRunnerName").textContent(), record.name);
  const current = panel.locator('[role="tabpanel"]:visible');
  assert.match(await current.textContent(), /PV|PM|Defesa|Atributos/);
  assert.doesNotMatch(await current.textContent(), /\bSpeed\b|\bStamina\b|\bPower\b/);
  assert.ok((await current.textContent()).includes(record.info.className));
  const compare = panel.locator("[data-tracen-compare]");
  await compare.click();
  assert.equal(await compare.getAttribute("aria-pressed"), "true");
  assert.ok(await page.locator("#atlasComparison").isVisible());
  await compare.click();
  assert.ok(await page.locator("#atlasComparison").isHidden());
  await noOverflow(page, "Tracen Status T20");
  await panel.locator("#atlasTracenRunnerName").scrollIntoViewIfNeeded();
  await capture(page, "uma-musume", "treinamento");
  for (const [tab, labels] of [["build", /Progressão|Ficha/], ["registro", /Fontes|Registro/]]) {
    const button = panel.locator('[data-tracen-tab="' + tab + '"]');
    await panel.locator('[data-tracen-tab][aria-selected="true"]').focus();
    await page.keyboard.press("ArrowRight");
    assert.equal(await button.getAttribute("aria-selected"), "true");
    assert.match(await current.textContent(), labels);
    if (tab === "build") assert.equal(await current.locator(".atlas-tracen-levels summary").count(), record.progression.length);
    await noOverflow(page, "Tracen " + tab);
  }
  const dossier = panel.locator(".atlas-tracen-dossier").first();
  assert.match(await dossier.getAttribute("href"), new RegExp("^#/" + id + "/(?:.+/)?overview$"));
  await dossier.click();
  await page.locator("#character-title").waitFor();
  assert.ok((await page.locator("#character-title").textContent()).includes(record.name));
  await page.locator(".atlas-dossier-link").click();
  await selection.click();
  assert.equal(await selection.getAttribute("aria-pressed"), "true");
  assert.ok(await page.locator("#atlasResults .atlas-result").first().isVisible());
}

async function verifyJojo(page) {
  const part7 = "jojo-s-bizarre-adventure/steel-ball-run";
  const part9 = "jojo-s-bizarre-adventure/the-jojolands";
  const continuity = page.locator("#atlasContinuity");
  await page.locator('[data-atlas-part="' + part7 + '"]').click();
  assert.equal(await continuity.inputValue(), part7);
  assert.match(await page.locator(".atlas-world-hero h1").textContent(), /Steel Ball Run/);
  await noOverflow(page, "JoJo Parte 7");
  await capture(page, "jojo", "parte-7", true);
  const search = page.locator("#atlasSearch");
  const card = cardFor(page, "diego");
  const link = card.locator(".atlas-result-actions a");
  const compare = card.locator("[data-atlas-compare]");
  const variantButton = variant => card.locator('[data-atlas-variant="' + variant + '"]');
  await search.fill("Diego Brando");
  const sources = {};
  for (const variant of ["normal", "alternative"]) {
    await variantButton(variant).click();
    assert.equal(await variantButton(variant).getAttribute("aria-pressed"), "true");
    assert.equal(await link.getAttribute("href"), variantRoute(variant));
    const portrait = await verifyPortrait(card, "jojo-s-bizarre-adventure", "diego", variant);
    sources[variant] = await portrait.getAttribute("src");
  }
  assert.notEqual(sources.normal, sources.alternative);
  await variantButton("normal").click();
  await link.click();
  await page.locator("#character-title").waitFor();
  assert.equal(new URL(page.url()).hash, variantRoute("normal"));
  await page.locator(".atlas-dossier-link").click();
  await page.locator('[data-atlas-part="' + part7 + '"]').click();
  await search.fill("Diego Brando");
  await variantButton("normal").click();
  await compare.click();
  await search.fill("THE WORLD");
  assert.equal(await card.count(), 1);
  assert.equal(await variantButton("alternative").getAttribute("aria-pressed"), "true");
  assert.equal(await link.getAttribute("href"), variantRoute("alternative"));
  assert.equal(await compare.getAttribute("aria-pressed"), "false");
  await compare.click();
  const comparison = page.locator("#atlasComparison");
  await comparison.locator("[data-atlas-expand-compare]").click();
  assert.deepEqual(await comparison.locator(".atlas-compare-slot a").evaluateAll(links => links.map(anchor => anchor.hash)),
    [variantRoute("normal"), variantRoute("alternative")]);
  const variantClasses = await page.evaluate(() => [
    window.T20_DATA.characters.find(record => record.id === "diego").info.className,
    window.T20_ALTERNATES.diego.alternative.info.className
  ]);
  assert.notEqual(variantClasses[0], variantClasses[1]);
  const displayedClasses = await comparison.locator(".atlas-compare-slot dl dd:first-of-type").allTextContents();
  assert.ok(variantClasses.every(className => displayedClasses.includes(className)));
  await noOverflow(page, "JoJo comparação de variantes");
  await comparison.scrollIntoViewIfNeeded();
  await capture(page, "jojo", "comparacao");
  await comparison.locator("[data-atlas-remove-compare]").first().click();
  assert.equal(await compare.getAttribute("aria-pressed"), "true");
  await comparison.locator("[data-atlas-clear-compare]").click();
  await search.fill("");
  await variantButton("normal").click();
  const alternativeClass = variantClasses[1].split(/\s*[/+(]\s*/)[0].trim();
  await page.locator("#atlasClass").selectOption(alternativeClass);
  assert.equal(await link.getAttribute("href"), variantRoute("alternative"));
  await link.click();
  await page.locator("#character-title").waitFor();
  assert.equal(new URL(page.url()).hash, variantRoute("alternative"));
  await page.locator(".atlas-dossier-link").click();
  await page.locator("[data-atlas-reset]").click();
  const lastPart = page.locator('[data-atlas-part="' + part9 + '"]');
  await lastPart.click();
  assert.equal(await continuity.inputValue(), part9);
  const count = await page.evaluate(part => window.T20_ATLAS.createIndex(window.T20_DATA.characters)
    .filter(record => record.theme.id === part || record.editions.some(edition => edition.theme.id === part)).length, part9);
  assert.match(await page.locator("#atlasResultCount").textContent(), new RegExp("^" + count + " DE "));
  if (count === 0) assert.ok(await page.locator(".atlas-empty").isVisible());
}

async function verifyRegression(page) {
  for (const [slug, directory] of [["honkai-star-rail", "astral"], ["cyberpunk", "night-city"]]) {
    const shell = await visitWorld(page, { slug, directory });
    assert.equal(await shell.locator("[data-atlas-tracen-view], [data-atlas-variant]").count(), 0);
    assert.ok(await shell.locator("#atlasResults .atlas-result[data-atlas-portrait-card]").first().isVisible());
    await shell.locator('[data-atlas-view-switch="list"]').click();
    assert.equal(await shell.getAttribute("data-atlas-view"), "list");
    await noOverflow(page, directory + " regressão");
  }
  await page.locator('.atlas-shortcuts a[href="#/laboratorio"]').click();
  await page.locator("body[data-lab]").waitFor();
  assert.equal(await page.locator(".atlas-shell, #siteHeader[data-atlas-chrome]").count(), 0);
}

(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ["--no-sandbox"]
  });
  try {
    for (const width of viewports) {
      const page = await browser.newPage({ viewport: { width, height: width <= 390 ? 844 : 900 }, reducedMotion: "reduce" });
      const errors = [];
      page.on("pageerror", error => errors.push(String(error)));
      await page.route(/^https?:\/\//, route => route.abort());
      for (const world of worlds) {
        try {
          await verifyDirectory(page, world);
          await world.verify(page);
        } catch (error) {
          throw new Error(world.slug + " · " + width + "px", { cause: error });
        }
      }
      await verifyRegression(page);
      assert.deepEqual(errors, []);
      await page.close();
      console.log("Fase 2 do Atlas · " + width + "px · SIGNALIS, Tracen, JoJo e regressões");
    }
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
